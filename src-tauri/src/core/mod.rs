// Core modules for WuidTunnel
// This module will contain the main business logic components

pub mod browser_manager;
pub mod executor_agent;
pub mod monitor_agent;
pub mod observer_agent;
pub mod planner_agent;
pub mod requirement_parser;
pub mod verification_module;
pub mod webdriver_client;

// Re-export main types for convenience
pub use browser_manager::BrowserManager;
pub use executor_agent::ExecutorAgent;
pub use monitor_agent::MonitorAgent;
pub use observer_agent::ObserverAgent;
pub use planner_agent::PlannerAgent;
pub use requirement_parser::RequirementParser;
