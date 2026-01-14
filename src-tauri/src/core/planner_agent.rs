// Planner agent implementation
// Handles execution plan generation and test case planning

use crate::models::{
    ActionType, CommandType, ExecutionStep, ExtendedExecutionPlan, InteractionCommand, TestCase,
    UIAction, VerificationOracle,
};
use anyhow::Result;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use tracing::{debug, info, warn};
use uuid::Uuid;

/// 规划者代理 - 负责执行计划生成和测试用例规划
pub struct PlannerAgent {
    knowledge_base: HashMap<String, PlanningPattern>,
    execution_templates: HashMap<String, ExecutionTemplate>,
    optimization_rules: Vec<OptimizationRule>,
}

/// 规划模式 - 常见的UI操作模式
#[derive(Debug, Clone)]
pub struct PlanningPattern {
    pub name: String,
    pub description: String,
    pub trigger_conditions: Vec<String>,
    pub action_sequence: Vec<ActionTemplate>,
    pub success_indicators: Vec<String>,
    pub failure_indicators: Vec<String>,
}

/// 操作模板
#[derive(Debug, Clone)]
pub struct ActionTemplate {
    pub action_type: ActionType,
    pub selector_pattern: String,
    pub parameters: HashMap<String, String>,
    pub wait_conditions: Vec<WaitCondition>,
    pub retry_config: Option<RetryConfig>,
}

/// 等待条件
#[derive(Debug, Clone)]
pub enum WaitCondition {
    ElementVisible(String),
    ElementClickable(String),
    PageLoad,
    TextPresent(String),
    UrlContains(String),
    CustomDelay(u64),
}

/// 重试配置
#[derive(Debug, Clone)]
pub struct RetryConfig {
    pub max_attempts: u32,
    pub delay_ms: u64,
    pub conditions: Vec<String>,
}

/// 执行模板
#[derive(Debug, Clone)]
pub struct ExecutionTemplate {
    pub name: String,
    pub description: String,
    pub steps: Vec<ExecutionStepTemplate>,
    pub prerequisites: Vec<String>,
    pub expected_outcomes: Vec<String>,
}

/// 执行步骤模板
#[derive(Debug, Clone)]
pub struct ExecutionStepTemplate {
    pub step_type: String,
    pub description: String,
    pub actions: Vec<ActionTemplate>,
    pub verifications: Vec<VerificationTemplate>,
}

/// 验证模板
#[derive(Debug, Clone)]
pub struct VerificationTemplate {
    pub verification_type: String,
    pub target: String,
    pub expected_value: String,
    pub tolerance: Option<String>,
}

/// 优化规则
#[derive(Debug, Clone)]
pub struct OptimizationRule {
    pub name: String,
    pub condition: String,
    pub optimization: String,
    pub priority: u32,
}

/// 计划生成结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlanningResult {
    pub execution_plan: ExtendedExecutionPlan,
    pub confidence_score: f64,
    pub estimated_duration_ms: u64,
    pub risk_factors: Vec<String>,
    pub optimization_suggestions: Vec<String>,
}

impl PlannerAgent {
    /// 创建新的规划者代理
    pub fn new() -> Self {
        let mut agent = Self {
            knowledge_base: HashMap::new(),
            execution_templates: HashMap::new(),
            optimization_rules: Vec::new(),
        };

        agent.initialize_knowledge_base();
        agent.initialize_execution_templates();
        agent.initialize_optimization_rules();

        agent
    }

