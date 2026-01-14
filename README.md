# WuidTunnel - AI-Powered Test Automation Platform

A modern desktop application for automated GUI testing using:

- **[Tauri](https://tauri.app/)** (v1.8) - Build smaller, faster, and more secure desktop applications
- **[React](https://reactjs.org/)** (v18.2.0) - A JavaScript library for building user interfaces
- **[TypeScript](https://www.typescriptlang.org/)** (v5.0.2) - A strongly typed programming language
- **[Vite](https://vitejs.dev/)** (v4.4.4) - Next generation frontend tooling
- **[TailwindCSS](https://tailwindcss.com/)** (v3.3.3) - A utility-first CSS framework

## Features

- ⚡ Lightning-fast development with Vite
- 🔒 Type-safe development with TypeScript
- 🎨 Beautiful UI with TailwindCSS
- 🤖️ AI-powered test automation with multi-agent architecture
- 🤖️ Browser automation with WebDriver support
- 📊 Comprehensive test case management and execution tracking
- 🖥️ Native desktop app with Tauri
- 📦 Zero-config setup with sensible defaults
- 🚀 Production-ready build configuration

## Core Architecture

### Multi-Agent Automation System

WuidTunnel implements a sophisticated multi-agent system for GUI testing:

- **Observer Agent**: Identifies GUI elements and infers functionality
- **Executor Agent**: Executes GUI actions (click, input, navigate)
- **Planner Agent**: Creates execution plans from natural language requirements
- **Monitor Agent**: Tracks execution progress and detects completion
- **Verification Module**: Validates functionality based on interaction logs
- **Requirement Parser**: Parses natural language test requirements

### Technology Stack

**Backend (Rust)**:
- Tauri 1.8 for desktop framework
- SQLx 0.7 for SQLite database operations
- thirtyfour 0.32 for WebDriver automation
- Tokio 1.0 for async runtime
- Serde 1.0 for serialization

**Frontend (React + TypeScript)**:
- React 18.2.0 for UI components
- TypeScript 5.0.2 for type safety
- React Router 7.11.0 for navigation
- TailwindCSS 3.3.3 for styling

## Prerequisites

Before you begin, ensure you have the following installed:

- [Node.js](https://nodejs.org/) (version 18 or higher)
- [Rust](https://www.rust-lang.org/) (version 1.75 or higher)
- [Tauri CLI](https://tauri.app/v1/guides/getting-started/prerequisites) (v1.6.0)
- [Browser Drivers](https://github.com/SeleniumHQ/selenium/wiki/Driver-Downloads)
  - ChromeDriver (for Chrome)
  - GeckoDriver (for Firefox)
  - MSEdgeDriver (for Edge)

### Install Tauri CLI

```bash
cargo install tauri-cli --locked --version 1.6.0
# or
npm install --save-dev @tauri-apps/cli@1.6.0
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

This will install all required dependencies including Tauri, React, and browser automation libraries.

### 2. Run in development mode

```bash
npm run tauri:dev
```

This will start the Vite development server and launch the Tauri application with hot reload.

### 3. Build for production

```bash
npm run tauri:build
```

This will create a production build of your application for your current platform.

## Project Structure

```
.
├── src-tauri/           # Tauri backend (Rust)
│   ├── src/
│   │   ├── main.rs           # Application entry point
│   │   ├── lib.rs            # Backend logic and Tauri commands
│   │   ├── commands.rs        # Tauri command implementations
│   │   ├── database.rs        # SQLite database operations
│   │   ├── models.rs          # Data models and types
│   │   ├── error.rs           # Error handling
│   │   └── core/             # Automation agents
│   │       ├── requirement_parser.rs
│   │       ├── observer_agent.rs
│   │       ├── executor_agent.rs
│   │       ├── planner_agent.rs
│   │       ├── monitor_agent.rs
│   │       ├── verification_module.rs
│   │       ├── browser_manager.rs
│   │       └── webdriver_client.rs
│   ├── Cargo.toml               # Rust dependencies
│   └── tauri.conf.json          # Tauri configuration
│
├── frontend/            # Frontend (React + TypeScript)
│   ├── src/
│   │   ├── api/              # Tauri API wrappers
│   │   ├── components/       # React components
│   │   ├── context/          # React context providers
│   │   ├── pages/            # Page components
│   │   │   ├── Dashboard.tsx
│   │   │   ├── TestCaseManager.tsx
│   │   │   ├── ExecutionCenter.tsx
│   │   │   ├── TestCreator.tsx
│   │   │   ├── Configuration.tsx
│   │   │   ├── SystemValidation.tsx
│   │   │   └── ScriptPlayground.tsx
│   │   ├── types.ts           # TypeScript type definitions
│   │   ├── App.tsx           # Main React component with routing
│   │   └── index.tsx        # React entry point
│   └── index.css        # Global styles
│
├── tests/               # Test files
│   ├── contract/         # Contract tests
│   ├── integration/      # Integration tests
│   └── unit/            # Unit tests
├── public/              # Static assets
├── index.html           # HTML template
├── package.json         # Node.js dependencies
├── vite.config.ts       # Vite configuration
├── tsconfig.json        # TypeScript configuration
└── tailwind.config.js   # TailwindCSS configuration
```

## Available Scripts

- `npm run dev` - Start development server (without Tauri)
- `npm run build` - Build frontend for production
- `npm run preview` - Preview production build
- `npm run tauri` - Run Tauri CLI commands
- `npm run tauri:dev` - Start development mode with hot reload
- `npm run tauri:build` - Build for production

## Key Features

### Test Case Management

- Create, read, update, and delete test cases
- Natural language requirement parsing
- Browser type selection (Chrome, Firefox, Edge, Safari)
- Timeout and tag management
- Test case status tracking (draft, ready, archived)

### Test Execution

- Execute automated test cases
- Real-time progress tracking
- Execution history and results
- Screenshot capture
- Verification point tracking
- Interaction logging

### Browser Automation

- Multi-browser support
- Element observation and interaction
- Form input automation
- Navigation and click actions
- Screenshot capabilities

### Configuration Management

- Browser preferences
- Execution settings
- System validation
- UI customization

## Development

### Adding a new Tauri command

1. Add the command in `src-tauri/src/commands.rs`:

```rust
#[tauri::command]
pub async fn my_command(
    state: State<'_, AppState>,
    value: String,
) -> Result<String, String> {
    Ok(format!("Received: {}", value))
}
```

2. Register the command in `src-tauri/src/main.rs`:

```rust
tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![
        // ... other commands
        commands::my_command,
    ])
```

3. Use the command in your React app:

The API file `frontend/src/api/tauri.ts` provides wrappers for all Tauri commands:

```typescript
import { myCommand } from './api/tauri';

async function handleClick() {
  const result = await myCommand("Hello from React!");
  console.log(result);
}
```

### Adding a new page

1. Create the page component in `frontend/src/pages/MyPage.tsx`
2. Add the route in `frontend/App.tsx`:

```typescript
<Route path="/my-page" element={<MyPage />} />
```

3. Add navigation link in `frontend/src/components/Layout.tsx`

### Database Operations

The database module (`src-tauri/src/database.rs`) provides:

- Connection pooling with SQLx
- CRUD operations for all entities
- Transaction support
- Migration system
- Error handling with custom DatabaseError type

## Testing

### Backend Tests

Run Rust tests:

```bash
cd src-tauri
cargo test
```

Run clippy for code quality:

```bash
cd src-tauri
cargo clippy
```

### Frontend Build

```bash
npm run build
```

## Building for Production

### Desktop Applications

The build command will create platform-specific binaries:

```bash
npm run tauri:build
```

Build artifacts will be in `src-tauri/target/release/bundle/`.

**Supported Platforms**:
- Windows: `.exe` installer
- macOS: `.app` bundle
- Linux: `.AppImage` or binary

## Version Compatibility

This project maintains strict version compatibility:

- **Tauri**: v1.8 (not v2.0)
- **React**: v18.2.0 (not v19+)
- **TypeScript**: v5.0.2
- **Node.js**: v18+ (minimum)

All code has been adapted to use stable, long-term support versions.

## Troubleshooting

### Browser driver issues

Ensure the correct WebDriver is installed for your browser:

```bash
# Check ChromeDriver version
chromedriver --version

# Check GeckoDriver version
geckodriver --version
```

### Database lock issues

If you encounter database lock errors:

```bash
# Delete stale lock files
rm -f data/*.db-shm data/*.db-wal
```

### Test cases not persisting after restart

If test cases disappear after restarting the application, ensure that:
1. The database migration is called on startup (check `src-tauri/src/main.rs` for `db.migrate().await`)
2. Database file path is correct (default: `data/wuid_tunnel.db`)
3. Write permissions on the data directory are sufficient

The application automatically creates the database and runs migrations on startup.

### Build errors

For Rust build errors, try:

```bash
cd src-tauri
cargo clean
cargo update
```

For frontend build errors:

```bash
npm cache clean --force
rm -rf node_modules
npm install
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source and available under the [MIT License](LICENSE).

## Acknowledgments

- [Tauri Team](https://tauri.app/) for the amazing desktop app framework
- [Vite Team](https://vitejs.dev/) for the lightning-fast build tool
- [Tailwind Labs](https://tailwindcss.com/) for the utility-first CSS framework
- [Rust Community](https://www.rust-lang.org/) for the amazing programming language
