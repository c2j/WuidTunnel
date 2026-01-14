// Observer agent implementation
// Handles Web page element identification and DOM analysis

use crate::core::webdriver_client::WebDriverClient;
use crate::models::{ElementPosition, ElementType, InteractiveElement, PageState, PageType};
use anyhow::Result;
use std::collections::HashMap;
use std::sync::Arc;
use tracing::info;

/// 观察者代理 - 负责页面元素识别和分析
pub struct ObserverAgent {
    webdriver_client: Option<Arc<WebDriverClient>>,
    element_selectors: Vec<String>,
    knowledge_base: ElementKnowledgeBase,
}

/// 元素知识库 - 存储常见元素模式和识别规则
#[derive(Debug, Clone)]
pub struct ElementKnowledgeBase {
    button_patterns: Vec<String>,
    input_patterns: Vec<String>,
    link_patterns: Vec<String>,
    form_patterns: Vec<String>,
}

/// 元素识别结果
#[derive(Debug, Clone)]
pub struct ElementIdentificationResult {
    pub elements: Vec<InteractiveElement>,
    pub page_analysis: PageAnalysis,
    pub confidence_score: f32,
}

/// 页面分析结果
#[derive(Debug, Clone)]
pub struct PageAnalysis {
    pub page_type: PageType,
    pub main_content_area: Option<ElementPosition>,
    pub navigation_elements: Vec<String>,
    pub form_elements: Vec<String>,
    pub interactive_elements_count: usize,
}

impl ObserverAgent {
    /// 创建新的观察者代理
    pub fn new() -> Self {
        Self {
            webdriver_client: None,
            element_selectors: Self::default_selectors(),
            knowledge_base: ElementKnowledgeBase::default(),
        }
    }

    /// 设置 WebDriver 客户端
    pub fn with_webdriver_client(mut self, client: Arc<WebDriverClient>) -> Self {
        self.webdriver_client = Some(client);
        self
    }

    /// 观察页面并识别元素
    pub async fn observe_page(&self, session_id: &str) -> Result<ElementIdentificationResult> {
        info!("Starting page observation for session: {}", session_id);

        let client = self
            .webdriver_client
            .as_ref()
            .ok_or_else(|| anyhow::anyhow!("WebDriver client not set"))?;

        // 获取页面状态
        let page_state = client.get_page_state().await?;

        // 识别交互元素
        let elements = self.identify_interactive_elements(&page_state).await?;

        // 分析页面结构
        let page_analysis = self.analyze_page_structure(&page_state, &elements).await?;

        // 计算置信度
        let confidence_score = self.calculate_confidence_score(&elements, &page_analysis);

        info!(
            "Page observation completed. Found {} elements with confidence {:.2}",
            elements.len(),
            confidence_score
        );

        Ok(ElementIdentificationResult {
            elements,
            page_analysis,
            confidence_score,
        })
    }

    /// 识别页面中的交互元素
    async fn identify_interactive_elements(
        &self,
        page_state: &PageState,
    ) -> Result<Vec<InteractiveElement>> {
        let mut identified_elements = Vec::new();

        // 基于现有元素进行增强识别
        for element in &page_state.elements {
            let enhanced_element = self.enhance_element_identification(element).await?;
            identified_elements.push(enhanced_element);
        }

        // 使用知识库进行额外识别
        let additional_elements = self.identify_with_knowledge_base(page_state).await?;
        identified_elements.extend(additional_elements);

        // 去重和优化
        let optimized_elements = self.optimize_element_list(identified_elements).await?;

        Ok(optimized_elements)
    }

    /// 增强单个元素的识别信息
    async fn enhance_element_identification(
        &self,
        element: &InteractiveElement,
    ) -> Result<InteractiveElement> {
        let mut enhanced = element.clone();

        // 分配唯一的WuidTunnel ID
        enhanced.id = self.generate_wuid_element_id(&enhanced);

        // 基于知识库增强元素类型识别
        enhanced.element_type = self.infer_element_type_with_knowledge(
            &element.tag_name,
            &element.attributes,
            element.text_content.as_deref(),
        );

        // 生成更好的选择器
        enhanced.selector = self.generate_robust_selector(
            &element.attributes,
            &element.tag_name,
            element.text_content.as_deref(),
        );

        // 添加功能推断
        self.add_functional_annotations(&mut enhanced);

        Ok(enhanced)
    }

