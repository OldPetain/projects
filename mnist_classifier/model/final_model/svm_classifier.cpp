#include "svm_classifier.hpp"
#include <stdexcept>
#include <iostream>
#include <fstream>
#include <sstream>
#include <filesystem>
#include <regex>
namespace fs = std::filesystem;

void chinese_info(const char* s) {
    std::string str(s);

    if (str.find("optimization finished") != std::string::npos) {
        std::cout << "\n优化完成" << std::endl;

        std::regex iter_regex(R"(#iter\s*=\s*(\d+))");
        std::smatch match;
        if (std::regex_search(str, match, iter_regex)) {
            std::cout << "迭代次数：" << match[1] << std::endl;
        }

    } else if (str.find("nu =") != std::string::npos) {
        std::regex nu_regex(R"(nu\s*=\s*([0-9.]+))");
        std::smatch match;
        if (std::regex_search(str, match, nu_regex)) {
            std::cout << "ν 参数：" << match[1] << std::endl;                      
        }

    } else if (str.find("obj =") != std::string::npos) {
        std::regex obj_rho_regex(R"(obj\s*=\s*([-0-9.]+),\s*rho\s*=\s*([-0-9.]+))");
        std::smatch match;
        if (std::regex_search(str, match, obj_rho_regex)) {
            std::cout << "目标函数：" << match[1]  << std::endl;
            std::cout << "偏置项 rho：" << match[2]  << std::endl;
        }

    } else if (str.find("nSV =") != std::string::npos && str.find("nBSV =") != std::string::npos) {
        std::regex sv_regex(R"(nSV\s*=\s*(\d+),\s*nBSV\s*=\s*(\d+))");
        std::smatch match;
        if (std::regex_search(str, match, sv_regex)) {
            std::cout << "支持向量数：" << match[1] << std::endl;
            std::cout << "边界支持向量：" << match[2] << std::endl;
        }

    } else if (str.find("Total nSV") != std::string::npos) {
        std::regex total_sv_regex(R"(Total nSV\s*=\s*(\d+))");
        std::smatch match;
        if (std::regex_search(str, match, total_sv_regex)) {
            std::cout << "总支持向量数：" << match[1] << std::endl;
        }

    } else {
        std::cout << str;
    }
}

static void print_chinese_info(const char* s) {
    chinese_info(s);
}

// param_ 用于存储训练参数
SVMClassifier::SVMClassifier() : model_(nullptr), num_classes_(10) {
    param_.svm_type = C_SVC;
    param_.kernel_type = RBF;
    param_.degree = 3;
    param_.gamma = 0.05; // 默认值，将被 set_params 覆盖
    param_.coef0 = 0;
    param_.C = 1;         // 默认值，将被 set_params 覆盖
    param_.nu = 0.5;
    param_.cache_size = 100;
    param_.eps = 1e-3;
    param_.p = 0.1;
    param_.shrinking = 1; // 默认值，将被 set_params 覆盖
    param_.probability = 1; // 默认值，将被 set_params 覆盖
    param_.nr_weight = 0;
    param_.weight_label = nullptr;
    param_.weight = nullptr;
}

SVMClassifier::~SVMClassifier() {
    if (model_) svm_free_and_destroy_model(&model_);
}

