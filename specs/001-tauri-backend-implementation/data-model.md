# Data Model: Tauri Backend Implementation

**Feature**: 001-tauri-backend-implementation
**Date**: 2026-01-14
**Database**: SQLite 3.x via SQLx
**Purpose**: Define all entities, relationships, and validation rules for backend implementation

---

## Entity Relationships

```mermaid
erDiagram
    TestCase ||--o{ TestExecution : generates
    TestCase ||--o{ AutomationStep : contains
    TestExecution ||--o{ ExecutionLog : produces
    TestExecution ||--o| BrowserSession : uses
    AppConfiguration ||--|| BrowserInfo : has
    AppConfiguration }o--|| TestCase : applies_default_browser_to
```

---

## Entities

### 1. TestCase

**Description**: Represents a single automated test with natural language requirements and generated automation steps.

**Table**: `test_cases`

**Fields**:
| Field | Type | Constraints | Description |
|--------|-------|-------------|-------------|
| id | TEXT (PK) | NOT NULL, UUID | Unique identifier for the test case |
| name | TEXT | NOT NULL, length 1-255 | Test case name |
| description | TEXT | NULL | Detailed description of the test case |
| requirement_text | TEXT | NOT NULL | Natural language requirements in Chinese |
| target_url | TEXT | NOT NULL, valid URL | Target application URL for testing |
| browser_type | TEXT | NOT NULL, enum (Chrome/Firefox/Edge/Safari) | Browser type for execution |
| timeout_seconds | INTEGER | NOT NULL, >= 1, <= 3600 | Execution timeout in seconds |
| status | TEXT | NOT NULL, enum (draft/ready/archived) | Test case status |
| last_run | TEXT | NULL, ISO 8601 datetime | Last execution timestamp |
| tags | TEXT | NULL, JSON array | Categorization tags (JSON array of strings) |
| created_at | TEXT | NOT NULL, ISO 8601 datetime | Creation timestamp |
| updated_at | TEXT | NOT NULL, ISO 8601 datetime | Last update timestamp |

**Indexes**:
- `idx_test_cases_status` on `status`
- `idx_test_cases_created_at` on `created_at` DESC
- `idx_test_cases_tags` on `tags` (using JSON functions if supported, or separate tag table)

**Validation Rules**:
- Name must not be empty and ≤255 characters
- Target URL must be valid HTTP/HTTPS URL
- Timeout must be between 1 and 3600 seconds (1 hour max)
- Browser type must be one of: Chrome, Firefox, Edge, Safari
- Status must be one of: draft, ready, archived
- Tags must be valid JSON array if provided

**Relationships**:
- One-to-many with `test_executions` (foreign key: test_case_id)
- One-to-many with `automation_steps` (foreign key: test_case_id)

---

### 2. TestExecution

**Description**: Represents an instance of running a test case with real-time progress tracking.

**Table**: `test_executions`

**Fields**:
| Field | Type | Constraints | Description |
|--------|-------|-------------|-------------|
| id | TEXT (PK) | NOT NULL, UUID | Unique execution identifier |
| test_case_id | TEXT (FK) | NOT NULL, references test_cases(id) | Reference to test case |
| status | TEXT | NOT NULL, enum (pending/running/completed/failed/cancelled) | Execution status |
| progress_percentage | INTEGER | NOT NULL, 0-100 | Progress percentage |
| current_step | INTEGER | NOT NULL, >= 0 | Current step number (0-indexed) |
| total_steps | INTEGER | NOT NULL, >= 1 | Total number of steps |
| error_message | TEXT | NULL | Error message if execution failed |
| start_time | TEXT | NOT NULL, ISO 8601 datetime | Execution start timestamp |
| end_time | TEXT | NULL, ISO 8601 datetime | Execution end timestamp |
| browser_session_id | TEXT (FK) | NULL, references browser_sessions(id) | Browser session used |
| created_at | TEXT | NOT NULL, ISO 8601 datetime | Record creation timestamp |

