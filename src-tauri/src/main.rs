#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod core;
mod database;
mod error;
mod models;

use std::sync::Arc;
use tauri::Manager;
use tracing::{info, Level};
use tracing_subscriber;

#[tokio::main]
async fn main() {
    // Initialize tracing
    tracing_subscriber::fmt().with_max_level(Level::INFO).init();

    info!("Starting WuidTunnel application");

    // Initialize app state
    let app_state = {
        // Create data directory if it doesn't exist
        std::fs::create_dir_all("data").ok();

        let db = database::Database::new("../data/wuid_tunnel.db")
            .await
            .expect("Failed to initialize database");

        // Run database migrations to create all tables
        db.migrate()
            .await
            .expect("Failed to run database migrations");

        let browser_manager = Arc::new(core::browser_manager::BrowserManager::new());

        AppState {
            database: Arc::new(db),
            browser_manager,
        }
    };

    tauri::Builder::default()
        .manage(app_state)
        .invoke_handler(tauri::generate_handler![
            commands::create_test_case,
            commands::get_test_cases,
            commands::update_test_case,
            commands::delete_test_case,
            commands::execute_test,
            commands::get_execution_status,
            commands::cancel_execution,
            commands::get_execution_result,
            commands::get_configuration,
            commands::update_configuration,
            commands::get_available_browsers,
            commands::start_browser_session,
            commands::stop_browser_session,
            commands::health_check,
            commands::validate_system,
            commands::get_system_info,
        ])
        .setup(|app| {
            #[cfg(debug_assertions)]
            {
                let window = app.get_window("main").unwrap();
                window.open_devtools();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

struct AppState {
    database: Arc<database::Database>,
    browser_manager: Arc<core::browser_manager::BrowserManager>,
}