    /// 生成WuidTunnel元素ID
    fn generate_wuid_element_id(&self, element: &InteractiveElement) -> String {
        let mut id_components = Vec::new();

        // 基于元素类型
        let element_type_str = match element.element_type {
            ElementType::Button => "btn",
            ElementType::Input => "input",
            ElementType::Link => "link",
            ElementType::Select => "select",
            ElementType::Checkbox => "checkbox",
            ElementType::Radio => "radio",
            ElementType::TextArea => "textarea",
            _ => "element",
        };
        id_components.push(element_type_str.to_string());

        // 基于功能
        if let Some(text) = &element.text_content {
            let text_clean = text
                .trim()
                .to_lowercase()
                .chars()
                .filter(|c| c.is_alphanumeric() || c.is_whitespace())
                .collect::<String>()
                .split_whitespace()
                .take(2)
                .collect::<Vec<_>>()
                .join("_");

            if !text_clean.is_empty() {
                id_components.push(text_clean);
            }
        }

        // 基于位置（粗略的网格位置）
        let grid_x = (element.position.x / 100.0) as u32;
        let grid_y = (element.position.y / 100.0) as u32;
        id_components.push(format!("{}_{}", grid_x, grid_y));

        // 生成最终ID
        let base_id = id_components.join("_");

        // 添加短哈希以确保唯一性
        use std::collections::hash_map::DefaultHasher;
        use std::hash::{Hash, Hasher};

        let mut hasher = DefaultHasher::new();
        element.selector.hash(&mut hasher);
        element.position.x.to_bits().hash(&mut hasher);
        element.position.y.to_bits().hash(&mut hasher);
        let hash = hasher.finish();

        format!("wuid_{}_{:x}", base_id, hash % 0xFFFF)
    }

    /// 使用知识库识别额外元素
    async fn identify_with_knowledge_base(
        &self,
        page_state: &PageState,
    ) -> Result<Vec<InteractiveElement>> {
        let mut additional_elements = Vec::new();

        // 查找可能被遗漏的按钮
        for pattern in &self.knowledge_base.button_patterns {
            if let Some(elements) = self.find_elements_by_pattern(page_state, pattern) {
                additional_elements.extend(elements);
            }
        }

        // 查找可能被遗漏的输入框
        for pattern in &self.knowledge_base.input_patterns {
            if let Some(elements) = self.find_elements_by_pattern(page_state, pattern) {
                additional_elements.extend(elements);
            }
        }

        Ok(additional_elements)
    }

    /// 根据模式查找元素
    fn find_elements_by_pattern(
        &self,
        _page_state: &PageState,
        _pattern: &str,
    ) -> Option<Vec<InteractiveElement>> {
        // 这里可以实现更复杂的模式匹配逻辑
        // 目前返回空，实际实现中会根据CSS选择器或XPath查找
        None
    }

