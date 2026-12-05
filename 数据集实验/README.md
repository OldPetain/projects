# 第三步：先复现一个 CNN 实验
从项目根目录执行：
mkdir -p results/reproduction/prediction/CNN_Autoencoder

DATA_PATH="$PWD/dataset/processed/e1.npz" \
OUTPUT_DIR="$PWD/results/reproduction/prediction/CNN_Autoencoder" \
EXPERIMENT_NAME=e1 \
STRIDE=15 \
python code/models/cnn_autoencoder.py
成功后应生成：
results/reproduction/prediction/CNN_Autoencoder/e1.csv
results/reproduction/prediction/CNN_Autoencoder/e1_per_class.csv
results/reproduction/prediction/CNN_Autoencoder/e1_threshold.json
查看结果：
sed -n '1,3p' results/reproduction/prediction/CNN_Autoencoder/e1.csv
仓库中的参考结果约为：
F1  ≈ 0.9866
FPR ≈ 0.0544
代码没有固定随机种子，因此小幅差异正常，不应追求逐位一致。

# 第四步：运行三个模型的全部17组实验
确认单个 CNN 成功后再执行：
ROOT="$PWD"

for pair in \
  "CNN_Autoencoder:cnn_autoencoder.py" \
  "LSTM_Autoencoder:lstm_autoencoder.py" \
  "Transformer_Autoencoder:transformer_autoencoder.py"
