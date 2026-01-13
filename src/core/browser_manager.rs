// Browser management module
// Handles browser session lifecycle and WebDriver integration

use crate::error::WuidTunnelError;
use crate::models::{BrowserType, BrowserSessionStatus, SessionStatus};
use crate::core::webdriver_client::WebDriverClient;
use anyhow::Result;
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;
use tracing::{error, info, warn};

#[derive(Debug)]
pub struct BrowserManager {
    sessions: Arc<RwLock<HashMap<String, Arc<WebDriverClient>>>>,
    webdriver_url: String,
}

impl BrowserManager {
    pub fn new() -> Self {
        Self {
            sessions: Arc::new(RwLock::new(HashMap::new())),
            webdriver_url: "http://localhost:4444".to_string(), // 默认WebDriver URL
        }
    }

    pub fn with_webdriver_url(mut self, url: String) -> Self {
        self.webdriver_url = url;
        self
    }

    pub async fn start_browser(&self, browser_type: BrowserType) -> Result<String> {
        info!("Starting browser session for {:?}", browser_type);
        
        let client = WebDriverClient::new(browser_type, &self.webdriver_url).await
            .map_err(|e| {
                error!("Failed to create WebDriver client: {}", e);
                WuidTunnelError::BrowserError(
                    crate::error::BrowserError::BrowserError {
                        message: format!("Failed to start browser: {}", e),
                    }
                )
            })?;
        
        let session_id = client.get_session_id().to_string();
        
        // 存储会话
        let mut sessions = self.sessions.write().await;
        sessions.insert(session_id.clone(), Arc::new(client));
        
        info!("Browser session started successfully: {}", session_id);
        Ok(session_id)
    }

    pub async fn stop_browser(&self, session_id: &str) -> Result<()> {
        info!("Stopping browser session: {}", session_id);
        
        let mut sessions = self.sessions.write().await;
        if let Some(client) = sessions.remove(session_id) {
            // 尝试优雅关闭浏览器
            if let Err(e) = client.quit().await {
                warn!("Error closing browser session {}: {}", session_id, e);
            }
            info!("Browser session stopped: {}", session_id);
            Ok(())
        } else {
            Err(WuidTunnelError::BrowserError(
                crate::error::BrowserError::BrowserError {
                    message: format!("Session not found: {}", session_id),
                }
            ).into())
        }
    }

    pub async fn get_client(&self, session_id: &str) -> Result<Arc<WebDriverClient>> {
        let sessions = self.sessions.read().await;
        sessions.get(session_id)
            .cloned()
            .ok_or_else(|| WuidTunnelError::BrowserError(
                crate::error::BrowserError::BrowserError {
                    message: format!("Session not found: {}", session_id),
                }
            ).into())
    }

    pub async fn get_session_status(&self, session_id: &str) -> Result<BrowserSessionStatus> {
        let sessions = self.sessions.read().await;
        if let Some(client) = sessions.get(session_id) {
            let current_url = client.get_current_url().await.ok();
            Ok(BrowserSessionStatus {
                session_id: session_id.to_string(),
                browser_type: client.get_browser_type().clone(),
                status: SessionStatus::Active,
                current_url,
            })
        } else {
            Ok(BrowserSessionStatus {
                session_id: session_id.to_string(),
                browser_type: BrowserType::Chrome, // 默认值
                status: SessionStatus::Stopped,
                current_url: None,
            })
        }
    }

    pub async fn list_active_sessions(&self) -> Vec<String> {
        let sessions = self.sessions.read().await;
        sessions.keys().cloned().collect()
    }

    pub async fn cleanup_all_sessions(&self) -> Result<()> {
        info!("Cleaning up all browser sessions");
        
        let mut sessions = self.sessions.write().await;
        let session_ids: Vec<String> = sessions.keys().cloned().collect();
        
        for session_id in session_ids {
            if let Some(client) = sessions.remove(&session_id) {
                if let Err(e) = client.quit().await {
                    warn!("Error closing session {}: {}", session_id, e);
                }
            }
        }
        
        info!("All browser sessions cleaned up");
        Ok(())
    }
}