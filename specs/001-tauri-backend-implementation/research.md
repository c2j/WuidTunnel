# Research: Tauri Backend Implementation

**Feature**: 001-tauri-backend-implementation
**Date**: 2026-01-14
**Purpose**: Resolve technical unknowns and validate design decisions for Phase 1

---

## 1. TDD Workflow Adoption and Documentation Practices

### Decision
**ADOPT**: Red-Green-Refactor TDD cycle with cargo test

### Rationale
- Constitution mandates Test-Driven Excellence as NON-NEGOTIABLE
- Rust's strong type system and cargo test infrastructure naturally support TDD
- WuidTunnel as a testing tool must exemplify TDD practices
- TDD serves as living documentation for complex automation logic

### Implementation Approach
- Write failing unit tests before implementing each Tauri command
- Use `#[test]` attribute for synchronous functions, `#[tokio::test]` for async
- Document test coverage using `cargo tarpaulin` or `llvm-cov` tools
- Maintain test files alongside source files (e.g., `commands.rs` → `commands_test.rs`)
- Create feature-specific test modules in `src-tauri/tests/unit/`

### Alternatives Considered
- **Test-After approach**: Rejected per constitution
- **Test-Last approach**: Rejected per constitution
- **Test-only for public APIs**: Rejected - all code needs tests

---

## 2. Test Coverage Measurement and 80% Baseline

### Decision
**USE**: cargo-tarpaulin for coverage measurement, 80% minimum baseline

### Rationale
- cargo-tarpaulin is the standard Rust coverage tool
- Integrates with CI/CD pipelines easily
- Produces HTML and LCOV reports for visualization
- Constitution explicitly mandates 80% coverage baseline
- Critical for testing platform to have high test confidence

### Implementation Approach
- Install `cargo-tarpaulin` via `cargo install cargo-tarpaulin`
- Run `cargo tarpaulin --out Html --output-dir coverage/`
- Set up CI pipeline gate: coverage must be ≥80% to pass
- Exclude generated code and test fixtures from coverage calculation
- Track coverage trends over time with badges in README

### Alternatives Considered
- **llvm-cov**: Rejected - less mature, harder CI integration
- **kcov**: Rejected - deprecated, not actively maintained
- **No coverage measurement**: Rejected - violates constitution

---

## 3. Cross-Platform CI/CD Setup (Windows, macOS, Linux)

### Decision
**USE**: GitHub Actions with matrix builds for all three platforms

### Rationale
- Constitution requires testing on Windows, macOS, Linux before release
- GitHub Actions provides native support for all three platforms
- Matrix builds allow parallel testing across platforms
- Free tier sufficient for this project scale
- Easy integration with cargo commands and caching

### Implementation Approach
- Create `.github/workflows/test.yml` with platform matrix
- Test on: `ubuntu-latest`, `macos-latest`, `windows-latest`
- Cache cargo dependencies and target directories
- Run: `cargo test --all-features --all-targets`
- Run clippy and rustfmt checks
- Install browser drivers on each platform (chromedriver, geckodriver, etc.)
- Fail if any platform test fails

### Alternatives Considered
- **GitLab CI**: Rejected - project uses GitHub
- **CircleCI**: Rejected - unnecessary cost for this project
- **Manual testing**: Rejected - violates constitution requirement
- **Single platform CI**: Rejected - violates cross-platform requirement

---

## 4. Chinese Language Support in Selected LLM Providers

### Decision
**SUPPORT**: Both OpenAI and Google Gemini support Chinese language

### Rationale
- Constitution (Principle IV) requires supporting Chinese natural language input
- OpenAI GPT-3.5/GPT-4 models have excellent Chinese understanding
- Google Gemini models trained on multilingual datasets including Chinese
- Both providers documented to handle Chinese text correctly
- Core value proposition is natural language-driven testing in Chinese

### Implementation Approach
- Configure LLM API client with appropriate language settings
- Add system prompts in Chinese for better context understanding
- Validate Chinese language support during API key validation (FR-001.6)
- Document Chinese language capabilities in user-facing help
- Test with sample Chinese requirement texts

### Provider-Specific Details

**OpenAI**:
- GPT-3.5-turbo and GPT-4 fully support Chinese
- No special configuration needed
- Response quality: Excellent for technical and natural language

**Google Gemini**:
- gemini-pro and gemini-ultra support Chinese
- May need to specify language in generation config
- Response quality: Very good, slightly faster than GPT-4

### Alternatives Considered
- **English-only**: Rejected - violates constitution and user needs
- **Custom translation layer**: Rejected - unnecessary complexity, native support sufficient
- **Local LLM**: Rejected - higher infrastructure overhead, less mature

---

## 5. JSON/HTML Test Result Export Implementation

### Decision
**IMPLEMENT**: Native JSON export + optional HTML report generation

### Rationale
- Constitution (Principle V) requires exporting test results in structured formats
- JSON is required for automation and API integration
- HTML reports provide human-readable summaries for users
- WuidTunnel already captures structured execution data
- Export enables external reporting, CI integration, and archival

### Implementation Approach
**JSON Export**:
- Serialize `TestExecution` entity to JSON using Serde
- Include all execution logs, screenshots (base64 encoded), and results
- Export command: `export_execution_result(execution_id: String) -> PathBuf`
- File format: `execution-{timestamp}-{id}.json`

**HTML Report** (Optional, Phase 2+):
- Use tera template engine for HTML generation
- Include executive summary, step-by-step results, screenshots, logs
- Style with embedded CSS for standalone viewing
- Export command: `generate_html_report(execution_id: String) -> PathBuf`
- File format: `report-{timestamp}-{id}.html`