do
    model="${pair%%:*}"
    script="${pair#*:}"
    output="$ROOT/results/reproduction/prediction/$model"
    mkdir -p "$output"

    for data in "$ROOT"/dataset/processed/*.npz
    do
        exp="$(basename "$data" .npz)"
        echo "运行 $model / $exp"

        DATA_PATH="$data" \
        OUTPUT_DIR="$output" \
        EXPERIMENT_NAME="$exp" \
        STRIDE=15 \
        python "$ROOT/code/models/$script" || exit 1
    done
done
它会依次完成 3 × 17 = 51 次训练。已有结果会自动跳过；强制重跑时增加：
FORCE_RUN=1

# 单个复现
source /home/dhys/数据集实验/venv/bin/activate
ROOT="$PWD"

run_lstm () {
    exp="$1"
    output="$ROOT/results/reproduction/prediction/LSTM_Autoencoder"
    mkdir -p "$output"

    if [[ -s "$output/$exp.csv" && -s "$output/${exp}_per_class.csv" ]]; then
        echo "LSTM 已完成，跳过：$exp"
        return 0
    fi

    CUDA_VISIBLE_DEVICES=0 \
    DATA_PATH="$ROOT/dataset/processed/$exp.npz" \
    OUTPUT_DIR="$output" \
    EXPERIMENT_NAME="$exp" \
    STRIDE=15 \
    python -u "$ROOT/code/models/lstm_autoencoder.py"
}

run_tf () {
    exp="$1"
    output="$ROOT/results/reproduction/prediction/Transformer_Autoencoder"
    mkdir -p "$output"

    if [[ -s "$output/$exp.csv" && -s "$output/${exp}_per_class.csv" ]]; then
        echo "Transformer 已完成，跳过：$exp"
        return 0
    fi

    CUDA_VISIBLE_DEVICES=0 \
    DATA_PATH="$ROOT/dataset/processed/$exp.npz" \
    OUTPUT_DIR="$output" \
    EXPERIMENT_NAME="$exp" \
    STRIDE=15 \
    python -u "$ROOT/code/models/transformer_autoencoder.py"
}
然后建议先继续跑 Transformer，下一条从 e5 开始：
run_tf e5
跑完再一条一条复制：
run_tf g1to2
run_tf g1to3
run_tf g1to4
run_tf g2to1
run_tf g2to3
run_tf g2to4
run_tf g3to1
run_tf g3to2
run_tf g3to4
run_tf g4to1
run_tf g4to2
run_tf g4to3
Transformer 跑完后，再跑 LSTM 剩下的：
run_lstm e2
run_lstm e3
run_lstm e4
run_lstm e5
run_lstm g1to2
run_lstm g1to3
run_lstm g1to4
run_lstm g2to1
run_lstm g2to3
run_lstm g2to4
run_lstm g3to1
run_lstm g3to2
run_lstm g3to4
run_lstm g4to1
run_lstm g4to2
run_lstm g4to3

# 汇总新结果：
python -c "
import os,sys
sys.path.insert(0,'code/experiments')
import run_all_prediction as m
m.DATASET_DIR=os.path.abspath('dataset/processed')
m.RESULTS_DIR=os.path.abspath('results/reproduction/prediction')
m.collect_results()
"
汇总文件位于：
results/reproduction/prediction/all_results.csv
可与仓库的[参考结果](/home/dhys/数据集实验/results/prediction/all_results.csv)比较。

# 第五步：复现自适应阈值核心实验
这些脚本错误地从 code/dataset/processed 读取数据。可以用临时软链接解决，不改源代码：
ln -s ../dataset code/dataset

mkdir -p results/reproduction/adaptive
ln -s ../results/reproduction/adaptive code/results_adaptive
运行核心实验：
python code/experiments/adaptive_threshold.py
再按顺序运行补充实验：
python code/experiments/ablation.py
python code/experiments/multi_seed.py
以下两个脚本强制使用 CUDA；没有可用 GPU 时不能原样运行：
python code/experiments/threshold_k_analysis.py
python code/experiments/paper1_experiments.py
结束后删除临时链接：
unlink code/dataset
unlink code/results_adaptive
核心验收标准：
未校准跨工况 FPR 约 0.89
20 个健康样本校准后 FPR 约 0.005
F1 约 0.89
可与[自适应阈值参考结果](/home/dhys/数据集实验/results/adaptive/adaptive_threshold_results.csv)比较。

# 当前不能原样复现的部分
经典基线
[run_baselines.py (line 23)](/home/dhys/数据集实验/code/experiments/run_baselines.py:23)的数据路径多退了一级；而且[窗口展平 (line 65)](/home/dhys/数据集实验/code/experiments/run_baselines.py:65)会产生“分数数量为标签数量的1024倍”的错误。不修改代码无法可靠重跑。
分类实验
[run_all_models.py (line 24)](/home/dhys/数据集实验/code/classification/run_all_models.py:24)记录的模型目录与实际目录不符，数据目录也不存在；ModernTCN 还缺少 run_with_our_data.py。因此无法完成文档声称的11模型一键复现。
CWRU
仓库没有 data/CWRU_raw/Data 数据，也没有从官方 MAT 文件转换成脚本所需 NPZ 格式的程序；脚本还强制要求 CUDA。
因此，建议你现在先完成“第一至第三步”。CNN e1 成功，是继续全量复现的第一个可靠检查点。

# 查看GPU
python - <<'PY'
import torch
print('PyTorch:', torch.__version__)
print('CUDA runtime:', torch.version.cuda)
print('CUDA available:', torch.cuda.is_available())
if torch.cuda.is_available():
    print('GPU:', torch.cuda.get_device_name(0))
PY


# 最推荐你先读这 5 篇：
1：保形预测基础；
2：保形风险控制；
6：自编码器异常检测；
8：旋转机械故障诊断综述；
16：不确定性故障检测。


# 我建议你选下面 8–10 篇作为核心顶会引用。
推荐核心顶会论文
序号	论文	顶会/年份	用在你报告哪里	PDF
1	Graph Neural Network-Based Anomaly Detection in Multivariate Time Series	AAAI 2021	多变量传感器时间序列异常检测	PDF
2	Anomaly Transformer: Time Series Anomaly Detection with Association Discrepancy	ICLR 2022	无监督时间序列异常检测、Transformer 异常检测	PDF
3	TranAD: Deep Transformer Networks for Anomaly Detection in Multivariate Time Series Data	VLDB 2022	多变量时间序列异常检测、工业监测场景	PDF
4	Autoformer: Decomposition Transformers with Auto-Correlation for Long-Term Series Forecasting	NeurIPS 2021	时间序列 Transformer 建模基础	PDF
5	FEDformer: Frequency Enhanced Decomposed Transformer for Long-term Series Forecasting	ICML 2022	频域增强、时间序列分解建模	PDF
6	TimesNet: Temporal 2D-Variation Modeling for General Time Series Analysis	ICLR 2023	通用时间序列建模、异常检测任务基础	PDF
7	A Time Series is Worth 64 Words: Long-term Forecasting with Transformers	ICLR 2023	Patch 化时间序列 Transformer、长序列建模	PDF
8	iTransformer: Inverted Transformers Are Effective for Time Series Forecasting	ICLR 2024	多变量时间序列建模、变量维度注意力	PDF
9	TS2Vec: Towards Universal Representation of Time Series	AAAI 2022	无监督时间序列表征学习	PDF
10	Learn then Test: Calibrating Predictive Algorithms to Achieve Risk Control	近年风险校准核心方法	保形校准、风险控制、阈值可靠性说明

# 我建议你的开题报告核心引用选这 6 篇就够稳：
[1] GDN
[2] Anomaly Transformer
[4] Autoformer
[6] TimesNet
[8] iTransformer
[10] Learn then Test
其中第 10 篇最贴你的“保形校准/风险控制”创新点。
