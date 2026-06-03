#!/bin/bash

# 路途 Android APK 构建脚本

echo "=== 路途 Android APK 构建 ==="
echo ""

# 检查是否已登录
if eas whoami > /dev/null 2>&1; then
    echo "✓ 已登录 Expo 账号: $(eas whoami)"
else
    echo "请手动登录 Expo 账号："
    echo "  eas login"
    echo ""
    eas login
fi

echo ""
echo "开始构建 Android APK..."
echo ""

# 开始构建
eas build --platform android --profile preview --non-interactive

echo ""
echo "=== 构建完成 ==="
echo "请查看上方的下载链接获取 APK 文件"
