#include "io.h"
#include "log.h"
#include "trap.h"
#include "virtio/virtio_mmio.h"
#include "virtio/virtio_queue.h"
#include <stdatomic.h>
#include <stdint.h>

#define QUEUE_SIZE 8
#define RNG_BUFFER_SIZE 64
#define VIRTIO_RNG_DEVICE_ID 4
#define VIRTIO_F_VERSION_1 32

#define VIRTIO_MMIO_BASE 0x10001000ull
#define VIRTIO_IRQ 1u

#define PLIC_BASE 0x0c000000ull
#define PLIC_PRIORITY(id) (PLIC_BASE + 4 * (id))
#define PLIC_ENABLE(ctx, id) (PLIC_BASE + 0x2000 + (ctx) * 0x80 + 4 * ((id) / 32))
#define PLIC_THRESHOLD(ctx) (PLIC_BASE + 0x200000 + (ctx) * 0x1000)
#define PLIC_CLAIM(ctx) (PLIC_BASE + 0x200004 + (ctx) * 0x1000)
#define M_CONTEXT 0u

struct VirtIOMMIOLayout {
    uint32_t magic_value;
    uint32_t version;
    uint32_t device_id;
    uint32_t vendor_id;
    uint32_t device_features;
    uint32_t device_features_sel;
    uint32_t reserved_0[2];
    uint32_t driver_features;
    uint32_t driver_features_sel;
    uint32_t reserved_1[2];
    uint32_t queue_sel;
    uint32_t queue_num_max;
    uint32_t queue_num;
    uint32_t reserved_legacy[2];
    uint32_t queue_ready;
    uint32_t reserved_2[2];
    uint32_t queue_notify;
    uint32_t reserved_3[3];
    uint32_t interrupt_status;
    uint32_t interrupt_ack;
    uint32_t reserved_4[2];
    uint32_t status;
    uint32_t reserved_5[3];
    uint32_t queue_desc_low;
    uint32_t queue_desc_high;
    uint32_t reserved_6[2];
    uint32_t queue_avail_low;
    uint32_t queue_avail_high;
    uint32_t reserved_7[2];
    uint32_t queue_used_low;
    uint32_t queue_used_high;
};

typedef struct {
    uint16_t flags;
    _Atomic uint16_t idx;
    uint16_t ring[QUEUE_SIZE];
    uint16_t used_event;
} __attribute__((aligned(2))) TestAvailRing;

typedef struct {
    uint16_t flags;
    _Atomic uint16_t idx;
    VirtQueueUsedElem ring[QUEUE_SIZE];
    uint16_t avail_event;
} __attribute__((aligned(4))) TestUsedRing;

static volatile struct VirtIOMMIOLayout* const rng =
    (volatile struct VirtIOMMIOLayout*)VIRTIO_MMIO_BASE;

static VirtQueueDesc descriptors[QUEUE_SIZE] __attribute__((aligned(16)));
static TestAvailRing available;
static TestUsedRing used;
static uint8_t first[RNG_BUFFER_SIZE] __attribute__((aligned(16)));
static uint8_t second[RNG_BUFFER_SIZE] __attribute__((aligned(16)));

static volatile uint32_t irq_count;
static volatile uint32_t last_claim;
static volatile uint32_t last_isr;

static inline void mmio_w32(uint64_t address, uint32_t value) {
    *(volatile uint32_t*)address = value;
}

static inline uint32_t mmio_r32(uint64_t address) {
    return *(volatile uint32_t*)address;
}

static void fail_with(const char* message) {
    Log(ERROR, "%s", message);
    fail();
}

void trap_handler(TrapContext* context) {
    uint64_t mcause = read_csr_mcause();
    if (mcause != ((1ull << 63) | 11)) {
        Log(ERROR, "unexpected trap: mcause=%x mtval=%x", mcause, read_csr_mtval());
        fail();
    }

    uint32_t claim = mmio_r32(PLIC_CLAIM(M_CONTEXT));
    last_claim = claim;
    if (claim == VIRTIO_IRQ) {
        uint32_t isr = rng->interrupt_status;
        last_isr = isr;
        rng->interrupt_ack = isr & VIRTIO_MMIO_INT_VRING;
        irq_count++;
    }
    mmio_w32(PLIC_CLAIM(M_CONTEXT), claim);
    __traps_return(context);
}

static void wait_for_irq(uint32_t target) {
    for (uint64_t watchdog = 0; irq_count < target; watchdog++) {
        if (watchdog > 100000000ull) {
            fail_with("timed out waiting for VirtIO-RNG interrupt");
        }
    }
}

static void submit(uint16_t descriptor, uint16_t slot) {
    available.ring[slot % QUEUE_SIZE] = descriptor;
    atomic_store_explicit(&available.idx, slot + 1, memory_order_release);
    rng->queue_notify = 0;
}

static int all_bytes_equal(const uint8_t* buffer, uint32_t len, uint8_t value) {
    for (uint32_t i = 0; i < len; i++) {
        if (buffer[i] != value) {
            return 0;
        }
    }
    return 1;
}

static int buffers_equal(const uint8_t* lhs, const uint8_t* rhs, uint32_t len) {
    for (uint32_t i = 0; i < len; i++) {
        if (lhs[i] != rhs[i]) {
            return 0;
        }
    }
    return 1;
}