**Indexes**:
- `idx_test_executions_test_case_id` on `test_case_id`
- `idx_test_executions_status` on `status`
- `idx_test_executions_start_time` on `start_time` DESC

**Validation Rules**:
- Progress must be between 0 and 100
- Current step must be ≤ total steps
- Status transitions: pending → running → (completed/failed/cancelled)
- End time must be ≥ start time if provided
- Browser session must be active if provided

**Relationships**:
- Many-to-one with `test_cases` (foreign key: test_case_id)
- Many-to-one with `browser_sessions` (foreign key: browser_session_id)
- One-to-many with `execution_logs` (foreign key: execution_id)

---

### 3. BrowserSession

**Description**: Represents an active browser instance used for test execution.

**Table**: `browser_sessions`

**Fields**:
| Field | Type | Constraints | Description |
|--------|-------|-------------|-------------|
| id | TEXT (PK) | NOT NULL, UUID | Unique session identifier |
| browser_type | TEXT | NOT NULL, enum (Chrome/Firefox/Edge/Safari) | Browser type |
| headless | BOOLEAN | NOT NULL | Whether running in headless mode |
| status | TEXT | NOT NULL, enum (active/inactive) | Session status |
| created_at | TEXT | NOT NULL, ISO 8601 datetime | Session creation timestamp |
| closed_at | TEXT | NULL, ISO 8601 datetime | Session closure timestamp |

**Indexes**:
- `idx_browser_sessions_status` on `status`
- `idx_browser_sessions_browser_type` on `browser_type`

**Validation Rules**:
- Browser type must be one of: Chrome, Firefox, Edge, Safari
- Status must be one of: active, inactive
- Closed time must be ≥ creation time if provided

**Relationships**:
- One-to-many with `test_executions` (foreign key: browser_session_id)

---

### 4. AppConfiguration

**Description**: Represents user preferences and system settings (singleton record).

**Table**: `app_configuration`

**Fields**:
| Field | Type | Constraints | Description |
|--------|-------|-------------|-------------|
| id | TEXT (PK) | NOT NULL, constant: "config" | Configuration record identifier |
| language | TEXT | NOT NULL | UI language (e.g., "zh-CN", "en-US") |
| theme | TEXT | NOT NULL, enum (light/dark/auto) | UI theme |
| auto_save | BOOLEAN | NOT NULL | Auto-save enabled flag |
| default_browser | TEXT | NOT NULL, enum (Chrome/Firefox/Edge/Safari) | Default browser for new tests |
| headless | BOOLEAN | NOT NULL | Default headless mode for tests |
| web_driver_path | TEXT | NULL | Path to WebDriver executables |
| max_history | INTEGER | NOT NULL, >= 1 | Maximum history entries to display |
| execution_mode | TEXT | NOT NULL, enum (serial/concurrent) | Test execution mode |
| max_concurrent_tests | INTEGER | NOT NULL, >= 1, <= 10 | Maximum concurrent tests in concurrent mode |
| llm_provider | TEXT | NOT NULL, enum (openai/gemini) | Selected LLM provider |
| llm_api_key | TEXT | NOT NULL | Encrypted LLM API key |
| updated_at | TEXT | NOT NULL, ISO 8601 datetime | Last update timestamp |

**Indexes**:
- No additional indexes (singleton table, always accessed by id)

**Validation Rules**:
- Theme must be one of: light, dark, auto
- Default browser must be one of: Chrome, Firefox, Edge, Safari
- Max concurrent tests must be between 1 and 10
- LLM provider must be one of: openai, gemini
- LLM API key must be encrypted (AES-256-GCM)
- Max history must be ≥ 1

**Relationships**:
- One-to-one relationship (singleton)

---

### 5. BrowserInfo

**Description**: Represents detected browser capabilities (read-only cache).

**Table**: `browser_info`

