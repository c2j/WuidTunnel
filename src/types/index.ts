// Type definitions for WuidTunnel frontend

export interface TestCase {
  id: string;
  name: string;
  description?: string;
  requirement_text: string;
  target_url: string;
  browser_type: BrowserType;
  timeout_seconds: number;
  created_at: string;
  updated_at: string;
  tags: string[];
}

export interface CreateTestCaseRequest {
  name: string;
  description?: string;
  requirement_text: string;
  target_url: string;
  browser_type: BrowserType;
  timeout_seconds?: number;
  tags?: string[];
}

export interface UpdateTestCaseRequest {
  name?: string;
  description?: string;
  requirement_text?: string;
  target_url?: string;
  browser_type?: BrowserType;
  timeout_seconds?: number;
  tags?: string[];
}

export type BrowserType = 'Chrome' | 'Firefox' | 'Edge' | 'Safari';

export interface ExecutionStatus {
  id: string;
  test_case_id: string;
  status: ExecutionStatusType;
  start_time: string;
  end_time?: string;
  progress_percentage: number;
  current_step?: string;
  error_message?: string;
}

export type ExecutionStatusType = 'Running' | 'Completed' | 'Failed' | 'Cancelled';

export interface TestResult {
  execution_id: string;
  overall_success: boolean;
  execution_time_seconds: number;
  steps_completed: number;
  steps_total: number;
  verification_results: VerificationResult[];
  error_message?: string;
  screenshots: string[];
}

export interface VerificationResult {
  point_id: string;
  success: boolean;
  confidence: number;
  explanation: string;
  evidence: Evidence[];
}

export interface Evidence {
  evidence_type: EvidenceType;
  description: string;
  data: any;
}

export type EvidenceType = 'Screenshot' | 'ElementText' | 'PageSource' | 'NetworkLog' | 'ConsoleLog';

export interface AppConfiguration {
  default_browser: BrowserType;
  default_timeout_seconds: number;
  max_concurrent_executions: number;
  screenshot_on_failure: boolean;
  log_level: LogLevel;
  webdriver_settings: WebDriverSettings;
}

export type LogLevel = 'Error' | 'Warn' | 'Info' | 'Debug' | 'Trace';

export interface WebDriverSettings {
  chrome_driver_path?: string;
  firefox_driver_path?: string;
  edge_driver_path?: string;
  headless_mode: boolean;
  window_size: WindowSize;
  implicit_wait_seconds: number;
}

export interface WindowSize {
  width: number;
  height: number;
}

export interface BrowserInfo {
  browser_type: BrowserType;
  version: string;
  available: boolean;
  driver_path?: string;
}

export interface ExecutionProgress {
  execution_id: string;
  progress_percentage: number;
  current_step: string;
  steps_completed: number;
  steps_total: number;
  elapsed_time_seconds: number;
}

export interface BrowserSessionStatus {
  session_id: string;
  browser_type: BrowserType;
  status: SessionStatus;
  current_url?: string;
}

export type SessionStatus = 'Starting' | 'Active' | 'Stopping' | 'Stopped' | 'Error';

// UI State types
export interface UIState {
  currentView: string;
  sidebarCollapsed: boolean;
  selectedTestCase?: TestCase;
  currentExecution?: ExecutionStatus;
  theme: 'light' | 'dark';
  developmentMode: boolean;
}

// App State types
export interface AppState {
  testCases: TestCase[];
  currentExecution: ExecutionStatus | null;
  configuration: AppConfiguration;
  ui: UIState;
}

export type AppAction = 
  | { type: 'SET_TEST_CASES'; payload: TestCase[] }
  | { type: 'ADD_TEST_CASE'; payload: TestCase }
  | { type: 'UPDATE_TEST_CASE'; payload: { id: string; updates: Partial<TestCase> } }
  | { type: 'DELETE_TEST_CASE'; payload: string }
  | { type: 'START_EXECUTION'; payload: ExecutionStatus }
  | { type: 'UPDATE_EXECUTION'; payload: Partial<ExecutionStatus> }
  | { type: 'END_EXECUTION' }
  | { type: 'UPDATE_CONFIG'; payload: Partial<AppConfiguration> }
  | { type: 'SET_UI_STATE'; payload: Partial<UIState> };

// IPC Events
export interface IPCEvents {
  'test-execution-progress': ExecutionProgress;
  'test-execution-complete': TestResult;
  'test-execution-error': ExecutionError;
  'browser-session-status': BrowserSessionStatus;
}

export interface ExecutionError {
  execution_id: string;
  error_type: string;
  message: string;
  timestamp: string;
}