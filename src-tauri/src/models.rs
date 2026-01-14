use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use uuid::Uuid;

// 测试用例
#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct TestCase {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub requirement_text: String,
    pub target_url: String,
    pub browser_type: BrowserType,
    pub timeout_seconds: u32,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub tags: Vec<String>,
}

// 创建测试用例请求
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateTestCaseRequest {
    pub name: String,
    pub description: Option<String>,
    pub requirement_text: String,
    pub target_url: String,
    pub browser_type: BrowserType,
    pub timeout_seconds: Option<u32>,
    pub tags: Option<Vec<String>>,
}

// 更新测试用例请求
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateTestCaseRequest {
    pub name: Option<String>,
    pub description: Option<String>,
    pub requirement_text: Option<String>,
    pub target_url: Option<String>,
    pub browser_type: Option<BrowserType>,
    pub timeout_seconds: Option<u32>,
    pub tags: Option<Vec<String>>,
}

// 浏览器类型
#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "TEXT")]
pub enum BrowserType {
    Chrome,
    Firefox,
    Edge,
    Safari,
}

impl std::fmt::Display for BrowserType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            BrowserType::Chrome => write!(f, "chrome"),
            BrowserType::Firefox => write!(f, "firefox"),
            BrowserType::Edge => write!(f, "edge"),
            BrowserType::Safari => write!(f, "Safari"),
        }
    }
}

// 交互命令
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InteractionCommand {
    pub id: String,
    pub command_type: CommandType,
    pub target_selector: String,
    pub parameters: HashMap<String, String>,
    pub order: u32,
    pub description: String,
}

// 命令类型
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum CommandType {
    Click,
    Type,
    Navigate,
    Wait,
    Scroll,
    Select,
    Screenshot,
}

// 验证预言
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerificationOracle {
    pub id: String,
    pub oracle_type: OracleType,
    pub target_selector: String,
    pub parameters: HashMap<String, String>,
    pub description: String,
}

// 预言类型
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub enum OracleType {
    ElementExists,
    ElementVisible,
    TextContains,
    TextEquals,
    UrlMatches,
    AttributeEquals,
}

// 验证点
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerificationPoint {
    pub id: String,
    pub description: String,
    pub selector: Option<String>,
    pub expected_value: Option<String>,
    pub verification_type: VerificationType,
}

// 验证类型
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum VerificationType {
    Exists,
    NotExists,
    TextEquals,
    TextContains,
    AttributeEquals,
    UrlEquals,
    UrlContains,
}

// 成功标准
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SuccessCriterion {
    pub id: String,
    pub description: String,
    pub condition: String,
}

// 测试执行状态
#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct ExecutionStatus {
    pub id: String,
    pub test_case_id: String,
    pub status: ExecutionStatusType,
    pub start_time: DateTime<Utc>,
    pub end_time: Option<DateTime<Utc>>,
    pub progress_percentage: f32,
    pub current_step: Option<String>,
    pub error_message: Option<String>,
}

// 执行状态类型
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "TEXT")]
pub enum ExecutionStatusType {
    Running,
    Completed,
    Failed,
    Cancelled,
}

impl std::fmt::Display for ExecutionStatusType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            ExecutionStatusType::Running => write!(f, "running"),
            ExecutionStatusType::Completed => write!(f, "completed"),
            ExecutionStatusType::Failed => write!(f, "failed"),
            ExecutionStatusType::Cancelled => write!(f, "cancelled"),
        }
    }
}

// 测试结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TestResult {
    pub execution_id: String,
    pub overall_success: bool,
    pub execution_time_seconds: f64,
    pub steps_completed: u32,
    pub steps_total: u32,
    pub verification_results: Vec<VerificationResult>,
    pub error_message: Option<String>,
    pub screenshots: Vec<String>,
}

// 验证结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerificationResult {
    pub point_id: String,
    pub success: bool,
    pub confidence: f32,
    pub explanation: String,
    pub evidence: Vec<Evidence>,
}

// 证据
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Evidence {
    pub evidence_type: EvidenceType,
    pub description: String,
    pub data: serde_json::Value,
}

// 证据类型
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum EvidenceType {
    Screenshot,
    ElementText,
    PageSource,
    NetworkLog,
    ConsoleLog,
}

