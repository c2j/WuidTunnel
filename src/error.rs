use thiserror::Error;

#[derive(Debug, Error)]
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

#[derive(Debug, Error)]
pub enum ParseError {
    #[error("无效的需求格式: {message}")]
    InvalidFormat { message: String },
    
    #[error("缺少必需字段: {field}")]
    MissingField { field: String },
    
    #[error("不支持的命令类型: {command_type}")]
    UnsupportedCommandType { command_type: String },
}

#[derive(Debug, Error)]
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

#[derive(Debug, Error)]
pub enum VerificationError {
    #[error("验证点失败: {point_id} - {reason}")]
    VerificationPointFailed { point_id: String, reason: String },
    
    #[error("数据提取失败: {data_type}")]
    DataExtractionFailed { data_type: String },
    
    #[error("预言处理失败: {oracle_id}")]
    OracleProcessingFailed { oracle_id: String },
}

#[derive(Debug, Error)]
pub enum BrowserError {
    #[error("WebDriver错误: {message}")]
    WebDriverError { message: String },
    
    #[error("浏览器启动失败: {browser_type}")]
    BrowserStartupFailed { browser_type: String },
    
    #[error("会话不存在: {session_id}")]
    SessionNotFound { session_id: String },
    
    #[error("浏览器错误: {message}")]
    BrowserError { message: String },
}

#[derive(Debug, Error)]
pub enum DatabaseError {
    #[error("连接失败: {message}")]
    ConnectionFailed { message: String },
    
    #[error("查询失败: {message}")]
    QueryFailed { message: String },
    
    #[error("迁移失败: {message}")]
    MigrationFailed { message: String },
}

#[derive(Debug, Error)]
pub enum ConfigurationError {
    #[error("无效配置: {key} = {value}")]
    InvalidConfiguration { key: String, value: String },
    
    #[error("配置文件不存在: {path}")]
    ConfigFileNotFound { path: String },
    
    #[error("配置保存失败: {message}")]
    SaveFailed { message: String },
}

// Convert errors to strings for Tauri commands
impl From<WuidTunnelError> for String {
    fn from(error: WuidTunnelError) -> Self {
        error.to_string()
    }
}

impl From<sqlx::Error> for DatabaseError {
    fn from(error: sqlx::Error) -> Self {
        DatabaseError::QueryFailed {
            message: error.to_string(),
        }
    }
}