**Fields**:
| Field | Type | Constraints | Description |
|--------|-------|-------------|-------------|
| browser_type | TEXT (PK) | NOT NULL, enum (Chrome/Firefox/Edge/Safari) | Browser type |
| version | TEXT | NOT NULL | Installed browser version |
| available | BOOLEAN | NOT NULL | Whether browser is available for automation |
| driver_path | TEXT | NULL | Path to detected WebDriver executable |
| last_detected | TEXT | NOT NULL, ISO 8601 datetime | Last detection timestamp |

**Indexes**:
- No additional indexes (always accessed by primary key)

**Validation Rules**:
- Browser type must be one of: Chrome, Firefox, Edge, Safari
- Version must follow semantic versioning (e.g., "114.0.5735.110")
- Driver path must be valid file path if provided

**Relationships**:
- No foreign key relationships (reference table)

---

### 6. ExecutionLog

**Description**: Represents an individual log entry during test execution.

**Table**: `execution_logs`

**Fields**:
| Field | Type | Constraints | Description |
|--------|-------|-------------|-------------|
| id | TEXT (PK) | NOT NULL, UUID | Unique log entry identifier |
| execution_id | TEXT (FK) | NOT NULL, references test_executions(id) | Reference to test execution |
| timestamp | TEXT | NOT NULL, ISO 8601 datetime | Log entry timestamp |
| level | TEXT | NOT NULL, enum (INFO/WARN/ERROR/DEBUG/SUCCESS) | Log severity level |
| message | TEXT | NOT NULL | Log message text |
| details | TEXT | NULL, JSON object | Additional details (stack trace, selector, screenshot, duration, parameters) |

**Indexes**:
- `idx_execution_logs_execution_id` on `execution_id`
- `idx_execution_logs_timestamp` on `timestamp` DESC
- `idx_execution_logs_level` on `level`

**Validation Rules**:
- Level must be one of: INFO, WARN, ERROR, DEBUG, SUCCESS
- Message must not be empty
- Details must be valid JSON object if provided

**Relationships**:
- Many-to-one with `test_executions` (foreign key: execution_id)

---

### 7. AutomationStep

**Description**: Represents a single action in an automated test sequence generated through LLM-driven iterative process.

**Table**: `automation_steps`

**Fields**:
| Field | Type | Constraints | Description |
|--------|-------|-------------|-------------|
| id | TEXT (PK) | NOT NULL, UUID | Unique step identifier |
| test_case_id | TEXT (FK) | NOT NULL, references test_cases(id) | Reference to test case |
| order | INTEGER | NOT NULL, >= 1 | Execution order (1-indexed) |
| action | TEXT | NOT NULL, enum (navigate/input/click/wait/verify/scroll/condition/loop) | Action type |
| target_selector | TEXT | NULL | Target element CSS selector/XPath |
| value | TEXT | NULL | Input value for input/verify actions |
| description | TEXT | NOT NULL | Human-readable description |
| agent_role | TEXT | NULL, enum (planner/observer/executor/verifier) | Associated agent role |
| reasoning | TEXT | NULL | LLM reasoning for this step |
| selenium_code | TEXT | NULL | Selenium code snippet generated by LLM |
| execution_result | TEXT | NULL, enum (pending/success/failed/skipped) | Last execution result |
| parent_step_id | TEXT (FK) | NULL, references automation_steps(id) | Parent step for nested logic |
| created_at | TEXT | NOT NULL, ISO 8601 datetime | Step creation timestamp |

**Indexes**:
- `idx_automation_steps_test_case_id` on `test_case_id`
- `idx_automation_steps_order` on `test_case_id, order`
- `idx_automation_steps_parent_step_id` on `parent_step_id`

**Validation Rules**:
- Order must be ≥ 1
- Action must be one of: navigate, input, click, wait, verify, scroll, condition, loop
- Agent role must be one of: planner, observer, executor, verifier if provided
- Execution result must be one of: pending, success, failed, skipped
- Parent step must exist if provided
- Navigate and input actions must have value
- Click, verify, scroll actions must have target_selector

