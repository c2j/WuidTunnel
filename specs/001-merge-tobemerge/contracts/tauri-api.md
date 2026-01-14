# Tauri API Contracts

**Feature**: Merge tobemerge functionality into main directory
**Date**: 2026-01-13

## Overview

This document defines the API contracts between frontend (React/TypeScript) and backend (Rust/Tauri) for the merged application. All commands use Tauri 1.8-compatible APIs.

## Command Categories

### 1. Test Case Management Commands

#### Command: create_test_case

**Description**: Creates a new test case with specified configuration.

**Request Payload**:
```typescript
interface CreateTestCaseRequest {
  name: string;
  description?: string;
  requirement_text: string;
  target_url: string;
  browser_type: 'Chrome' | 'Firefox' | 'Edge' | 'Safari';
  timeout_seconds?: number;
  tags?: string[];
}
```

**Response Payload**:
```typescript
interface TestCase {
  id: string;
  name: string;
  description: string;
  requirement_text: string;
  target_url: string;
  browser_type: 'Chrome' | 'Firefox' | 'Edge' | 'Safari';
  timeout_seconds: number;
  status: 'draft' | 'ready' | 'archived';
  created_at: string; // ISO 8601 datetime
  updated_at: string; // ISO 8601 datetime
  tags: string[];
}
```

**Error Cases**:
- `VALIDATION_ERROR`: Invalid input (empty name, invalid URL, etc.)
- `DATABASE_ERROR`: Failed to persist test case
- `DUPLICATE_ERROR`: Test case with same name already exists

**Side Effects**:
- Creates new TestCase record in database
- Creates default Configuration record if not specified
- Returns created TestCase with generated UUID

---

#### Command: get_test_cases

**Description**: Retrieves all test cases, optionally filtered by status or tags.

**Request Payload**:
```typescript
interface GetTestCasesRequest {
  status?: 'draft' | 'ready' | 'archived';
  tags?: string[];
  limit?: number;
  offset?: number;
}
```

**Response Payload**:
```typescript
interface TestCaseListResponse {
  test_cases: TestCase[];
  total_count: number;
}
```

**Error Cases**:
- `DATABASE_ERROR`: Failed to query database

**Side Effects**: None (read-only operation)

---

#### Command: update_test_case

**Description**: Updates an existing test case.

**Request Payload**:
```typescript
interface UpdateTestCaseRequest {
  id: string;
  name?: string;
  description?: string;
  requirement_text?: string;
  target_url?: string;
  browser_type?: 'Chrome' | 'Firefox' | 'Edge' | 'Safari';
  timeout_seconds?: number;
  tags?: string[];
  status?: 'draft' | 'ready' | 'archived';
}
```

**Response Payload**:
```typescript
interface TestCase {
  id: string;
  name: string;
  description: string;
  requirement_text: string;
  target_url: string;
  browser_type: 'Chrome' | 'Firefox' | 'Edge' | 'Safari';
  timeout_seconds: number;
  status: 'draft' | 'ready' | 'archived';
  created_at: string;
  updated_at: string;
  tags: string[];
}
```

**Error Cases**:
- `NOT_FOUND`: Test case with specified ID does not exist
- `VALIDATION_ERROR`: Invalid input
- `DATABASE_ERROR`: Failed to update database

**Side Effects**:
- Updates TestCase record in database
- Automatically sets `updated_at` to current timestamp

---

#### Command: delete_test_case

**Description**: Deletes an existing test case and optionally its execution history.

**Request Payload**:
```typescript
interface DeleteTestCaseRequest {
  id: string;
  delete_history: boolean; // Whether to delete execution records
}
```

**Response Payload**:
```typescript
interface DeleteResponse {
  success: boolean;
  deleted_count: number; // Number of records deleted
}
```

**Error Cases**:
- `NOT_FOUND`: Test case with specified ID does not exist
- `DATABASE_ERROR`: Failed to delete from database

**Side Effects**:
- Deletes TestCase record
- If `delete_history` is true, also deletes associated TestExecution and ExecutionResult records

### 2. Test Execution Commands

#### Command: execute_test

**Description**: Executes a test case and starts the automation process.

**Request Payload**:
```typescript
interface ExecuteTestRequest {
  test_case_id: string;
  browser_type?: 'Chrome' | 'Firefox' | 'Edge' | 'Safari'; // Override test case default
  timeout_seconds?: number; // Override test case default
}
```

**Response Payload**:
```typescript
interface TestExecutionResponse {
  execution_id: string;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  start_time: string; // ISO 8601 datetime
}
```

**Error Cases**:
- `NOT_FOUND`: Test case with specified ID does not exist
- `BROWSER_NOT_AVAILABLE`: Specified browser type is not supported or unavailable
- `EXECUTION_ERROR`: Failed to start test execution
- `BROWSER_START_ERROR`: Failed to launch browser session

**Side Effects**:
- Creates TestExecution record with status 'running'
- Starts browser session via WebDriver
- Begins automation process using Observer, Executor, Planner, Monitor agents
- Emits progress events via Tauri event system

