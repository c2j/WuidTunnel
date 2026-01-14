use crate::error::DatabaseError;
use crate::models::{
    AppConfiguration, BrowserType, CreateTestCaseRequest, ExecutionStatus, ExecutionStatusType,
    TestCase, UpdateTestCaseRequest,
};
use chrono::Utc;
use sqlx::{migrate::MigrateDatabase, Row, Sqlite, SqlitePool};
use tracing::info;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct Database {
    pool: SqlitePool,
}

impl Database {
    pub async fn new(database_url: &str) -> Result<Self, DatabaseError> {
        // Extract directory path from database URL and ensure it exists
        let db_path = std::path::Path::new(database_url);
        let db_dir = db_path
            .parent()
            .ok_or_else(|| DatabaseError::ConnectionFailed {
                message: "Invalid database path".to_string(),
            })?;

        // Create data directory if it doesn't exist
        std::fs::create_dir_all(db_dir).map_err(|e| DatabaseError::ConnectionFailed {
            message: format!("Failed to create database directory: {}", e),
        })?;

        // Connect to database (SQLite will create file if it doesn't exist)
        let pool = SqlitePool::connect(database_url).await.map_err(|e| {
            DatabaseError::ConnectionFailed {
                message: e.to_string(),
            }
        })?;

        info!("Connected to database: {}", database_url);

        Ok(Self { pool })
    }

