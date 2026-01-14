// Function verification module implementation

use crate::models::{
    ElementInfo, Evidence, EvidenceType, ExtractedData, InteractionLog, OracleType,
    VerificationOracle, VerificationPoint,
};
use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tracing::{error, info, warn};

// 预言处理器 - 将测试预言转换为验证点
#[derive(Debug, Clone)]
pub struct OracleProcessor {
    // 预言类型到验证点的映射规则
    oracle_mapping_rules: HashMap<OracleType, VerificationPointTemplate>,
}

// 验证点模板
#[derive(Debug, Clone)]
pub struct VerificationPointTemplate {
    pub verification_type: String,
    pub required_fields: Vec<String>,
    pub default_tolerance: Option<f32>,
}

// 数据提取器 - 从多个维度提取验证数据
#[derive(Debug, Clone)]
pub struct DataExtractor {
    // 提取策略配置
    extraction_strategies: HashMap<String, ExtractionStrategy>,
}

// 提取策略
#[derive(Debug, Clone)]
pub struct ExtractionStrategy {
    pub dimension: ExtractionDimension,
    pub method: ExtractionMethod,
    pub priority: u32,
}

// 提取维度
#[derive(Debug, Clone)]
pub enum ExtractionDimension {
    GuiElement,      // GUI元素维度
    GuiPage,         // GUI页面维度
    StateTransition, // 页面状态转换维度
}

// 提取方法
#[derive(Debug, Clone)]
pub enum ExtractionMethod {
    ElementAttribute(String),
    ElementText,
    PageTitle,
    PageUrl,
    StateComparison,
    Custom(String),
}

// 验证器 - 集成验证点和提取数据进行判断
#[derive(Debug, Clone)]
pub struct Verifier {
    // 验证规则
    verification_rules: HashMap<String, VerificationRule>,
}

// 验证规则
#[derive(Debug, Clone)]
pub struct VerificationRule {
    pub rule_type: String,
    pub comparison_method: ComparisonMethod,
    pub tolerance: Option<f32>,
    pub confidence_threshold: f32,
}

// 比较方法
#[derive(Debug, Clone)]
pub enum ComparisonMethod {
    Exact,
    Contains,
    Regex(String),
    Numeric { tolerance: f32 },
    Boolean,
    Custom(String),
}

// 验证结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerificationResult {
    pub overall_success: bool,
    pub point_results: Vec<PointVerificationResult>,
    pub execution_summary: ExecutionSummary,
    pub recommendations: Vec<String>,
}

// 单点验证结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PointVerificationResult {
    pub point_id: String,
    pub success: bool,
    pub confidence: f32,
    pub explanation: String,
    pub evidence: Vec<Evidence>,
}

// 执行摘要
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExecutionSummary {
    pub total_points: u32,
    pub successful_points: u32,
    pub failed_points: u32,
    pub overall_confidence: f32,
    pub execution_time_ms: u64,
}

// 主要的功能验证模块
pub struct FunctionVerificationModule {
    oracle_processor: OracleProcessor,
    data_extractor: DataExtractor,
    verifier: Verifier,
}

impl OracleProcessor {
    pub fn new() -> Self {
        let mut oracle_mapping_rules = HashMap::new();

        // 初始化预言类型映射规则
        oracle_mapping_rules.insert(
            OracleType::ElementExists,
            VerificationPointTemplate {
                verification_type: "element_existence".to_string(),
                required_fields: vec!["selector".to_string()],
                default_tolerance: None,
            },
        );

        oracle_mapping_rules.insert(
            OracleType::ElementVisible,
            VerificationPointTemplate {
                verification_type: "element_visibility".to_string(),
                required_fields: vec!["selector".to_string()],
                default_tolerance: None,
            },
        );

        oracle_mapping_rules.insert(
            OracleType::TextContains,
            VerificationPointTemplate {
                verification_type: "text_content".to_string(),
                required_fields: vec!["selector".to_string(), "expected_text".to_string()],
                default_tolerance: Some(0.8),
            },
        );

        oracle_mapping_rules.insert(
            OracleType::TextEquals,
            VerificationPointTemplate {
                verification_type: "text_exact".to_string(),
                required_fields: vec!["selector".to_string(), "expected_text".to_string()],
                default_tolerance: None,
            },
        );

        oracle_mapping_rules.insert(
            OracleType::UrlMatches,
            VerificationPointTemplate {
                verification_type: "url_pattern".to_string(),
                required_fields: vec!["url_pattern".to_string()],
                default_tolerance: None,
            },
        );

        oracle_mapping_rules.insert(
            OracleType::AttributeEquals,
            VerificationPointTemplate {
                verification_type: "attribute_value".to_string(),
                required_fields: vec![
                    "selector".to_string(),
                    "attribute".to_string(),
                    "expected_value".to_string(),
                ],
                default_tolerance: None,
            },
        );

        Self {
            oracle_mapping_rules,
        }
    }

