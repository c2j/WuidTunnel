# Implementation Plan: Merge tobemerge Functionality into Main Directory

**Branch**: `001-merge-tobemerge` | **Date**: 2026-01-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-merge-tobemerge/spec.md`

**Note**: This template is filled in by `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

This feature integrates existing functionality from the tobemerge directory (WuidTunnel_Frontend and WuidTunnel_Backend) into the main project directory. The merge must preserve the main directory's dependency versions (Tauri 1.8, React 18.2.0, TypeScript 5.0.2) while adapting tobemerge code to work with these versions. The result will be a unified codebase with basic test automation capabilities including test case management, execution center, dashboard, and configuration pages.

## Technical Context

**Language/Version**: Rust 1.75+, TypeScript 5.0.2

**Primary Dependencies**:
- Tauri 1.8 (must preserve - authoritative version)
- React 18.2.0 (must preserve - authoritative version)
- React Router DOM (for navigation)
- thirtyfour (WebDriver client for browser automation)
- SQLx (SQLite database operations)
- TailwindCSS 3.3.3 (for UI styling)
- Vite 4.4.4 (for frontend build)

**Storage**: SQLite via SQLx

**Testing**:
- cargo test (Rust backend unit tests)
- React Testing Library (frontend component tests)
- proptest (property-based tests with minimum 100 iterations)
- Integration tests for browser automation

**Target Platform**: Desktop (Windows 10/11, macOS 10.15+, Linux Ubuntu 18.04+)

**Project Type**: web (Tauri desktop application with frontend + backend)

**Performance Goals**:
- UI response time: < 200ms for user interactions
- Application startup: < 5 seconds
- Memory usage: < 2GB during normal operation
- CPU usage: < 80% during peak load
- Page element identification: < 1s per page

**Constraints**:
- MUST preserve main directory's dependency versions as authoritative (Tauri 1.8, React 18.2.0, TypeScript 5.0.2)
- MUST adapt tobemerge code to work with older dependency versions
- MUST maintain cross-platform compatibility (Windows, macOS, Linux)
- MUST support Chrome 86+ browser kernel
- MUST ensure zero compilation errors after merge
- MUST maintain data consistency for test cases and execution results

**Scale/Scope**:
- 7 UI pages: Dashboard, TestCaseManager, ExecutionCenter, TestCreator, Configuration, SystemValidation, ScriptPlayground
- 4 core automation agents: Observer, Executor, Planner, Monitor
- Test case management: Create, read, update, delete, execute
- Execution result tracking: Store and display test results
- Database schema: Test cases, execution results, configurations

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

✅ **Principle I - Test-Driven Excellence (NON-NEGOTIABLE)**:
- Tests MUST be written before implementation using cargo test and React Testing Library
- Proptest for core algorithms with minimum 100 iterations
- Maintain test coverage above 80%
- Apply to merged code from tobemerge

✅ **Principle II - Cross-Platform Native Performance**:
- Use Tauri v1.8 framework (preserving main directory version)
- Test on Windows, macOS, and Linux before release
- Support Chrome 86+ browser kernel
- Ensure UI operations respond within 200ms
- Maintain memory usage below 2GB

✅ **Principle III - Type Safety and Modularity**:
- Use TypeScript 5.0.2 for all frontend code with strict mode
- Use Rust with strong typing for all backend code
- Define clear interfaces for all Tauri IPC commands
- Implement modular agent architecture: Observer, Executor, Planner, Monitor

✅ **Principle IV - Natural Language and User Empowerment**:
- Support Chinese natural language input for test requirements
- Provide clear, actionable error messages
- Design UI components for discoverability and ease of use
- Support both specific steps mode and concise expression mode for test execution

✅ **Principle V - Observability and Debuggability**:
- Implement structured logging with configurable log levels
- Capture interaction logs including actions, page states, and screenshots
- Provide detailed error context including element selectors, timestamps, and execution traces
- Export test results in structured formats (JSON, HTML reports)

**Quality Standards Compliance**:
- Performance: UI < 200ms, startup < 5s, memory < 2GB
- Reliability: 24h operation, automatic retry, data integrity
- Security: Encrypt stored test credentials, validate inputs

**Governance Compliance**:
- Follow semantic commit messages
- Code review process
- Testing gates before merge
- Branch strategy (main/develop/feature/fix)

## Project Structure

### Documentation (this feature)

