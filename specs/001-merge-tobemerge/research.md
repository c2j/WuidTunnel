# Research: Merge tobemerge Functionality

**Feature**: Merge tobemerge functionality into main directory
**Date**: 2026-01-13

## Summary

This research document identifies key differences between tobemerge code (WuidTunnel_Frontend and WuidTunnel_Backend) and the main directory, focusing on version compatibility and code organization. The goal is to understand what adaptations are needed to merge tobemerge functionality while preserving the main directory's dependency versions (Tauri 1.8, React 18.2.0, TypeScript 5.0.2).

## Directory Structure Analysis

### Tobemerge Structure

```
tobemerge/
├── WuidTunnel_Frontend/          # Pure frontend project
│   ├── package.json                 # React 19.2.3, TypeScript 5.8.2, Vite 6.2.0
│   ├── App.tsx                     # Main application
│   ├── Layout.tsx                  # Layout component
│   ├── components/Layout.tsx         # Layout
│   ├── pages/                       # 7 pages
│   │   ├── Dashboard.tsx
│   │   ├── TestCaseManager.tsx
│   │   ├── ExecutionCenter.tsx
│   │   ├── TestCreator.tsx
│   │   ├── Configuration.tsx
│   │   ├── SystemValidation.tsx
│   │   └── ScriptPlayground.tsx
│   ├── services/                    # API services
│   ├── types.ts                     # Type definitions
│   ├── context/                    # React context
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── index.html
│
└── WuidTunnel_Backend/           # Mixed Tauri project (frontend + backend)
    ├── src/
    │   ├── App.tsx                 # Frontend App component
    │   ├── main.rs                 # Rust entry point
    │   ├── lib.rs                  # Tauri library
    │   ├── commands.rs              # Tauri commands (~500 lines)
    │   ├── database.rs              # Database operations
    │   ├── models.rs                # Data models (~800 lines)
    │   ├── error.rs                 # Error handling
    │   ├── core/                   # 9 core modules
    │   │   ├── requirement_parser.rs
    │   │   ├── observer_agent.rs
    │   │   ├── executor_agent.rs
    │   │   ├── planner_agent.rs
    │   │   ├── monitor_agent.rs
    │   │   ├── verification_module.rs
    │   │   ├── browser_manager.rs
    │   │   └── webdriver_client.rs
    │   ├── services/               # Rust services
    │   ├── utils/                  # Utility functions
    │   ├── types/                  # Rust types
    │   ├── context/                # Context
    │   ├── components/              # 29 components
    │   └── index.css
    ├── public/                       # Frontend assets
    │   └── vite.svg
    ├── package.json               # Tauri 2.0 dependencies
    ├── Cargo.toml               # Rust dependencies (Tauri 2.0)
    ├── tauri.conf.json          # Tauri configuration
    └── build scripts
```

### Main Directory Structure

```
WuidTunnel/ (current)
├── src-tauri/                      # Rust backend
│   ├── src/
│   │   ├── main.rs             # Entry point
│   │   └── lib.rs              # Tauri library
│   ├── Cargo.toml               # Tauri 1.8
│   └── tauri.conf.json          # Configuration
│
├── frontend/                        # React frontend
│   ├── src/
│   │   ├── App.tsx            # Main component
│   │   ├── index.tsx           # Entry
│   │   ├── index.css
│   │   ├── api/                # Tauri API
│   │   └── types/              # Types
│   ├── package.json            # React 18.2.0
│   ├── vite.config.ts
│   └── tsconfig.json
│
├── package.json                # Root package (React 18.2.0)
├── index.html
└── README.md
```

**Key Finding**: WuidTunnel_Backend is a **complete Tauri project** with both Rust backend code and frontend React code combined in one directory. It has:
- 14 Rust source files including core automation agents
- Frontend components (29 components in `components/` directory)
- Frontend pages (mixed with backend code)
- Build scripts for combined frontend + backend build
- package.json with Tauri 2.0 dependencies

## Research Topics

### Topic 1: Tauri Version Compatibility (2.0 vs 1.8)

**Question**: What are the API differences between Tauri 2.0 and 1.8, and how to migrate?

**Decision**: Adapt Tauri 2.0 code to work with Tauri 1.8 by refactoring to 1.8-compatible APIs.