    /// 将测试预言转换为验证点列表
    pub fn process_oracles(
        &self,
        oracles: &[VerificationOracle],
    ) -> Result<Vec<VerificationPoint>> {
        info!("Processing {} verification oracles", oracles.len());

        let mut verification_points = Vec::new();

        for oracle in oracles {
            match self.convert_oracle_to_point(oracle) {
                Ok(point) => {
                    verification_points.push(point);
                    info!(
                        "Successfully converted oracle {} to verification point",
                        oracle.id
                    );
                }
                Err(e) => {
                    warn!("Failed to convert oracle {}: {}", oracle.id, e);
                    // 继续处理其他预言，不因单个失败而停止
                }
            }
        }

        info!(
            "Successfully processed {} out of {} oracles",
            verification_points.len(),
            oracles.len()
        );
        Ok(verification_points)
    }

    /// 将单个预言转换为验证点
    fn convert_oracle_to_point(&self, oracle: &VerificationOracle) -> Result<VerificationPoint> {
        let template = self
            .oracle_mapping_rules
            .get(&oracle.oracle_type)
            .ok_or_else(|| anyhow::anyhow!("Unsupported oracle type: {:?}", oracle.oracle_type))?;

        // 验证必需字段
        for required_field in &template.required_fields {
            if !oracle.parameters.contains_key(required_field) {
                return Err(anyhow::anyhow!(
                    "Missing required parameter '{}' for oracle type {:?}",
                    required_field,
                    oracle.oracle_type
                ));
            }
        }

        // 创建验证点
        let verification_point = VerificationPoint {
            id: format!("vp_{}", oracle.id),
            description: oracle.description.clone(),
            selector: oracle.parameters.get("selector").cloned(),
            expected_value: oracle
                .parameters
                .get("expected_text")
                .or_else(|| oracle.parameters.get("expected_value"))
                .or_else(|| oracle.parameters.get("url_pattern"))
                .cloned(),
            verification_type: self.map_oracle_type_to_verification_type(&oracle.oracle_type),
        };

        Ok(verification_point)
    }

    /// 映射预言类型到验证类型
    fn map_oracle_type_to_verification_type(
        &self,
        oracle_type: &OracleType,
    ) -> crate::models::VerificationType {
        match oracle_type {
            OracleType::ElementExists => crate::models::VerificationType::Exists,
            OracleType::ElementVisible => crate::models::VerificationType::Exists, // 可见性检查
            OracleType::TextContains => crate::models::VerificationType::TextContains,
            OracleType::TextEquals => crate::models::VerificationType::TextEquals,
            OracleType::UrlMatches => crate::models::VerificationType::UrlContains,
            OracleType::AttributeEquals => crate::models::VerificationType::AttributeEquals,
        }
    }
}

