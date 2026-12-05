# 使用 Capacitor 将 PWA 打包为 Android APK（本地构建说明）

本目录提供一个 Capacitor 工程模板，能把仓库中的 `Enigma/static/` 静态前端打包进 Android 原生应用（APK）。打包过程需要在接收者本地完成，因其依赖 Android SDK、Android Studio 与 Java JDK。

先决条件（接收者需在本地安装）
- Node.js 与 npm
- Python 3（用于复制静态文件脚本 prepare_web.py）
- Android Studio（含 Android SDK）
- Java JDK（通常随 Android Studio 安装）

快速步骤

1. 克隆或把 `Enigma` 文件夹拷贝到本地手机开发机器上。
2. 进入 capacitor 目录并安装依赖：

```bash
cd Enigma/capacitor
npm install
```

3. 将静态前端文件复制到 Capacitor 的 `www` 目录：

```bash
npm run prepare-web
```

4. 初始化并添加 Android 平台（第一次需运行）：

```bash
npx cap add android
```

5. 将 web 资源同步到 Android 工程并在 Android Studio 中打开：

```bash
npx cap copy
npx cap open android
```

6. 在 Android Studio 中构建 APK：
- 在菜单选择 `Build -> Build Bundle(s) / APK(s) -> Build APK(s)`，或使用 `Run` 将应用直接安装到连接的 Android 设备上。

签名与发布
- 若需生成可上传到 Google Play 的签名 APK/AAB，请在 Android Studio 中配置签名（`Build -> Generate Signed Bundle / APK`）。

自定义
- 修改 `capacitor.config.json` 中的 `appId` 为你的包名（例如 `com.yourcompany.enigma`）。
- 如果需要替换图标，请把图标放入 `www` 并在 Android 工程中替换相应资源。

注意
- 本步骤会在本地生成 Android 项目并打开 Android Studio；我无法在当前环境构建最终 APK，需在你或接收者的机器上完成。
