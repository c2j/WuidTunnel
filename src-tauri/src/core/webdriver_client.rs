// WebDriver client wrapper for browser automation
// Provides a unified interface for different browser types

use crate::models::{
    BrowserType, ElementPosition, ElementType, InteractiveElement, PageState, PageType,
};
use anyhow::Result;
use serde_json::Value;
use std::collections::HashMap;
use std::time::Duration;
use thirtyfour::prelude::*;
use tracing::{info, warn};
use uuid::Uuid;

pub struct WebDriverClient {
    driver: WebDriver,
    browser_type: BrowserType,
    session_id: String,
}

impl std::fmt::Debug for WebDriverClient {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("WebDriverClient")
            .field("browser_type", &self.browser_type)
            .field("session_id", &self.session_id)
            .finish()
    }
}

impl WebDriverClient {
    /// 创建新的WebDriver客户端
    pub async fn new(browser_type: BrowserType, webdriver_url: &str) -> Result<Self> {
        info!("Creating WebDriver client for {:?}", browser_type);

        let caps = Self::create_capabilities(&browser_type)?;
        let driver = WebDriver::new(webdriver_url, caps).await?;
        let session_id = Uuid::new_v4().to_string();

        info!(
            "WebDriver client created successfully with session: {}",
            session_id
        );

        Ok(Self {
            driver,
            browser_type,
            session_id,
        })
    }

    /// 创建浏览器特定的capabilities
    fn create_capabilities(
        browser_type: &BrowserType,
    ) -> Result<serde_json::Map<String, serde_json::Value>> {
        let mut caps = serde_json::Map::new();

        match browser_type {
            BrowserType::Chrome => {
                caps.insert(
                    "browserName".to_string(),
                    serde_json::Value::String("chrome".to_string()),
                );
                let mut chrome_opts = serde_json::Map::new();
                chrome_opts.insert(
                    "args".to_string(),
                    serde_json::Value::Array(vec![
                        serde_json::Value::String("--no-sandbox".to_string()),
                        serde_json::Value::String("--disable-dev-shm-usage".to_string()),
                        serde_json::Value::String("--disable-gpu".to_string()),
                        serde_json::Value::String("--window-size=1920,1080".to_string()),
                    ]),
                );
                caps.insert(
                    "goog:chromeOptions".to_string(),
                    serde_json::Value::Object(chrome_opts),
                );
            }
            BrowserType::Firefox => {
                caps.insert(
                    "browserName".to_string(),
                    serde_json::Value::String("firefox".to_string()),
                );
                let mut firefox_opts = serde_json::Map::new();
                firefox_opts.insert(
                    "args".to_string(),
                    serde_json::Value::Array(vec![
                        serde_json::Value::String("--width=1920".to_string()),
                        serde_json::Value::String("--height=1080".to_string()),
                    ]),
                );
                caps.insert(
                    "moz:firefoxOptions".to_string(),
                    serde_json::Value::Object(firefox_opts),
                );
            }
            BrowserType::Edge => {
                caps.insert(
                    "browserName".to_string(),
                    serde_json::Value::String("MicrosoftEdge".to_string()),
                );
                let mut edge_opts = serde_json::Map::new();
                edge_opts.insert(
                    "args".to_string(),
                    serde_json::Value::Array(vec![
                        serde_json::Value::String("--no-sandbox".to_string()),
                        serde_json::Value::String("--disable-dev-shm-usage".to_string()),
                        serde_json::Value::String("--window-size=1920,1080".to_string()),
                    ]),
                );
                caps.insert(
                    "ms:edgeOptions".to_string(),
                    serde_json::Value::Object(edge_opts),
                );
            }
            BrowserType::Safari => {
                caps.insert(
                    "browserName".to_string(),
                    serde_json::Value::String("safari".to_string()),
                );
                // Safari 通常不需要额外的选项
            }
        }

        Ok(caps)
    }

    /// 导航到指定URL
    pub async fn navigate_to(&self, url: &str) -> Result<()> {
        info!("Navigating to: {}", url);
        self.driver.goto(url).await?;

        // 等待页面加载完成
        self.wait_for_page_load().await?;

        Ok(())
    }