impl DataExtractor {
    pub fn new() -> Self {
        let mut extraction_strategies = HashMap::new();

        // 初始化提取策略
        extraction_strategies.insert(
            "element_text".to_string(),
            ExtractionStrategy {
                dimension: ExtractionDimension::GuiElement,
                method: ExtractionMethod::ElementText,
                priority: 1,
            },
        );

        extraction_strategies.insert(
            "element_attribute".to_string(),
            ExtractionStrategy {
                dimension: ExtractionDimension::GuiElement,
                method: ExtractionMethod::ElementAttribute("value".to_string()),
                priority: 2,
            },
        );

        extraction_strategies.insert(
            "page_title".to_string(),
            ExtractionStrategy {
                dimension: ExtractionDimension::GuiPage,
                method: ExtractionMethod::PageTitle,
                priority: 1,
            },
        );

        extraction_strategies.insert(
            "page_url".to_string(),
            ExtractionStrategy {
                dimension: ExtractionDimension::GuiPage,
                method: ExtractionMethod::PageUrl,
                priority: 1,
            },
        );

        extraction_strategies.insert(
            "state_transition".to_string(),
            ExtractionStrategy {
                dimension: ExtractionDimension::StateTransition,
                method: ExtractionMethod::StateComparison,
                priority: 3,
            },
        );

        Self {
            extraction_strategies,
        }
    }

    /// 从交互日志中提取验证相关数据
    pub async fn extract_verification_data(
        &self,
        log: &InteractionLog,
        point: &VerificationPoint,
    ) -> Result<ExtractedData> {
        info!("Extracting verification data for point: {}", point.id);

        // 根据验证点类型选择合适的提取策略
        let strategy = self.select_extraction_strategy(&point.verification_type)?;

        // 执行数据提取
        let extracted_data = match strategy.dimension {
            ExtractionDimension::GuiElement => {
                self.extract_from_gui_elements(log, point, &strategy.method)
                    .await?
            }
            ExtractionDimension::GuiPage => {
                self.extract_from_gui_page(log, point, &strategy.method)
                    .await?
            }
            ExtractionDimension::StateTransition => {
                self.extract_from_state_transition(log, point, &strategy.method)
                    .await?
            }
        };

        info!("Successfully extracted data for point: {}", point.id);
        Ok(extracted_data)
    }

    /// 选择提取策略
    fn select_extraction_strategy(
        &self,
        verification_type: &crate::models::VerificationType,
    ) -> Result<&ExtractionStrategy> {
        let strategy_key = match verification_type {
            crate::models::VerificationType::Exists => "element_text",
            crate::models::VerificationType::NotExists => "element_text",
            crate::models::VerificationType::TextEquals => "element_text",
            crate::models::VerificationType::TextContains => "element_text",
            crate::models::VerificationType::AttributeEquals => "element_attribute",
            crate::models::VerificationType::UrlEquals => "page_url",
            crate::models::VerificationType::UrlContains => "page_url",
        };

        self.extraction_strategies.get(strategy_key).ok_or_else(|| {
            anyhow::anyhow!(
                "No extraction strategy found for verification type: {:?}",
                verification_type
            )
        })
    }

    /// 从GUI元素提取数据
    async fn extract_from_gui_elements(
        &self,
        log: &InteractionLog,
        point: &VerificationPoint,
        method: &ExtractionMethod,
    ) -> Result<ExtractedData> {
        // 查找最后一个页面状态快照
        let latest_snapshot = log
            .page_states
            .last()
            .ok_or_else(|| anyhow::anyhow!("No page state snapshots found in interaction log"))?;

        // 根据选择器查找元素
        let selector = point
            .selector
            .as_ref()
            .ok_or_else(|| anyhow::anyhow!("No selector specified for verification point"))?;

        let element = latest_snapshot
            .page_state
            .elements
            .iter()
            .find(|e| e.selector == *selector)
            .ok_or_else(|| anyhow::anyhow!("Element not found with selector: {}", selector))?;

        // 根据提取方法获取数据
        let value = match method {
            ExtractionMethod::ElementText => {
                serde_json::Value::String(element.text_content.clone().unwrap_or_default())
            }
            ExtractionMethod::ElementAttribute(attr_name) => {
                let attr_value = element
                    .attributes
                    .get(attr_name)
                    .cloned()
                    .unwrap_or_default();
                serde_json::Value::String(attr_value)
            }
            _ => {
                return Err(anyhow::anyhow!(
                    "Unsupported extraction method for GUI elements: {:?}",
                    method
                ))
            }
        };

        Ok(ExtractedData {
            data_type: "gui_element".to_string(),
            value,
            source_element: Some(ElementInfo {
                selector: element.selector.clone(),
                tag_name: element.tag_name.clone(),
                attributes: element.attributes.clone(),
                text_content: element.text_content.clone(),
                position: element.position.clone(),
            }),
            extraction_method: format!("{:?}", method),
            confidence: 0.9,
            timestamp: chrono::Utc::now(),
        })
    }