    /// 初始化知识库
    fn initialize_knowledge_base(&mut self) {
        // 登录模式
        let login_pattern = PlanningPattern {
            name: "login".to_string(),
            description: "用户登录流程".to_string(),
            trigger_conditions: vec![
                "登录".to_string(),
                "用户名".to_string(),
                "密码".to_string(),
                "sign in".to_string(),
                "login".to_string(),
            ],
            action_sequence: vec![
                ActionTemplate {
                    action_type: ActionType::Type,
                    selector_pattern: "input[type='text'], input[name*='user'], input[id*='user']".to_string(),
                    parameters: HashMap::from([("text".to_string(), "{username}".to_string())]),
                    wait_conditions: vec![WaitCondition::ElementVisible("input[type='text']".to_string())],
                    retry_config: Some(RetryConfig {
                        max_attempts: 3,
                        delay_ms: 1000,
                        conditions: vec!["element not found".to_string()],
                    }),
                },
                ActionTemplate {
                    action_type: ActionType::Type,
                    selector_pattern: "input[type='password'], input[name*='pass'], input[id*='pass']".to_string(),
                    parameters: HashMap::from([("text".to_string(), "{password}".to_string())]),
                    wait_conditions: vec![WaitCondition::ElementVisible("input[type='password']".to_string())],
                    retry_config: None,
                },
                ActionTemplate {
                    action_type: ActionType::Click,
                    selector_pattern: "button[type='submit'], input[type='submit'], button:contains('登录'), button:contains('Login')".to_string(),
                    parameters: HashMap::new(),
                    wait_conditions: vec![WaitCondition::ElementClickable("button[type='submit']".to_string())],
                    retry_config: None,
                },
            ],
            success_indicators: vec![
                "dashboard".to_string(),
                "welcome".to_string(),
                "logout".to_string(),
                "profile".to_string(),
            ],
            failure_indicators: vec![
                "error".to_string(),
                "invalid".to_string(),
                "incorrect".to_string(),
                "failed".to_string(),
            ],
        };
        self.knowledge_base
            .insert("login".to_string(), login_pattern);

        // 搜索模式
        let search_pattern = PlanningPattern {
            name: "search".to_string(),
            description: "搜索功能流程".to_string(),
            trigger_conditions: vec![
                "搜索".to_string(),
                "查找".to_string(),
                "search".to_string(),
                "find".to_string(),
            ],
            action_sequence: vec![
                ActionTemplate {
                    action_type: ActionType::Type,
                    selector_pattern: "input[type='search'], input[name*='search'], input[placeholder*='搜索'], input[placeholder*='search']".to_string(),
                    parameters: HashMap::from([("text".to_string(), "{search_term}".to_string())]),
                    wait_conditions: vec![WaitCondition::ElementVisible("input[type='search']".to_string())],
                    retry_config: None,
                },
                ActionTemplate {
                    action_type: ActionType::Click,
                    selector_pattern: "button[type='submit'], button:contains('搜索'), button:contains('Search'), .search-button".to_string(),
                    parameters: HashMap::new(),
                    wait_conditions: vec![WaitCondition::ElementClickable("button".to_string())],
                    retry_config: None,
                },
            ],
            success_indicators: vec![
                "results".to_string(),
                "found".to_string(),
                "matches".to_string(),
            ],
            failure_indicators: vec![
                "no results".to_string(),
                "not found".to_string(),
                "error".to_string(),
            ],
        };
        self.knowledge_base
            .insert("search".to_string(), search_pattern);

        // 表单填写模式
        let form_pattern = PlanningPattern {
            name: "form_fill".to_string(),
            description: "表单填写流程".to_string(),
            trigger_conditions: vec![
                "填写".to_string(),
                "表单".to_string(),
                "form".to_string(),
                "register".to_string(),
                "注册".to_string(),
            ],
            action_sequence: vec![
                ActionTemplate {
                    action_type: ActionType::Type,
                    selector_pattern: "input[type='text'], input[type='email'], input[type='tel']"
                        .to_string(),
                    parameters: HashMap::from([("text".to_string(), "{field_value}".to_string())]),
                    wait_conditions: vec![WaitCondition::ElementVisible("input".to_string())],
                    retry_config: None,
                },
                ActionTemplate {
                    action_type: ActionType::Click,
                    selector_pattern: "button[type='submit'], input[type='submit']".to_string(),
                    parameters: HashMap::new(),
                    wait_conditions: vec![WaitCondition::ElementClickable(
                        "button[type='submit']".to_string(),
                    )],
                    retry_config: None,
                },
            ],
            success_indicators: vec![
                "success".to_string(),
                "submitted".to_string(),
                "thank you".to_string(),
            ],
            failure_indicators: vec![
                "required".to_string(),
                "invalid".to_string(),
                "error".to_string(),
            ],
        };
        self.knowledge_base
            .insert("form_fill".to_string(), form_pattern);
    }