// 应用配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfiguration {
    pub default_browser: BrowserType,
    pub default_timeout_seconds: u32,
    pub max_concurrent_executions: u32,
    pub screenshot_on_failure: bool,
    pub log_level: LogLevel,
    pub webdriver_settings: WebDriverSettings,
}

// 日志级别
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum LogLevel {
    Error,
    Warn,
    Info,
    Debug,
    Trace,
}

// WebDriver设置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WebDriverSettings {
    pub chrome_driver_path: Option<String>,
    pub firefox_driver_path: Option<String>,
    pub edge_driver_path: Option<String>,
    pub headless_mode: bool,
    pub window_size: WindowSize,
    pub implicit_wait_seconds: u32,
}

// 窗口大小
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowSize {
    pub width: u32,
    pub height: u32,
}

// 浏览器信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrowserInfo {
    pub browser_type: BrowserType,
    pub version: String,
    pub available: bool,
    pub driver_path: Option<String>,
}

// 执行进度
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExecutionProgress {
    pub execution_id: String,
    pub progress_percentage: f32,
    pub current_step: String,
    pub steps_completed: u32,
    pub steps_total: u32,
    pub elapsed_time_seconds: f64,
}

// 浏览器会话状态
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrowserSessionStatus {
    pub session_id: String,
    pub browser_type: BrowserType,
    pub status: SessionStatus,
    pub current_url: Option<String>,
}

// 会话状态
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SessionStatus {
    Starting,
    Active,
    Stopping,
    Stopped,
    Error,
}

// 默认实现
impl Default for AppConfiguration {
    fn default() -> Self {
        Self {
            default_browser: BrowserType::Chrome,
            default_timeout_seconds: 30,
            max_concurrent_executions: 3,
            screenshot_on_failure: true,
            log_level: LogLevel::Info,
            webdriver_settings: WebDriverSettings::default(),
        }
    }
}

impl Default for WebDriverSettings {
    fn default() -> Self {
        Self {
            chrome_driver_path: None,
            firefox_driver_path: None,
            edge_driver_path: None,
            headless_mode: false,
            window_size: WindowSize {
                width: 1920,
                height: 1080,
            },
            implicit_wait_seconds: 10,
        }
    }
}

// 辅助函数
impl TestCase {
    pub fn new(request: CreateTestCaseRequest) -> Self {
        let now = Utc::now();
        Self {
            id: Uuid::new_v4().to_string(),
            name: request.name,
            description: request.description,
            requirement_text: request.requirement_text,
            target_url: request.target_url,
            browser_type: request.browser_type,
            timeout_seconds: request.timeout_seconds.unwrap_or(30),
            created_at: now,
            updated_at: now,
            tags: request.tags.unwrap_or_default(),
        }
    }

    pub fn update(&mut self, request: UpdateTestCaseRequest) {
        if let Some(name) = request.name {
            self.name = name;
        }
        if let Some(description) = request.description {
            self.description = Some(description);
        }
        if let Some(requirement_text) = request.requirement_text {
            self.requirement_text = requirement_text;
        }
        if let Some(target_url) = request.target_url {
            self.target_url = target_url;
        }
        if let Some(browser_type) = request.browser_type {
            self.browser_type = browser_type;
        }
        if let Some(timeout_seconds) = request.timeout_seconds {
            self.timeout_seconds = timeout_seconds;
        }
        if let Some(tags) = request.tags {
            self.tags = tags;
        }
        self.updated_at = Utc::now();
    }
}

// ========== 新增的核心数据结构 ==========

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

// 记录的动作
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LoggedAction {
    pub id: String,
    pub action_type: ActionType,
    pub timestamp: DateTime<Utc>,
    pub target_element: Option<ElementInfo>,
    pub parameters: HashMap<String, serde_json::Value>,
    pub success: bool,
    pub error_message: Option<String>,
    pub duration_ms: u64,
}

// 动作类型
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum ActionType {
    Click,
    Type,
    Navigate,
    Wait,
    Scroll,
    Screenshot,
    Hover,
    Select,
    Submit,
    Refresh,
}

// 元素信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ElementInfo {
    pub selector: String,
    pub tag_name: String,
    pub attributes: HashMap<String, String>,
    pub text_content: Option<String>,
    pub position: ElementPosition,
}

// 元素位置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ElementPosition {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

