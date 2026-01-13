// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod core;
mod database;
mod error;
mod models;

use commands::*;
use database::Database;
use core::BrowserManager;
use std::sync::Arc;
use tracing::{info, Level};
use tracing_subscriber;

// Application state that will be shared across all Tauri commands
#[derive(Debug)]
pub struct AppState {
    pub database: Arc<Database>,
    pub browser_manager: Arc<BrowserManager>,
}

#[tokio::main]
async fn main() {
    // Initialize tracing
    tracing_subscriber::fmt()
        .with_max_level(Level::INFO)
        .init();

    info!("Starting WuidTunnel application");

    // Initialize database
    let database = Arc::new(
        Database::new("data/wuid_tunnel.db")
            .await
            .expect("Failed to initialize database"),
    );

    // Initialize migrations
    database
        .migrate()
        .await
        .expect("Failed to run database migrations");

    // Initialize browser manager
    let browser_manager = Arc::new(BrowserManager::new());

    let app_state = AppState { 
        database,
        browser_manager,
    };

    tauri::Builder::default()
        .manage(app_state)
        .invoke_handler(tauri::generate_handler![
            create_test_case,
            get_test_cases,
            update_test_case,
            delete_test_case,
            execute_test,
            get_execution_status,
            cancel_execution,
            get_configuration,
            update_configuration,
            get_available_browsers,
            test_browser_type,
            start_browser_session,
            stop_browser_session,
            // 新增的命令
            create_interaction_log,
            add_action_to_log,
            get_interaction_logs,
            get_execution_history,
            get_test_statistics,
            cleanup_old_executions,
            health_check,
            parse_requirement,
            get_browser_session_status,
            take_screenshot,
            get_page_state,
            create_execution_plan,
            emit_test_event,
            get_system_info,
            // 功能验证模块命令
            verify_functionality,
            extract_verification_points,
            extract_relevant_data,
            test_verification_module,
            // 观察者代理命令
            observe_page_elements,
            // WebDriver操作命令
            webdriver_navigate,
            webdriver_click,
            webdriver_type,
            webdriver_wait_for_element,
            webdriver_get_page_state,
            webdriver_take_screenshot,
            // 执行者代理命令
            executor_execute_action,
            executor_execute_actions_batch,
            executor_verify_element_exists,
            executor_verify_element_visible,
            executor_get_element_text,
            executor_create_click_action,
            executor_create_type_action,
            executor_create_navigate_action,
            executor_create_wait_action,
            // 特定步骤模式执行命令
            executor_execute_sequential_steps,
            executor_execute_step_with_conditions,
            executor_create_retry_conditions,
            // 规划者代理命令
            planner_generate_execution_plan,
            planner_generate_concise_plan,
            planner_create_test_case_from_requirement,
            // 监控者代理命令
            monitor_step_completion,
            monitor_execution_plan,
            monitor_perform_health_check,
            monitor_get_available_health_checks,
            monitor_create_completion_criteria,
            // 集成命令
            execute_complete_test_workflow
        ])
        .setup(|_app| {
            info!("WuidTunnel application setup completed");
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}