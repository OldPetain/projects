# Enigma — 简易恩尼格码（重新整理说明）

# 简要说明
 - 本项目实现了一个教学用途的恩尼格码（Enigma）模拟器，支持命令行加密/解密、随机密钥生成、文件 I/O，以及一个移动友好的 PWA 前端与用于打包为 Android APK 的 Capacitor 模板。
 - 代码均含中文逐行注释，便于学习与二次修改。

# 目录与主要文件
 - `enigma.py`：命令行工具（加密/解密/生成密钥/文件 I/O）。
 - `webapp.py`：Flask 后端（为 PWA 提供 API，非必须）。
 - `static/`：前端 PWA 资源（`index.html`、`app.js`、`styles.css`、`manifest.json`、`sw.js`）。
 - `capcitor/`：Capacitor 打包模板（准备将 `static/` 打包为 Android APK）。

# 先决条件
 - Python 3（推荐 3.8+）用于 CLI 与可选的 Flask 后端。
 - 若要构建 Android APK（Capacitor），接收者需在本地安装 Node.js、npm、Android Studio 与 JDK。

# 密钥格式（JSON）
 - 密钥示例：

```json
{"rotors":["I","II","III"],"rings":"ABC","positions":"ABC","reflector":"B","plugboard":["AB","CD"]}
```

# 快速入门（命令行）

1) 加密（输出密文与密钥）

```bash
python3 enigma.py encrypt --text "HELLO WORLD" --rotors I,II,III --rings ABC --positions ABC --reflector B --plugboard "AB CD"
```

2) 解密（使用密钥字符串）

```bash
python3 enigma.py decrypt --text "ILACB BMTBE" --key '{"rotors":["I","II","III"],"rings":"ABC","positions":"ABC","reflector":"B","plugboard":["AB","CD"]}'
```

3) 从/写入文件示例

```bash
# 生成随机密钥保存为 key.json
python3 enigma.py generate-key --num-rotors 3 --plugpairs 4 --out key.json

# 从文件加密并保存密文与密钥
python3 enigma.py encrypt --infile message.txt --outfile cipher.txt --rotors I,II,III --positions ABC --rings ABC --reflector B --plugboard "AB CD" --keyout generated_key.json

# 使用密钥文件解密并写回 plaintext.txt
python3 enigma.py decrypt --infile cipher.txt --keyfile generated_key.json --outfile plaintext.txt
```

# 功能说明
 - `encrypt`：支持 `--text` 或 `--infile`（二选一），并可通过 `--outfile` 将密文写到文件；使用 `--keyout` 保存密钥为文件。
 - `decrypt`：支持 `--text` 或 `--infile`，并可通过 `--keyfile` 或 `--key` 提供密钥；使用 `--outfile` 保存明文。
 - `generate-key`：生成随机密钥 JSON，可输出到标准输出或使用 `--out` 写入文件。

# 移动端（PWA）说明
 - 项目包含一个前端 PWA（位于 `static/`），可在任意手机浏览器打开并选择“添加到主屏幕”使用（无需额外安装）。
 - 可选：运行 `webapp.py` 在本机提供 API（仅用于在线或局域网测试）：

```bash
python3 -m pip install -r requirements.txt
python3 webapp.py
```

把 PWA 作为静态包直接发给接收者（见下）即可离线使用。

将应用发给别人（三种可选方式）
1) 纯静态包（推荐，最简单）
 - 将 `static/` 整个文件夹压缩后发给对方，对方在手机或电脑上解压并用浏览器打开 `index.html` 即可（注意某些浏览器对 file:// 有限制，推荐使用本地简单服务器如 `python3 -m http.server`）。

2) 本地运行 Python（你当前的流程）
 - 将整个 `Enigma/` 目录发给对方，对方按 README 的 CLI 使用说明在本地运行 Python 脚本完成加解密（不需要你做任何服务器托管）。

3) 打包为 Android APK（Capacitor，需对方构建）
 - 我在 `capcitor/` 中提供了打包模板与 `prepare_web.py`（会把 `static/` 复制到 `capcitor/www`）。
 - 对方在本地执行：

```bash
cd capcitor
npm install
npm run prepare-web
npx cap add android
npx cap copy
npx cap open android
```

  然后在 Android Studio 中构建 APK（`Build -> Build APK(s)`）或运行到连接的设备上。详见 `capcitor/README.md`。

注意事项与安全性
 - 本项目为教学用途；不要用于保护重要机密或替代现代加密协议。
 - 发送密文与密钥时请注意保密通道；本实现不会对密钥做额外保护。

扩展与支持
 - 我可以帮助你：
   - 生成一个供接收者一键构建的 GitHub Actions CI 来自动构建签名 APK（需要你提供密钥或安全上传方式）；
   - 把前端转换为完全静态的单文件分发包并生成下载链接；
   - 或按你的目标设备（Android/iOS）生成更详细的打包与发布说明。

文件位置
 - 脚本： `enigma.py`
 - 前端（PWA）： `static/`
 - Flask 后端（可选）： `webapp.py`
 - Capacitor 打包模板： `capcitor/`

# 自动构建并签名 APK（GitHub Actions）

你可以把 APK 的自动构建与签名交给 GitHub Actions 来完成（CI 在云端构建后会把签名 APK 作为 artifact 提供下载）。安全上传签名密钥（keystore）的常见做法：

1) 使用 GitHub Secrets 存储密钥与密码（推荐）
 - 把 `my-release-key.jks` 文件 base64 编码后保存为名为 `KEYSTORE_BASE64` 的 Secret：

```bash
base64 -w 0 my-release-key.jks > keystore.b64
# 然后把 keystore.b64 的内容复制到 GitHub 仓库的 Settings -> Secrets -> Actions -> New repository secret
```

 - 在仓库 Secrets 中还需添加：
   - `KEYSTORE_PASSWORD`（keystore 密码）
   - `KEY_ALIAS`（密钥别名，例如 enigma）
   - `KEY_PASSWORD`（密钥条目的密码，若与 keystore 密码相同也请一并设置）

2) 或者使用外部安全存储服务（高级）
 - 使用 Google Cloud Secret Manager、AWS Secrets Manager、或 HashiCorp Vault，在 GitHub Actions 中通过短期凭证或自托管 runner 访问密钥（适合企业级流程）。

使用示例（仓库已包含工作流）
 - 我们已在 `.github/workflows/android-build.yml` 中添加了一个可触发的工作流，该工作流会：
   - 把 `static/` 复制到 `capcitor/www`，运行 Capacitor 同步 Android 项目；
   - 在 Ubuntu runner 上执行 `./gradlew assembleRelease` 构建 unsigned APK；
   - 从 `KEYSTORE_BASE64` 解码得到 `keystore.jks`，使用 `zipalign` 与 `apksigner` 对 APK 进行对齐与签名；
   - 最终把签名好的 APK 上传为 workflow artifact，供下载。

触发方式
 - 在 GitHub 仓库页面的 Actions 选项卡可以手动触发（workflow_dispatch），或将代码 push 到 `main` 分支自动触发。

安全建议
 - 不要把 keystore 或密码直接提交到仓库。务必使用 GitHub Secrets 或外部 secret manager。
 - 在公共仓库中更要谨慎：任何拥有仓库写权限的人都能触发 workflow 并访问 secrets 的使用。若需要更严格的控制，使用私有仓库或受控 CI 环境。


---

如需我把 README 再简化为针对接收者的操作手册（例如只包含“如何在手机上运行”步骤），告诉我你想要的风格，我会再调整。

