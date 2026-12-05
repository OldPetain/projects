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
    param_.gamma = 0.05; 
    param_.coef0 = 0; 
    param_.C = 1; 
    param_.nu = 0.5; 
    param_.cache_size = 100; 
    param_.eps = 1e-3; 
    param_.p = 0.1; 
    param_.shrinking = 1; 
    param_.probability = 1; 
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
    if (error_msg) throw std::runtime_error(error_msg); 

    std::cout << "开始训练支持向量机模型...\n"; 
    svm_set_print_string_function(print_chinese_info); 

    //?:陷入死循环 
    model_ = svm_train(&prob, &param_); 

    std::cout << "训练完成。\n"; 

    for (int i = 0; i < num_samples; ++i) { 
        delete[] prob.x[i]; 
    } 
    delete[] prob.x; 
    delete[] prob.y; 
} 

uint8_t SVMClassifier::predict(const std::vector<float>& image) const { 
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

std::vector<float> SVMClassifier::predict_proba(const std::vector<float>& x) const {
    if (!model) {
        throw std::runtime_error("SVM model not trained");
    }

    // 构建 svm_node 数组
    std::vector<svm_node> nodes(x.size() + 1);
    for (size_t i = 0; i < x.size(); ++i) {
        nodes[i].index = static_cast<int>(i + 1); // libsvm 特性索引从 1 开始
        nodes[i].value = x[i];
    }
    nodes[x.size()].index = -1; // 终止标志

    std::vector<float> prob_estimates(model->nr_class);
    svm_predict_probability(model, nodes.data(), prob_estimates.data());

    // 获取 SVM 输出概率的类别顺序
    std::vector<int> svm_label_order(model->nr_class);
    svm_get_labels(model, svm_label_order.data());

    // 将 prob_estimates 按照 label 0~9 顺序排列
    std::vector<float> aligned_probs(10, 0.0f); // 对于 MNIST，标签范围固定为 0~9
    for (int i = 0; i < model->nr_class; ++i) {
        int label = svm_label_order[i];
        if (label >= 0 && label <= 9) {
            aligned_probs[label] = prob_estimates[i];
        }
    }

    return aligned_probs;
}


bool SVMClassifier::load_model(const std::string& path) { 
    if (!fs::exists(path)) return false; 
    model_ = svm_load_model(path.c_str()); 
    return model_ != nullptr; 
} 

void SVMClassifier::save_model(const std::string& path) const { 
    fs::create_directories(fs::path(path).parent_path()); 
    if (svm_save_model(path.c_str(), model_) == 0) { 
        std::cout << "模型已保存至：" << path << std::endl; 
    } else { 
        std::cerr << "模型保存失败！" << std::endl; 
    } 
}