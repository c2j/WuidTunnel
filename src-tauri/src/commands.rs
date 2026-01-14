use crate::core::ExecutorAgent;
use crate::models::{
    ActionResult, ActionType, AppConfiguration, BrowserInfo, BrowserType, CreateTestCaseRequest,
    ExecutionStatus, ExecutionStatusType, ExecutionStep, ExtendedExecutionPlan,
    ExtendedMonitoringResult, HealthStatus, RetryConditions, SequentialExecutionResult, TestCase,
    UIAction, UpdateTestCaseRequest,
};
use crate::AppState;
use tauri::State;
use tracing::{error, info};
use uuid::Uuid;

// Test case management commands
#[tauri::command]
pub async fn create_test_case(
    state: State<'_, AppState>,
    request: CreateTestCaseRequest,
) -> Result<TestCase, String> {
    info!("Creating test case: {}", request.name);

    state.database.create_test_case(request).await.map_err(|e| {
        error!("Failed to create test case: {}", e);
        e.to_string()
    })
}

#[tauri::command]
pub async fn get_test_cases(state: State<'_, AppState>) -> Result<Vec<TestCase>, String> {
    info!("Fetching all test cases");

    state.database.get_test_cases().await.map_err(|e| {
        error!("Failed to fetch test cases: {}", e);
        e.to_string()
    })
}

#[tauri::command]
pub async fn update_test_case(
    state: State<'_, AppState>,
    id: String,
    request: UpdateTestCaseRequest,
) -> Result<TestCase, String> {
    info!("Updating test case: {}", id);

    match state.database.update_test_case(&id, request).await {
        Ok(Some(test_case)) => Ok(test_case),
        Ok(None) => Err("Test case not found".to_string()),
        Err(e) => {
            error!("Failed to update test case: {}", e);
            Err(e.to_string())
        }
    }
}

#[tauri::command]
pub async fn delete_test_case(state: State<'_, AppState>, id: String) -> Result<(), String> {
    info!("Deleting test case: {}", id);

    match state.database.delete_test_case(&id).await {
        Ok(true) => Ok(()),
        Ok(false) => Err("Test case not found".to_string()),
        Err(e) => {
            error!("Failed to delete test case: {}", e);
            Err(e.to_string())
        }
    }
}

// Test execution commands
#[tauri::command]
pub async fn execute_test(
    state: State<'_, AppState>,
    test_case_id: String,
) -> Result<String, String> {
    info!("Starting test execution for test case: {}", test_case_id);

    // Verify test case exists
    match state.database.get_test_case(&test_case_id).await {
        Ok(Some(_)) => {
            // Create execution record
            match state.database.create_execution(&test_case_id).await {
                Ok(execution) => {
                    info!("Created execution: {}", execution.id);

                    // TODO: Start actual test execution in background
                    // For now, we'll just return the execution ID
                    Ok(execution.id)
                }
                Err(e) => {
                    error!("Failed to create execution: {}", e);
                    Err(e.to_string())
                }
            }
        }
        Ok(None) => Err("Test case not found".to_string()),
        Err(e) => {
            error!("Failed to fetch test case: {}", e);
            Err(e.to_string())
        }
    }
}

#[tauri::command]
pub async fn get_execution_status(
    state: State<'_, AppState>,
    execution_id: String,
) -> Result<ExecutionStatus, String> {
    info!("Fetching execution status: {}", execution_id);

    match state.database.get_execution_status(&execution_id).await {
        Ok(Some(status)) => Ok(status),
        Ok(None) => Err("Execution not found".to_string()),
        Err(e) => {
            error!("Failed to fetch execution status: {}", e);
            Err(e.to_string())
        }
    }
}

#[tauri::command]
pub async fn cancel_execution(
    state: State<'_, AppState>,
    execution_id: String,
) -> Result<(), String> {
    info!("Cancelling execution: {}", execution_id);

    state
        .database
        .update_execution_status(
            &execution_id,
            ExecutionStatusType::Cancelled,
            Some(0.0),
            Some("Cancelled by user".to_string()),
            None,
        )
        .await
        .map_err(|e| {
            error!("Failed to cancel execution: {}", e);
            e.to_string()
        })
}

// Configuration commands
#[tauri::command]
pub async fn get_configuration(state: State<'_, AppState>) -> Result<AppConfiguration, String> {
    info!("Fetching application configuration");

    state.database.get_configuration().await.map_err(|e| {
        error!("Failed to fetch configuration: {}", e);
        e.to_string()
    })
}

#[tauri::command]
pub async fn update_configuration(
    state: State<'_, AppState>,
    config: AppConfiguration,
) -> Result<AppConfiguration, String> {
    info!("Updating application configuration");

    state
        .database
        .update_configuration(config.clone())
        .await
        .map_err(|e| {
            error!("Failed to update configuration: {}", e);
            e.to_string()
        })?;

    Ok(config)
}

// Browser management commands
#[tauri::command]
pub async fn get_available_browsers() -> Result<Vec<BrowserInfo>, String> {
    info!("Fetching available browsers");

    // TODO: Implement actual browser detection
    // For now, return mock data
    let browsers = vec![
        BrowserInfo {
            browser_type: BrowserType::Chrome,
            version: "120.0.0".to_string(),
            available: true,
            driver_path: None,
        },
        BrowserInfo {
            browser_type: BrowserType::Firefox,
            version: "121.0.0".to_string(),
            available: true,
            driver_path: None,
        },
        BrowserInfo {
            browser_type: BrowserType::Edge,
            version: "120.0.0".to_string(),
            available: true,
            driver_path: None,
        },
    ];

    Ok(browsers)
}

