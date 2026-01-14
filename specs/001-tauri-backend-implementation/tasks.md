---

# Tasks: Tauri Backend Implementation

**Input**: Design documents from `/specs/001-tauri-backend-implementation/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/
**Tests**: Tests are REQUIRED per constitution (Test-Driven Excellence is NON-NEGOTIABLE)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root
- **Web app**: `backend/src/`, `frontend/src/`
- **Mobile**: `api/src/`, `ios/src/` or `android/src/`
- Paths shown below assume single project - adjust based on plan.md structure

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create src-tauri directory structure with src/, tests/unit/, tests/integration/, tests/property/ subdirectories
- [ ] T002 Initialize Rust project with Cargo.toml including Tauri 1.8, SQLx 0.7, thirtyfour 0.32, Tokio 1.0, Serde 1.0, async-openai, reqwest, aes-gcm, tokio-retry, thiserror, tarpaulin, tera dependencies
- [ ] T003 [P] Configure Rust toolchain: rustfmt for code formatting, clippy for linting, cargo-tarpaulin for coverage measurement
- [ ] T004 [P] Create src-tauri/src/main.rs with basic Tauri application scaffold and empty invoke_handler
- [ ] T005 Create data/ directory for SQLite database file and add to .gitignore

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T006 Implement error handling module in src-tauri/src/error.rs with WuidTunnelError enum (Database, Llm, Driver, Validation variants) using thiserror crate
- [ ] T007 [P] Implement encryption module in src-tauri/src/encryption.rs with AES-256-GCM encryption/decryption functions for LLM API keys using aes-gcm crate
- [ ] T008 Create database connection pool and migrations in src-tauri/src/database.rs with SQLx SQLite support, connection pooling, and migration runner
- [ ] T009 Create database schema migration file in src-tauri/migrations/001_initial_schema.sql with all 7 tables (test_cases, test_executions, browser_sessions, app_configuration, browser_info, execution_logs, automation_steps)
- [ ] T010 Implement shared data types and enums in src-tauri/src/models.rs (BrowserType, TestStatus, ExecutionStatusType, ActionType, AgentRole) with Serde serialization support
- [ ] T011 [P] Register all Tauri commands in src-tauri/src/main.rs invoke_handler (empty implementations to start)
- [ ] T012 [P] Create test database setup utilities in tests/common/mod.rs for unit and integration tests
- [ ] T013 [P] Configure structured logging in src-tauri/src/lib.rs with log levels (DEBUG, INFO, WARN, ERROR, SUCCESS) and file/console output

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Test Case Lifecycle Management (Priority: P1) 🎯 MVP

**Goal**: Users can create, edit, view, and delete test cases with LLM-generated automation steps

**Independent Test**: Can create a test case with natural language requirements, edit it to add tags, view it in the list, and delete it when done. All CRUD operations persist correctly across application restarts.

### Tests for User Story 1 (REQUIRED - Constitution mandates TDD)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T014 [P] [US1] Write unit test for TestCase model validation in tests/unit/models_test.rs validating name length, URL format, timeout range, status enum, browser type enum
- [ ] T015 [P] [US1] Write unit test for AutomationStep model validation in tests/unit/models_test.rs validating action enum, order constraints, parent_step reference
- [ ] T016 [P] [US1] Write unit test for LLM requirement parsing in tests/unit/requirement_parser_test.rs with 100+ property-based test iterations using proptest
- [ ] T017 [P] [US1] Write integration test for create_test_case command in tests/integration/commands_test.rs verifying database persistence and LLM integration
- [ ] T018 [P] [US1] Write integration test for update_test_case command in tests/integration/commands_test.rs verifying partial updates and LLM regeneration
- [ ] T019 [P] [US1] Write integration test for delete_test_case command in tests/integration/commands_test.rs verifying cascade deletion of automation_steps
- [ ] T020 [P] [US1] Write integration test for get_test_cases command in tests/integration/commands_test.rs verifying list ordering and max_history limit

### Implementation for User Story 1

- [ ] T021 [P] [US1] Create LLM client module in src-tauri/src/core/llm_client.rs with OpenAI and Google Gemini API support, async API calls, and tokio-retry with exponential backoff
- [ ] T022 [P] [US1] Create LLM requirement parser in src-tauri/src/core/requirement_parser.rs with prompt engineering for Chinese language, structured data extraction (URL, actions, verifications), and Selenium code generation
- [ ] T023 [P] [US1] Implement iterative LLM-WebDriver loop in src-tauri/src/core/planner_agent.rs with step-by-step generation, user intervention support (ASK_USER marker), and Robot Framework script generation
- [ ] T024 [US1] Implement database CRUD operations for TestCase in src-tauri/src/database.rs including create, read, update, delete, and queries with indexes
- [ ] T025 [US1] Implement database CRUD operations for AutomationStep in src-tauri/src/database.rs including batch insert for generated steps, order-based queries, and parent_step handling
- [ ] T026 [US1] Implement create_test_case Tauri command in src-tauri/src/commands.rs with LLM API validation, requirement parsing, automation step generation, and database persistence
- [ ] T027 [US1] Implement get_test_cases Tauri command in src-tauri/src/commands.rs with max_history limit from configuration and updated_at ordering
- [ ] T028 [US1] Implement update_test_case Tauri command in src-tauri/src/commands.rs with partial update support, LLM regeneration if requirement_text changed, and auto-save
- [ ] T029 [US1] Implement delete_test_case Tauri command in src-tauri/src/commands.rs with validation (not currently executing) and cascade deletion
- [ ] T030 [US1] Add error handling and user-friendly messages for all test case management commands in src-tauri/src/commands.rs with Chinese language support and actionable guidance

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Automated Test Execution (Priority: P1)

**Goal**: Users can execute test cases and monitor progress in real-time with detailed logs and results

**Independent Test**: Can select a test case, start execution, monitor real-time progress updates, view execution results with step-by-step outcomes, verification points, and screenshots, and cancel execution if needed.

### Tests for User Story 2 (REQUIRED - Constitution mandates TDD)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T031 [P] [US2] Write unit test for TestExecution model validation in tests/unit/models_test.rs validating status transitions, progress percentage, step tracking
- [ ] T032 [P] [US2] Write unit test for ExecutionLog model validation in tests/unit/models_test.rs validating log levels, JSON details validation
- [ ] T033 [P] [US2] Write unit test for WebDriver client wrapper in tests/unit/webdriver_test.rs with mock thirtyfour driver
- [ ] T034 [P] [US2] Write integration test for execute_test command in tests/integration/commands_test.rs verifying browser session creation, step execution, progress tracking
- [ ] T035 [P] [US2] Write integration test for get_execution_status command in tests/integration/commands_test.rs verifying real-time progress updates
- [ ] T036 [P] [US2] Write integration test for cancel_execution command in tests/integration/commands_test.rs verifying graceful shutdown and cleanup
- [ ] T037 [P] [US2] Write integration test for get_execution_result command in tests/integration/commands_test.rs verifying complete result compilation with logs and screenshots

### Implementation for User Story 2

- [ ] T038 [P] [US2] Create WebDriver client wrapper in src-tauri/src/core/webdriver_client.rs with thirtyfour integration, element caching for <1s lookup, and timeout handling
- [ ] T039 [P] [US2] Create executor agent in src-tauri/src/core/executor_agent.rs with step execution logic (navigate, click, input, wait, verify, scroll), Selenium code evaluation, and error handling
- [ ] T040 [P] [US2] Create monitor agent in src-tauri/src/core/monitor_agent.rs with progress tracking, execution log generation, screenshot capture at key points, and timeout enforcement
- [ ] T041 [P] [US2] Create verification module in src-tauri/src/core/verification_module.rs with verification point evaluation, result comparison, and pass/fail determination
- [ ] T042 [US2] Implement database CRUD operations for TestExecution in src-tauri/src/database.rs including creation, status updates, progress tracking, and result compilation
- [ ] T043 [US2] Implement database CRUD operations for ExecutionLog in src-tauri/src/database.rs including batch insert for logs, level-based queries, and timestamp ordering
- [ ] T044 [US2] Implement execute_test Tauri command in src-tauri/src/commands.rs with browser session creation (or reuse), step execution loop, real-time progress updates, and timeout enforcement
- [ ] T045 [US2] Implement get_execution_status Tauri command in src-tauri/src/commands.rs with current status and progress retrieval
- [ ] T046 [US2] Implement cancel_execution Tauri command in src-tauri/src/commands.rs with graceful shutdown, browser session cleanup, and status update
- [ ] T047 [US2] Implement get_execution_result Tauri command in src-tauri/src/commands.rs with complete result compilation including steps, logs, verification points, and base64-encoded screenshots

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Browser Session Management (Priority: P2)

**Goal**: Users can manage browser sessions including detecting available browsers, starting sessions, and stopping sessions with proper cleanup

**Independent Test**: Can check available browsers and see versions and availability status, start a browser session (with/without headless), perform navigation, and stop the session with resource cleanup.

### Tests for User Story 3 (REQUIRED - Constitution mandates TDD)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T048 [P] [US3] Write unit test for BrowserSession model validation in tests/unit/models_test.rs validating status transitions, browser type enum, timestamp constraints
- [ ] T049 [P] [US3] Write unit test for BrowserInfo model validation in tests/unit/models_test.rs validating version format, availability boolean, driver path validation
- [ ] T050 [P] [US3] Write integration test for get_available_browsers command in tests/integration/commands_test.rs verifying browser detection, version extraction, driver path detection
- [ ] T051 [P] [US3] Write integration test for start_browser_session command in tests/integration/commands_test.rs verifying session creation, WebDriver launch, session ID return
- [ ] T052 [P] [US3] Write integration test for stop_browser_session command in tests/integration/commands_test.rs verifying graceful shutdown, resource cleanup, status update

### Implementation for User Story 3

- [ ] T053 [P] [US3] Create browser manager in src-tauri/src/core/browser_manager.rs with thirtyfour session management, browser type detection (Chrome, Firefox, Edge, Safari), version extraction, and WebDriver driver detection
- [ ] T054 [US3] Implement database CRUD operations for BrowserSession in src-tauri/src/database.rs including creation, status updates, closure tracking, and cleanup
- [ ] T055 [US3] Implement database CRUD operations for BrowserInfo in src-tauri/src/database.rs including upsert for cache, last detected timestamp, and driver path storage
- [ ] T056 [US3] Implement get_available_browsers Tauri command in src-tauri/src/commands.rs with system browser scanning, version detection, driver path detection, and cache updates
- [ ] T057 [US3] Implement start_browser_session Tauri command in src-tauri/src/commands.rs with WebDriver session creation via thirtyfour, session ID generation, and database persistence
- [ ] T058 [US3] Implement stop_browser_session Tauri command in src-tauri/src/commands.rs with graceful WebDriver shutdown, resource cleanup, and status update

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: User Story 4 - Configuration Management (Priority: P2)

**Goal**: Users can customize application settings including language, theme, browser preferences, execution mode, and LLM provider with encrypted API keys

**Independent Test**: Can view current configuration with all settings, modify settings (language, theme, default browser, LLM provider/API key), save changes, and verify they persist and apply immediately with auto-save working.

### Tests for User Story 4 (REQUIRED - Constitution mandates TDD)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T059 [P] [US4] Write unit test for AppConfiguration model validation in tests/unit/models_test.rs validating enum values (theme, browser type, execution mode, LLM provider), constraint ranges, encryption validation
- [ ] T060 [P] [US4] Write unit test for encryption/decryption functions in tests/unit/encryption_test.rs with 100+ property-based test iterations using proptest
- [ ] T061 [P] [US4] Write integration test for get_configuration Tauri command in tests/integration/commands_test.rs verifying configuration retrieval, API key masking
- [ ] T062 [P] [US4] Write integration test for update_configuration Tauri command in tests/integration/commands_test.rs validating encryption, API key validation via test call, immediate application of changes

### Implementation for User Story 4

- [ ] T063 [P] [US4] Implement database CRUD operations for AppConfiguration in src-tauri/src/database.rs with singleton pattern, validation on update, and immediate application
- [ ] T064 [US4] Implement get_configuration Tauri command in src-tauri/src/commands.rs with configuration retrieval, API key decryption, and masking (**** in response)
- [ ] T065 [US4] Implement update_configuration Tauri command in src-tauri/src/commands.rs with validation, API key encryption via encryption.rs, API key validation (test call), and immediate persistence
- [ ] T066 [US4] Integrate configuration changes into existing commands (execute_test uses default_browser, create_test_case uses LLM provider) in src-tauri/src/commands.rs

**Checkpoint**: All user stories should now be independently functional

---

## Phase 7: User Story 5 - System Health Validation (Priority: P3)

**Goal**: Users can validate system components (Tauri API, database, WebDriver, IPC, LLM API) and receive clear status indicators with actionable guidance

**Independent Test**: Can run system validation and see status for all components (ok/warning/error) with specific error messages and fix suggestions, and get system info (platform, versions, database size, active sessions, total test cases).

### Tests for User Story 5 (REQUIRED - Constitution mandates TDD)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T067 [P] [US5] Write unit test for ComponentStatus struct in tests/unit/models_test.rs validating status enum (ok/warn/error) and message format
- [ ] T068 [P] [US5] Write integration test for validate_system Tauri command in tests/integration/commands_test.rs verifying component checking, status reporting, detailed error messages
- [ ] T069 [P] [US5] Write integration test for get_system_info Tauri command in tests/integration/commands_test.rs verifying system information collection, OS detection, database size calculation

### Implementation for User Story 5

- [ ] T070 [P] [US5] Implement validate_system Tauri command in src-tauri/src/commands.rs with Tauri API ping test, database connectivity test, WebDriver availability test, IPC communication test, LLM API test (if configured)
- [ ] T071 [P] [US5] Implement get_system_info Tauri command in src-tauri/src/commands.rs with platform detection (OS, version), Tauri version, Rust version, database file size calculation, active session count, total test case count
- [ ] T072 [US5] Add detailed error messages with actionable guidance for each component in src-tauri/src/commands.rs with Chinese language support

**Checkpoint**: All user stories should now be independently functional

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T073 [P] Implement export_execution_result Tauri command in src-tauri/src/commands.rs with JSON serialization of complete execution result, file export, and path return
- [ ] T074 [P] Implement generate_html_report Tauri command in src-tauri/src/commands.rs with tera template rendering, HTML generation with embedded CSS, step-by-step results, screenshots, and logs
- [ ] T075 [P] Add serial/concurrent execution mode logic in src-tauri/src/commands.rs (execute_test) with queue management for serial mode, concurrent limit enforcement, and session pool management
- [ ] T076 [P] Add tokio-retry with exponential backoff to all network operations in src-tauri/src/core/llm_client.rs and src-tauri/src/core/webdriver_client.rs
- [ ] T077 [P] Run cargo test to verify all unit and integration tests pass
- [ ] T078 [P] Run cargo tarpaulin to verify test coverage >= 80% baseline
- [ ] T079 [P] Run cargo clippy to verify no warnings or errors
- [ ] T080 [P] Run cargo fmt to verify code formatting compliance
- [ ] T081 Create 24-hour stability test in tests/stability/soak_test.rs with synthetic workload, memory monitoring, CPU monitoring, and automatic failure reporting
- [ ] T082 Update AGENTS.md with new technologies (Rust 1.75+, Tauri 1.8, SQLx, thirtyfour, Tokio, Serde, async-openai/reqwest, aes-gcm)
- [ ] T083 Update quickstart.md with any additional setup instructions discovered during implementation
- [ ] T084 Create GitHub Actions workflow in .github/workflows/test.yml with platform matrix (Windows, macOS, Linux), caching, test execution, and deployment

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1 - Test Case Lifecycle Management)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1 - Automated Test Execution)**: Can start after Foundational (Phase 2) - Integrates with US1 test cases but should be independently testable
- **User Story 3 (P2 - Browser Session Management)**: Can start after Foundational (Phase 2) - Used by US2 (execution) but should be independently testable
- **User Story 4 (P2 - Configuration Management)**: Can start after Foundational (Phase 2) - Used by all stories but should be independently testable
- **User Story 5 (P3 - System Health Validation)**: Can start after Foundational (Phase 2) - No dependencies on other stories

### Within Each User Story

- Tests MUST be written and FAIL before implementation (TDD)
- Database models before commands
- Core modules (llm_client, requirement_parser, planner_agent, executor_agent, etc.) before command implementations
- Command implementations after dependencies complete
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel (T001-T005)
- All Foundational tasks marked [P] can run in parallel (T006-T013)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows):
  - US1: T014-T030
  - US2: T031-T047
  - US3: T048-T058
  - US4: T059-T066
  - US5: T067-T072
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "T014 [P] [US1] Write unit test for TestCase model validation in tests/unit/models_test.rs"
Task: "T015 [P] [US1] Write unit test for AutomationStep model validation in tests/unit/models_test.rs"
Task: "T016 [P] [US1] Write unit test for LLM requirement parsing in tests/unit/requirement_parser_test.rs"

# Launch all core modules for User Story 1 together:
Task: "T021 [P] [US1] Create LLM client module in src-tauri/src/core/llm_client.rs"
Task: "T022 [P] [US1] Create LLM requirement parser in src-tauri/src/core/requirement_parser.rs"
Task: "T023 [P] [US1] Implement iterative LLM-WebDriver loop in src-tauri/src/core/planner_agent.rs"

# Launch all command implementations for User Story 1 together:
Task: "T026 [US1] Implement create_test_case Tauri command in src-tauri/src/commands.rs"
Task: "T027 [US1] Implement get_test_cases Tauri command in src-tauri/src/commands.rs"
Task: "T028 [US1] Implement update_test_case Tauri command in src-tauri/src/commands.rs"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T005)
2. Complete Phase 2: Foundational (T006-T013) - CRITICAL - blocks all stories
3. Complete Phase 3: User Story 1 (T014-T030)
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Add User Story 5 → Test independently → Deploy/Demo
7. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together (T001-T013)
2. Once Foundational is done:
   - Developer A: User Story 1 (T014-T030)
   - Developer B: User Story 2 (T031-T047)
   - Developer C: User Story 3 (T048-T058)
   - Developer D: User Story 4 (T059-T066)
   - Developer E: User Story 5 (T067-T072)
3. Stories complete and integrate independently
4. Team completes Polish phase together (T073-T084)

---

## Summary

**Total Tasks**: 84 tasks
**Task Distribution**:
- Phase 1 (Setup): 5 tasks
- Phase 2 (Foundational): 8 tasks
- Phase 3 (User Story 1): 17 tasks (7 tests + 10 implementations)
- Phase 4 (User Story 2): 17 tasks (7 tests + 10 implementations)
- Phase 5 (User Story 3): 11 tasks (5 tests + 6 implementations)
- Phase 6 (User Story 4): 10 tasks (4 tests + 6 implementations)
- Phase 7 (User Story 5): 6 tasks (3 tests + 3 implementations)
- Phase 8 (Polish): 10 tasks

**Parallel Opportunities**:
- Phase 1: 5 parallel tasks
- Phase 2: 8 parallel tasks
- Phase 3-7: Multiple parallel opportunities within each user story
- User stories can be developed in parallel by different team members

**MVP Scope**: User Story 1 only (Phase 1 + Phase 2 + Phase 3) = 30 tasks

**Independent Test Criteria**:
- US1: Create, edit, view, delete test cases with LLM-generated steps and verify persistence
- US2: Execute test case, monitor progress, view results with logs/screenshots, cancel execution
- US3: Detect browsers, start session, navigate, stop session with cleanup
- US4: View configuration, modify settings, save with encryption, verify immediate application
- US5: Run system validation, view component statuses with actionable messages, get system info

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Tests MUST fail before implementing (TDD per constitution)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Test coverage must be ≥80% before polish phase
- All error messages must be in Chinese with actionable guidance
- All network operations must use tokio-retry with exponential backoff
- LLM API keys must never be exposed in plaintext