void SVMClassifier::train(const std::vector<std::vector<float>>& images,
                          const std::vector<uint8_t>& labels) {
    int num_samples = images.size();
    if (num_samples == 0) {
        std::cerr << "错误：训练数据为空！\n";
        return;
    }
    int dim = images[0].size();

    struct svm_problem prob;//定义svm_problem结构体，用于存储训练数据
    prob.l = num_samples;
    prob.y = new double[num_samples];
    prob.x = new struct svm_node*[num_samples];

    for (int i = 0; i < num_samples; ++i) {
        prob.y[i] = labels[i];
        prob.x[i] = new svm_node[dim + 1];
        for (int j = 0; j < dim; ++j) {
            prob.x[i][j].index = j + 1;
            prob.x[i][j].value = images[i][j];
        }
        prob.x[i][dim].index = -1;
    }

    const char* error_msg = svm_check_parameter(&prob, &param_);
    if (error_msg) {
        // 在训练前释放内存，避免内存泄漏
        for (int i = 0; i < num_samples; ++i) {
            delete[] prob.x[i];
        }
        delete[] prob.x;
        delete[] prob.y;
        throw std::runtime_error(error_msg);
    }

    std::cout << "开始训练支持向量机模型...\n";
    svm_set_print_string_function(print_chinese_info);
    
    // 如果模型已存在，先释放旧模型
    if (model_) {
        svm_free_and_destroy_model(&model_);
        model_ = nullptr; // 确保指针为空，防止悬空指针
    }

    model_ = svm_train(&prob, &param_);

    std::cout << "训练完成。\n";

    for (int i = 0; i < num_samples; ++i) {
        delete[] prob.x[i];
    }
    delete[] prob.x;
    delete[] prob.y;
}

uint8_t SVMClassifier::predict(const std::vector<float>& image) const {
    if (!model_) {
        throw std::runtime_error("模型未加载或未训练。无法进行预测。");
    }
    int dim = image.size();
    svm_node* x = new svm_node[dim + 1];
    for (int i = 0; i < dim; ++i) {
        x[i].index = i + 1;
        x[i].value = image[i];
    }
    x[dim].index = -1;
    double label = svm_predict(model_, x);
    delete[] x;
    return static_cast<uint8_t>(label);
}

std::vector<float> SVMClassifier::predict_proba(const std::vector<float>& image) const {
    if (!model_ || param_.probability != 1) {
        throw std::runtime_error("模型未加载，或未开启概率估计 (param_.probability != 1)。无法进行概率预测。");
    }
    int dim = image.size();
    svm_node* x = new svm_node[dim + 1];
    for (int i = 0; i < dim; ++i) {
        x[i].index = i + 1;
        x[i].value = image[i];
    }
    x[dim].index = -1;

    std::vector<float> probs(num_classes_, 0.0f);
    double* prob_estimates = new double[num_classes_];
    svm_predict_probability(model_, x, prob_estimates);

    for (int i = 0; i < num_classes_; ++i) {
        probs[i] = static_cast<float>(prob_estimates[i]);
    }

    delete[] x;
    delete[] prob_estimates;
    return probs;
}

bool SVMClassifier::load_model(const std::string& path) {
    if (!fs::exists(path)) return false;
    // 如果模型已存在，先释放旧模型
    if (model_) {
        svm_free_and_destroy_model(&model_);
        model_ = nullptr;
    }
    model_ = svm_load_model(path.c_str());
    // 检查模型是否加载成功，并根据模型设置 num_classes_
    if (model_) {
        num_classes_ = svm_get_nr_class(model_);
        // 从加载的模型中读取参数，特别是 probability 标志
        // LIBSVM 模型文件中不直接存储 param_.probability，但我们可以根据是否有概率信息来判断
        // 更准确的判断需要检查 svm_get_labels 或 svm_get_svr_probability
        // 这里只是为了演示，实际应用可能需要更健壮的判断
        if (svm_check_probability_model(model_) == 1) { // 检查是否是概率模型
             param_.probability = 1;
        } else {
             param_.probability = 0;
        }
    }
    return model_ != nullptr;
}

void SVMClassifier::save_model(const std::string& path) const {
    if (!model_) {
        std::cerr << "错误：模型未训练，无法保存！" << std::endl;
        return;
    }
    fs::create_directories(fs::path(path).parent_path());
    if (svm_save_model(path.c_str(), model_) == 0) {
        std::cout << "模型已保存至：" << path << std::endl;
    } else {
        std::cerr << "模型保存失败！" << std::endl;
    }
}

//新增：实现 set_params 函数
void SVMClassifier::set_params(double C_val, double gamma_val, int probability_flag, int shrinking_flag) {
    param_.C = C_val;
    param_.gamma = gamma_val;
    param_.probability = probability_flag;
    param_.shrinking = shrinking_flag;
    // 其他参数保持默认或根据需要调整
}