    /// 等待页面加载完成
    async fn wait_for_page_load(&self) -> Result<()> {
        // 等待document.readyState为complete
        let script = "return document.readyState === 'complete';";

        for _ in 0..30 {
            // 最多等待30秒
            let ready: bool = self
                .driver
                .execute(script, vec![])
                .await?
                .json()
                .as_bool()
                .unwrap_or(false);
            if ready {
                return Ok(());
            }
            tokio::time::sleep(Duration::from_millis(1000)).await;
        }

        warn!("Page load timeout after 30 seconds");
        Ok(())
    }

    /// 点击元素
    pub async fn click_element(&self, selector: &str) -> Result<()> {
        info!("Clicking element: {}", selector);

        let element = self.find_element(selector).await?;
        element.click().await?;

        // 等待可能的页面变化
        tokio::time::sleep(Duration::from_millis(500)).await;

        Ok(())
    }

    /// 输入文本到元素
    pub async fn type_text(&self, selector: &str, text: &str) -> Result<()> {
        info!("Typing text '{}' into element: {}", text, selector);

        let element = self.find_element(selector).await?;
        element.clear().await?;
        element.send_keys(text).await?;

        Ok(())
    }

    /// 等待元素出现
    pub async fn wait_for_element(
        &self,
        selector: &str,
        timeout_seconds: u64,
    ) -> Result<WebElement> {
        info!(
            "Waiting for element: {} (timeout: {}s)",
            selector, timeout_seconds
        );

        // 简单的轮询等待实现
        let start = std::time::Instant::now();
        let timeout = Duration::from_secs(timeout_seconds);

        while start.elapsed() < timeout {
            if let Ok(element) = self.find_element(selector).await {
                return Ok(element);
            }
            tokio::time::sleep(Duration::from_millis(500)).await;
        }

        Err(anyhow::anyhow!(
            "Element not found within timeout: {}",
            selector
        ))
    }

    /// 查找元素
    async fn find_element(&self, selector: &str) -> Result<WebElement> {
        // 尝试不同的选择器策略
        if selector.starts_with('#') {
            // ID选择器
            self.driver
                .find(By::Id(&selector[1..]))
                .await
                .map_err(Into::into)
        } else if selector.starts_with('.') {
            // Class选择器
            self.driver
                .find(By::ClassName(&selector[1..]))
                .await
                .map_err(Into::into)
        } else if selector.starts_with('[') && selector.ends_with(']') {
            // 属性选择器，转换为CSS选择器
            self.driver
                .find(By::Css(selector))
                .await
                .map_err(Into::into)
        } else if selector.contains("text*=") {
            // 文本选择器，提取文本内容
            let text = selector.replace("[text*='", "").replace("']", "");
            self.driver
                .find(By::XPath(&format!("//*[contains(text(), '{}')]", text)))
                .await
                .map_err(Into::into)
        } else {
            // 默认使用CSS选择器
            self.driver
                .find(By::Css(selector))
                .await
                .map_err(Into::into)
        }
    }

    /// 获取页面状态
    pub async fn get_page_state(&self) -> Result<PageState> {
        info!("Getting current page state");

        let url = self.driver.current_url().await?;
        let title = self.driver.title().await?;

        // 获取所有交互元素
        let elements = self.get_interactive_elements().await?;

        // 推断页面类型
        let page_type = self.infer_page_type(url.as_str(), &title, &elements).await;

        let mut page_state = PageState::new(url.to_string(), title);
        page_state.page_type = page_type;
        page_state.load_time_ms = 0; // TODO: 实际测量加载时间

        for element in elements {
            page_state.add_element(element);
        }

        Ok(page_state)
    }

