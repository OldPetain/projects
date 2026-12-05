#include "mnist_reader.hpp"
#include "svm_classifier.hpp"
#include "metrics.hpp"
#include <iostream>
#include <algorithm>
#include <vector>
#include <numeric> // 用于 std::iota
#include <random>  // 用于 std::mt19937 和 std::shuffle

// 定义一个结构体来存储最佳参数和对应的性能
struct BestParams
{
    double C;
    double gamma;
    float accuracy;
    float precision;
    float recall;
    float f1;
};

// 实现 K-折交叉验证函数
// 返回该参数组合下的平均准确率
float run_k_fold_cross_validation(
    const std::vector<std::vector<float>> &all_images,
    const std::vector<uint8_t> &all_labels,
    int k_folds,
    double C_val,
    double gamma_val,
    int num_classes)
{
    if (all_images.empty() || all_labels.empty() || all_images.size() != all_labels.size())
    {
        std::cerr << "交叉验证数据无效！\n";
        return 0.0f;
    }

    float total_accuracy = 0.0f;
    int num_samples = all_images.size();
    int fold_size = num_samples / k_folds;

    // 创建一个索引序列并打乱，用于分割数据
    std::vector<int> indices(num_samples);
    std::iota(indices.begin(), indices.end(), 0); // 填充 0, 1, ..., num_samples-1
    // 创建一个高质量的随机数生成器
    std::random_device rd; // 用于获取真随机数种子
    std::mt19937 g(rd());  // 使用 Mersenne Twister 引擎

    std::shuffle(indices.begin(), indices.end(), g); // 使用 std::shuffle 和自定义随机数生成器

    for (int i = 0; i < k_folds; ++i)
    {
        std::cout << "  - Fold " << i + 1 << "/" << k_folds << " training..." << std::endl;

        std::vector<std::vector<float>> train_images_fold;
        std::vector<uint8_t> train_labels_fold;
        std::vector<std::vector<float>> val_images_fold;
        std::vector<uint8_t> val_labels_fold;

        // 根据打乱的索引来构建训练集和验证集
        for (int j = 0; j < num_samples; ++j)
        {
            if (j >= i * fold_size && j < (i + 1) * fold_size && (i + 1) * fold_size <= num_samples)
            {
                // 当前折作为验证集
                val_images_fold.push_back(all_images[indices[j]]);
                val_labels_fold.push_back(all_labels[indices[j]]);
            }
            else
            {
                // 其他折作为训练集
                train_images_fold.push_back(all_images[indices[j]]);
                train_labels_fold.push_back(all_labels[indices[j]]);
            }
        }

        // 处理最后不足一折的情况，将剩余数据添加到最后一折的训练集中
        if (i == k_folds - 1 && num_samples % k_folds != 0)
        {
            for (int j = (i + 1) * fold_size; j < num_samples; ++j)
            {
                train_images_fold.push_back(all_images[indices[j]]);
                train_labels_fold.push_back(all_labels[indices[j]]);
            }
        }

        SVMClassifier fold_svm;
        // 设置当前循环的 C 和 gamma 参数
        // 交叉验证时通常关闭概率估计 (probability = 0) 和 shrinking = 0 以加速
        fold_svm.set_params(C_val, gamma_val, 0, 0); // 在 CV 阶段不计算概率，并尝试关闭 shrinking

        try
        {
            fold_svm.train(train_images_fold, train_labels_fold);
        }
        catch (const std::runtime_error &e)
        {
            std::cerr << "训练失败 (C=" << C_val << ", G=" << gamma_val << ", Fold " << i + 1 << "): " << e.what() << std::endl;
            return 0.0f; // 训练失败，返回 0 准确率
        }

        std::vector<uint8_t> fold_predictions;
        for (const auto &img : val_images_fold)
        {
            fold_predictions.push_back(fold_svm.predict(img));
        }

        auto report = evaluate_classification(val_labels_fold, fold_predictions, num_classes);
        total_accuracy += report.accuracy;
        std::cout << "  - Fold " << i + 1 << " Accuracy: " << report.accuracy << std::endl;
    }

    return total_accuracy / k_folds; // 返回平均准确率
}

