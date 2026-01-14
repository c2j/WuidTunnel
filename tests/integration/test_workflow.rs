// Integration test for full test execution workflow
// T063: Integration test for full test execution workflow

#[cfg(test)]
mod test_workflow {
    use tauri_react_app_lib::{
        models::{CreateTestCaseRequest, BrowserType},
        database::Database,
    };
    use sqlx::SqlitePool;
    use uuid::Uuid;

    async fn setup_test_db() -> Database {
        let database_url = "sqlite::memory:";
        let pool = SqlitePool::connect(database_url)
            .await
            .expect("Failed to connect to test database");
        
        let database = Database::new(database_url)
            .await
            .expect("Failed to create database instance");
        
        database.migrate().await.expect("Failed to run migrations");
        
        database
    }

    #[tokio::test]
    async fn test_full_test_execution_workflow() {
        let database = setup_test_db().await;
        
        // Step 1: Create a test case
        let create_request = CreateTestCaseRequest {
            name: "E2E Test Workflow".to_string(),
            description: "End-to-end test workflow".to_string(),
            requirement_text: "Navigate to example.com and verify page loads".to_string(),
            target_url: "https://example.com".to_string(),
            browser_type: BrowserType::Chrome,
            timeout_seconds: 60,
            tags: vec!["e2e".to_string(), "smoke".to_string()],
        };
        
        let test_case = database.create_test_case(create_request)
            .await
            .expect("Failed to create test case");
        
        assert!(Uuid::parse_str(&test_case.id).is_ok());
        assert_eq!(test_case.name, "E2E Test Workflow");
        
        // Step 2: Execute the test
        let execution = database.create_execution(&test_case.id)
            .await
            .expect("Failed to create execution");
        
        assert!(Uuid::parse_str(&execution.id).is_ok());
        assert_eq!(execution.test_case_id, test_case.id);
        
        // Step 3: Check execution status
        let status = database.get_execution_status(&execution.id)
            .await
            .expect("Failed to get execution status")
            .expect("Execution should exist");
        
        assert_eq!(status.id, execution.id);
        
        // Step 4: Update execution to completed
        database.update_execution_status(
            &execution.id,
            tauri_react_app_lib::models::ExecutionStatusType::Completed,
            Some(100.0),
            None,
            None,
        ).await.expect("Failed to update execution status");
        
        // Step 5: Verify final status
        let final_status = database.get_execution_status(&execution.id)
            .await
            .expect("Failed to get final status")
            .expect("Execution should still exist");
        
        assert_eq!(
            final_status.status,
            tauri_react_app_lib::models::ExecutionStatusType::Completed
        );
        assert_eq!(final_status.progress_percentage, Some(100.0));
        
        // Step 6: Verify test case is in the list
        let test_cases = database.get_test_cases().await.expect("Failed to get test cases");
        assert!(test_cases.iter().any(|tc| tc.id == test_case.id));
        
        // Step 7: Update test case
        let updated = database.update_test_case(
            &test_case.id,
            tauri_react_app_lib::models::UpdateTestCaseRequest {
                name: Some("Updated E2E Test".to_string()),
                description: None,
                requirement_text: None,
                target_url: None,
                browser_type: None,
                timeout_seconds: None,
                tags: None,
                status: None,
            },
        ).await.expect("Failed to update test case")
         .expect("Test case should exist");
        
        assert_eq!(updated.name, "Updated E2E Test");
        
        // Step 8: Delete test case and verify cascade
        database.delete_test_case(&test_case.id)
            .await
            .expect("Failed to delete test case");
        
        let test_cases = database.get_test_cases().await.expect("Failed to get test cases");
        assert!(test_cases.is_empty());
    }

    #[tokio::test]
    async fn test_multiple_test_cases_workflow() {
        let database = setup_test_db().await;
        
        // Create multiple test cases
        for i in 1..=5 {
            let request = CreateTestCaseRequest {
                name: format!("Test Case {}", i),
                description: format!("Description for test case {}", i),
                requirement_text: format!("Test requirement {}", i),
                target_url: format!("https://example{}.com", i),
                browser_type: if i % 2 == 0 { BrowserType::Firefox } else { BrowserType::Chrome },
                timeout_seconds: 30 + i,
                tags: vec![format!("tag{}", i)],
            };
            
            database.create_test_case(request).await.expect("Failed to create test case");
        }
        
        // Verify all test cases exist
        let test_cases = database.get_test_cases().await.expect("Failed to get test cases");
        assert_eq!(test_cases.len(), 5);
        
        // Execute each test case
        for test_case in &test_cases {
            let execution = database.create_execution(&test_case.id)
                .await
                .expect("Failed to create execution");
            
            database.update_execution_status(
                &execution.id,
                tauri_react_app_lib::models::ExecutionStatusType::Completed,
                Some(100.0),
                None,
                None,
            ).await.expect("Failed to complete execution");
        }
        
        // Verify all executions are completed
        for test_case in &test_cases {
            let executions = database.get_execution_history(&test_case.id)
                .await
                .expect("Failed to get executions");
            
            assert!(executions.iter().all(|e| e.status == tauri_react_app_lib::models::ExecutionStatusType::Completed));
        }
    }
}
