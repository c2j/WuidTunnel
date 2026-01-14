pub mod commands;
pub mod core;
pub mod database;
pub mod error;
pub mod models;

pub use database::Database;
pub use error::*;
pub use models::*;

use core::browser_manager::BrowserManager;
use std::sync::Arc;

pub struct AppState {
    pub database: Arc<Database>,
    pub browser_manager: Arc<BrowserManager>,
}

impl AppState {
    pub async fn new() -> Result<Self> {
        // Create data directory if it doesn't exist
        std::fs::create_dir_all("data").ok();

        let database = Database::new("data/wuid_tunnel.db").await?;
        let browser_manager = BrowserManager::new();
        Ok(Self {
            database: Arc::new(database),
            browser_manager: Arc::new(browser_manager),
        })
    }
}

#[cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

pub type Result<T> = std::result::Result<T, anyhow::Error>;

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {name}! You've been greeted from Rust!")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_greet() {
        assert_eq!(
            greet("World"),
            "Hello, World! You've been greeted from Rust!"
        );
    }
}

#[cfg(test)]
mod contract_tests {
    use crate::{
        models::{CreateTestCaseRequest, UpdateTestCaseRequest, BrowserType},
        database::Database,
    };
    use sqlx::SqlitePool;

    async fn setup_test_db() -> (Database, SqlitePool) {
        let database_url = "sqlite::memory:";
        let pool = SqlitePool::connect(database_url)
            .await
            .expect("Failed to connect to test database");
        
        let database = Database::new(database_url)
            .await
            .expect("Failed to create database instance");
        
        database.migrate().await.expect("Failed to run migrations");
        
        (database, pool)
    }

    #[tokio::test]
    async fn test_create_test_case_command() {
        let (database, _) = setup_test_db().await;
        
        let request = CreateTestCaseRequest {
            name: "Test Case 1".to_string(),
            description: Some("Test description".to_string()),
            requirement_text: "Navigate to example.com".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: Some(30),
            tags: Some(vec!["test".to_string()]),
        };
        
        let result = database.create_test_case(request).await;
        
        assert!(result.is_ok(), "create_test_case should succeed");
        let test_case = result.unwrap();
        assert_eq!(test_case.name, "Test Case 1");
        assert!(!test_case.id.is_empty());
    }

    #[tokio::test]
    async fn test_get_test_cases_command() {
        let (database, _) = setup_test_db().await;
        
        let request = CreateTestCaseRequest {
            name: "Test Case Get All".to_string(),
            description: Some("Test for get_test_cases".to_string()),
            requirement_text: "Get all test cases".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Firefox,
            timeout_seconds: Some(60),
            tags: None,
        };
        
        database.create_test_case(request).await.expect("Failed to create test case");
        
        let result = database.get_test_cases().await;
        
        assert!(result.is_ok(), "get_test_cases should succeed");
        let test_cases = result.unwrap();
        assert_eq!(test_cases.len(), 1);
    }

    #[tokio::test]
    async fn test_update_test_case_command() {
        let (database, _) = setup_test_db().await;
        
        let create_request = CreateTestCaseRequest {
            name: "Original Name".to_string(),
            description: Some("Original description".to_string()),
            requirement_text: "Test requirement".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: Some(30),
            tags: None,
        };
        
        let created = database.create_test_case(create_request).await.expect("Failed to create");
        
        let update_request = UpdateTestCaseRequest {
            name: Some("Updated Name".to_string()),
            description: Some("Updated description".to_string()),
            requirement_text: None,
            target_url: None,
            browser_type: None,
            timeout_seconds: None,
            tags: None,
        };
        
        let result = database.update_test_case(&created.id, update_request).await;
        
        assert!(result.is_ok(), "update_test_case should succeed");
        let updated = result.unwrap().unwrap();
        assert_eq!(updated.name, "Updated Name");
    }

    #[tokio::test]
    async fn test_delete_test_case_command() {
        let (database, _) = setup_test_db().await;
        
        let create_request = CreateTestCaseRequest {
            name: "To Delete".to_string(),
            description: Some("Will be deleted".to_string()),
            requirement_text: "Test deletion".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: Some(30),
            tags: None,
        };
        
        let created = database.create_test_case(create_request).await.expect("Failed to create");
        
        let result = database.delete_test_case(&created.id).await;
        
        assert!(result.is_ok(), "delete_test_case should succeed");
        assert!(result.unwrap(), "Should return true for successful deletion");
        
        let test_cases = database.get_test_cases().await.unwrap();
        assert!(test_cases.is_empty());
    }

    #[tokio::test]
    async fn test_execute_test_command() {
        let (database, _) = setup_test_db().await;
        
        let create_request = CreateTestCaseRequest {
            name: "Execute Test".to_string(),
            description: Some("Test execution".to_string()),
            requirement_text: "Execute this test".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: Some(30),
            tags: None,
        };
        
        let created = database.create_test_case(create_request).await.expect("Failed to create");
        
        let result = database.create_execution(&created.id).await;
        
        assert!(result.is_ok(), "execute_test should succeed");
        let execution = result.unwrap();
        assert!(!execution.id.is_empty());
    }

    #[tokio::test]
    async fn test_get_execution_status_command() {
        let (database, _) = setup_test_db().await;
        
        let create_request = CreateTestCaseRequest {
            name: "Status Test".to_string(),
            description: Some("Test status".to_string()),
            requirement_text: "Check status".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: Some(30),
            tags: None,
        };
        
        let test_case = database.create_test_case(create_request).await.expect("Failed to create");
        let execution = database.create_execution(&test_case.id).await.expect("Failed to execute");
        
        let result = database.get_execution_status(&execution.id).await;
        
        assert!(result.is_ok(), "get_execution_status should succeed");
        let status = result.unwrap().unwrap();
        assert_eq!(status.id, execution.id);
    }

    #[tokio::test]
    async fn test_cancel_execution_command() {
        let (database, _) = setup_test_db().await;
        
        let create_request = CreateTestCaseRequest {
            name: "Cancel Test".to_string(),
            description: Some("Test cancellation".to_string()),
            requirement_text: "Cancel this test".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: Some(30),
            tags: None,
        };
        
        let test_case = database.create_test_case(create_request).await.expect("Failed to create");
        let execution = database.create_execution(&test_case.id).await.expect("Failed to execute");
        
        let result = database.update_execution_status(
            &execution.id,
            crate::models::ExecutionStatusType::Cancelled,
            Some(0.0),
            Some("Cancelled by user".to_string()),
            None,
        ).await;
        
        assert!(result.is_ok(), "cancel_execution should succeed");
        
        let status = database.get_execution_status(&execution.id).await.unwrap().unwrap();
        assert_eq!(status.status, crate::models::ExecutionStatusType::Cancelled);
    }

    #[tokio::test]
    async fn test_get_execution_history_command() {
        let (database, _) = setup_test_db().await;
        
        let create_request = CreateTestCaseRequest {
            name: "Result Test".to_string(),
            description: Some("Test result".to_string()),
            requirement_text: "Get result".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: Some(30),
            tags: None,
        };
        
        let test_case = database.create_test_case(create_request).await.expect("Failed to create");
        let execution = database.create_execution(&test_case.id).await.expect("Failed to execute");
        
        database.update_execution_status(
            &execution.id,
            crate::models::ExecutionStatusType::Completed,
            Some(100.0),
            None,
            None,
        ).await.expect("Failed to complete execution");
        
        let result = database.get_execution_history(Some(&test_case.id), None).await;
        
        assert!(result.is_ok(), "get_execution_history should succeed");
        let history = result.unwrap();
        assert!(history.len() >= 1);
    }
}
