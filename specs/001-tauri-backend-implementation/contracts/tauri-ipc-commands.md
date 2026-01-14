# Tauri IPC Commands Contract

**Feature**: 001-tauri-backend-implementation
**Date**: 2026-01-14
**Framework**: Tauri 1.8
**Purpose**: Define all IPC commands between Rust backend and TypeScript frontend

---

## Command Naming Convention

- Snake_case for Rust function names
- CamelCase for TypeScript wrapper function names
- Commands grouped by functional area:
  - Test Case Management (`create_test_case`, `get_test_cases`, etc.)
  - Test Execution (`execute_test`, `get_execution_status`, etc.)
  - Configuration (`get_configuration`, `update_configuration`)
  - Browser Management (`get_available_browsers`, `start_browser_session`, etc.)
  - System Validation (`validate_system`, `get_system_info`)

---

## Test Case Management Commands

### 1.1 create_test_case

**Purpose**: Create a new test case with natural language requirements (FR-001, FR-001.1 to FR-001.8)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn create_test_case(
    state: State<'_, AppState>,
    request: CreateTestCaseRequest,
) -> Result<TestCase, String>
```

**Request Type**:
```rust
#[derive(Serialize, Deserialize)]
pub struct CreateTestCaseRequest {
    pub name: String,
    pub description: Option<String>,
    #[serde(rename = "requirementText")]
    pub requirement_text: String,
    #[serde(rename = "targetUrl")]
    pub target_url: String,
    #[serde(rename = "browserType")]
    pub browser_type: BrowserType,
    #[serde(rename = "timeoutSeconds")]
    pub timeout_seconds: u32,
    pub tags: Option<Vec<String>>,
}
```

**Response Type**:
```rust
#[derive(Serialize, Deserialize)]
pub struct TestCase {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    #[serde(rename = "requirementText")]
    pub requirement_text: String,
    #[serde(rename = "targetUrl")]
    pub target_url: String,
    #[serde(rename = "browserType")]
    pub browser_type: BrowserType,
    #[serde(rename = "timeoutSeconds")]
    pub timeout_seconds: u32,
    pub created_at: String,
    pub updated_at: String,
    pub status: TestStatus,
    pub last_run: Option<String>,
    pub tags: Vec<String>,
    #[serde(rename = "automationSteps")]
    pub automation_steps: Option<Vec<AutomationStep>>,
}
```

**Behavior**:
- Validate LLM API configuration exists (FR-001.5)
- Call LLM to parse requirements and extract structured data (FR-001.1)
- Execute LLM-WebDriver iterative loop to generate automation steps (FR-001.2)
- Support user intervention if LLM requests clarification (FR-001.3)
- Generate final Robot Framework script (FR-001.4)
- Save test case with generated steps to database (FR-002)
- Return complete TestCase with automation_steps

**Error Cases**:
- LLM API not configured: Return error "LLM API not configured. Please set up LLM provider and API key."
- Invalid requirement text: Return error "Failed to parse requirements: {reason}"
- LLM generation timeout: Return error "LLM generation timed out. Please try again."
- Database error: Return error with database message

**Success Criteria**:
- Returns TestCase with populated automation_steps
- Generated steps include action types and Selenium code
- Execution completes within 2 minutes (SC-001)

---

### 1.2 get_test_cases

**Purpose**: Retrieve all test cases with their key information (FR-004)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn get_test_cases(
    state: State<'_, AppState>,
) -> Result<Vec<TestCase>, String>
```

**Request Type**: None (no parameters)

**Response Type**: `Vec<TestCase>` (see above)

**Behavior**:
- Query all test cases from database
- Order by `updated_at` DESC (most recent first)
- Apply max_history limit from configuration if set
- Return all test cases with summary fields

**Error Cases**:
- Database error: Return error with database message

**Success Criteria**:
- Returns up to 100 test cases without performance degradation (SC-007)
- Query completes within 200ms (UI response time)

