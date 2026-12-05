#include <stdio.h>
#include <stdlib.h>

/* 数组长度足够大，便于编译器判断向量化能够带来收益。 */
#define N 1024

#if defined(__GNUC__)
/* 保留独立的 add_ok 函数，方便在生成的汇编中查找循环。 */
__attribute__((noinline))
#endif
void add_ok(const float *restrict a, const float *restrict b,
            float *restrict c, int n) {
    /*
     * restrict 表示本次函数调用期间 a、b、c 指向的数组互不重叠。
     * 每次迭代只读取相同下标的 a、b 并写入 c，不依赖其他迭代，
     * 因而编译器可以安全地把多次标量加法合并成 SIMD 向量加法。
     */
    for (int i = 0; i < n; ++i) {
        c[i] = a[i] + b[i];
    }
}

int main(void) {
    /* 在堆上为三个长度为 N 的 float 数组分配内存。 */
    float *a = malloc(N * sizeof(*a));
    float *b = malloc(N * sizeof(*b));
    float *c = malloc(N * sizeof(*c));

    /* 任意一次分配失败都先释放已成功分配的内存，再结束程序。 */
    if (a == NULL || b == NULL || c == NULL) {
        fprintf(stderr, "allocation failed\n");
        free(a);
        free(b);
        free(c);
        return 1;
    }

    /* 构造容易核对的输入：a[i] = i，b[i] = 2i。 */
    for (int i = 0; i < N; ++i) {
        a[i] = (float)i;
        b[i] = (float)(i * 2);
    }

    /* 正确结果应满足 c[i] = 3i，因此 c[100] 应为 300。 */
    add_ok(a, b, c, N);
    printf("c[100] = %f\n", c[100]);

    /* 释放动态分配的数组，避免内存泄漏。 */
    free(a);
    free(b);
    free(c);
    return 0;
}