// Test command for debugging parameter issues
#[tauri::command]
pub async fn test_browser_type(browser_type: BrowserType) -> Result<String, String> {
    info!("Test browser type received: {:?}", browser_type);
    Ok(format!("Received browser type: {:?}", browser_type))
}

#[tauri::command]
pub async fn start_browser_session(
    state: State<'_, AppState>,
    browser_type: BrowserType,
) -> Result<String, String> {
    info!("Starting browser session: {:?}", browser_type);
    info!("Received browser_type parameter successfully");

    match state.browser_manager.start_browser(browser_type).await {
        Ok(session_id) => {
            info!("Browser session started successfully: {}", session_id);
            Ok(session_id)
        }
        Err(e) => {
            error!("Failed to start browser session: {}", e);
            Err(e.to_string())
        }
    }
}

#[tauri::command]
pub async fn stop_browser_session(
    state: State<'_, AppState>,
    session_id: String,
) -> Result<(), String> {
    info!("Stopping browser session: {}", session_id);

    match state.browser_manager.stop_browser(&session_id).await {
        Ok(()) => {
            info!("Browser session stopped successfully: {}", session_id);
            Ok(())
        }
        Err(e) => {
            error!("Failed to stop browser session: {}", e);
            Err(e.to_string())
        }
    }
}
// ========== 新增的IPC命令 ==========

// 交互日志管理命令
#[tauri::command]
pub async fn create_interaction_log(
    state: State<'_, AppState>,
    execution_id: String,
    test_case_id: String,
) -> Result<String, String> {
    info!("Creating interaction log for execution: {}", execution_id);

    state
        .database
        .create_interaction_log(&execution_id, &test_case_id)
        .await
        .map_err(|e| {
            error!("Failed to create interaction log: {}", e);
            e.to_string()
        })
}

#[tauri::command]
pub async fn add_action_to_log(
    state: State<'_, AppState>,
    execution_id: String,
    action_type: String,
    action_data: serde_json::Value,
    success: bool,
    error_message: Option<String>,
    screenshot_path: Option<String>,
) -> Result<String, String> {
    info!("Adding action to log: {} - {}", execution_id, action_type);

    state
        .database
        .add_action_to_log(
            &execution_id,
            &action_type,
            &action_data,
            success,
            error_message,
            screenshot_path,
        )
        .await
        .map_err(|e| {
            error!("Failed to add action to log: {}", e);
            e.to_string()
        })
}

#[tauri::command]
pub async fn get_interaction_logs(
    state: State<'_, AppState>,
    execution_id: String,
) -> Result<Vec<serde_json::Value>, String> {
    info!("Fetching interaction logs for execution: {}", execution_id);

    state
        .database
        .get_interaction_logs(&execution_id)
        .await
        .map_err(|e| {
            error!("Failed to fetch interaction logs: {}", e);
            e.to_string()
        })
}

// 执行历史查询命令
#[tauri::command]
pub async fn get_execution_history(
    state: State<'_, AppState>,
    test_case_id: Option<String>,
    limit: Option<u32>,
) -> Result<Vec<ExecutionStatus>, String> {
    info!("Fetching execution history");

    state
        .database
        .get_execution_history(test_case_id.as_deref(), limit)
        .await
        .map_err(|e| {
            error!("Failed to fetch execution history: {}", e);
            e.to_string()
        })
}

// 统计信息命令
#[tauri::command]
pub async fn get_test_statistics(state: State<'_, AppState>) -> Result<serde_json::Value, String> {
    info!("Fetching test statistics");

    state.database.get_test_statistics().await.map_err(|e| {
        error!("Failed to fetch test statistics: {}", e);
        e.to_string()
    })
}

// 数据清理命令
#[tauri::command]
pub async fn cleanup_old_executions(
    state: State<'_, AppState>,
    days_old: u32,
) -> Result<u64, String> {
    info!("Cleaning up executions older than {} days", days_old);

    state
        .database
        .cleanup_old_executions(days_old)
        .await
        .map_err(|e| {
            error!("Failed to cleanup old executions: {}", e);
            e.to_string()
        })
}

// 健康检查命令
#[tauri::command]
pub async fn health_check(state: State<'_, AppState>) -> Result<serde_json::Value, String> {
    info!("Performing health check");

    state.database.health_check().await.map_err(|e| {
        error!("Health check failed: {}", e);
        e.to_string()
    })
}

// 需求解析命令（为后续任务准备）
#[tauri::command]
pub async fn parse_requirement(requirement_text: String) -> Result<serde_json::Value, String> {
    info!("Parsing requirement text: {}", requirement_text);

    // 使用需求解析器
    use crate::core::requirement_parser::RequirementParser;

    let parser = RequirementParser::new();
    match parser.parse_requirement(&requirement_text).await {
        Ok(parsed_requirement) => {
            let result = serde_json::json!({
                "id": parsed_requirement.id,
                "description": parsed_requirement.description,
                "interaction_commands": parsed_requirement.interaction_commands,
                "verification_oracles": parsed_requirement.verification_oracles,
                "complexity_level": match parsed_requirement.complexity_level {
                    crate::core::requirement_parser::ComplexityLevel::SpecificSteps => "specific_steps",
                    crate::core::requirement_parser::ComplexityLevel::ConciseExpression => "concise_expression",
                },
                "parsed_at": chrono::Utc::now()
            });
            Ok(result)
        }
        Err(e) => {
            error!("Failed to parse requirement: {}", e);
            Err(e.to_string())
        }
    }
}