    /// 获取所有交互元素
    async fn get_interactive_elements(&self) -> Result<Vec<InteractiveElement>> {
        let mut elements = Vec::new();

        // 查找常见的交互元素
        let selectors = vec![
            "button",
            "input",
            "a",
            "select",
            "textarea",
            "[role='button']",
            "[onclick]",
            "[type='submit']",
        ];

        for selector in selectors {
            if let Ok(web_elements) = self.driver.find_all(By::Css(selector)).await {
                for (index, web_element) in web_elements.iter().enumerate() {
                    if let Ok(element_info) = self
                        .extract_element_info(web_element, selector, index)
                        .await
                    {
                        elements.push(element_info);
                    }
                }
            }
        }

        Ok(elements)
    }

    /// 提取元素信息
    async fn extract_element_info(
        &self,
        element: &WebElement,
        base_selector: &str,
        index: usize,
    ) -> Result<InteractiveElement> {
        let tag_name = element
            .tag_name()
            .await
            .unwrap_or_else(|_| "unknown".to_string());
        let text_content = element.text().await.ok();
        let is_enabled = element.is_enabled().await.unwrap_or(false);
        let is_displayed = element.is_displayed().await.unwrap_or(false);

        // 获取元素属性
        let mut attributes = HashMap::new();
        for attr in &["id", "class", "type", "name", "value", "href", "role"] {
            if let Ok(Some(value)) = element.attr(*attr).await {
                attributes.insert(attr.to_string(), value);
            }
        }

        // 获取元素位置
        let rect = element.rect().await.unwrap_or_else(|_| {
            // 创建默认的ElementRect
            thirtyfour::ElementRect {
                x: 0.0,
                y: 0.0,
                width: 0.0,
                height: 0.0,
            }
        });
        let position = ElementPosition {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
        };

        // 生成选择器
        let selector = self.generate_element_selector(&attributes, &tag_name, base_selector, index);

        // 推断元素类型
        let element_type = self.infer_element_type(&tag_name, &attributes);

        Ok(InteractiveElement {
            id: Uuid::new_v4().to_string(),
            element_type,
            selector,
            tag_name,
            attributes,
            text_content,
            is_visible: is_displayed,
            is_enabled,
            position,
        })
    }

    /// 生成元素选择器
    fn generate_element_selector(
        &self,
        attributes: &HashMap<String, String>,
        tag_name: &str,
        base_selector: &str,
        index: usize,
    ) -> String {
        // 优先使用ID
        if let Some(id) = attributes.get("id") {
            return format!("#{}", id);
        }

        // 其次使用class
        if let Some(class) = attributes.get("class") {
            let classes: Vec<&str> = class.split_whitespace().collect();
            if !classes.is_empty() {
                return format!(".{}", classes[0]);
            }
        }

        // 使用name属性
        if let Some(name) = attributes.get("name") {
            return format!("[name='{}']", name);
        }

        // 使用type属性
        if let Some(type_attr) = attributes.get("type") {
            return format!("{}[type='{}']", tag_name, type_attr);
        }

        // 最后使用nth-child
        format!("{}:nth-child({})", base_selector, index + 1)
    }

    /// 推断元素类型
    fn infer_element_type(
        &self,
        tag_name: &str,
        attributes: &HashMap<String, String>,
    ) -> ElementType {
        match tag_name.to_lowercase().as_str() {
            "button" => ElementType::Button,
            "input" => match attributes.get("type").map(|s| s.as_str()) {
                Some("checkbox") => ElementType::Checkbox,
                Some("radio") => ElementType::Radio,
                Some("submit") | Some("button") => ElementType::Button,
                _ => ElementType::Input,
            },
            "a" => ElementType::Link,
            "select" => ElementType::Select,
            "textarea" => ElementType::TextArea,
            "img" => ElementType::Image,
            "div" => ElementType::Div,
            "span" => ElementType::Span,
            _ => ElementType::Other(tag_name.to_string()),
        }
    }