### Alternatives Considered
- **Only JSON**: Rejected - lacks human-readable reports
- **Only HTML**: Rejected - not machine-readable
- **PDF reports**: Rejected - overcomplicated for this use case
- **CSV export**: Rejected - insufficient for nested log structures

---

## 6. Page Element Identification Optimization (<1s)

### Decision
**OPTIMIZE**: Use thirtyfour's `By` strategies with parallel element lookups

### Rationale
- Constitution (Quality Standards) requires <1s per page
- WebDriver element identification is a known performance bottleneck
- thirtyfour provides optimized selector strategies
- Parallel lookups and caching can significantly improve performance
- User experience degrades quickly with slow element identification

### Implementation Approach
- Use specific selectors (By.id, By.name) over generic (By.css)
- Implement element cache for repeated lookups within same execution
- Use `WebDriver::find_elements` with multiple strategies in parallel
- Add timeout with explicit wait (2s max, fail fast if not found)
- Implement shadow DOM penetration using JavaScript if needed
- Log identification time for monitoring and optimization

### thirtyfour Optimization Techniques
- Pre-fetch all interactive elements when page loads
- Use `By::from_xpath("//button[contains(text(), 'xxx')]")` for text-based searches
- Leverage browser's native querySelector via `execute_script`
- Cache element coordinates to avoid re-querying

### Performance Targets
- Simple ID/name selectors: <100ms
- Text-based selectors: <500ms
- Complex XPath: <1s
- Failed lookups: <2s (with early timeout)

### Alternatives Considered
- **No optimization**: Rejected - violates <1s requirement
- **Custom element finding**: Rejected - re-implementing thirtyfour
- **Always use JavaScript**: Rejected - bypasses WebDriver benefits

---

## 7. 24-Hour Stability Testing Approach

### Decision
**IMPLEMENT**: Automated soak test running 24+ hours with synthetic workload

### Rationale
- Constitution (Quality Standards) requires 24-hour continuous operation
- Desktop applications need to test for memory leaks, resource exhaustion
- Browser automation is resource-intensive and may have long-running bugs
- Soak testing validates stability under realistic sustained load
- Must pass before feature merge (constitution gate)

### Implementation Approach
- Create `tests/stability/soak_test.rs` that runs 24+ hours
- Synthetic workload:
  - Create 100 test cases with various complexity
  - Execute tests continuously in serial and concurrent modes
  - Simulate browser crashes and test recovery
  - Mix of successful and failing tests
- Monitor metrics:
  - Memory usage (must stay <2GB)
  - CPU usage (must stay <80%)
  - Thread count (must not grow unbounded)
  - Database file size growth
  - WebDriver session cleanup
- Alert on anomalies (memory leaks, zombie processes)
- Automated logs capture for post-mortem analysis

### CI/CD Integration
- Run soak test weekly or before major releases
- Use GitHub Actions self-hosted runners for long-running jobs
- Report results to stability dashboard or logs

### Alternatives Considered
- **Manual 24-hour testing**: Rejected - not automated, not reproducible
- **Shorter duration (4-8 hours)**: Rejected - violates constitution
- **No stability testing**: Rejected - violates constitution requirement

---

## 8. Automatic Retry with Exponential Backoff Pattern

### Decision
**IMPLEMENT**: tokio-retry crate with exponential backoff for transient failures

### Rationale
- Constitution (Quality Standards) requires automatic retry with exponential backoff
- Network operations (LLM API, WebDriver) often experience transient failures
- Exponential backoff prevents overwhelming systems during outages
- tokio-retry is battle-tested and integrates with Tokio async runtime
- Improves reliability without user intervention

### Implementation Approach
- Add `tokio-retry = "0.3"` to dependencies
- Configure retry strategies per operation type:

**LLM API Calls**:
- Initial delay: 100ms
- Multiplier: 2.0
- Max delay: 30s
- Max attempts: 5
- Retry on: 500-599 status, network errors, timeouts

**WebDriver Operations**:
- Initial delay: 50ms
- Multiplier: 1.5
- Max delay: 10s
- Max attempts: 3
- Retry on: StaleElementReference, ElementNotInteractable, timeout

**Database Operations**:
- Initial delay: 10ms
- Multiplier: 2.0
- Max delay: 5s
- Max attempts: 5
- Retry on: locked database, connection errors

- Log all retry attempts with backoff time
- Fail after max attempts with clear error message

### Code Pattern
```rust
use tokio_retry::RetryStrategy;
use tokio_retry::strategy::{jitter, ExponentialBackoff};

let retry_strategy = ExponentialBackoff::from_millis(100)
    .map(jitter) // Add randomness to avoid thundering herd
    .take(5);  // Max 5 attempts

retry_strategy.retry(|_| async {
    // Perform operation
    my_operation().await
}).await?;
```

### Alternatives Considered
- **Fixed delay retries**: Rejected - doesn't satisfy "exponential backoff" requirement
- **No retries**: Rejected - violates constitution requirement
- **Manual retry in UI**: Rejected - poor user experience
- **Backoff crate**: Rejected - less mature than tokio-retry for async

---

## Summary

### Decisions Made
1. ✅ Adopt Red-Green-Refactor TDD with cargo test
2. ✅ Use cargo-tarpaulin for coverage, enforce 80% baseline
3. ✅ Implement GitHub Actions matrix builds for Windows/macOS/Linux
4. ✅ Support Chinese language in OpenAI and Gemini APIs
5. ✅ Implement JSON export + optional HTML reports
6. ✅ Optimize page element identification with thirtyfour strategies
7. ✅ Create automated 24-hour soak tests for stability
8. ✅ Use tokio-retry with exponential backoff for transient failures

### Research Complete
All NEEDS CLARIFICATION items from Constitution Check resolved. Ready to proceed to Phase 1: Design & Contracts.
