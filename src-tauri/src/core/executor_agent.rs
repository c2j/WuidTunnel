// Executor agent implementation
// Handles UI action execution and interaction logging

use crate::core::webdriver_client::WebDriverClient;
use crate::models::{
    ActionResult, ActionType, BackoffStrategy, LoggedAction, RetryConditions,
    SequentialExecutionResult, UIAction,
};
use anyhow::Result;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tracing::{error, info, warn};

/// 执行者代理 - 负责UI操作执行和日志记录
pub struct ExecutorAgent {
    webdriver_client: Option<Arc<WebDriverClient>>,
    interaction_log: Vec<LoggedAction>,
    retry_config: RetryConfig,
    timeout_config: TimeoutConfig,
}

/// 重试配置
#[derive(Debug, Clone)]
pub struct RetryConfig {
    pub max_attempts: u32,
    pub base_delay_ms: u64,
    pub max_delay_ms: u64,
    pub backoff_multiplier: f64,
}

/// 超时配置
#[derive(Debug, Clone)]
pub struct TimeoutConfig {
    pub default_timeout_ms: u64,
    pub click_timeout_ms: u64,
    pub type_timeout_ms: u64,
    pub wait_timeout_ms: u64,
    pub navigation_timeout_ms: u64,
}

impl ExecutorAgent {
    /// 创建新的执行者代理
    pub fn new() -> Self {
        Self {
            webdriver_client: None,
            interaction_log: Vec::new(),
            retry_config: RetryConfig::default(),
            timeout_config: TimeoutConfig::default(),
        }
    }

    /// 设置 WebDriver 客户端
    pub fn with_webdriver_client(mut self, client: Arc<WebDriverClient>) -> Self {
        self.webdriver_client = Some(client);
        self
    }

    /// 设置重试配置
    pub fn with_retry_config(mut self, config: RetryConfig) -> Self {
        self.retry_config = config;
        self
    }

    /// 设置超时配置
    pub fn with_timeout_config(mut self, config: TimeoutConfig) -> Self {
        self.timeout_config = config;
        self
    }

    /// 执行UI操作
    pub async fn execute_action(&mut self, action: UIAction) -> Result<ActionResult> {
        info!(
            "Executing action: {:?} on {}",
            action.action_type, action.target_selector
        );

        let client = self
            .webdriver_client
            .as_ref()
            .ok_or_else(|| anyhow::anyhow!("WebDriver client not set"))?;

        let start_time = Instant::now();
        let mut logged_action = LoggedAction::new(action.action_type.clone(), None);

        // 设置操作参数
        for (key, value) in &action.parameters {
            logged_action = logged_action.with_parameter(key, value.clone());
        }

        // 执行操作（带重试）
        let result = self.execute_with_retry(&action, client).await;
        let duration = start_time.elapsed();

        // 创建结果
        let action_result = match result {
            Ok(screenshot_data) => {
                logged_action = logged_action.mark_success(duration.as_millis() as u64);
                ActionResult {
                    success: true,
                    duration_ms: duration.as_millis() as u64,
                    error_message: None,
                    screenshot_data,
                    logged_action: logged_action.clone(),
                }
            }
            Err(e) => {
                let error_msg = e.to_string();
                logged_action =
                    logged_action.mark_failure(error_msg.clone(), duration.as_millis() as u64);
                ActionResult {
                    success: false,
                    duration_ms: duration.as_millis() as u64,
                    error_message: Some(error_msg),
                    screenshot_data: None,
                    logged_action: logged_action.clone(),
                }
            }
        };

        // 记录到日志
        self.interaction_log.push(logged_action);

        info!(
            "Action completed in {}ms, success: {}",
            action_result.duration_ms, action_result.success
        );

        Ok(action_result)
    }

    /// 带重试的操作执行
    async fn execute_with_retry(
        &self,
        action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        let max_attempts = self.retry_config.max_attempts;
        let mut last_error = None;

        for attempt in 1..=max_attempts {
            match self.execute_single_action(action, client).await {
                Ok(result) => return Ok(result),
                Err(e) => {
                    last_error = Some(e);
                    if attempt < max_attempts {
                        let delay = self.calculate_retry_delay(attempt);
                        warn!("Action attempt {} failed, retrying in {}ms", attempt, delay);
                        tokio::time::sleep(Duration::from_millis(delay)).await;
                    }
                }
            }
        }

        Err(last_error.unwrap_or_else(|| anyhow::anyhow!("All retry attempts failed")))
    }