**Relationships**:
- Many-to-one with `test_cases` (foreign key: test_case_id)
- Self-referencing (parent_step_id) for nested conditional/loop logic

---

## Migration Strategy

### Version 1 (Initial Schema)

```sql
-- Test Cases
CREATE TABLE test_cases (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 255),
    description TEXT,
    requirement_text TEXT NOT NULL,
    target_url TEXT NOT NULL,
    browser_type TEXT NOT NULL CHECK(browser_type IN ('Chrome', 'Firefox', 'Edge', 'Safari')),
    timeout_seconds INTEGER NOT NULL CHECK(timeout_seconds BETWEEN 1 AND 3600),
    status TEXT NOT NULL CHECK(status IN ('draft', 'ready', 'archived')),
    last_run TEXT,
    tags TEXT CHECK(tags IS NULL OR json_valid(tags)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX idx_test_cases_status ON test_cases(status);
CREATE INDEX idx_test_cases_created_at ON test_cases(created_at DESC);

-- Test Executions
CREATE TABLE test_executions (
    id TEXT PRIMARY KEY NOT NULL,
    test_case_id TEXT NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK(status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),
    progress_percentage INTEGER NOT NULL CHECK(progress_percentage BETWEEN 0 AND 100),
    current_step INTEGER NOT NULL CHECK(current_step >= 0),
    total_steps INTEGER NOT NULL CHECK(total_steps >= 1),
    error_message TEXT,
    start_time TEXT NOT NULL,
    end_time TEXT CHECK(end_time >= start_time),
    browser_session_id TEXT,
    created_at TEXT NOT NULL
);

CREATE INDEX idx_test_executions_test_case_id ON test_executions(test_case_id);
CREATE INDEX idx_test_executions_status ON test_executions(status);
CREATE INDEX idx_test_executions_start_time ON test_executions(start_time DESC);

-- Browser Sessions
CREATE TABLE browser_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    browser_type TEXT NOT NULL CHECK(browser_type IN ('Chrome', 'Firefox', 'Edge', 'Safari')),
    headless BOOLEAN NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('active', 'inactive')),
    created_at TEXT NOT NULL,
    closed_at TEXT CHECK(closed_at >= created_at)
);

CREATE INDEX idx_browser_sessions_status ON browser_sessions(status);
CREATE INDEX idx_browser_sessions_browser_type ON browser_sessions(browser_type);

-- App Configuration (Singleton)
CREATE TABLE app_configuration (
    id TEXT PRIMARY KEY NOT NULL CHECK(id = 'config'),
    language TEXT NOT NULL,
    theme TEXT NOT NULL CHECK(theme IN ('light', 'dark', 'auto')),
    auto_save BOOLEAN NOT NULL,
    default_browser TEXT NOT NULL CHECK(default_browser IN ('Chrome', 'Firefox', 'Edge', 'Safari')),
    headless BOOLEAN NOT NULL,
    web_driver_path TEXT,
    max_history INTEGER NOT NULL CHECK(max_history >= 1),
    execution_mode TEXT NOT NULL CHECK(execution_mode IN ('serial', 'concurrent')),
    max_concurrent_tests INTEGER NOT NULL CHECK(max_concurrent_tests BETWEEN 1 AND 10),
    llm_provider TEXT NOT NULL CHECK(llm_provider IN ('openai', 'gemini')),
    llm_api_key TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- Browser Info (Cache)
CREATE TABLE browser_info (
    browser_type TEXT PRIMARY KEY NOT NULL CHECK(browser_type IN ('Chrome', 'Firefox', 'Edge', 'Safari')),
    version TEXT NOT NULL,
    available BOOLEAN NOT NULL,
    driver_path TEXT,
    last_detected TEXT NOT NULL
);

-- Execution Logs
CREATE TABLE execution_logs (
    id TEXT PRIMARY KEY NOT NULL,
    execution_id TEXT NOT NULL REFERENCES test_executions(id) ON DELETE CASCADE,
    timestamp TEXT NOT NULL,
    level TEXT NOT NULL CHECK(level IN ('INFO', 'WARN', 'ERROR', 'DEBUG', 'SUCCESS')),
    message TEXT NOT NULL CHECK(length(message) > 0),
    details TEXT CHECK(details IS NULL OR json_valid(details))
);

CREATE INDEX idx_execution_logs_execution_id ON execution_logs(execution_id);
CREATE INDEX idx_execution_logs_timestamp ON execution_logs(timestamp DESC);
CREATE INDEX idx_execution_logs_level ON execution_logs(level);

-- Automation Steps
CREATE TABLE automation_steps (
    id TEXT PRIMARY KEY NOT NULL,
    test_case_id TEXT NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
    order INTEGER NOT NULL CHECK(order >= 1),
    action TEXT NOT NULL CHECK(action IN ('navigate', 'input', 'click', 'wait', 'verify', 'scroll', 'condition', 'loop')),
    target_selector TEXT,
    value TEXT,
    description TEXT NOT NULL CHECK(length(description) > 0),
    agent_role TEXT CHECK(agent_role IN ('planner', 'observer', 'executor', 'verifier')),
    reasoning TEXT,
    selenium_code TEXT,
    execution_result TEXT CHECK(execution_result IN ('pending', 'success', 'failed', 'skipped')),
    parent_step_id TEXT REFERENCES automation_steps(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL
);

CREATE INDEX idx_automation_steps_test_case_id ON automation_steps(test_case_id);
CREATE INDEX idx_automation_steps_order ON automation_steps(test_case_id, order);
CREATE INDEX idx_automation_steps_parent_step_id ON automation_steps(parent_step_id);

-- Initial Configuration (Insert default config)
INSERT INTO app_configuration (id, language, theme, auto_save, default_browser, headless, web_driver_path, max_history, execution_mode, max_concurrent_tests, llm_provider, llm_api_key, updated_at)
VALUES ('config', 'zh-CN', 'light', true, 'Chrome', false, NULL, 100, 'serial', 5, 'openai', '', datetime('now'));
```

