#pragma once
#include <vector>
#include <cstdint>
#include <string>
#include <svm.h>

class SVMClassifier {
public:
    SVMClassifier();
    ~SVMClassifier();

    void train(const std::vector<std::vector<float>>& images,
               const std::vector<uint8_t>& labels);

    uint8_t predict(const std::vector<float>& image) const;
    std::vector<float> predict_proba(const std::vector<float>& image) const;

    bool load_model(const std::string& path);
    void save_model(const std::string& path) const;

    //新增
    void set_params(double C_val, double gamma_val, int probability_flag, int shrinking_flag);

private:
    struct svm_model* model_;
    struct svm_parameter param_;
    int num_classes_;
};