    /// 基于知识库推断元素类型
    fn infer_element_type_with_knowledge(
        &self,
        tag_name: &str,
        attributes: &HashMap<String, String>,
        text_content: Option<&str>,
    ) -> ElementType {
        // 基于标签名
        match tag_name.to_lowercase().as_str() {
            "button" => ElementType::Button,
            "input" => match attributes.get("type").map(|s| s.as_str()) {
                Some("submit") | Some("button") => ElementType::Button,
                Some("checkbox") => ElementType::Checkbox,
                Some("radio") => ElementType::Radio,
                Some("text") | Some("email") | Some("password") | None => ElementType::Input,
                _ => ElementType::Input,
            },
            "a" => ElementType::Link,
            "select" => ElementType::Select,
            "textarea" => ElementType::TextArea,
            "img" => ElementType::Image,
            _ => {
                // 基于属性推断
                if attributes.contains_key("onclick")
                    || attributes
                        .get("role")
                        .map(|r| r == "button")
                        .unwrap_or(false)
                {
                    ElementType::Button
                } else if attributes.get("role").map(|r| r == "link").unwrap_or(false) {
                    ElementType::Link
                } else if let Some(text) = text_content {
                    // 基于文本内容推断
                    let text_lower = text.to_lowercase();
                    if text_lower.contains("click")
                        || text_lower.contains("submit")
                        || text_lower.contains("button")
                        || text_lower.contains("确定")
                        || text_lower.contains("提交")
                        || text_lower.contains("登录")
                    {
                        ElementType::Button
                    } else {
                        ElementType::Other(tag_name.to_string())
                    }
                } else {
                    ElementType::Other(tag_name.to_string())
                }
            }
        }
    }

    /// 生成健壮的选择器
    fn generate_robust_selector(
        &self,
        attributes: &HashMap<String, String>,
        tag_name: &str,
        text_content: Option<&str>,
    ) -> String {
        // 优先级：ID > data-testid > class > name > text content > tag + attributes

        if let Some(id) = attributes.get("id") {
            return format!("#{}", id);
        }

        if let Some(test_id) = attributes.get("data-testid") {
            return format!("[data-testid='{}']", test_id);
        }

        if let Some(class) = attributes.get("class") {
            let classes: Vec<&str> = class.split_whitespace().collect();
            if !classes.is_empty() {
                // 选择最具描述性的class
                for cls in &classes {
                    if cls.contains("btn")
                        || cls.contains("button")
                        || cls.contains("input")
                        || cls.contains("form")
                    {
                        return format!(".{}", cls);
                    }
                }
                return format!(".{}", classes[0]);
            }
        }

        if let Some(name) = attributes.get("name") {
            return format!("[name='{}']", name);
        }

        if let Some(text) = text_content {
            if !text.trim().is_empty() && text.len() < 50 {
                return format!("{}:contains('{}')", tag_name, text.trim());
            }
        }

        // 最后使用标签名和属性组合
        if let Some(type_attr) = attributes.get("type") {
            format!("{}[type='{}']", tag_name, type_attr)
        } else {
            tag_name.to_string()
        }
    }

    /// 添加功能注释
    fn add_functional_annotations(&self, element: &mut InteractiveElement) {
        // 基于元素类型和属性添加功能描述
        let mut annotations = HashMap::new();

        match element.element_type {
            ElementType::Button => {
                let function = self.infer_button_function(element);
                annotations.insert("function".to_string(), function);
                annotations.insert("interaction_type".to_string(), "click".to_string());
            }
            ElementType::Input => {
                let input_function = self.infer_input_function(element);
                annotations.insert("function".to_string(), input_function.0);
                annotations.insert("data_type".to_string(), input_function.1);
                annotations.insert("interaction_type".to_string(), "type".to_string());
            }
            ElementType::Link => {
                let link_function = self.infer_link_function(element);
                annotations.insert("function".to_string(), link_function);
                annotations.insert("interaction_type".to_string(), "navigate".to_string());
            }
            ElementType::Select => {
                annotations.insert("function".to_string(), "select_option".to_string());
                annotations.insert("interaction_type".to_string(), "select".to_string());
            }
            ElementType::Checkbox => {
                annotations.insert("function".to_string(), "toggle".to_string());
                annotations.insert("interaction_type".to_string(), "check".to_string());
            }
            ElementType::Radio => {
                annotations.insert("function".to_string(), "choose_option".to_string());
                annotations.insert("interaction_type".to_string(), "select".to_string());
            }
            _ => {
                annotations.insert("function".to_string(), "unknown".to_string());
                annotations.insert("interaction_type".to_string(), "click".to_string());
            }
        }

        // 推断元素的业务功能
        let business_function = self.infer_business_function(element);
        if !business_function.is_empty() {
            annotations.insert("business_function".to_string(), business_function);
        }

        // 推断元素的重要性级别
        let importance = self.infer_element_importance(element);
        annotations.insert("importance".to_string(), importance);

        // 推断元素的上下文
        let context = self.infer_element_context(element);
        if !context.is_empty() {
            annotations.insert("context".to_string(), context);
        }

        // 将注释添加到元素属性中
        for (key, value) in annotations {
            element.attributes.insert(format!("wuid_{}", key), value);
        }
    }