    /// 初始化执行模板
    fn initialize_execution_templates(&mut self) {
        // Web应用测试模板
        let web_app_template = ExecutionTemplate {
            name: "web_app_test".to_string(),
            description: "Web应用功能测试模板".to_string(),
            steps: vec![
                ExecutionStepTemplate {
                    step_type: "setup".to_string(),
                    description: "测试环境准备".to_string(),
                    actions: vec![ActionTemplate {
                        action_type: ActionType::Navigate,
                        selector_pattern: "".to_string(),
                        parameters: HashMap::from([("url".to_string(), "{base_url}".to_string())]),
                        wait_conditions: vec![WaitCondition::PageLoad],
                        retry_config: None,
                    }],
                    verifications: vec![VerificationTemplate {
                        verification_type: "url_contains".to_string(),
                        target: "current_url".to_string(),
                        expected_value: "{base_url}".to_string(),
                        tolerance: None,
                    }],
                },
                ExecutionStepTemplate {
                    step_type: "main_action".to_string(),
                    description: "主要操作执行".to_string(),
                    actions: vec![], // 将根据具体需求填充
                    verifications: vec![],
                },
                ExecutionStepTemplate {
                    step_type: "verification".to_string(),
                    description: "结果验证".to_string(),
                    actions: vec![ActionTemplate {
                        action_type: ActionType::Screenshot,
                        selector_pattern: "".to_string(),
                        parameters: HashMap::new(),
                        wait_conditions: vec![],
                        retry_config: None,
                    }],
                    verifications: vec![],
                },
            ],
            prerequisites: vec!["浏览器已启动".to_string(), "网络连接正常".to_string()],
            expected_outcomes: vec!["功能正常执行".to_string(), "预期结果匹配".to_string()],
        };
        self.execution_templates
            .insert("web_app_test".to_string(), web_app_template);
    }

    /// 初始化优化规则
    fn initialize_optimization_rules(&mut self) {
        self.optimization_rules = vec![
            OptimizationRule {
                name: "combine_sequential_waits".to_string(),
                condition: "连续等待操作".to_string(),
                optimization: "合并等待时间".to_string(),
                priority: 1,
            },
            OptimizationRule {
                name: "batch_similar_actions".to_string(),
                condition: "相似操作类型".to_string(),
                optimization: "批量执行".to_string(),
                priority: 2,
            },
            OptimizationRule {
                name: "add_implicit_waits".to_string(),
                condition: "缺少等待条件".to_string(),
                optimization: "添加隐式等待".to_string(),
                priority: 3,
            },
        ];
    }

    /// 从测试用例生成执行计划
    pub fn generate_execution_plan(&self, test_case: &TestCase) -> Result<PlanningResult> {
        info!(
            "Generating execution plan for test case: {}",
            test_case.name
        );

        let mut execution_steps = Vec::new();
        let mut estimated_duration = 0u64;
        let confidence_score = 1.0;
        let risk_factors = Vec::new();
        let mut optimization_suggestions = Vec::new();

        // 分析需求文本并生成执行步骤（简化版本）
        let actions = self.extract_actions_from_requirement(&test_case.requirement_text)?;

        for (index, action_desc) in actions.iter().enumerate() {
            let step = self.create_concise_step(action_desc, index)?;
            estimated_duration += step.timeout_ms;
            execution_steps.push(step);
        }

        // 添加验证步骤（基于需求文本的简单验证）
        let verification_step = ExecutionStep {
            id: Uuid::new_v4().to_string(),
            step_number: execution_steps.len() + 1,
            name: "验证结果".to_string(),
            description: "验证测试结果".to_string(),
            actions: vec![UIAction {
                action_type: ActionType::Screenshot,
                target_selector: "".to_string(),
                parameters: HashMap::new(),
                description: "截图验证".to_string(),
            }],
            expected_results: vec!["验证通过".to_string()],
            timeout_ms: 5000,
        };
        execution_steps.push(verification_step);
        estimated_duration += 5000;

        // 应用优化规则
        let optimized_steps = self.apply_optimization_rules(execution_steps)?;
        optimization_suggestions = self.generate_optimization_suggestions(&optimized_steps);

        // 创建执行计划
        let execution_plan = ExtendedExecutionPlan {
            id: Uuid::new_v4().to_string(),
            test_case_id: test_case.id.clone(),
            name: format!("执行计划: {}", test_case.name),
            description: format!("为测试用例 '{}' 生成的执行计划", test_case.name),
            steps: optimized_steps,
            estimated_duration_ms: estimated_duration,
            created_at: chrono::Utc::now(),
            updated_at: chrono::Utc::now(),
        };

        let planning_result = PlanningResult {
            execution_plan,
            confidence_score,
            estimated_duration_ms: estimated_duration,
            risk_factors,
            optimization_suggestions,
        };

        info!(
            "Execution plan generated with confidence: {:.2}, estimated duration: {}ms",
            confidence_score, estimated_duration
        );

        Ok(planning_result)
    }