**Rationale**: Main directory uses Tauri 1.8 as the authoritative version. Tauri 2.0 introduced breaking changes, so we must identify and adapt to 1.8-compatible equivalents.

**Key Differences Identified**:

1. **Plugin System**:
   - Tauri 2.0: Uses plugin architecture with `tauri-plugin-*` packages
   - Tauri 1.8: Built-in features without plugin system
   - Impact: Remove plugin dependencies, use built-in capabilities

2. **API Module Changes**:
   - Tauri 2.0: `@tauri-apps/api` v2.0.0
   - Tauri 1.8: `@tauri-apps/api` v1.6.0
   - Impact: Downgrade API imports to v1.6.0

3. **Command Registration**:
   - Tauri 2.0: Simplified command registration
   - Tauri 1.8: More explicit command setup in `main.rs`
   - Impact: Ensure commands are registered using 1.8 patterns

4. **Window Management**:
   - Tauri 2.0: Enhanced window APIs
   - Tauri 1.8: More basic window management
   - Impact: Use 1.8-compatible window operations

**Alternatives Considered**:
- **A**: Upgrade main directory to Tauri 2.0
  - **Pros**: No code adaptation needed, newer features
  - **Cons**: Violates constitution requirement to preserve main directory versions, potential breaking changes to existing minimal code
  - **Rejected**: Main directory versions must be preserved as authoritative

- **B**: Maintain both Tauri versions with conditional builds
  - **Pros**: Both versions supported
  - **Cons**: Complex build setup, maintenance burden
  - **Rejected**: Adds unnecessary complexity and violates single codebase principle

**Migration Strategy**:
1. Remove Tauri 2.0 plugin dependencies from package.json
2. Replace `@tauri-apps/api` v2.0.0 imports with v1.6.0
3. Refactor command registration to use Tauri 1.8 patterns
4. Replace plugin API calls with built-in Tauri 1.8 APIs
5. Test all Tauri commands to ensure 1.8 compatibility

### Topic 2: React Version Compatibility (19.2.3 vs 18.2.0)

**Question**: What React 19 features are used in tobemerge that need adaptation for React 18.2.0?

**Decision**: Identify and replace React 19 features with React 18.2.0-compatible equivalents.

**Rationale**: React 19 introduced breaking changes and new APIs. Need to ensure code works with React 18.2.0 without losing functionality.

**Key Differences Identified**:

1. **useTransition Hook Changes**:
   - React 19: New `useTransition` API with async transitions
   - React 18: Different transition API
   - Impact: Any code using React 19 transitions must be adapted

2. **useActionState Hook**:
   - React 19: Simplified action API
   - React 18: May need different approach
   - Impact: Replace `useActionState` with alternative patterns

3. **forwardRef Behavior**:
   - React 19: Improved ref forwarding
   - React 18: Classic ref forwarding
   - Impact: Ensure ref patterns work correctly

4. **Server Components**:
   - React 19: Enhanced server component support
   - React 18: Basic server components
   - Impact: Verify no server components used

5. **Concurrent Rendering**:
   - React 19: Concurrent features enabled by default
   - React 18: No concurrent rendering
   - Impact: Ensure no concurrent features are used

**Code Adaptation Required**:
- Search for `useTransition`, `useActionState` usage in tobemerge components
- Check for React 19-specific patterns
- Replace with React 18.2.0-compatible alternatives
- Maintain equivalent functionality using older APIs

**Alternatives Considered**:
- **A**: Upgrade main directory to React 19
  - **Pros**: No code adaptation needed
  - **Cons**: Violates constitution, potential breaking changes to existing code
  - **Rejected**: Main directory versions must be preserved

- **B**: Use React compatibility layer (react-compat)
  - **Pros**: Bridges version gaps
  - **Pros**: Adds dependency overhead and runtime cost
  - **Rejected**: Direct adaptation is cleaner

### Topic 3: Database Schema Integration

**Question**: What is the database schema in tobemerge, and how to integrate with main directory?

**Decision**: Integrate tobemerge's SQLx-based SQLite database layer into main directory, ensuring schema compatibility.

**Rationale**: Tobemerge uses SQLx with SQLite for data persistence. Main directory has minimal setup. We need to merge the database schema and initialization code.