---

### 1.3 update_test_case

**Purpose**: Update existing test case properties (FR-003)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn update_test_case(
    state: State<'_, AppState>,
    id: String,
    request: UpdateTestCaseRequest,
) -> Result<TestCase, String>
```

**Request Type**:
```rust
#[derive(Serialize, Deserialize)]
pub struct UpdateTestCaseRequest {
    pub name: Option<String>,
    pub description: Option<String>,
    #[serde(rename = "requirementText")]
    pub requirement_text: Option<String>,
    #[serde(rename = "targetUrl")]
    pub target_url: Option<String>,
    #[serde(rename = "browserType")]
    pub browser_type: Option<BrowserType>,
    #[serde(rename = "timeoutSeconds")]
    pub timeout_seconds: Option<u32>,
    pub tags: Option<Vec<String>>,
    pub status: Option<TestStatus>,
}
```

**Response Type**: `TestCase`

**Behavior**:
- Validate test case exists
- Update only provided fields (partial update)
- Regenerate automation steps if requirement_text changed
- Update `updated_at` timestamp
- Apply auto-save if enabled (User Story 4)

**Error Cases**:
- Test case not found: Return error "Test case not found: {id}"
- Validation error: Return error with specific reason

**Success Criteria**:
- Changes persist and reflect in test case details (User Story 4)
- Configuration changes apply within 500ms (SC-006)

---

### 1.4 delete_test_case

**Purpose**: Delete a test case permanently (FR-005)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn delete_test_case(
    state: State<'_, AppState>,
    id: String,
) -> Result<(), String>
```

**Request Type**:
```rust
pub struct DeleteTestCaseRequest {
    pub id: String,
}
```

**Response Type**: `()` (empty on success)

**Behavior**:
- Validate test case exists and is not currently executing
- Delete test case and cascade delete related:
  - automation_steps
  - test_executions (and execution_logs)
- Return empty result on success

**Error Cases**:
- Test case not found: Return error "Test case not found: {id}"
- Test case currently executing: Return error "Cannot delete test case that is currently executing. Please wait for completion or cancel execution."

**Success Criteria**:
- Test case removed from list and cannot be accessed (User Story 1)
- Cascade deletion completes successfully

---

## Test Execution Commands

### 2.1 execute_test

**Purpose**: Execute a test case and begin automated test run (FR-006, FR-007, FR-019, FR-020)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn execute_test(
    state: State<'_, AppState>,
    #[serde(rename = "test_case_id")]
    test_case_id: String,
) -> Result<String, String>
```

**Request Type**:
```rust
pub struct ExecuteTestRequest {
    #[serde(rename = "test_case_id")]
    pub test_case_id: String,
}
```

**Response Type**: `String` (execution_id)

**Behavior**:
- Validate test case exists and has automation_steps
- Create TestExecution record with status "pending"
- Check execution mode (serial/concurrent) and manage queue
- Start or reuse browser session based on configuration
- Begin executing automation steps sequentially
- Capture screenshots at key points (FR-019)
- Enforce timeout limit (FR-020)
- Update progress in real-time (FR-007)
- Return execution_id for tracking

**Error Cases**:
- Test case not found: Return error "Test case not found: {id}"
- No automation steps: Return error "Test case has no automation steps. Please generate steps first."
- Browser driver not found: Return error "Browser driver not found: {path}"
- Concurrent limit exceeded: Return error "Maximum concurrent tests ({max}) reached. Test queued at position {queue_position}."

**Success Criteria**:
- Browser session starts in under 5 seconds (SC-005)
- Users receive execution status updates within 1 second (SC-003)

---

### 2.2 get_execution_status

**Purpose**: Get real-time progress of a running test execution (FR-007)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn get_execution_status(
    state: State<'_, AppState>,
    #[serde(rename = "execution_id")]
    execution_id: String,
) -> Result<ExecutionStatus, String>
```