int main(void) {
    TEST_START(__func__);

    if (rng->magic_value != 0x74726976 || rng->version != 2) {
        fail_with("VirtIO-MMIO transport was not detected");
    }
    if (rng->device_id != VIRTIO_RNG_DEVICE_ID) {
        Log(ERROR, "expected VirtIO device ID 4, got %d", rng->device_id);
        fail();
    }

    trap_init();
    mmio_w32(PLIC_PRIORITY(VIRTIO_IRQ), 1);
    mmio_w32(PLIC_THRESHOLD(M_CONTEXT), 0);
    mmio_w32(PLIC_ENABLE(M_CONTEXT, VIRTIO_IRQ),
             mmio_r32(PLIC_ENABLE(M_CONTEXT, VIRTIO_IRQ)) |
                 (1u << (VIRTIO_IRQ % 32)));

    rng->status = ACKNOWLEDGE;
    rng->status = ACKNOWLEDGE | DRIVER;
    rng->device_features_sel = 1;
    uint32_t feature_word_1 = rng->device_features;
    if ((feature_word_1 & (1u << (VIRTIO_F_VERSION_1 - 32))) == 0) {
        fail_with("device did not advertise VIRTIO_F_VERSION_1");
    }
    rng->driver_features_sel = 0;
    rng->driver_features = 0;
    rng->driver_features_sel = 1;
    rng->driver_features = 1u << (VIRTIO_F_VERSION_1 - 32);
    rng->status = ACKNOWLEDGE | DRIVER | FEATURES_OK;
    if ((rng->status & FEATURES_OK) == 0) {
        fail_with("VirtIO feature negotiation failed");
    }

    rng->queue_sel = 0;
    if (rng->queue_num_max < QUEUE_SIZE) {
        fail_with("VirtIO-RNG queue is too small");
    }
    rng->queue_num = QUEUE_SIZE;
    rng->queue_desc_low = (uint32_t)(uintptr_t)descriptors;
    rng->queue_desc_high = (uint32_t)((uint64_t)(uintptr_t)descriptors >> 32);
    rng->queue_avail_low = (uint32_t)(uintptr_t)&available;
    rng->queue_avail_high = (uint32_t)((uint64_t)(uintptr_t)&available >> 32);
    rng->queue_used_low = (uint32_t)(uintptr_t)&used;
    rng->queue_used_high = (uint32_t)((uint64_t)(uintptr_t)&used >> 32);
    rng->queue_ready = 1;
    rng->status = ACKNOWLEDGE | DRIVER | FEATURES_OK | DRIVER_OK;

    available.flags = AvailFlagDefault;
    atomic_store_explicit(&available.idx, 0, memory_order_relaxed);
    used.flags = UsedFlagDefault;
    atomic_store_explicit(&used.idx, 0, memory_order_relaxed);

    // First request deliberately uses a two-descriptor chain.
    for (uint32_t i = 0; i < RNG_BUFFER_SIZE; i++) {
        first[i] = 0xa5;
    }
    descriptors[0].paddr = (uint64_t)(uintptr_t)&first[0];
    descriptors[0].len = RNG_BUFFER_SIZE / 2;
    descriptors[0].flags = VIRTQ_DESC_F_WRITE | VIRTQ_DESC_F_NEXT;
    descriptors[0].next = 1;
    descriptors[1].paddr = (uint64_t)(uintptr_t)&first[RNG_BUFFER_SIZE / 2];
    descriptors[1].len = RNG_BUFFER_SIZE / 2;
    descriptors[1].flags = VIRTQ_DESC_F_WRITE;
    descriptors[1].next = 0;

    submit(0, 0);
    wait_for_irq(1);
    uint16_t used_idx = atomic_load_explicit(&used.idx, memory_order_acquire);
    if (last_claim != VIRTIO_IRQ || (last_isr & VIRTIO_MMIO_INT_VRING) == 0) {
        fail_with("PLIC did not deliver the VirtIO-RNG used-ring interrupt");
    }
    if (used_idx != 1 || used.ring[0].id != 0 || used.ring[0].len != RNG_BUFFER_SIZE) {
        fail_with("first VirtIO-RNG used-ring entry is invalid");
    }
    if (all_bytes_equal(first, RNG_BUFFER_SIZE, 0xa5)) {
        fail_with("first RNG buffer was not filled");
    }

    // A second request proves the queue can be reused and returns fresh data.
    for (uint32_t i = 0; i < RNG_BUFFER_SIZE; i++) {
        second[i] = 0xa5;
    }
    descriptors[2].paddr = (uint64_t)(uintptr_t)second;
    descriptors[2].len = RNG_BUFFER_SIZE;
    descriptors[2].flags = VIRTQ_DESC_F_WRITE;
    descriptors[2].next = 0;
    submit(2, 1);
    wait_for_irq(2);
    used_idx = atomic_load_explicit(&used.idx, memory_order_acquire);
    if (used_idx != 2 || used.ring[1].id != 2 || used.ring[1].len != RNG_BUFFER_SIZE) {
        fail_with("second VirtIO-RNG used-ring entry is invalid");
    }
    if (all_bytes_equal(second, RNG_BUFFER_SIZE, 0xa5) ||
        buffers_equal(first, second, RNG_BUFFER_SIZE)) {
        fail_with("second RNG request did not return fresh entropy");
    }

    uint64_t sample = 0;
    for (uint32_t i = 0; i < sizeof(sample); i++) {
        sample = (sample << 8) | first[i];
    }
    printf("device-id=%d irq=%d used=%d bytes=%d+%d\n", rng->device_id, irq_count,
           used_idx, used.ring[0].len, used.ring[1].len);
    printf("sample=%016llx\n", (unsigned long long)sample);
    pass();
    return 0;
}
