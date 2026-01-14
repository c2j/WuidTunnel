# Data Model: Merge tobemerge Functionality

**Feature**: Merge tobemerge functionality into main directory
**Date**: 2026-01-13

## Overview

This data model defines the entities that will be integrated from tobemerge (WuidTunnel_Backend and WuidTunnel_Frontend) into the main directory. The model covers test case management, test execution, results tracking, configuration, and related functionality.

## Entities

### 1. TestCase

**Purpose**: Stores test case definitions, requirements, and configuration.

**Fields**:
- `id` (string, UUID): Unique identifier for the test case
- `name` (string): Human-readable test case name
- `description` (string): Detailed description of the test case
- `requirement_text` (text): Natural language test requirement
- `target_url` (string): URL or path to target application under test
- `browser_type` (enum): Browser type (Chrome, Firefox, Edge, Safari)
- `timeout_seconds` (integer): Maximum allowed execution time in seconds
- `status` (enum): Test case status (draft, ready, archived)
- `created_at` (datetime): Creation timestamp
- `updated_at` (datetime): Last modification timestamp
- `tags` (array of strings): User-defined tags for categorization

**Relationships**:
- One-to-Many with TestExecution: A test case can have multiple execution records
- Many-to-One with Configuration: A test case uses one configuration profile

**Validation Rules**:
- `name` MUST be non-empty
- `requirement_text` MUST be non-empty
- `target_url` MUST be valid URL or file path
- `timeout_seconds` MUST be positive integer (>= 1)
- `browser_type` MUST be one of supported values

**State Transitions**:
```
draft → ready → (archived or back to draft)
       ↓
   (executing) → completed or failed
```

### 2. TestExecution

**Purpose**: Tracks individual test execution instances with status and metadata.

**Fields**:
- `id` (string, UUID): Unique identifier for the execution
- `test_case_id` (string, foreign key): Reference to TestCase
- `status` (enum): Execution status (running, completed, failed, cancelled)
- `start_time` (datetime): When execution started
- `end_time` (datetime, optional): When execution finished
- `duration_seconds` (integer, optional): Total execution time
- `browser_session_id` (string, optional): Browser session identifier
- `created_at` (datetime): Creation timestamp

**Relationships**:
- Many-to-One with TestCase: Many executions can reference one test case
- One-to-Many with ExecutionResult: An execution produces multiple result items
- One-to-One with BrowserSession: An execution uses one browser session

**Validation Rules**:
- `test_case_id` MUST reference an existing TestCase
- `status` MUST be one of supported values
- `start_time` MUST be set before status becomes 'running'
- `end_time` MUST be set when status becomes 'completed' or 'failed'

**State Transitions**:
```
scheduled → running → (completed or failed)
         ↓
      (cancelled at any time)
```

### 3. ExecutionResult

**Purpose**: Stores detailed results from test execution, including individual step results and final outcomes.

**Fields**:
- `id` (string, UUID): Unique identifier for the result
- `execution_id` (string, foreign key): Reference to TestExecution
- `overall_success` (boolean): Whether the entire test passed or failed
- `pass_count` (integer): Number of successful verification points
- `fail_count` (integer): Number of failed verification points
- `total_verification_points` (integer): Total number of verification points
- `screenshot_path` (string, optional): Path to execution screenshot
- `error_message` (text, optional): Error description if test failed
- `summary` (text): Human-readable result summary
- `created_at` (datetime): Creation timestamp

**Relationships**:
- Many-to-One with TestExecution: Many results can reference one execution
- One-to-Many with VerificationPoint: A result contains multiple verification points
- One-to-Many with InteractionLog: A result references multiple interaction logs

**Validation Rules**:
- `execution_id` MUST reference an existing TestExecution
- `pass_count` + `fail_count` MUST equal `total_verification_points`
- `overall_success` MUST be true if `pass_count` equals `total_verification_points`

### 4. VerificationPoint

**Purpose**: Individual verification points from the test oracle, indicating what was checked.

**Fields**:
- `id` (string, UUID): Unique identifier for the point
- `result_id` (string, foreign key): Reference to ExecutionResult
- `description` (string): What was verified
- `expected_value` (string, optional): Expected outcome
- `actual_value` (string, optional): Actual outcome
- `status` (enum): Verification status (passed, failed, skipped)
- `confidence` (float, optional): Confidence score (0.0 to 1.0)
- `explanation` (text, optional): Explanation of verification result

**Relationships**:
- Many-to-One with ExecutionResult: Many points reference one result

**Validation Rules**:
- `result_id` MUST reference an existing ExecutionResult
- `status` MUST be one of supported values
- `confidence` MUST be between 0.0 and 1.0 if provided

### 5. InteractionLog

**Purpose**: Logs individual GUI interactions performed during test execution.

**Fields**:
- `id` (string, UUID): Unique identifier for the log entry
- `execution_id` (string, foreign key): Reference to TestExecution
- `action_type` (enum): Type of action (navigate, click, input, wait, scroll, verify, screenshot)
- `element_selector` (string, optional): CSS selector or XPath for targeted element
- `value` (string, optional): Input value or action parameter
- `timestamp` (datetime): When the action was performed
- `success` (boolean): Whether the action succeeded
- `error_message` (text, optional): Error description if action failed
- `duration_milliseconds` (integer, optional): Time taken to perform action
- `screenshot_before` (string, optional): Screenshot path before action
- `screenshot_after` (string, optional): Screenshot path after action

**Relationships**:
- Many-to-One with TestExecution: Many logs reference one execution

**Validation Rules**:
- `execution_id` MUST reference an existing TestExecution
- `action_type` MUST be one of supported values
- `timestamp` MUST be set
- `duration_milliseconds` MUST be positive if provided

