// Status Enums
export enum TestStatus {
  PASSED = 'PASSED',
  FAILED = 'FAILED',
  RUNNING = 'RUNNING',
  WAITING = 'WAITING',
  IDLE = 'IDLE'
}

export enum ExecutionStatusType {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

export enum BrowserType {
  Chrome = 'Chrome',
  Firefox = 'Firefox',
  Edge = 'Edge',
  Safari = 'Safari'
}

// Automation Models
export type ActionType = 'navigate' | 'input' | 'click' | 'wait' | 'verify' | 'scroll' | 'condition' | 'loop';

// AUITestAgent Concepts
export type AgentRole = 'planner' | 'observer' | 'executor' | 'verifier';

export interface AutomationStep {
  id: string;
  order: number;
  action: ActionType;
  targetSelector?: string;
  value?: string;
  description: string;
  
  // AUITestAgent Extensions
  agentRole?: AgentRole;
  reasoning?: string;
  
  trueSteps?: AutomationStep[];
  falseSteps?: AutomationStep[];
  loopSteps?: AutomationStep[];
}

// Chat Types
export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: string;
  agentRole?: AgentRole;
}

// Data Models
export interface TestCase {
  id: string;
  name: string;
  description: string;
  requirementText: string;
  targetUrl: string;
  browserType: BrowserType;
  timeoutSeconds: number;
  createdAt: string;
  updatedAt: string;
  status: TestStatus;
  lastRun?: string;
  tags: string[];
  automationSteps?: AutomationStep[];
  scripts?: Record<string, string>;
}

export interface DraftState {
  agentState: 'idle' | 'planning' | 'observing' | 'executing' | 'verifying' | 'waiting_for_user';
  recordingState: 'idle' | 'recording' | 'paused' | 'spy';
  chatHistory: ChatMessage[];
  userInput: string;
  generatedSteps: AutomationStep[];
  browserUrl: string;
  urlInput: string;
  activeTab: 'steps' | 'karate' | 'robot' | 'json';
  formData: Partial<TestCase>;
  editorContent: string;
  scriptCache: Record<string, string>;
}

export interface LogDetails {
  stackTrace?: string;
  selector?: string;
  screenshot?: string;
  duration?: string;
  params?: Record<string, any>;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG' | 'SUCCESS';
  message: string;
  details?: LogDetails;
}

export interface ExecutionStep {
  id: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  duration?: string;
}

export interface VerificationPoint {
  id: string;
  description: string;
  status: 'passed' | 'failed' | 'pending';
  result?: string;
}

export type Timeout = number;

export interface ExecutionStatus {
  id: string;
  test_case_id: string;
  status: ExecutionStatusType;
  progress_percentage: number;
  current_step: number;
  total_steps: number;
  error_message?: string;
  start_time?: string;
  end_time?: string;
}

export interface AppConfiguration {
  language: string;
  theme: 'light' | 'dark' | 'auto';
  autoSave: boolean;
  defaultBrowser: BrowserType;
  headless: boolean;
  webDriverPath: string;
  maxHistory: number;
}

export interface BrowserInfo {
  browser_type: BrowserType;
  version: string;
  available: boolean;
  driver_path?: string;
}

export interface CreateTestCaseRequest {
  name: string;
  description?: string;
  requirementText: string;
  targetUrl: string;
  browserType: BrowserType;
  timeoutSeconds?: number;
  tags?: string[];
}

export interface UpdateTestCaseRequest {
  name?: string;
  description?: string;
  requirementText?: string;
  targetUrl?: string;
  browserType?: BrowserType;
  timeoutSeconds?: number;
  tags?: string[];
  status?: 'draft' | 'ready' | 'archived';
}