    /// 推断页面类型
    async fn infer_page_type(
        &self,
        url: &str,
        title: &str,
        elements: &[InteractiveElement],
    ) -> PageType {
        let url_lower = url.to_lowercase();
        let title_lower = title.to_lowercase();

        // 基于URL和标题推断
        if url_lower.contains("login")
            || title_lower.contains("login")
            || title_lower.contains("登录")
        {
            return PageType::Login;
        }

        if url_lower.contains("dashboard")
            || title_lower.contains("dashboard")
            || title_lower.contains("仪表板")
        {
            return PageType::Dashboard;
        }

        if url_lower.contains("error")
            || title_lower.contains("error")
            || title_lower.contains("错误")
        {
            return PageType::Error;
        }

        // 基于元素推断
        let has_form_elements = elements
            .iter()
            .any(|e| matches!(e.element_type, ElementType::Input | ElementType::TextArea));
        let has_submit_button = elements.iter().any(|e| {
            matches!(e.element_type, ElementType::Button)
                && e.attributes
                    .get("type")
                    .map(|t| t == "submit")
                    .unwrap_or(false)
        });

        if has_form_elements && has_submit_button {
            return PageType::Form;
        }

        // 检查是否是列表页面
        let list_indicators = elements
            .iter()
            .filter(|e| {
                e.tag_name == "li"
                    || e.tag_name == "tr"
                    || e.attributes
                        .get("class")
                        .map(|c| c.contains("item") || c.contains("row"))
                        .unwrap_or(false)
            })
            .count();

        if list_indicators > 5 {
            return PageType::List;
        }

        PageType::Unknown
    }

    /// 截图
    pub async fn take_screenshot(&self) -> Result<Vec<u8>> {
        info!("Taking screenshot");
        let screenshot = self.driver.screenshot_as_png().await?;
        Ok(screenshot)
    }

    /// 获取页面源码
    pub async fn get_page_source(&self) -> Result<String> {
        let source = self.driver.source().await?;
        Ok(source)
    }

    /// 执行JavaScript
    pub async fn execute_script(&self, script: &str) -> Result<Value> {
        let result = self.driver.execute(script, vec![]).await?;
        Ok(result.json().clone())
    }

    /// 等待指定时间
    pub async fn wait(&self, duration_ms: u64) -> Result<()> {
        tokio::time::sleep(Duration::from_millis(duration_ms)).await;
        Ok(())
    }

    /// 滚动到元素
    pub async fn scroll_to_element(&self, selector: &str) -> Result<()> {
        info!("Scrolling to element: {}", selector);

        let element = self.find_element(selector).await?;
        element.scroll_into_view().await?;

        Ok(())
    }

    /// 检查元素是否存在
    pub async fn element_exists(&self, selector: &str) -> bool {
        self.find_element(selector).await.is_ok()
    }

    /// 检查元素是否可见
    pub async fn element_visible(&self, selector: &str) -> Result<bool> {
        let element = self.find_element(selector).await?;
        Ok(element.is_displayed().await.unwrap_or(false))
    }

    /// 获取元素文本
    pub async fn get_element_text(&self, selector: &str) -> Result<String> {
        let element = self.find_element(selector).await?;
        Ok(element.text().await.unwrap_or_default())
    }

    /// 获取当前URL
    pub async fn get_current_url(&self) -> Result<String> {
        Ok(self.driver.current_url().await?.to_string())
    }

    /// 获取页面标题
    pub async fn get_page_title(&self) -> Result<String> {
        Ok(self.driver.title().await?)
    }

    /// 关闭浏览器
    pub async fn quit(&self) -> Result<()> {
        info!("Closing WebDriver session: {}", self.session_id);
        // 注意：quit方法需要消费self，但我们这里只有&self
        // 所以我们需要克隆driver或者改变设计
        // 暂时先记录日志，实际的quit操作由BrowserManager处理
        warn!("WebDriver quit called, but actual cleanup handled by BrowserManager");
        Ok(())
    }

    /// 获取会话ID
    pub fn get_session_id(&self) -> &str {
        &self.session_id
    }

    /// 获取浏览器类型
    pub fn get_browser_type(&self) -> &BrowserType {
        &self.browser_type
    }
}

impl Drop for WebDriverClient {
    fn drop(&mut self) {
        // 注意：这里不能使用async，所以我们只记录日志
        warn!("WebDriverClient dropped for session: {}", self.session_id);
    }
}
