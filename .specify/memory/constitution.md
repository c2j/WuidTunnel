<!--
Sync Impact Report:
- Version change: Initial (unversioned) → 1.0.0
- Modified principles: N/A (new constitution)
- Added sections: Core Principles (5 principles), Quality Standards, Development Workflow, Governance
- Removed sections: N/A
- Templates requiring updates:
  ✅ .specify/templates/plan-template.md - Constitution Check section verified, no changes needed
  ✅ .specify/templates/spec-template.md - User stories and requirements sections align with principles
  ✅ .specify/templates/tasks-template.md - Task organization principles align
  ✅ .opencode/command/speckit.constitution.md - Command file already verified
  ✅ README.md - Tech stack and feature descriptions align
- Follow-up TODOs: None
-->

# WuidTunnel Constitution

## Core Principles

### I. Test-Driven Excellence (NON-NEGOTIABLE)

Every feature MUST be implemented using Test-Driven Development (TDD). Tests MUST be written before implementation, ensuring functionality correctness before code is written.

MUST:
- Write unit tests using `cargo test` for Rust backend and React Testing Library for frontend
- Implement integration tests for browser automation using thirtyfour
- Run property-based tests using `proptest` for core algorithms with minimum 100 iterations
- Ensure tests fail before implementation (Red-Green-Refactor cycle)
- Maintain test coverage above 80%

Rationale: As a testing tool, WuidTunnel must embody testing excellence. TDD ensures reliable code, serves as living documentation, and enables confident refactoring.

### II. Cross-Platform Native Performance

WuidTunnel MUST deliver consistent, performant experiences across Windows, macOS, and Linux without platform-specific compromises or workarounds.

MUST:
- Use Tauri v1.8 framework for native desktop application development
- Test on all three target platforms before release
- Support Chrome 86+, Firefox 78+, Edge 88+, Safari 14+ browsers
- Ensure UI operations respond within 200ms
- Maintain memory usage below 2GB
- Handle platform-specific differences in file paths, permissions, and browser drivers

Rationale: Cross-platform support is a core requirement. Users need consistent functionality regardless of operating system, enabling broader adoption and use.

### III. Type Safety and Modularity

All code MUST leverage type systems to prevent runtime errors, with clear separation of concerns between frontend and backend modules.

MUST:
- Use TypeScript 5.0.2+ for all frontend code with strict mode enabled
- Use Rust with strong typing for all backend code
- Define clear interfaces for all Tauri IPC commands
- Implement modular agent architecture: Observer, Executor, Planner, Monitor
- Maintain clear API contracts between frontend and backend
- Use proper error types with `thiserror` crate

Rationale: Type safety catches errors at compile time, reducing runtime failures. Modular architecture enables independent testing, maintenance, and scaling of agent components.

### IV. Natural Language and User Empowerment

WuidTunnel MUST prioritize intuitive user experience, enabling users to express test requirements in natural language without deep technical knowledge.

MUST:
- Support Chinese natural language input for test requirements
- Provide clear, actionable error messages with resolution suggestions
- Design UI components for discoverability and ease of use
- Support both specific steps mode and concise expression mode for test execution
- Provide real-time feedback during test execution
- Include comprehensive user documentation and help system

Rationale: The core value proposition is natural language-driven testing. UX excellence ensures accessibility to non-technical users while maintaining power-user functionality.

### V. Observability and Debuggability

All operations MUST be instrumented with structured logging, enabling users to understand test execution flow and debug issues effectively.

MUST:
- Implement structured logging with configurable log levels (DEBUG, INFO, WARN, ERROR)
- Capture interaction logs including actions, page states, and screenshots
- Provide detailed error context including element selectors, timestamps, and execution traces
- Export test results in structured formats (JSON, HTML reports)
- Monitor system health (Tauri API, IPC, database, WebDriver)
- Log all browser automation operations for replay and analysis

Rationale: Testing tools need to provide insight into what went wrong. Structured logging and debugging capabilities enable users to understand failures and optimize their test suites.

## Quality Standards

### Performance Requirements

- UI response time: < 200ms for user interactions
- Page element identification: < 1s per page
- Test execution throughput: Support up to 5 concurrent test executions
- Application startup: < 5 seconds
- Memory usage: < 2GB during normal operation
- CPU usage: < 80% during peak load

### Reliability Standards

- Continuous operation: 24 hours without crashes
- Error recovery: Automatic retry with exponential backoff for transient failures
- Data integrity: No data loss, support backup and restore
- Browser crash handling: Automatic session recovery and restart
- Graceful degradation: Provide basic functionality when advanced features fail

### Security Requirements

- Sensitive data: Encrypt stored test credentials and configurations
- File system access: Limit to necessary directories via Tauri capabilities
- WebDriver communication: Use secure protocols and validate connections
- IPC communication: Validate all inputs to prevent injection attacks

## Development Workflow

### Code Review Process

- All pull requests MUST have at least one reviewer approval
- Automated tests MUST pass before merge
- Code MUST follow Rust formatting (`cargo fmt`) and ESLint/Prettier for TypeScript
- Large changes (> 500 lines) MUST be split into logical, reviewable commits
- Documentation MUST be updated alongside code changes

### Testing Gates

Before any feature merge:
- Unit tests MUST pass for both Rust and React code
- Integration tests for browser automation MUST pass
- Property-based tests with proptest MUST complete (100+ iterations)
- Manual smoke tests on all three platforms (Windows, macOS, Linux)
- Documentation review for user-facing features

### Branch Strategy

- `main`: Production-ready code, always deployable
- `develop`: Integration branch for feature completion
- `feature/*`: Feature-specific branches
- `fix/*`: Bug fix branches
- Use semantic commit messages: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`

## Governance

This constitution supersedes all other project practices. Any changes to principles or standards require documentation, team approval, and migration plan.

### Amendment Process

- Proposals MUST document the change, rationale, and impact
- Review by project maintainers required for approval
- Breaking changes require migration plan and backward compatibility
- Amendments MUST be reflected in updated version following semantic versioning
- Template synchronization required for principle changes affecting workflows

### Versioning Policy

Constitution version follows semantic versioning (MAJOR.MINOR.PATCH):
- **MAJOR**: Backward incompatible changes to governance or core principles
- **MINOR**: New principles added or existing principles materially expanded
- **PATCH**: Clarifications, wording fixes, non-semantic refinements

### Compliance Review

- All PRs MUST verify compliance with constitution principles
- Complexity beyond standards MUST be justified with business or technical necessity
- Use requirements and design documents (`docs/req-V1.md`, `design-V1.md`) for runtime development guidance
- Regular constitution reviews during project retrospectives

**Version**: 1.0.0 | **Ratified**: 2026-01-13 | **Last Amended**: 2026-01-13