**Request Type**:
```rust
pub struct GetExecutionStatusRequest {
    #[serde(rename = "execution_id")]
    pub execution_id: String,
}
```

**Response Type**:
```rust
#[derive(Serialize, Deserialize)]
pub struct ExecutionStatus {
    pub id: String,
    #[serde(rename = "test_case_id")]
    pub test_case_id: String,
    pub status: ExecutionStatusType,
    #[serde(rename = "progress_percentage")]
    pub progress_percentage: u8,
    #[serde(rename = "current_step")]
    pub current_step: u32,
    #[serde(rename = "total_steps")]
    pub total_steps: u32,
    #[serde(rename = "error_message")]
    pub error_message: Option<String>,
    #[serde(rename = "start_time")]
    pub start_time: Option<String>,
    #[serde(rename = "end_time")]
    pub end_time: Option<String>,
}
```

**Behavior**:
- Query TestExecution record by execution_id
- Return current status and progress
- Include error message if failed
- Return all fields even if execution completed

**Error Cases**:
- Execution not found: Return error "Execution not found: {id}"

**Success Criteria**:
- Status updates available within 1 second of step completion (SC-003)

---

### 2.3 cancel_execution

**Purpose**: Cancel a running test execution (FR-009)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn cancel_execution(
    state: State<'_, AppState>,
    #[serde(rename = "execution_id")]
    execution_id: String,
) -> Result<(), String>
```

**Request Type**:
```rust
pub struct CancelExecutionRequest {
    #[serde(rename = "execution_id")]
    pub execution_id: String,
}
```

**Response Type**: `()` (empty on success)

**Behavior**:
- Validate execution is running
- Mark TestExecution status as "cancelled"
- Stop browser session and cleanup resources
- Set end_time timestamp
- Return empty result on success

**Error Cases**:
- Execution not found: Return error "Execution not found: {id}"
- Execution already completed: Return error "Cannot cancel execution that is already {status}"

**Success Criteria**:
- Users can cancel within 2 seconds of clicking cancel button (SC-010)

---

### 2.4 get_execution_result

**Purpose**: Get complete test execution results including logs and verification points (FR-010, FR-022)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn get_execution_result(
    state: State<'_, AppState>,
    #[serde(rename = "execution_id")]
    execution_id: String,
) -> Result<ExecutionResult, String>
```

**Request Type**:
```rust
pub struct GetExecutionResultRequest {
    #[serde(rename = "execution_id")]
    pub execution_id: String,
}
```

**Response Type**:
```rust
#[derive(Serialize, Deserialize)]
pub struct ExecutionResult {
    pub execution: ExecutionStatus,
    pub steps: Vec<ExecutionStepResult>,
    pub logs: Vec<ExecutionLog>,
    #[serde(rename = "verification_points")]
    pub verification_points: Vec<VerificationPoint>,
}

#[derive(Serialize, Deserialize)]
pub struct ExecutionStepResult {
    pub id: String,
    pub description: String,
    pub status: String, // pending/running/completed/failed
    pub duration: Option<String>,
    #[serde(rename = "screenshot")]
    pub screenshot: Option<String>, // base64 encoded
}

#[derive(Serialize, Deserialize)]
pub struct VerificationPoint {
    pub id: String,
    pub description: String,
    pub status: String, // passed/failed/pending
    pub result: Option<String>,
}
```

**Behavior**:
- Query complete TestExecution record
- Fetch all associated execution_logs
- Fetch all automation_steps with execution_result
- Compile step-by-step outcomes
- Include verification points if any
- Return complete result set

**Error Cases**:
- Execution not found: Return error "Execution not found: {id}"

**Success Criteria**:
- Results available immediately upon completion (SC-009)
- Detailed error information includes failing step, message, and context (FR-022)

---

## Configuration Commands

### 3.1 get_configuration