---

#### Command: get_execution_status

**Description**: Retrieves the current status and progress of a test execution.

**Request Payload**:
```typescript
interface GetExecutionStatusRequest {
  execution_id: string;
}
```

**Response Payload**:
```typescript
interface ExecutionStatusResponse {
  execution: {
    id: string;
    test_case_id: string;
    status: 'running' | 'completed' | 'failed' | 'cancelled';
    start_time: string;
    end_time?: string;
    duration_seconds?: number;
    browser_session_id?: string;
  };
  progress: {
    current_step: number;
    total_steps: number;
    percentage: number;
  };
  latest_logs: InteractionLog[];
}
```

**Error Cases**:
- `NOT_FOUND`: Execution with specified ID does not exist

**Side Effects**: None (read-only operation)

---

#### Command: cancel_execution

**Description**: Cancels a currently running test execution.

**Request Payload**:
```typescript
interface CancelExecutionRequest {
  execution_id: string;
}
```

**Response Payload**:
```typescript
interface CancelExecutionResponse {
  success: boolean;
  final_status: 'cancelled';
}
```

**Error Cases**:
- `NOT_FOUND`: Execution with specified ID does not exist
- `INVALID_STATE`: Execution is not in 'running' state

**Side Effects**:
- Updates TestExecution status to 'cancelled'
- Closes browser session if active
- Terminates automation agents

---

#### Command: get_execution_result

**Description**: Retrieves the final result of a completed test execution.

**Request Payload**:
```typescript
interface GetExecutionResultRequest {
  execution_id: string;
}
```

**Response Payload**:
```typescript
interface ExecutionResultResponse {
  result: ExecutionResult;
  verification_points: VerificationPoint[];
  interaction_logs: InteractionLog[];
  summary: {
    overall_success: boolean;
    pass_count: number;
    fail_count: number;
    total_verification_points: number;
  };
}
```

**Error Cases**:
- `NOT_FOUND`: Execution with specified ID does not exist
- `NOT_COMPLETED`: Execution has not finished yet

**Side Effects**: None (read-only operation)

### 3. Configuration Commands

#### Command: get_configuration

**Description**: Retrieves current application configuration settings.

**Request Payload**: None

**Response Payload**:
```typescript
interface ConfigurationResponse {
  configurations: Configuration[];
  categories: {
    browser: Configuration[];
    execution: Configuration[];
    ui: Configuration[];
    system: Configuration[];
  };
}
```

**Error Cases**:
- `DATABASE_ERROR`: Failed to retrieve configuration

**Side Effects**: None (read-only operation)

---

#### Command: update_configuration

**Description**: Updates one or more configuration settings.

**Request Payload**:
```typescript
interface UpdateConfigurationRequest {
  configurations: Array<{
    id?: string; // Omit for new configurations
    key: string;
    value: string; // JSON string for complex values
    category: 'browser' | 'execution' | 'ui' | 'system';
    description?: string;
  }>;
}
```

**Response Payload**:
```typescript
interface UpdateConfigurationResponse {
  updated: Configuration[];
}
```

**Error Cases**:
- `VALIDATION_ERROR`: Invalid configuration key or value
- `DATABASE_ERROR`: Failed to update configuration

**Side Effects**:
- Updates Configuration records in database
- Automatically sets `updated_at` to current timestamp
- Emits configuration change events

### 4. Browser Management Commands

#### Command: get_available_browsers

**Description**: Retrieves list of available and supported browsers.

**Request Payload**: None

**Response Payload**:
```typescript
interface AvailableBrowsersResponse {
  browsers: Array<{
    type: 'Chrome' | 'Firefox' | 'Edge' | 'Safari';
    available: boolean;
    version?: string;
    driver_path?: string;
  }>;
}
```

**Error Cases**: None

**Side Effects**: None (read-only operation)

---

#### Command: start_browser_session

**Description**: Starts a new browser automation session.

**Request Payload**:
```typescript
interface StartBrowserSessionRequest {
  browser_type: 'Chrome' | 'Firefox' | 'Edge' | 'Safari';
  headless?: boolean; // Whether to run in headless mode
}
```

**Response Payload**:
```typescript
interface BrowserSessionResponse {
  session_id: string;
  browser_type: 'Chrome' | 'Firefox' | 'Edge' | 'Safari';
  status: 'active';
  started_at: string; // ISO 8601 datetime
}
```

**Error Cases**:
- `BROWSER_NOT_AVAILABLE`: Specified browser is not installed or configured
- `DRIVER_ERROR`: Failed to initialize WebDriver
- `START_ERROR`: Failed to launch browser

**Side Effects**:
- Creates BrowserSession record
- Initializes WebDriver connection
- Returns session ID for subsequent operations

---

#### Command: stop_browser_session

**Description**: Stops and cleans up a browser session.

**Request Payload**:
```typescript
interface StopBrowserSessionRequest {
  session_id: string;
}
```

