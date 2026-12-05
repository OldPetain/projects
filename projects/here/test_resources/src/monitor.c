#include "io.h"
#include "monitor.h"
#include "power.h"
#include "trap.h"

#include <stdint.h>

#define MAX_TASKS 8
#define IDLE_TASK 0
#define USER_STACK_SIZE 4096
#define KERNEL_STACK_SIZE 4096

#define CLINT_BASE 0x02000000ull
#define CLINT_MTIMECMP (CLINT_BASE + 0x4000)
#define CLINT_MTIME (CLINT_BASE + 0xbff8)
#define TIMER_INTERVAL 20000ull

#define MSTATUS_MPP_MASK (3ull << 11)
#define MSTATUS_MPIE (1ull << 7)
#define MIE_MTIE (1ull << 7)
#define MCAUSE_INTERRUPT (1ull << 63)
#define MCAUSE_MACHINE_TIMER (MCAUSE_INTERRUPT | 7ull)
#define MCAUSE_USER_ECALL 8ull
#define MCAUSE_ILLEGAL_INSTRUCTION 2ull

enum TaskState {
    TASK_UNUSED,
    TASK_READY,
    TASK_RUNNING,
    TASK_SLEEPING,
    TASK_EXITED,
    TASK_FAULTED,
    TASK_IDLE,
};

enum MonitorPhase {
    PHASE_NONE,
    PHASE_ROUND_ROBIN,
    PHASE_PRIORITY,
};

typedef void (*TaskEntry)(void);

typedef struct {
    uint8_t kernel_stack[KERNEL_STACK_SIZE] __attribute__((aligned(16)));
    uint8_t user_stack[USER_STACK_SIZE] __attribute__((aligned(16)));
    TrapContext* context;
    const char* name;
    enum TaskState state;
    enum MonitorPhase phase;
    int priority;
    int exit_status;
    uint64_t wake_tick;
    uint64_t first_run_tick;
    uint64_t exit_tick;
    unsigned int schedule_count;
    unsigned int timer_slices;
} Task;

static Task tasks[MAX_TASKS];
static int current_task = -1;
static int round_robin_cursor;
static enum MonitorPhase phase;
static int priority_scheduler_enabled;
static uint64_t timer_ticks;
static uint64_t timer_interrupts;
static uint64_t context_switches;
static uint64_t sleep_wakeups;
static uint64_t service_counts[MONITOR_GET_TICKS + 1];
static uint64_t saved_gp;
static int verification_ok = 1;

static int base_alpha_id = -1;
static int base_beta_id = -1;
static int base_fault_id = -1;
static int spawned_child_id = -1;
static int priority_high_id = -1;
static int priority_peer_x_id = -1;
static int priority_peer_y_id = -1;

static int illegal_trap_seen;
static uint64_t illegal_mcause;
static uint64_t illegal_mepc;
static uint64_t illegal_mtval;
static uint64_t priority_checks;
static uint64_t priority_violations;

extern char monitor_expected_illegal[];

static void user_task_return(void);
static void idle_task(void);
static void base_alpha_task(void);
static void base_beta_task(void);
static void base_fault_task(void);
static void spawned_child_task(void);
static void priority_high_task(void);
static void priority_peer_x_task(void);
static void priority_peer_y_task(void);

static uint64_t read_mtime(void) {
    return *(volatile uint64_t*)CLINT_MTIME;
}

static void arm_timer(void) {
    *(volatile uint64_t*)CLINT_MTIMECMP = read_mtime() + TIMER_INTERVAL;
}

static void clear_context(TrapContext* context) {
    uint64_t* words = (uint64_t*)context;
    for (unsigned int index = 0; index < sizeof(TrapContext) / sizeof(uint64_t); index++)
        words[index] = 0;
}

