// Monitor agent implementation
// Handles completion status determination and execution monitoring

use crate::core::webdriver_client::WebDriverClient;
use crate::models::{
    ActionResult, CompletionCheckResult, CompletionStatus, ExecutionStep, ExtendedExecutionPlan,
    ExtendedMonitoringResult, HealthStatus, IssueCategory, IssueSeverity, MonitoringIssue,
};
use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tracing::{debug, info, warn};
use uuid::Uuid;

/// 监控者代理 - 负责完成状态判断和执行监控
pub struct MonitorAgent {
    webdriver_client: Option<Arc<WebDriverClient>>,
    monitoring_rules: Vec<MonitoringRule>,
    completion_criteria: HashMap<String, CompletionCriteria>,
    health_checks: Vec<HealthCheck>,
    monitoring_history: Vec<MonitoringSnapshot>,
}

/// 监控规则
#[derive(Debug, Clone)]
pub struct MonitoringRule {
    pub name: String,
    pub description: String,
    pub condition: MonitoringCondition,
    pub action: MonitoringAction,
    pub priority: u32,
    pub enabled: bool,
}

/// 监控条件
#[derive(Debug, Clone)]
pub enum MonitoringCondition {
    TimeoutExceeded(u64),
    ErrorRateHigh(f64),
    SuccessRateBelow(f64),
    ElementNotFound(String),
    PageNotLoaded,
    NetworkError,
    BrowserCrashed,
    CustomCondition(String),
}

/// 监控动作
#[derive(Debug, Clone)]
pub enum MonitoringAction {
    StopExecution,
    RetryStep,
    TakeScreenshot,
    LogWarning(String),
    NotifyUser(String),
    RestartBrowser,
    CustomAction(String),
}

/// 完成标准
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompletionCriteria {
    pub name: String,
    pub success_indicators: Vec<SuccessIndicator>,
    pub failure_indicators: Vec<FailureIndicator>,
    pub timeout_ms: u64,
    pub required_confidence: f64,
}

/// 成功指示器
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SuccessIndicator {
    ElementPresent(String),
    TextPresent(String),
    UrlContains(String),
    UrlEquals(String),
    ElementTextEquals(String, String),
    ElementAttributeEquals(String, String, String),
    PageTitleContains(String),
    NoErrors,
    CustomCheck(String),
}

/// 失败指示器
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum FailureIndicator {
    ElementNotPresent(String),
    TextNotPresent(String),
    ErrorMessagePresent(String),
    PageNotLoaded,
    TimeoutReached,
    BrowserError,
    NetworkError,
    UrlContains(String),
    CustomFailure(String),
}

/// 健康检查
#[derive(Debug, Clone)]
pub struct HealthCheck {
    pub name: String,
    pub check_type: HealthCheckType,
    pub interval_ms: u64,
    pub timeout_ms: u64,
    pub enabled: bool,
}

/// 健康检查类型
#[derive(Debug, Clone)]
pub enum HealthCheckType {
    BrowserResponsive,
    PageLoaded,
    NetworkConnectivity,
    ElementAccessible(String),
    JavaScriptErrors,
    MemoryUsage,
    CustomCheck(String),
}

/// 监控快照
#[derive(Debug, Clone)]
pub struct MonitoringSnapshot {
    pub timestamp: chrono::DateTime<chrono::Utc>,
    pub execution_id: String,
    pub step_number: usize,
    pub status: CompletionStatus,
    pub metrics: MonitoringMetrics,
    pub issues: Vec<MonitoringIssue>,
}

/// 监控指标
#[derive(Debug, Clone)]
pub struct MonitoringMetrics {
    pub execution_time_ms: u64,
    pub success_rate: f64,
    pub error_count: u32,
    pub warning_count: u32,
    pub memory_usage_mb: Option<f64>,
    pub cpu_usage_percent: Option<f64>,
    pub network_latency_ms: Option<u64>,
}

impl MonitorAgent {
    /// 创建新的监控者代理
    pub fn new() -> Self {
        let mut agent = Self {
            webdriver_client: None,
            monitoring_rules: Vec::new(),
            completion_criteria: HashMap::new(),
            health_checks: Vec::new(),
            monitoring_history: Vec::new(),
        };

        agent.initialize_monitoring_rules();
        agent.initialize_completion_criteria();
        agent.initialize_health_checks();

        agent
    }

    /// 设置 WebDriver 客户端
    pub fn with_webdriver_client(mut self, client: Arc<WebDriverClient>) -> Self {
        self.webdriver_client = Some(client);
        self
    }

