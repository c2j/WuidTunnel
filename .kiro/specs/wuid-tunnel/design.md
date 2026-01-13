# 设计文档

## 概述

WuidTunnel（风洞）是一款基于Rust语言和Tauri v1.8框架的第四代自动化界面测试工具。该工具受到AUITestAgent论文启发，采用自然语言驱动的GUI功能测试方法，通过将GUI交互与功能验证解耦，实现工业级的自动化测试能力。

系统优先支持Web浏览器应用测试，使用React 18.2.0构建现代化前端界面，通过WebDriver协议实现跨浏览器自动化测试。

## 架构

### 整体架构

```mermaid
graph TB
    subgraph "前端层 (React + TypeScript)"
        UI[用户界面]
        TC[测试用例管理]
        TR[测试结果展示]
        CONFIG[配置管理]
    end
    
    subgraph "Tauri桥接层"
        API[Tauri API]
        CMD[命令处理]
        EVENT[事件系统]
    end
    
    subgraph "后端核心 (Rust)"
        subgraph "GUI交互模块"
            REQ_PARSER[需求解析器]
            OBSERVER[观察者代理]
            EXECUTOR[执行者代理]
            PLANNER[规划者代理]
            MONITOR[监控者代理]
        end
        
        subgraph "功能验证模块"
            ORACLE_PROC[预言处理器]
            DATA_EXTRACT[数据提取器]
            VERIFIER[验证器]
        end
        
        subgraph "浏览器自动化层"
            WEBDRIVER[WebDriver客户端]
            BROWSER_MGR[浏览器管理器]
            ELEMENT_FINDER[元素查找器]
        end
        
        subgraph "数据存储层"
            TEST_DB[测试数据库]
            CONFIG_STORE[配置存储]
            LOG_STORE[日志存储]
        end
    end
    
    subgraph "外部系统"
        BROWSERS[浏览器 Chrome/Firefox/Edge]
        SELENIUM[Selenium Grid]
    end
    
    UI --> API
    TC --> API
    TR --> API
    CONFIG --> API
    
    API --> CMD
    CMD --> REQ_PARSER
    CMD --> CONFIG_STORE
    
    REQ_PARSER --> OBSERVER
    REQ_PARSER --> PLANNER
    OBSERVER --> EXECUTOR
    PLANNER --> EXECUTOR
    EXECUTOR --> MONITOR
    
    EXECUTOR --> WEBDRIVER
    WEBDRIVER --> BROWSER_MGR
    BROWSER_MGR --> BROWSERS
    BROWSER_MGR --> SELENIUM
    
    OBSERVER --> DATA_EXTRACT
    EXECUTOR --> DATA_EXTRACT
    DATA_EXTRACT --> VERIFIER
    ORACLE_PROC --> VERIFIER
    
    VERIFIER --> EVENT
    EVENT --> API
    
    TEST_DB --> DATA_EXTRACT
    LOG_STORE --> DATA_EXTRACT
```

### 模块化设计原则

1. **关注点分离**: GUI交互与功能验证完全解耦
2. **代理模式**: 使用多个专门化代理处理不同任务
3. **插件化架构**: 支持不同浏览器和测试框架的扩展
4. **事件驱动**: 基于Tauri事件系统实现前后端通信

## 组件和接口

### 核心组件

#### 1. 需求解析器 (RequirementParser)

```rust
pub struct RequirementParser {
    nlp_processor: NLPProcessor,
    command_classifier: CommandClassifier,
}

pub trait RequirementParser {
    async fn parse_requirement(&self, requirement: &str) -> Result<ParsedRequirement, ParseError>;
    fn extract_interaction_commands(&self, requirement: &ParsedRequirement) -> Vec<InteractionCommand>;
    fn extract_verification_oracles(&self, requirement: &ParsedRequirement) -> Vec<VerificationOracle>;
}

#[derive(Debug, Clone)]
pub struct ParsedRequirement {
    pub id: String,
    pub description: String,
    pub interaction_commands: Vec<InteractionCommand>,
    pub verification_oracles: Vec<VerificationOracle>,
    pub complexity_level: ComplexityLevel,
}

#[derive(Debug, Clone)]
pub enum ComplexityLevel {
    SpecificSteps,
    ConciseExpression,
}
```

#### 2. 观察者代理 (ObserverAgent)

```rust
pub struct ObserverAgent {
    webdriver_client: Arc<WebDriverClient>,
    element_knowledge_base: ElementKnowledgeBase,
    ocr_processor: OCRProcessor,
}

pub trait ObserverAgent {
    async fn observe_page(&self, page_url: &str) -> Result<PageObservation, ObservationError>;
    async fn identify_interactive_elements(&self, page: &WebPage) -> Result<Vec<InteractiveElement>, ElementError>;
    async fn infer_element_functions(&self, elements: &[InteractiveElement]) -> Result<Vec<ElementFunction>, InferenceError>;
}

#[derive(Debug, Clone)]
pub struct InteractiveElement {
    pub id: String,
    pub element_type: ElementType,
    pub coordinates: Rectangle,
    pub text_content: Option<String>,
    pub attributes: HashMap<String, String>,
    pub css_selector: String,
    pub xpath: String,
}

#[derive(Debug, Clone)]
pub struct ElementFunction {
    pub element_id: String,
    pub function_type: FunctionType,
    pub description: String,
    pub confidence: f32,
}
```

#### 3. 执行者代理 (ExecutorAgent)

