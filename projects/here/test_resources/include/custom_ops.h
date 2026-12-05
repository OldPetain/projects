#ifndef CUSTOM_OPS_H
#define CUSTOM_OPS_H

#include <stdint.h>

/*
 * Four-lane, unsigned 8-bit packed operations on the low 32 bits.
 * All three instructions use custom-0 (opcode 0x0b) and funct7 0.
 */
static inline uint32_t padd8(uint32_t lhs, uint32_t rhs) {
    uintptr_t result;
    uintptr_t lhs_reg = lhs;
    uintptr_t rhs_reg = rhs;

    __asm__ volatile(
        ".insn r 0x0b, 0, 0, %0, %1, %2"
        : "=r"(result)
        : "r"(lhs_reg), "r"(rhs_reg));
    return (uint32_t)result;
}

static inline uint32_t psub8(uint32_t lhs, uint32_t rhs) {
    uintptr_t result;
    uintptr_t lhs_reg = lhs;
    uintptr_t rhs_reg = rhs;

    __asm__ volatile(
        ".insn r 0x0b, 1, 0, %0, %1, %2"
        : "=r"(result)
        : "r"(lhs_reg), "r"(rhs_reg));
    return (uint32_t)result;
}

static inline uint32_t pdot8(uint32_t lhs, uint32_t rhs) {
    uintptr_t result;
    uintptr_t lhs_reg = lhs;
    uintptr_t rhs_reg = rhs;

    __asm__ volatile(
        ".insn r 0x0b, 2, 0, %0, %1, %2"
        : "=r"(result)
        : "r"(lhs_reg), "r"(rhs_reg));
    return (uint32_t)result;
}

#endif