    /// 初始化监控规则
    fn initialize_monitoring_rules(&mut self) {
        self.monitoring_rules = vec![
            MonitoringRule {
                name: "timeout_monitor".to_string(),
                description: "监控执行超时".to_string(),
                condition: MonitoringCondition::TimeoutExceeded(30000),
                action: MonitoringAction::StopExecution,
                priority: 1,
                enabled: true,
            },
            MonitoringRule {
                name: "error_rate_monitor".to_string(),
                description: "监控错误率".to_string(),
                condition: MonitoringCondition::ErrorRateHigh(0.5),
                action: MonitoringAction::LogWarning("高错误率检测".to_string()),
                priority: 2,
                enabled: true,
            },
            MonitoringRule {
                name: "success_rate_monitor".to_string(),
                description: "监控成功率".to_string(),
                condition: MonitoringCondition::SuccessRateBelow(0.7),
                action: MonitoringAction::NotifyUser("成功率过低".to_string()),
                priority: 3,
                enabled: true,
            },
            MonitoringRule {
                name: "browser_crash_monitor".to_string(),
                description: "监控浏览器崩溃".to_string(),
                condition: MonitoringCondition::BrowserCrashed,
                action: MonitoringAction::RestartBrowser,
                priority: 1,
                enabled: true,
            },
        ];
    }

    /// 初始化完成标准
    fn initialize_completion_criteria(&mut self) {
        // 登录完成标准
        let login_criteria = CompletionCriteria {
            name: "login_completion".to_string(),
            success_indicators: vec![
                SuccessIndicator::ElementPresent("logout".to_string()),
                SuccessIndicator::ElementPresent("dashboard".to_string()),
                SuccessIndicator::TextPresent("welcome".to_string()),
                SuccessIndicator::UrlContains("dashboard".to_string()),
            ],
            failure_indicators: vec![
                FailureIndicator::TextNotPresent("error".to_string()),
                FailureIndicator::ElementNotPresent("login-error".to_string()),
                FailureIndicator::UrlContains("login".to_string()),
            ],
            timeout_ms: 10000,
            required_confidence: 0.8,
        };
        self.completion_criteria
            .insert("login".to_string(), login_criteria);

        // 搜索完成标准
        let search_criteria = CompletionCriteria {
            name: "search_completion".to_string(),
            success_indicators: vec![
                SuccessIndicator::ElementPresent("search-results".to_string()),
                SuccessIndicator::TextPresent("results".to_string()),
                SuccessIndicator::ElementPresent(".result-item".to_string()),
            ],
            failure_indicators: vec![
                FailureIndicator::TextNotPresent("no results".to_string()),
                FailureIndicator::ElementNotPresent("error-message".to_string()),
            ],
            timeout_ms: 8000,
            required_confidence: 0.75,
        };
        self.completion_criteria
            .insert("search".to_string(), search_criteria);

        // 表单提交完成标准
        let form_criteria = CompletionCriteria {
            name: "form_submission_completion".to_string(),
            success_indicators: vec![
                SuccessIndicator::TextPresent("success".to_string()),
                SuccessIndicator::TextPresent("submitted".to_string()),
                SuccessIndicator::ElementPresent("success-message".to_string()),
            ],
            failure_indicators: vec![
                FailureIndicator::TextNotPresent("error".to_string()),
                FailureIndicator::ElementNotPresent("validation-error".to_string()),
                FailureIndicator::TextNotPresent("required".to_string()),
            ],
            timeout_ms: 5000,
            required_confidence: 0.85,
        };
        self.completion_criteria
            .insert("form_submission".to_string(), form_criteria);

        // 通用页面加载完成标准
        let page_load_criteria = CompletionCriteria {
            name: "page_load_completion".to_string(),
            success_indicators: vec![
                SuccessIndicator::NoErrors,
                SuccessIndicator::ElementPresent("body".to_string()),
            ],
            failure_indicators: vec![
                FailureIndicator::PageNotLoaded,
                FailureIndicator::NetworkError,
            ],
            timeout_ms: 15000,
            required_confidence: 0.9,
        };
        self.completion_criteria
            .insert("page_load".to_string(), page_load_criteria);
    }

