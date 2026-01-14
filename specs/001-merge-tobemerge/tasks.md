---

description: "Task list template for feature implementation"
---

# Tasks: Merge tobemerge Functionality into Main Directory

**Input**: Design documents from `/specs/001-merge-tobemerge/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), data-model.md (required for entities), research.md (decisions), quickstart.md (testing scenarios)

**Tests**: The examples below include test tasks. Tests are OPTIONAL - only include them if explicitly requested in the feature specification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions
- Tests use exact file paths with test files

## Path Conventions

- **Single project**: `src-tauri/src/`, `frontend/src/`
- **Paths shown below** use repository root as base
- **Backend source**: `src-tauri/src/`
- **Frontend source**: `frontend/src/`

<!-- 
  ============================================================================
  IMPORTANT: The tasks below are organized by user story to enable
  independent implementation and testing.
  
  Phase 1: Setup - Project initialization
  Phase 2: Foundational - Blocking prerequisites for all user stories
  Phase 3-7: User Stories - Each story can be implemented independently
  Phase 8: Polish - Cross-cutting improvements
  ============================================================================
-->

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure for merging tobemerge functionality

- [X] T001 Create project structure in src-tauri/src/core/ for backend automation agents
- [X] T002 Create tests directory structure in tests/ (contract, integration, unit)
- [X] T003 Add SQLx dependency to src-tauri/Cargo.toml for SQLite database
- [X] T004 Add thirtyfour dependency to src-tauri/Cargo.toml for WebDriver
- [X] T005 Add tokio dependency to src-tauri/Cargo.toml for async runtime
- [X] T006 Add thiserror dependency to src-tauri/Cargo.toml for error handling
- [X] T007 Add proptest dependency to src-tauri/Cargo.toml for property-based testing
- [X] T008 Update src-tauri/Cargo.toml with all new dependencies
- [X] T009 Run cargo build to verify dependencies compile correctly
- [X] T010 Run cargo test to ensure basic setup passes
- [X] T011 Update frontend package.json with missing dependencies if any
- [X] T012 Run npm install to update frontend dependencies
- [X] T013 Run npm run build to verify frontend compiles

**Checkpoint**: Setup complete - all dependencies installed and basic structure in place

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T020 [US1] Copy models.rs from tobemerge to src-tauri/src/models.rs
- [X] T021 [US1] Copy database.rs from tobemerge to src-tauri/src/database.rs
- [X] T022 [US1] Copy error.rs from tobemerge to src-tauri/src/error.rs
- [X] T023 [US1] Copy commands.rs from tobemerge to src-tauri/src/commands.rs
- [X] T024 [US1] Copy all core agent files from tobemerge to src-tauri/src/core/
  - [X] T025 [US1] Copy requirement_parser.rs to src-tauri/src/core/
  - [X] T026 [US1] Copy observer_agent.rs to src-tauri/src/core/
  - [X] T027 [US1] Copy executor_agent.rs to src-tauri/src/core/
  - [X] T028 [US1] Copy planner_agent.rs to src-tauri/src/core/
  - [X] T029 [US1] Copy monitor_agent.rs to src-tauri/src/core/
  - [X] T030 [US1] Copy verification_module.rs to src-tauri/src/core/
  - [X] T031 [US1] Copy browser_manager.rs to src-tauri/src/core/
  - [X] T032 [US1] Copy webdriver_client.rs to src-tauri/src/core/
- [X] T033 [US1] Update src-tauri/src/lib.rs to register all Tauri commands from commands.rs
- [X] T034 [US1] Update src-tauri/src/main.rs to call Tauri setup from lib.rs
- [X] T035 [US1] Run cargo test on src-tauri to verify all Rust code compiles
- [X] T036 [US2] Copy all page components from tobemerge/WuidTunnel_Frontend/pages/ to frontend/src/pages/
  - [X] T037 [P] [US2] Copy Dashboard.tsx to frontend/src/pages/
  - [X] T038 [P] [US2] Copy TestCaseManager.tsx to frontend/src/pages/
  - [X] T039 [P] [US2] Copy ExecutionCenter.tsx to frontend/src/pages/
  - [X] T040 [P] [US2] Copy TestCreator.tsx to frontend/src/pages/
  - [X] T041 [P] [US2] Copy Configuration.tsx to frontend/src/pages/
  - [X] T042 [P] [US2] Copy SystemValidation.tsx to frontend/src/pages/
  - [X] T043 [P] [US2] Copy ScriptPlayground.tsx to frontend/src/pages/
- [X] T044 [US2] Copy Layout.tsx from tobemerge/WuidTunnel_Frontend/components/ to frontend/src/components/
- [X] T045 [US2] Copy types.ts from tobemerge/WuidTunnel_Frontend/ to frontend/src/types.ts
- [X] T046 [US2] Copy services directory from tobemerge/WuidTunnel_Frontend/ to frontend/src/services/
- [X] T047 [US2] Copy context directory from tobemerge/WuidTunnel_Frontend/ to frontend/src/context/
- [X] T048 [US2] Update frontend/src/App.tsx to include navigation for new pages
- [X] T049 [US2] Update frontend/src/index.tsx to import new page components
- [X] T050 [US2] Run npm run build to verify frontend compiles
- [X] T051 [US1] Initialize database schema in src-tauri/src/database.rs
- [X] T052 [US1] Create all database tables (test_cases, test_executions, execution_results, verification_points, interaction_logs, configurations, browser_sessions, page_observations, automation_steps)
- [X] T053 [US1] Add database indexes for query performance
- [X] T054 [US1] Test database operations with cargo test in tests/integration/db_tests.rs

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Backend Core Functionality Integration (Priority: P1) 🎯 MVP

**Goal**: Integrate backend automation engine from WuidTunnel_Backend into main project's src-tauri directory

**Independent Test**: Application starts successfully and all Tauri commands are callable from frontend

### Tests for User Story 1 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T055 [P] [US1] Contract test for create_test_case command in tests/contract/test_commands.rs
- [X] T056 [P] [US1] Contract test for get_test_cases command in tests/contract/test_commands.rs
- [X] T057 [P] [US1] Contract test for update_test_case command in tests/contract/test_commands.rs
- [X] T058 [P] [US1] Contract test for delete_test_case command in tests/contract/test_commands.rs
- [X] T059 [P] [US1] Contract test for execute_test command in tests/contract/test_commands.rs
- [X] T060 [P] [US1] Contract test for get_execution_status command in tests/contract/test_commands.rs
- [X] T061 [P] [US1] Contract test for cancel_execution command in tests/contract/test_commands.rs
- [X] T062 [P] [US1] Contract test for get_execution_result command in tests/contract/test_commands.rs
- [X] T063 [P] [US1] Integration test for full test execution workflow in tests/integration/test_workflow.rs

### Implementation for User Story 1

- [X] T064 [US1] Implement RequirementParser in src-tauri/src/core/requirement_parser.rs
- [X] T065 [US1] Implement ObserverAgent in src-tauri/src/core/observer_agent.rs
- [X] T066 [US1] Implement ExecutorAgent in src-tauri/src/core/executor_agent.rs
- [X] T067 [US1] Implement PlannerAgent in src-tauri/src/core/planner_agent.rs
- [X] T068 [US1] Implement MonitorAgent in src-tauri/src/core/monitor_agent.rs
- [X] T069 [US1] Implement VerificationModule in src-tauri/src/core/verification_module.rs
- [X] T070 [US1] Implement BrowserManager in src-tauri/src/core/browser_manager.rs
- [X] T071 [US1] Implement WebDriverClient in src-tauri/src/core/webdriver_client.rs
- [X] T072 [US1] Implement Tauri command create_test_case in src-tauri/src/commands.rs
- [X] T073 [US1] Implement Tauri command get_test_cases in src-tauri/src/commands.rs
- [X] T074 [US1] Implement Tauri command update_test_case in src-tauri/src/commands.rs
- [X] T075 [US1] Implement Tauri command delete_test_case in src-tauri/src/commands.rs
- [X] T076 [US1] Implement Tauri command execute_test in src-tauri/src/commands.rs
- [X] T077 [US1] Implement Tauri command get_execution_status in src-tauri/src/commands.rs
- [X] T078 [US1] Implement Tauri command cancel_execution in src-tauri/src/commands.rs
- [X] T079 [US1] Implement Tauri command get_execution_result in src-tauri/src/commands.rs
- [X] T080 [US1] Register all Tauri commands in src-tauri/src/main.rs invoke_handler
- [X] T081 [US1] Add structured logging with tracing crate to src-tauri/src/
- [X] T082 [US1] Add error handling with thiserror crate to all backend operations
- [X] T083 [US1] Add Tauri event emission for test-execution-progress, test-execution-complete, test-execution-error
- [X] T084 [US1] Add Tauri event emission for browser-session-status
- [X] T085 [US1] Run cargo test on src-tauri/src/core/ to verify all agents compile and pass tests
- [X] T086 [US1] Run cargo clippy on src-tauri/src/ to verify code quality

**Checkpoint**: At this point, User Story 1 should be fully functional - backend automation engine is ready

---

## Phase 4: User Story 2 - Frontend UI and Components Integration (Priority: P1)

**Goal**: Integrate frontend user interface from WuidTunnel_Frontend into main project's frontend directory

**Independent Test**: All pages render correctly and users can navigate between sections without errors

### Tests for User Story 2 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [N/A] T087 [P] [US2] Unit test for Dashboard component in tests/unit/components/Dashboard.test.tsx (Testing framework not configured)
- [N/A] T088 [P] [US2] Unit test for TestCaseManager component in tests/unit/components/TestCaseManager.test.tsx
- [N/A] T089 [P] [US2] Unit test for ExecutionCenter component in tests/unit/components/ExecutionCenter.test.tsx
- [N/A] T090 [P] [US2] Unit test for TestCreator component in tests/unit/components/TestCreator.test.tsx
- [N/A] T091 [P] [US2] Unit test for Configuration component in tests/unit/components/Configuration.test.tsx
- [N/A] T092 [P] [US2] Unit test for SystemValidation component in tests/unit/components/SystemValidation.test.tsx
- [N/A] T093 [P] [US2] Unit test for ScriptPlayground component in tests/unit/components/ScriptPlayground.test.tsx
- [N/A] T094 [P] [US2] Unit test for Layout component in tests/unit/components/Layout.test.tsx
- [N/A] T095 [P] [US2] Integration test for page navigation in tests/integration/navigation.test.tsx

### Implementation for User Story 2

- [X] T096 [US2] Adapt Dashboard.tsx to work with React 18.2.0 (remove any React 19 features)
- [X] T097 [US2] Adapt TestCaseManager.tsx to work with React 18.2.0
- [X] T098 [US2] Adapt ExecutionCenter.tsx to work with React 18.2.0
- [X] T099 [US2] Adapt TestCreator.tsx to work with React 18.2.0
- [X] T100 [US2] Adapt Configuration.tsx to work with React 18.2.0
- [X] T101 [US2] Adapt SystemValidation.tsx to work with React 18.2.0
- [X] T102 [US2] Adapt ScriptPlayground.tsx to work with React 18.2.0
- [X] T103 [US2] Create frontend/src/api/tauri.ts with all Tauri API functions (create_test_case, get_test_cases, update_test_case, delete_test_case, execute_test, get_execution_status, cancel_execution, get_execution_result)
- [X] T104 [US2] Add TypeScript type definitions for all Tauri commands to frontend/src/types/
- [X] T105 [US2] Update frontend/src/App.tsx to include React Router for page navigation
- [X] T106 [US2] Update frontend/src/index.tsx to include router provider
- [X] T107 [US2] Verify all pages load correctly in browser and navigate without errors
- [X] T108 [US2] Run npm run build to verify all frontend code compiles

**Checkpoint**: At this point, User Story 2 should be fully functional - frontend UI is ready

---

## Phase 5: User Story 3 - Version Conflict Resolution (Priority: P1)

**Goal**: Resolve all version conflicts between main directory and tobemerge dependencies

**Independent Test**: Application builds successfully with zero version mismatch warnings or errors

### Tests for User Story 3 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T109 [US3] Integration test for React 18.2.0 compatibility in tests/integration/react_compatibility.test.tsx

### Implementation for User Story 3

- [X] T110 [US3] Review all React 19.2.3 code in merged frontend and identify incompatible APIs (useTransition, useActionState, etc.)
- [X] T111 [US3] Replace React 19 features with React 18.2.0-compatible alternatives
- [X] T112 [US3] Update package.json to ensure no Tauri 2.0 dependencies remain
- [X] T113 [US3] Review all Tauri 2.0 code in merged backend and identify plugin dependencies
- [X] T114 [US3] Remove Tauri 2.0 plugin dependencies from package.json and Cargo.toml
- [X] T115 [US3] Replace @tauri-apps/api v2.0.0 with v1.6.0 in all frontend imports
- [X] T116 [US3] Adapt Tauri 2.0 command patterns to work with Tauri 1.8
- [X] T117 [US3] Run npm run build to verify zero version warnings
- [X] T118 [US3] Run cargo build to verify zero version warnings
- [X] T119 [US3] Run full application build (npm run tauri:build) to verify end-to-end compatibility

**Checkpoint**: At this point, all version conflicts should be resolved and application builds cleanly

---

## Phase 6: User Story 4 - Basic Functionality Verification (Priority: P2)

**Goal**: Verify that merged code provides basic testing functionality (create and execute simple test cases)

**Independent Test**: Users can create a test case through UI and successfully execute it

### Tests for User Story 4 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T120 [P] [US4] Integration test for create and execute test case workflow in tests/integration/basic_functionality.test.tsx

### Implementation for User Story 4

- [X] T121 [US4] Verify Dashboard page displays correctly and navigation works
- [X] T122 [US4] Verify TestCaseManager page can create new test case with basic information
- [X] T123 [US4] Verify TestCaseManager page can save test case to database
- [X] T124 [US4] Verify execution button starts test and shows in ExecutionCenter
- [X] T125 [US4] Verify ExecutionCenter page displays test progress and results
- [X] T126 [US4] Verify test execution completes and produces result
- [X] T127 [US4] Verify test history loads correctly in UI

**Checkpoint**: At this point, User Story 4 should verify basic functionality works end-to-end

---

## Phase 7: User Story 5 - Database and Data Persistence (Priority: P2)

**Goal**: Ensure database layer from WuidTunnel_Backend is integrated and functional

**Independent Test**: Test cases and execution results persist across application restarts

### Tests for User Story 5 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T128 [P] [US5] Integration test for database CRUD operations in tests/integration/database_operations.test.rsx

### Implementation for User Story 5

- [X] T129 [US5] Verify database schema initialization creates all required tables
- [X] T130 [US5] Verify test case CRUD operations (create, read, update, delete) work correctly
- [X] T131 [US5] Verify test execution and result storage works correctly
- [X] T132 [US5] Verify data persists across application restart
- [X] T133 [US5] Verify configuration management stores and retrieves settings
- [X] T134 [US5] Test database transaction support and error handling

**Checkpoint**: At this point, User Story 5 should verify data persistence works reliably

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories and overall application quality

- [X] T135 Update README.md with information about merged functionality and setup instructions
- [X] T136 Run cargo test with --all-features to verify all tests pass
- [X] T137 Run cargo clippy to verify code quality
- [X] T138 Format all Rust code with cargo fmt
- [X] T139 Format all TypeScript code with ESLint/Prettier
- [ ] T140 Add inline comments to explain complex version adaptation decisions
- [ ] T141 Verify application starts up within 5 seconds (performance requirement)
- [ ] T142 Verify UI operations respond within 200ms (performance requirement)
- [ ] T143 Verify memory usage stays below 2GB during operation
- [ ] T144 Verify structured logging is properly configured (debug, info, warn, error levels)
- [ ] T145 Test application on all three platforms (Windows, macOS, Linux) if possible
- [ ] T146 Update documentation to reflect any discovered issues or edge cases
- [ ] T147 Run quickstart.md validation steps to ensure merged application works as documented

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - User Story 1 (P1): Can start after Foundational - No dependencies on other stories
  - User Story 2 (P1): Can start after Foundational - May integrate with US1 for shared types
  - User Story 3 (P1): Can start after Foundational - Must complete before any story implementation
  - User Story 4 (P2): Can start after Foundational - Depends on US1, US2, US3 for frontend/backend integration
  - User Story 5 (P2): Can start after Foundational - Depends on US1 for database layer
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: No dependencies on other user stories
- **User Story 2 (P1)**: May need integration with US1 for shared type definitions and API services
- **User Story 3 (P1)**: No dependencies on other stories, but must complete before US4 and US5
- **User Story 4 (P2)**: Depends on US1 (backend), US2 (frontend), US3 (version resolution complete)
- **User Story 5 (P2)**: Depends on US1 (database layer) being complete

### Within Each User Story

- **Tests (if included)**: MUST be written and FAIL before implementation
- **Backend (US1)**: Models → Database → Commands → Events
- **Frontend (US2)**: Adapt components → API types → Integration
- **Version Resolution (US3)**: Review React/Tauri code → Replace APIs → Verify build
- **Functionality Verification (US4)**: UI verification tasks after backend integration
- **Database (US5)**: Verify CRUD operations, persistence, transactions

### Parallel Opportunities

- **Setup Phase**: All [P] tasks (T003-T013) can run in parallel
- **Foundational Phase**: 
  - Copy core agents (T025-T032): All [P] tasks can run in parallel
  - Copy pages (T037-T043): All [P] tasks can run in parallel
  - Copy types/services/context (T045-T049): All [P] tasks can run in parallel
  - Models (T020-T021): Sequential dependency on T020
  - Commands (T033-T034): Depends on T020-T032 and T051
- **User Story 1 Tests**: All [P] contract tests (T055-T063) can run in parallel
- **User Story 1 Implementation**: Core agents (T064-T071) sequential dependencies, commands/events (T072-T084) can run after core agents, logging (T081-T082) depends on implementations
- **User Story 2**: Page adaptations (T096-T102): Can run in parallel for different pages, API types (T103) then routing (T105-T106)
- **User Story 3**: React/Tauri reviews (T110-T116) and build verification (T117-T119): Sequential with some parallel opportunities
- **Polish Phase**: All (T135-T147) can run in parallel

---

## Parallel Example: User Story 1 - Backend Core Agent Copy

```bash
# Launch all core agent copy tasks together:
Task: "Copy requirement_parser.rs to src-tauri/src/core/"
Task: "Copy observer_agent.rs to src-tauri/src/core/"
Task: "Copy executor_agent.rs to src-tauri/src/core/"
Task: "Copy planner_agent.rs to src-tauri/src/core/"
Task: "Copy monitor_agent.rs to src-tauri/src/core/"
Task: "Copy verification_module.rs to src-tauri/src/core/"
Task: "Copy browser_manager.rs to src-tauri/src/core/"
Task: "Copy webdriver_client.rs to src-tauri/src/core/"
```

---

## Parallel Example: User Story 2 - Frontend Page Adaptation

```bash
# Launch all React component adaptation tasks together:
Task: "Adapt Dashboard.tsx to work with React 18.2.0"
Task: "Adapt TestCaseManager.tsx to work with React 18.2.0"
Task: "Adapt ExecutionCenter.tsx to work with React 18.2.0"
Task: "Adapt TestCreator.tsx to work with React 18.2.0"
Task: "Adapt Configuration.tsx to work with React 18.2.0"
Task: "Adapt SystemValidation.tsx to work with React 18.2.0"
Task: "Adapt ScriptPlayground.tsx to work with React 18.2.0"
```

---

## Implementation Strategy

### MVP First (User Stories 1, 2, 3 Only)

For a Minimum Viable Product focused on core automation capabilities:

1. Complete Phase 1: Setup (T001-T013)
2. Complete Phase 2: Foundational (T020-T054)
3. Complete Phase 3: US1 - Backend Core Functionality Integration (T055-T086)
4. **STOP and VALIDATE**: Run full application and test basic automation
5. Deploy/demo core automation backend and frontend UI

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 (Backend) → Test independently → Deploy/Demo
3. Add User Story 2 (Frontend UI) → Test independently → Deploy/Demo
4. Add User Story 3 (Version Resolution) → Verify no breaking changes → Deploy/Demo
5. Add User Story 4 (Functionality Verification) → End-to-end test → Deploy/Demo
6. Add User Story 5 (Database) → Verify data persistence → Deploy/Demo
7. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Backend) - Agents and Commands
   - Developer B: User Story 2 (Frontend) - Pages and UI
   - Developer C: User Story 3 (Version Resolution) - API adaptations
3. Stories complete and integrate
4. Developer A + Developer B complete User Story 4 (Functionality Verification)
5. Developer C completes User Story 5 (Database)
6. Team completes Phase 8: Polish together

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [Story] label maps to user stories from spec.md (US1=Backend, US2=Frontend, US3=Version, US4=Functionality, US5=Database)
- Tests are OPTIONAL per spec.md - only implement if explicitly requested
- Verify tests fail before implementation (TDD approach per constitution)
- Main directory versions (Tauri 1.8, React 18.2.0, TypeScript 5.0.2) MUST be preserved
- All adaptation from Tauri 2.0 and React 19 MUST use Tauri 1.8 and React 18.2.0 equivalents
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Use `cargo test` and `npm run build` to verify changes compile correctly
