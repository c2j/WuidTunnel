# Quick Start Guide: Merged WuidTunnel Application

**Feature**: Merge tobemerge functionality into main directory
**Date**: 2026-01-13

## Overview

This guide describes how to build, run, and test the merged WuidTunnel application after integrating tobemerge functionality. The merged application combines the main directory's core framework with tobemerge's test automation capabilities.

## Prerequisites

### Required Software

1. **Rust Toolchain** (1.75 or higher)
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   source "$HOME/.cargo/env"
   rustc --version  # Should show 1.75+
   ```

2. **Node.js** (18 or higher)
   ```bash
   node --version  # Should show v18+
   # If using nvm:
   nvm install 18
   nvm use 18
   ```

3. **Tauri CLI** (1.8.0)
   ```bash
   cargo install tauri-cli --locked --version 1.8.0
   # Verify installation:
   tauri --version  # Should show 1.8.0
   ```

4. **Browser Drivers** (for testing)
   - **Chrome**: Chrome 86+ with ChromeDriver
   - **Firefox**: Firefox 78+ with GeckoDriver
   - **Edge**: Edge 88+ with MSEdgeDriver
   - **Safari**: Safari 14+ (macOS only, SafariDriver included with Xcode)

5. **Optional: Development Tools**
   - VS Code or similar IDE with Rust and TypeScript support
   - Git for version control

## Initial Setup

### 1. Install Dependencies

#### Root Dependencies
```bash
cd /path/to/WuidTunnel
npm install
```

This installs:
- React 18.2.0
- TypeScript 5.0.2
- Vite 4.4.4
- TailwindCSS 3.3.3
- @tauri-apps/api 1.6.0
- @tauri-apps/plugin-opener 1

#### Rust Dependencies (Automatic)
Rust dependencies are installed automatically when you run the build:
- Tauri 1.8
- SQLx (for SQLite)
- thirtyfour (for WebDriver)
- tokio (async runtime)
- serde (serialization)
- thiserror (error handling)

### 2. Verify Installation

Check that all dependencies are correctly installed:

```bash
# Verify Node.js and npm packages
npm list --depth=0

# Verify Rust and Cargo packages
cargo tree --depth 1

# Verify Tauri CLI
tauri --version
```

Expected output:
- Node.js: v18+
- React: 18.2.0
- Tauri CLI: 1.8.0
- Cargo should show tauri 1.8 in dependency tree

## Development Mode

### Starting the Application

Run the development server with hot reload:

```bash
cd /path/to/WuidTunnel
npm run tauri:dev
```

This will:
1. Start Vite dev server for frontend (http://localhost:1420)
2. Compile Rust backend code
3. Launch Tauri window
4. Connect frontend to backend via IPC
5. Enable hot reload for both frontend and backend changes

**First Run Notes**:
- First build will take longer as Cargo downloads and compiles dependencies
- Browser drivers may need to be downloaded if not already installed
- Database file will be created automatically on first run
- Default configuration will be created

### Development Workflow

1. **Make Changes**: Edit code in `src-tauri/src/` (Rust) or `frontend/src/` (React/TypeScript)
2. **Hot Reload**: Frontend changes reload automatically; backend changes trigger recompilation
3. **Check Errors**: Watch terminal for compilation errors or warnings
4. **Test Changes**: Verify functionality in running application
5. **Debugging**: Use browser DevTools and Tauri devtools for debugging

### Debugging Tips

#### Frontend Debugging
- Open DevTools in the Tauri window (F12 or Cmd+Option+I)
- View React DevTools for component inspection
- Check console for JavaScript errors and warnings
- Network tab shows IPC requests/responses

#### Backend Debugging
- View terminal for Rust compilation errors
- Use `println!` or `dbg!` macros for debugging
- Check Tauri devtools console for backend logs
- Use `cargo test` to run Rust unit tests

## Building for Production

### Standard Build

Create a release build for your current platform:

```bash
cd /path/to/WuidTunnel
npm run tauri:build
```

Build artifacts will be in:
- `src-tauri/target/release/bundle/` (macOS app, Windows exe, Linux app)
- `frontend/dist/` (bundled frontend assets)

### Cross-Platform Builds

To build for all supported platforms:

#### Windows
```bash
# Windows requires cross-compilation
npm run tauri:build
# Or use GitHub Actions for automated builds
```

#### macOS
```bash
# Build on macOS for macOS app
npm run tauri:build
```

#### Linux
```bash
# Build on Linux for Linux app
npm run tauri:build
```

## Running Tests

### Frontend Tests

Run React component tests:

```bash
cd /path/to/WuidTunnel
npm test
```

Run with coverage:

```bash
npm test -- --coverage
```

### Backend Tests

Run Rust unit tests:

```bash
cd /path/to/WuidTunnel
cargo test
```

Run with output:

```bash
cargo test -- --nocapture
```

Run specific test:

```bash
cargo test test_name
```

### Integration Tests

Run integration tests for browser automation:

```bash
cd /path/to/WuidTunnel
cargo test --test integration
```

### Property-Based Tests

Run proptest for core algorithms:

```bash
cd /path/to/WuidTunnel
cargo test --test property
```

This runs each property test 100+ times as required by constitution.

## Configuration

### Application Configuration

Configuration is stored in:
- **macOS**: `~/Library/Application Support/com.wuidtunnel.app/`
- **Linux**: `~/.config/wuidtunnel/`
- **Windows**: `%APPDATA%\\wuidtunnel\\`

Configuration files:
- `config.json`: Main application settings
- `database.db`: SQLite database file

### Environment Variables

Optional environment variables:

```bash
# Set log level
export RUST_LOG=wuidtunnel=debug