int main() {
    // --- 修改点 1：加载完整数据集 ---
    auto images_train_full = MNISTReader::load_images("data/train-images-idx3-ubyte");
    auto labels_train_full = MNISTReader::load_labels("data/train-labels-idx1-ubyte");
    auto images_test_full = MNISTReader::load_images("data/t10k-images-idx3-ubyte");
    auto labels_test_full = MNISTReader::load_labels("data/t10k-labels-idx1-ubyte");

    // --- 修改点 2：定义小数据集大小用于粗略搜索 ---
    const size_t SMALL_TRAIN_SIZE = 5000; // 示例：使用 5000 张图片进行粗略搜索
    const size_t SMALL_TEST_SIZE = 1000;   // 示例：使用 1000 张图片进行初步测试

    // --- 修改点 3：截取数据用于粗略搜索和交叉验证 ---
    // 训练集截取
    std::vector<std::vector<uint8_t>> images_train_subset;
    std::vector<uint8_t> labels_train_subset;
    if (images_train_full.size() >= SMALL_TRAIN_SIZE) {
        images_train_subset.assign(images_train_full.begin(), images_train_full.begin() + SMALL_TRAIN_SIZE);
        labels_train_subset.assign(labels_train_full.begin(), labels_train_full.begin() + SMALL_TRAIN_SIZE);
    } else {
        images_train_subset = images_train_full;
        labels_train_subset = labels_train_full;
        std::cout << "注意：原始训练集小于 " << SMALL_TRAIN_SIZE << "，将使用全部数据进行粗略搜索。\n";
    }

    // 测试集截取 (仅用于网格搜索后的初步评估，最终评估仍用完整测试集)
    std::vector<std::vector<uint8_t>> images_test_subset;
    std::vector<uint8_t> labels_test_subset;
    if (images_test_full.size() >= SMALL_TEST_SIZE) {
        images_test_subset.assign(images_test_full.begin(), images_test_full.begin() + SMALL_TEST_SIZE);
        labels_test_subset.assign(labels_test_full.begin(), labels_test_full.begin() + SMALL_TEST_SIZE);
    } else {
        images_test_subset = images_test_full;
        labels_test_subset = labels_test_full;
        std::cout << "注意：原始测试集小于 " << SMALL_TEST_SIZE << "，将使用全部数据进行初步评估。\n";
    }

    // --- 修改点 4：对截取后的数据进行归一化 ---
    auto normalized_train_subset = MNISTReader::normalize_images(images_train_subset);
    auto normalized_test_subset = MNISTReader::normalize_images(images_test_subset);

    // --- 修改点 5：定义用于粗略网格搜索的 C 和 gamma 参数范围 ---
    // 这些值可以根据你的初步测试结果进行调整
    std::vector<double> C_values = {1.0, 10.0, 100.0, 1000.0}; // 示例 C 值
    std::vector<double> gamma_values = {0.0001, 0.001, 0.01, 0.1}; // 示例 gamma 值

    int k_folds = 5; // K-折交叉验证的折数
    int num_classes = 10; // MNIST 是 10 个类别

    BestParams best_params = {0.0, 0.0, 0.0f, 0.0f, 0.0f, 0.0f};

    std::cout << "\n--- 开始在小数据集上进行粗略网格搜索和交叉验证 ---\n";
    for (double c_val : C_values) {
        for (double gamma_val : gamma_values) {
            std::cout << "\n测试参数: C = " << c_val << ", Gamma = " << gamma_val << std::endl;
            // 将截取后的数据传入交叉验证函数
            float current_avg_accuracy = run_k_fold_cross_validation(
                normalized_train_subset, labels_train_subset, k_folds,
                c_val, gamma_val, num_classes
            );

            std::cout << "平均准确率: " << current_avg_accuracy << std::endl;

            // 更新最佳参数
            if (current_avg_accuracy > best_params.accuracy) {
                best_params.accuracy = current_avg_accuracy;
                best_params.C = c_val;
                best_params.gamma = gamma_val;
            }
        }
    }

    std::cout << "\n--- 粗略网格搜索和交叉验证完成 ---\n";
    std::cout << "最佳参数 (在小数据集上): C = " << best_params.C << ", Gamma = " << best_params.gamma << std::endl;
    std::cout << "最佳平均准确率 (在小数据集上): " << best_params.accuracy << std::endl;

    // --- 修改点 6：使用完整数据集和最佳参数训练最终模型 ---
    std::cout << "\n--- 使用完整数据集和最佳参数训练最终模型 ---\n";
    SVMClassifier final_svm;
    // 最终模型通常会开启概率估计 (probability = 1)
    // shrinking 参数可以根据交叉验证时的结果来设置，如果 warnings 很多，可以尝试 0
    final_svm.set_params(best_params.C, best_params.gamma, 1, 1); 

    std::string final_model_path = "model/mnist_svm_final_model.model";
    if (!final_svm.load_model(final_model_path)) {
        std::cout << "未找到最终模型，开始训练...\n";
        // 传递完整的训练数据
        final_svm.train(MNISTReader::normalize_images(images_train_full), labels_train_full); 
        final_svm.save_model(final_model_path);
    } else {
        std::cout << "已加载最终模型：" << final_model_path << "\n";
    }

    // --- 修改点 7：在完整测试集上评估最终模型 ---
    std::vector<uint8_t> predictions;
    std::vector<std::vector<float>> probabilities;

    // 确保 predict_proba 能够正常工作 (param_.probability 必须是 1)
    try {
        for (const auto& img : MNISTReader::normalize_images(images_test_full)) { // 传递完整的测试数据
            auto prob = final_svm.predict_proba(img);
            auto pred = static_cast<uint8_t>(std::distance(prob.begin(), std::max_element(prob.begin(), prob.end())));
            predictions.push_back(pred);
            probabilities.push_back(prob);
        }
    } catch (const std::runtime_error& e) {
        std::cerr << "预测概率失败: " << e.what() << ". 尝试使用 predict 代替。\n";
        predictions.clear(); // 清空，重新用 predict
        for (const auto& img : MNISTReader::normalize_images(images_test_full)) {
            predictions.push_back(final_svm.predict(img));
        }
        probabilities.clear(); // 无法获取概率
    }

    auto final_report = evaluate_classification(labels_test_full, predictions, 10);
    std::cout << "\n--- 最终模型在完整测试集上的表现 ---\n";
    std::cout << "准确率: " << final_report.accuracy << "\n";
    std::cout << "精确率 (macro): " << final_report.precision_macro << "\n";
    std::cout << "召回率 (macro): " << final_report.recall_macro << "\n";
    std::cout << "F1 分数 (macro): " << final_report.f1_macro << "\n";

    // --- 修改点 8：导出最终模型的预测概率 ---
    if (!probabilities.empty() && predictions.size() == probabilities.size()) {
        export_probabilities_to_csv(labels_test_full, probabilities, "svm_final_model");
    } else {
        std::cout << "未导出概率，因为概率数据不可用或不匹配。\n";
    }

    return 0;
}