    /// 初始化健康检查
    fn initialize_health_checks(&mut self) {
        self.health_checks = vec![
            HealthCheck {
                name: "browser_responsive".to_string(),
                check_type: HealthCheckType::BrowserResponsive,
                interval_ms: 5000,
                timeout_ms: 3000,
                enabled: true,
            },
            HealthCheck {
                name: "page_loaded".to_string(),
                check_type: HealthCheckType::PageLoaded,
                interval_ms: 2000,
                timeout_ms: 1000,
                enabled: true,
            },
            HealthCheck {
                name: "network_connectivity".to_string(),
                check_type: HealthCheckType::NetworkConnectivity,
                interval_ms: 10000,
                timeout_ms: 5000,
                enabled: true,
            },
            HealthCheck {
                name: "javascript_errors".to_string(),
                check_type: HealthCheckType::JavaScriptErrors,
                interval_ms: 3000,
                timeout_ms: 1000,
                enabled: true,
            },
        ];
    }

    /// 监控执行步骤完成状态
    pub async fn monitor_step_completion(
        &mut self,
        step: &ExecutionStep,
        execution_start: Instant,
    ) -> Result<CompletionCheckResult> {
        info!("Monitoring completion for step: {}", step.name);

        let client = self
            .webdriver_client
            .as_ref()
            .ok_or_else(|| anyhow::anyhow!("WebDriver client not set"))?;

        // 检查超时
        let elapsed = execution_start.elapsed();
        if elapsed.as_millis() as u64 > step.timeout_ms {
            warn!(
                "Step timeout exceeded: {}ms > {}ms",
                elapsed.as_millis(),
                step.timeout_ms
            );
            return Ok(CompletionCheckResult {
                is_complete: true,
                status: CompletionStatus::Failed,
                confidence: 1.0,
                matched_indicators: vec![],
                failed_checks: vec!["超时".to_string()],
                recommendations: vec!["增加超时时间或优化操作".to_string()],
            });
        }

        // 根据步骤类型选择完成标准
        let criteria_key = self.determine_completion_criteria_key(step);
        let criteria = self
            .completion_criteria
            .get(&criteria_key)
            .cloned()
            .unwrap_or_else(|| self.create_default_criteria());

        // 检查成功指示器
        let mut matched_success = Vec::new();
        let mut success_confidence = 0.0;

        for indicator in &criteria.success_indicators {
            if let Ok(matches) = self.check_success_indicator(indicator, client).await {
                if matches {
                    matched_success.push(format!("{:?}", indicator));
                    success_confidence += 1.0 / criteria.success_indicators.len() as f64;
                }
            }
        }

        // 检查失败指示器
        let mut failed_checks = Vec::new();
        let mut failure_detected = false;

        for indicator in &criteria.failure_indicators {
            if let Ok(matches) = self.check_failure_indicator(indicator, client).await {
                if matches {
                    failed_checks.push(format!("{:?}", indicator));
                    failure_detected = true;
                }
            }
        }

        // 确定完成状态
        let (is_complete, status) = if failure_detected {
            (true, CompletionStatus::Failed)
        } else if success_confidence >= criteria.required_confidence {
            (true, CompletionStatus::Completed)
        } else if elapsed.as_millis() as u64 > criteria.timeout_ms / 2 {
            // 如果超过一半时间还没完成，标记为进行中但可能有问题
            (false, CompletionStatus::InProgress)
        } else {
            (false, CompletionStatus::InProgress)
        };

        // 生成建议
        let recommendations =
            self.generate_completion_recommendations(&criteria, success_confidence, &failed_checks);

        let result = CompletionCheckResult {
            is_complete,
            status,
            confidence: success_confidence,
            matched_indicators: matched_success,
            failed_checks,
            recommendations,
        };

        debug!("Completion check result: {:?}", result);
        Ok(result)
    }