```rust
pub struct ExecutorAgent {
    webdriver_client: Arc<WebDriverClient>,
    action_executor: ActionExecutor,
    interaction_logger: InteractionLogger,
}

pub trait ExecutorAgent {
    async fn execute_action(&self, action: &UIAction) -> Result<ActionResult, ExecutionError>;
    async fn execute_action_sequence(&self, actions: &[UIAction]) -> Result<Vec<ActionResult>, ExecutionError>;
    fn log_interaction(&self, action: &UIAction, result: &ActionResult);
}

#[derive(Debug, Clone)]
pub enum UIAction {
    Click { element_selector: String, coordinates: Option<Point> },
    Type { element_selector: String, text: String },
    Scroll { direction: ScrollDirection, amount: i32 },
    Wait { duration: Duration },
    Navigate { url: String },
    Screenshot { filename: Option<String> },
}

#[derive(Debug, Clone)]
pub struct ActionResult {
    pub action_id: String,
    pub success: bool,
    pub execution_time: Duration,
    pub screenshot_path: Option<String>,
    pub error_message: Option<String>,
    pub page_state: PageState,
}
```

#### 4. 规划者代理 (PlannerAgent)

```rust
pub struct PlannerAgent {
    strategy_selector: StrategySelector,
    plan_optimizer: PlanOptimizer,
}

pub trait PlannerAgent {
    async fn create_execution_plan(&self, command: &InteractionCommand) -> Result<ExecutionPlan, PlanningError>;
    async fn adapt_plan(&self, current_plan: &ExecutionPlan, feedback: &MonitorFeedback) -> Result<ExecutionPlan, PlanningError>;
}

#[derive(Debug, Clone)]
pub struct ExecutionPlan {
    pub id: String,
    pub steps: Vec<PlanStep>,
    pub estimated_duration: Duration,
    pub success_criteria: Vec<SuccessCriterion>,
}

#[derive(Debug, Clone)]
pub struct PlanStep {
    pub step_id: String,
    pub action: UIAction,
    pub expected_outcome: ExpectedOutcome,
    pub retry_policy: RetryPolicy,
}
```

#### 5. 监控者代理 (MonitorAgent)

```rust
pub struct MonitorAgent {
    state_analyzer: StateAnalyzer,
    completion_detector: CompletionDetector,
}

pub trait MonitorAgent {
    async fn monitor_execution(&self, plan: &ExecutionPlan) -> Result<MonitoringResult, MonitoringError>;
    async fn check_completion(&self, command: &InteractionCommand, current_state: &PageState) -> Result<bool, MonitoringError>;
    fn generate_feedback(&self, execution_result: &ExecutionResult) -> MonitorFeedback;
}

#[derive(Debug, Clone)]
pub struct MonitoringResult {
    pub is_completed: bool,
    pub current_state: PageState,
    pub progress_percentage: f32,
    pub feedback: MonitorFeedback,
    pub next_actions: Vec<UIAction>,
}
```

#### 6. 功能验证模块 (FunctionVerificationModule)

```rust
pub struct FunctionVerificationModule {
    oracle_processor: OracleProcessor,
    data_extractor: DataExtractor,
    verifier: Verifier,
}

pub trait FunctionVerificationModule {
    async fn verify_functionality(&self, interaction_log: &InteractionLog, oracles: &[VerificationOracle]) -> Result<VerificationResult, VerificationError>;
    fn extract_verification_points(&self, oracles: &[VerificationOracle]) -> Vec<VerificationPoint>;
    async fn extract_relevant_data(&self, log: &InteractionLog, point: &VerificationPoint) -> Result<ExtractedData, ExtractionError>;
}

#[derive(Debug, Clone)]
pub struct VerificationResult {
    pub overall_success: bool,
    pub point_results: Vec<PointVerificationResult>,
    pub execution_summary: ExecutionSummary,
    pub recommendations: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct PointVerificationResult {
    pub point_id: String,
    pub success: bool,
    pub confidence: f32,
    pub explanation: String,
    pub evidence: Vec<Evidence>,
}
```

### 前端组件接口

### 前端UI界面设计

#### 主界面线框图

```mermaid
graph TB
    subgraph "WuidTunnel 主界面"
        subgraph "顶部导航栏"
            LOGO[WuidTunnel Logo]
            NAV_TESTS[测试用例]
            NAV_EXEC[执行中心]
            NAV_HISTORY[历史记录]
            NAV_CONFIG[配置]
            NAV_HELP[帮助]
        end
        
        subgraph "左侧边栏"
            SIDEBAR_TESTS[测试用例列表]
            SIDEBAR_FILTER[筛选器]
            SIDEBAR_SEARCH[搜索框]
            SIDEBAR_NEW[+ 新建测试]
        end
        
        subgraph "主内容区域"
            MAIN_CONTENT[动态内容区域]
        end
        
        subgraph "右侧面板"
            RIGHT_PANEL[属性面板/执行状态]
        end
        
        subgraph "底部状态栏"
            STATUS_BAR[连接状态 | 浏览器状态 | 系统信息]
        end
    end
```

#### 测试用例管理界面

```mermaid
graph TB
    subgraph "测试用例管理界面"
        subgraph "工具栏"
            TOOLBAR_NEW[新建]
            TOOLBAR_IMPORT[导入]
            TOOLBAR_EXPORT[导出]
            TOOLBAR_BATCH[批量操作]
        end
        
        subgraph "测试用例列表"
            LIST_HEADER[名称 | 状态 | 创建时间 | 最后执行 | 操作]
            LIST_ITEM1[测试用例1 | 就绪 | 2024-01-09 | 从未 | 编辑/删除/执行]
            LIST_ITEM2[测试用例2 | 运行中 | 2024-01-08 | 2小时前 | 查看/停止]
            LIST_ITEM3[测试用例3 | 失败 | 2024-01-07 | 1天前 | 编辑/重试]
        end
        
        subgraph "分页控件"
            PAGINATION[上一页 | 1 2 3 ... 10 | 下一页]
        end
    end
```

#### 测试用例编辑界面