    /// 执行单个操作
    async fn execute_single_action(
        &self,
        action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        match action.action_type {
            ActionType::Click => self.execute_click(action, client).await,
            ActionType::Type => self.execute_type(action, client).await,
            ActionType::Navigate => self.execute_navigate(action, client).await,
            ActionType::Wait => self.execute_wait(action, client).await,
            ActionType::Scroll => self.execute_scroll(action, client).await,
            ActionType::Screenshot => self.execute_screenshot(action, client).await,
            ActionType::Hover => self.execute_hover(action, client).await,
            ActionType::Select => self.execute_select(action, client).await,
            ActionType::Submit => self.execute_submit(action, client).await,
            ActionType::Refresh => self.execute_refresh(action, client).await,
        }
    }

    /// 执行点击操作
    async fn execute_click(
        &self,
        action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        info!("Clicking element: {}", action.target_selector);

        // 等待元素可见
        let timeout = self.timeout_config.click_timeout_ms;
        client
            .wait_for_element(&action.target_selector, timeout / 1000)
            .await?;

        // 执行点击
        client.click_element(&action.target_selector).await?;

        // 等待页面稳定
        tokio::time::sleep(Duration::from_millis(500)).await;

        Ok(None)
    }

    /// 执行输入操作
    async fn execute_type(
        &self,
        action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        let text = action
            .parameters
            .get("text")
            .and_then(|v| v.as_str())
            .ok_or_else(|| anyhow::anyhow!("Missing 'text' parameter for type action"))?;

        info!("Typing '{}' into element: {}", text, action.target_selector);

        // 等待元素可见
        let timeout = self.timeout_config.type_timeout_ms;
        client
            .wait_for_element(&action.target_selector, timeout / 1000)
            .await?;

        // 执行输入
        client.type_text(&action.target_selector, text).await?;

        Ok(None)
    }

    /// 执行导航操作
    async fn execute_navigate(
        &self,
        action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        let url = action
            .parameters
            .get("url")
            .and_then(|v| v.as_str())
            .ok_or_else(|| anyhow::anyhow!("Missing 'url' parameter for navigate action"))?;

        info!("Navigating to: {}", url);

        client.navigate_to(url).await?;

        Ok(None)
    }

    /// 执行等待操作
    async fn execute_wait(
        &self,
        action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        let duration_ms = action
            .parameters
            .get("duration_ms")
            .and_then(|v| v.as_u64())
            .unwrap_or(1000);

        info!("Waiting for {}ms", duration_ms);

        client.wait(duration_ms).await?;

        Ok(None)
    }

    /// 执行滚动操作
    async fn execute_scroll(
        &self,
        action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        info!("Scrolling to element: {}", action.target_selector);

        client.scroll_to_element(&action.target_selector).await?;

        Ok(None)
    }

    /// 执行截图操作
    async fn execute_screenshot(
        &self,
        _action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        info!("Taking screenshot");

        let screenshot_data = client.take_screenshot().await?;
        Ok(Some(screenshot_data))
    }

    /// 执行悬停操作
    async fn execute_hover(
        &self,
        action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        info!("Hovering over element: {}", action.target_selector);

        // 注意：thirtyfour 可能没有直接的 hover 方法，这里使用滚动到元素作为替代
        client.scroll_to_element(&action.target_selector).await?;

        Ok(None)
    }

    /// 执行选择操作
    async fn execute_select(
        &self,
        action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        let value = action
            .parameters
            .get("value")
            .and_then(|v| v.as_str())
            .ok_or_else(|| anyhow::anyhow!("Missing 'value' parameter for select action"))?;

        info!(
            "Selecting '{}' in element: {}",
            value, action.target_selector
        );

        // 这里需要实现选择框的选择逻辑
        // 目前先点击元素
        client.click_element(&action.target_selector).await?;

        Ok(None)
    }

