# WuidTunnel（风洞）

WuidTunnel是一款基于Rust语言和Tauri框架的第四代自动化界面测试工具原型。该工具受到AUITestAgent论文启发，旨在实现自然语言驱动的GUI功能测试。

## 特性

- 🚀 **自然语言驱动**: 使用自然语言描述测试需求，自动生成测试步骤
- 🔄 **解耦架构**: GUI交互与功能验证完全分离，提高系统可维护性
- 🌐 **Web优先**: 优先支持Web浏览器应用的自动化测试
- 🎯 **智能代理**: 多个专门化代理协同工作（观察者、执行者、规划者、监控者）
- 📊 **实时监控**: 实时查看测试执行状态和结果
- 🔧 **跨平台**: 支持Windows、macOS和Linux操作系统

## 技术栈

### 后端 (Rust)
- **Tauri v1.8**: 跨平台桌面应用框架
- **SQLx**: 数据库操作
- **thirtyfour**: WebDriver客户端
- **tokio**: 异步运行时
- **serde**: 序列化/反序列化

### 前端 (React + TypeScript)
- **React 18.2.0**: UI框架
- **TypeScript 5.0.2**: 类型安全
- **Vite 4.4.4**: 构建工具
- **Tailwind CSS 3.3.3**: 样式框架
- **React Router DOM**: 路由管理

## 开发环境设置

### 前置要求

1. **Rust** (1.70+)
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```

2. **Node.js** (18+)
   ```bash
   # 使用 nvm 安装
   nvm install 18
   nvm use 18
   ```

3. **Tauri CLI**
   ```bash
   cargo install tauri-cli --locked
   ```

### 安装依赖

```bash
# 安装前端依赖
npm install

# Rust依赖会在构建时自动安装
```

### 开发模式

```bash
# 启动开发服务器
npm run tauri dev
```

### 构建生产版本

```bash
# 构建应用
npm run tauri build
```

## 项目结构

```
wuid-tunnel/
├── src/                    # Rust后端源码
│   ├── main.rs            # 应用入口
│   ├── commands.rs        # Tauri命令处理
│   ├── database.rs        # 数据库操作
│   ├── models.rs          # 数据模型
│   ├── error.rs           # 错误定义
│   └── core/              # 核心业务逻辑
│       ├── requirement_parser.rs
│       ├── observer_agent.rs
│       ├── executor_agent.rs
│       ├── planner_agent.rs
│       ├── monitor_agent.rs
│       ├── verification_module.rs
│       └── browser_manager.rs
├── src/                    # React前端源码
│   ├── main.tsx           # 前端入口
│   ├── App.tsx            # 主应用组件
│   ├── types/             # TypeScript类型定义
│   ├── services/          # 服务层（IPC通信）
│   ├── context/           # React Context
│   └── components/        # React组件
├── .kiro/specs/           # 项目规格说明
│   └── wuid-tunnel/
│       ├── requirements.md
│       ├── design.md
│       └── tasks.md
├── Cargo.toml            # Rust项目配置
├── tauri.conf.json       # Tauri配置
├── package.json          # Node.js项目配置
└── README.md
```

## 开发进度

当前项目处于初始开发阶段，已完成：

- ✅ 项目结构初始化
- ✅ 基础Tauri配置
- ✅ React前端框架搭建
- ✅ 数据模型定义
- ✅ IPC通信层设计
- ✅ 基础UI组件

正在进行：
- 🔄 数据存储层实现
- 🔄 核心业务逻辑开发

## 贡献指南

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 致谢

- 感谢 [AUITestAgent](https://arxiv.org/html/2407.09018v1) 论文提供的理论基础
- 感谢 Tauri 团队提供的优秀跨平台框架
- 感谢所有开源贡献者