```mermaid
graph TB
    subgraph "测试用例编辑界面"
        subgraph "基本信息"
            FORM_NAME[测试名称: ___________]
            FORM_DESC[描述: ___________]
            FORM_TAGS[标签: ___________]
        end
        
        subgraph "测试配置"
            FORM_URL[目标URL: ___________]
            FORM_BROWSER[浏览器: Chrome ▼]
            FORM_TIMEOUT[超时时间: 30秒 ▼]
        end
        
        subgraph "测试需求"
            FORM_REQUIREMENT[自然语言测试需求:]
            FORM_TEXTAREA[大文本输入框]
            FORM_PREVIEW[预览解析结果]
        end
        
        subgraph "高级选项"
            FORM_RETRY[重试次数: 3 ▼]
            FORM_SCREENSHOT[截图选项: ☑ 失败时截图]
            FORM_PARALLEL[并行执行: ☐ 允许并行]
        end
        
        subgraph "操作按钮"
            BTN_SAVE[保存]
            BTN_SAVE_RUN[保存并运行]
            BTN_CANCEL[取消]
            BTN_PREVIEW[预览]
        end
    end
```

#### 测试执行界面

```mermaid
graph TB
    subgraph "测试执行界面"
        subgraph "执行控制"
            EXEC_START[开始执行]
            EXEC_PAUSE[暂停]
            EXEC_STOP[停止]
            EXEC_STEP[单步执行]
        end
        
        subgraph "执行状态"
            STATUS_CURRENT[当前步骤: 正在点击登录按钮]
            STATUS_PROGRESS[进度: ████████░░ 80%]
            STATUS_TIME[已用时间: 00:02:15]
            STATUS_BROWSER[浏览器: Chrome (会话ID: abc123)]
        end
        
        subgraph "实时日志"
            LOG_HEADER[时间 | 级别 | 消息]
            LOG_ENTRY1[14:30:15 | INFO | 页面加载完成]
            LOG_ENTRY2[14:30:16 | DEBUG | 找到元素: #login-btn]
            LOG_ENTRY3[14:30:17 | INFO | 点击操作成功]
        end
        
        subgraph "浏览器预览"
            BROWSER_PREVIEW[嵌入式浏览器视图或截图]
            BROWSER_HIGHLIGHT[高亮当前操作元素]
        end
        
        subgraph "验证结果"
            VERIFY_HEADER[验证点 | 状态 | 结果]
            VERIFY_ITEM1[登录成功验证 | ✓ | 通过]
            VERIFY_ITEM2[页面跳转验证 | ⏳ | 执行中]
            VERIFY_ITEM3[用户信息显示 | ⏸ | 等待中]
        end
    end
```

#### 测试结果界面

```mermaid
graph TB
    subgraph "测试结果界面"
        subgraph "结果概览"
            RESULT_STATUS[测试状态: ✓ 通过 / ✗ 失败 / ⚠ 部分通过]
            RESULT_TIME[执行时间: 00:03:42]
            RESULT_STEPS[总步骤: 15 | 成功: 13 | 失败: 2]
        end
        
        subgraph "详细结果"
            DETAIL_TABS[步骤详情 | 验证结果 | 错误信息 | 截图]
            DETAIL_CONTENT[动态内容区域]
        end
        
        subgraph "步骤详情标签页"
            STEP_LIST[步骤列表]
            STEP_ITEM1[1. 打开页面 | ✓ | 1.2s]
            STEP_ITEM2[2. 输入用户名 | ✓ | 0.5s]
            STEP_ITEM3[3. 点击登录 | ✗ | 超时]
        end
        
        subgraph "操作按钮"
            BTN_RERUN[重新运行]
            BTN_EXPORT[导出报告]
            BTN_SHARE[分享结果]
            BTN_EDIT[编辑用例]
        end
    end
```

#### 配置管理界面

```mermaid
graph TB
    subgraph "配置管理界面"
        subgraph "配置分类"
            CONFIG_TABS[常规 | 浏览器 | 网络 | 高级]
        end
        
        subgraph "常规配置"
            GENERAL_LANG[界面语言: 中文 ▼]
            GENERAL_THEME[主题: 浅色 ▼]
            GENERAL_AUTO[自动保存: ☑]
            GENERAL_BACKUP[自动备份: ☑]
        end
        
        subgraph "浏览器配置"
            BROWSER_DEFAULT[默认浏览器: Chrome ▼]
            BROWSER_HEADLESS[无头模式: ☐]
            BROWSER_SIZE[窗口大小: 1920x1080 ▼]
            BROWSER_DRIVERS[WebDriver路径配置]
        end
        
        subgraph "网络配置"
            NETWORK_TIMEOUT[请求超时: 30秒]
            NETWORK_RETRY[重试次数: 3次]
            NETWORK_PROXY[代理设置: ___________]
        end
        
        subgraph "高级配置"
            ADVANCED_LOG[日志级别: INFO ▼]
            ADVANCED_PARALLEL[最大并发: 5]
            ADVANCED_MEMORY[内存限制: 2GB]
        end
        
        subgraph "操作按钮"
            CONFIG_SAVE[保存配置]
            CONFIG_RESET[重置默认]
            CONFIG_IMPORT[导入配置]
            CONFIG_EXPORT[导出配置]
        end
    end
```

#### 响应式设计考虑

```mermaid
graph LR
    subgraph "桌面端 (>1200px)"
        DESKTOP[完整布局 | 左侧边栏 + 主内容 + 右面板]
    end
    
    subgraph "平板端 (768px-1200px)"
        TABLET[紧凑布局 | 可折叠侧边栏 + 主内容]
    end
    
    subgraph "移动端 (<768px)"
        MOBILE[移动布局 | 底部导航 + 全屏内容]
    end
```

#### 组件层次结构