**Response Payload**:
```typescript
interface StopBrowserSessionResponse {
  success: boolean;
  ended_at: string; // ISO 8601 datetime
}
```

**Error Cases**:
- `NOT_FOUND`: Session with specified ID does not exist
- `ALREADY_STOPPED`: Session is already stopped

**Side Effects**:
- Updates BrowserSession status to 'idle'
- Closes WebDriver connection
- Cleans up browser processes

### 5. System Validation Commands

#### Command: validate_system

**Description**: Runs system validation checks and returns comprehensive health status.

**Request Payload**:
```typescript
interface ValidateSystemRequest {
  checks?: Array<'tauri_api' | 'ipc' | 'database' | 'webdriver' | 'browser_drivers' | 'core_agents'>;
}
```

**Response Payload**:
```typescript
interface SystemValidationResponse {
  overall_status: 'healthy' | 'degraded' | 'unhealthy';
  checks: Array<{
    name: 'tauri_api' | 'ipc' | 'database' | 'webdriver' | 'browser_drivers' | 'core_agents';
    status: 'passed' | 'failed' | 'warning';
    message: string;
    details?: string;
    execution_time_ms?: number;
  }>;
}
```

**Error Cases**: None

**Side Effects**: None (diagnostic operation)

---

#### Command: get_system_info

**Description**: Returns information about the current system and environment.

**Request Payload**: None

**Response Payload**:
```typescript
interface SystemInfoResponse {
  version: string;
  platform: string;
  tauri_version: string;
  browser_versions: {
    chrome?: string;
    firefox?: string;
    edge?: string;
    safari?: string;
  };
  dependencies: {
    rust?: string;
    node?: string;
  };
}
```

**Error Cases**: None

**Side Effects**: None (read-only operation)

## Event Emits

### Frontend-to-Backend Commands
All commands above are invoked via Tauri's `invoke` API.

### Backend-to-Frontend Events

#### Event: test-execution-progress

**Emitted by**: Backend automation agents during test execution

**Event Payload**:
```typescript
interface TestExecutionProgressEvent {
  execution_id: string;
  current_step: number;
  total_steps: number;
  action_type: 'navigate' | 'click' | 'input' | 'wait' | 'scroll' | 'verify';
  description: string;
  timestamp: string;
}
```

**Subscription**: Frontend subscribes to this event to show real-time progress in ExecutionCenter page.

---

#### Event: test-execution-complete

**Emitted by**: Backend when test execution finishes

**Event Payload**:
```typescript
interface TestExecutionCompleteEvent {
  execution_id: string;
  test_case_id: string;
  status: 'completed' | 'failed' | 'cancelled';
  result?: ExecutionResult;
  timestamp: string;
}
```

**Subscription**: Frontend subscribes to this event to show final results and navigate to results page.

---

#### Event: test-execution-error

**Emitted by**: Backend when an error occurs during execution

**Event Payload**:
```typescript
interface TestExecutionErrorEvent {
  execution_id: string;
  error_type: string;
  message: string;
  recoverable: boolean;
  timestamp: string;
}
```

**Subscription**: Frontend subscribes to this event to show error notifications and potential recovery options.

---

#### Event: browser-session-status

**Emitted by**: Backend when browser session state changes

**Event Payload**:
```typescript
interface BrowserSessionStatusEvent {
  session_id: string;
  status: 'idle' | 'active' | 'error';
  details?: string;
  timestamp: string;
}
```

**Subscription**: Frontend subscribes to this event to show browser connection status in UI.

## Error Types

All commands may return error responses. Standard error types:

```typescript
type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'DATABASE_ERROR'
  | 'BROWSER_NOT_AVAILABLE'
  | 'EXECUTION_ERROR'
  | 'DRIVER_ERROR'
  | 'START_ERROR'
  | 'INVALID_STATE'
  | 'DUPLICATE_ERROR'
  | 'PERMISSION_DENIED'
  | 'TIMEOUT_ERROR'
  | 'NETWORK_ERROR';
```

## Common Response Pattern

### Success Response

```typescript
interface SuccessResponse<T> {
  success: true;
  data: T;
}
```

### Error Response

```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: string;
  };
}
```

## Implementation Notes

### Tauri 1.8 Compatibility

- All commands must use `@tauri-apps/api` v1.6.0 (not v2.0.0)
- Event emission uses `emit` function with proper typing
- Command registration in `src-tauri/src/main.rs` using `invoke_handler` macro

### Type Safety

- All request/response interfaces defined in `frontend/src/types/`
- Rust structs mirror TypeScript interfaces
- Serde serialization/deserialization for all payloads

### Error Handling

- All commands return `Result<T, String>` from Rust side
- Frontend properly handles error responses and displays user-friendly messages
- Structured logging for all errors (see constitution Principle V)

### Async Operations

- Database operations are async (using SQLx)
- WebDriver operations are async (using thirtyfour)
- Test execution is long-running process with real-time updates

### Testing

- Each command has corresponding unit test
- Integration tests verify end-to-end workflows
- Contract tests validate request/response schemas