# Set database path
export WUIDTUNNEL_DB_PATH=/path/to/database.db
```

### Tauri Configuration

Main configuration in `src-tauri/tauri.conf.json`:
- Application name and identifier
- Window settings (size, min/max, decorations)
- Security settings (file system access permissions)
- Development mode flags

## Common Issues and Solutions

### Issue: Build Fails with "error: linker `rust-lld` not found"

**Cause**: Missing Rust toolchain component on Linux/macOS

**Solution**:
```bash
rustup target add x86_64-apple-darwin  # macOS Intel
rustup target add aarch64-apple-darwin    # macOS ARM
# Or install lld:
cargo install lld
```

### Issue: Tauri Window Doesn't Appear

**Cause**: Frontend compilation failed or IPC connection issue

**Solution**:
1. Check terminal for frontend build errors
2. Check browser console for JavaScript errors
3. Verify Tauri devtools for IPC errors
4. Try `npm run dev` (frontend only) to isolate issue

### Issue: Browser Automation Not Working

**Cause**: WebDriver driver not installed or incompatible

**Solution**:
1. Check browser driver version compatibility
2. Download correct driver for your browser version
3. Ensure driver is in system PATH
4. Test driver manually: `chromedriver --version`
5. Check SystemValidation page for detailed diagnostics

### Issue: Database "File Locked" Error

**Cause**: Multiple application instances trying to access database

**Solution**:
1. Close all running WuidTunnel instances
2. Delete lock file if stale: `rm database.db-shm`
3. Restart application

### Issue: IPC Communication Timeout

**Cause**: Backend operation taking too long or unresponsive

**Solution**:
1. Check backend logs for blocking operations
2. Increase timeout in Tauri configuration
3. Verify async/await patterns in backend code

## First Steps After Merge

### 1. Verify Backend Integration

Run backend tests to ensure all Rust code compiles:

```bash
cd /path/to/WuidTunnel
cargo test
```

Expected: All tests pass, no compilation warnings

### 2. Verify Frontend Integration

Start development mode:

```bash
npm run tauri:dev
```

Verify:
- All 7 pages load without errors
- Navigation between pages works
- UI components render correctly

### 3. Test Core Functionality

Create a simple test case:

1. Navigate to **TestCaseManager** page
2. Click "Create New Test Case"
3. Fill in basic information:
   - Name: "Test Google Search"
   - Target URL: "https://www.google.com"
   - Browser Type: Chrome
   - Timeout: 30 seconds
4. Click "Save"
5. Click "Execute Test"
6. Observe execution progress in **ExecutionCenter**
7. View results in results page

Expected: Test creates, executes, and shows results without errors

### 4. Run System Validation

Access the **SystemValidation** page to verify all components:

1. Click **SystemValidation** in sidebar
2. Review all validation checks:
   - Tauri API status
   - IPC communication
   - Database operations
   - WebDriver integration
   - Core agents functionality
3. All checks should show **passed** or **warning**

Expected: All core systems are functional and ready for use

## Performance Optimization

### Development Performance

1. **Disable Source Maps**: In `vite.config.ts` for faster builds
2. **Incremental Compilation**: Cargo builds incrementally by default
3. **Hot Module Replacement (HMR)**: Vite provides fast frontend updates

### Production Optimization

1. **Enable Code Splitting**: Vite automatically splits code
2. **Minify Assets**: Tauri minifies frontend and backend
3. **Optimize Assets**: Images and fonts are optimized during build
4. **Strip Symbols**: Rust release builds remove debug symbols

## Updating Dependencies

### Adding New Rust Dependencies

```bash
cargo add dependency_name
```

### Adding New Frontend Dependencies

```bash
npm install --save dependency_name
```

### Updating Existing Dependencies

```bash
# Rust dependencies
cargo update

# Frontend dependencies
npm update
npm audit fix
```

## Support and Troubleshooting

### Getting Help

1. **Check Documentation**: Read `README.md` and architecture docs
2. **Review Logs**:
   - Backend: Terminal output and Tauri devtools
   - Frontend: Browser console and DevTools
3. **System Validation**: Run built-in diagnostics
4. **Check Issues**: Review GitHub issues for similar problems

### Useful Commands

```bash
# Clean all build artifacts
npm run clean
cargo clean

# Check for outdated dependencies
cargo outdated
npm outdated

# Format code
cargo fmt
npm run lint

# Check for common issues
cargo clippy
```

## Next Steps

After successfully running the application:

1. **Read User Guide**: Navigate to help section for detailed usage
2. **Explore Features**: Try creating and executing test cases
3. **Configure System**: Adjust settings in Configuration page
4. **Integrate with Workflow**: Start using for real testing tasks

## Version Information

- **Application Version**: From `package.json` and `Cargo.toml`
- **Tauri Version**: 1.8.0 (preserved from main directory)
- **React Version**: 18.2.0 (preserved from main directory)
- **TypeScript Version**: 5.0.2 (preserved from main directory)
- **Node Version**: 18+ (minimum required)
- **Rust Version**: 1.75+ (minimum required)

## Architecture Notes

The merged application uses a **Tauri-based desktop architecture**:

- **Frontend**: React 18.2.0 + TypeScript 5.0.2 running in WebView
- **Backend**: Rust with Tauri 1.8 for system-level access
- **Communication**: IPC (Inter-Process Communication) via Tauri API
- **Database**: SQLite via SQLx for persistent storage
- **Browser Automation**: WebDriver protocol via thirtyfour crate

This architecture provides:
- Native performance of Rust backend
- Rich UI capabilities of React frontend
- Secure communication between layers
- Cross-platform compatibility (Windows, macOS, Linux)