    /// 从GUI页面提取数据
    async fn extract_from_gui_page(
        &self,
        log: &InteractionLog,
        _point: &VerificationPoint,
        method: &ExtractionMethod,
    ) -> Result<ExtractedData> {
        let latest_snapshot = log
            .page_states
            .last()
            .ok_or_else(|| anyhow::anyhow!("No page state snapshots found in interaction log"))?;

        let value = match method {
            ExtractionMethod::PageTitle => {
                serde_json::Value::String(latest_snapshot.page_state.title.clone())
            }
            ExtractionMethod::PageUrl => {
                serde_json::Value::String(latest_snapshot.page_state.url.clone())
            }
            _ => {
                return Err(anyhow::anyhow!(
                    "Unsupported extraction method for GUI page: {:?}",
                    method
                ))
            }
        };

        Ok(ExtractedData {
            data_type: "gui_page".to_string(),
            value,
            source_element: None,
            extraction_method: format!("{:?}", method),
            confidence: 0.95,
            timestamp: chrono::Utc::now(),
        })
    }

    /// 从状态转换提取数据
    async fn extract_from_state_transition(
        &self,
        log: &InteractionLog,
        _point: &VerificationPoint,
        _method: &ExtractionMethod,
    ) -> Result<ExtractedData> {
        // 比较第一个和最后一个页面状态
        if log.page_states.len() < 2 {
            return Err(anyhow::anyhow!(
                "Insufficient page states for transition analysis"
            ));
        }

        let initial_state = &log.page_states[0];
        let final_state = &log.page_states[log.page_states.len() - 1];

        let transition_data = serde_json::json!({
            "initial_url": initial_state.page_state.url,
            "final_url": final_state.page_state.url,
            "initial_title": initial_state.page_state.title,
            "final_title": final_state.page_state.title,
            "url_changed": initial_state.page_state.url != final_state.page_state.url,
            "title_changed": initial_state.page_state.title != final_state.page_state.title,
        });

        Ok(ExtractedData {
            data_type: "state_transition".to_string(),
            value: transition_data,
            source_element: None,
            extraction_method: "state_comparison".to_string(),
            confidence: 0.85,
            timestamp: chrono::Utc::now(),
        })
    }
}

impl Verifier {
    pub fn new() -> Self {
        let mut verification_rules = HashMap::new();

        // 初始化验证规则
        verification_rules.insert(
            "element_existence".to_string(),
            VerificationRule {
                rule_type: "existence".to_string(),
                comparison_method: ComparisonMethod::Boolean,
                tolerance: None,
                confidence_threshold: 0.9,
            },
        );

        verification_rules.insert(
            "text_exact".to_string(),
            VerificationRule {
                rule_type: "text_comparison".to_string(),
                comparison_method: ComparisonMethod::Exact,
                tolerance: None,
                confidence_threshold: 0.95,
            },
        );

        verification_rules.insert(
            "text_content".to_string(),
            VerificationRule {
                rule_type: "text_comparison".to_string(),
                comparison_method: ComparisonMethod::Contains,
                tolerance: Some(0.8),
                confidence_threshold: 0.8,
            },
        );

        verification_rules.insert(
            "url_pattern".to_string(),
            VerificationRule {
                rule_type: "url_comparison".to_string(),
                comparison_method: ComparisonMethod::Contains,
                tolerance: None,
                confidence_threshold: 0.9,
            },
        );

        Self { verification_rules }
    }

    /// 执行验证点验证
    pub async fn verify_point(
        &self,
        point: &VerificationPoint,
        extracted_data: &ExtractedData,
    ) -> Result<PointVerificationResult> {
        info!("Verifying point: {}", point.id);

        let rule = self.get_verification_rule(&point.verification_type)?;

        let (success, confidence, explanation) =
            self.perform_verification(point, extracted_data, rule)?;

        // 创建证据
        let evidence = vec![Evidence {
            evidence_type: EvidenceType::ElementText,
            description: format!("Extracted data: {:?}", extracted_data.value),
            data: extracted_data.value.clone(),
        }];

        let result = PointVerificationResult {
            point_id: point.id.clone(),
            success,
            confidence,
            explanation,
            evidence,
        };

        info!(
            "Verification result for point {}: success={}, confidence={}",
            point.id, success, confidence
        );

        Ok(result)
    }

