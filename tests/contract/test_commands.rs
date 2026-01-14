// Contract tests for Tauri commands
// Tests verify that all Tauri commands have correct signatures and behaviors

#[cfg(test)]
mod test_commands {
    use crate::models::{CreateTestCaseRequest, UpdateTestCaseRequest, BrowserType, TestCase};
    use crate::database::Database;
    use crate::error::DatabaseError;
    use sqlx::SqlitePool;
    use uuid::Uuid;

    async fn setup_test_db() -> (Database, SqlitePool) {
        let database_url = "sqlite::memory:";
        let pool = SqlitePool::connect(database_url)
            .await
            .expect("Failed to connect to test database");
        
        let database = Database::new(database_url)
            .await
            .expect("Failed to create database instance");
        
        // Run migrations
        database.migrate().await.expect("Failed to run migrations");
        
        (database, pool)
    }

    // T055: Contract test for create_test_case command
    #[tokio::test]
    async fn test_create_test_case_command() {
        let (database, _) = setup_test_db().await;
        
        let request = CreateTestCaseRequest {
            name: "Test Case 1".to_string(),
            description: "Test description".to_string(),
            requirement_text: "Navigate to example.com".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: 30,
            tags: vec!["test".to_string()],
        };
        
        let result = database.create_test_case(request).await;
        
        assert!(result.is_ok(), "create_test_case should succeed");
        let test_case = result.unwrap();
        assert_eq!(test_case.name, "Test Case 1");
        assert!(!test_case.id.is_empty());
        assert!(Uuid::parse_str(&test_case.id).is_ok());
    }

    // T056: Contract test for get_test_cases command
    #[tokio::test]
    async fn test_get_test_cases_command() {
        let (database, _) = setup_test_db().await;
        
        // Create a test case first
        let request = CreateTestCaseRequest {
            name: "Test Case Get All".to_string(),
            description: "Test for get_test_cases".to_string(),
            requirement_text: "Get all test cases".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Firefox,
            timeout_seconds: 60,
            tags: vec![],
        };
        
        database.create_test_case(request).await.expect("Failed to create test case");
        
        // Get all test cases
        let result = database.get_test_cases().await;
        
        assert!(result.is_ok(), "get_test_cases should succeed");
        let test_cases = result.unwrap();
        assert_eq!(test_cases.len(), 1);
        assert_eq!(test_cases[0].name, "Test Case Get All");
    }

    // T057: Contract test for update_test_case command
    #[tokio::test]
    async fn test_update_test_case_command() {
        let (database, _) = setup_test_db().await;
        
        // Create a test case first
        let create_request = CreateTestCaseRequest {
            name: "Original Name".to_string(),
            description: "Original description".to_string(),
            requirement_text: "Test requirement".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: 30,
            tags: vec![],
        };
        
        let created = database.create_test_case(create_request).await.expect("Failed to create");
        
        // Update the test case
        let update_request = UpdateTestCaseRequest {
            name: Some("Updated Name".to_string()),
            description: Some("Updated description".to_string()),
            requirement_text: None,
            target_url: None,
            browser_type: None,
            timeout_seconds: None,
            tags: None,
            status: None,
        };
        
        let result = database.update_test_case(&created.id, update_request).await;
        
        assert!(result.is_ok(), "update_test_case should succeed");
        let updated = result.unwrap().unwrap();
        assert_eq!(updated.name, "Updated Name");
        assert_eq!(updated.description, "Updated description");
    }

    // T058: Contract test for delete_test_case command
    #[tokio::test]
    async fn test_delete_test_case_command() {
        let (database, _) = setup_test_db().await;
        
        // Create a test case
        let create_request = CreateTestCaseRequest {
            name: "To Delete".to_string(),
            description: "Will be deleted".to_string(),
            requirement_text: "Test deletion".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: 30,
            tags: vec![],
        };
        
        let created = database.create_test_case(create_request).await.expect("Failed to create");
        
        // Delete the test case
        let result = database.delete_test_case(&created.id).await;
        
        assert!(result.is_ok(), "delete_test_case should succeed");
        assert!(result.unwrap(), "Should return true for successful deletion");
        
        // Verify it's deleted
        let test_cases = database.get_test_cases().await.unwrap();
        assert!(test_cases.is_empty());
    }

