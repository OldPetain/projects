#include "custom_ops.h"
#include "io.h"

#include <stdint.h>

typedef struct {
    uint32_t lhs;
    uint32_t rhs;
} TestCase;

static const TestCase test_cases[] = {
    {0x00000000, 0x00000000},
    {0xffffffff, 0xffffffff},
    {0x01020304, 0x05060708},
    {0xff01fe02, 0x01ff02fe},
    {0x80808080, 0x80808080},
    {0x000000ff, 0x00000001},
    {0x12345678, 0x87654321},
    {0xdeadbeef, 0x10203040},
};

static uint32_t golden_padd8(uint32_t lhs, uint32_t rhs) {
    uint32_t result = 0;

    for (int lane = 0; lane < 4; lane++) {
        int shift = lane * 8;
        uint8_t lhs_lane = (uint8_t)(lhs >> shift);
        uint8_t rhs_lane = (uint8_t)(rhs >> shift);
        uint8_t result_lane = (uint8_t)(lhs_lane + rhs_lane);
        result |= (uint32_t)result_lane << shift;
    }

    return result;
}

static uint32_t golden_psub8(uint32_t lhs, uint32_t rhs) {
    uint32_t result = 0;

    for (int lane = 0; lane < 4; lane++) {
        int shift = lane * 8;
        uint8_t lhs_lane = (uint8_t)(lhs >> shift);
        uint8_t rhs_lane = (uint8_t)(rhs >> shift);
        uint8_t result_lane = (uint8_t)(lhs_lane - rhs_lane);
        result |= (uint32_t)result_lane << shift;
    }

    return result;
}

static uint32_t golden_pdot8(uint32_t lhs, uint32_t rhs) {
    uint32_t result = 0;

    for (int lane = 0; lane < 4; lane++) {
        int shift = lane * 8;
        uint32_t lhs_lane = (lhs >> shift) & 0xff;
        uint32_t rhs_lane = (rhs >> shift) & 0xff;
        result += lhs_lane * rhs_lane;
    }

    return result;
}

static int report_result(const char* instruction, uint32_t hardware, uint32_t software) {
    int passed = hardware == software;
    printf("  %s: HW=%08x SW=%08x  %s\n",
           instruction,
           (unsigned int)hardware,
           (unsigned int)software,
           passed ? "PASS" : "FAIL");
    return passed;
}

int main(void) {
    int passed = 0;
    int total = 0;
    int case_count = (int)(sizeof(test_cases) / sizeof(test_cases[0]));

    TEST_START("Chapter 0x03 backend and Golden Model verification");

    for (int index = 0; index < case_count; index++) {
        uint32_t lhs = test_cases[index].lhs;
        uint32_t rhs = test_cases[index].rhs;

        printf("Case %d: lhs=%08x rhs=%08x\n",
               index,
               (unsigned int)lhs,
               (unsigned int)rhs);

        passed += report_result("padd8", padd8(lhs, rhs), golden_padd8(lhs, rhs));
        total++;
        passed += report_result("psub8", psub8(lhs, rhs), golden_psub8(lhs, rhs));
        total++;
        passed += report_result("pdot8", pdot8(lhs, rhs), golden_pdot8(lhs, rhs));
        total++;
    }

    printf("\nGolden Model summary: %d/%d checks passed.\n", passed, total);
    if (passed == total)
        pass();
    else
        fail();

    return 0;
}