    /// 获取验证规则
    fn get_verification_rule(
        &self,
        verification_type: &crate::models::VerificationType,
    ) -> Result<&VerificationRule> {
        let rule_key = match verification_type {
            crate::models::VerificationType::Exists => "element_existence",
            crate::models::VerificationType::NotExists => "element_existence",
            crate::models::VerificationType::TextEquals => "text_exact",
            crate::models::VerificationType::TextContains => "text_content",
            crate::models::VerificationType::AttributeEquals => "text_exact",
            crate::models::VerificationType::UrlEquals => "url_pattern",
            crate::models::VerificationType::UrlContains => "url_pattern",
        };

        self.verification_rules.get(rule_key).ok_or_else(|| {
            anyhow::anyhow!(
                "No verification rule found for type: {:?}",
                verification_type
            )
        })
    }

    /// 执行具体的验证逻辑
    fn perform_verification(
        &self,
        point: &VerificationPoint,
        extracted_data: &ExtractedData,
        rule: &VerificationRule,
    ) -> Result<(bool, f32, String)> {
        let expected_value = point
            .expected_value
            .as_ref()
            .ok_or_else(|| anyhow::anyhow!("No expected value specified for verification point"))?;

        let actual_value = extracted_data
            .value
            .as_str()
            .ok_or_else(|| anyhow::anyhow!("Extracted data is not a string"))?;

        let (success, confidence) = match &rule.comparison_method {
            ComparisonMethod::Exact => {
                let matches = actual_value == expected_value;
                (matches, if matches { 1.0 } else { 0.0 })
            }
            ComparisonMethod::Contains => {
                let contains = actual_value.contains(expected_value);
                (contains, if contains { 0.9 } else { 0.0 })
            }
            ComparisonMethod::Boolean => {
                // 对于存在性检查，只要提取到数据就认为成功
                (!actual_value.is_empty(), 0.9)
            }
            ComparisonMethod::Regex(pattern) => match regex::Regex::new(pattern) {
                Ok(re) => {
                    let matches = re.is_match(actual_value);
                    (matches, if matches { 0.85 } else { 0.0 })
                }
                Err(_) => (false, 0.0),
            },
            ComparisonMethod::Numeric { tolerance } => {
                match (actual_value.parse::<f64>(), expected_value.parse::<f64>()) {
                    (Ok(actual), Ok(expected)) => {
                        let diff = (actual - expected).abs();
                        let matches = diff <= *tolerance as f64;
                        (matches, if matches { 0.95 } else { 0.0 })
                    }
                    _ => (false, 0.0),
                }
            }
            ComparisonMethod::Custom(_) => {
                // 自定义比较方法的占位符实现
                (false, 0.0)
            }
        };

        let explanation = if success {
            format!(
                "Verification passed: expected '{}', got '{}'",
                expected_value, actual_value
            )
        } else {
            format!(
                "Verification failed: expected '{}', got '{}'",
                expected_value, actual_value
            )
        };

        Ok((success, confidence, explanation))
    }
}

impl FunctionVerificationModule {
    pub fn new() -> Self {
        Self {
            oracle_processor: OracleProcessor::new(),
            data_extractor: DataExtractor::new(),
            verifier: Verifier::new(),
        }
    }

