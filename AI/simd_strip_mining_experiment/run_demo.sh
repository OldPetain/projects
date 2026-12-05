#!/usr/bin/env bash
# 使用当前环境中的 Bash 解释执行本脚本；env 会从 PATH 中查找 bash。

# -e：任意未处理的命令失败时立即停止，避免带着错误结果继续演示。
# -u：读取未定义变量时立即报错，帮助发现变量名拼写错误。
set -eu

# $0 是启动脚本时使用的路径；dirname 取出脚本所在目录。
# CDPATH= 防止用户自定义的 CDPATH 干扰 cd，-- 防止路径被误认为选项。
# pwd 返回绝对路径，$(...) 再把结果保存到 project_dir。
# 因此无论从哪个目录启动脚本，后续路径都以项目目录为基准。
project_dir="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"

# 保存源码目录和输出目录的绝对路径，避免后面重复拼接路径。
src_dir="$project_dir/src"
out_dir="$project_dir/output"

# 创建输出目录；-p 表示目录已存在时也不报错，并可创建缺失的父目录。
mkdir -p "$out_dir"

# command -v gcc 查询 PATH 中是否存在 gcc。
# ! 对检查结果取反；>/dev/null 2>&1 丢弃正常输出和错误输出。
# 如果没有找到 GCC，则在标准错误中给出提示并以状态码 1 结束脚本。
if ! command -v gcc >/dev/null 2>&1; then
    # >&2 把提示写到标准错误，而不是标准输出。
    echo "错误：未找到 gcc。请先安装 GCC。" >&2
    # 非零退出码表示脚本执行失败。
    exit 1
fi

# echo 打印当前阶段标题。
echo "[1/5] 平台与 SIMD 能力"

# uname -m 输出处理器架构，例如 x86_64 或 aarch64；$(...) 嵌入其结果。
echo "architecture: $(uname -m)"

# [ -r 文件 ] 检查当前用户是否可以读取 Linux 的 CPU 信息文件。
if [ -r /proc/cpuinfo ]; then
    # grep -Eo：使用扩展正则，只输出匹配到的 SIMD 能力标志。
    # sort -u：排序并去重，因为 /proc/cpuinfo 会为每个核心重复列出标志。
    # paste -sd ' ' -：把多行标志连接为一行，并用空格分隔。
    # || true：即使 grep 没有匹配项也返回成功，防止 set -e 提前结束脚本。
    # $(...)：捕获整条管道的输出并保存到 flags。
    flags="$(grep -Eo 'avx512f|avx2|avx|sse4_2|neon|asimd' /proc/cpuinfo | sort -u | paste -sd ' ' - || true)"

    # ${flags:-文字}：flags 为空或未定义时显示后面的默认提示。
    echo "detected flags: ${flags:-未在 /proc/cpuinfo 中检测到常见标志}"
fi

# 不带参数的 echo 输出一个空行，让各阶段更容易辨认。
echo
echo "[2/5] 编译并运行可向量化版本"

# GCC 会追加优化报告；先清空文件，避免多次演示后内容重复。
# : 是不执行任何实际操作的 Shell 内建命令；> 将目标文件截断为零字节。
: > "$out_dir/vec_ok.opt.txt"

# 编译 vec_ok.c 并生成可执行文件：
# -O3                         开启高级优化和自动向量化。
# -march=native               针对当前 CPU 支持的指令集生成代码。
# -Wall -Wextra               开启常用及额外编译警告。
# -fopt-info-vec-optimized=…  把成功向量化的信息写入指定报告。
# -o …                        指定生成的可执行文件路径。
# 行尾的反斜杠表示下一行仍属于同一条 gcc 命令。
gcc -O3 -march=native -Wall -Wextra \
    -fopt-info-vec-optimized="$out_dir/vec_ok.opt.txt" \
    "$src_dir/vec_ok.c" -o "$out_dir/vec_ok"

# 直接执行刚生成的程序，验证向量化后计算结果仍然正确。
"$out_dir/vec_ok"

# cat 将成功向量化报告完整输出到终端。
cat "$out_dir/vec_ok.opt.txt"

echo
echo "[3/5] 编译依赖版本并查看未向量化原因"

# 清空上一次运行留下的失败报告，避免诊断信息重复累积。
: > "$out_dir/vec_dep.opt.txt"

# 编译 vec_dep.c：
# -c                         只编译成目标文件，不进行链接；该源码没有 main。
# -fopt-info-vec-missed=…    把未能向量化的诊断写入指定报告。
# 其余优化、CPU 和警告选项与上面的编译命令相同。
gcc -O3 -march=native -Wall -Wextra -c \
    -fopt-info-vec-missed="$out_dir/vec_dep.opt.txt" \
    "$src_dir/vec_dep.c" -o "$out_dir/vec_dep.o"

# 显示编译器拒绝向量化的诊断，例如 couldn't vectorize loop。
cat "$out_dir/vec_dep.opt.txt"

echo
echo "[4/5] 生成汇编并搜索常见向量指令"

# -S 表示编译到汇编阶段后停止，不生成目标文件或可执行文件。
# 输出的 vec_ok.s 可用于检查 C 循环最终变成了哪些机器指令。
gcc -O3 -march=native -S "$src_dir/vec_ok.c" -o "$out_dir/vec_ok.s"

# grep -E 使用扩展正则搜索常见的向量浮点加法：
# v?addps 匹配 x86 的 addps 或 vaddps；fadd[空白]+v 匹配部分 ARM 向量汇编形式。
# head -n 10 只保留前 10 个匹配项，避免现场输出过长。
# 如果没有匹配项，|| 会执行后面的 echo，提示用户手动检查汇编文件。
grep -E 'v?addps|fadd[[:space:]]+v' "$out_dir/vec_ok.s" | head -n 10 || \
    echo "未匹配到预设指令名；请直接查看 $out_dir/vec_ok.s"

echo
echo "[5/5] 运行手写条带挖掘示例"

# 使用 -O0 关闭优化，让示例尽量保持源码中的两层条带结构，便于教学观察。
# -Wall -Wextra 继续检查潜在问题，-o 指定演示程序的输出路径。
gcc -O0 -Wall -Wextra "$src_dir/strip_mining.c" -o "$out_dir/strip_mining"

# 执行示例，打印两个完整条带、标量尾部以及最终计算结果。
"$out_dir/strip_mining"

echo
# 输出产物目录，方便继续查看报告、目标文件和汇编代码。
echo "实验完成。所有产物位于：$out_dir"
