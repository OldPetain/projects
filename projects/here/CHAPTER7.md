# Chapter 0x07：SIMD 与向量/矩阵计算扩展

本章完成了两个 INT32 RVV 计算内核，并补齐了 HERE 原先缺失的
`vredsum.vs` 整数归约指令：

- 任意长度 INT32 向量点积：`vsetvli + vle32.v + vmul.vv + vredsum.vs`；
- 任意尺寸行主序 INT32 GEMM：使用 `vmacc.vx` 按输出行的列方向分块；
- 4x4 必做矩阵乘法，以及列数不是 VLMAX 整数倍的 3x6 * 6x5 尾部测试；
- 23 元素点积，覆盖多轮 VLA 循环和最后不足一个向量寄存器的尾部。

HERE 当前没有实现向量浮点执行路径，因此实验使用 RVV 整数指令，不使用
`float`/`double` 向量运算。

## 实现位置

- `build.rs`：让生成的 RVV 指令表包含 `vredsum.vs`；
- `src/isa/riscv/instruction/exec_mapping.rs`：把指令映射到归约执行函数；
- `src/isa/riscv/instruction/exec_vector_function.rs`：提取 `vs1/vs2/vd/vm`；
- `src/isa/riscv/vector/arithmetic/mod.rs`：构造 LMUL 源组、单寄存器种子和目标；
- `src/isa/riscv/vector/arithmetic/integer_impl.rs`：实现逐 SEW 的回绕加法规约；
- `src/isa/riscv/vector/arithmetic/integer_test.rs`：归约语义单元测试；
- `test_resources/include/rvv_test.h`：VLA 点积和通用 GEMM 内核；
- `test_resources/src/vector_kernels.c`：标量参考实现、数据生成与端到端验收。

## `vredsum.vs` 语义

```text
vd[0] = vs1[0] + sum(所有未被 mask 屏蔽的 vs2[0..vl-1])
```

实现覆盖以下约束：

- SEW=8/16/32/64 使用同宽回绕加法；
- `vs2` 使用当前 LMUL，`vs1` 和 `vd` 各占一个物理向量寄存器；
- `vd` 可以与任一源寄存器或 `v0` 重叠，执行前会先快照源数据和 mask；
- mask 关闭的源元素不参与归约，但 `vs1[0]` 始终参与；
- `vd[1..]` 遵循 `vta` 的 tail-agnostic/tail-undisturbed 策略；
- `vl=0` 时完全不修改目标；
- 归约不可从非零 `vstart` 恢复，此时触发非法指令异常。

## 向量长度无关的点积

`rvv_dot_i32()` 不假设 VLEN。每轮通过 `vsetvli` 取得当前可处理元素数：

```text
remaining -> vsetvli(e32,m1) -> vl
          -> load A/B -> vmul.vv
          -> 以上一轮标量和为 seed 执行 vredsum.vs
          -> vmv.x.s 取回累计值 -> remaining -= vl
```

因此同一个 ELF 可在不同 VLEN 的实现上运行。当前 HERE 的 VLEN=128，E32/M1
每轮最多处理 4 个元素；23 元素用例会执行 6 轮，最后一轮 `vl=3`。

## 行向量 GEMM

对于 `C[M,N] = A[M,K] * B[K,N]`，`rvv_gemm_i32()` 以 C 的一段连续列为
一个向量：

```text
for i in rows(A):
  for j in VLA chunks(columns(B)):
    v24 = 0
    for p in K:
      v8  = B[p, j:j+vl]
      v24 = v24 + A[i,p] * v8       # vmacc.vx
    C[i, j:j+vl] = v24
```

该布局不需要转置 B，也没有标量内层乘加；当 N 不是 VLMAX 的整数倍时，最后
一轮 `vsetvli` 自动缩短 `vl`。

## 构建和运行

在仓库根目录执行：

```bash
make -C test_resources bin/vector_kernels.elf dump/vector_kernels.dump

# 确认关键指令确实进入 ELF，而不是由标量 C 循环代替
rg 'vredsum\.vs|vmacc\.vx' test_resources/dump/vector_kernels.dump

cargo run --release -- \
  --isa=RV64GCV \
  test_resources/bin/vector_kernels.elf \
  --max-cycles=200000000
```

预期关键输出：

```text
dot_i32 (n=23): -120 PASS
gemm_i32_4x4/vmacc.vx (4x4 * 4x4): PASS
gemm_i32_tail/vmacc.vx (3x6 * 6x5): PASS
vector kernels ok
PASS
```

如果使用预编译 Release，必须确认其已经包含本章新增的 `vredsum.vs`；当前仓库
应优先使用上述源码构建方式。

## 测试

```bash
# 本章要求的向量运算测试
cargo test vector_op

# 归约专项测试
cargo test vector_op_integer_reduction

# 全项目回归
cargo test
```

归约专项测试覆盖：

1. LMUL=2 源组和单寄存器 seed/result；
2. mask 与 tail 策略；
3. SEW=8 的回绕加法，以及 `vl=0` 目标不变；
4. 非零 `vstart` 非法指令；
5. 目标和源寄存器合法重叠。

此外还有一项从原始 32 位编码开始的 decode/execute 测试，覆盖指令表生成、
RVV 解码、执行映射、PC 前进以及最终寄存器结果。