    /// 推断按钮功能
    fn infer_button_function(&self, element: &InteractiveElement) -> String {
        if let Some(text) = &element.text_content {
            let text_lower = text.to_lowercase();

            // 提交相关
            if text_lower.contains("submit")
                || text_lower.contains("提交")
                || text_lower.contains("send")
                || text_lower.contains("发送")
            {
                return "submit".to_string();
            }

            // 登录相关
            if text_lower.contains("login")
                || text_lower.contains("登录")
                || text_lower.contains("sign in")
                || text_lower.contains("signin")
            {
                return "login".to_string();
            }

            // 注册相关
            if text_lower.contains("register")
                || text_lower.contains("注册")
                || text_lower.contains("sign up")
                || text_lower.contains("signup")
            {
                return "register".to_string();
            }

            // 取消相关
            if text_lower.contains("cancel")
                || text_lower.contains("取消")
                || text_lower.contains("close")
                || text_lower.contains("关闭")
            {
                return "cancel".to_string();
            }

            // 保存相关
            if text_lower.contains("save")
                || text_lower.contains("保存")
                || text_lower.contains("store")
                || text_lower.contains("存储")
            {
                return "save".to_string();
            }

            // 删除相关
            if text_lower.contains("delete")
                || text_lower.contains("删除")
                || text_lower.contains("remove")
                || text_lower.contains("移除")
            {
                return "delete".to_string();
            }

            // 编辑相关
            if text_lower.contains("edit")
                || text_lower.contains("编辑")
                || text_lower.contains("modify")
                || text_lower.contains("修改")
            {
                return "edit".to_string();
            }

            // 搜索相关
            if text_lower.contains("search")
                || text_lower.contains("搜索")
                || text_lower.contains("find")
                || text_lower.contains("查找")
            {
                return "search".to_string();
            }
        }

        // 基于属性推断
        if let Some(type_attr) = element.attributes.get("type") {
            match type_attr.as_str() {
                "submit" => return "submit".to_string(),
                "reset" => return "reset".to_string(),
                "button" => return "action".to_string(),
                _ => {}
            }
        }

        // 基于class推断
        if let Some(class) = element.attributes.get("class") {
            let class_lower = class.to_lowercase();
            if class_lower.contains("primary") || class_lower.contains("main") {
                return "primary_action".to_string();
            }
            if class_lower.contains("secondary") {
                return "secondary_action".to_string();
            }
            if class_lower.contains("danger") || class_lower.contains("delete") {
                return "delete".to_string();
            }
        }

        "action".to_string()
    }

    /// 推断输入框功能
    fn infer_input_function(&self, element: &InteractiveElement) -> (String, String) {
        let mut function = "input".to_string();
        let mut data_type = "text".to_string();

        // 基于type属性
        if let Some(type_attr) = element.attributes.get("type") {
            data_type = type_attr.clone();
            match type_attr.as_str() {
                "email" => function = "email_input".to_string(),
                "password" => function = "password_input".to_string(),
                "tel" => function = "phone_input".to_string(),
                "url" => function = "url_input".to_string(),
                "number" => function = "number_input".to_string(),
                "date" => function = "date_input".to_string(),
                "search" => function = "search_input".to_string(),
                _ => {}
            }
        }

        // 基于name属性
        if let Some(name) = element.attributes.get("name") {
            let name_lower = name.to_lowercase();
            if name_lower.contains("email") || name_lower.contains("mail") {
                function = "email_input".to_string();
                data_type = "email".to_string();
            } else if name_lower.contains("password") || name_lower.contains("pwd") {
                function = "password_input".to_string();
                data_type = "password".to_string();
            } else if name_lower.contains("phone") || name_lower.contains("tel") {
                function = "phone_input".to_string();
                data_type = "tel".to_string();
            } else if name_lower.contains("search") {
                function = "search_input".to_string();
                data_type = "search".to_string();
            }
        }

        // 基于placeholder
        if let Some(placeholder) = element.attributes.get("placeholder") {
            let placeholder_lower = placeholder.to_lowercase();
            if placeholder_lower.contains("email") || placeholder_lower.contains("邮箱") {
                function = "email_input".to_string();
                data_type = "email".to_string();
            } else if placeholder_lower.contains("password") || placeholder_lower.contains("密码")
            {
                function = "password_input".to_string();
                data_type = "password".to_string();
            } else if placeholder_lower.contains("search") || placeholder_lower.contains("搜索") {
                function = "search_input".to_string();
                data_type = "search".to_string();
            }
        }

        (function, data_type)
    }