static void initialize_task_slot(int id,
                                 const char* name,
                                 TaskEntry entry,
                                 int priority,
                                 enum MonitorPhase task_phase,
                                 enum TaskState initial_state) {
    Task* task = &tasks[id];
    uintptr_t kernel_top = (uintptr_t)(task->kernel_stack + KERNEL_STACK_SIZE);
    uintptr_t user_top = (uintptr_t)(task->user_stack + USER_STACK_SIZE);

    kernel_top &= ~(uintptr_t)0xf;
    user_top &= ~(uintptr_t)0xf;
    task->context = (TrapContext*)(kernel_top - sizeof(TrapContext));
    clear_context(task->context);

    task->name = name;
    task->state = initial_state;
    task->phase = task_phase;
    task->priority = priority;
    task->exit_status = 0;
    task->wake_tick = 0;
    task->first_run_tick = UINT64_MAX;
    task->exit_tick = UINT64_MAX;
    task->schedule_count = 0;
    task->timer_slices = 0;

    task->context->x[1] = (uint64_t)user_task_return;
    task->context->x[2] = user_top;
    task->context->x[3] = saved_gp;
    task->context->mepc = (uint64_t)entry;
    task->context->mstatus = (read_csr_mstatus() & ~MSTATUS_MPP_MASK) | MSTATUS_MPIE;
}

static int create_task(const char* name,
                       TaskEntry entry,
                       int priority,
                       enum MonitorPhase task_phase) {
    for (int id = 1; id < MAX_TASKS; id++) {
        if (tasks[id].state == TASK_UNUSED) {
            initialize_task_slot(id, name, entry, priority, task_phase, TASK_READY);
            printf("[monitor] created U task %d (%s), priority=%d\n", id, name, priority);
            return id;
        }
    }
    return -1;
}

static void initialize_task_table(void) {
    for (int id = 0; id < MAX_TASKS; id++) {
        tasks[id].state = TASK_UNUSED;
        tasks[id].phase = PHASE_NONE;
        tasks[id].context = 0;
    }

    initialize_task_slot(IDLE_TASK, "idle", idle_task, 0, PHASE_NONE, TASK_IDLE);
}

static int phase_has_live_tasks(enum MonitorPhase target_phase) {
    for (int id = 1; id < MAX_TASKS; id++) {
        if (tasks[id].phase != target_phase)
            continue;
        if (tasks[id].state == TASK_READY || tasks[id].state == TASK_RUNNING ||
            tasks[id].state == TASK_SLEEPING)
            return 1;
    }
    return 0;
}

static int highest_ready_priority(void) {
    int highest = -1;
    for (int id = 1; id < MAX_TASKS; id++) {
        if (tasks[id].state == TASK_READY && tasks[id].priority > highest)
            highest = tasks[id].priority;
    }
    return highest;
}

static int select_next_task(void) {
    int required_priority = priority_scheduler_enabled ? highest_ready_priority() : -1;
    int selected = IDLE_TASK;

    for (int offset = 1; offset <= MAX_TASKS; offset++) {
        int id = (round_robin_cursor + offset) % MAX_TASKS;
        if (id == IDLE_TASK || tasks[id].state != TASK_READY)
            continue;
        if (priority_scheduler_enabled && tasks[id].priority != required_priority)
            continue;
        selected = id;
        break;
    }

    if (priority_scheduler_enabled && required_priority >= 0) {
        priority_checks++;
        if (selected == IDLE_TASK || tasks[selected].priority != required_priority)
            priority_violations++;
    }
    return selected;
}

static void wake_sleeping_tasks(void) {
    for (int id = 1; id < MAX_TASKS; id++) {
        if (tasks[id].state == TASK_SLEEPING && tasks[id].wake_tick <= timer_ticks) {
            tasks[id].state = TASK_READY;
            sleep_wakeups++;
        }
    }
}

static void dispatch_next(void) {
    int next = select_next_task();
    Task* task = &tasks[next];

    current_task = next;
    round_robin_cursor = next;
    if (task->state != TASK_IDLE)
        task->state = TASK_RUNNING;
    if (task->first_run_tick == UINT64_MAX)
        task->first_run_tick = timer_ticks;
    task->schedule_count++;
    context_switches++;
    arm_timer();
    __traps_return(task->context);
}

static unsigned int unsigned_difference(unsigned int lhs, unsigned int rhs) {
    return lhs > rhs ? lhs - rhs : rhs - lhs;
}