**Purpose**: Retrieve current application configuration (FR-015)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn get_configuration(
    state: State<'_, AppState>,
) -> Result<AppConfiguration, String>
```

**Request Type**: None (no parameters)

**Response Type**:
```rust
#[derive(Serialize, Deserialize)]
pub struct AppConfiguration {
    pub language: String,
    pub theme: String,
    #[serde(rename = "autoSave")]
    pub auto_save: bool,
    #[serde(rename = "defaultBrowser")]
    pub default_browser: BrowserType,
    pub headless: bool,
    #[serde(rename = "webDriverPath")]
    pub web_driver_path: Option<String>,
    #[serde(rename = "maxHistory")]
    pub max_history: u32,
    #[serde(rename = "executionMode")]
    pub execution_mode: String,
    #[serde(rename = "maxConcurrentTests")]
    pub max_concurrent_tests: u32,
    #[serde(rename = "llmProvider")]
    pub llm_provider: String,
    #[serde(rename = "llmApiKey")]
    pub llm_api_key: String, // Encrypted, masked as "****" in UI
}
```

**Behavior**:
- Query singleton app_configuration record
- Decrypt LLM API key for internal use but mask in response
- Return all configuration fields

**Error Cases**:
- Configuration not found: Initialize with defaults and return

**Success Criteria**:
- Configuration applies within 500ms (SC-006)

---

### 3.2 update_configuration

**Purpose**: Update application configuration settings (FR-015, FR-016, FR-001.6, FR-001.7)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn update_configuration(
    state: State<'_, AppState>,
    config: AppConfiguration,
) -> Result<AppConfiguration, String>
```

**Request Type**: `AppConfiguration` (same as response)

**Response Type**: `AppConfiguration`

**Behavior**:
- Validate all fields (LLM provider, browser type, etc.)
- If llm_api_key changed and not masked ("****"), validate via test call (FR-001.6)
- Encrypt LLM API key using AES-256-GCM (FR-023)
- Update configuration record
- Apply changes immediately (FR-016)
- Return updated configuration

**Error Cases**:
- Invalid LLM API key: Return error "Invalid LLM API key: {reason}"
- Invalid configuration value: Return error with specific field and reason
- Encryption/decryption failure: Return error "Failed to encrypt/decrypt API key"

**Success Criteria**:
- Changes save and apply within 500ms (SC-006)
- LLM API keys never exposed in plaintext (FR-024)

---

## Browser Management Commands

### 4.1 get_available_browsers

**Purpose**: Detect and report available browsers on system (FR-011)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn get_available_browsers(
    state: State<'_, AppState>,
) -> Result<Vec<BrowserInfo>, String>
```

**Request Type**: None (no parameters)

**Response Type**:
```rust
#[derive(Serialize, Deserialize)]
pub struct BrowserInfo {
    #[serde(rename = "browser_type")]
    pub browser_type: BrowserType,
    pub version: String,
    pub available: bool,
    #[serde(rename = "driver_path")]
    pub driver_path: Option<String>,
}
```

**Behavior**:
- Scan system for installed browsers (Chrome, Firefox, Edge, Safari)
- Detect browser versions
- Check for WebDriver executables
- Update browser_info cache table
- Return list of detected browsers

**Error Cases**:
- Detection timeout: Return error "Browser detection timed out after {timeout}s"

**Success Criteria**:
- Detects all 4 browser types (SC-008)
- Completes in under 3 seconds (SC-004)

---

### 4.2 start_browser_session

**Purpose**: Start a browser session for test execution (FR-012, FR-014)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn start_browser_session(
    state: State<'_, AppState>,
    #[serde(rename = "browser_type")]
    browser_type: BrowserType,
    headless: Option<bool>,
) -> Result<String, String>
```

**Request Type**:
```rust
pub struct StartBrowserSessionRequest {
    #[serde(rename = "browser_type")]
    pub browser_type: BrowserType,
    pub headless: Option<bool>,
}
```