    /// 执行完整的功能验证流程
    pub async fn verify_functionality(
        &self,
        interaction_log: &InteractionLog,
        oracles: &[VerificationOracle],
    ) -> Result<VerificationResult> {
        info!(
            "Starting functionality verification with {} oracles",
            oracles.len()
        );
        let start_time = std::time::Instant::now();

        // 1. 将预言转换为验证点
        let verification_points = self.oracle_processor.process_oracles(oracles)?;
        info!(
            "Converted {} oracles to {} verification points",
            oracles.len(),
            verification_points.len()
        );

        // 2. 对每个验证点执行验证
        let mut point_results = Vec::new();

        for point in &verification_points {
            // 提取相关数据
            match self
                .data_extractor
                .extract_verification_data(interaction_log, point)
                .await
            {
                Ok(extracted_data) => {
                    // 执行验证
                    match self.verifier.verify_point(point, &extracted_data).await {
                        Ok(result) => point_results.push(result),
                        Err(e) => {
                            error!("Failed to verify point {}: {}", point.id, e);
                            // 创建失败结果
                            point_results.push(PointVerificationResult {
                                point_id: point.id.clone(),
                                success: false,
                                confidence: 0.0,
                                explanation: format!("Verification error: {}", e),
                                evidence: vec![],
                            });
                        }
                    }
                }
                Err(e) => {
                    error!("Failed to extract data for point {}: {}", point.id, e);
                    // 创建失败结果
                    point_results.push(PointVerificationResult {
                        point_id: point.id.clone(),
                        success: false,
                        confidence: 0.0,
                        explanation: format!("Data extraction error: {}", e),
                        evidence: vec![],
                    });
                }
            }
        }

        // 3. 计算总体结果
        let successful_points = point_results.iter().filter(|r| r.success).count() as u32;
        let total_points = point_results.len() as u32;
        let overall_success = successful_points == total_points;
        let overall_confidence = if total_points > 0 {
            point_results.iter().map(|r| r.confidence).sum::<f32>() / total_points as f32
        } else {
            0.0
        };

        let execution_time_ms = start_time.elapsed().as_millis() as u64;

        // 4. 生成建议
        let recommendations = self.generate_recommendations(&point_results);

        let result = VerificationResult {
            overall_success,
            point_results,
            execution_summary: ExecutionSummary {
                total_points,
                successful_points,
                failed_points: total_points - successful_points,
                overall_confidence,
                execution_time_ms,
            },
            recommendations,
        };

        info!(
            "Functionality verification completed: success={}, confidence={:.2}, time={}ms",
            overall_success, overall_confidence, execution_time_ms
        );

        Ok(result)
    }

    /// 生成改进建议
    fn generate_recommendations(&self, point_results: &[PointVerificationResult]) -> Vec<String> {
        let mut recommendations = Vec::new();

        let failed_results: Vec<_> = point_results.iter().filter(|r| !r.success).collect();

        if failed_results.is_empty() {
            recommendations.push("All verification points passed successfully.".to_string());
        } else {
            recommendations.push(format!(
                "{} out of {} verification points failed.",
                failed_results.len(),
                point_results.len()
            ));

            // 分析失败原因
            for failed_result in failed_results {
                if failed_result.explanation.contains("not found") {
                    recommendations.push(format!(
                        "Consider checking element selectors for point: {}",
                        failed_result.point_id
                    ));
                } else if failed_result.explanation.contains("timeout") {
                    recommendations.push(format!(
                        "Consider increasing wait time for point: {}",
                        failed_result.point_id
                    ));
                } else {
                    recommendations.push(format!(
                        "Review verification criteria for point: {}",
                        failed_result.point_id
                    ));
                }
            }
        }

        // 置信度建议
        let low_confidence_results: Vec<_> = point_results
            .iter()
            .filter(|r| r.confidence < 0.7)
            .collect();

        if !low_confidence_results.is_empty() {
            recommendations.push(format!(
                "{} verification points have low confidence scores.",
                low_confidence_results.len()
            ));
            recommendations
                .push("Consider improving element selectors or verification criteria.".to_string());
        }

        recommendations
    }

    /// 提取验证点（公共接口）
    pub fn extract_verification_points(
        &self,
        oracles: &[VerificationOracle],
    ) -> Vec<VerificationPoint> {
        match self.oracle_processor.process_oracles(oracles) {
            Ok(points) => points,
            Err(e) => {
                error!("Failed to extract verification points: {}", e);
                Vec::new()
            }
        }
    }

    /// 提取相关数据（公共接口）
    pub async fn extract_relevant_data(
        &self,
        log: &InteractionLog,
        point: &VerificationPoint,
    ) -> Result<ExtractedData> {
        self.data_extractor
            .extract_verification_data(log, point)
            .await
    }
}