```mermaid
graph TB
    APP[App]
    APP --> LAYOUT[Layout]
    APP --> ROUTER[Router]
    
    LAYOUT --> HEADER[Header]
    LAYOUT --> SIDEBAR[Sidebar]
    LAYOUT --> MAIN[MainContent]
    LAYOUT --> FOOTER[Footer]
    
    HEADER --> NAV[Navigation]
    HEADER --> USER[UserMenu]
    
    SIDEBAR --> TESTLIST[TestCaseList]
    SIDEBAR --> FILTER[FilterPanel]
    
    MAIN --> TESTMGR[TestCaseManager]
    MAIN --> EXECUTOR[TestExecutor]
    MAIN --> RESULTS[ResultViewer]
    MAIN --> CONFIG[ConfigPanel]
    
    TESTMGR --> TESTFORM[TestCaseForm]
    TESTMGR --> TESTTABLE[TestCaseTable]
    
    EXECUTOR --> CONTROLS[ExecutionControls]
    EXECUTOR --> STATUS[ExecutionStatus]
    EXECUTOR --> LOGS[LogViewer]
    EXECUTOR --> PREVIEW[BrowserPreview]
    
    RESULTS --> SUMMARY[ResultSummary]
    RESULTS --> DETAILS[ResultDetails]
    RESULTS --> CHARTS[ResultCharts]
```

### 前端技术栈详细规范

#### 核心依赖版本
- **React**: 18.2.0 - 主UI框架
- **TypeScript**: 5.0.2 - 类型安全
- **Vite**: 4.4.4 - 构建工具
- **Tailwind CSS**: 3.3.3 - 样式框架
- **Lucide React**: 0.562.0 - 图标库
- **React Router DOM**: 7.11.0 - 路由管理
- **Recharts**: 3.6.0 - 图表组件
- **HTML2Canvas**: 1.4.1 - 截图功能

#### 状态管理策略
```typescript
// 使用React Context + useReducer进行状态管理
interface AppState {
  testCases: TestCase[];
  currentExecution: ExecutionState | null;
  configuration: AppConfiguration;
  ui: UIState;
}

// 状态更新动作
type AppAction = 
  | { type: 'SET_TEST_CASES'; payload: TestCase[] }
  | { type: 'ADD_TEST_CASE'; payload: TestCase }
  | { type: 'UPDATE_TEST_CASE'; payload: { id: string; updates: Partial<TestCase> } }
  | { type: 'DELETE_TEST_CASE'; payload: string }
  | { type: 'START_EXECUTION'; payload: ExecutionState }
  | { type: 'UPDATE_EXECUTION'; payload: Partial<ExecutionState> }
  | { type: 'END_EXECUTION' }
  | { type: 'UPDATE_CONFIG'; payload: Partial<AppConfiguration> }
  | { type: 'SET_UI_STATE'; payload: Partial<UIState> };

// Context提供者
export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const ipcProvider = useMemo(() => createIPCProvider(), []);
  
  return (
    <AppStateContext.Provider value={{ state, dispatch, ipcProvider }}>
      {children}
    </AppStateContext.Provider>
  );
};
```

#### Tauri IPC接口定义

为了支持前端的Mock模式和实际Tauri调用，我们设计了统一的IPC接口：