static int task_finished(int id) {
    return id >= 0 && (tasks[id].state == TASK_EXITED || tasks[id].state == TASK_FAULTED);
}

static void validate_round_robin_phase(void) {
    unsigned int slice_gap = unsigned_difference(tasks[base_alpha_id].timer_slices,
                                                 tasks[base_beta_id].timer_slices);
    int phase_ok = task_finished(base_alpha_id) && task_finished(base_beta_id) &&
                   task_finished(base_fault_id) && task_finished(spawned_child_id) &&
                   illegal_trap_seen && illegal_mcause == MCAUSE_ILLEGAL_INSTRUCTION &&
                   illegal_mepc == (uint64_t)monitor_expected_illegal &&
                   illegal_mtval == 0xffffffffull &&
                   tasks[base_alpha_id].timer_slices > 0 &&
                   tasks[base_beta_id].timer_slices > 0 && slice_gap <= 2 &&
                   sleep_wakeups > 0 && service_counts[MONITOR_PUTCHAR] > 0 &&
                   service_counts[MONITOR_SLEEP] > 0 && service_counts[MONITOR_SPAWN] > 0 &&
                   service_counts[MONITOR_EXIT] > 0 && service_counts[MONITOR_YIELD] > 0 &&
                   service_counts[MONITOR_GET_TICKS] > 0;

    printf("\n[base] timer interrupts=%d, context switches=%d\n",
           (int)timer_interrupts,
           (int)context_switches);
    printf("[base] A/B timer slices=%d/%d, gap=%d (round-robin)\n",
           tasks[base_alpha_id].timer_slices,
           tasks[base_beta_id].timer_slices,
           slice_gap);
    printf("[base] illegal mcause=%lx mepc=%lx mtval=%lx\n",
           illegal_mcause,
           illegal_mepc,
           illegal_mtval);
    printf("[base] ecall counts put/sleep/spawn/exit/yield/ticks=%d/%d/%d/%d/%d/%d\n",
           (int)service_counts[MONITOR_PUTCHAR],
           (int)service_counts[MONITOR_SLEEP],
           (int)service_counts[MONITOR_SPAWN],
           (int)service_counts[MONITOR_EXIT],
           (int)service_counts[MONITOR_YIELD],
           (int)service_counts[MONITOR_GET_TICKS]);
    printf("[base] spawn=%s, sleep wakeups=%d, result=%s\n\n",
           task_finished(spawned_child_id) ? "PASS" : "FAIL",
           (int)sleep_wakeups,
           phase_ok ? "PASS" : "FAIL");
    verification_ok &= phase_ok;
}

static void start_priority_phase(void) {
    phase = PHASE_PRIORITY;
    priority_scheduler_enabled = 1;
    printf("========== START priority-preemptive extension ==========\n");
    priority_high_id = create_task("high", priority_high_task, 3, phase);
    priority_peer_x_id = create_task("peer-X", priority_peer_x_task, 2, phase);
    priority_peer_y_id = create_task("peer-Y", priority_peer_y_task, 2, phase);
    if (priority_high_id < 0 || priority_peer_x_id < 0 || priority_peer_y_id < 0)
        verification_ok = 0;
}

static void validate_priority_phase(void) {
    unsigned int peer_gap = unsigned_difference(tasks[priority_peer_x_id].timer_slices,
                                                tasks[priority_peer_y_id].timer_slices);
    int high_ran_first = tasks[priority_peer_x_id].first_run_tick >=
                             tasks[priority_high_id].exit_tick &&
                         tasks[priority_peer_y_id].first_run_tick >=
                             tasks[priority_high_id].exit_tick;
    int phase_ok = task_finished(priority_high_id) && task_finished(priority_peer_x_id) &&
                   task_finished(priority_peer_y_id) &&
                   tasks[priority_high_id].timer_slices > 0 && high_ran_first &&
                   peer_gap <= 2 && priority_checks > 0 && priority_violations == 0;

    printf("\n[priority] high first/exit tick=%d/%d, slices=%d\n",
           (int)tasks[priority_high_id].first_run_tick,
           (int)tasks[priority_high_id].exit_tick,
           tasks[priority_high_id].timer_slices);
    printf("[priority] peer first ticks=%d/%d, slices=%d/%d, gap=%d\n",
           (int)tasks[priority_peer_x_id].first_run_tick,
           (int)tasks[priority_peer_y_id].first_run_tick,
           tasks[priority_peer_x_id].timer_slices,
           tasks[priority_peer_y_id].timer_slices,
           peer_gap);
    printf("[priority] decisions=%d, violations=%d, result=%s\n",
           (int)priority_checks,
           (int)priority_violations,
           phase_ok ? "PASS" : "FAIL");
    verification_ok &= phase_ok;
}

