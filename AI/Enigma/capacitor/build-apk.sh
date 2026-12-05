#!/usr/bin/env bash
# 自动构建 unsigned APK 的脚本（在已安装 Android SDK、Node、npm、JDK 的环境下运行）
set -euo pipefail
ROOT_DIR=$(dirname "$0")
echo "准备 web 资源到 capacitor/www..."
python3 "$ROOT_DIR/prepare_web.py"

echo "安装 npm 依赖（如果有 package-lock.json 使用 npm ci，否则使用 npm install）..."
cd "$ROOT_DIR"
if [ -f package-lock.json ] || [ -f npm-shrinkwrap.json ]; then
  npm ci
else
  npm install
fi

echo "同步 Capacitor Android 平台并构建 release APK..."
if [ ! -d android ]; then
  echo "Android 平台不存在，正在添加 android 平台..."
  npx cap add android
else
  echo "Android 平台已存在，跳过添加。"
fi
npx cap sync android
cd android
./gradlew assembleRelease

UNSIGNED=app/build/outputs/apk/release/app-release-unsigned.apk
if [ -f "$UNSIGNED" ]; then
  echo "构建完成，未签名 APK 位于: $ROOT_DIR/android/$UNSIGNED"
  ls -lh "$UNSIGNED"
else
  echo "未找到 unsigned APK，请检查构建日志或在 Android Studio 中打开以获取更多信息。"
  exit 2
fi