**Response Type**: `String` (session_id)

**Behavior**:
- Validate browser type and driver availability
- Use configuration default for headless if not specified
- Launch WebDriver session using thirtyfour
- Create browser_sessions record
- Return session_id for tracking

**Error Cases**:
- Browser not available: Return error "Browser not available: {browser_type}"
- Driver not found: Return error "WebDriver not found for {browser_type}. Please install {driver_name}."
- Session creation failed: Return error "Failed to start browser session: {reason}"

**Success Criteria**:
- Session starts in under 5 seconds (SC-005)
- Manages up to 5 concurrent sessions without resource exhaustion (SC-011)

---

### 4.3 stop_browser_session

**Purpose**: Stop a browser session and cleanup resources (FR-013)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn stop_browser_session(
    state: State<'_, AppState>,
    #[serde(rename = "session_id")]
    session_id: String,
) -> Result<(), String>
```

**Request Type**:
```rust
pub struct StopBrowserSessionRequest {
    #[serde(rename = "session_id")]
    pub session_id: String,
}
```

**Response Type**: `()` (empty on success)

**Behavior**:
- Validate session exists and is active
- Close WebDriver session using thirtyfour
- Update browser_sessions record to inactive
- Set closed_at timestamp
- Release all associated resources

**Error Cases**:
- Session not found: Return error "Browser session not found: {id}"
- Session already inactive: Return error "Session is already inactive"

**Success Criteria**:
- Session stops in under 2 seconds (SC-005)

---

## System Validation Commands

### 5.1 validate_system

**Purpose**: Validate system components health status (FR-017, FR-018)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn validate_system(
    state: State<'_, AppState>,
) -> Result<SystemValidationResult, String>
```

**Request Type**: None (no parameters)

**Response Type**:
```rust
#[derive(Serialize, Deserialize)]
pub struct SystemValidationResult {
    #[serde(rename = "tauri_api")]
    pub tauri_api: ComponentStatus,
    pub database: ComponentStatus,
    #[serde(rename = "web_driver")]
    pub web_driver: ComponentStatus,
    #[serde(rename = "ipc_communication")]
    pub ipc_communication: ComponentStatus,
    #[serde(rename = "llm_api")]
    pub llm_api: Option<ComponentStatus>,
}

#[derive(Serialize, Deserialize)]
pub struct ComponentStatus {
    pub status: String, // ok/warn/err
    pub message: String,
    #[serde(rename = "details")]
    pub details: Option<serde_json::Value>,
}
```

**Behavior**:
- Test Tauri API responsiveness (simple ping)
- Test database connectivity and query
- Test WebDriver availability and versions
- Test IPC communication channel
- Test LLM API if configured
- Compile status for each component
- Return comprehensive validation result

**Error Cases**:
- Validation timeout: Return error "System validation timed out after {timeout}s"

**Success Criteria**:
- Completes in under 3 seconds (SC-004)
- Provides clear status indicators (ok/warning/error) for each component (FR-018)

---

### 5.2 get_system_info

**Purpose**: Get detailed system information for diagnostics

**Rust Signature**:
```rust
#[tauri::command]
pub async fn get_system_info(
    state: State<'_, AppState>,
) -> Result<SystemInfo, String>
```

**Request Type**: None (no parameters)

**Response Type**:
```rust
#[derive(Serialize, Deserialize)]
pub struct SystemInfo {
    pub platform: String,
    #[serde(rename = "tauri_version")]
    pub tauri_version: String,
    #[serde(rename = "rust_version")]
    pub rust_version: String,
    pub os: String,
    #[serde(rename = "os_version")]
    pub os_version: String,
    #[serde(rename = "database_path")]
    pub database_path: String,
    #[serde(rename = "database_size_mb")]
    pub database_size_mb: f64,
    #[serde(rename = "active_sessions")]
    pub active_sessions: u32,
    #[serde(rename = "total_test_cases")]
    pub total_test_cases: u32,
}
```