    /// 监控整个执行计划的完成状态
    pub async fn monitor_execution_plan(
        &mut self,
        plan: &ExtendedExecutionPlan,
        results: &[ActionResult],
    ) -> Result<ExtendedMonitoringResult> {
        info!("Monitoring execution plan: {}", plan.name);

        let total_steps = plan.steps.len();
        let completed_steps = results.len();
        let successful_steps = results.iter().filter(|r| r.success).count();
        let failed_steps = results.iter().filter(|r| !r.success).count();

        // 计算指标
        let success_rate = if completed_steps > 0 {
            successful_steps as f64 / completed_steps as f64
        } else {
            0.0
        };

        let completion_rate = completed_steps as f64 / total_steps as f64;

        let total_duration: u64 = results.iter().map(|r| r.duration_ms).sum();
        let average_step_duration = if completed_steps > 0 {
            total_duration / completed_steps as u64
        } else {
            0
        };

        // 确定整体状态
        let overall_status = if completion_rate >= 1.0 {
            if success_rate >= 0.8 {
                CompletionStatus::Completed
            } else {
                CompletionStatus::Failed
            }
        } else if failed_steps > 0 && success_rate < 0.5 {
            CompletionStatus::Failed
        } else {
            CompletionStatus::InProgress
        };

        // 检查监控规则
        let mut triggered_rules = Vec::new();
        for rule in &self.monitoring_rules {
            if rule.enabled
                && self
                    .check_monitoring_rule(rule, success_rate, total_duration)
                    .await?
            {
                triggered_rules.push(rule.name.clone());
                info!("Monitoring rule triggered: {}", rule.name);
            }
        }

        // 收集问题
        let mut issues = Vec::new();

        if success_rate < 0.7 {
            issues.push(MonitoringIssue {
                severity: IssueSeverity::Medium,
                category: IssueCategory::Functionality,
                description: format!("成功率较低: {:.1}%", success_rate * 100.0),
                suggested_action: "检查失败的步骤并优化选择器或等待条件".to_string(),
                timestamp: chrono::Utc::now(),
            });
        }

        if average_step_duration > 5000 {
            issues.push(MonitoringIssue {
                severity: IssueSeverity::Low,
                category: IssueCategory::Performance,
                description: format!("平均步骤执行时间较长: {}ms", average_step_duration),
                suggested_action: "优化操作序列或减少等待时间".to_string(),
                timestamp: chrono::Utc::now(),
            });
        }

        // 创建监控结果
        let monitoring_result = ExtendedMonitoringResult {
            id: Uuid::new_v4().to_string(),
            execution_plan_id: plan.id.clone(),
            status: overall_status.clone(),
            completion_rate,
            success_rate,
            total_steps: total_steps as u32,
            completed_steps: completed_steps as u32,
            successful_steps: successful_steps as u32,
            failed_steps: failed_steps as u32,
            total_duration_ms: total_duration,
            average_step_duration_ms: average_step_duration,
            issues: issues.clone(),
            recommendations: self.generate_execution_recommendations(
                success_rate,
                completion_rate,
                &triggered_rules,
            ),
            created_at: chrono::Utc::now(),
        };

        // 记录监控快照
        let snapshot = MonitoringSnapshot {
            timestamp: chrono::Utc::now(),
            execution_id: plan.id.clone(),
            step_number: completed_steps,
            status: overall_status,
            metrics: MonitoringMetrics {
                execution_time_ms: total_duration,
                success_rate,
                error_count: failed_steps as u32,
                warning_count: issues.len() as u32,
                memory_usage_mb: None,
                cpu_usage_percent: None,
                network_latency_ms: None,
            },
            issues: monitoring_result.issues.clone(),
        };
        self.monitoring_history.push(snapshot);

        info!(
            "Execution monitoring completed: {:.1}% success rate, {:.1}% completion rate",
            success_rate * 100.0,
            completion_rate * 100.0
        );

        Ok(monitoring_result)
    }

    /// 执行健康检查
    pub async fn perform_health_check(&self, check_name: &str) -> Result<HealthStatus> {
        let health_check = self
            .health_checks
            .iter()
            .find(|hc| hc.name == check_name)
            .ok_or_else(|| anyhow::anyhow!("Health check not found: {}", check_name))?;

        if !health_check.enabled {
            return Ok(HealthStatus::Disabled);
        }

        let client = self
            .webdriver_client
            .as_ref()
            .ok_or_else(|| anyhow::anyhow!("WebDriver client not set"))?;

        debug!("Performing health check: {}", check_name);

        match &health_check.check_type {
            HealthCheckType::BrowserResponsive => {
                match tokio::time::timeout(
                    Duration::from_millis(health_check.timeout_ms),
                    client.get_current_url(),
                )
                .await
                {
                    Ok(Ok(_)) => Ok(HealthStatus::Healthy),
                    Ok(Err(_)) => Ok(HealthStatus::Unhealthy),
                    Err(_) => Ok(HealthStatus::Timeout),
                }
            }
            HealthCheckType::PageLoaded => match client.element_exists("body").await {
                true => Ok(HealthStatus::Healthy),
                false => Ok(HealthStatus::Unhealthy),
            },
            HealthCheckType::NetworkConnectivity => {
                // 简单的网络检查 - 尝试获取当前URL
                match client.get_current_url().await {
                    Ok(url) if !url.is_empty() => Ok(HealthStatus::Healthy),
                    _ => Ok(HealthStatus::Unhealthy),
                }
            }
            HealthCheckType::ElementAccessible(selector) => {
                match client.element_visible(selector).await {
                    Ok(true) => Ok(HealthStatus::Healthy),
                    Ok(false) => Ok(HealthStatus::Degraded),
                    Err(_) => Ok(HealthStatus::Unhealthy),
                }
            }
            HealthCheckType::JavaScriptErrors => {
                // 这里需要实现JavaScript错误检查
                // 目前返回健康状态
                Ok(HealthStatus::Healthy)
            }
            HealthCheckType::MemoryUsage => {
                // 内存使用检查需要额外的实现
                Ok(HealthStatus::Unknown)
            }
            HealthCheckType::CustomCheck(_) => Ok(HealthStatus::Unknown),
        }
    }

