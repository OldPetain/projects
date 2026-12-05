#!/usr/bin/env bash
# 对 unsigned APK 进行 zipalign 和 apksigner 签名的脚本
# 环境变量要求：
#   KEYSTORE_PATH - keystore (.jks) 的路径（或第一个脚本参数）
#   KEYSTORE_PASSWORD - keystore 密码
#   KEY_ALIAS - 密钥别名
#   KEY_PASSWORD - 密钥密码

set -euo pipefail
ROOT_DIR=$(dirname "$0")
shift_count=0

if [ "$#" -ge 1 ]; then
  KEYSTORE_PATH="$1"
  shift_count=1
fi

KEYSTORE_PATH=${KEYSTORE_PATH:-${KEYSTORE_PATH:-}}
KEYSTORE_PASSWORD=${KEYSTORE_PASSWORD:-${KEYSTORE_PASSWORD:-}}
KEY_ALIAS=${KEY_ALIAS:-${KEY_ALIAS:-}}
KEY_PASSWORD=${KEY_PASSWORD:-${KEY_PASSWORD:-}}

if [ -z "$KEYSTORE_PATH" ] || [ ! -f "$KEYSTORE_PATH" ]; then
  echo "请提供有效的 KEYSTORE_PATH（参数或环境变量）。"
  echo "用法: $0 /path/to/keystore.jks"
  exit 1
fi
if [ -z "$KEYSTORE_PASSWORD" ] || [ -z "$KEY_ALIAS" ] || [ -z "$KEY_PASSWORD" ]; then
  echo "请设置环境变量 KEYSTORE_PASSWORD, KEY_ALIAS, KEY_PASSWORD（或在脚本中置入密码，注意风险）。"
  exit 1
fi

UNSIGNED="$ROOT_DIR/android/app/build/outputs/apk/release/app-release-unsigned.apk"
if [ ! -f "$UNSIGNED" ]; then
  echo "未找到 unsigned APK：$UNSIGNED。请先运行 build-apk.sh 或在 Android Studio 中构建。"
  exit 2
fi

# locate build-tools
if [ -z "${ANDROID_SDK_ROOT:-}" ] && [ -z "${ANDROID_HOME:-}" ]; then
  echo "ANDROID_SDK_ROOT 或 ANDROID_HOME 未设置，请先设置 Android SDK 路径。"
  exit 3
fi
SDK_ROOT=${ANDROID_SDK_ROOT:-${ANDROID_HOME}}
BUILD_TOOLS=$(ls "$SDK_ROOT/build-tools" | sort -V | tail -n1)
ZIPALIGN="$SDK_ROOT/build-tools/$BUILD_TOOLS/zipalign"
APKSIGNER="$SDK_ROOT/build-tools/$BUILD_TOOLS/apksigner"

if [ ! -x "$ZIPALIGN" ] || [ ! -x "$APKSIGNER" ]; then
  echo "找不到 zipalign 或 apksigner 在 $SDK_ROOT/build-tools/$BUILD_TOOLS。请用 sdkmanager 安装 build-tools。"
  exit 4
fi

ALIGNED="$ROOT_DIR/android/app/build/outputs/apk/release/app-release-aligned.apk"
SIGNED="$ROOT_DIR/android/app/build/outputs/apk/release/app-release-signed.apk"

echo "运行 zipalign..."
"$ZIPALIGN" -v -p 4 "$UNSIGNED" "$ALIGNED"

echo "使用 apksigner 签名..."
"$APKSIGNER" sign --ks "$KEYSTORE_PATH" --ks-key-alias "$KEY_ALIAS" --ks-pass pass:"$KEYSTORE_PASSWORD" --key-pass pass:"$KEY_PASSWORD" --out "$SIGNED" "$ALIGNED"

echo "签名完成，签名 APK: $SIGNED"
sha256sum "$SIGNED" || true