```typescript
// 统一的IPC接口定义
export interface IPCProvider {
  // 测试用例管理
  createTestCase(request: CreateTestCaseRequest): Promise<TestCase>;
  getTestCases(): Promise<TestCase[]>;
  updateTestCase(id: string, request: UpdateTestCaseRequest): Promise<TestCase>;
  deleteTestCase(id: string): Promise<void>;
  
  // 测试执行
  executeTest(testCaseId: string): Promise<string>; // 返回执行ID
  getExecutionStatus(executionId: string): Promise<ExecutionStatus>;
  cancelExecution(executionId: string): Promise<void>;
  
  // 配置管理
  getConfiguration(): Promise<AppConfiguration>;
  updateConfiguration(config: Partial<AppConfiguration>): Promise<AppConfiguration>;
  
  // 浏览器管理
  getAvailableBrowsers(): Promise<BrowserInfo[]>;
  startBrowserSession(browserType: BrowserType): Promise<string>;
  stopBrowserSession(sessionId: string): Promise<void>;
  
  // 事件监听
  addEventListener<T extends keyof IPCEvents>(
    event: T, 
    handler: (payload: IPCEvents[T]) => void
  ): () => void;
  removeEventListener<T extends keyof IPCEvents>(
    event: T, 
    handler: (payload: IPCEvents[T]) => void
  ): void;
}

// Tauri实现
export class TauriIPCProvider implements IPCProvider {
  async createTestCase(request: CreateTestCaseRequest): Promise<TestCase> {
    return await invoke('create_test_case', { request });
  }
  
  async getTestCases(): Promise<TestCase[]> {
    return await invoke('get_test_cases');
  }
  
  async updateTestCase(id: string, request: UpdateTestCaseRequest): Promise<TestCase> {
    return await invoke('update_test_case', { id, request });
  }
  
  async deleteTestCase(id: string): Promise<void> {
    return await invoke('delete_test_case', { id });
  }
  
  async executeTest(testCaseId: string): Promise<string> {
    return await invoke('execute_test', { testCaseId });
  }
  
  async getExecutionStatus(executionId: string): Promise<ExecutionStatus> {
    return await invoke('get_execution_status', { executionId });
  }
  
  async cancelExecution(executionId: string): Promise<void> {
    return await invoke('cancel_execution', { executionId });
  }
  
  async getConfiguration(): Promise<AppConfiguration> {
    return await invoke('get_configuration');
  }
  
  async updateConfiguration(config: Partial<AppConfiguration>): Promise<AppConfiguration> {
    return await invoke('update_configuration', { config });
  }
  
  async getAvailableBrowsers(): Promise<BrowserInfo[]> {
    return await invoke('get_available_browsers');
  }
  
  async startBrowserSession(browserType: BrowserType): Promise<string> {
    return await invoke('start_browser_session', { browserType });
  }
  
  async stopBrowserSession(sessionId: string): Promise<void> {
    return await invoke('stop_browser_session', { sessionId });
  }
  
  addEventListener<T extends keyof IPCEvents>(
    event: T, 
    handler: (payload: IPCEvents[T]) => void
  ): () => void {
    const unlisten = listen(event, (event) => handler(event.payload));
    return () => unlisten.then(fn => fn());
  }
  
  removeEventListener<T extends keyof IPCEvents>(
    event: T, 
    handler: (payload: IPCEvents[T]) => void
  ): void {
    // Tauri的unlisten通过返回的函数调用实现
  }
}

// Mock实现（用于开发和测试）
export class MockIPCProvider implements IPCProvider {
  private testCases: TestCase[] = [];
  private executions: Map<string, ExecutionStatus> = new Map();
  private config: AppConfiguration = defaultConfiguration;
  private eventHandlers: Map<string, Function[]> = new Map();
  
  async createTestCase(request: CreateTestCaseRequest): Promise<TestCase> {
    const testCase: TestCase = {
      id: generateId(),
      ...request,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.testCases.push(testCase);
    return testCase;
  }
  
  async getTestCases(): Promise<TestCase[]> {
    return [...this.testCases];
  }
  
  async updateTestCase(id: string, request: UpdateTestCaseRequest): Promise<TestCase> {
    const index = this.testCases.findIndex(tc => tc.id === id);
    if (index === -1) throw new Error('Test case not found');
    
    this.testCases[index] = {
      ...this.testCases[index],
      ...request,
      updatedAt: new Date(),
    };
    return this.testCases[index];
  }
  
  async deleteTestCase(id: string): Promise<void> {
    const index = this.testCases.findIndex(tc => tc.id === id);
    if (index === -1) throw new Error('Test case not found');
    this.testCases.splice(index, 1);
  }
  
  async executeTest(testCaseId: string): Promise<string> {
    const executionId = generateId();
    this.executions.set(executionId, {
      id: executionId,
      testCaseId,
      status: 'running',
      startTime: new Date(),
    });
    
    // 模拟异步执行
    setTimeout(() => {
      const status = this.executions.get(executionId)!;
      status.status = 'completed';
      status.endTime = new Date();
      this.triggerEvent('test-execution-complete', {
        executionId,
        result: mockTestResult(),
      });
    }, 3000);
    
    return executionId;
  }
  
  async getExecutionStatus(executionId: string): Promise<ExecutionStatus> {
    const status = this.executions.get(executionId);
    if (!status) throw new Error('Execution not found');
    return status;
  }
  
  async cancelExecution(executionId: string): Promise<void> {
    const status = this.executions.get(executionId);
    if (status) {
      status.status = 'cancelled';
      status.endTime = new Date();
    }
  }
  
  async getConfiguration(): Promise<AppConfiguration> {
    return { ...this.config };
  }
  
  async updateConfiguration(config: Partial<AppConfiguration>): Promise<AppConfiguration> {
    this.config = { ...this.config, ...config };
    return { ...this.config };
  }
  
  async getAvailableBrowsers(): Promise<BrowserInfo[]> {
    return [
      { type: 'chrome', version: '120.0.0', available: true },
      { type: 'firefox', version: '121.0.0', available: true },
      { type: 'edge', version: '120.0.0', available: true },
    ];
  }
  
  async startBrowserSession(browserType: BrowserType): Promise<string> {
    return generateId();
  }
  
  async stopBrowserSession(sessionId: string): Promise<void> {
    // Mock implementation
  }
  
  addEventListener<T extends keyof IPCEvents>(
    event: T, 
    handler: (payload: IPCEvents[T]) => void
  ): () => void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)!.push(handler);
    
    return () => {
      const handlers = this.eventHandlers.get(event);
      if (handlers) {
        const index = handlers.indexOf(handler);
        if (index > -1) handlers.splice(index, 1);
      }
    };
  }
  
  removeEventListener<T extends keyof IPCEvents>(
    event: T, 
    handler: (payload: IPCEvents[T]) => void
  ): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) handlers.splice(index, 1);
    }
  }
  
  private triggerEvent<T extends keyof IPCEvents>(event: T, payload: IPCEvents[T]): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => handler(payload));
    }
  }
}

// IPC提供者工厂
export function createIPCProvider(): IPCProvider {
  // 检测是否在Tauri环境中
  if (typeof window !== 'undefined' && window.__TAURI__) {
    return new TauriIPCProvider();
  } else {
    return new MockIPCProvider();
  }
}

// 事件类型定义
export interface IPCEvents {
  'test-execution-progress': ExecutionProgress;
  'test-execution-complete': TestResult;
  'test-execution-error': ExecutionError;
  'browser-session-status': BrowserSessionStatus;
}

// Rust端Tauri命令定义
#[tauri::command]
async fn create_test_case(request: CreateTestCaseRequest) -> Result<TestCase, String> {
    // 实现逻辑
}

#[tauri::command]
async fn get_test_cases() -> Result<Vec<TestCase>, String> {
    // 实现逻辑
}

#[tauri::command]
async fn update_test_case(id: String, request: UpdateTestCaseRequest) -> Result<TestCase, String> {
    // 实现逻辑
}

#[tauri::command]
async fn delete_test_case(id: String) -> Result<(), String> {
    // 实现逻辑
}

#[tauri::command]
async fn execute_test(test_case_id: String) -> Result<String, String> {
    // 实现逻辑
}

#[tauri::command]
async fn get_execution_status(execution_id: String) -> Result<ExecutionStatus, String> {
    // 实现逻辑
}

#[tauri::command]
async fn cancel_execution(execution_id: String) -> Result<(), String> {
    // 实现逻辑
}

#[tauri::command]
async fn get_configuration() -> Result<AppConfiguration, String> {
    // 实现逻辑
}

#[tauri::command]
async fn update_configuration(config: serde_json::Value) -> Result<AppConfiguration, String> {
    // 实现逻辑
}

#[tauri::command]
async fn get_available_browsers() -> Result<Vec<BrowserInfo>, String> {
    // 实现逻辑
}

#[tauri::command]
async fn start_browser_session(browser_type: BrowserType) -> Result<String, String> {
    // 实现逻辑
}

#[tauri::command]
async fn stop_browser_session(session_id: String) -> Result<(), String> {
    // 实现逻辑
}
```