// 页面状态
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PageState {
    pub url: String,
    pub title: String,
    pub elements: Vec<InteractiveElement>,
    pub page_type: PageType,
    pub load_time_ms: u64,
    pub timestamp: DateTime<Utc>,
}

// 交互元素
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InteractiveElement {
    pub id: String,
    pub element_type: ElementType,
    pub selector: String,
    pub tag_name: String,
    pub attributes: HashMap<String, String>,
    pub text_content: Option<String>,
    pub is_visible: bool,
    pub is_enabled: bool,
    pub position: ElementPosition,
}

// 元素类型
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ElementType {
    Button,
    Input,
    Link,
    Select,
    Checkbox,
    Radio,
    TextArea,
    Image,
    Div,
    Span,
    Other(String),
}

// 页面类型
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum PageType {
    Login,
    Dashboard,
    Form,
    List,
    Detail,
    Error,
    Loading,
    Unknown,
}

// 页面状态快照
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PageStateSnapshot {
    pub id: String,
    pub timestamp: DateTime<Utc>,
    pub page_state: PageState,
    pub screenshot_path: Option<String>,
    pub action_before: Option<String>, // 导致此状态的动作ID
}

// 截图信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScreenshotInfo {
    pub id: String,
    pub file_path: String,
    pub timestamp: DateTime<Utc>,
    pub description: Option<String>,
    pub action_id: Option<String>, // 关联的动作ID
    pub file_size_bytes: u64,
    pub dimensions: ImageDimensions,
}

// 图片尺寸
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImageDimensions {
    pub width: u32,
    pub height: u32,
}

// 执行计划
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExecutionPlan {
    pub id: String,
    pub test_case_id: String,
    pub steps: Vec<PlanStep>,
    pub estimated_duration_ms: u64,
    pub success_criteria: Vec<SuccessCriterion>,
    pub created_at: DateTime<Utc>,
}

// 计划步骤
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlanStep {
    pub step_id: String,
    pub sequence_number: u32,
    pub action: UIAction,
    pub expected_outcome: ExpectedOutcome,
    pub retry_policy: RetryPolicy,
    pub timeout_ms: u64,
}

// UI动作
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UIAction {
    pub action_type: ActionType,
    pub target_selector: String,
    pub parameters: HashMap<String, serde_json::Value>,
    pub description: String,
}

// 操作执行结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActionResult {
    pub success: bool,
    pub duration_ms: u64,
    pub error_message: Option<String>,
    pub screenshot_data: Option<Vec<u8>>,
    pub logged_action: LoggedAction,
}

// 顺序执行结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SequentialExecutionResult {
    pub total_steps: usize,
    pub successful_steps: usize,
    pub failed_steps: usize,
    pub execution_duration_ms: u64,
    pub total_action_duration_ms: u64,
    pub success_rate: f64,
    pub stopped_on_failure: bool,
    pub step_results: Vec<ActionResult>,
}

// 重试条件配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RetryConditions {
    pub max_attempts: u32,
    pub base_delay_ms: u64,
    pub max_delay_ms: u64,
    pub backoff_strategy: BackoffStrategy,
    pub retry_on_timeout: bool,
    pub retryable_errors: Vec<String>,
    pub non_retryable_errors: Vec<String>,
}

// 退避策略
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum BackoffStrategy {
    Fixed,       // 固定延迟
    Linear,      // 线性增长
    Exponential, // 指数增长
}

impl Default for RetryConditions {
    fn default() -> Self {
        Self {
            max_attempts: 3,
            base_delay_ms: 1000,
            max_delay_ms: 10000,
            backoff_strategy: BackoffStrategy::Exponential,
            retry_on_timeout: true,
            retryable_errors: vec![
                "timeout".to_string(),
                "element not found".to_string(),
                "stale element".to_string(),
                "network".to_string(),
            ],
            non_retryable_errors: vec![
                "invalid selector".to_string(),
                "permission denied".to_string(),
                "browser closed".to_string(),
            ],
        }
    }
}

// 预期结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExpectedOutcome {
    pub description: String,
    pub verification_points: Vec<String>, // 验证点ID列表
    pub success_indicators: Vec<SuccessIndicator>,
}

// 成功指标
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SuccessIndicator {
    pub indicator_type: IndicatorType,
    pub target: String,
    pub expected_value: serde_json::Value,
}