    /// 规划交互命令
    fn plan_interaction_command(
        &self,
        command: &InteractionCommand,
        step_index: usize,
    ) -> Result<StepPlanningResult> {
        debug!("Planning interaction command: {:?}", command.command_type);

        // 检查是否匹配已知模式
        let pattern = self.find_matching_pattern(&command.description);

        let mut actions = Vec::new();
        let mut estimated_duration = 2000u64; // 默认2秒
        let mut confidence = 0.8;
        let mut risks = Vec::new();

        match command.command_type.as_str() {
            "click" => {
                actions.push(UIAction {
                    action_type: ActionType::Click,
                    target_selector: command.target_selector.clone(),
                    parameters: command
                        .parameters
                        .iter()
                        .map(|(k, v)| (k.clone(), Value::String(v.clone())))
                        .collect(),
                    description: command.description.clone(),
                });
                estimated_duration = 1500;
                confidence = 0.9;
            }
            "type" | "input" => {
                actions.push(UIAction {
                    action_type: ActionType::Type,
                    target_selector: command.target_selector.clone(),
                    parameters: command
                        .parameters
                        .iter()
                        .map(|(k, v)| (k.clone(), Value::String(v.clone())))
                        .collect(),
                    description: command.description.clone(),
                });
                estimated_duration = 2000;
                confidence = 0.85;
            }
            "navigate" => {
                actions.push(UIAction {
                    action_type: ActionType::Navigate,
                    target_selector: "".to_string(),
                    parameters: command
                        .parameters
                        .iter()
                        .map(|(k, v)| (k.clone(), Value::String(v.clone())))
                        .collect(),
                    description: command.description.clone(),
                });
                estimated_duration = 3000;
                confidence = 0.95;
            }
            "wait" => {
                let duration = command
                    .parameters
                    .get("duration_ms")
                    .and_then(|v| v.parse::<u64>().ok())
                    .unwrap_or(1000);
                actions.push(UIAction {
                    action_type: ActionType::Wait,
                    target_selector: "".to_string(),
                    parameters: command
                        .parameters
                        .iter()
                        .map(|(k, v)| (k.clone(), Value::String(v.clone())))
                        .collect(),
                    description: command.description.clone(),
                });
                estimated_duration = duration;
                confidence = 1.0;
            }
            _ => {
                warn!("Unknown command type: {}", command.command_type);
                confidence = 0.5;
                risks.push(format!("未知命令类型: {}", command.command_type));
            }
        }

        // 如果匹配到模式，应用模式优化
        if let Some(pattern) = pattern {
            confidence *= 1.1; // 提高置信度
            info!("Applied pattern: {} for command", pattern.name);
        }

        // 添加隐式等待
        if !command.target_selector.is_empty() && command.command_type != CommandType::Wait {
            let wait_action = UIAction {
                action_type: ActionType::Wait,
                target_selector: "".to_string(),
                parameters: HashMap::from([("duration_ms".to_string(), Value::from(500))]),
                description: "隐式等待".to_string(),
            };
            actions.insert(0, wait_action);
            estimated_duration += 500;
        }

        let step = ExecutionStep {
            id: Uuid::new_v4().to_string(),
            step_number: step_index + 1,
            name: format!("步骤 {}: {}", step_index + 1, command.description),
            description: command.description.clone(),
            actions,
            expected_results: vec![format!("成功执行 {}", command.command_type)],
            timeout_ms: estimated_duration * 2, // 超时时间为预估时间的2倍
        };

        Ok(StepPlanningResult {
            step,
            estimated_duration_ms: estimated_duration,
            confidence,
            risks,
        })
    }