## 数据模型

### 核心数据结构

```rust
// 测试用例
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TestCase {
    pub id: String,
    pub name: String,
    pub description: String,
    pub requirement_text: String,
    pub target_url: String,
    pub browser_type: BrowserType,
    pub timeout_seconds: u32,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub tags: Vec<String>,
}

// 交互命令
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InteractionCommand {
    pub id: String,
    pub command_type: CommandType,
    pub description: String,
    pub parameters: HashMap<String, serde_json::Value>,
    pub expected_outcome: Option<String>,
}

// 验证预言
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerificationOracle {
    pub id: String,
    pub oracle_type: OracleType,
    pub description: String,
    pub verification_points: Vec<VerificationPoint>,
    pub success_criteria: Vec<SuccessCriterion>,
}

// 交互日志
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InteractionLog {
    pub execution_id: String,
    pub test_case_id: String,
    pub start_time: DateTime<Utc>,
    pub end_time: Option<DateTime<Utc>>,
    pub actions: Vec<LoggedAction>,
    pub page_states: Vec<PageStateSnapshot>,
    pub screenshots: Vec<ScreenshotInfo>,
}

// 页面状态
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PageState {
    pub url: String,
    pub title: String,
    pub elements: Vec<InteractiveElement>,
    pub page_type: PageType,
    pub load_time: Duration,
    pub timestamp: DateTime<Utc>,
}
```

### 数据库模式