    // T059: Contract test for execute_test command
    #[tokio::test]
    async fn test_execute_test_command() {
        let (database, _) = setup_test_db().await;
        
        // Create a test case
        let create_request = CreateTestCaseRequest {
            name: "Execute Test".to_string(),
            description: "Test execution".to_string(),
            requirement_text: "Execute this test".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: 30,
            tags: vec![],
        };
        
        let created = database.create_test_case(create_request).await.expect("Failed to create");
        
        // Execute the test
        let result = database.create_execution(&created.id).await;
        
        assert!(result.is_ok(), "execute_test should succeed");
        let execution = result.unwrap();
        assert!(!execution.id.is_empty());
        assert_eq!(execution.test_case_id, created.id);
    }

    // T060: Contract test for get_execution_status command
    #[tokio::test]
    async fn test_get_execution_status_command() {
        let (database, _) = setup_test_db().await;
        
        // Create and execute a test case
        let create_request = CreateTestCaseRequest {
            name: "Status Test".to_string(),
            description: "Test status".to_string(),
            requirement_text: "Check status".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: 30,
            tags: vec![],
        };
        
        let test_case = database.create_test_case(create_request).await.expect("Failed to create");
        let execution = database.create_execution(&test_case.id).await.expect("Failed to execute");
        
        // Get execution status
        let result = database.get_execution_status(&execution.id).await;
        
        assert!(result.is_ok(), "get_execution_status should succeed");
        let status = result.unwrap().unwrap();
        assert_eq!(status.id, execution.id);
        assert_eq!(status.test_case_id, test_case.id);
    }

    // T061: Contract test for cancel_execution command
    #[tokio::test]
    async fn test_cancel_execution_command() {
        let (database, _) = setup_test_db().await;
        
        // Create and execute a test case
        let create_request = CreateTestCaseRequest {
            name: "Cancel Test".to_string(),
            description: "Test cancellation".to_string(),
            requirement_text: "Cancel this test".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: 30,
            tags: vec![],
        };
        
        let test_case = database.create_test_case(create_request).await.expect("Failed to create");
        let execution = database.create_execution(&test_case.id).await.expect("Failed to execute");
        
        // Cancel the execution
        let result = database.update_execution_status(
            &execution.id,
            crate::models::ExecutionStatusType::Cancelled,
            Some(0.0),
            Some("Cancelled by user".to_string()),
            None,
        ).await;
        
        assert!(result.is_ok(), "cancel_execution should succeed");
        
        // Verify status is cancelled
        let status = database.get_execution_status(&execution.id).await.unwrap().unwrap();
        assert_eq!(status.status, crate::models::ExecutionStatusType::Cancelled);
    }

    // T062: Contract test for get_execution_result command
    #[tokio::test]
    async fn test_get_execution_result_command() {
        let (database, _) = setup_test_db().await;
        
        // Create and execute a test case
        let create_request = CreateTestCaseRequest {
            name: "Result Test".to_string(),
            description: "Test result".to_string(),
            requirement_text: "Get result".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: 30,
            tags: vec![],
        };
        
        let test_case = database.create_test_case(create_request).await.expect("Failed to create");
        let execution = database.create_execution(&test_case.id).await.expect("Failed to execute");
        
        // Complete the execution with result
        database.update_execution_status(
            &execution.id,
            crate::models::ExecutionStatusType::Completed,
            Some(100.0),
            None,
            None,
        ).await.expect("Failed to complete execution");
        
        // Get execution result
        let result = database.get_execution_result(&execution.id).await;
        
        assert!(result.is_ok(), "get_execution_result should succeed");
    }
}