---

## Validation Strategy

### Database-Level Validation
- CHECK constraints for enum values and ranges
- NOT NULL constraints for required fields
- Foreign key constraints for referential integrity
- JSON validation for tags and details fields

### Application-Level Validation
- UUID format validation for IDs
- URL format validation for target_url
- ISO 8601 datetime format validation
- JSON structure validation for complex fields
- Business logic validation (status transitions, etc.)

### Testing Strategy
- Unit tests for each entity's validation logic
- Integration tests for database constraints
- Property-based tests with proptest for edge cases (100+ iterations)
- Migration tests for schema changes

---

## Performance Considerations

### Query Optimization
- Indexed frequently queried columns (status, timestamps, foreign keys)
- Composite indexes for common query patterns (test_case_id + order)
- Query batching for list operations (test case lists, execution logs)

### Data Retention
- Permanent retention as per specification (no automatic cleanup)
- Manual deletion API for storage management (FR-002.2)
- Consider archiving old data to separate database if needed in future

### Caching
- BrowserInfo table acts as cache for browser detection
- Consider in-memory cache for frequently accessed configuration
- Connection pooling with SQLx for performance

---

## Security Considerations

### Encryption
- LLM API keys encrypted with AES-256-GCM (FR-023)
- Use Rust crate: `aes-gcm` with password-based key derivation
- Never log or expose API keys in plaintext (FR-024)

### Access Control
- Single-user architecture (no row-level security needed)
- All operations validated through Tauri IPC commands
- File system access limited to necessary directories via Tauri capabilities

### Data Protection
- SQLite database file permissions restricted to application user
- Sensitive test credentials stored encrypted if required
- Exported JSON/HTML reports sanitize sensitive data
