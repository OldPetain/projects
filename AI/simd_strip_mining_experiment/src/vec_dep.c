#if defined(__GNUC__)
/* 保留独立函数，便于单独生成并分析编译器的向量化报告。 */
__attribute__((noinline))
#endif
void add_dep(float *a, const float *b, int n) {
    /*
     * 这是一个循环携带的 RAW（Read After Write，写后读）依赖：
     * 本次迭代计算 a[i] 时，必须读取上一次迭代刚写入的 a[i - 1]。
     * 多个迭代不能直接同时执行，否则可能读到尚未更新的旧值，
     * 所以编译器通常会拒绝把这个循环改写为 SIMD 向量运算。
     *
     * 本文件没有 main；演示脚本只把它编译成目标文件并查看诊断信息。
     */
    for (int i = 1; i < n; ++i) {
        a[i] = a[i - 1] + b[i];
    }
}
