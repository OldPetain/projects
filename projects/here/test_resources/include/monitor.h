#ifndef HERE_MONITOR_H
#define HERE_MONITOR_H

#include "syscall.h"

enum MonitorService {
    MONITOR_PUTCHAR = 1,
    MONITOR_SLEEP = 2,
    MONITOR_SPAWN = 3,
    MONITOR_EXIT = 4,
    MONITOR_YIELD = 5,
    MONITOR_GET_TICKS = 6,
};

enum MonitorTaskKind {
    MONITOR_TASK_CHILD = 1,
};

static inline long monitor_putchar(char ch) {
    return __syscall1(MONITOR_PUTCHAR, ch);
}

static inline long monitor_sleep(unsigned long ticks) {
    return __syscall1(MONITOR_SLEEP, (long)ticks);
}

static inline long monitor_spawn(long kind, long priority) {
    return __syscall2(MONITOR_SPAWN, kind, priority);
}

static inline long monitor_yield(void) {
    return __syscall0(MONITOR_YIELD);
}

static inline long monitor_get_ticks(void) {
    return __syscall0(MONITOR_GET_TICKS);
}

static inline void monitor_exit(long status) {
    __syscall1(MONITOR_EXIT, status);
    for (;;) {
        __asm__ volatile("wfi");
    }
}

#endif