```text
specs/001-merge-tobemerge/
├── plan.md              # This file (/speckit.plan command output)
├── spec.md              # Feature specification (already exists)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
# Desktop application with Tauri backend and React frontend

frontend/                      # Frontend source code (React + TypeScript)
├── src/
│   ├── index.tsx           # React entry point
│   ├── App.tsx            # Main application component
│   ├── index.css           # Global styles with Tailwind directives
│   ├── api/                # API layer for Tauri commands
│   │   └── tauri.ts       # Tauri API functions
│   ├── components/         # Reusable React components
│   │   ├── Layout.tsx     # Main layout wrapper
│   │   └── [components from tobemerge]
│   ├── pages/              # Page-level components
│   │   ├── Dashboard.tsx
│   │   ├── TestCaseManager.tsx
│   │   ├── ExecutionCenter.tsx
│   │   ├── TestCreator.tsx
│   │   ├── Configuration.tsx
│   │   ├── SystemValidation.tsx
│   │   └── ScriptPlayground.tsx
│   ├── services/           # Service layer (IPC communication)
│   ├── types/              # TypeScript type definitions
│   │   ├── env.d.ts       # Vite environment types
│   │   └── [types from tobemerge]
│   └── context/            # React Context (if needed)

src-tauri/                      # Backend source code (Rust)
├── src/
│   ├── main.rs            # Application entry point
│   ├── lib.rs             # Library with Tauri commands
│   ├── commands.rs         # Tauri command handlers
│   ├── database.rs         # Database operations
│   ├── models.rs           # Data models
│   ├── error.rs            # Error definitions
│   └── core/              # Core business logic (automation agents)
│       ├── requirement_parser.rs
│       ├── observer_agent.rs
│       ├── executor_agent.rs
│       ├── planner_agent.rs
│       ├── monitor_agent.rs
│       ├── verification_module.rs
│       ├── browser_manager.rs
│       └── webdriver_client.rs
├── Cargo.toml           # Rust dependencies (preserve Tauri 1.8)
├── tauri.conf.json      # Application configuration
└── [Tauri build files]

tests/
├── contract/             # Contract tests for Tauri commands
├── integration/           # Integration tests for browser automation
└── unit/                # Unit tests for individual modules
```

**Structure Decision**: The selected structure matches the existing main directory layout (frontend/ for React, src-tauri/ for Rust). WuidTunnel_Frontend and WuidTunnel_Backend will be merged into their respective directories. The backend code includes core automation agents (observer, executor, planner, monitor) implementing the AUITestAgent architecture pattern. Frontend includes 7 main pages providing test management, execution, and configuration capabilities.

## Complexity Tracking

> **No violations detected** - All constitution principles are satisfied without complexity.

The merge is straightforward code integration with no architecture violations. The only complexity is version compatibility resolution between tobemerge (Tauri 2.0, React 19.2.3) and main directory (Tauri 1.8, React 18.2.0). This will be handled by adapting tobemerge code to work with the main directory's preserved dependency versions.

## Phase 0 Status

✅ **Research Phase Complete**

Generated artifacts:
- `research.md` - Complete analysis of version compatibility, file structure, and integration strategy
- Resolved all NEEDS CLARIFICATION items (none present)
- Identified Tauri 2.0 to 1.8 migration requirements
- Identified React 19.2.3 to 18.2.0 compatibility issues
- Mapped file structure reorganization strategy
- Analyzed database schema and integration approach

## Phase 1 Status

✅ **Design Phase Complete**

Generated artifacts:
- `data-model.md` - Complete entity definitions with relationships and validation rules
- `contracts/tauri-api.md` - Full API contracts for all Tauri commands
- `quickstart.md` - Development and production build/run guide
- Agent context updated with new technologies (Tauri 1.8, React 18.2.0, SQLite via SQLx)

### Post-Design Constitution Check

✅ **All Principles Satisfied**

After completing Phase 1 design documents, all constitution principles remain fully satisfied:
- **Test-Driven Excellence**: Testing strategies documented in quickstart.md and contracts
- **Cross-Platform Native Performance**: Platform support maintained, performance targets defined
- **Type Safety and Modularity**: Strong typing enforced through TypeScript interfaces and Rust structs
- **Natural Language and User Empowerment**: UI pages and features defined for user needs
- **Observability and Debuggability**: Error handling, logging, and event emission specified

**No violations introduced** by design decisions. All architecture and integration choices align with project constitution.