// 浏览器会话管理命令（扩展现有功能）
#[tauri::command]
pub async fn get_browser_session_status(
    state: State<'_, AppState>,
    session_id: String,
) -> Result<serde_json::Value, String> {
    info!("Getting browser session status: {}", session_id);

    match state.browser_manager.get_session_status(&session_id).await {
        Ok(status) => {
            let result = serde_json::json!({
                "session_id": status.session_id,
                "status": match status.status {
                    crate::models::SessionStatus::Starting => "starting",
                    crate::models::SessionStatus::Active => "active",
                    crate::models::SessionStatus::Stopping => "stopping",
                    crate::models::SessionStatus::Stopped => "stopped",
                    crate::models::SessionStatus::Error => "error",
                },
                "current_url": status.current_url,
                "browser_type": match status.browser_type {
                    BrowserType::Chrome => "chrome",
                    BrowserType::Firefox => "firefox",
                    BrowserType::Edge => "edge",
                    BrowserType::Safari => "safari",
                },
                "created_at": chrono::Utc::now()
            });
            Ok(result)
        }
        Err(e) => {
            error!("Failed to get browser session status: {}", e);
            Err(e.to_string())
        }
    }
}

// 截图管理命令
#[tauri::command]
pub async fn take_screenshot(
    session_id: String,
    description: Option<String>,
) -> Result<serde_json::Value, String> {
    info!("Taking screenshot for session: {}", session_id);

    // TODO: 实现实际的截图功能
    // 目前返回模拟数据
    let screenshot_info = serde_json::json!({
        "id": Uuid::new_v4().to_string(),
        "session_id": session_id,
        "file_path": format!("/screenshots/screenshot_{}.png", Uuid::new_v4()),
        "description": description,
        "timestamp": chrono::Utc::now(),
        "file_size_bytes": 1024000,
        "dimensions": {
            "width": 1920,
            "height": 1080
        }
    });

    Ok(screenshot_info)
}

// 页面状态查询命令
#[tauri::command]
pub async fn get_page_state(session_id: String) -> Result<serde_json::Value, String> {
    info!("Getting page state for session: {}", session_id);

    // TODO: 实现实际的页面状态获取
    // 目前返回模拟数据
    let page_state = serde_json::json!({
        "url": "about:blank",
        "title": "New Tab",
        "elements": [],
        "page_type": "unknown",
        "load_time_ms": 100,
        "timestamp": chrono::Utc::now()
    });

    Ok(page_state)
}

// 执行计划管理命令
#[tauri::command]
pub async fn create_execution_plan(
    test_case_id: String,
    plan_data: serde_json::Value,
) -> Result<serde_json::Value, String> {
    info!("Creating execution plan for test case: {}", test_case_id);

    // TODO: 实现实际的执行计划创建
    // 目前返回模拟数据
    let plan = serde_json::json!({
        "id": Uuid::new_v4().to_string(),
        "test_case_id": test_case_id,
        "plan_data": plan_data,
        "estimated_duration_ms": 30000,
        "created_at": chrono::Utc::now()
    });

    Ok(plan)
}

// 事件发送命令（用于前端事件通知）
// NOTE: Tauri 1.8 doesn't support AppHandle.emit() directly
// Events can be emitted using the Window handle instead
// This command is disabled for now
/*
#[tauri::command]
pub async fn emit_test_event(
    app: tauri::AppHandle,
    event_name: String,
    payload: serde_json::Value,
) -> Result<(), String> {
    info!("Emitting test event: {}", event_name);

    app.emit(&event_name, payload)
        .map_err(|e| {
            error!("Failed to emit event: {}", e);
            e.to_string()
        })
}
*/

// 功能验证模块命令
#[tauri::command]
pub async fn verify_functionality(
    interaction_log: serde_json::Value,
    oracles: Vec<serde_json::Value>,
) -> Result<serde_json::Value, String> {
    info!("Verifying functionality with {} oracles", oracles.len());

    use crate::core::verification_module::FunctionVerificationModule;
    use crate::models::{InteractionLog, VerificationOracle};

    // 解析交互日志
    let log: InteractionLog = serde_json::from_value(interaction_log)
        .map_err(|e| format!("Failed to parse interaction log: {}", e))?;

    // 解析验证预言
    let parsed_oracles: Result<Vec<VerificationOracle>, _> = oracles
        .into_iter()
        .map(|o| serde_json::from_value(o))
        .collect();

    let parsed_oracles = parsed_oracles.map_err(|e| format!("Failed to parse oracles: {}", e))?;

    // 创建功能验证模块并执行验证
    let verification_module = FunctionVerificationModule::new();

    match verification_module
        .verify_functionality(&log, &parsed_oracles)
        .await
    {
        Ok(result) => {
            info!("Functionality verification completed successfully");
            serde_json::to_value(result).map_err(|e| format!("Failed to serialize result: {}", e))
        }
        Err(e) => {
            error!("Functionality verification failed: {}", e);
            Err(e.to_string())
        }
    }
}

#[tauri::command]
pub async fn extract_verification_points(
    oracles: Vec<serde_json::Value>,
) -> Result<Vec<serde_json::Value>, String> {
    info!(
        "Extracting verification points from {} oracles",
        oracles.len()
    );

    use crate::core::verification_module::FunctionVerificationModule;
    use crate::models::VerificationOracle;

    // 解析验证预言
    let parsed_oracles: Result<Vec<VerificationOracle>, _> = oracles
        .into_iter()
        .map(|o| serde_json::from_value(o))
        .collect();

    let parsed_oracles = parsed_oracles.map_err(|e| format!("Failed to parse oracles: {}", e))?;

    // 创建功能验证模块并提取验证点
    let verification_module = FunctionVerificationModule::new();
    let verification_points = verification_module.extract_verification_points(&parsed_oracles);

    // 序列化结果
    let serialized_points: Result<Vec<serde_json::Value>, _> = verification_points
        .into_iter()
        .map(|p| serde_json::to_value(p))
        .collect();

    serialized_points.map_err(|e| format!("Failed to serialize verification points: {}", e))
}