    /// 规划验证预言
    fn plan_verification_oracle(&self, oracle: &VerificationOracle) -> Result<StepPlanningResult> {
        debug!("Planning verification oracle: {:?}", oracle.oracle_type);

        let mut actions = Vec::new();
        let estimated_duration = 1000u64;
        let confidence = 0.9;
        let risks = Vec::new();

        // 根据验证类型添加相应的操作
        match oracle.oracle_type.as_str() {
            "text_verification" => {
                // 文本验证可能需要截图来记录状态
                let expected_text = oracle
                    .parameters
                    .get("expected_value")
                    .unwrap_or(&oracle.description);
                actions.push(UIAction {
                    action_type: ActionType::Screenshot,
                    target_selector: "".to_string(),
                    parameters: HashMap::new(),
                    description: format!("验证文本: {}", expected_text),
                });
            }
            "element_verification" => {
                // 元素验证
                actions.push(UIAction {
                    action_type: ActionType::Screenshot,
                    target_selector: "".to_string(),
                    parameters: HashMap::new(),
                    description: format!("验证元素: {}", oracle.target_selector),
                });
            }
            "url_verification" => {
                // URL验证
                let expected_url = oracle
                    .parameters
                    .get("expected_value")
                    .unwrap_or(&oracle.description);
                actions.push(UIAction {
                    action_type: ActionType::Screenshot,
                    target_selector: "".to_string(),
                    parameters: HashMap::new(),
                    description: format!("验证URL: {}", expected_url),
                });
            }
            _ => {
                warn!("Unknown oracle type: {}", oracle.oracle_type);
            }
        }

        let expected_result = oracle
            .parameters
            .get("expected_value")
            .unwrap_or(&oracle.description);
        let step = ExecutionStep {
            id: Uuid::new_v4().to_string(),
            step_number: 0, // 将在后续调整
            name: format!("验证: {}", oracle.description),
            description: oracle.description.clone(),
            actions,
            expected_results: vec![format!("验证通过: {}", expected_result)],
            timeout_ms: estimated_duration * 2,
        };

        Ok(StepPlanningResult {
            step,
            estimated_duration_ms: estimated_duration,
            confidence,
            risks,
        })
    }

    /// 查找匹配的模式
    fn find_matching_pattern(&self, description: &str) -> Option<&PlanningPattern> {
        let description_lower = description.to_lowercase();

        for pattern in self.knowledge_base.values() {
            for trigger in &pattern.trigger_conditions {
                if description_lower.contains(&trigger.to_lowercase()) {
                    return Some(pattern);
                }
            }
        }

        None
    }

    /// 应用优化规则
    fn apply_optimization_rules(
        &self,
        mut steps: Vec<ExecutionStep>,
    ) -> Result<Vec<ExecutionStep>> {
        info!("Applying optimization rules to {} steps", steps.len());

        // 合并连续等待操作
        steps = self.merge_consecutive_waits(steps)?;

        // 添加隐式等待
        steps = self.add_implicit_waits(steps)?;

        // 重新编号步骤
        for (index, step) in steps.iter_mut().enumerate() {
            step.step_number = index + 1;
        }

        info!("Optimization completed, final step count: {}", steps.len());
        Ok(steps)
    }