```sql
-- 测试用例表
CREATE TABLE test_cases (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    requirement_text TEXT NOT NULL,
    target_url TEXT NOT NULL,
    browser_type TEXT NOT NULL,
    timeout_seconds INTEGER DEFAULT 30,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    tags TEXT -- JSON数组
);

-- 测试执行记录表
CREATE TABLE test_executions (
    id TEXT PRIMARY KEY,
    test_case_id TEXT NOT NULL,
    status TEXT NOT NULL, -- 'running', 'completed', 'failed', 'cancelled'
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP,
    result_summary TEXT, -- JSON
    error_message TEXT,
    FOREIGN KEY (test_case_id) REFERENCES test_cases(id)
);

-- 交互日志表
CREATE TABLE interaction_logs (
    id TEXT PRIMARY KEY,
    execution_id TEXT NOT NULL,
    action_type TEXT NOT NULL,
    action_data TEXT NOT NULL, -- JSON
    timestamp TIMESTAMP NOT NULL,
    success BOOLEAN NOT NULL,
    error_message TEXT,
    screenshot_path TEXT,
    FOREIGN KEY (execution_id) REFERENCES test_executions(id)
);

-- 配置表
CREATE TABLE configurations (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 错误处理

### 错误类型层次结构

```rust
#[derive(Debug, thiserror::Error)]
pub enum WuidTunnelError {
    #[error("解析错误: {0}")]
    ParseError(#[from] ParseError),
    
    #[error("执行错误: {0}")]
    ExecutionError(#[from] ExecutionError),
    
    #[error("验证错误: {0}")]
    VerificationError(#[from] VerificationError),
    
    #[error("浏览器错误: {0}")]
    BrowserError(#[from] BrowserError),
    
    #[error("数据库错误: {0}")]
    DatabaseError(#[from] DatabaseError),
    
    #[error("配置错误: {0}")]
    ConfigurationError(#[from] ConfigurationError),
}

#[derive(Debug, thiserror::Error)]
pub enum ExecutionError {
    #[error("元素未找到: {selector}")]
    ElementNotFound { selector: String },
    
    #[error("操作超时: {action} 在 {timeout_seconds}秒后超时")]
    ActionTimeout { action: String, timeout_seconds: u32 },
    
    #[error("浏览器连接失败: {reason}")]
    BrowserConnectionFailed { reason: String },
    
    #[error("页面加载失败: {url}")]
    PageLoadFailed { url: String },
}

#[derive(Debug, thiserror::Error)]
pub enum VerificationError {
    #[error("验证点失败: {point_id} - {reason}")]
    VerificationPointFailed { point_id: String, reason: String },
    
    #[error("数据提取失败: {data_type}")]
    DataExtractionFailed { data_type: String },
    
    #[error("预言处理失败: {oracle_id}")]
    OracleProcessingFailed { oracle_id: String },
}
```

### 错误恢复策略

1. **重试机制**: 对于临时性错误（网络超时、元素加载延迟）实施指数退避重试
2. **降级处理**: 当某个功能模块失败时，提供基础功能继续执行
3. **用户反馈**: 提供清晰的错误信息和建议的解决方案
4. **日志记录**: 详细记录错误上下文，便于调试和改进

## 测试策略

### 单元测试

- **Rust后端**: 使用`cargo test`框架测试各个模块的核心逻辑
- **React前端**: 使用React Testing Library测试组件行为
- **集成测试**: 测试Tauri命令和事件的前后端通信

### 端到端测试

- **浏览器自动化测试**: 使用thirtyfour库测试WebDriver集成
- **用户界面测试**: 使用Tauri的WebDriver支持测试完整用户流程
- **性能测试**: 测试大规模测试用例的执行性能

### 测试数据管理

- **测试用例库**: 维护标准测试用例集合
- **模拟数据**: 为不同测试场景生成模拟的Web页面
- **回归测试**: 确保新功能不会破坏现有功能

## 正确性属性

*属性是一个特征或行为，应该在系统的所有有效执行中保持为真——本质上是关于系统应该做什么的正式声明。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*

### 属性反思

在分析验收标准后，我识别出以下冗余并进行了合并：
- **模式选择属性**: 将需求1.2/1.3与3.1/3.2合并，因为它们都测试相同的模式选择逻辑
- **元素识别属性**: 将需求2.1/2.2/2.3合并为一个综合的元素识别属性
- **数据管理属性**: 将需求6.1-6.4合并为测试用例CRUD操作的综合属性
- **配置管理属性**: 将需求7.1-7.4合并为配置管理的综合属性

### 核心正确性属性

#### 属性 1: 需求解析完整性
*对于任何*有效的自然语言测试需求，解析器应该提取出交互命令和验证预言，且输出结果包含所有必要的执行信息。
**验证需求: 1.1**

#### 属性 2: 执行模式选择正确性
*对于任何*测试需求，系统应该根据命令复杂度正确选择执行模式：包含具体步骤的需求使用特定步骤模式，简洁表达的需求使用简洁表达模式。
**验证需求: 1.2, 1.3, 3.1, 3.2**

#### 属性 3: GUI元素识别完整性
*对于任何*加载的Web页面，观察者代理应该识别所有可交互元素，为每个元素分配唯一ID和坐标标记，并推断出元素功能。
**验证需求: 2.1, 2.2, 2.3**

#### 属性 4: 知识库增强识别
*对于任何*难以识别的图标元素，当知识库中存在匹配项时，观察者代理应该使用知识库信息提高识别准确性。
**验证需求: 2.4**

#### 属性 5: 特定步骤模式执行顺序
*对于任何*使用特定步骤模式的测试，执行者代理应该按照操作列表的顺序依次执行每个操作。
**验证需求: 3.3**

#### 属性 6: 简洁表达模式计划制定
*对于任何*使用简洁表达模式的测试，规划者代理应该制定包含具体步骤的详细执行计划。
**验证需求: 3.4**

#### 属性 7: 监控者完成判断
*对于任何*简洁表达模式的执行过程，监控者代理应该能够准确判断交互命令是否已完成。
**验证需求: 3.5**

#### 属性 8: 功能验证触发
*对于任何*完成的交互执行，功能验证模块应该基于交互日志自动进行功能验证。
**验证需求: 4.1**

#### 属性 9: 测试预言处理
*对于任何*测试预言，功能验证模块应该将其转换为简单的验证点列表。
**验证需求: 4.2**

#### 属性 10: 多维数据提取
*对于任何*验证任务，功能验证模块应该从GUI元素、GUI页面和页面状态转换三个维度提取相关信息。
**验证需求: 4.3**

#### 属性 11: 验证执行集成
*对于任何*功能验证，系统应该集成验证点与提取的数据进行判断，并使用结构化格式输出结果和解释。
**验证需求: 4.4, 4.5**

#### 属性 12: 测试结果输出完整性
*对于任何*完成的测试执行，系统应该输出包含测试结果和原因分析的完整报告。
**验证需求: 1.4**

#### 属性 13: 测试用例数据管理一致性
*对于任何*测试用例的CRUD操作（创建、读取、更新、删除），系统应该正确保存、检索、修改或移除相关数据，并保持数据一致性。
**验证需求: 6.1, 6.2, 6.3, 6.4**

#### 属性 14: 配置管理有效性
*对于任何*配置操作（目标应用配置、测试参数设置、模式选择），系统应该验证配置有效性并正确保存设置。
**验证需求: 7.1, 7.2, 7.3, 7.4**

#### 属性 15: Web浏览器自动化功能
*对于任何*Web应用测试模式，系统应该能够启动浏览器自动化功能，通过WebDriver协议控制浏览器，识别DOM元素，执行浏览器操作，并验证页面状态变化。
**验证需求: 9.1, 9.2, 9.3, 9.4, 9.5**

#### 属性 16: 序列化往返一致性
*对于任何*有效的系统对象（测试用例、配置、执行结果），序列化后再反序列化应该产生等价的对象。
**验证需求: 数据持久化相关需求**

#### 属性 17: 并发执行安全性
*对于任何*并发的测试执行请求，系统应该正确处理资源竞争，确保每个测试执行的独立性和数据一致性。
**验证需求: 系统稳定性相关需求**

### 示例测试用例

以下验收标准适合作为具体示例测试：

#### 示例 1: 跨平台兼容性
验证WuidTunnel在Windows、macOS和Linux操作系统上的基本功能。
**验证需求: 5.3**

#### 示例 2: 浏览器兼容性
验证WuidTunnel支持Chrome 86+浏览器内核和主流浏览器（Chrome、Firefox、Safari、Edge）。
**验证需求: 5.7, 10.2**

#### 示例 3: 完整工作流程演示
验证WuidTunnel提供浏览器测试的完整工作流程演示功能。
**验证需求: 10.4**

### 边缘情况处理

系统应该优雅处理以下边缘情况：
- 空的或格式错误的测试需求输入
- 网络连接失败或浏览器崩溃
- 页面加载超时或元素不存在
- 并发测试执行时的资源冲突
- 大量测试数据的性能影响
## 错误处理

### 错误分类和处理策略

#### 1. 用户输入错误
- **无效测试需求**: 提供语法检查和建议修正
- **配置错误**: 实时验证配置参数的有效性
- **文件路径错误**: 检查文件存在性和权限

#### 2. 系统运行时错误
- **浏览器连接失败**: 自动重试机制，提供备选浏览器选项
- **元素定位失败**: 使用多种定位策略（CSS选择器、XPath、文本内容）
- **页面加载超时**: 可配置的超时时间和重试策略

#### 3. 网络和外部依赖错误
- **WebDriver服务不可用**: 自动启动本地WebDriver服务
- **目标网站不可访问**: 提供网络诊断信息
- **第三方服务超时**: 实施断路器模式

#### 4. 数据持久化错误
- **数据库连接失败**: 使用连接池和自动重连
- **磁盘空间不足**: 监控存储空间，提供清理建议
- **数据损坏**: 实施数据备份和恢复机制

### 错误恢复机制

```rust
// 重试策略配置
#[derive(Debug, Clone)]
pub struct RetryPolicy {
    pub max_attempts: u32,
    pub initial_delay: Duration,
    pub max_delay: Duration,
    pub backoff_multiplier: f64,
    pub retryable_errors: Vec<ErrorType>,
}

// 断路器模式实现
pub struct CircuitBreaker {
    failure_threshold: u32,
    recovery_timeout: Duration,
    current_failures: AtomicU32,
    state: AtomicU8, // 0: Closed, 1: Open, 2: HalfOpen
    last_failure_time: AtomicU64,
}

// 优雅降级服务
pub trait GracefulDegradation {
    fn fallback_strategy(&self, error: &WuidTunnelError) -> FallbackAction;
    fn health_check(&self) -> HealthStatus;
}
```

## 测试策略

### 双重测试方法

WuidTunnel采用单元测试和基于属性的测试相结合的方法：

#### 单元测试
- **具体示例验证**: 测试特定的输入输出场景
- **边缘情况处理**: 验证错误条件和边界值
- **集成点测试**: 验证组件间的接口正确性

#### 基于属性的测试
- **通用属性验证**: 验证跨所有输入的通用属性
- **随机化输入覆盖**: 通过生成大量随机输入发现边缘情况
- **不变量检查**: 验证系统状态的一致性

### 测试库和配置

#### Rust后端测试
- **测试框架**: 使用`proptest`进行基于属性的测试
- **最小迭代次数**: 每个属性测试运行100次迭代
- **测试标记格式**: `// Feature: wuid-tunnel, Property {number}: {property_text}`

```rust
use proptest::prelude::*;

#[cfg(test)]
mod tests {
    use super::*;

    // Feature: wuid-tunnel, Property 1: 需求解析完整性
    proptest! {
        #[test]
        fn test_requirement_parsing_completeness(
            requirement in any::<String>().prop_filter("valid requirement", |s| is_valid_requirement(s))
        ) {
            let parser = RequirementParser::new();
            let result = parser.parse_requirement(&requirement).unwrap();
            
            prop_assert!(!result.interaction_commands.is_empty());
            prop_assert!(!result.verification_oracles.is_empty());
        }
    }
}
```

#### React前端测试
- **测试框架**: React Testing Library + Jest
- **组件测试**: 验证用户交互和状态管理
- **集成测试**: 测试Tauri命令调用

```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import { TestCaseManager } from './TestCaseManager';

describe('TestCaseManager', () => {
  test('should create test case when form is submitted', async () => {
    const onTestCaseCreate = jest.fn();
    render(<TestCaseManager onTestCaseCreate={onTestCaseCreate} />);
    
    fireEvent.change(screen.getByLabelText('Test Name'), {
      target: { value: 'Sample Test' }
    });
    fireEvent.click(screen.getByText('Create Test'));
    
    expect(onTestCaseCreate).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Sample Test' })
    );
  });
});
```

### 性能测试

#### 负载测试
- **并发测试执行**: 验证系统在多个并发测试下的性能
- **大规模数据处理**: 测试处理大量测试用例和历史数据的能力
- **内存使用监控**: 确保长时间运行不会导致内存泄漏

#### 基准测试
- **解析性能**: 测试需求解析的速度和准确性
- **元素识别速度**: 测量页面元素识别的时间
- **验证执行效率**: 测量功能验证的执行时间

### 集成测试

#### 端到端测试流程
1. **测试用例创建**: 通过UI创建完整的测试用例
2. **浏览器自动化**: 验证WebDriver集成和浏览器控制
3. **结果验证**: 检查测试结果的准确性和完整性
4. **数据持久化**: 验证测试数据的正确保存和检索

#### 跨平台测试
- **操作系统兼容性**: 在Windows、macOS、Linux上运行相同的测试套件
- **浏览器兼容性**: 验证与Chrome、Firefox、Safari、Edge的集成
- **WebDriver兼容性**: 测试不同WebDriver实现的兼容性

### 测试数据管理

#### 测试数据生成
```rust
// 智能测试数据生成器
pub struct TestDataGenerator {
    requirement_generator: RequirementGenerator,
    web_page_generator: WebPageGenerator,
    interaction_generator: InteractionGenerator,
}

impl TestDataGenerator {
    pub fn generate_valid_requirement(&self) -> String {
        // 生成符合语法规则的测试需求
    }
    
    pub fn generate_web_page(&self, complexity: PageComplexity) -> WebPage {
        // 生成包含各种元素类型的测试页面
    }
    
    pub fn generate_interaction_sequence(&self, page: &WebPage) -> Vec<UIAction> {
        // 基于页面结构生成合理的交互序列
    }
}
```

#### 回归测试套件
- **核心功能测试**: 确保基本功能在版本更新后仍然正常工作
- **性能回归测试**: 监控性能指标，防止性能退化
- **兼容性回归测试**: 验证新版本与现有测试用例的兼容性

### 持续集成测试

#### 自动化测试流水线
1. **代码提交触发**: 每次代码提交自动运行测试套件
2. **多环境测试**: 在不同操作系统和浏览器环境中并行测试
3. **测试报告生成**: 自动生成详细的测试报告和覆盖率统计
4. **失败通知**: 测试失败时自动通知开发团队

#### 测试环境管理
- **容器化测试环境**: 使用Docker确保测试环境的一致性
- **浏览器版本管理**: 自动下载和管理不同版本的浏览器驱动
- **测试数据隔离**: 确保不同测试运行之间的数据隔离

这个设计为WuidTunnel提供了一个全面的架构框架，结合了AUITestAgent的核心理念和现代软件开发的最佳实践，确保系统的可靠性、可维护性和可扩展性。