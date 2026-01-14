// Requirement parser implementation
// Parses natural language test requirements into structured commands and oracles

use crate::error::ParseError;
use crate::models::{CommandType, InteractionCommand, OracleType, VerificationOracle};
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ParsedRequirement {
    pub id: String,
    pub description: String,
    pub interaction_commands: Vec<InteractionCommand>,
    pub verification_oracles: Vec<VerificationOracle>,
    pub complexity_level: ComplexityLevel,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ComplexityLevel {
    SpecificSteps,     // 具体步骤模式
    ConciseExpression, // 简洁表达模式
}

pub struct RequirementParser {
    // 动作关键词映射
    action_keywords: HashMap<String, CommandType>,
    // 验证关键词映射
    verification_keywords: HashMap<String, OracleType>,
    // 正则表达式模式
    patterns: RequirementPatterns,
}

struct RequirementPatterns {
    // 动作模式
    click_pattern: Regex,
    input_pattern: Regex,
    navigate_pattern: Regex,
    wait_pattern: Regex,

    // 验证模式
    verify_text_pattern: Regex,
    verify_element_pattern: Regex,
    verify_url_pattern: Regex,
    verify_state_pattern: Regex,

    // 元素选择器模式
    element_selector_pattern: Regex,
}

impl RequirementParser {
    pub fn new() -> Self {
        let mut action_keywords = HashMap::new();
        action_keywords.insert("点击".to_string(), CommandType::Click);
        action_keywords.insert("输入".to_string(), CommandType::Type);
        action_keywords.insert("导航".to_string(), CommandType::Navigate);
        action_keywords.insert("等待".to_string(), CommandType::Wait);
        action_keywords.insert("滚动".to_string(), CommandType::Scroll);
        action_keywords.insert("选择".to_string(), CommandType::Select);

        // 英文关键词
        action_keywords.insert("click".to_string(), CommandType::Click);
        action_keywords.insert("type".to_string(), CommandType::Type);
        action_keywords.insert("input".to_string(), CommandType::Type);
        action_keywords.insert("navigate".to_string(), CommandType::Navigate);
        action_keywords.insert("wait".to_string(), CommandType::Wait);
        action_keywords.insert("scroll".to_string(), CommandType::Scroll);
        action_keywords.insert("select".to_string(), CommandType::Select);

        let mut verification_keywords = HashMap::new();
        verification_keywords.insert("验证".to_string(), OracleType::ElementExists);
        verification_keywords.insert("检查".to_string(), OracleType::ElementExists);
        verification_keywords.insert("确认".to_string(), OracleType::ElementExists);
        verification_keywords.insert("包含".to_string(), OracleType::TextContains);
        verification_keywords.insert("显示".to_string(), OracleType::ElementVisible);
        verification_keywords.insert("跳转".to_string(), OracleType::UrlMatches);

        // 英文关键词
        verification_keywords.insert("verify".to_string(), OracleType::ElementExists);
        verification_keywords.insert("check".to_string(), OracleType::ElementExists);
        verification_keywords.insert("contains".to_string(), OracleType::TextContains);
        verification_keywords.insert("shows".to_string(), OracleType::ElementVisible);
        verification_keywords.insert("displays".to_string(), OracleType::ElementVisible);
        verification_keywords.insert("navigates".to_string(), OracleType::UrlMatches);

        let patterns = RequirementPatterns {
            // 动作模式 - 支持中英文
            click_pattern: Regex::new(r"(?i)(点击|click)\s*(.+?)(?:\s|$|，|,|。|\.)")
                .expect("Invalid click pattern"),
            input_pattern: Regex::new(r#"(?i)(输入|type|input)\s*[""]?(.+?)[""]?\s*(?:到|in|into)?\s*(.+?)(?:\s|$|，|,|。|\.)"#)
                .expect("Invalid input pattern"),
            navigate_pattern: Regex::new(r"(?i)(导航|navigate|访问|visit|打开|open)\s*(?:到|to)?\s*(.+?)(?:\s|$|，|,|。|\.)")
                .expect("Invalid navigate pattern"),
            wait_pattern: Regex::new(r"(?i)(等待|wait)\s*(?:for)?\s*(.+?)(?:\s|$|，|,|。|\.)")
                .expect("Invalid wait pattern"),

            // 验证模式
            verify_text_pattern: Regex::new(r#"(?i)(验证|检查|确认|verify|check)\s*(.+?)\s*(?:包含|contains?)\s*[""]?(.+?)[""]?(?:\s|$|，|,|。|\.)"#)
                .expect("Invalid verify text pattern"),
            verify_element_pattern: Regex::new(r"(?i)(验证|检查|确认|verify|check)\s*(.+?)\s*(?:存在|显示|exists?|visible|present)(?:\s|$|，|,|。|\.)")
                .expect("Invalid verify element pattern"),
            verify_url_pattern: Regex::new(r"(?i)(验证|检查|确认|verify|check)\s*(?:页面|url|地址)\s*(?:是|为|is)?\s*(.+?)(?:\s|$|，|,|。|\.)")
                .expect("Invalid verify url pattern"),
            verify_state_pattern: Regex::new(r"(?i)(验证|检查|确认|verify|check)\s*(.+?)\s*(?:状态|state)\s*(?:是|为|is)?\s*(.+?)(?:\s|$|，|,|。|\.)")
                .expect("Invalid verify state pattern"),

            // 元素选择器模式
            element_selector_pattern: Regex::new(r"(?:#([a-zA-Z0-9_-]+)|\[([^\]]+)\]|\.([a-zA-Z0-9_-]+)|([a-zA-Z0-9_-]+(?:\s+[a-zA-Z0-9_-]+)*))(?:\s+(?:按钮|button|输入框|input|链接|link|文本|text))?")
                .expect("Invalid element selector pattern"),
        };

        Self {
            action_keywords,
            verification_keywords,
            patterns,
        }
    }

    pub async fn parse_requirement(
        &self,
        requirement: &str,
    ) -> Result<ParsedRequirement, ParseError> {
        if requirement.trim().is_empty() {
            return Err(ParseError::InvalidFormat {
                message: "Requirement cannot be empty".to_string(),
            });
        }

        let id = Uuid::new_v4().to_string();
        let description = requirement.trim().to_string();

        // 提取交互命令
        let interaction_commands = self.extract_interaction_commands_from_text(&description)?;

        // 提取验证预言
        let verification_oracles = self.extract_verification_oracles_from_text(&description)?;

        // 判断复杂度级别
        let complexity_level = self.determine_complexity_level(&description, &interaction_commands);

        Ok(ParsedRequirement {
            id,
            description,
            interaction_commands,
            verification_oracles,
            complexity_level,
        })
    }

    pub fn extract_interaction_commands(
        &self,
        requirement: &ParsedRequirement,
    ) -> Vec<InteractionCommand> {
        requirement.interaction_commands.clone()
    }

    pub fn extract_verification_oracles(
        &self,
        requirement: &ParsedRequirement,
    ) -> Vec<VerificationOracle> {
        requirement.verification_oracles.clone()
    }

    fn extract_interaction_commands_from_text(
        &self,
        text: &str,
    ) -> Result<Vec<InteractionCommand>, ParseError> {
        let mut commands = Vec::new();
        let mut order = 0;

        // 提取点击命令
        for cap in self.patterns.click_pattern.captures_iter(text) {
            if let Some(target) = cap.get(2) {
                let target_str = target.as_str().trim();
                let selector = self.parse_element_selector(target_str);

                commands.push(InteractionCommand {
                    id: Uuid::new_v4().to_string(),
                    command_type: CommandType::Click,
                    target_selector: selector,
                    parameters: HashMap::new(),
                    order,
                    description: format!("点击 {}", target_str),
                });
                order += 1;
            }
        }

        // 提取输入命令
        for cap in self.patterns.input_pattern.captures_iter(text) {
            if let (Some(value), Some(target)) = (cap.get(2), cap.get(3)) {
                let value_str = value.as_str().trim();
                let target_str = target.as_str().trim();
                let selector = self.parse_element_selector(target_str);

                let mut parameters = HashMap::new();
                parameters.insert("value".to_string(), value_str.to_string());

                commands.push(InteractionCommand {
                    id: Uuid::new_v4().to_string(),
                    command_type: CommandType::Type,
                    target_selector: selector,
                    parameters,
                    order,
                    description: format!("输入 {} 到 {}", value_str, target_str),
                });
                order += 1;
            }
        }

        // 提取导航命令
        for cap in self.patterns.navigate_pattern.captures_iter(text) {
            if let Some(url) = cap.get(2) {
                let url_str = url.as_str().trim();

                let mut parameters = HashMap::new();
                parameters.insert("url".to_string(), url_str.to_string());

                commands.push(InteractionCommand {
                    id: Uuid::new_v4().to_string(),
                    command_type: CommandType::Navigate,
                    target_selector: "".to_string(),
                    parameters,
                    order,
                    description: format!("导航到 {}", url_str),
                });
                order += 1;
            }
        }

        // 提取等待命令
        for cap in self.patterns.wait_pattern.captures_iter(text) {
            if let Some(condition) = cap.get(2) {
                let condition_str = condition.as_str().trim();

                let mut parameters = HashMap::new();
                parameters.insert("condition".to_string(), condition_str.to_string());

                commands.push(InteractionCommand {
                    id: Uuid::new_v4().to_string(),
                    command_type: CommandType::Wait,
                    target_selector: "".to_string(),
                    parameters,
                    order,
                    description: format!("等待 {}", condition_str),
                });
                order += 1;
            }
        }

        Ok(commands)
    }

    fn extract_verification_oracles_from_text(
        &self,
        text: &str,
    ) -> Result<Vec<VerificationOracle>, ParseError> {
        let mut oracles = Vec::new();

        // 提取文本包含验证
        for cap in self.patterns.verify_text_pattern.captures_iter(text) {
            if let (Some(element), Some(expected_text)) = (cap.get(2), cap.get(3)) {
                let element_str = element.as_str().trim();
                let text_str = expected_text.as_str().trim();
                let selector = self.parse_element_selector(element_str);

                let mut parameters = HashMap::new();
                parameters.insert("expected_text".to_string(), text_str.to_string());

                oracles.push(VerificationOracle {
                    id: Uuid::new_v4().to_string(),
                    oracle_type: OracleType::TextContains,
                    target_selector: selector,
                    parameters,
                    description: format!("验证 {} 包含文本 {}", element_str, text_str),
                });
            }
        }

        // 提取元素存在验证
        for cap in self.patterns.verify_element_pattern.captures_iter(text) {
            if let Some(element) = cap.get(2) {
                let element_str = element.as_str().trim();
                let selector = self.parse_element_selector(element_str);

                oracles.push(VerificationOracle {
                    id: Uuid::new_v4().to_string(),
                    oracle_type: OracleType::ElementExists,
                    target_selector: selector,
                    parameters: HashMap::new(),
                    description: format!("验证 {} 存在", element_str),
                });
            }
        }

        // 提取URL验证
        for cap in self.patterns.verify_url_pattern.captures_iter(text) {
            if let Some(expected_url) = cap.get(2) {
                let url_str = expected_url.as_str().trim();

                let mut parameters = HashMap::new();
                parameters.insert("expected_url".to_string(), url_str.to_string());

                oracles.push(VerificationOracle {
                    id: Uuid::new_v4().to_string(),
                    oracle_type: OracleType::UrlMatches,
                    target_selector: "".to_string(),
                    parameters,
                    description: format!("验证页面URL为 {}", url_str),
                });
            }
        }

        Ok(oracles)
    }

    fn parse_element_selector(&self, element_text: &str) -> String {
        // 如果已经是CSS选择器格式，直接返回
        if element_text.starts_with('#')
            || element_text.starts_with('.')
            || element_text.contains('[')
        {
            return element_text.to_string();
        }

        // 尝试从文本中提取选择器信息
        if let Some(cap) = self
            .patterns
            .element_selector_pattern
            .captures(element_text)
        {
            if let Some(id) = cap.get(1) {
                return format!("#{}", id.as_str());
            }
            if let Some(attr) = cap.get(2) {
                return format!("[{}]", attr.as_str());
            }
            if let Some(class) = cap.get(3) {
                return format!(".{}", class.as_str());
            }
        }

        // 默认使用文本内容作为选择器
        format!("[text*='{}']", element_text)
    }

    fn determine_complexity_level(
        &self,
        text: &str,
        commands: &[InteractionCommand],
    ) -> ComplexityLevel {
        // 如果包含多个步骤或者有明确的顺序词汇，认为是具体步骤模式
        let step_indicators = [
            "然后",
            "接着",
            "之后",
            "第一步",
            "第二步",
            "步骤",
            "then",
            "next",
            "after",
            "step",
        ];
        let has_step_indicators = step_indicators
            .iter()
            .any(|&indicator| text.contains(indicator));

        if commands.len() > 2 || has_step_indicators {
            ComplexityLevel::SpecificSteps
        } else {
            ComplexityLevel::ConciseExpression
        }
    }
}
