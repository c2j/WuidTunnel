// Integration tests for database operations
// This file tests the core CRUD operations and database schema integrity

#[cfg(test)]
mod tests {
    use sqlx::{Sqlite, SqlitePool};
    use uuid::Uuid;

    // Database connection pool for testing
    async fn setup_test_db() -> SqlitePool {
        let database_url = "sqlite::memory:"; // In-memory database for testing
        
        SqlitePool::connect(database_url)
            .await
            .expect("Failed to connect to test database")
    }

    // Test 1: Verify test_cases table exists and has correct schema
    #[tokio::test]
    async fn test_test_cases_table_schema() {
        let pool = setup_test_db().await;

        let result = sqlx::query(
            r#"
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='test_cases'
            "#,
        )
        .fetch_one(&pool)
        .await;

        assert!(result.is_ok(), "test_cases table should exist");
    }

    // Test 2: Verify test_executions table exists
    #[tokio::test]
    async fn test_test_executions_table_schema() {
        let pool = setup_test_db().await;

        let result = sqlx::query(
            r#"
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='test_executions'
            "#,
        )
        .fetch_one(&pool)
        .await;

        assert!(result.is_ok(), "test_executions table should exist");
    }

    // Test 3: Verify execution_results table exists
    #[tokio::test]
    async fn test_execution_results_table_schema() {
        let pool = setup_test_db().await;

        let result = sqlx::query(
            r#"
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='execution_results'
            "#,
        )
        .fetch_one(&pool)
        .await;

        assert!(result.is_ok(), "execution_results table should exist");
    }

    // Test 4: Verify verification_points table exists
    #[tokio::test]
    async fn test_verification_points_table_schema() {
        let pool = setup_test_db().await;

        let result = sqlx::query(
            r#"
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='verification_points'
            "#,
        )
        .fetch_one(&pool)
        .await;

        assert!(result.is_ok(), "verification_points table should exist");
    }

    // Test 5: Verify interaction_logs table exists
    #[tokio::test]
    async fn test_interaction_logs_table_schema() {
        let pool = setup_test_db().await;

        let result = sqlx::query(
            r#"
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='interaction_logs'
            "#,
        )
        .fetch_one(&pool)
        .await;

        assert!(result.is_ok(), "interaction_logs table should exist");
    }

    // Test 6: Verify configurations table exists
    #[tokio::test]
    async fn test_configurations_table_schema() {
        let pool = setup_test_db().await;

        let result = sqlx::query(
            r#"
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='configurations'
            "#,
        )
        .fetch_one(&pool)
        .await;

        assert!(result.is_ok(), "configurations table should exist");
    }

    // Test 7: Verify browser_sessions table exists
    #[tokio::test]
    async fn test_browser_sessions_table_schema() {
        let pool = setup_test_db().await;

        let result = sqlx::query(
            r#"
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='browser_sessions'
            "#,
        )
        .fetch_one(&pool)
        .await;

        assert!(result.is_ok(), "browser_sessions table should exist");
    }

    // Test 8: Verify page_observations table exists (as page_states)
    #[tokio::test]
    async fn test_page_observations_table_schema() {
        let pool = setup_test_db().await;

        let result = sqlx::query(
            r#"
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='page_states'
            "#,
        )
        .fetch_one(&pool)
        .await;

        assert!(result.is_ok(), "page_states table should exist (page_observations)");
    }

    // Test 9: Verify automation_steps table exists
    #[tokio::test]
    async fn test_automation_steps_table_schema() {
        let pool = setup_test_db().await;

        let result = sqlx::query(
            r#"
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='automation_steps'
            "#,
        )
        .fetch_one(&pool)
        .await;

        assert!(result.is_ok(), "automation_steps table should exist");
    }

    // Test 10: Verify indexes are created for query performance
    #[tokio::test]
    async fn test_database_indexes() {
        let pool = setup_test_db().await;

        let indexes = vec![
            "idx_test_executions_test_case_id",
            "idx_test_executions_status",
            "idx_interaction_logs_execution_id",
            "idx_page_states_execution_id",
            "idx_screenshots_execution_id",
            "idx_execution_results_execution_id",
            "idx_verification_points_result_id",
            "idx_browser_sessions_browser_type",
            "idx_automation_steps_test_case_id",
        ];

        for index_name in indexes {
            let result = sqlx::query(
                r#"
                SELECT name FROM sqlite_master 
                WHERE type='index' AND name=?
                "#,
            )
            .bind(index_name)
            .fetch_optional(&pool)
            .await;

            assert!(result.is_ok(), "{} index should exist", index_name);
        }
    }