    /// 推断链接功能
    fn infer_link_function(&self, element: &InteractiveElement) -> String {
        if let Some(href) = element.attributes.get("href") {
            if href.starts_with("mailto:") {
                return "email_link".to_string();
            }
            if href.starts_with("tel:") {
                return "phone_link".to_string();
            }
            if href.starts_with("#") {
                return "anchor_link".to_string();
            }
            if href.starts_with("javascript:") {
                return "action_link".to_string();
            }
            if href.contains("download") {
                return "download_link".to_string();
            }
        }

        if let Some(text) = &element.text_content {
            let text_lower = text.to_lowercase();
            if text_lower.contains("home") || text_lower.contains("首页") {
                return "home_link".to_string();
            }
            if text_lower.contains("about") || text_lower.contains("关于") {
                return "about_link".to_string();
            }
            if text_lower.contains("contact") || text_lower.contains("联系") {
                return "contact_link".to_string();
            }
            if text_lower.contains("help") || text_lower.contains("帮助") {
                return "help_link".to_string();
            }
        }

        "navigation_link".to_string()
    }

    /// 推断业务功能
    fn infer_business_function(&self, element: &InteractiveElement) -> String {
        let mut indicators = Vec::new();

        // 收集所有文本指示器
        if let Some(text) = &element.text_content {
            indicators.push(text.to_lowercase());
        }

        if let Some(placeholder) = element.attributes.get("placeholder") {
            indicators.push(placeholder.to_lowercase());
        }

        if let Some(title) = element.attributes.get("title") {
            indicators.push(title.to_lowercase());
        }

        if let Some(aria_label) = element.attributes.get("aria-label") {
            indicators.push(aria_label.to_lowercase());
        }

        let combined_text = indicators.join(" ");

        // 用户认证相关
        if combined_text.contains("login")
            || combined_text.contains("登录")
            || combined_text.contains("signin")
            || combined_text.contains("sign in")
        {
            return "authentication".to_string();
        }

        // 用户注册相关
        if combined_text.contains("register")
            || combined_text.contains("注册")
            || combined_text.contains("signup")
            || combined_text.contains("sign up")
        {
            return "registration".to_string();
        }

        // 搜索相关
        if combined_text.contains("search")
            || combined_text.contains("搜索")
            || combined_text.contains("find")
            || combined_text.contains("查找")
        {
            return "search".to_string();
        }

        // 购物相关
        if combined_text.contains("buy")
            || combined_text.contains("购买")
            || combined_text.contains("cart")
            || combined_text.contains("购物车")
            || combined_text.contains("checkout")
            || combined_text.contains("结账")
        {
            return "commerce".to_string();
        }

        // 内容管理相关
        if combined_text.contains("create")
            || combined_text.contains("创建")
            || combined_text.contains("add")
            || combined_text.contains("添加")
            || combined_text.contains("new")
            || combined_text.contains("新建")
        {
            return "content_creation".to_string();
        }

        // 设置相关
        if combined_text.contains("setting")
            || combined_text.contains("设置")
            || combined_text.contains("config")
            || combined_text.contains("配置")
            || combined_text.contains("preference")
            || combined_text.contains("偏好")
        {
            return "configuration".to_string();
        }

        "".to_string()
    }