static void finish_monitor(void) {
    printf("\nM-mode monitor final result: %s\n", verification_ok ? "PASS" : "FAIL");
    if (verification_ok)
        pass();
    print_str("FAIL\n");
    PowerOff();
}

static void complete_phase_if_needed(void) {
    if (phase_has_live_tasks(phase))
        return;

    if (phase == PHASE_ROUND_ROBIN) {
        validate_round_robin_phase();
        start_priority_phase();
    } else if (phase == PHASE_PRIORITY) {
        validate_priority_phase();
        finish_monitor();
    }
}

static int spawn_from_user(long kind, long requested_priority) {
    if (kind != MONITOR_TASK_CHILD || spawned_child_id >= 0)
        return -1;
    if (requested_priority < 1)
        requested_priority = 1;
    if (requested_priority > 3)
        requested_priority = 3;
    spawned_child_id =
        create_task("spawned", spawned_child_task, (int)requested_priority, PHASE_ROUND_ROBIN);
    return spawned_child_id;
}

static int handle_user_ecall(TrapContext* context) {
    uint64_t service = context->x[17];
    long arg0 = (long)context->x[10];
    long arg1 = (long)context->x[11];
    Task* task = &tasks[current_task];
    int reschedule = 0;

    context->mepc += 4;
    if (service <= MONITOR_GET_TICKS)
        service_counts[service]++;
    switch (service) {
    case MONITOR_PUTCHAR:
        uart_putc((char)arg0);
        context->x[10] = 0;
        break;
    case MONITOR_SLEEP: {
        uint64_t delay = arg0 > 0 ? (uint64_t)arg0 : 1;
        task->wake_tick = timer_ticks + delay;
        task->state = TASK_SLEEPING;
        context->x[10] = 0;
        reschedule = 1;
        break;
    }
    case MONITOR_SPAWN:
        context->x[10] = (uint64_t)(long)spawn_from_user(arg0, arg1);
        break;
    case MONITOR_EXIT:
        task->exit_status = (int)arg0;
        task->exit_tick = timer_ticks;
        task->state = TASK_EXITED;
        reschedule = 1;
        break;
    case MONITOR_YIELD:
        task->state = TASK_READY;
        context->x[10] = 0;
        reschedule = 1;
        break;
    case MONITOR_GET_TICKS:
        context->x[10] = timer_ticks;
        break;
    default:
        printf("[monitor] task %d requested unknown service %d\n",
               current_task,
               (int)service);
        task->state = TASK_FAULTED;
        task->exit_tick = timer_ticks;
        reschedule = 1;
        verification_ok = 0;
        break;
    }
    return reschedule;
}

