# 条带挖掘与自动向量化实验

这个目录把课堂讲解中的核心内容做成了一个可重复运行的小实验：

- `assets/scalar-vs-simd.png`：AI 生成的 16:9 PPT 配图。
- `original-plan.txt`：用户提供的完整 25 分钟讲解方案原稿。
- `image-prompt.md`：生成图片时使用的完整提示词。
- `src/vec_ok.c`：没有跨迭代依赖、适合自动向量化的循环。
- `src/vec_dep.c`：带有 RAW 依赖、通常不能自动向量化的循环。
- `src/strip_mining.c`：用 `N=10, VL=4` 展示两个完整条带和两个尾部元素。
- `run_demo.sh`：编译、运行并收集 GCC 向量化报告和关键汇编。
- `speaker-notes.md`：约 5 分钟的现场演示话术。
- `output/`：脚本生成的程序、报告和汇编文件。

## 快速运行

需要 Linux/macOS、Bash 和 GCC：

```bash
cd /home/dhys/AI/simd_strip_mining_experiment
./run_demo.sh
```

运行后重点看：

1. `vec_ok` 输出是否为 `c[100] = 300.000000`；
2. `output/vec_ok.opt.txt` 是否包含 `loop vectorized`；
3. `output/vec_dep.opt.txt` 是否说明循环存在依赖或未被向量化；
4. `output/vec_ok.s` 中是否出现 `vaddps`、`addps` 或目标平台等价的向量加法指令。

## 课堂结论

条带挖掘把长循环切成与向量宽度匹配的小条带；自动向量化把一个条带中的多次标量操作映射成 SIMD 指令；不能整除的剩余元素由尾部循环处理。跨迭代依赖会破坏并行执行的合法性，因此编译器必须拒绝或改用其他实现。

> 注意：`-march=native` 会针对当前机器生成指令。换一台 CPU，报告中的向量宽度和汇编指令可能不同，这是正常现象。
