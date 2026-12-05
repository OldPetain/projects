# Marine Scene Visualization (Server)

本项目是基于 Node.js 开发的前端项目。请按照以下步骤配置开发环境并启动项目。

## 🛠️ 环境准备 (Prerequisites)

在运行项目之前，请确保你的系统已安装以下工具：

### 1. 安装 Node.js (通过 NVM 管理)
建议使用 **NVM (Node Version Manager)** 来管理 Node.js 版本，避免版本冲突。

* **参考教程**：[NVM 安装与配置指南](https://www.ganjueblog.top/archives/134/)
* **下载地址**：[nvm Download](https://github.com/coreybutler/nvm-windows/releases)

安装完成后，请在终端依次执行以下命令以安装并切换到指定版本 (`v22.16.0`)：

```bash
# 查看可用版本（可选）
nvm list available

# 安装指定版本
nvm install v22.16.0

# 切换/使用该版本
nvm use 22.16.0
```

### 2. 安装开发工具 (IDE)
推荐使用 JetBrains WebStorm 进行开发。

* **下载地址**：[WebStorm Download](https://www.jetbrains.com/webstorm/download/?section=windows)

## 🚀 快速开始 (Getting Started)

### 1. 克隆项目代码

将项目源码克隆到本地：

```bash
git clone https://github.com/PeenZhou/MarineSceneVisualization.git
```

### 2. 进入服务端目录

项目包含多个模块，后端服务位于 `server` 目录下：

```bash
cd ./server
```

### 3. 安装依赖 (Install Dependencies)

为了加速下载，建议配置 npm 镜像源（使用淘宝镜像），然后安装依赖：

```bash
# 设置 npm 镜像源
npm config set registry https://registry.npmmirror.com

# 安装项目依赖
npm install
```

### 4. 启动项目 (Run)

依赖安装完成后，执行以下命令启动服务：

```bash
npm run pack-debug
```

## ⚙️HT使用文档

### HT SDK入门基础

1、[基础数据类型](https://hightopo.com/guide/sdk/#/zh/SDK/basic/basicDataType)

2、[数据模型](https://hightopo.com/guide/sdk/#/zh/SDK/basic/dataModel)

3、[视图组件](https://hightopo.com/guide/sdk/#/zh/SDK/basic/viewComponent)

4、[矢量手册](https://hightopo.com/guide/sdk/#/zh/SDK/vector/overview)

5、[序列化机制](https://hightopo.com/guide/sdk/#/zh/SDK/basic/serialization)

### 三维相关

1、[3D基础](https://hightopo.com/guide/sdk/#/zh/SDK/graph3dView/basic)

2、[3D视图组件](https://hightopo.com/guide/sdk/#/zh/SDK/graph3dView/graph3dView)

3、[OBJ导入](https://hightopo.com/guide/sdk/#/zh/SDK/graph3dView/obj)


### 在线手册

1、[SDK-图形界面开发工具包软件](https://hightopo.com/guide/sdkeditor/#/zh/SDK/)

2、[2D、3D编辑器](https://hightopo.com/guide/sdkeditor/#/zh/editor/)

3、[UI库](https://hightopo.com/guide/sdkeditor/#/zh/UI/)


### 更新日志
1.15: 在分支Lyz的基础上，仅修改了index_marine.html，优化了跟随视角不能转动的问题，新增了中键滚轮进行缩放的功能，在代码第2145和2146行可以管理缩放时相机的高度限制，这里选用的是50——20000，同时将点击 视角跟随 和 固定位置 后的相机移动统一为原来 视角跟随 所使用的平滑移动。
1.16：载具数量限制进行了修改。


# 
 cd /home/dhys/MarineSceneVisualization-Lyz/server
 npm run pack-debug