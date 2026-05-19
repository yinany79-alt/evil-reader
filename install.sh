#!/bin/bash
set -e

REPO="yinany79-alt/evil-reader"
INSTALL_DIR="${HOME}/evil-reader"

# 禁用代理
unset http_proxy https_proxy HTTP_PROXY HTTPS_PROXY all_proxy ALL_PROXY

echo "📚 正在安装 evil-read-arxiv..."

# 如果已存在，先清理
if [ -d "$INSTALL_DIR" ]; then
    echo "🗑️  发现已有安装，正在清理..."
    rm -rf "$INSTALL_DIR"
fi

# Clone 项目
echo "📥 正在克隆项目..."
git clone --depth 1 "https://github.com/${REPO}.git" "$INSTALL_DIR"

# 进入目录并安装依赖
cd "$INSTALL_DIR"
echo "📦 正在安装依赖..."
cd web && npm install

# 启动
echo "🚀 正在启动服务..."
npm run dev

echo ""
echo "✅ 安装完成！请访问 http://localhost:3000"
echo "   首次使用请访问 http://localhost:3000/settings 配置 API Key"