    pub async fn migrate(&self) -> Result<(), DatabaseError> {
        info!("Running database migrations");

        // Create test_cases table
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
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create test_cases table: {}", e),
        })?;

        // Create test_executions table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS test_executions (
                id TEXT PRIMARY KEY,
                test_case_id TEXT NOT NULL,
                status TEXT NOT NULL,
                start_time TIMESTAMP NOT NULL,
                end_time TIMESTAMP,
                progress_percentage REAL DEFAULT 0.0,
                current_step TEXT,
                error_message TEXT,
                FOREIGN KEY (test_case_id) REFERENCES test_cases(id)
            )
            "#,
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create test_executions table: {}", e),
        })?;

        // Create interaction_logs table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS interaction_logs (
                id TEXT PRIMARY KEY,
                execution_id TEXT NOT NULL,
                action_type TEXT NOT NULL,
                action_data TEXT NOT NULL,
                timestamp TIMESTAMP NOT NULL,
                success BOOLEAN NOT NULL,
                error_message TEXT,
                screenshot_path TEXT,
                FOREIGN KEY (execution_id) REFERENCES test_executions(id)
            )
            "#,
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create interaction_logs table: {}", e),
        })?;

        // Create configurations table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS configurations (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            "#,
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create configurations table: {}", e),
        })?;

        // Create page_states table for storing page state snapshots
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS page_states (
                id TEXT PRIMARY KEY,
                execution_id TEXT NOT NULL,
                timestamp TIMESTAMP NOT NULL,
                url TEXT NOT NULL,
                title TEXT NOT NULL,
                page_type TEXT NOT NULL,
                load_time_ms INTEGER NOT NULL,
                elements_data TEXT NOT NULL,
                screenshot_path TEXT,
                action_before TEXT,
                FOREIGN KEY (execution_id) REFERENCES test_executions(id)
            )
            "#,
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create page_states table: {}", e),
        })?;

        // Create screenshots table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS screenshots (
                id TEXT PRIMARY KEY,
                execution_id TEXT NOT NULL,
                file_path TEXT NOT NULL,
                timestamp TIMESTAMP NOT NULL,
                description TEXT,
                action_id TEXT,
                file_size_bytes INTEGER NOT NULL,
                width INTEGER NOT NULL,
                height INTEGER NOT NULL,
                FOREIGN KEY (execution_id) REFERENCES test_executions(id)
            )
            "#,
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create screenshots table: {}", e),
        })?;

        // Create execution_plans table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS execution_plans (
                id TEXT PRIMARY KEY,
                test_case_id TEXT NOT NULL,
                plan_data TEXT NOT NULL,
                estimated_duration_ms INTEGER NOT NULL,
                created_at TIMESTAMP NOT NULL,
                FOREIGN KEY (test_case_id) REFERENCES test_cases(id)
            )
            "#,
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create execution_plans table: {}", e),
        })?;

        // Create execution_results table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS execution_results (
                id TEXT PRIMARY KEY,
                execution_id TEXT NOT NULL,
                overall_success BOOLEAN NOT NULL,
                pass_count INTEGER NOT NULL,
                fail_count INTEGER NOT NULL,
                total_verification_points INTEGER NOT NULL,
                screenshot_path TEXT,
                error_message TEXT,
                summary TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (execution_id) REFERENCES test_executions(id)
            )
            "#,
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create execution_results table: {}", e),
        })?;

        // Create verification_points table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS verification_points (
                id TEXT PRIMARY KEY,
                result_id TEXT NOT NULL,
                description TEXT NOT NULL,
                expected_value TEXT,
                actual_value TEXT,
                status TEXT NOT NULL,
                confidence REAL,
                explanation TEXT,
                FOREIGN KEY (result_id) REFERENCES execution_results(id)
            )
            "#,
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create verification_points table: {}", e),
        })?;

        // Create browser_sessions table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS browser_sessions (
                id TEXT PRIMARY KEY,
                browser_type TEXT NOT NULL,
                driver_status TEXT NOT NULL,
                started_at TIMESTAMP NOT NULL,
                last_activity_at TIMESTAMP,
                session_data TEXT
            )
            "#,
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create browser_sessions table: {}", e),
        })?;

        // Create automation_steps table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS automation_steps (
                id TEXT PRIMARY KEY,
                test_case_id TEXT NOT NULL,
                "order" INTEGER NOT NULL,
                action_type TEXT NOT NULL,
                target_selector TEXT,
                value TEXT,
                description TEXT NOT NULL,
                agent_role TEXT NOT NULL,
                conditional_logic TEXT,
                FOREIGN KEY (test_case_id) REFERENCES test_cases(id)
            )
            "#,
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create automation_steps table: {}", e),
        })?;

        // Create indexes for better performance
        sqlx::query("CREATE INDEX IF NOT EXISTS idx_test_executions_test_case_id ON test_executions(test_case_id)")
            .execute(&self.pool)
            .await
            .map_err(|e| DatabaseError::MigrationFailed {
                message: format!("Failed to create index: {}", e),
            })?;

        sqlx::query(
            "CREATE INDEX IF NOT EXISTS idx_test_executions_status ON test_executions(status)",
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create index: {}", e),
        })?;

        sqlx::query("CREATE INDEX IF NOT EXISTS idx_interaction_logs_execution_id ON interaction_logs(execution_id)")
            .execute(&self.pool)
            .await
            .map_err(|e| DatabaseError::MigrationFailed {
                message: format!("Failed to create index: {}", e),
            })?;

        sqlx::query(
            "CREATE INDEX IF NOT EXISTS idx_page_states_execution_id ON page_states(execution_id)",
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create index: {}", e),
        })?;

        sqlx::query(
            "CREATE INDEX IF NOT EXISTS idx_screenshots_execution_id ON screenshots(execution_id)",
        )
        .execute(&self.pool)
        .await
        .map_err(|e| DatabaseError::MigrationFailed {
            message: format!("Failed to create index: {}", e),
        })?;

        sqlx::query("CREATE INDEX IF NOT EXISTS idx_execution_results_execution_id ON execution_results(execution_id)")
            .execute(&self.pool)
            .await
            .map_err(|e| DatabaseError::MigrationFailed {
                message: format!("Failed to create index: {}", e),
            })?;

        sqlx::query("CREATE INDEX IF NOT EXISTS idx_verification_points_result_id ON verification_points(result_id)")
            .execute(&self.pool)
            .await
            .map_err(|e| DatabaseError::MigrationFailed {
                message: format!("Failed to create index: {}", e),
            })?;

        sqlx::query("CREATE INDEX IF NOT EXISTS idx_browser_sessions_browser_type ON browser_sessions(browser_type)")
            .execute(&self.pool)
            .await
            .map_err(|e| DatabaseError::MigrationFailed {
                message: format!("Failed to create index: {}", e),
            })?;

        sqlx::query("CREATE INDEX IF NOT EXISTS idx_automation_steps_test_case_id ON automation_steps(test_case_id)")
            .execute(&self.pool)
            .await
            .map_err(|e| DatabaseError::MigrationFailed {
                message: format!("Failed to create index: {}", e),
            })?;

        info!("Database migrations completed successfully");
        Ok(())
    }

    // Test case operations
    pub async fn create_test_case(
        &self,
        request: CreateTestCaseRequest,
    ) -> Result<TestCase, DatabaseError> {
        let test_case = TestCase::new(request);
        let tags_json = serde_json::to_string(&test_case.tags).unwrap_or_default();

        sqlx::query(
            r#"
            INSERT INTO test_cases (
                id, name, description, requirement_text, target_url, 
                browser_type, timeout_seconds, created_at, updated_at, tags
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&test_case.id)
        .bind(&test_case.name)
        .bind(&test_case.description)
        .bind(&test_case.requirement_text)
        .bind(&test_case.target_url)
        .bind(test_case.browser_type.to_string())
        .bind(test_case.timeout_seconds as i64)
        .bind(test_case.created_at)
        .bind(test_case.updated_at)
        .bind(tags_json)
        .execute(&self.pool)
        .await?;

        Ok(test_case)
    }

    pub async fn get_test_cases(&self) -> Result<Vec<TestCase>, DatabaseError> {
        let rows = sqlx::query("SELECT * FROM test_cases ORDER BY created_at DESC")
            .fetch_all(&self.pool)
            .await?;

        let mut test_cases = Vec::new();
        for row in rows {
            let tags_json: String = row.get("tags");
            let tags: Vec<String> = serde_json::from_str(&tags_json).unwrap_or_default();

            let browser_type_str: String = row.get("browser_type");
            let browser_type = match browser_type_str.as_str() {
                "chrome" => BrowserType::Chrome,
                "firefox" => BrowserType::Firefox,
                "edge" => BrowserType::Edge,
                "safari" => BrowserType::Safari,
                _ => BrowserType::Chrome,
            };

            let test_case = TestCase {
                id: row.get("id"),
                name: row.get("name"),
                description: row.get("description"),
                requirement_text: row.get("requirement_text"),
                target_url: row.get("target_url"),
                browser_type,
                timeout_seconds: row.get::<i64, _>("timeout_seconds") as u32,
                created_at: row.get("created_at"),
                updated_at: row.get("updated_at"),
                tags,
            };
            test_cases.push(test_case);
        }

        Ok(test_cases)
    }

    pub async fn get_test_case(&self, id: &str) -> Result<Option<TestCase>, DatabaseError> {
        let row = sqlx::query("SELECT * FROM test_cases WHERE id = ?")
            .bind(id)
            .fetch_optional(&self.pool)
            .await?;

        if let Some(row) = row {
            let tags_json: String = row.get("tags");
            let tags: Vec<String> = serde_json::from_str(&tags_json).unwrap_or_default();

            let browser_type_str: String = row.get("browser_type");
            let browser_type = match browser_type_str.as_str() {
                "chrome" => BrowserType::Chrome,
                "firefox" => BrowserType::Firefox,
                "edge" => BrowserType::Edge,
                "safari" => BrowserType::Safari,
                _ => BrowserType::Chrome,
            };

            let test_case = TestCase {
                id: row.get("id"),
                name: row.get("name"),
                description: row.get("description"),
                requirement_text: row.get("requirement_text"),
                target_url: row.get("target_url"),
                browser_type,
                timeout_seconds: row.get::<i64, _>("timeout_seconds") as u32,
                created_at: row.get("created_at"),
                updated_at: row.get("updated_at"),
                tags,
            };
            Ok(Some(test_case))
        } else {
            Ok(None)
        }
    }

    pub async fn update_test_case(
        &self,
        id: &str,
        request: UpdateTestCaseRequest,
    ) -> Result<Option<TestCase>, DatabaseError> {
        if let Some(mut test_case) = self.get_test_case(id).await? {
            test_case.update(request);
            let tags_json = serde_json::to_string(&test_case.tags).unwrap_or_default();

            sqlx::query(
                r#"
                UPDATE test_cases SET 
                    name = ?, description = ?, requirement_text = ?, target_url = ?,
                    browser_type = ?, timeout_seconds = ?, updated_at = ?, tags = ?
                WHERE id = ?
                "#,
            )
            .bind(&test_case.name)
            .bind(&test_case.description)
            .bind(&test_case.requirement_text)
            .bind(&test_case.target_url)
            .bind(test_case.browser_type.to_string())
            .bind(test_case.timeout_seconds as i64)
            .bind(test_case.updated_at)
            .bind(tags_json)
            .bind(id)
            .execute(&self.pool)
            .await?;

            Ok(Some(test_case))
        } else {
            Ok(None)
        }
    }

    pub async fn delete_test_case(&self, id: &str) -> Result<bool, DatabaseError> {
        let result = sqlx::query("DELETE FROM test_cases WHERE id = ?")
            .bind(id)
            .execute(&self.pool)
            .await?;

        Ok(result.rows_affected() > 0)
    }

    // Execution operations
    pub async fn create_execution(
        &self,
        test_case_id: &str,
    ) -> Result<ExecutionStatus, DatabaseError> {
        let execution_id = Uuid::new_v4().to_string();
        let now = Utc::now();

        let execution = ExecutionStatus {
            id: execution_id.clone(),
            test_case_id: test_case_id.to_string(),
            status: ExecutionStatusType::Running,
            start_time: now,
            end_time: None,
            progress_percentage: 0.0,
            current_step: Some("Initializing...".to_string()),
            error_message: None,
        };

        sqlx::query(
            r#"
            INSERT INTO test_executions (
                id, test_case_id, status, start_time, progress_percentage, current_step
            ) VALUES (?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&execution.id)
        .bind(&execution.test_case_id)
        .bind(execution.status.to_string())
        .bind(execution.start_time)
        .bind(execution.progress_percentage)
        .bind(&execution.current_step)
        .execute(&self.pool)
        .await?;

        Ok(execution)
    }

    pub async fn get_execution_status(
        &self,
        execution_id: &str,
    ) -> Result<Option<ExecutionStatus>, DatabaseError> {
        let row = sqlx::query("SELECT * FROM test_executions WHERE id = ?")
            .bind(execution_id)
            .fetch_optional(&self.pool)
            .await?;

        if let Some(row) = row {
            let status_str: String = row.get("status");
            let status = match status_str.as_str() {
                "running" => ExecutionStatusType::Running,
                "completed" => ExecutionStatusType::Completed,
                "failed" => ExecutionStatusType::Failed,
                "cancelled" => ExecutionStatusType::Cancelled,
                _ => ExecutionStatusType::Failed,
            };

            let execution = ExecutionStatus {
                id: row.get("id"),
                test_case_id: row.get("test_case_id"),
                status,
                start_time: row.get("start_time"),
                end_time: row.get("end_time"),
                progress_percentage: row.get("progress_percentage"),
                current_step: row.get("current_step"),
                error_message: row.get("error_message"),
            };
            Ok(Some(execution))
        } else {
            Ok(None)
        }
    }

    pub async fn update_execution_status(
        &self,
        execution_id: &str,
        status: ExecutionStatusType,
        progress: Option<f32>,
        current_step: Option<String>,
        error_message: Option<String>,
    ) -> Result<(), DatabaseError> {
        let end_time = match status {
            ExecutionStatusType::Completed
            | ExecutionStatusType::Failed
            | ExecutionStatusType::Cancelled => Some(Utc::now()),
            _ => None,
        };

        sqlx::query(
            r#"
            UPDATE test_executions SET 
                status = ?, end_time = ?, progress_percentage = ?, 
                current_step = ?, error_message = ?
            WHERE id = ?
            "#,
        )
        .bind(status.to_string())
        .bind(end_time)
        .bind(progress.unwrap_or(0.0))
        .bind(current_step)
        .bind(error_message)
        .bind(execution_id)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    // Configuration operations
    pub async fn get_configuration(&self) -> Result<AppConfiguration, DatabaseError> {
        let rows = sqlx::query("SELECT key, value FROM configurations")
            .fetch_all(&self.pool)
            .await?;

        let mut config = AppConfiguration::default();

        for row in rows {
            let key: String = row.get("key");
            let value: String = row.get("value");

            match key.as_str() {
                "default_browser" => {
                    if let Ok(browser) = serde_json::from_str::<BrowserType>(&value) {
                        config.default_browser = browser;
                    }
                }
                "default_timeout_seconds" => {
                    if let Ok(timeout) = value.parse::<u32>() {
                        config.default_timeout_seconds = timeout;
                    }
                }
                "max_concurrent_executions" => {
                    if let Ok(max_concurrent) = value.parse::<u32>() {
                        config.max_concurrent_executions = max_concurrent;
                    }
                }
                "screenshot_on_failure" => {
                    if let Ok(screenshot) = value.parse::<bool>() {
                        config.screenshot_on_failure = screenshot;
                    }
                }
                _ => {}
            }
        }

        Ok(config)
    }

    pub async fn update_configuration(
        &self,
        config: AppConfiguration,
    ) -> Result<(), DatabaseError> {
        let configs = vec![
            (
                "default_browser",
                serde_json::to_string(&config.default_browser).unwrap(),
            ),
            (
                "default_timeout_seconds",
                config.default_timeout_seconds.to_string(),
            ),
            (
                "max_concurrent_executions",
                config.max_concurrent_executions.to_string(),
            ),
            (
                "screenshot_on_failure",
                config.screenshot_on_failure.to_string(),
            ),
        ];

        for (key, value) in configs {
            sqlx::query(
                r#"
                INSERT OR REPLACE INTO configurations (key, value, updated_at)
                VALUES (?, ?, ?)
                "#,
            )
            .bind(key)
            .bind(value)
            .bind(Utc::now())
            .execute(&self.pool)
            .await?;
        }

        Ok(())
    }

    // ========== 新增的数据库操作 ==========

    // 交互日志操作
    pub async fn create_interaction_log(
        &self,
        execution_id: &str,
        test_case_id: &str,
    ) -> Result<String, DatabaseError> {
        let log_id = Uuid::new_v4().to_string();
        let now = Utc::now();

        sqlx::query(
            r#"
            INSERT INTO interaction_logs (
                id, execution_id, action_type, action_data, timestamp, success
            ) VALUES (?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&log_id)
        .bind(execution_id)
        .bind("log_created")
        .bind(
            serde_json::json!({
                "test_case_id": test_case_id,
                "created_at": now
            })
            .to_string(),
        )
        .bind(now)
        .bind(true)
        .execute(&self.pool)
        .await?;

        Ok(log_id)
    }

    pub async fn add_action_to_log(
        &self,
        execution_id: &str,
        action_type: &str,
        action_data: &serde_json::Value,
        success: bool,
        error_message: Option<String>,
        screenshot_path: Option<String>,
    ) -> Result<String, DatabaseError> {
        let action_id = Uuid::new_v4().to_string();
        let now = Utc::now();

        sqlx::query(
            r#"
            INSERT INTO interaction_logs (
                id, execution_id, action_type, action_data, timestamp, 
                success, error_message, screenshot_path
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&action_id)
        .bind(execution_id)
        .bind(action_type)
        .bind(action_data.to_string())
        .bind(now)
        .bind(success)
        .bind(error_message)
        .bind(screenshot_path)
        .execute(&self.pool)
        .await?;

        Ok(action_id)
    }

    pub async fn get_interaction_logs(
        &self,
        execution_id: &str,
    ) -> Result<Vec<serde_json::Value>, DatabaseError> {
        let rows = sqlx::query(
            "SELECT * FROM interaction_logs WHERE execution_id = ? ORDER BY timestamp ASC",
        )
        .bind(execution_id)
        .fetch_all(&self.pool)
        .await?;

        let mut logs = Vec::new();
        for row in rows {
            let action_data: String = row.get("action_data");
            let parsed_data: serde_json::Value =
                serde_json::from_str(&action_data).unwrap_or_else(|_| serde_json::json!({}));

            let log_entry = serde_json::json!({
                "id": row.get::<String, _>("id"),
                "execution_id": row.get::<String, _>("execution_id"),
                "action_type": row.get::<String, _>("action_type"),
                "action_data": parsed_data,
                "timestamp": row.get::<chrono::DateTime<Utc>, _>("timestamp"),
                "success": row.get::<bool, _>("success"),
                "error_message": row.get::<Option<String>, _>("error_message"),
                "screenshot_path": row.get::<Option<String>, _>("screenshot_path")
            });
            logs.push(log_entry);
        }

        Ok(logs)
    }

    // 执行历史查询
    pub async fn get_execution_history(
        &self,
        test_case_id: Option<&str>,
        limit: Option<u32>,
    ) -> Result<Vec<ExecutionStatus>, DatabaseError> {
        let mut query = "SELECT * FROM test_executions".to_string();
        let mut conditions = Vec::new();

        if test_case_id.is_some() {
            conditions.push("test_case_id = ?");
        }

        if !conditions.is_empty() {
            query.push_str(" WHERE ");
            query.push_str(&conditions.join(" AND "));
        }

        query.push_str(" ORDER BY start_time DESC");

        if let Some(limit) = limit {
            query.push_str(&format!(" LIMIT {}", limit));
        }

        let mut sql_query = sqlx::query(&query);

        if let Some(test_case_id) = test_case_id {
            sql_query = sql_query.bind(test_case_id);
        }

        let rows = sql_query.fetch_all(&self.pool).await?;

        let mut executions = Vec::new();
        for row in rows {
            let status_str: String = row.get("status");
            let status = match status_str.as_str() {
                "running" => ExecutionStatusType::Running,
                "completed" => ExecutionStatusType::Completed,
                "failed" => ExecutionStatusType::Failed,
                "cancelled" => ExecutionStatusType::Cancelled,
                _ => ExecutionStatusType::Failed,
            };

            let execution = ExecutionStatus {
                id: row.get("id"),
                test_case_id: row.get("test_case_id"),
                status,
                start_time: row.get("start_time"),
                end_time: row.get("end_time"),
                progress_percentage: row.get("progress_percentage"),
                current_step: row.get("current_step"),
                error_message: row.get("error_message"),
            };
            executions.push(execution);
        }

        Ok(executions)
    }

    // 统计信息
    pub async fn get_test_statistics(&self) -> Result<serde_json::Value, DatabaseError> {
        // 获取测试用例总数
        let total_test_cases: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM test_cases")
            .fetch_one(&self.pool)
            .await?;

        // 获取执行总数
        let total_executions: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM test_executions")
            .fetch_one(&self.pool)
            .await?;

        // 获取成功执行数
        let successful_executions: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM test_executions WHERE status = 'completed'")
                .fetch_one(&self.pool)
                .await?;

        // 获取失败执行数
        let failed_executions: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM test_executions WHERE status = 'failed'")
                .fetch_one(&self.pool)
                .await?;

        // 计算成功率
        let success_rate = if total_executions > 0 {
            (successful_executions as f64 / total_executions as f64) * 100.0
        } else {
            0.0
        };

        // 获取最近的执行
        let recent_executions = self.get_execution_history(None, Some(10)).await?;

        Ok(serde_json::json!({
            "total_test_cases": total_test_cases,
            "total_executions": total_executions,
            "successful_executions": successful_executions,
            "failed_executions": failed_executions,
            "success_rate": success_rate,
            "recent_executions": recent_executions
        }))
    }

    // 清理操作
    pub async fn cleanup_old_executions(&self, days_old: u32) -> Result<u64, DatabaseError> {
        let cutoff_date = Utc::now() - chrono::Duration::days(days_old as i64);

        // 首先删除相关的交互日志
        let _logs_deleted = sqlx::query(
            r#"
            DELETE FROM interaction_logs 
            WHERE execution_id IN (
                SELECT id FROM test_executions 
                WHERE start_time < ?
            )
            "#,
        )
        .bind(cutoff_date)
        .execute(&self.pool)
        .await?;

        // 然后删除执行记录
        let executions_deleted = sqlx::query("DELETE FROM test_executions WHERE start_time < ?")
            .bind(cutoff_date)
            .execute(&self.pool)
            .await?;

        Ok(executions_deleted.rows_affected())
    }

    // 数据库健康检查
    pub async fn health_check(&self) -> Result<serde_json::Value, DatabaseError> {
        // 检查数据库连接
        let connection_ok = sqlx::query("SELECT 1").fetch_one(&self.pool).await.is_ok();

        // 检查表是否存在
        let tables_exist = sqlx::query(
            r#"
            SELECT COUNT(*) as count FROM sqlite_master 
            WHERE type='table' AND name IN ('test_cases', 'test_executions', 'interaction_logs', 'configurations')
            "#
        )
        .fetch_one(&self.pool)
        .await
        .map(|row| row.get::<i64, _>("count") == 4)
        .unwrap_or(false);

        // 获取数据库大小（近似）
        let db_size = sqlx::query_scalar::<_, i64>(
            "SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()",
        )
        .fetch_one(&self.pool)
        .await
        .unwrap_or(0);

        Ok(serde_json::json!({
            "connection_ok": connection_ok,
            "tables_exist": tables_exist,
            "database_size_bytes": db_size,
            "timestamp": Utc::now()
        }))
    }
}