    /// 合并连续等待操作
    fn merge_consecutive_waits(&self, steps: Vec<ExecutionStep>) -> Result<Vec<ExecutionStep>> {
        let mut optimized_steps = Vec::new();
        let mut i = 0;

        while i < steps.len() {
            let current_step = &steps[i];

            // 检查是否为等待步骤
            if current_step.actions.len() == 1
                && current_step.actions[0].action_type == ActionType::Wait
            {
                let mut total_wait_time = current_step.actions[0]
                    .parameters
                    .get("duration_ms")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(1000);

                let mut j = i + 1;

                // 查找连续的等待步骤
                while j < steps.len() {
                    let next_step = &steps[j];
                    if next_step.actions.len() == 1
                        && next_step.actions[0].action_type == ActionType::Wait
                    {
                        total_wait_time += next_step.actions[0]
                            .parameters
                            .get("duration_ms")
                            .and_then(|v| v.as_u64())
                            .unwrap_or(1000);
                        j += 1;
                    } else {
                        break;
                    }
                }

                // 如果找到连续等待，创建合并的步骤
                if j > i + 1 {
                    let merged_step = ExecutionStep {
                        id: Uuid::new_v4().to_string(),
                        step_number: current_step.step_number,
                        name: format!("合并等待 ({}ms)", total_wait_time),
                        description: format!("合并了 {} 个等待步骤", j - i),
                        actions: vec![UIAction {
                            action_type: ActionType::Wait,
                            target_selector: "".to_string(),
                            parameters: HashMap::from([(
                                "duration_ms".to_string(),
                                Value::from(total_wait_time),
                            )]),
                            description: format!("合并等待 {}ms", total_wait_time),
                        }],
                        expected_results: vec!["等待完成".to_string()],
                        timeout_ms: total_wait_time * 2,
                    };
                    optimized_steps.push(merged_step);
                    i = j;
                } else {
                    optimized_steps.push(current_step.clone());
                    i += 1;
                }
            } else {
                optimized_steps.push(current_step.clone());
                i += 1;
            }
        }

        Ok(optimized_steps)
    }

    /// 添加隐式等待
    fn add_implicit_waits(&self, steps: Vec<ExecutionStep>) -> Result<Vec<ExecutionStep>> {
        let mut enhanced_steps = Vec::new();

        for step in steps {
            let mut enhanced_step = step.clone();

            // 为点击和输入操作添加前置等待
            for action in &mut enhanced_step.actions {
                if (action.action_type == ActionType::Click
                    || action.action_type == ActionType::Type)
                    && !action.target_selector.is_empty()
                {
                    // 检查是否已经有等待操作
                    let has_wait = enhanced_step
                        .actions
                        .iter()
                        .any(|a| a.action_type == ActionType::Wait);

                    if !has_wait {
                        let wait_action = UIAction {
                            action_type: ActionType::Wait,
                            target_selector: "".to_string(),
                            parameters: HashMap::from([(
                                "duration_ms".to_string(),
                                Value::from(300),
                            )]),
                            description: "元素准备等待".to_string(),
                        };
                        enhanced_step.actions.insert(0, wait_action);
                        enhanced_step.timeout_ms += 300;
                    }
                    break;
                }
            }

            enhanced_steps.push(enhanced_step);
        }

        Ok(enhanced_steps)
    }

    /// 生成优化建议
    fn generate_optimization_suggestions(&self, steps: &[ExecutionStep]) -> Vec<String> {
        let mut suggestions = Vec::new();

        // 检查步骤数量
        if steps.len() > 20 {
            suggestions.push("考虑将测试用例拆分为多个较小的用例".to_string());
        }

        // 检查等待时间
        let total_wait_time: u64 = steps
            .iter()
            .flat_map(|step| &step.actions)
            .filter(|action| action.action_type == ActionType::Wait)
            .map(|action| {
                action
                    .parameters
                    .get("duration_ms")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(0)
            })
            .sum();

        if total_wait_time > 10000 {
            suggestions.push("总等待时间较长，考虑使用动态等待条件".to_string());
        }

        // 检查重复操作
        let mut action_counts = HashMap::new();
        for step in steps {
            for action in &step.actions {
                let key = format!(
                    "{}:{}",
                    action.action_type.to_string(),
                    action.target_selector
                );
                *action_counts.entry(key).or_insert(0) += 1;
            }
        }

        for (action, count) in action_counts {
            if count > 3 {
                suggestions.push(format!(
                    "操作 '{}' 重复 {} 次，考虑使用循环或批量处理",
                    action, count
                ));
            }
        }

        suggestions
    }