// 指标类型
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum IndicatorType {
    ElementExists,
    ElementNotExists,
    TextEquals,
    TextContains,
    AttributeEquals,
    UrlEquals,
    UrlContains,
    PageTitleEquals,
    PageTitleContains,
}

// 重试策略
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RetryPolicy {
    pub max_attempts: u32,
    pub delay_ms: u64,
    pub backoff_multiplier: f64,
    pub max_delay_ms: u64,
}

impl Default for RetryPolicy {
    fn default() -> Self {
        Self {
            max_attempts: 3,
            delay_ms: 1000,
            backoff_multiplier: 2.0,
            max_delay_ms: 10000,
        }
    }
}

// 监控结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MonitoringResult {
    pub is_completed: bool,
    pub current_state: PageState,
    pub progress_percentage: f32,
    pub feedback: MonitorFeedback,
    pub next_actions: Vec<UIAction>,
    pub timestamp: DateTime<Utc>,
}

// 监控反馈
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MonitorFeedback {
    pub feedback_type: FeedbackType,
    pub message: String,
    pub suggestions: Vec<String>,
    pub confidence: f32,
}

// 反馈类型
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum FeedbackType {
    Success,
    Warning,
    Error,
    Info,
}

// 执行摘要
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExecutionSummary {
    pub total_steps: u32,
    pub completed_steps: u32,
    pub failed_steps: u32,
    pub skipped_steps: u32,
    pub total_duration_ms: u64,
    pub success_rate: f32,
}

// 提取的数据
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExtractedData {
    pub data_type: String,
    pub value: serde_json::Value,
    pub source_element: Option<ElementInfo>,
    pub extraction_method: String,
    pub confidence: f32,
    pub timestamp: DateTime<Utc>,
}

// 辅助函数实现
impl InteractionLog {
    pub fn new(execution_id: String, test_case_id: String) -> Self {
        Self {
            execution_id,
            test_case_id,
            start_time: Utc::now(),
            end_time: None,
            actions: Vec::new(),
            page_states: Vec::new(),
            screenshots: Vec::new(),
        }
    }

    pub fn add_action(&mut self, action: LoggedAction) {
        self.actions.push(action);
    }

    pub fn add_page_state(&mut self, state: PageStateSnapshot) {
        self.page_states.push(state);
    }

    pub fn add_screenshot(&mut self, screenshot: ScreenshotInfo) {
        self.screenshots.push(screenshot);
    }

    pub fn finish(&mut self) {
        self.end_time = Some(Utc::now());
    }
}

impl LoggedAction {
    pub fn new(action_type: ActionType, target_element: Option<ElementInfo>) -> Self {
        Self {
            id: Uuid::new_v4().to_string(),
            action_type,
            timestamp: Utc::now(),
            target_element,
            parameters: HashMap::new(),
            success: false,
            error_message: None,
            duration_ms: 0,
        }
    }

    pub fn with_parameter(mut self, key: &str, value: serde_json::Value) -> Self {
        self.parameters.insert(key.to_string(), value);
        self
    }

    pub fn mark_success(mut self, duration_ms: u64) -> Self {
        self.success = true;
        self.duration_ms = duration_ms;
        self
    }

    pub fn mark_failure(mut self, error: String, duration_ms: u64) -> Self {
        self.success = false;
        self.error_message = Some(error);
        self.duration_ms = duration_ms;
        self
    }
}

impl PageState {
    pub fn new(url: String, title: String) -> Self {
        Self {
            url,
            title,
            elements: Vec::new(),
            page_type: PageType::Unknown,
            load_time_ms: 0,
            timestamp: Utc::now(),
        }
    }

    pub fn add_element(&mut self, element: InteractiveElement) {
        self.elements.push(element);
    }

    pub fn find_element_by_selector(&self, selector: &str) -> Option<&InteractiveElement> {
        self.elements.iter().find(|e| e.selector == selector)
    }

    pub fn get_interactive_elements(&self) -> Vec<&InteractiveElement> {
        self.elements
            .iter()
            .filter(|e| e.is_enabled && e.is_visible)
            .collect()
    }
}

impl ExecutionPlan {
    pub fn new(test_case_id: String) -> Self {
        Self {
            id: Uuid::new_v4().to_string(),
            test_case_id,
            steps: Vec::new(),
            estimated_duration_ms: 0,
            success_criteria: Vec::new(),
            created_at: Utc::now(),
        }
    }