**Behavior**:
- Collect system information (OS, versions, etc.)
- Get database file size
- Count active browser sessions
- Count total test cases
- Return system info

**Error Cases**:
- Information collection failed: Return error with specific reason

---

## Data Export Commands

### 6.1 export_execution_result

**Purpose**: Export test execution results as JSON file (Research Decision 5)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn export_execution_result(
    state: State<'_, AppState>,
    #[serde(rename = "execution_id")]
    execution_id: String,
) -> Result<String, String>
```

**Request Type**:
```rust
pub struct ExportExecutionResultRequest {
    #[serde(rename = "execution_id")]
    pub execution_id: String,
}
```

**Response Type**: `String` (file path)

**Behavior**:
- Fetch complete execution result (same as get_execution_result)
- Serialize to JSON using Serde
- Write to file: `execution-{timestamp}-{id}.json`
- Return absolute file path

**Error Cases**:
- Execution not found: Return error "Execution not found: {id}"
- File write failed: Return error "Failed to write export file: {reason}"

---

### 6.2 generate_html_report

**Purpose**: Generate HTML report for test execution (Research Decision 5)

**Rust Signature**:
```rust
#[tauri::command]
pub async fn generate_html_report(
    state: State<'_, AppState>,
    #[serde(rename = "execution_id")]
    execution_id: String,
) -> Result<String, String>
```

**Request Type**:
```rust
pub struct GenerateHtmlReportRequest {
    #[serde(rename = "execution_id")]
    pub execution_id: String,
}
```

**Response Type**: `String` (file path)

**Behavior**:
- Fetch complete execution result
- Use tera template engine to render HTML
- Include executive summary, step-by-step results, screenshots, logs
- Embed CSS for standalone viewing
- Write to file: `report-{timestamp}-{id}.html`
- Return absolute file path

**Error Cases**:
- Execution not found: Return error "Execution not found: {id}"
- Template rendering failed: Return error "Failed to generate report: {reason}"

---

## Type Definitions

### BrowserType
```rust
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
#[serde(rename_all = "PascalCase")]
pub enum BrowserType {
    Chrome,
    Firefox,
    Edge,
    Safari,
}
```

### TestStatus
```rust
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
#[serde(rename_all = "UPPERCASE")]
pub enum TestStatus {
    Passed,
    Failed,
    Running,
    Waiting,
    Idle,
}
```

### ExecutionStatusType
```rust
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum ExecutionStatusType {
    Pending,
    Running,
    Completed,
    Failed,
    Cancelled,
}
```

### ActionType
```rust
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub enum ActionType {
    Navigate,
    Input,
    Click,
    Wait,
    Verify,
    Scroll,
    Condition,
    Loop,
}
```

### AgentRole
```rust
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub enum AgentRole {
    Planner,
    Observer,
    Executor,
    Verifier,
}
```

---

## Error Handling

All commands return `Result<T, String>` where:
- `Ok(T)`: Success with response of type T
- `Err(String)`: Error with human-readable message

Error messages must be:
- Clear and actionable (SC-012)
- Include context for debugging (FR-022)
- Never expose sensitive data (FR-024)
- Support Chinese language (Constitution Principle IV)

Common error patterns:
- Validation errors: "Invalid {field}: {reason}"
- Not found errors: "{resource} not found: {id}"
- Configuration errors: "{component} not configured: {reason}"
- Permission errors: "Permission denied: {action}"
- Timeout errors: "{operation} timed out after {duration}s"
- Network errors: "Network error: {reason}"

---

## Testing Requirements

Per constitution (Test-Driven Excellence):
- Write unit tests before implementing each command
- Test success cases, error cases, and edge cases
- Use property-based tests with proptest (100+ iterations)
- Maintain >80% test coverage
- Run tests in CI/CD pipeline for all platforms (Windows, macOS, Linux)