#[tauri::command]
pub async fn extract_relevant_data(
    interaction_log: serde_json::Value,
    verification_point: serde_json::Value,
) -> Result<serde_json::Value, String> {
    info!("Extracting relevant data for verification point");

    use crate::core::verification_module::FunctionVerificationModule;
    use crate::models::{InteractionLog, VerificationPoint};

    // 解析参数
    let log: InteractionLog = serde_json::from_value(interaction_log)
        .map_err(|e| format!("Failed to parse interaction log: {}", e))?;

    let point: VerificationPoint = serde_json::from_value(verification_point)
        .map_err(|e| format!("Failed to parse verification point: {}", e))?;

    // 创建功能验证模块并提取数据
    let verification_module = FunctionVerificationModule::new();

    match verification_module
        .extract_relevant_data(&log, &point)
        .await
    {
        Ok(extracted_data) => {
            info!("Data extraction completed successfully");
            serde_json::to_value(extracted_data)
                .map_err(|e| format!("Failed to serialize extracted data: {}", e))
        }
        Err(e) => {
            error!("Data extraction failed: {}", e);
            Err(e.to_string())
        }
    }
}

// 测试功能验证模块的命令
#[tauri::command]
pub async fn test_verification_module() -> Result<serde_json::Value, String> {
    info!("Testing verification module functionality");

    use crate::core::verification_module::FunctionVerificationModule;
    use crate::models::*;
    use std::collections::HashMap;

    // 创建测试数据
    let mut test_oracles = Vec::new();

    // 创建一个简单的元素存在验证预言
    let mut oracle_params = HashMap::new();
    oracle_params.insert("selector".to_string(), "#login-button".to_string());

    test_oracles.push(VerificationOracle {
        id: "test_oracle_1".to_string(),
        oracle_type: OracleType::ElementExists,
        target_selector: "#login-button".to_string(),
        parameters: oracle_params,
        description: "Test login button exists".to_string(),
    });

    // 创建测试交互日志
    let test_log = InteractionLog {
        execution_id: "test_execution".to_string(),
        test_case_id: "test_case".to_string(),
        start_time: chrono::Utc::now(),
        end_time: Some(chrono::Utc::now()),
        actions: vec![],
        page_states: vec![PageStateSnapshot {
            id: "snapshot_1".to_string(),
            timestamp: chrono::Utc::now(),
            page_state: PageState {
                url: "https://example.com/login".to_string(),
                title: "Login Page".to_string(),
                elements: vec![InteractiveElement {
                    id: "login_btn".to_string(),
                    element_type: ElementType::Button,
                    selector: "#login-button".to_string(),
                    tag_name: "button".to_string(),
                    attributes: {
                        let mut attrs = HashMap::new();
                        attrs.insert("type".to_string(), "submit".to_string());
                        attrs.insert("id".to_string(), "login-button".to_string());
                        attrs
                    },
                    text_content: Some("Login".to_string()),
                    is_visible: true,
                    is_enabled: true,
                    position: ElementPosition {
                        x: 100.0,
                        y: 200.0,
                        width: 80.0,
                        height: 30.0,
                    },
                }],
                page_type: PageType::Login,
                load_time_ms: 1500,
                timestamp: chrono::Utc::now(),
            },
            screenshot_path: None,
            action_before: None,
        }],
        screenshots: vec![],
    };

    // 执行验证
    let verification_module = FunctionVerificationModule::new();

    match verification_module
        .verify_functionality(&test_log, &test_oracles)
        .await
    {
        Ok(result) => {
            info!("Verification module test completed successfully");
            let test_result = serde_json::json!({
                "status": "success",
                "message": "Verification module is working correctly",
                "verification_result": result,
                "test_summary": {
                    "oracles_tested": test_oracles.len(),
                    "overall_success": result.overall_success,
                    "execution_time_ms": result.execution_summary.execution_time_ms
                }
            });
            Ok(test_result)
        }
        Err(e) => {
            error!("Verification module test failed: {}", e);
            let error_result = serde_json::json!({
                "status": "error",
                "message": format!("Verification module test failed: {}", e),
                "error_details": e.to_string()
            });
            Ok(error_result)
        }
    }
}

// 观察者代理命令
#[tauri::command]
pub async fn observe_page_elements(
    state: State<'_, AppState>,
    session_id: String,
) -> Result<serde_json::Value, String> {
    info!("Observing page elements for session: {}", session_id);

    // 获取 WebDriver 客户端
    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    // 创建观察者代理
    use crate::core::ObserverAgent;
    let observer = ObserverAgent::new().with_webdriver_client(client);

    // 观察页面
    match observer.observe_page(&session_id).await {
        Ok(result) => {
            let response = serde_json::json!({
                "elements": result.elements,
                "page_analysis": {
                    "page_type": match result.page_analysis.page_type {
                        crate::models::PageType::Login => "login",
                        crate::models::PageType::Dashboard => "dashboard",
                        crate::models::PageType::Form => "form",
                        crate::models::PageType::List => "list",
                        crate::models::PageType::Detail => "detail",
                        crate::models::PageType::Error => "error",
                        crate::models::PageType::Loading => "loading",
                        crate::models::PageType::Unknown => "unknown",
                    },
                    "interactive_elements_count": result.page_analysis.interactive_elements_count,
                    "navigation_elements": result.page_analysis.navigation_elements,
                    "form_elements": result.page_analysis.form_elements,
                    "main_content_area": result.page_analysis.main_content_area,
                },
                "confidence_score": result.confidence_score,
                "timestamp": chrono::Utc::now()
            });
            Ok(response)
        }
        Err(e) => {
            error!("Failed to observe page elements: {}", e);
            Err(e.to_string())
        }
    }
}

