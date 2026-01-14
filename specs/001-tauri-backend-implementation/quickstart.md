# Quickstart Guide: Tauri Backend Implementation

**Feature**: 001-tauri-backend-implementation
**Date**: 2026-01-14
**Audience**: Developers implementing the Tauri backend

---

## Prerequisites

### Required Software

- **Rust**: 1.75 or higher
  ```bash
  rustc --version  # Should show 1.75+
  ```

- **Node.js**: 18 or higher
  ```bash
  node --version  # Should show 18+
  ```

- **Tauri CLI**: 1.6.0
  ```bash
  cargo install tauri-cli --locked --version 1.6.0
  ```

- **Browser Drivers**: ChromeDriver, GeckoDriver, MSEdgeDriver
  - Download from [Selenium WebDriver Downloads](https://github.com/SeleniumHQ/selenium/wiki/Driver-Downloads)
  - Add to system PATH or configure in app settings

### Required Knowledge

- Basic Rust programming (ownership, borrowing, async/await)
- Tauri IPC communication concepts
- SQLite database operations
- WebDriver automation basics

---

## Project Structure

```
WuidTunnel/
├── src-tauri/                    # Tauri backend (Rust)
│   ├── src/
│   │   ├── main.rs                # Application entry point
│   │   ├── lib.rs                 # Backend logic and Tauri commands
│   │   ├── commands.rs             # Tauri command implementations
│   │   ├── database.rs             # SQLite database operations
│   │   ├── models.rs               # Data models and types
│   │   ├── error.rs                # Error handling with thiserror
│   │   ├── encryption.rs           # API key encryption
│   │   └── core/                  # Automation agents
│   │       ├── requirement_parser.rs
│   │       ├── llm_client.rs
│   │       ├── observer_agent.rs
│   │       ├── executor_agent.rs
│   │       ├── planner_agent.rs
│   │       ├── monitor_agent.rs
│   │       ├── verification_module.rs
│   │       ├── browser_manager.rs
│   │       └── webdriver_client.rs
│   ├── Cargo.toml                  # Rust dependencies
│   └── tauri.conf.json             # Tauri configuration
│
├── frontend/                       # React frontend (already implemented)
│   └── src/
│       └── api/tauri.ts          # Tauri API wrappers
│
└── specs/001-tauri-backend-implementation/
    ├── spec.md                      # Feature specification
    ├── plan.md                      # Implementation plan (this)
    ├── research.md                  # Research findings
    ├── data-model.md                 # Database schema
    ├── contracts/                    # API contracts
    │   └── tauri-ipc-commands.md
    └── quickstart.md                # This file
```

---

## Development Workflow

### 1. Install Dependencies

```bash
# Install Rust dependencies
cd src-tauri
cargo install sqlx-cli --no-default-features --features sqlite

# Install Node.js dependencies
cd ../frontend
npm install
```

### 2. Set Up Database

```bash
# Create database directory
mkdir -p data

# Run migrations (if using sqlx)
cd src-tauri
sqlx database create --database-url sqlite:data/wuid_tunnel.db
sqlx migrate run --database-url sqlite:data/wuid_tunnel.db
```

### 3. Configure LLM API

Before running the application, you need to configure the LLM API:

```bash
# Run the app in development mode
cd ..
npm run tauri:dev
```

In the application:
1. Go to **Configuration** page
2. Select LLM provider (OpenAI or Google Gemini)
3. Enter your API key
4. Click "Save" to validate the key

**API Keys**:
- OpenAI: Get from https://platform.openai.com/api-keys
- Google Gemini: Get from https://makersuite.google.com/app/apikey

### 4. Run Tests

```bash
# Run all Rust tests
cd src-tauri
cargo test

# Run tests with coverage
cargo tarpaulin --out Html --output-dir coverage/

# Run property-based tests
cargo test --release proptest

# Run specific test module
cargo test --test commands_test
```

### 5. Run Development Server

```bash
# Start Tauri development mode
npm run tauri:dev
```

This will:
- Start Vite development server (frontend)
- Launch Tauri window with hot reload
- Watch for file changes and rebuild automatically

---

## Implementing a New Command

### Step 1: Add Command Signature

In `src-tauri/src/commands.rs`:

```rust
#[tauri::command]
pub async fn my_new_command(
    state: State<'_, AppState>,
    param1: String,
    param2: Option<u32>,
) -> Result<MyResponse, String> {
    // Implementation here
    Ok(MyResponse { field: "value" })
}
```

### Step 2: Register Command

In `src-tauri/src/main.rs`:

```rust
fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            // Existing commands
            commands::create_test_case,
            commands::get_test_cases,
            // Add new command
            commands::my_new_command,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

### Step 3: Add TypeScript Wrapper

In `frontend/src/api/tauri.ts`:

```typescript
import { invoke } from '@tauri-apps/api/tauri';
import { MyResponse } from '../types';

export const myNewCommand = async (
    param1: string,
    param2?: number
): Promise<MyResponse> => {
  return invoke('my_new_command', {
    param1,
    param2
  });
};
```

### Step 4: Write Tests (TDD Approach)

In `src-tauri/tests/unit/my_command_test.rs`:

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use crate::commands::my_new_command;

    #[tokio::test]
    async fn test_my_new_command_success() {
        // Arrange
        let state = setup_test_state().await;
        let param1 = "test_value".to_string();

        // Act
        let result = my_new_command(state, param1, None).await;

        // Assert
        assert!(result.is_ok());
        let response = result.unwrap();
        assert_eq!(response.field, "expected_value");
    }

    #[tokio::test]
    async fn test_my_new_command_validation_error() {
        // Arrange
        let state = setup_test_state().await;
        let param1 = "".to_string(); // Invalid: empty string

        // Act
        let result = my_new_command(state, param1, None).await;

        // Assert
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Invalid param1"));
    }
}
```

### Step 5: Run Tests and Verify

```bash
cargo test --test my_command_test
```

---

## Database Operations

### Running Queries

In `src-tauri/src/database.rs`:

```rust
use sqlx::SqlitePool;

pub async fn get_test_cases(pool: &SqlitePool) -> Result<Vec<TestCase>, DbError> {
    sqlx::query_as!(
        TestCase,
        r#"
        SELECT id, name, description, requirement_text as "requirementText",
               target_url as "targetUrl", browser_type as "browserType",
               timeout_seconds as "timeoutSeconds", status,
               created_at as "createdAt", updated_at as "updatedAt"
        FROM test_cases
        ORDER BY updated_at DESC
        "#
    )
    .fetch_all(pool)
    .await
    .map_err(|e| DbError::QueryFailed(e.to_string()))
}
```

### Transactions

```rust
pub async fn create_test_case_with_steps(
    pool: &SqlitePool,
    test_case: &TestCase,
    steps: &[AutomationStep],
) -> Result<(), DbError> {
    let mut tx = pool.begin().await
        .map_err(|e| DbError::TransactionFailed(e.to_string()))?;

    // Insert test case
    sqlx::query!(
        r#"
        INSERT INTO test_cases (id, name, requirement_text, target_url, browser_type, timeout_seconds, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
        test_case.id, test_case.name, test_case.requirement_text,
        test_case.target_url, test_case.browser_type, test_case.timeout_seconds,
        test_case.created_at, test_case.updated_at
    )
    .execute(&mut *tx)
    .await
    .map_err(|e| DbError::InsertFailed(e.to_string()))?;

    // Insert steps
    for step in steps {
        sqlx::query!(
            r#"
            INSERT INTO automation_steps (id, test_case_id, order, action, description, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            "#,
            step.id, test_case.id, step.order, step.action, step.description, step.created_at
        )
        .execute(&mut *tx)
        .await
        .map_err(|e| DbError::InsertFailed(e.to_string()))?;
    }

    tx.commit().await
        .map_err(|e| DbError::CommitFailed(e.to_string()))?;

    Ok(())
}
```

---

## LLM Integration

### Using OpenAI API

In `src-tauri/src/core/llm_client.rs`:

```rust
use async_openai::Client;

pub async fn parse_requirements(
    client: &Client,
    requirement_text: &str,
) -> Result<RequirementData, LlmError> {
    let prompt = format!(
        "Extract structured data from the following test requirement in Chinese:\n\n{}\n\n\
        Output JSON with fields: url (string), actions (array of objects with type, selector, value), \
        verifications (array of objects with type, expected_value).",
        requirement_text
    );

    let response = client
        .chat()
        .create(&ChatCompletionRequest {
            model: "gpt-3.5-turbo".to_string(),
            messages: vec![ChatMessage::system("You are a test automation expert.".to_string()),
                          ChatMessage::user(prompt)],
            ..Default::default()
        })
        .await
        .map_err(|e| LlmError::ApiError(e.to_string()))?;

    let content = response.choices[0].message.content.as_ref()
        .ok_or(LlmError::NoResponse)?;
    let data: RequirementData = serde_json::from_str(content)
        .map_err(|e| LlmError::ParseError(e.to_string()))?;

    Ok(data)
}
```

### Using Google Gemini API

```rust
use reqwest::Client as HttpClient;

pub async fn parse_requirements_gemini(
    http_client: &HttpClient,
    api_key: &str,
    requirement_text: &str,
) -> Result<RequirementData, LlmError> {
    let prompt = format!(
        "Extract structured data from the following test requirement in Chinese:\n\n{}",
        requirement_text
    );

    let response = http_client
        .post("https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent")
        .header("Authorization", format!("Bearer {}", api_key))
        .json(&serde_json::json!({
            "contents": [{
                "parts": [{"text": prompt}]
            }]
        }))
        .send()
        .await
        .map_err(|e| LlmError::NetworkError(e.to_string()))?;

    // Parse response...
    Ok(data)
}
```

---

## WebDriver Automation

### Starting a Browser Session

In `src-tauri/src/core/browser_manager.rs`:

```rust
use thirtyfour::prelude::*;

pub async fn start_browser_session(
    browser_type: BrowserType,
    headless: bool,
) -> Result<String, DriverError> {
    let caps = match browser_type {
        BrowserType::Chrome => {
            let mut caps = DesiredCapabilities::chrome();
            caps.add_chrome_arg("--disable-gpu");
            if headless {
                caps.add_chrome_arg("--headless");
            }
            caps
        }
        // Firefox, Edge, Safari...
    };

    let driver = WebDriver::new("http://localhost:9515", &caps).await
        .map_err(|e| DriverError::StartFailed(e.to_string()))?;

    let session_id = Uuid::new_v4().to_string();

    // Save session to database...
    save_browser_session(&session_id, browser_type, headless).await?;

    Ok(session_id)
}
```

### Executing Automation Steps

In `src-tauri/src/core/executor_agent.rs`:

```rust
pub async fn execute_step(
    driver: &WebDriver,
    step: &AutomationStep,
) -> Result<StepResult, ExecutionError> {
    let result = match step.action {
        ActionType::Navigate => {
            driver.goto(&step.value.unwrap()).await
                .map_err(|e| ExecutionError::NavigationFailed(e.to_string()))?;
            StepResult::Success
        }
        ActionType::Click => {
            let element = driver.find(By::Css(&step.target_selector.unwrap())).await?;
            element.click().await?;
            StepResult::Success
        }
        ActionType::Input => {
            let element = driver.find(By::Css(&step.target_selector.unwrap())).await?;
            element.send_keys(&step.value.unwrap()).await?;
            StepResult::Success
        }
        // Wait, Verify, Scroll...
    };

    Ok(result)
}
```

---

## Error Handling

### Custom Error Types

In `src-tauri/src/error.rs`:

```rust
use thiserror::Error;

#[derive(Error, Debug)]
pub enum WuidTunnelError {
    #[error("Database error: {0}")]
    Database(#[from] DbError),

    #[error("LLM error: {0}")]
    Llm(#[from] LlmError),

    #[error("WebDriver error: {0}")]
    Driver(#[from] DriverError),

    #[error("Validation error: {0}")]
    Validation(String),
}

impl From<WuidTunnelError> for String {
    fn from(error: WuidTunnelError) -> String {
        error.to_string()
    }
}
```

### Handling Errors in Commands

```rust
#[tauri::command]
pub async fn create_test_case(
    state: State<'_, AppState>,
    request: CreateTestCaseRequest,
) -> Result<TestCase, String> {
    match create_test_case_impl(&state.db, request).await {
        Ok(test_case) => Ok(test_case),
        Err(WuidTunnelError::Validation(msg)) => {
            // Return user-friendly validation error
            Err(format!("Invalid input: {}", msg))
        }
        Err(e) => {
            log::error!("Failed to create test case: {:?}", e);
            Err("Failed to create test case. Please try again.".to_string())
        }
    }
}
```

---

## Testing

### Unit Tests

```bash
# Run all unit tests
cargo test

# Run with output
cargo test -- --nocapture

# Run specific test
cargo test test_create_test_case_success
```

### Integration Tests

```bash
# Run integration tests (require running application)
cargo test --test integration -- --ignored
```

### Property-Based Tests

```bash
# Run proptest tests
cargo test --release proptest
```

### Coverage

```bash
# Generate coverage report
cargo tarpaulin --out Html --output-dir coverage/

# View report
open coverage/index.html
```

---

## Building for Production

### Build Desktop Application

```bash
# Build for current platform
npm run tauri:build

# Output directory: src-tauri/target/release/bundle/
# Windows: .exe installer
# macOS: .app bundle
# Linux: .AppImage or binary
```

### Cross-Platform Building

Use GitHub Actions or manual cross-compilation:

```bash
# For Windows on macOS
cross build --target x86_64-pc-windows-gnu

# For Linux on macOS
cross build --target x86_64-unknown-linux-gnu
```

---

## Troubleshooting

### Database Lock Error

```bash
# Remove stale lock files
rm -f data/*.db-shm data/*.db-wal
```

### Browser Driver Version Mismatch

```bash
# Check Chrome version
google-chrome --version

# Check ChromeDriver version
chromedriver --version

# Download matching version from:
# https://googlechromelabs.github.io/chrome-for-testing/
```

### Tauri Build Error

```bash
# Clean and rebuild
cd src-tauri
cargo clean
cargo build
```

### LLM API Timeout

- Check network connectivity
- Verify API key is valid
- Increase timeout in configuration
- Check API service status

---

## Additional Resources

- [Tauri Documentation](https://tauri.app/v1/guides/)
- [Rust Book](https://doc.rust-lang.org/book/)
- [SQLx SQLite](https://docs.rs/sqlx/latest/sqlx/)
- [thirtyfour WebDriver](https://docs.rs/thirtyfour/)
- [Project README](../../README.md)
- [Constitution](../../.specify/memory/constitution.md)

---

## Getting Help

- Check [GitHub Issues](https://github.com/your-repo/WuidTunnel/issues)
- Review [research.md](research.md) for technical decisions
- Review [data-model.md](data-model.md) for database schema
- Review [contracts/tauri-ipc-commands.md](contracts/tauri-ipc-commands.md) for API details