    /// 推断元素重要性
    fn infer_element_importance(&self, element: &InteractiveElement) -> String {
        let mut score = 0;

        // 基于位置（假设重要元素在页面上方或中心）
        if element.position.y < 200.0 {
            score += 2;
        }

        // 基于大小（较大的元素通常更重要）
        if element.position.width > 100.0 || element.position.height > 30.0 {
            score += 1;
        }

        // 基于类名
        if let Some(class) = element.attributes.get("class") {
            let class_lower = class.to_lowercase();
            if class_lower.contains("primary") || class_lower.contains("main") {
                score += 3;
            } else if class_lower.contains("secondary") {
                score += 1;
            }
        }

        // 基于元素类型
        match element.element_type {
            ElementType::Button => {
                if let Some(text) = &element.text_content {
                    let text_lower = text.to_lowercase();
                    if text_lower.contains("submit")
                        || text_lower.contains("login")
                        || text_lower.contains("提交")
                        || text_lower.contains("登录")
                    {
                        score += 3;
                    }
                }
            }
            ElementType::Input => {
                if let Some(type_attr) = element.attributes.get("type") {
                    if type_attr == "email" || type_attr == "password" {
                        score += 2;
                    }
                }
            }
            _ => {}
        }

        match score {
            0..=1 => "low".to_string(),
            2..=3 => "medium".to_string(),
            4..=5 => "high".to_string(),
            _ => "critical".to_string(),
        }
    }

    /// 推断元素上下文
    fn infer_element_context(&self, element: &InteractiveElement) -> String {
        let mut contexts = Vec::new();

        // 基于表单上下文
        if element.attributes.contains_key("form") || element.selector.contains("form") {
            contexts.push("form");
        }

        // 基于导航上下文
        if element.position.y < 100.0 && matches!(element.element_type, ElementType::Link) {
            contexts.push("navigation");
        }

        // 基于模态框上下文
        if let Some(class) = element.attributes.get("class") {
            if class.contains("modal") || class.contains("dialog") {
                contexts.push("modal");
            }
        }

        // 基于工具栏上下文
        if let Some(class) = element.attributes.get("class") {
            if class.contains("toolbar") || class.contains("menu") {
                contexts.push("toolbar");
            }
        }

        contexts.join(",")
    }

    /// 优化元素列表（去重、排序）
    async fn optimize_element_list(
        &self,
        elements: Vec<InteractiveElement>,
    ) -> Result<Vec<InteractiveElement>> {
        let mut optimized = Vec::new();
        let mut seen_selectors = std::collections::HashSet::new();

        for element in elements {
            // 去重
            if seen_selectors.contains(&element.selector) {
                continue;
            }
            seen_selectors.insert(element.selector.clone());

            // 只保留可见且可用的元素
            if element.is_visible && element.is_enabled {
                optimized.push(element);
            }
        }

        // 按位置排序（从上到下，从左到右）
        optimized.sort_by(|a, b| {
            a.position
                .y
                .partial_cmp(&b.position.y)
                .unwrap_or(std::cmp::Ordering::Equal)
                .then_with(|| {
                    a.position
                        .x
                        .partial_cmp(&b.position.x)
                        .unwrap_or(std::cmp::Ordering::Equal)
                })
        });

        Ok(optimized)
    }

    /// 分析页面结构
    async fn analyze_page_structure(
        &self,
        page_state: &PageState,
        elements: &[InteractiveElement],
    ) -> Result<PageAnalysis> {
        let page_type = page_state.page_type.clone();

        // 识别导航元素
        let navigation_elements = elements
            .iter()
            .filter(|e| matches!(e.element_type, ElementType::Link) && e.position.y < 100.0) // 假设导航在页面顶部
            .map(|e| e.selector.clone())
            .collect();

        // 识别表单元素
        let form_elements = elements
            .iter()
            .filter(|e| {
                matches!(
                    e.element_type,
                    ElementType::Input | ElementType::TextArea | ElementType::Select
                )
            })
            .map(|e| e.selector.clone())
            .collect();

        // 计算主内容区域
        let main_content_area = self.calculate_main_content_area(elements);

        Ok(PageAnalysis {
            page_type,
            main_content_area,
            navigation_elements,
            form_elements,
            interactive_elements_count: elements.len(),
        })
    }