void trap_handler(TrapContext* context) {
    uint64_t cause = read_csr_mcause();
    uint64_t trap_value = read_csr_mtval();
    Task* task = &tasks[current_task];
    int reschedule = 0;

    task->context = context;
    if ((context->mstatus & MSTATUS_MPP_MASK) != 0) {
        printf("[monitor] trap did not originate in U-mode\n");
        verification_ok = 0;
    }

    if (cause == MCAUSE_MACHINE_TIMER) {
        timer_ticks++;
        timer_interrupts++;
        wake_sleeping_tasks();
        if (task->state == TASK_RUNNING) {
            task->timer_slices++;
            task->state = TASK_READY;
        }
        reschedule = 1;
    } else if (cause == MCAUSE_USER_ECALL) {
        reschedule = handle_user_ecall(context);
    } else if (cause == MCAUSE_ILLEGAL_INSTRUCTION && current_task == base_fault_id &&
               context->mepc == (uint64_t)monitor_expected_illegal) {
        illegal_trap_seen = 1;
        illegal_mcause = cause;
        illegal_mepc = context->mepc;
        illegal_mtval = trap_value;
        context->mepc += 4;
    } else {
        printf("[monitor] terminating task %d: mcause=%lx mepc=%lx mtval=%lx\n",
               current_task,
               cause,
               context->mepc,
               trap_value);
        task->state = TASK_FAULTED;
        task->exit_tick = timer_ticks;
        verification_ok = 0;
        reschedule = 1;
    }

    complete_phase_if_needed();
    if (reschedule)
        dispatch_next();
    __traps_return(context);
}

static void monitor_puts(const char* text) {
    while (*text)
        monitor_putchar(*text++);
}

static void burn_cpu(unsigned long iterations) {
    volatile uint64_t value = 0x12345678;
    for (unsigned long index = 0; index < iterations; index++)
        value = (value << 5) ^ (value >> 2) ^ index;
    __asm__ volatile("" : : "r"(value) : "memory");
}

static void user_task_return(void) {
    monitor_exit(0);
}

static void idle_task(void) {
    for (;;)
        __asm__ volatile("wfi");
}

static void base_alpha_task(void) {
    long start_tick = monitor_get_ticks();
    monitor_puts("[A]");
    if (start_tick < 0)
        monitor_putchar('!');
    if (monitor_spawn(MONITOR_TASK_CHILD, 1) < 0)
        monitor_putchar('!');
    for (int round = 0; round < 4; round++) {
        monitor_putchar('A');
        burn_cpu(8000);
    }
    monitor_exit(0);
}

static void base_beta_task(void) {
    monitor_puts("[B]");
    for (int round = 0; round < 4; round++) {
        monitor_putchar('B');
        burn_cpu(8000);
    }
    monitor_exit(0);
}

static void base_fault_task(void) {
    monitor_puts("[illegal]");
    __asm__ volatile(".globl monitor_expected_illegal\n"
                     "monitor_expected_illegal:\n"
                     ".word 0xffffffff\n"
                     :
                     :
                     : "memory");
    monitor_puts("[recovered]");
    monitor_exit(0);
}

static void spawned_child_task(void) {
    monitor_puts("[spawned:sleep]");
    monitor_sleep(2);
    monitor_puts("[awake]");
    monitor_yield();
    monitor_exit(0);
}

static void priority_high_task(void) {
    monitor_puts("[HIGH]");
    for (int round = 0; round < 4; round++) {
        monitor_putchar('H');
        burn_cpu(8000);
    }
    monitor_exit(0);
}

static void priority_peer_x_task(void) {
    monitor_puts("[X]");
    for (int round = 0; round < 4; round++) {
        monitor_putchar('X');
        burn_cpu(8000);
    }
    monitor_exit(0);
}

static void priority_peer_y_task(void) {
    monitor_puts("[Y]");
    for (int round = 0; round < 4; round++) {
        monitor_putchar('Y');
        burn_cpu(8000);
    }
    monitor_exit(0);
}

int main(void) {
    TEST_START("Chapter 0x04 M-mode monitor");
    __asm__ volatile("mv %0, gp" : "=r"(saved_gp));
    initialize_task_table();

    phase = PHASE_ROUND_ROBIN;
    priority_scheduler_enabled = 0;
    base_alpha_id = create_task("alpha", base_alpha_task, 1, phase);
    base_beta_id = create_task("beta", base_beta_task, 1, phase);
    base_fault_id = create_task("fault-check", base_fault_task, 1, phase);
    if (base_alpha_id < 0 || base_beta_id < 0 || base_fault_id < 0)
        verification_ok = 0;

    write_csr_mtvec((uint64_t)__traps_entry);
    write_csr_mie(MIE_MTIE);
    arm_timer();

    printf("[monitor] entering U-mode with round-robin scheduling\n");
    dispatch_next();
    return 0;
}
