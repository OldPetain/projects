#include <stdio.h>

/*
 * N 是总迭代次数，VL（Vector Length）表示一个条带包含的元素数。
 * 这里故意令 N 不能被 VL 整除，以便演示尾部循环：10 = 2 * 4 + 2。
 */
enum { N = 10, VL = 4 };

int main(void) {
    float a[N];
    float b[N];
    /* 零初始化输出数组，便于发现遗漏计算的元素。 */
    float c[N] = {0};

    /* 构造输入：a = 0..9，b = 10..19。 */
    for (int k = 0; k < N; ++k) {
        a[k] = (float)k;
        b[k] = (float)(10 + k);
    }

    int i = 0;

    /*
     * 向量主循环（外层）：每次跨过 VL 个元素。
     * 条件 i + VL <= N 保证当前条带是完整的，不会越过数组末尾。
     */
    for (; i + VL <= N; i += VL) {
        printf("vector strip: [%d, %d)\n", i, i + VL);

        /*
         * 条带内部的 VL 次标量操作。
         * 这段代码用于展示条带结构；真实自动向量化时，编译器会尝试
         * 用一条或少量 SIMD 指令替代这里的多次标量操作。
         */
        for (int j = 0; j < VL; ++j) {
            c[i + j] = a[i + j] + b[i + j];
        }
    }

    /* 标量尾部循环：处理不足一个完整条带的剩余元素。 */
    for (; i < N; ++i) {
        printf("scalar tail:  index %d\n", i);
        c[i] = a[i] + b[i];
    }

    /* 打印全部结果，预期为 10、12、14、...、28。 */
    printf("result:");
    for (int k = 0; k < N; ++k) {
        printf(" %.0f", c[k]);
    }
    putchar('\n');
    return 0;
}