    /// 执行提交操作
    async fn execute_submit(
        &self,
        action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        info!("Submitting form with element: {}", action.target_selector);

        client.click_element(&action.target_selector).await?;

        // 等待页面可能的跳转
        tokio::time::sleep(Duration::from_millis(1000)).await;

        Ok(None)
    }

    /// 执行刷新操作
    async fn execute_refresh(
        &self,
        _action: &UIAction,
        client: &WebDriverClient,
    ) -> Result<Option<Vec<u8>>> {
        info!("Refreshing page");

        // 获取当前URL并重新导航
        let current_url = client.get_current_url().await?;
        client.navigate_to(&current_url).await?;

        Ok(None)
    }

    /// 计算重试延迟
    fn calculate_retry_delay(&self, attempt: u32) -> u64 {
        let delay = self.retry_config.base_delay_ms as f64
            * self
                .retry_config
                .backoff_multiplier
                .powi(attempt as i32 - 1);

        (delay as u64).min(self.retry_config.max_delay_ms)
    }

    /// 批量执行操作
    pub async fn execute_actions(&mut self, actions: Vec<UIAction>) -> Result<Vec<ActionResult>> {
        let mut results = Vec::new();

        for (index, action) in actions.into_iter().enumerate() {
            info!("Executing action {} of batch", index + 1);

            let result = self.execute_action(action).await?;
            let success = result.success;
            results.push(result);

            // 如果操作失败，根据配置决定是否继续
            if !success {
                warn!("Action {} failed, continuing with next action", index + 1);
                // 可以在这里添加失败处理逻辑
            }
        }

        Ok(results)
    }

    /// 特定步骤模式执行 - 顺序执行操作列表，支持重试和错误处理
    pub async fn execute_sequential_steps(
        &mut self,
        actions: Vec<UIAction>,
        stop_on_failure: bool,
    ) -> Result<SequentialExecutionResult> {
        let total_actions = actions.len();
        info!("Starting sequential execution of {} steps", total_actions);

        let mut results = Vec::new();
        let mut total_duration = 0u64;
        let mut successful_steps = 0;
        let mut failed_steps = 0;
        let start_time = Instant::now();

        for (index, action) in actions.into_iter().enumerate() {
            let step_number = index + 1;
            info!(
                "Executing step {}/{}: {:?}",
                step_number, total_actions, action.action_type
            );

            let step_result = self.execute_action(action).await?;
            total_duration += step_result.duration_ms;

            if step_result.success {
                successful_steps += 1;
                info!("Step {} completed successfully", step_number);
            } else {
                failed_steps += 1;
                warn!(
                    "Step {} failed: {:?}",
                    step_number, step_result.error_message
                );

                if stop_on_failure {
                    error!("Stopping execution due to failure at step {}", step_number);
                    results.push(step_result);
                    break;
                }
            }

            results.push(step_result);
        }

        let execution_duration = start_time.elapsed().as_millis() as u64;
        let success_rate = if results.is_empty() {
            0.0
        } else {
            successful_steps as f64 / results.len() as f64
        };

        let sequential_result = SequentialExecutionResult {
            total_steps: results.len(),
            successful_steps,
            failed_steps,
            execution_duration_ms: execution_duration,
            total_action_duration_ms: total_duration,
            success_rate,
            stopped_on_failure: stop_on_failure && failed_steps > 0,
            step_results: results,
        };

        info!(
            "Sequential execution completed: {}/{} steps successful, success rate: {:.2}%",
            successful_steps,
            sequential_result.total_steps,
            success_rate * 100.0
        );

        Ok(sequential_result)
    }