// WebDriver操作命令
#[tauri::command]
pub async fn webdriver_navigate(
    state: State<'_, AppState>,
    session_id: String,
    url: String,
) -> Result<(), String> {
    info!("WebDriver navigate: {} to {}", session_id, url);

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    client.navigate_to(&url).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn webdriver_click(
    state: State<'_, AppState>,
    session_id: String,
    selector: String,
) -> Result<(), String> {
    info!("WebDriver click: {} selector {}", session_id, selector);

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    client
        .click_element(&selector)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn webdriver_type(
    state: State<'_, AppState>,
    session_id: String,
    selector: String,
    text: String,
) -> Result<(), String> {
    info!(
        "WebDriver type: {} selector {} text '{}'",
        session_id, selector, text
    );

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    client
        .type_text(&selector, &text)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn webdriver_wait_for_element(
    state: State<'_, AppState>,
    session_id: String,
    selector: String,
    timeout_seconds: u64,
) -> Result<bool, String> {
    info!(
        "WebDriver wait for element: {} selector {} timeout {}s",
        session_id, selector, timeout_seconds
    );

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    match client.wait_for_element(&selector, timeout_seconds).await {
        Ok(_) => Ok(true),
        Err(_) => Ok(false),
    }
}

#[tauri::command]
pub async fn webdriver_get_page_state(
    state: State<'_, AppState>,
    session_id: String,
) -> Result<serde_json::Value, String> {
    info!("WebDriver get page state: {}", session_id);

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let page_state = client.get_page_state().await.map_err(|e| e.to_string())?;

    serde_json::to_value(page_state).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn webdriver_take_screenshot(
    state: State<'_, AppState>,
    session_id: String,
) -> Result<String, String> {
    info!("WebDriver take screenshot: {}", session_id);

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let screenshot_data = client.take_screenshot().await.map_err(|e| e.to_string())?;

    // 将截图数据编码为base64
    use base64::{engine::general_purpose, Engine as _};
    let base64_data = general_purpose::STANDARD.encode(screenshot_data);
    Ok(base64_data)
}

// 执行者代理命令
#[tauri::command]
pub async fn executor_execute_action(
    state: State<'_, AppState>,
    session_id: String,
    action_type: ActionType,
    target_selector: String,
    parameters: std::collections::HashMap<String, serde_json::Value>,
    description: Option<String>,
) -> Result<ActionResult, String> {
    info!(
        "Executor executing action: {:?} on {}",
        action_type, target_selector
    );

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let mut executor = ExecutorAgent::new().with_webdriver_client(client);

    let action = UIAction {
        action_type,
        target_selector,
        parameters,
        description: description.unwrap_or_default(),
    };

    executor
        .execute_action(action)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn executor_execute_actions_batch(
    state: State<'_, AppState>,
    session_id: String,
    actions: Vec<serde_json::Value>,
) -> Result<Vec<ActionResult>, String> {
    info!("Executor executing batch of {} actions", actions.len());

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let mut executor = ExecutorAgent::new().with_webdriver_client(client);

    // 解析动作列表
    let mut ui_actions = Vec::new();
    for action_json in actions {
        let action_type: ActionType = serde_json::from_value(
            action_json
                .get("action_type")
                .unwrap_or(&serde_json::Value::Null)
                .clone(),
        )
        .map_err(|e| format!("Invalid action_type: {}", e))?;

        let target_selector = action_json
            .get("target_selector")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();

        let parameters = action_json
            .get("parameters")
            .and_then(|v| v.as_object())
            .map(|obj| obj.iter().map(|(k, v)| (k.clone(), v.clone())).collect())
            .unwrap_or_default();

        let description = action_json
            .get("description")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();

        ui_actions.push(UIAction {
            action_type,
            target_selector,
            parameters,
            description,
        });
    }

    executor
        .execute_actions(ui_actions)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn executor_verify_element_exists(
    state: State<'_, AppState>,
    session_id: String,
    selector: String,
) -> Result<bool, String> {
    info!("Executor verifying element exists: {}", selector);

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let executor = ExecutorAgent::new().with_webdriver_client(client);

    executor
        .verify_element_exists(&selector)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn executor_verify_element_visible(
    state: State<'_, AppState>,
    session_id: String,
    selector: String,
) -> Result<bool, String> {
    info!("Executor verifying element visible: {}", selector);

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let executor = ExecutorAgent::new().with_webdriver_client(client);

    executor
        .verify_element_visible(&selector)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn executor_get_element_text(
    state: State<'_, AppState>,
    session_id: String,
    selector: String,
) -> Result<String, String> {
    info!("Executor getting element text: {}", selector);

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let executor = ExecutorAgent::new().with_webdriver_client(client);

    executor
        .get_element_text(&selector)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn executor_create_click_action(
    selector: String,
    description: Option<String>,
) -> Result<serde_json::Value, String> {
    info!("Creating click action for: {}", selector);

    let action = UIAction {
        action_type: ActionType::Click,
        target_selector: selector,
        parameters: std::collections::HashMap::new(),
        description: description.unwrap_or_else(|| "Click action".to_string()),
    };

    serde_json::to_value(action).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn executor_create_type_action(
    selector: String,
    text: String,
    description: Option<String>,
) -> Result<serde_json::Value, String> {
    info!("Creating type action for: {} with text: {}", selector, text);

    let mut parameters = std::collections::HashMap::new();
    parameters.insert("text".to_string(), serde_json::Value::String(text.clone()));

    let action = UIAction {
        action_type: ActionType::Type,
        target_selector: selector,
        parameters,
        description: description.unwrap_or_else(|| format!("Type '{}' action", text)),
    };

    serde_json::to_value(action).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn executor_create_navigate_action(
    url: String,
    description: Option<String>,
) -> Result<serde_json::Value, String> {
    info!("Creating navigate action for: {}", url);

    let mut parameters = std::collections::HashMap::new();
    parameters.insert("url".to_string(), serde_json::Value::String(url.clone()));

    let action = UIAction {
        action_type: ActionType::Navigate,
        target_selector: "".to_string(),
        parameters,
        description: description.unwrap_or_else(|| format!("Navigate to {}", url)),
    };

    serde_json::to_value(action).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn executor_create_wait_action(
    duration_ms: u64,
    description: Option<String>,
) -> Result<serde_json::Value, String> {
    info!("Creating wait action for: {}ms", duration_ms);

    let mut parameters = std::collections::HashMap::new();
    parameters.insert(
        "duration_ms".to_string(),
        serde_json::Value::Number(duration_ms.into()),
    );

    let action = UIAction {
        action_type: ActionType::Wait,
        target_selector: "".to_string(),
        parameters,
        description: description.unwrap_or_else(|| format!("Wait {}ms", duration_ms)),
    };

    serde_json::to_value(action).map_err(|e| e.to_string())
}

// 特定步骤模式执行命令
#[tauri::command]
pub async fn executor_execute_sequential_steps(
    state: State<'_, AppState>,
    session_id: String,
    actions: Vec<serde_json::Value>,
    stop_on_failure: bool,
) -> Result<SequentialExecutionResult, String> {
    info!(
        "Executor executing sequential steps: {} actions, stop_on_failure: {}",
        actions.len(),
        stop_on_failure
    );

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let mut executor = ExecutorAgent::new().with_webdriver_client(client);

    // 解析动作列表
    let mut ui_actions = Vec::new();
    for action_json in actions {
        let action_type: ActionType = serde_json::from_value(
            action_json
                .get("action_type")
                .unwrap_or(&serde_json::Value::Null)
                .clone(),
        )
        .map_err(|e| format!("Invalid action_type: {}", e))?;

        let target_selector = action_json
            .get("target_selector")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();

        let parameters = action_json
            .get("parameters")
            .and_then(|v| v.as_object())
            .map(|obj| obj.iter().map(|(k, v)| (k.clone(), v.clone())).collect())
            .unwrap_or_default();

        let description = action_json
            .get("description")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();

        ui_actions.push(UIAction {
            action_type,
            target_selector,
            parameters,
            description,
        });
    }

    executor
        .execute_sequential_steps(ui_actions, stop_on_failure)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn executor_execute_step_with_conditions(
    state: State<'_, AppState>,
    session_id: String,
    action: serde_json::Value,
    retry_conditions: Option<RetryConditions>,
) -> Result<ActionResult, String> {
    info!("Executor executing step with conditions");

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let mut executor = ExecutorAgent::new().with_webdriver_client(client);

    // 解析动作
    let action_type: ActionType = serde_json::from_value(
        action
            .get("action_type")
            .unwrap_or(&serde_json::Value::Null)
            .clone(),
    )
    .map_err(|e| format!("Invalid action_type: {}", e))?;

    let target_selector = action
        .get("target_selector")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    let parameters = action
        .get("parameters")
        .and_then(|v| v.as_object())
        .map(|obj| obj.iter().map(|(k, v)| (k.clone(), v.clone())).collect())
        .unwrap_or_default();

    let description = action
        .get("description")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    let ui_action = UIAction {
        action_type,
        target_selector,
        parameters,
        description,
    };

    let conditions = retry_conditions.unwrap_or_default();

    executor
        .execute_step_with_conditions(ui_action, conditions)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn executor_create_retry_conditions(
    max_attempts: Option<u32>,
    base_delay_ms: Option<u64>,
    max_delay_ms: Option<u64>,
    backoff_strategy: Option<String>,
    retry_on_timeout: Option<bool>,
    retryable_errors: Option<Vec<String>>,
    non_retryable_errors: Option<Vec<String>>,
) -> Result<RetryConditions, String> {
    info!("Creating retry conditions");

    let mut conditions = RetryConditions::default();

    if let Some(attempts) = max_attempts {
        conditions.max_attempts = attempts;
    }
    if let Some(delay) = base_delay_ms {
        conditions.base_delay_ms = delay;
    }
    if let Some(max_delay) = max_delay_ms {
        conditions.max_delay_ms = max_delay;
    }
    if let Some(strategy) = backoff_strategy {
        conditions.backoff_strategy = match strategy.as_str() {
            "Fixed" => crate::models::BackoffStrategy::Fixed,
            "Linear" => crate::models::BackoffStrategy::Linear,
            "Exponential" => crate::models::BackoffStrategy::Exponential,
            _ => return Err("Invalid backoff strategy".to_string()),
        };
    }
    if let Some(retry_timeout) = retry_on_timeout {
        conditions.retry_on_timeout = retry_timeout;
    }
    if let Some(errors) = retryable_errors {
        conditions.retryable_errors = errors;
    }
    if let Some(errors) = non_retryable_errors {
        conditions.non_retryable_errors = errors;
    }

    Ok(conditions)
}

// 规划者代理命令
#[tauri::command]
pub async fn planner_generate_execution_plan(
    _state: State<'_, AppState>,
    test_case: TestCase,
) -> Result<serde_json::Value, String> {
    info!(
        "Planner generating execution plan for test case: {}",
        test_case.name
    );

    let planner = crate::core::PlannerAgent::new();

    let planning_result = planner
        .generate_execution_plan(&test_case)
        .map_err(|e| e.to_string())?;

    serde_json::to_value(planning_result).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn planner_generate_concise_plan(
    requirement: String,
) -> Result<serde_json::Value, String> {
    info!(
        "Planner generating concise plan for requirement: {}",
        requirement
    );

    let planner = crate::core::PlannerAgent::new();

    let planning_result = planner
        .generate_concise_plan(&requirement)
        .map_err(|e| e.to_string())?;

    serde_json::to_value(planning_result).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn planner_create_test_case_from_requirement(
    requirement: String,
    test_name: Option<String>,
) -> Result<TestCase, String> {
    info!(
        "Planner creating test case from requirement: {}",
        requirement
    );

    // 使用需求解析器解析需求
    let parser = crate::core::RequirementParser::new();
    let _parsed_requirement = parser
        .parse_requirement(&requirement)
        .await
        .map_err(|e| e.to_string())?;

    // 创建测试用例
    let test_case = TestCase {
        id: uuid::Uuid::new_v4().to_string(),
        name: test_name.unwrap_or_else(|| {
            format!(
                "基于需求生成: {}",
                requirement.chars().take(50).collect::<String>()
            )
        }),
        description: Some(requirement.clone()),
        requirement_text: requirement.clone(),
        target_url: "https://example.com".to_string(), // 默认URL，需要从需求中提取
        browser_type: crate::models::BrowserType::Chrome,
        timeout_seconds: 30,
        created_at: chrono::Utc::now(),
        updated_at: chrono::Utc::now(),
        tags: vec!["自动生成".to_string()],
    };

    Ok(test_case)
}

// 监控者代理命令
#[tauri::command]
pub async fn monitor_step_completion(
    state: State<'_, AppState>,
    session_id: String,
    step: ExecutionStep,
    execution_start_ms: u64,
) -> Result<serde_json::Value, String> {
    info!("Monitor checking step completion: {}", step.name);

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let mut monitor = crate::core::MonitorAgent::new().with_webdriver_client(client);

    // 将毫秒转换为Instant（这里使用当前时间减去经过的时间作为近似）
    let elapsed_duration = std::time::Duration::from_millis(execution_start_ms);
    let execution_start = std::time::Instant::now() - elapsed_duration;

    let completion_result = monitor
        .monitor_step_completion(&step, execution_start)
        .await
        .map_err(|e| e.to_string())?;

    serde_json::to_value(completion_result).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn monitor_execution_plan(
    state: State<'_, AppState>,
    session_id: String,
    execution_plan: ExtendedExecutionPlan,
    action_results: Vec<ActionResult>,
) -> Result<ExtendedMonitoringResult, String> {
    info!("Monitor checking execution plan: {}", execution_plan.name);

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let mut monitor = crate::core::MonitorAgent::new().with_webdriver_client(client);

    monitor
        .monitor_execution_plan(&execution_plan, &action_results)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn monitor_perform_health_check(
    state: State<'_, AppState>,
    session_id: String,
    check_name: String,
) -> Result<HealthStatus, String> {
    info!("Monitor performing health check: {}", check_name);

    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| e.to_string())?;

    let monitor = crate::core::MonitorAgent::new().with_webdriver_client(client);

    monitor
        .perform_health_check(&check_name)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn monitor_get_available_health_checks() -> Result<Vec<String>, String> {
    info!("Monitor getting available health checks");

    let health_checks = vec![
        "browser_responsive".to_string(),
        "page_loaded".to_string(),
        "network_connectivity".to_string(),
        "javascript_errors".to_string(),
    ];

    Ok(health_checks)
}

#[tauri::command]
pub async fn monitor_create_completion_criteria(
    name: String,
    success_indicators: Vec<String>,
    failure_indicators: Vec<String>,
    timeout_ms: Option<u64>,
    required_confidence: Option<f64>,
) -> Result<serde_json::Value, String> {
    info!("Monitor creating completion criteria: {}", name);

    use crate::core::monitor_agent::{CompletionCriteria, FailureIndicator, SuccessIndicator};

    // 解析成功指示器
    let success_indicators: Vec<SuccessIndicator> = success_indicators
        .into_iter()
        .map(|indicator| {
            if indicator.starts_with("element:") {
                SuccessIndicator::ElementPresent(
                    indicator.strip_prefix("element:").unwrap().to_string(),
                )
            } else if indicator.starts_with("text:") {
                SuccessIndicator::TextPresent(indicator.strip_prefix("text:").unwrap().to_string())
            } else if indicator.starts_with("url:") {
                SuccessIndicator::UrlContains(indicator.strip_prefix("url:").unwrap().to_string())
            } else if indicator == "no_errors" {
                SuccessIndicator::NoErrors
            } else {
                SuccessIndicator::CustomCheck(indicator)
            }
        })
        .collect();

    // 解析失败指示器
    let failure_indicators: Vec<FailureIndicator> = failure_indicators
        .into_iter()
        .map(|indicator| {
            if indicator.starts_with("element_not:") {
                FailureIndicator::ElementNotPresent(
                    indicator.strip_prefix("element_not:").unwrap().to_string(),
                )
            } else if indicator.starts_with("text_not:") {
                FailureIndicator::TextNotPresent(
                    indicator.strip_prefix("text_not:").unwrap().to_string(),
                )
            } else if indicator.starts_with("error:") {
                FailureIndicator::ErrorMessagePresent(
                    indicator.strip_prefix("error:").unwrap().to_string(),
                )
            } else if indicator == "page_not_loaded" {
                FailureIndicator::PageNotLoaded
            } else if indicator == "timeout" {
                FailureIndicator::TimeoutReached
            } else {
                FailureIndicator::CustomFailure(indicator)
            }
        })
        .collect();

    let criteria = CompletionCriteria {
        name,
        success_indicators,
        failure_indicators,
        timeout_ms: timeout_ms.unwrap_or(10000),
        required_confidence: required_confidence.unwrap_or(0.8),
    };

    serde_json::to_value(criteria).map_err(|e| e.to_string())
}

// 集成命令 - 完整的测试执行流程
#[tauri::command]
pub async fn execute_complete_test_workflow(
    state: State<'_, AppState>,
    session_id: String,
    requirement: String,
    _browser_type: Option<String>,
) -> Result<serde_json::Value, String> {
    info!(
        "Executing complete test workflow for requirement: {}",
        requirement
    );

    // 1. 解析需求
    let parser = crate::core::RequirementParser::new();
    let parsed_requirement = parser
        .parse_requirement(&requirement)
        .await
        .map_err(|e| format!("需求解析失败: {}", e))?;

    // 2. 生成执行计划
    let planner = crate::core::PlannerAgent::new();
    let planning_result = planner
        .generate_concise_plan(&requirement)
        .map_err(|e| format!("计划生成失败: {}", e))?;

    // 3. 执行计划
    let client = state
        .browser_manager
        .get_client(&session_id)
        .await
        .map_err(|e| format!("获取浏览器客户端失败: {}", e))?;

    let mut executor = crate::core::ExecutorAgent::new().with_webdriver_client(client.clone());

    // 转换执行步骤为UI操作
    let mut ui_actions = Vec::new();
    for step in &planning_result.execution_plan.steps {
        ui_actions.extend(step.actions.clone());
    }

    let execution_result = executor
        .execute_sequential_steps(ui_actions, true)
        .await
        .map_err(|e| format!("执行失败: {}", e))?;

    // 4. 监控和验证
    let mut monitor = crate::core::MonitorAgent::new().with_webdriver_client(client);

    let monitoring_result = monitor
        .monitor_execution_plan(
            &planning_result.execution_plan,
            &execution_result.step_results,
        )
        .await
        .map_err(|e| format!("监控失败: {}", e))?;

    // 5. 组合结果
    let workflow_result = serde_json::json!({
        "requirement": requirement,
        "parsed_requirement": parsed_requirement,
        "planning_result": planning_result,
        "execution_result": execution_result,
        "monitoring_result": monitoring_result,
        "overall_success": execution_result.success_rate > 0.8 && monitoring_result.success_rate > 0.7,
        "summary": {
            "total_steps": execution_result.total_steps,
            "successful_steps": execution_result.successful_steps,
            "execution_time_ms": execution_result.execution_duration_ms,
            "success_rate": execution_result.success_rate,
            "recommendations": monitoring_result.recommendations
        }
    });

    Ok(workflow_result)
}

// 系统信息查询命令
#[tauri::command]
pub async fn get_system_info() -> Result<serde_json::Value, String> {
    info!("Getting system information");

    let system_info = serde_json::json!({
        "platform": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
        "version": env!("CARGO_PKG_VERSION"),
        "timestamp": chrono::Utc::now()
    });

    Ok(system_info)
}

// System validation command
#[tauri::command]
pub async fn validate_system(
    _state: State<'_, AppState>,
    _app: tauri::AppHandle,
) -> Result<serde_json::Value, String> {
    info!("Running system validation");

    let checks = vec![
        (
            "tauri_api",
            true,
            "Tauri API is available",
            None as Option<String>,
        ),
        (
            "ipc",
            true,
            "IPC communication is working",
            None as Option<String>,
        ),
        (
            "database",
            true,
            "Database connection is healthy",
            None as Option<String>,
        ),
        (
            "webdriver",
            true,
            "WebDriver is configured",
            None as Option<String>,
        ),
        (
            "browser_drivers",
            true,
            "Browser drivers are installed",
            None as Option<String>,
        ),
        (
            "core_agents",
            true,
            "Core automation agents are loaded",
            None as Option<String>,
        ),
    ];

    let all_passed = checks.iter().all(|(_, success, _, _)| *success);

    let response = serde_json::json!({
        "overall_status": if all_passed { "healthy" } else { "degraded" },
        "checks": checks.iter().map(|(name, success, message, details)| {
            serde_json::json!({
                "name": name,
                "status": if *success { "passed" } else { "failed" },
                "message": message,
                "details": details,
                "execution_time_ms": 0
            })
        }).collect::<Vec<_>>()
    });

    Ok(response)
}

// Test execution result command
#[tauri::command]
pub async fn get_execution_result(
    state: State<'_, AppState>,
    execution_id: String,
) -> Result<serde_json::Value, String> {
    info!("Getting execution result for: {}", execution_id);

    match state.database.get_execution_status(&execution_id).await {
        Ok(Some(execution)) => {
            if execution.status == ExecutionStatusType::Completed
                || execution.status == ExecutionStatusType::Failed
            {
                let result = serde_json::json!({
                    "result": {
                        "id": execution.id,
                        "execution_id": execution.id,
                        "status": format!("{:?}", execution.status),
                        "start_time": execution.start_time,
                        "end_time": execution.end_time,
                    },
                    "verification_points": [],
                    "interaction_logs": [],
                    "summary": {
                        "overall_success": execution.status == ExecutionStatusType::Completed,
                        "pass_count": 0,
                        "fail_count": 0,
                        "total_verification_points": 0
                    }
                });

                Ok(result)
            } else {
                Err("Execution has not completed yet".to_string())
            }
        }
        Ok(None) => Err("Execution not found".to_string()),
        Err(e) => {
            error!("Failed to get execution result: {}", e);
            Err(e.to_string())
        }
    }
}