    /// 计算主内容区域
    fn calculate_main_content_area(
        &self,
        elements: &[InteractiveElement],
    ) -> Option<ElementPosition> {
        if elements.is_empty() {
            return None;
        }

        let min_x = elements
            .iter()
            .map(|e| e.position.x)
            .fold(f64::INFINITY, f64::min);
        let max_x = elements
            .iter()
            .map(|e| e.position.x + e.position.width)
            .fold(f64::NEG_INFINITY, f64::max);
        let min_y = elements
            .iter()
            .map(|e| e.position.y)
            .fold(f64::INFINITY, f64::min);
        let max_y = elements
            .iter()
            .map(|e| e.position.y + e.position.height)
            .fold(f64::NEG_INFINITY, f64::max);

        Some(ElementPosition {
            x: min_x,
            y: min_y,
            width: max_x - min_x,
            height: max_y - min_y,
        })
    }

    /// 计算识别置信度
    fn calculate_confidence_score(
        &self,
        elements: &[InteractiveElement],
        analysis: &PageAnalysis,
    ) -> f32 {
        let mut score = 0.0;
        let mut factors = 0;

        // 基于元素数量
        if analysis.interactive_elements_count > 0 {
            score += (analysis.interactive_elements_count as f32).min(10.0) / 10.0 * 0.3;
            factors += 1;
        }

        // 基于页面类型识别
        if !matches!(analysis.page_type, PageType::Unknown) {
            score += 0.2;
        }
        factors += 1;

        // 基于元素质量
        let quality_elements = elements
            .iter()
            .filter(|e| !e.selector.is_empty() && e.is_visible && e.is_enabled)
            .count();

        if elements.len() > 0 {
            score += (quality_elements as f32 / elements.len() as f32) * 0.3;
        }
        factors += 1;

        // 基于选择器质量
        let robust_selectors = elements
            .iter()
            .filter(|e| e.selector.starts_with('#') || e.selector.contains("data-testid"))
            .count();

        if elements.len() > 0 {
            score += (robust_selectors as f32 / elements.len() as f32) * 0.2;
        }
        factors += 1;

        if factors > 0 {
            score / factors as f32
        } else {
            0.0
        }
    }

    /// 获取默认选择器列表
    fn default_selectors() -> Vec<String> {
        vec![
            "button".to_string(),
            "input".to_string(),
            "a".to_string(),
            "select".to_string(),
            "textarea".to_string(),
            "[role='button']".to_string(),
            "[onclick]".to_string(),
            "[type='submit']".to_string(),
            ".btn".to_string(),
            ".button".to_string(),
            ".link".to_string(),
            ".form-control".to_string(),
        ]
    }
}

impl ElementKnowledgeBase {
    /// 创建默认知识库
    pub fn default() -> Self {
        Self {
            button_patterns: vec![
                "button".to_string(),
                "[role='button']".to_string(),
                ".btn".to_string(),
                ".button".to_string(),
                "[type='submit']".to_string(),
                "[onclick]".to_string(),
            ],
            input_patterns: vec![
                "input".to_string(),
                "textarea".to_string(),
                ".form-control".to_string(),
                ".input".to_string(),
                "[type='text']".to_string(),
                "[type='email']".to_string(),
                "[type='password']".to_string(),
            ],
            link_patterns: vec![
                "a".to_string(),
                "[href]".to_string(),
                ".link".to_string(),
                ".nav-link".to_string(),
            ],
            form_patterns: vec![
                "form".to_string(),
                ".form".to_string(),
                ".form-group".to_string(),
                "[role='form']".to_string(),
            ],
        }
    }
}