    pub fn add_step(&mut self, step: PlanStep) {
        self.estimated_duration_ms += step.timeout_ms;
        self.steps.push(step);
    }

    pub fn get_step_by_id(&self, step_id: &str) -> Option<&PlanStep> {
        self.steps.iter().find(|s| s.step_id == step_id)
    }
}
// 执行步骤（用于规划者代理）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExecutionStep {
    pub id: String,
    pub step_number: usize,
    pub name: String,
    pub description: String,
    pub actions: Vec<UIAction>,
    pub expected_results: Vec<String>,
    pub timeout_ms: u64,
}

// 完成状态
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum CompletionStatus {
    InProgress,
    Completed,
    Failed,
    Cancelled,
}

// 健康状态
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum HealthStatus {
    Healthy,
    Degraded,
    Unhealthy,
    Timeout,
    Disabled,
    Unknown,
}

// 扩展的监控结果（用于监控者代理）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExtendedMonitoringResult {
    pub id: String,
    pub execution_plan_id: String,
    pub status: CompletionStatus,
    pub completion_rate: f64,
    pub success_rate: f64,
    pub total_steps: u32,
    pub completed_steps: u32,
    pub successful_steps: u32,
    pub failed_steps: u32,
    pub total_duration_ms: u64,
    pub average_step_duration_ms: u64,
    pub issues: Vec<MonitoringIssue>,
    pub recommendations: Vec<String>,
    pub created_at: DateTime<Utc>,
}

// 监控问题
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MonitoringIssue {
    pub severity: IssueSeverity,
    pub category: IssueCategory,
    pub description: String,
    pub suggested_action: String,
    pub timestamp: DateTime<Utc>,
}

// 问题严重程度
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum IssueSeverity {
    Low,
    Medium,
    High,
    Critical,
}

// 问题类别
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum IssueCategory {
    Performance,
    Functionality,
    Stability,
    Network,
    Browser,
    Element,
    Timeout,
    Custom(String),
}

// 完成检查结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompletionCheckResult {
    pub is_complete: bool,
    pub status: CompletionStatus,
    pub confidence: f64,
    pub matched_indicators: Vec<String>,
    pub failed_checks: Vec<String>,
    pub recommendations: Vec<String>,
}
// Display implementations for enums
impl std::fmt::Display for CommandType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            CommandType::Click => write!(f, "click"),
            CommandType::Type => write!(f, "type"),
            CommandType::Navigate => write!(f, "navigate"),
            CommandType::Wait => write!(f, "wait"),
            CommandType::Scroll => write!(f, "scroll"),
            CommandType::Select => write!(f, "select"),
            CommandType::Screenshot => write!(f, "screenshot"),
        }
    }
}

impl std::fmt::Display for OracleType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            OracleType::ElementExists => write!(f, "element_exists"),
            OracleType::ElementVisible => write!(f, "element_visible"),
            OracleType::TextContains => write!(f, "text_contains"),
            OracleType::TextEquals => write!(f, "text_equals"),
            OracleType::UrlMatches => write!(f, "url_matches"),
            OracleType::AttributeEquals => write!(f, "attribute_equals"),
        }
    }
}

impl CommandType {
    pub fn as_str(&self) -> &str {
        match self {
            CommandType::Click => "click",
            CommandType::Type => "type",
            CommandType::Navigate => "navigate",
            CommandType::Wait => "wait",
            CommandType::Scroll => "scroll",
            CommandType::Select => "select",
            CommandType::Screenshot => "screenshot",
        }
    }
}

impl OracleType {
    pub fn as_str(&self) -> &str {
        match self {
            OracleType::ElementExists => "element_exists",
            OracleType::ElementVisible => "element_visible",
            OracleType::TextContains => "text_contains",
            OracleType::TextEquals => "text_equals",
            OracleType::UrlMatches => "url_matches",
            OracleType::AttributeEquals => "attribute_equals",
        }
    }
}
// 扩展的执行计划（用于规划者代理）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExtendedExecutionPlan {
    pub id: String,
    pub test_case_id: String,
    pub name: String,
    pub description: String,
    pub steps: Vec<ExecutionStep>,
    pub estimated_duration_ms: u64,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}