**Database Components from Tobemerge**:

From `database.rs` (~28k lines):
- SQLite database initialization with SQLx
- Table schemas for:
  - Test cases
  - Test executions
  - Execution results
  - Configurations
  - Interaction logs
- Migration system
- CRUD operations for all entities
- Transaction support
- Error handling for database operations

**Key Entities Identified**:
1. **TestCase**: Test case definitions, requirements, configurations
2. **TestExecution**: Execution records, status, timestamps
3. **ExecutionResult**: Results, pass/fail, screenshots, logs
4. **Configuration**: User settings, browser preferences, timeout values
5. **InteractionLog**: Action history, page states, element selectors

**Integration Strategy**:
1. Merge `database.rs` into `src-tauri/src/database.rs`
2. Merge `models.rs` into `src-tauri/src/models.rs`
3. Ensure SQLx dependencies match main directory's Rust toolchain
4. Test database initialization and migrations
5. Verify data consistency across application restarts

**Alternatives Considered**:
- **A**: Use different database system (e.g., Prisma, TypeORM)
  - **Pros**: Type-safe database access
  - **Cons**: Adds heavy dependency, not in main directory
  - **Rejected**: Maintain existing SQLx approach from tobemerge

- **B**: Keep separate databases for main and tobemerge
  - **Pros**: No merge conflicts
  - **Cons**: Data duplication, sync issues
  - **Rejected**: Single database is required for unified functionality

### Topic 4: File Structure Reorganization

**Question**: How to reorganize tobemerge code to match main directory structure?

**Decision**: Split WuidTunnel_Backend's mixed code into proper directories:
- Rust code → `src-tauri/src/`
- Frontend code → `frontend/src/`
- Shared config → Merge with existing

**Rationale**: Main directory follows clean separation between Rust backend and React frontend. WuidTunnel_Backend mixes them, so we need to separate files correctly.

**Mapping Strategy**:

**From WuidTunnel_Backend to src-tauri/**:
```
tobemerge/WuidTunnel_Backend/src/  →  main/src-tauri/src/
- main.rs                          → src-tauri/src/main.rs
- lib.rs                           → src-tauri/src/lib.rs
- commands.rs                      → src-tauri/src/commands.rs
- database.rs                      → src-tauri/src/database.rs
- models.rs                        → src-tauri/src/models.rs
- error.rs                         → src-tauri/src/error.rs
- core/                            → src-tauri/src/core/
  ├── requirement_parser.rs
  ├── observer_agent.rs
  ├── executor_agent.rs
  ├── planner_agent.rs
  ├── monitor_agent.rs
  ├── verification_module.rs
  ├── browser_manager.rs
  └── webdriver_client.rs
- services/                        → src-tauri/src/services/
- utils/                           → src-tauri/src/utils/
- types/                           → src-tauri/src/types/
- context/                         → Remove (not used in Rust)
- components/                      → Remove (frontend components)
- App.tsx                          → Remove (frontend component)
- main.tsx                         → Remove (frontend entry)
- index.css                        → Remove (frontend styles)
```

**From WuidTunnel_Backend to frontend/**:
```
tobemerge/WuidTunnel_Backend/src/components/  → frontend/src/components/
- Keep existing Layout.tsx, add components from WuidTunnel_Backend if useful

tobemerge/WuidTunnel_Backend/src/services/  → frontend/src/services/
- Review and merge any Rust services that have TypeScript equivalents

tobemerge/WuidTunnel_Backend/src/types/  → frontend/src/types/
- Merge types if useful, ensure TypeScript 5.0.2 compatibility
```

**From WuidTunnel_Frontend to frontend/**:
```
tobemerge/WuidTunnel_Frontend/  → frontend/
- Layout.tsx                  → frontend/src/components/Layout.tsx (merge if different)
- pages/                      → frontend/src/pages/
  ├── Dashboard.tsx
  ├── TestCaseManager.tsx
  ├── ExecutionCenter.tsx
  ├── TestCreator.tsx
  ├── Configuration.tsx
  ├── SystemValidation.tsx
  └── ScriptPlayground.tsx
- services/                    → frontend/src/services/
- types.ts                     → frontend/src/types.ts
- context/                     → frontend/src/context/
- App.tsx                      → Merge into frontend/src/App.tsx
- vite.config.ts              → Review and merge with existing
- tsconfig.json                 → Review and merge with existing
```

**Handling Build Scripts**:
- WuidTunnel_Backend has complex build scripts for combined build
- Main directory uses simple `npm run tauri:dev` and `npm run tauri:build`
- **Decision**: Remove WuidTunnel_Backend's build scripts, use main directory's simpler approach
- Rationale: Main directory's setup is cleaner and constitution-compliant

**Handling Public Directory**:
- WuidTunnel_Backend/public/vite.svg → Move to main project's public/ (if exists)
- Or remove if main directory has its own public assets

**Configuration Files**:
- `tauri.conf.json`: Merge settings, preserve main directory values
- `vite.config.ts`: Merge configurations, preserve main directory values
- `tsconfig.json`: Merge configurations, ensure TypeScript 5.0.2 settings
- `tailwind.config.js`: Already exists in main, merge any customizations

### Topic 5: Dependency Resolution

**Question**: How to resolve version conflicts between tobemerge dependencies and main directory?

**Decision**: Use main directory's dependencies as authoritative, adapt tobemerge code to work with them.

**Rationale**: Main directory's versions are specified as authoritative in the spec. We must adapt all tobemerge code.

**Dependency Conflicts Identified**:

**Frontend (package.json)**:
| Dependency | Tobemerge Version | Main Version | Action |
|------------|-------------------|---------------|---------|
| react | 19.2.3 | 18.2.0 | Adapt code to React 18.2.0 |
| react-dom | 19.2.3 | 18.2.0 | Adapt code to React 18.2.0 |
| @tauri-apps/api | 2.0.0 | 1.6.0 | Use v1.6.0, remove 2.0 APIs |
| typescript | ~5.8.2 | 5.0.2 | Use main's tsconfig.json |
| vite | 6.2.0 | 4.4.4 | Use main's vite.config.ts |
| react-router-dom | 7.12.0 | 7.11.0 (from constitution) | Adapt if needed |

**Backend (Cargo.toml)**:
| Dependency | Tobemerge Version | Main Version | Action |
|------------|-------------------|---------------|---------|
| tauri | 2.0 | 1.8 | Adapt code to Tauri 1.8 |
| tauri-plugin-* | Various | None (not used in 1.8) | Remove plugin dependencies |
| sqlx | 0.7 | Add if not present | Add SQLx to main's Cargo.toml |
| thirtyfour | 0.32 | Add if not present | Add thirtyfour to main's Cargo.toml |
| tokio | 1.0 | Add if not present | Add tokio if needed |
| thiserror | 1.0 | Add if not present | Add thiserror to main's Cargo.toml |

**Resolution Strategy**:
1. Do NOT update main directory's package.json versions (keep React 18.2.0, TypeScript 5.0.2, etc.)
2. Add missing dependencies from tobemerge to main directory if they don't exist
3. Remove Tauri 2.0 plugin dependencies from package.json
4. Add required Rust dependencies (SQLx, thirtyfour, etc.) to main's Cargo.toml
5. Update all imports in merged code to match main directory's versions

### Topic 6: Core Automation Agents Compatibility

**Question**: Do the core automation agents from tobemerge require any special adaptation for the merged environment?

**Decision**: No major changes needed, agents are framework-independent business logic.

**Rationale**: The core automation agents (observer, executor, planner, monitor, verification) use WebDriver and standard Rust libraries. These are compatible across Tauri versions.

**Agent Analysis**:

1. **Observer Agent** (`observer_agent.rs` - ~33k lines):
   - Purpose: Identify GUI elements and infer functionality
   - Dependencies: WebDriver client, OCR processor
   - Compatibility: No Tauri-specific code, should work as-is
   - Action: Copy to src-tauri/src/core/

2. **Executor Agent** (`executor_agent.rs` - ~18k lines):
   - Purpose: Execute GUI actions
   - Dependencies: WebDriver client, action logger
   - Compatibility: No Tauri-specific code, should work as-is
   - Action: Copy to src-tauri/src/core/

3. **Planner Agent** (`planner_agent.rs` - ~35k lines):
   - Purpose: Create execution plans from requirements
   - Dependencies: Strategy selector, plan optimizer
   - Compatibility: No Tauri-specific code, should work as-is
   - Action: Copy to src-tauri/src/core/

4. **Monitor Agent** (`monitor_agent.rs` - ~30k lines):
   - Purpose: Monitor execution progress and detect completion
   - Dependencies: State analyzer, completion detector
   - Compatibility: No Tauri-specific code, should work as-is
   - Action: Copy to src-tauri/src/core/

5. **Verification Module** (`verification_module.rs` - ~29k lines):
   - Purpose: Verify functionality based on interaction logs
   - Dependencies: Oracle processor, data extractor
   - Compatibility: No Tauri-specific code, should work as-is
   - Action: Copy to src-tauri/src/core/

6. **Browser Manager** (`browser_manager.rs` - ~5k lines):
   - Purpose: Manage browser sessions
   - Dependencies: WebDriver client
   - Compatibility: May need adaptation if uses Tauri APIs
   - Action: Review Tauri API usage, adapt if needed

7. **WebDriver Client** (`webdriver_client.rs` - ~17k lines):
   - Purpose: Abstract WebDriver operations
   - Dependencies: thirtyfour crate
   - Compatibility: Framework-independent, should work as-is
   - Action: Copy to src-tauri/src/core/

8. **Requirement Parser** (`requirement_parser.rs` - ~15k lines):
   - Purpose: Parse natural language requirements
   - Dependencies: NLP processor, command classifier
   - Compatibility: Framework-independent, should work as-is
   - Action: Copy to src-tauri/src/core/

**Conclusion**: Core agents are largely framework-independent and should require minimal adaptation. The main work will be integrating them into src-tauri/src/core/ and ensuring they compile with main directory's Rust dependencies.

## Recommendations

### Phase 0 (Research) - Completed

1. ✅ Analyzed Tauri 2.0 vs 1.8 differences and migration strategy
2. ✅ Identified React 19.2.3 vs 18.2.0 compatibility issues and adaptations
3. ✅ Mapped database schema and integration approach
4. ✅ Defined file structure reorganization strategy
5. ✅ Resolved all dependency conflicts with preservation strategy
6. ✅ Analyzed core automation agents compatibility

### Phase 1 (Design) - Next Steps

Based on research findings, Phase 1 should:

1. **Generate data-model.md**:
   - Document all entities from tobemerge (TestCase, TestExecution, ExecutionResult, Configuration, etc.)
   - Define relationships and validation rules
   - Include database schema in abstract terms

2. **Generate API contracts**:
   - Define Tauri command interfaces for:
     - Test case CRUD operations
     - Test execution control
     - Configuration management
     - Browser session management
     - System validation
   - Use OpenAPI-style documentation in contracts/

3. **Generate quickstart.md**:
   - Document how to build and run the merged application
   - Include setup steps for new dependencies (SQLx, thirtyfour)
   - Provide testing instructions for the integrated codebase

4. **Update agent context**:
   - Run `.specify/scripts/bash/update-agent-context.sh opencode`
   - Document Tauri 1.8 patterns and React 18.2.0 compatibility
   - Add automation testing concepts (AUITestAgent architecture)

### Critical Success Factors

For the merge to succeed:
1. **Zero compilation errors** after merge
2. **All 7 UI pages load** and are functional
3. **Tauri commands work** between frontend and backend
4. **Database operations persist** data correctly
5. **No version warnings** in build output
6. **Cross-platform compatibility** maintained (Windows, macOS, Linux)

### Risk Assessment

**High Risk**:
- React 19 to 18.2.0 adaptation may be time-consuming
- Tauri 2.0 to 1.8 API differences may require significant refactoring

**Medium Risk**:
- File structure reorganization may lead to import path errors
- Database schema conflicts if main directory has different initialization

**Low Risk**:
- Core automation agents are framework-independent and should integrate cleanly
- Configuration file merging is straightforward

### References

- Tauri 1.8 Migration Guide: https://v2.tauri.app/start/migrate
- React 18.2.0 Documentation: https://react.dev/blog/2022/03/29/react-v18
- SQLx Documentation: https://docs.rs/sqlx/latest
- thirtyfour Documentation: https://github.com/MalteSkarupke/thirtyfour
