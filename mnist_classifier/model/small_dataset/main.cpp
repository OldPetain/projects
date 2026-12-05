#include "mnist_reader.hpp"
#include "svm_classifier.hpp"
#include "metrics.hpp"
#include <iostream>
#include <algorithm>
#include <vector> // 确保包含了 vector 头文件

int main() {
    auto images_train_full = MNISTReader::load_images("data/train-images-idx3-ubyte");
    auto labels_train_full = MNISTReader::load_labels("data/train-labels-idx1-ubyte");
    auto images_test_full = MNISTReader::load_images("data/t10k-images-idx3-ubyte");
    auto labels_test_full = MNISTReader::load_labels("data/t10k-labels-idx1-ubyte");

    // 定义你要使用的小规模数据集大小
    const size_t SMALL_DATASET_SIZE_TRAIN = 3000;
    const size_t SMALL_DATASET_SIZE_TEST = 500; // 测试集也建议使用小一点的，比如500或1000

    // 截取训练集数据
    std::vector<std::vector<uint8_t>> images_train;
    std::vector<uint8_t> labels_train;
    if (images_train_full.size() >= SMALL_DATASET_SIZE_TRAIN) {
        images_train.assign(images_train_full.begin(), images_train_full.begin() + SMALL_DATASET_SIZE_TRAIN);
        labels_train.assign(labels_train_full.begin(), labels_train_full.begin() + SMALL_DATASET_SIZE_TRAIN);
    } else {
        // 如果原始数据量不够，就用全部数据
        images_train = images_train_full;
        labels_train = labels_train_full;
        std::cout << "训练集数据量小于" << SMALL_DATASET_SIZE_TRAIN << "，使用全部数据。\n";
    }

    // 截取测试集数据
    std::vector<std::vector<uint8_t>> images_test;
    std::vector<uint8_t> labels_test;
    if (images_test_full.size() >= SMALL_DATASET_SIZE_TEST) {
        images_test.assign(images_test_full.begin(), images_test_full.begin() + SMALL_DATASET_SIZE_TEST);
        labels_test.assign(labels_test_full.begin(), labels_test_full.begin() + SMALL_DATASET_SIZE_TEST);
    } else {
        // 如果原始数据量不够，就用全部数据
        images_test = images_test_full;
        labels_test = labels_test_full;
        std::cout << "测试集数据量小于" << SMALL_DATASET_SIZE_TEST << "，使用全部数据。\n";
    }


    auto normalized_train = MNISTReader::normalize_images(images_train);
    auto normalized_test = MNISTReader::normalize_images(images_test);

    SVMClassifier svm;
    std::string model_path = "model/mnist_svm_small_dataset.model"; // 为小数据集模型使用不同的保存路径

    if (!svm.load_model(model_path)) {
        std::cout << "未找到模型，开始训练...\n";
        svm.train(normalized_train, labels_train);
        svm.save_model(model_path);
    } else {
        std::cout << "已加载模型：" << model_path << "\n";
    }

    std::vector<uint8_t> predictions;
    std::vector<std::vector<float>> probabilities;

    for (const auto& img : normalized_test) {
        auto prob = svm.predict_proba(img);
        // 使用 std::max_element 找到最大概率的索引，即预测类别
        auto pred = static_cast<uint8_t>(std::distance(prob.begin(), std::max_element(prob.begin(), prob.end())));
        predictions.push_back(pred);
        probabilities.push_back(prob);
    }

    auto report = evaluate_classification(labels_test, predictions, 10);
    std::cout << "准确率: " << report.accuracy << "\n";
    std::cout << "精确率 (macro): " << report.precision_macro << "\n";
    std::cout << "召回率 (macro): " << report.recall_macro << "\n";
    std::cout << "F1 分数 (macro): " << report.f1_macro << "\n";

    // 注意：这里的模型名称也应该修改，以避免覆盖完整数据集的模型结果
    export_probabilities_to_csv(labels_test, probabilities, "svm_small_dataset");

    return 0;
}