    /// 检查成功指示器
    async fn check_success_indicator(
        &self,
        indicator: &SuccessIndicator,
        client: &WebDriverClient,
    ) -> Result<bool> {
        match indicator {
            SuccessIndicator::ElementPresent(selector) => Ok(client.element_exists(selector).await),
            SuccessIndicator::TextPresent(text) => {
                let page_source = client.get_page_source().await.unwrap_or_default();
                Ok(page_source.contains(text))
            }
            SuccessIndicator::UrlContains(fragment) => {
                let current_url = client.get_current_url().await.unwrap_or_default();
                Ok(current_url.contains(fragment))
            }
            SuccessIndicator::UrlEquals(expected_url) => {
                let current_url = client.get_current_url().await.unwrap_or_default();
                Ok(current_url == *expected_url)
            }
            SuccessIndicator::ElementTextEquals(selector, expected_text) => {
                match client.get_element_text(selector).await {
                    Ok(actual_text) => Ok(actual_text == *expected_text),
                    Err(_) => Ok(false),
                }
            }
            SuccessIndicator::ElementAttributeEquals(_selector, _attribute, _expected_value) => {
                // 这里需要实现获取元素属性的功能
                // 目前返回false
                Ok(false)
            }
            SuccessIndicator::PageTitleContains(text) => {
                let title = client.get_page_title().await.unwrap_or_default();
                Ok(title.contains(text))
            }
            SuccessIndicator::NoErrors => {
                // 检查页面是否有错误信息
                let error_selectors = vec![
                    ".error",
                    ".alert-error",
                    ".danger",
                    "[role='alert']",
                    ".error-message",
                    ".validation-error",
                ];

                for selector in error_selectors {
                    if client.element_exists(selector).await {
                        return Ok(false);
                    }
                }
                Ok(true)
            }
            SuccessIndicator::CustomCheck(_) => {
                Ok(false) // 需要具体实现
            }
        }
    }

    /// 检查失败指示器
    async fn check_failure_indicator(
        &self,
        indicator: &FailureIndicator,
        client: &WebDriverClient,
    ) -> Result<bool> {
        match indicator {
            FailureIndicator::ElementNotPresent(selector) => {
                Ok(!client.element_exists(selector).await)
            }
            FailureIndicator::TextNotPresent(text) => {
                let page_source = client.get_page_source().await.unwrap_or_default();
                Ok(!page_source.contains(text))
            }
            FailureIndicator::ErrorMessagePresent(error_text) => {
                let page_source = client.get_page_source().await.unwrap_or_default();
                Ok(page_source.contains(error_text))
            }
            FailureIndicator::PageNotLoaded => Ok(!client.element_exists("body").await),
            FailureIndicator::TimeoutReached => {
                // 这个应该在外部检查
                Ok(false)
            }
            FailureIndicator::BrowserError => {
                // 检查浏览器是否响应
                match client.get_current_url().await {
                    Ok(_) => Ok(false),
                    Err(_) => Ok(true),
                }
            }
            FailureIndicator::NetworkError => {
                let current_url = client.get_current_url().await.unwrap_or_default();
                Ok(current_url.is_empty() || current_url.contains("error"))
            }
            FailureIndicator::UrlContains(fragment) => {
                let current_url = client.get_current_url().await.unwrap_or_default();
                Ok(current_url.contains(fragment))
            }
            FailureIndicator::CustomFailure(_) => {
                Ok(false) // 需要具体实现
            }
        }
    }

