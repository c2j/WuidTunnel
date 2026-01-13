# WuidTunnel 部署指南

本文档描述了如何在不同平台上构建、打包和部署WuidTunnel应用程序。

## 目录

- [系统要求](#系统要求)
- [开发环境设置](#开发环境设置)
- [构建应用程序](#构建应用程序)
- [跨平台构建](#跨平台构建)
- [Docker部署](#docker部署)
- [发布流程](#发布流程)
- [故障排除](#故障排除)

## 系统要求

### 最低要求

- **操作系统**: Windows 10+, macOS 10.13+, Ubuntu 18.04+
- **内存**: 4GB RAM (推荐 8GB+)
- **存储**: 2GB 可用空间
- **网络**: 互联网连接用于下载依赖

### 开发环境要求

- **Node.js**: 16.0.0+
- **npm**: 8.0.0+
- **Rust**: 1.70.0+
- **Git**: 2.0+

### 浏览器支持

- **Chrome**: 86+
- **Firefox**: 78+
- **Edge**: 88+

## 开发环境设置

### 1. 克隆仓库

```bash
git clone https://github.com/wuidtunnel/wuidtunnel.git
cd wuidtunnel
```

### 2. 安装依赖

```bash
# 安装前端依赖
npm install

# 安装Rust工具链
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source ~/.cargo/env

# 安装Tauri CLI
npm install -g @tauri-apps/cli
```

### 3. 平台特定设置

#### Windows

```bash
# 安装Visual Studio Build Tools
# 下载并安装: https://visualstudio.microsoft.com/visual-cpp-build-tools/

# 安装WebView2
# 通常已预装在Windows 10/11中
```

#### macOS

```bash
# 安装Xcode命令行工具
xcode-select --install

# 安装Homebrew (可选)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

#### Linux (Ubuntu/Debian)

```bash
# 安装系统依赖
sudo apt update
sudo apt install -y \
    libwebkit2gtk-4.0-dev \
    libgtk-3-dev \
    libayatana-appindicator3-dev \
    librsvg2-dev \
    libssl-dev \
    build-essential \
    curl \
    wget \
    file
```

## 构建应用程序

### 快速构建

```bash
# 构建前端和后端
npm run build:all

# 仅构建前端
npm run build:frontend

# 仅构建Tauri应用
npm run build:tauri
```

### 开发模式

```bash
# 启动开发服务器
npm run tauri:dev

# 或者分别启动
npm run dev          # 前端开发服务器
npm run tauri:dev    # Tauri开发模式
```

### 生产构建

```bash
# 完整生产构建
npm run package

# 这将执行:
# 1. 运行测试
# 2. 构建前端
# 3. 构建Tauri应用
# 4. 创建发布包
```

## 跨平台构建

### 设置交叉编译

```bash
# 设置Rust目标平台
npm run build:setup

# 手动添加目标
rustup target add x86_64-pc-windows-msvc    # Windows
rustup target add x86_64-apple-darwin       # macOS Intel
rustup target add aarch64-apple-darwin      # macOS Apple Silicon
rustup target add x86_64-unknown-linux-gnu  # Linux
```

### 构建特定平台

```bash
# 构建Windows版本 (在任何平台上)
npm run build:tauri release x86_64-pc-windows-msvc

# 构建macOS版本
npm run build:tauri release x86_64-apple-darwin

# 构建Linux版本
npm run build:tauri release x86_64-unknown-linux-gnu

# 构建所有支持的平台
npm run build:cross
```

### 平台特定注意事项

#### Windows构建

- 需要Visual Studio Build Tools
- 支持MSI和NSIS安装包格式
- 可以在Windows、Linux和macOS上交叉编译

#### macOS构建

- 需要Xcode命令行工具
- 支持DMG和APP包格式
- 只能在macOS上构建 (Apple限制)
- 支持Intel和Apple Silicon架构

#### Linux构建

- 支持DEB和AppImage包格式
- 可以在任何平台上交叉编译
- 需要安装系统依赖

## Docker部署

### 构建Docker镜像

```bash
# 构建镜像
docker build -t wuidtunnel:latest .

# 构建多架构镜像
docker buildx build --platform linux/amd64,linux/arm64 -t wuidtunnel:latest .
```

### 运行容器

```bash
# 基本运行
docker run -d \
  --name wuidtunnel \
  -p 8080:8080 \
  -v $(pwd)/data:/app/data \
  wuidtunnel:latest

# 带VNC支持
docker run -d \
  --name wuidtunnel \
  -p 8080:8080 \
  -p 5900:5900 \
  -e ENABLE_VNC=true \
  -v $(pwd)/data:/app/data \
  wuidtunnel:latest

# 使用docker-compose
docker-compose up -d
```

### Docker环境变量

| 变量名 | 默认值 | 描述 |
|--------|--------|------|
| `WUID_TUNNEL_DATA_DIR` | `/app/data` | 数据目录路径 |
| `WUID_TUNNEL_LOG_LEVEL` | `info` | 日志级别 |
| `WUID_TUNNEL_PORT` | `8080` | 服务端口 |
| `HEADLESS` | `true` | 无头模式 |
| `ENABLE_VNC` | `false` | 启用VNC访问 |

## 发布流程

### 自动发布 (GitHub Actions)

1. 创建版本标签:
```bash
git tag v1.0.0
git push origin v1.0.0
```

2. GitHub Actions将自动:
   - 运行测试
   - 构建所有平台版本
   - 创建GitHub Release
   - 上传构建产物

### 手动发布

```bash
# 1. 更新版本号
npm version patch  # 或 minor, major

# 2. 构建发布包
npm run package

# 3. 创建发布
npm run build:release

# 4. 上传到发布平台
# 发布文件位于 releases/ 目录
```

### 发布检查清单

- [ ] 更新版本号
- [ ] 更新CHANGELOG.md
- [ ] 运行完整测试套件
- [ ] 构建所有平台版本
- [ ] 验证安装包
- [ ] 创建发布说明
- [ ] 标记Git版本
- [ ] 发布到GitHub Releases

## 故障排除

### 常见构建问题

#### 1. Rust编译错误

```bash
# 更新Rust工具链
rustup update

# 清理构建缓存
cargo clean
cd src-tauri && cargo clean
```

#### 2. 前端构建失败

```bash
# 清理node_modules
rm -rf node_modules package-lock.json
npm install

# 清理构建缓存
npm run clean
```

#### 3. Tauri构建失败

```bash
# 检查Tauri CLI版本
npm list @tauri-apps/cli

# 重新安装Tauri CLI
npm uninstall -g @tauri-apps/cli
npm install -g @tauri-apps/cli@latest
```

### 平台特定问题

#### Windows

- **错误**: "MSVC工具链未找到"
  - **解决**: 安装Visual Studio Build Tools

- **错误**: "WebView2未安装"
  - **解决**: 从Microsoft官网下载安装WebView2

#### macOS

- **错误**: "开发者无法验证"
  - **解决**: 在系统偏好设置中允许应用运行

- **错误**: "代码签名失败"
  - **解决**: 配置Apple开发者证书

#### Linux

- **错误**: "缺少系统库"
  - **解决**: 安装所需的系统依赖包

### 性能优化

#### 构建优化

```bash
# 启用并行构建
export CARGO_BUILD_JOBS=4

# 使用更快的链接器 (Linux)
sudo apt install lld
export RUSTFLAGS="-C link-arg=-fuse-ld=lld"

# 优化构建配置
# 在 Cargo.toml 中添加:
[profile.release]
lto = true
codegen-units = 1
panic = "abort"
```

#### 运行时优化

- 确保足够的内存 (推荐8GB+)
- 使用SSD存储
- 关闭不必要的后台程序
- 配置防病毒软件排除项

### 获取帮助

如果遇到问题，可以:

1. 查看[GitHub Issues](https://github.com/wuidtunnel/wuidtunnel/issues)
2. 阅读[文档](https://docs.wuidtunnel.com)
3. 加入[社区讨论](https://github.com/wuidtunnel/wuidtunnel/discussions)
4. 联系技术支持

## 许可证

本项目采用MIT许可证。详见[LICENSE](LICENSE)文件。