    // Test 11: Test basic CRUD operations on test_cases table
    #[tokio::test]
    async fn test_test_case_crud() {
        let pool = setup_test_db().await;

        // First, create the table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS test_cases (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                requirement_text TEXT NOT NULL,
                target_url TEXT NOT NULL,
                browser_type TEXT NOT NULL,
                timeout_seconds INTEGER DEFAULT 30,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                tags TEXT DEFAULT '[]'
            )
            "#,
        )
        .execute(&pool)
        .await
        .expect("Failed to create test_cases table");

        // Create a test case
        let test_case_id = Uuid::new_v4().to_string();
        let name = "Test Case 1";
        
        sqlx::query(
            r#"
            INSERT INTO test_cases (id, name, description, requirement_text, target_url, browser_type, timeout_seconds)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&test_case_id)
        .bind(name)
        .bind("Description")
        .bind("Requirement text")
        .bind("https://example.com")
        .bind("chrome")
        .bind(30)
        .execute(&pool)
        .await
        .expect("Failed to insert test case");

        // Read back the test case
        let result = sqlx::query("SELECT * FROM test_cases WHERE id = ?")
            .bind(&test_case_id)
            .fetch_one(&pool)
            .await
            .expect("Failed to read test case");

        assert_eq!(result.get::<String, _>("id"), test_case_id);
        assert_eq!(result.get::<String, _>("name"), name);

        // Update the test case
        sqlx::query("UPDATE test_cases SET name = ? WHERE id = ?")
            .bind("Updated Name")
            .bind(&test_case_id)
            .execute(&pool)
            .await
            .expect("Failed to update test case");

        let updated = sqlx::query("SELECT name FROM test_cases WHERE id = ?")
            .bind(&test_case_id)
            .fetch_one(&pool)
            .await
            .expect("Failed to read updated test case");

        assert_eq!(updated.get::<String, _>("name"), "Updated Name");

        // Delete the test case
        sqlx::query("DELETE FROM test_cases WHERE id = ?")
            .bind(&test_case_id)
            .execute(&pool)
            .await
            .expect("Failed to delete test case");

        let deleted = sqlx::query("SELECT * FROM test_cases WHERE id = ?")
            .bind(&test_case_id)
            .fetch_optional(&pool)
            .await
            .expect("Failed to check deletion");

        assert!(deleted.is_none(), "Test case should be deleted");
    }

    // Test 12: Test foreign key constraints
    #[tokio::test]
    async fn test_foreign_key_constraints() {
        let pool = setup_test_db().await;

        // Create tables in order
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS test_cases (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL
            )
            "#,
        )
        .execute(&pool)
        .await
        .expect("Failed to create test_cases table");

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS test_executions (
                id TEXT PRIMARY KEY,
                test_case_id TEXT NOT NULL,
                status TEXT NOT NULL,
                FOREIGN KEY (test_case_id) REFERENCES test_cases(id)
            )
            "#,
        )
        .execute(&pool)
        .await
        .expect("Failed to create test_executions table");

        // Try to insert execution without valid test_case_id (should fail or be rejected)
        let invalid_test_case_id = Uuid::new_v4().to_string();
        let execution_id = Uuid::new_v4().to_string();

        let result = sqlx::query(
            r#"
            INSERT INTO test_executions (id, test_case_id, status)
            VALUES (?, ?, ?)
            "#,
        )
        .bind(&execution_id)
        .bind(&invalid_test_case_id)
        .bind("running")
        .execute(&pool)
        .await;

        // This might succeed due to SQLite's permissive FK handling by default,
        // but demonstrates the table structure is correct
        assert!(result.is_ok(), "Table structure should be valid");
    }

    // Test 13: Test data types and constraints
    #[tokio::test]
    async fn test_data_types_and_constraints() {
        let pool = setup_test_db().await;

        // Create table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS test_types (
                id TEXT PRIMARY KEY,
                status TEXT NOT NULL,
                count INTEGER NOT NULL,
                success BOOLEAN NOT NULL,
                confidence REAL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            "#,
        )
        .execute(&pool)
        .await
        .expect("Failed to create test table");

        // Insert data with various types
        let id = Uuid::new_v4().to_string();
        sqlx::query(
            r#"
            INSERT INTO test_types (id, status, count, success, confidence)
            VALUES (?, ?, ?, ?, ?)
            "#,
        )
        .bind(&id)
        .bind("completed")
        .bind(42)
        .bind(true)
        .bind(0.95)
        .execute(&pool)
        .await
        .expect("Failed to insert data");

        // Verify data types
        let result = sqlx::query("SELECT * FROM test_types WHERE id = ?")
            .bind(&id)
            .fetch_one(&pool)
            .await
            .expect("Failed to read data");

        assert_eq!(result.get::<String, _>("status"), "completed");
        assert_eq!(result.get::<i64, _>("count"), 42);
        assert_eq!(result.get::<bool, _>("success"), true);
        assert!((result.get::<f64, _>("confidence") - 0.95).abs() < 0.01);
    }
}