    /// 执行单个步骤，支持条件重试
    pub async fn execute_step_with_conditions(
        &mut self,
        action: UIAction,
        retry_conditions: RetryConditions,
    ) -> Result<ActionResult> {
        info!("Executing step with conditions: {:?}", action.action_type);

        let mut attempts = 0;
        let max_attempts = retry_conditions.max_attempts;
        let mut last_result = None;

        while attempts < max_attempts {
            attempts += 1;
            info!("Step attempt {}/{}", attempts, max_attempts);

            let result = self.execute_action(action.clone()).await?;

            if result.success {
                info!("Step succeeded on attempt {}", attempts);
                return Ok(result);
            }

            last_result = Some(result.clone());

            // 检查是否应该重试
            if attempts < max_attempts && self.should_retry(&result, &retry_conditions) {
                let delay = self.calculate_retry_delay_with_conditions(attempts, &retry_conditions);
                warn!(
                    "Step failed on attempt {}, retrying in {}ms",
                    attempts, delay
                );
                tokio::time::sleep(Duration::from_millis(delay)).await;
            } else {
                break;
            }
        }

        warn!("Step failed after {} attempts", attempts);
        Ok(last_result.unwrap_or_else(|| ActionResult {
            success: false,
            duration_ms: 0,
            error_message: Some("No attempts were made".to_string()),
            screenshot_data: None,
            logged_action: LoggedAction::new(action.action_type, None),
        }))
    }

    /// 检查是否应该重试
    fn should_retry(&self, result: &ActionResult, conditions: &RetryConditions) -> bool {
        if let Some(ref error_msg) = result.error_message {
            // 检查是否包含可重试的错误类型
            for retryable_error in &conditions.retryable_errors {
                if error_msg.contains(retryable_error) {
                    return true;
                }
            }

            // 检查是否包含不可重试的错误类型
            for non_retryable_error in &conditions.non_retryable_errors {
                if error_msg.contains(non_retryable_error) {
                    return false;
                }
            }
        }

        // 默认重试策略：超时错误可重试，其他错误根据配置决定
        conditions.retry_on_timeout
            && result
                .error_message
                .as_ref()
                .map(|msg| msg.contains("timeout") || msg.contains("wait"))
                .unwrap_or(false)
    }

    /// 根据条件计算重试延迟
    fn calculate_retry_delay_with_conditions(
        &self,
        attempt: u32,
        conditions: &RetryConditions,
    ) -> u64 {
        match conditions.backoff_strategy {
            BackoffStrategy::Fixed => conditions.base_delay_ms,
            BackoffStrategy::Linear => conditions.base_delay_ms * attempt as u64,
            BackoffStrategy::Exponential => {
                let delay = conditions.base_delay_ms as f64 * 2.0_f64.powi(attempt as i32 - 1);
                (delay as u64).min(conditions.max_delay_ms)
            }
        }
    }

    /// 获取交互日志
    pub fn get_interaction_log(&self) -> &[LoggedAction] {
        &self.interaction_log
    }

    /// 清空交互日志
    pub fn clear_interaction_log(&mut self) {
        self.interaction_log.clear();
    }

    /// 验证元素存在
    pub async fn verify_element_exists(&self, selector: &str) -> Result<bool> {
        let client = self
            .webdriver_client
            .as_ref()
            .ok_or_else(|| anyhow::anyhow!("WebDriver client not set"))?;

        Ok(client.element_exists(selector).await)
    }

    /// 验证元素可见
    pub async fn verify_element_visible(&self, selector: &str) -> Result<bool> {
        let client = self
            .webdriver_client
            .as_ref()
            .ok_or_else(|| anyhow::anyhow!("WebDriver client not set"))?;

        client.element_visible(selector).await
    }

    /// 获取元素文本
    pub async fn get_element_text(&self, selector: &str) -> Result<String> {
        let client = self
            .webdriver_client
            .as_ref()
            .ok_or_else(|| anyhow::anyhow!("WebDriver client not set"))?;

        client.get_element_text(selector).await
    }
}

impl Default for RetryConfig {
    fn default() -> Self {
        Self {
            max_attempts: 3,
            base_delay_ms: 1000,
            max_delay_ms: 10000,
            backoff_multiplier: 2.0,
        }
    }
}

impl Default for TimeoutConfig {
    fn default() -> Self {
        Self {
            default_timeout_ms: 30000,
            click_timeout_ms: 10000,
            type_timeout_ms: 10000,
            wait_timeout_ms: 30000,
            navigation_timeout_ms: 30000,
        }
    }
}