    /// 检查监控规则
    async fn check_monitoring_rule(
        &self,
        rule: &MonitoringRule,
        success_rate: f64,
        total_duration: u64,
    ) -> Result<bool> {
        match &rule.condition {
            MonitoringCondition::TimeoutExceeded(threshold) => Ok(total_duration > *threshold),
            MonitoringCondition::ErrorRateHigh(threshold) => Ok((1.0 - success_rate) > *threshold),
            MonitoringCondition::SuccessRateBelow(threshold) => Ok(success_rate < *threshold),
            MonitoringCondition::ElementNotFound(selector) => {
                if let Some(client) = &self.webdriver_client {
                    Ok(!client.element_exists(selector).await)
                } else {
                    Ok(false)
                }
            }
            MonitoringCondition::PageNotLoaded => {
                if let Some(client) = &self.webdriver_client {
                    Ok(!client.element_exists("body").await)
                } else {
                    Ok(false)
                }
            }
            MonitoringCondition::NetworkError => {
                if let Some(client) = &self.webdriver_client {
                    match client.get_current_url().await {
                        Ok(url) => Ok(url.is_empty()),
                        Err(_) => Ok(true),
                    }
                } else {
                    Ok(false)
                }
            }
            MonitoringCondition::BrowserCrashed => {
                if let Some(client) = &self.webdriver_client {
                    match client.get_current_url().await {
                        Ok(_) => Ok(false),
                        Err(_) => Ok(true),
                    }
                } else {
                    Ok(false)
                }
            }
            MonitoringCondition::CustomCondition(_) => {
                Ok(false) // 需要具体实现
            }
        }
    }

    /// 确定完成标准键
    fn determine_completion_criteria_key(&self, step: &ExecutionStep) -> String {
        let description_lower = step.description.to_lowercase();

        if description_lower.contains("登录") || description_lower.contains("login") {
            "login".to_string()
        } else if description_lower.contains("搜索") || description_lower.contains("search") {
            "search".to_string()
        } else if description_lower.contains("提交") || description_lower.contains("submit") {
            "form_submission".to_string()
        } else if description_lower.contains("导航") || description_lower.contains("navigate") {
            "page_load".to_string()
        } else {
            "page_load".to_string() // 默认使用页面加载标准
        }
    }

    /// 创建默认完成标准
    fn create_default_criteria(&self) -> CompletionCriteria {
        CompletionCriteria {
            name: "default".to_string(),
            success_indicators: vec![
                SuccessIndicator::NoErrors,
                SuccessIndicator::ElementPresent("body".to_string()),
            ],
            failure_indicators: vec![
                FailureIndicator::PageNotLoaded,
                FailureIndicator::BrowserError,
            ],
            timeout_ms: 10000,
            required_confidence: 0.5,
        }
    }

    /// 生成完成建议
    fn generate_completion_recommendations(
        &self,
        criteria: &CompletionCriteria,
        confidence: f64,
        failed_checks: &[String],
    ) -> Vec<String> {
        let mut recommendations = Vec::new();

        if confidence < criteria.required_confidence {
            recommendations.push(format!(
                "置信度不足 ({:.1}% < {:.1}%)，建议检查成功指示器",
                confidence * 100.0,
                criteria.required_confidence * 100.0
            ));
        }

        if !failed_checks.is_empty() {
            recommendations.push("检测到失败指示器，建议检查页面状态".to_string());
        }

        if confidence == 0.0 {
            recommendations.push("未检测到任何成功指示器，可能需要调整完成标准".to_string());
        }

        recommendations
    }

    /// 生成执行建议
    fn generate_execution_recommendations(
        &self,
        success_rate: f64,
        completion_rate: f64,
        triggered_rules: &[String],
    ) -> Vec<String> {
        let mut recommendations = Vec::new();

        if success_rate < 0.5 {
            recommendations.push("成功率过低，建议检查选择器和操作逻辑".to_string());
        }

        if completion_rate < 1.0 && success_rate > 0.8 {
            recommendations.push("部分步骤未完成但成功率较高，可能存在超时问题".to_string());
        }

        if !triggered_rules.is_empty() {
            recommendations.push(format!(
                "触发了监控规则: {}，建议检查相关问题",
                triggered_rules.join(", ")
            ));
        }

        if recommendations.is_empty() {
            recommendations.push("执行状态良好，无特殊建议".to_string());
        }

        recommendations
    }

    /// 获取监控历史
    pub fn get_monitoring_history(&self) -> &[MonitoringSnapshot] {
        &self.monitoring_history
    }

    /// 清空监控历史
    pub fn clear_monitoring_history(&mut self) {
        self.monitoring_history.clear();
    }
}