### 6. Configuration

**Purpose**: Stores user configuration settings for application behavior and preferences.

**Fields**:
- `id` (string, UUID): Unique identifier for configuration
- `key` (string): Configuration key name
- `value` (text): Configuration value (JSON serialized for complex values)
- `category` (enum): Configuration category (browser, execution, ui, system)
- `description` (string, optional): Human-readable description
- `updated_at` (datetime): Last modification timestamp

**Relationships**:
- Many-to-One with TestCase: Many test cases can reference one configuration

**Validation Rules**:
- `key` MUST be unique within category
- `value` MUST be valid JSON if complex type
- `category` MUST be one of supported values

### 7. BrowserSession

**Purpose**: Tracks active browser automation sessions for cleanup and management.

**Fields**:
- `id` (string, UUID): Unique session identifier
- `browser_type` (enum): Browser type (Chrome, Firefox, Edge, Safari)
- `driver_status` (enum): WebDriver driver status (idle, active, error)
- `started_at` (datetime): Session start time
- `last_activity_at` (datetime, optional): Last activity timestamp
- `session_data` (text, optional): Additional session metadata (JSON)

**Validation Rules**:
- `browser_type` MUST be one of supported browser types
- `started_at` MUST be set

### 8. PageObservation

**Purpose**: Stores observations of GUI elements identified by the Observer Agent.

**Fields**:
- `id` (string, UUID): Unique identifier for the observation
- `test_case_id` (string, foreign key): Reference to TestCase
- `page_url` (string): URL of the observed page
- `elements_count` (integer): Number of elements identified
- `observation_data` (text): Serialized element observations (JSON)
- `created_at` (datetime): Observation timestamp

**Relationships**:
- Many-to-One with TestCase: Many observations reference one test case

**Validation Rules**:
- `test_case_id` MUST reference an existing TestCase
- `page_url` MUST be valid URL
- `elements_count` MUST be non-negative

### 9. AutomationStep

**Purpose**: Represents individual steps in an automated test plan generated by the Planner Agent.

**Fields**:
- `id` (string, UUID): Unique step identifier
- `test_case_id` (string, foreign key): Reference to TestCase
- `order` (integer): Execution order (1, 2, 3, ...)
- `action_type` (enum): Action type (navigate, click, input, wait, scroll, verify)
- `target_selector` (string, optional): CSS selector or XPath
- `value` (string, optional): Input value or expected result
- `description` (string): Human-readable step description
- `agent_role` (enum): Which agent generated this step (planner, executor)
- `conditional_logic` (text, optional): Condition evaluation logic (JSON)

**Relationships**:
- Many-to-One with TestCase: Many steps reference one test case

**Validation Rules**:
- `test_case_id` MUST reference an existing TestCase
- `order` MUST be positive integer
- `action_type` MUST be one of supported values

## Entity Relationship Diagram

```
TestCase
  ├── TestExecution (1:N)
  │     ├── ExecutionResult (1:N)
  │     │     ├── VerificationPoint (1:N)
  │     │     └── InteractionLog (1:N)
  │     └── BrowserSession (1:1)
  ├── Configuration (N:1)
  ├── PageObservation (1:N)
  └── AutomationStep (1:N)
```

## Database Schema Considerations

### Primary Keys

All entities use UUID-based primary keys (string type):
- Ensures uniqueness across distributed systems
- Supports future scaling and sharding needs
- Generated using UUID v4 format

### Indexes

Recommended indexes for query performance:
- `test_cases`: index on `created_at`, `status`
- `test_executions`: index on `test_case_id`, `created_at`
- `execution_results`: index on `execution_id`
- `interaction_logs`: index on `execution_id`, `timestamp`
- `configurations`: unique index on `(key, category)`

### Foreign Key Constraints

- All foreign keys MUST have ON DELETE CASCADE or SET NULL based on business rules
- Example: TestExecution.test_case_id should CASCADE if TestCase is deleted (retain history)
- Example: VerificationPoint.result_id should CASCADE if ExecutionResult is deleted

### Data Integrity

- All datetime fields MUST use timezone-aware storage (UTC recommended)
- All boolean fields MUST have explicit default values
- All optional fields MUST be nullable in database schema
- All text fields with unknown length should use TEXT type with reasonable limits

## Migration Strategy

### Initial Migration

When merging tobemerge database layer:
1. Create all tables in proper order (parents before children)
2. Insert default configuration values
3. Set up indexes for performance
4. Validate foreign key constraints

### Schema Versioning

Consider adding a `schema_version` table to track database migrations:
- Current version: 1 (from tobemerge)
- Future migrations can version schema changes
- Allows safe upgrades without data loss

## Notes

### Entity Source

Entities are derived from:
- WuidTunnel_Backend/src/models.rs (~25k lines)
- WuidTunnel_Backend/src/database.rs (~28k lines)
- WuidTunnel_Frontend/types.ts
- Requirements specification FR-001 through FR-016

### Adaptation for Main Directory

All entities are designed to work with:
- SQLx for database operations (to be added to main's Cargo.toml)
- SQLite for storage (compatible with Tauri 1.8)
- Rust type system for compile-time safety
- TypeScript for frontend type definitions

### Validation

All validation rules MUST be enforced at:
- **Application layer**: Before database operations
- **Database layer**: Using constraints and triggers
- **Frontend layer**: Before sending data to backend

### Testing Considerations

Each entity MUST have corresponding test cases covering:
- CRUD operations (create, read, update, delete)
- Validation rule enforcement
- Foreign key constraint enforcement
- State transition logic
