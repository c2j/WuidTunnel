import { invoke } from '@tauri-apps/api/tauri';
import { 
  TestCase, 
  AppConfiguration, 
  BrowserInfo,
  CreateTestCaseRequest,
  UpdateTestCaseRequest,
  BrowserType,
  ExecutionStatus,
} from '../types';

// Test Case Management Commands

export const createTestCase = async (request: CreateTestCaseRequest): Promise<TestCase> => {
  return invoke('create_test_case', {
    request: {
      name: request.name,
      description: request.description,
      requirement_text: request.requirementText,
      target_url: request.targetUrl,
      browser_type: request.browserType,
      timeout_seconds: request.timeoutSeconds,
      tags: request.tags,
    }
  });
};

export const getTestCases = async (): Promise<TestCase[]> => {
  return invoke('get_test_cases');
};

export const updateTestCase = async (id: string, request: UpdateTestCaseRequest): Promise<TestCase> => {
  return invoke('update_test_case', {
    id,
    request: {
      name: request.name,
      description: request.description,
      requirement_text: request.requirementText,
      target_url: request.targetUrl,
      browser_type: request.browserType,
      timeout_seconds: request.timeoutSeconds,
      tags: request.tags,
      status: request.status
    }
  });
};

export const deleteTestCase = async (id: string): Promise<void> => {
  return invoke('delete_test_case', { id });
};

// Test Execution Commands

export const executeTest = async (testCaseId: string): Promise<string> => {
  return invoke('execute_test', { test_case_id: testCaseId });
};

export const getExecutionStatus = async (executionId: string): Promise<ExecutionStatus> => {
  return invoke('get_execution_status', { execution_id: executionId });
};

export const cancelExecution = async (executionId: string): Promise<void> => {
  return invoke('cancel_execution', { execution_id: executionId });
};

export const getExecutionResult = async (executionId: string): Promise<any> => {
  return invoke('get_execution_result', { execution_id: executionId });
};

// Configuration Commands

export const getConfiguration = async (): Promise<AppConfiguration> => {
  return invoke('get_configuration');
};

export const updateConfiguration = async (config: AppConfiguration): Promise<AppConfiguration> => {
  return invoke('update_configuration', { config });
};

// Browser Management Commands

export const getAvailableBrowsers = async (): Promise<BrowserInfo[]> => {
  return invoke('get_available_browsers');
};

export const startBrowserSession = async (browserType: BrowserType, headless?: boolean): Promise<any> => {
  return invoke('start_browser_session', { browser_type: browserType, headless });
};

export const stopBrowserSession = async (sessionId: string): Promise<void> => {
  return invoke('stop_browser_session', { session_id: sessionId });
};

// System Validation Commands

export const validateSystem = async (): Promise<any> => {
  return invoke('validate_system');
};

export const getSystemInfo = async (): Promise<any> => {
  return invoke('get_system_info');
};