    /// 简洁表达模式计划制定 - 从自然语言需求生成简化的执行计划
    pub fn generate_concise_plan(&self, requirement: &str) -> Result<PlanningResult> {
        info!("Generating concise plan for requirement: {}", requirement);

        // 分析需求文本，识别关键操作
        let actions = self.extract_actions_from_requirement(requirement)?;

        // 生成简化的执行步骤
        let mut execution_steps = Vec::new();
        let mut estimated_duration = 0u64;

        for (index, action_desc) in actions.iter().enumerate() {
            let step = self.create_concise_step(action_desc, index)?;
            estimated_duration += step.timeout_ms;
            execution_steps.push(step);
        }

        // 创建执行计划
        let execution_plan = ExtendedExecutionPlan {
            id: Uuid::new_v4().to_string(),
            test_case_id: "concise_plan".to_string(),
            name: "简洁表达计划".to_string(),
            description: format!("基于需求生成: {}", requirement),
            steps: execution_steps,
            estimated_duration_ms: estimated_duration,
            created_at: chrono::Utc::now(),
            updated_at: chrono::Utc::now(),
        };

        let planning_result = PlanningResult {
            execution_plan,
            confidence_score: 0.75, // 简洁模式置信度稍低
            estimated_duration_ms: estimated_duration,
            risk_factors: vec!["基于自然语言生成，可能需要调整".to_string()],
            optimization_suggestions: vec!["建议验证生成的步骤是否符合预期".to_string()],
        };

        info!(
            "Concise plan generated with {} steps",
            planning_result.execution_plan.steps.len()
        );
        Ok(planning_result)
    }

    /// 从需求中提取操作
    fn extract_actions_from_requirement(&self, requirement: &str) -> Result<Vec<String>> {
        let mut actions = Vec::new();
        let requirement_lower = requirement.to_lowercase();

        // 简单的关键词匹配
        if requirement_lower.contains("打开")
            || requirement_lower.contains("访问")
            || requirement_lower.contains("navigate")
        {
            actions.push("导航到页面".to_string());
        }

        if requirement_lower.contains("点击") || requirement_lower.contains("click") {
            actions.push("点击元素".to_string());
        }

        if requirement_lower.contains("输入")
            || requirement_lower.contains("填写")
            || requirement_lower.contains("type")
        {
            actions.push("输入文本".to_string());
        }

        if requirement_lower.contains("验证")
            || requirement_lower.contains("检查")
            || requirement_lower.contains("verify")
        {
            actions.push("验证结果".to_string());
        }

        // 如果没有识别到具体操作，添加默认操作
        if actions.is_empty() {
            actions.push("执行操作".to_string());
            actions.push("验证结果".to_string());
        }

        Ok(actions)
    }

    /// 创建简洁步骤
    fn create_concise_step(&self, action_desc: &str, index: usize) -> Result<ExecutionStep> {
        let action_type = match action_desc {
            desc if desc.contains("导航") => ActionType::Navigate,
            desc if desc.contains("点击") => ActionType::Click,
            desc if desc.contains("输入") => ActionType::Type,
            desc if desc.contains("验证") => ActionType::Screenshot,
            _ => ActionType::Wait,
        };

        let action = UIAction {
            action_type: action_type.clone(),
            target_selector: "".to_string(), // 需要后续填充
            parameters: HashMap::new(),
            description: action_desc.to_string(),
        };

        let step = ExecutionStep {
            id: Uuid::new_v4().to_string(),
            step_number: index + 1,
            name: format!("步骤 {}: {}", index + 1, action_desc),
            description: action_desc.to_string(),
            actions: vec![action],
            expected_results: vec![format!("完成: {}", action_desc)],
            timeout_ms: 5000, // 默认5秒超时
        };

        Ok(step)
    }
}

/// 步骤规划结果
#[derive(Debug)]
struct StepPlanningResult {
    step: ExecutionStep,
    estimated_duration_ms: u64,
    confidence: f64,
    risks: Vec<String>,
}

impl ActionType {
    fn to_string(&self) -> String {
        match self {
            ActionType::Click => "Click".to_string(),
            ActionType::Type => "Type".to_string(),
            ActionType::Navigate => "Navigate".to_string(),
            ActionType::Wait => "Wait".to_string(),
            ActionType::Scroll => "Scroll".to_string(),
            ActionType::Screenshot => "Screenshot".to_string(),
            ActionType::Hover => "Hover".to_string(),
            ActionType::Select => "Select".to_string(),
            ActionType::Submit => "Submit".to_string(),
            ActionType::Refresh => "Refresh".to_string(),
        }
    }
}
