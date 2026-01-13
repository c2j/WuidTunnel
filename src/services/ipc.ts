// IPC service implementation - unified interface for Tauri and Mock providers

import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { withRetry, RetryPresets, handleAsync } from '../utils/errorHandler';
import type {
  TestCase,
  CreateTestCaseRequest,
  UpdateTestCaseRequest,
  ExecutionStatus,
  AppConfiguration,
  BrowserInfo,
  BrowserType,
  IPCEvents,
} from '../types';

// Unified IPC interface
export interface IPCProvider {
  // Test case management
  createTestCase(request: CreateTestCaseRequest): Promise<TestCase>;
  getTestCases(): Promise<TestCase[]>;
  updateTestCase(id: string, request: UpdateTestCaseRequest): Promise<TestCase>;
  deleteTestCase(id: string): Promise<void>;
  
  // Test execution
  executeTest(testCaseId: string): Promise<string>;
  getExecutionStatus(executionId: string): Promise<ExecutionStatus>;
  cancelExecution(executionId: string): Promise<void>;
  
  // Configuration management
  getConfiguration(): Promise<AppConfiguration>;
  updateConfiguration(config: Partial<AppConfiguration>): Promise<AppConfiguration>;
  
  // Browser management
  getAvailableBrowsers(): Promise<BrowserInfo[]>;
  startBrowserSession(browserType: BrowserType): Promise<string>;
  stopBrowserSession(sessionId: string): Promise<void>;
  
  // 新增的IPC方法
  // 交互日志管理
  createInteractionLog(executionId: string, testCaseId: string): Promise<string>;
  addActionToLog(
    executionId: string,
    actionType: string,
    actionData: any,
    success: boolean,
    errorMessage?: string,
    screenshotPath?: string
  ): Promise<string>;
  getInteractionLogs(executionId: string): Promise<any[]>;
  
  // 执行历史和统计
  getExecutionHistory(testCaseId?: string, limit?: number): Promise<ExecutionStatus[]>;
  getTestStatistics(): Promise<any>;
  cleanupOldExecutions(daysOld: number): Promise<number>;
  
  // 系统管理
  healthCheck(): Promise<any>;
  getSystemInfo(): Promise<any>;
  
  // 需求解析
  parseRequirement(requirementText: string): Promise<any>;
  
  // 浏览器扩展功能
  getBrowserSessionStatus(sessionId: string): Promise<any>;
  takeScreenshot(sessionId: string, description?: string): Promise<any>;
  getPageState(sessionId: string): Promise<any>;
  
  // 执行计划
  createExecutionPlan(testCaseId: string, planData: any): Promise<any>;
  
  // 事件系统
  emitTestEvent(eventName: string, payload: any): Promise<void>;
  
  // 执行者代理方法
  executorExecuteAction(
    sessionId: string,
    actionType: string,
    targetSelector: string,
    parameters: Record<string, any>,
    description?: string
  ): Promise<any>;
  executorExecuteActionsBatch(sessionId: string, actions: any[]): Promise<any[]>;
  executorVerifyElementExists(sessionId: string, selector: string): Promise<boolean>;
  executorVerifyElementVisible(sessionId: string, selector: string): Promise<boolean>;
  executorGetElementText(sessionId: string, selector: string): Promise<string>;
  executorCreateClickAction(selector: string, description?: string): Promise<any>;
  executorCreateTypeAction(selector: string, text: string, description?: string): Promise<any>;
  executorCreateNavigateAction(url: string, description?: string): Promise<any>;
  executorCreateWaitAction(durationMs: number, description?: string): Promise<any>;
  
  // 规划者代理方法
  plannerGenerateExecutionPlan(testCase: any): Promise<any>;
  plannerGenerateConcisePlan(requirement: string): Promise<any>;
  plannerCreateTestCaseFromRequirement(requirement: string, testName?: string): Promise<any>;
  
  // 监控者代理方法
  monitorStepCompletion(sessionId: string, step: any, executionStartMs: number): Promise<any>;
  monitorExecutionPlan(sessionId: string, executionPlan: any, actionResults: any[]): Promise<any>;
  monitorPerformHealthCheck(sessionId: string, checkName: string): Promise<any>;
  monitorGetAvailableHealthChecks(): Promise<string[]>;
  monitorCreateCompletionCriteria(
    name: string,
    successIndicators: string[],
    failureIndicators: string[],
    timeoutMs?: number,
    requiredConfidence?: number
  ): Promise<any>;
  
  // 集成方法
  executeCompleteTestWorkflow(
    sessionId: string,
    requirement: string,
    browserType?: string
  ): Promise<any>;
  
  // Event listening
  addEventListener<T extends keyof IPCEvents>(
    event: T, 
    handler: (payload: IPCEvents[T]) => void
  ): () => void;
  removeEventListener<T extends keyof IPCEvents>(
    event: T, 
    handler: (payload: IPCEvents[T]) => void
  ): void;
}

// Tauri implementation
export class TauriIPCProvider implements IPCProvider {
  async createTestCase(request: CreateTestCaseRequest): Promise<TestCase> {
    return await handleAsync(
      () => withRetry(() => invoke('create_test_case', { request }), RetryPresets.IPC),
      { component: 'TauriIPCProvider', action: 'createTestCase' }
    );
  }
  
  async getTestCases(): Promise<TestCase[]> {
    return await handleAsync(
      () => withRetry(() => invoke('get_test_cases'), RetryPresets.IPC),
      { component: 'TauriIPCProvider', action: 'getTestCases' }
    );
  }
  
  async updateTestCase(id: string, request: UpdateTestCaseRequest): Promise<TestCase> {
    return await handleAsync(
      () => withRetry(() => invoke('update_test_case', { id, request }), RetryPresets.IPC),
      { component: 'TauriIPCProvider', action: 'updateTestCase' }
    );
  }
  
  async deleteTestCase(id: string): Promise<void> {
    return await handleAsync(
      () => withRetry(() => invoke('delete_test_case', { id }), RetryPresets.IPC),
      { component: 'TauriIPCProvider', action: 'deleteTestCase' }
    );
  }
  
  async executeTest(testCaseId: string): Promise<string> {
    return await handleAsync(
      () => withRetry(() => invoke('execute_test', { testCaseId }), RetryPresets.IPC),
      { component: 'TauriIPCProvider', action: 'executeTest' }
    );
  }
  
  async getExecutionStatus(executionId: string): Promise<ExecutionStatus> {
    return await handleAsync(
      () => withRetry(() => invoke('get_execution_status', { executionId }), RetryPresets.IPC),
      { component: 'TauriIPCProvider', action: 'getExecutionStatus' }
    );
  }
  
  async cancelExecution(executionId: string): Promise<void> {
    return await handleAsync(
      () => withRetry(() => invoke('cancel_execution', { executionId }), RetryPresets.IPC),
      { component: 'TauriIPCProvider', action: 'cancelExecution' }
    );
  }
  
  async getConfiguration(): Promise<AppConfiguration> {
    return await handleAsync(
      () => withRetry(() => invoke('get_configuration'), RetryPresets.IPC),
      { component: 'TauriIPCProvider', action: 'getConfiguration' }
    );
  }
  
  async updateConfiguration(config: Partial<AppConfiguration>): Promise<AppConfiguration> {
    return await handleAsync(
      () => withRetry(() => invoke('update_configuration', { config }), RetryPresets.IPC),
      { component: 'TauriIPCProvider', action: 'updateConfiguration' }
    );
  }
  
  async getAvailableBrowsers(): Promise<BrowserInfo[]> {
    return await handleAsync(
      () => withRetry(() => invoke('get_available_browsers'), RetryPresets.IPC),
      { component: 'TauriIPCProvider', action: 'getAvailableBrowsers' }
    );
  }
  
  async startBrowserSession(browserType: BrowserType): Promise<string> {
    return await handleAsync(
      () => withRetry(() => invoke('start_browser_session', { browserType }), RetryPresets.BROWSER),
      { component: 'TauriIPCProvider', action: 'startBrowserSession' }
    );
  }
  
  async stopBrowserSession(sessionId: string): Promise<void> {
    return await handleAsync(
      () => withRetry(() => invoke('stop_browser_session', { sessionId }), RetryPresets.BROWSER),
      { component: 'TauriIPCProvider', action: 'stopBrowserSession' }
    );
  }

  // 新增的IPC方法实现
  async createInteractionLog(executionId: string, testCaseId: string): Promise<string> {
    return await invoke('create_interaction_log', { executionId, testCaseId });
  }

  async addActionToLog(
    executionId: string,
    actionType: string,
    actionData: any,
    success: boolean,
    errorMessage?: string,
    screenshotPath?: string
  ): Promise<string> {
    return await invoke('add_action_to_log', {
      executionId,
      actionType,
      actionData,
      success,
      errorMessage,
      screenshotPath
    });
  }

  async getInteractionLogs(executionId: string): Promise<any[]> {
    return await invoke('get_interaction_logs', { executionId });
  }

  async getExecutionHistory(testCaseId?: string, limit?: number): Promise<ExecutionStatus[]> {
    return await invoke('get_execution_history', { testCaseId, limit });
  }

  async getTestStatistics(): Promise<any> {
    return await invoke('get_test_statistics');
  }

  async cleanupOldExecutions(daysOld: number): Promise<number> {
    return await invoke('cleanup_old_executions', { daysOld });
  }

  async healthCheck(): Promise<any> {
    return await invoke('health_check');
  }

  async getSystemInfo(): Promise<any> {
    return await invoke('get_system_info');
  }

  async parseRequirement(requirementText: string): Promise<any> {
    return await invoke('parse_requirement', { requirementText });
  }

  async getBrowserSessionStatus(sessionId: string): Promise<any> {
    return await invoke('get_browser_session_status', { sessionId });
  }

  async takeScreenshot(sessionId: string, description?: string): Promise<any> {
    return await invoke('take_screenshot', { sessionId, description });
  }

  async getPageState(sessionId: string): Promise<any> {
    return await invoke('get_page_state', { sessionId });
  }

  async createExecutionPlan(testCaseId: string, planData: any): Promise<any> {
    return await invoke('create_execution_plan', { testCaseId, planData });
  }

  async emitTestEvent(eventName: string, payload: any): Promise<void> {
    return await invoke('emit_test_event', { eventName, payload });
  }

  // 执行者代理方法实现
  async executorExecuteAction(
    sessionId: string,
    actionType: string,
    targetSelector: string,
    parameters: Record<string, any>,
    description?: string
  ): Promise<any> {
    return await invoke('executor_execute_action', {
      sessionId,
      actionType,
      targetSelector,
      parameters,
      description
    });
  }

  async executorExecuteActionsBatch(sessionId: string, actions: any[]): Promise<any[]> {
    return await invoke('executor_execute_actions_batch', { sessionId, actions });
  }

  async executorVerifyElementExists(sessionId: string, selector: string): Promise<boolean> {
    return await invoke('executor_verify_element_exists', { sessionId, selector });
  }

  async executorVerifyElementVisible(sessionId: string, selector: string): Promise<boolean> {
    return await invoke('executor_verify_element_visible', { sessionId, selector });
  }

  async executorGetElementText(sessionId: string, selector: string): Promise<string> {
    return await invoke('executor_get_element_text', { sessionId, selector });
  }

  async executorCreateClickAction(selector: string, description?: string): Promise<any> {
    return await invoke('executor_create_click_action', { selector, description });
  }

  async executorCreateTypeAction(selector: string, text: string, description?: string): Promise<any> {
    return await invoke('executor_create_type_action', { selector, text, description });
  }

  async executorCreateNavigateAction(url: string, description?: string): Promise<any> {
    return await invoke('executor_create_navigate_action', { url, description });
  }

  async executorCreateWaitAction(durationMs: number, description?: string): Promise<any> {
    return await invoke('executor_create_wait_action', { durationMs, description });
  }
  
  // 规划者代理方法实现
  async plannerGenerateExecutionPlan(testCase: any): Promise<any> {
    return await invoke('planner_generate_execution_plan', { testCase });
  }

  async plannerGenerateConcisePlan(requirement: string): Promise<any> {
    return await invoke('planner_generate_concise_plan', { requirement });
  }

  async plannerCreateTestCaseFromRequirement(requirement: string, testName?: string): Promise<any> {
    return await invoke('planner_create_test_case_from_requirement', { requirement, testName });
  }

  // 监控者代理方法实现
  async monitorStepCompletion(sessionId: string, step: any, executionStartMs: number): Promise<any> {
    return await invoke('monitor_step_completion', { sessionId, step, executionStartMs });
  }

  async monitorExecutionPlan(sessionId: string, executionPlan: any, actionResults: any[]): Promise<any> {
    return await invoke('monitor_execution_plan', { sessionId, executionPlan, actionResults });
  }

  async monitorPerformHealthCheck(sessionId: string, checkName: string): Promise<any> {
    return await invoke('monitor_perform_health_check', { sessionId, checkName });
  }

  async monitorGetAvailableHealthChecks(): Promise<string[]> {
    return await invoke('monitor_get_available_health_checks');
  }

  async monitorCreateCompletionCriteria(
    name: string,
    successIndicators: string[],
    failureIndicators: string[],
    timeoutMs?: number,
    requiredConfidence?: number
  ): Promise<any> {
    return await invoke('monitor_create_completion_criteria', {
      name,
      successIndicators,
      failureIndicators,
      timeoutMs,
      requiredConfidence
    });
  }

  // 集成方法实现
  async executeCompleteTestWorkflow(
    sessionId: string,
    requirement: string,
    browserType?: string
  ): Promise<any> {
    return await invoke('execute_complete_test_workflow', { sessionId, requirement, browserType });
  }
  
  addEventListener<T extends keyof IPCEvents>(
    event: T, 
    handler: (payload: IPCEvents[T]) => void
  ): () => void {
    const unlisten = listen(event, (event) => handler(event.payload as IPCEvents[T]));
    return () => unlisten.then(fn => fn());
  }
  
  removeEventListener<T extends keyof IPCEvents>(
    _event: T, 
    _handler: (payload: IPCEvents[T]) => void
  ): void {
    // Tauri's unlisten is handled through the returned function
  }
}

// Mock implementation for development and testing
export class MockIPCProvider implements IPCProvider {
  private testCases: TestCase[] = [];
  private executions: Map<string, ExecutionStatus> = new Map();
  private config: AppConfiguration = {
    default_browser: 'Chrome',
    default_timeout_seconds: 30,
    max_concurrent_executions: 3,
    screenshot_on_failure: true,
    log_level: 'Info',
    webdriver_settings: {
      headless_mode: false,
      window_size: { width: 1920, height: 1080 },
      implicit_wait_seconds: 10,
    },
  };
  private eventHandlers: Map<string, Function[]> = new Map();
  
  async createTestCase(request: CreateTestCaseRequest): Promise<TestCase> {
    const testCase: TestCase = {
      id: this.generateId(),
      ...request,
      timeout_seconds: request.timeout_seconds || 30,
      tags: request.tags || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.testCases.push(testCase);
    return testCase;
  }
  
  async getTestCases(): Promise<TestCase[]> {
    return [...this.testCases];
  }
  
  async updateTestCase(id: string, request: UpdateTestCaseRequest): Promise<TestCase> {
    const index = this.testCases.findIndex(tc => tc.id === id);
    if (index === -1) throw new Error('Test case not found');
    
    this.testCases[index] = {
      ...this.testCases[index],
      ...request,
      updated_at: new Date().toISOString(),
    };
    return this.testCases[index];
  }
  
  async deleteTestCase(id: string): Promise<void> {
    const index = this.testCases.findIndex(tc => tc.id === id);
    if (index === -1) throw new Error('Test case not found');
    this.testCases.splice(index, 1);
  }
  
  async executeTest(testCaseId: string): Promise<string> {
    const executionId = this.generateId();
    this.executions.set(executionId, {
      id: executionId,
      test_case_id: testCaseId,
      status: 'Running',
      start_time: new Date().toISOString(),
      progress_percentage: 0,
      current_step: 'Initializing...',
    });
    
    // Simulate async execution
    setTimeout(() => {
      const status = this.executions.get(executionId)!;
      status.status = 'Completed';
      status.end_time = new Date().toISOString();
      status.progress_percentage = 100;
      this.triggerEvent('test-execution-complete', {
        execution_id: executionId,
        overall_success: true,
        execution_time_seconds: 5.2,
        steps_completed: 5,
        steps_total: 5,
        verification_results: [],
        screenshots: [],
      });
    }, 3000);
    
    return executionId;
  }
  
  async getExecutionStatus(executionId: string): Promise<ExecutionStatus> {
    const status = this.executions.get(executionId);
    if (!status) throw new Error('Execution not found');
    return status;
  }
  
  async cancelExecution(executionId: string): Promise<void> {
    const status = this.executions.get(executionId);
    if (status) {
      status.status = 'Cancelled';
      status.end_time = new Date().toISOString();
    }
  }
  
  async getConfiguration(): Promise<AppConfiguration> {
    return { ...this.config };
  }
  
  async updateConfiguration(config: Partial<AppConfiguration>): Promise<AppConfiguration> {
    this.config = { ...this.config, ...config };
    return { ...this.config };
  }
  
  async getAvailableBrowsers(): Promise<BrowserInfo[]> {
    return [
      { browser_type: 'Chrome', version: '120.0.0', available: true },
      { browser_type: 'Firefox', version: '121.0.0', available: true },
      { browser_type: 'Edge', version: '120.0.0', available: true },
    ];
  }
  
  async startBrowserSession(_browserType: BrowserType): Promise<string> {
    return this.generateId();
  }
  
  async stopBrowserSession(_sessionId: string): Promise<void> {
    // Mock implementation
  }

  // 新增的IPC方法实现
  async createInteractionLog(executionId: string, testCaseId: string): Promise<string> {
    console.log(`Mock: Creating interaction log for execution ${executionId}, test case ${testCaseId}`);
    return this.generateId();
  }

  async addActionToLog(
    executionId: string,
    actionType: string,
    actionData: any,
    success: boolean,
    errorMessage?: string,
    screenshotPath?: string
  ): Promise<string> {
    console.log(`Mock: Adding action ${actionType} to log ${executionId}`, {
      actionData, success, errorMessage, screenshotPath
    });
    return this.generateId();
  }

  async getInteractionLogs(executionId: string): Promise<any[]> {
    console.log(`Mock: Getting interaction logs for execution ${executionId}`);
    return [
      {
        id: this.generateId(),
        execution_id: executionId,
        action_type: 'click',
        action_data: { selector: '#button1' },
        success: true,
        timestamp: new Date().toISOString()
      }
    ];
  }

  async getExecutionHistory(testCaseId?: string, limit?: number): Promise<ExecutionStatus[]> {
    console.log(`Mock: Getting execution history for test case ${testCaseId}, limit ${limit}`);
    return Array.from(this.executions.values()).slice(0, limit || 10);
  }

  async getTestStatistics(): Promise<any> {
    console.log('Mock: Getting test statistics');
    return {
      total_tests: this.testCases.length,
      total_executions: this.executions.size,
      success_rate: 0.85,
      average_execution_time: 12.5
    };
  }

  async cleanupOldExecutions(daysOld: number): Promise<number> {
    console.log(`Mock: Cleaning up executions older than ${daysOld} days`);
    return 5; // Mock cleanup count
  }

  async healthCheck(): Promise<any> {
    console.log('Mock: Performing health check');
    return {
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString()
    };
  }

  async getSystemInfo(): Promise<any> {
    console.log('Mock: Getting system info');
    return {
      platform: 'web',
      version: '0.1.0',
      timestamp: new Date().toISOString()
    };
  }

  async parseRequirement(requirementText: string): Promise<any> {
    console.log(`Mock: Parsing requirement: ${requirementText}`);
    return {
      requirement_text: requirementText,
      commands: ['click', 'type', 'verify'],
      oracles: ['element_exists', 'text_contains'],
      complexity: 'simple'
    };
  }

  async getBrowserSessionStatus(sessionId: string): Promise<any> {
    console.log(`Mock: Getting browser session status for ${sessionId}`);
    return {
      session_id: sessionId,
      status: 'active',
      current_url: 'https://example.com',
      browser_type: 'chrome'
    };
  }

  async takeScreenshot(sessionId: string, description?: string): Promise<any> {
    console.log(`Mock: Taking screenshot for session ${sessionId}`, { description });
    return {
      id: this.generateId(),
      session_id: sessionId,
      file_path: `/screenshots/mock_${this.generateId()}.png`,
      description,
      timestamp: new Date().toISOString()
    };
  }

  async getPageState(sessionId: string): Promise<any> {
    console.log(`Mock: Getting page state for session ${sessionId}`);
    return {
      url: 'https://example.com',
      title: 'Example Page',
      elements: [
        { id: 'button1', type: 'button', text: 'Click me' },
        { id: 'input1', type: 'input', placeholder: 'Enter text' }
      ],
      page_type: 'form'
    };
  }

  async createExecutionPlan(testCaseId: string, planData: any): Promise<any> {
    console.log(`Mock: Creating execution plan for test case ${testCaseId}`, planData);
    return {
      id: this.generateId(),
      test_case_id: testCaseId,
      plan_data: planData,
      estimated_duration_ms: 30000,
      created_at: new Date().toISOString()
    };
  }

  async emitTestEvent(eventName: string, payload: any): Promise<void> {
    console.log(`Mock: Emitting test event ${eventName}`, payload);
    this.triggerEvent(eventName as any, payload);
  }

  // 执行者代理方法实现
  async executorExecuteAction(
    sessionId: string,
    actionType: string,
    targetSelector: string,
    parameters: Record<string, any>,
    description?: string
  ): Promise<any> {
    console.log(`Mock: Executing action ${actionType} on ${targetSelector}`, { sessionId, parameters, description });
    return {
      success: true,
      duration_ms: Math.random() * 1000 + 500,
      error_message: null,
      screenshot_data: null,
      logged_action: {
        id: this.generateId(),
        action_type: actionType,
        target_selector: targetSelector,
        parameters,
        success: true,
        timestamp: new Date().toISOString()
      }
    };
  }

  async executorExecuteActionsBatch(sessionId: string, actions: any[]): Promise<any[]> {
    console.log(`Mock: Executing batch of ${actions.length} actions`, { sessionId, actions });
    return actions.map((action, index) => ({
      success: Math.random() > 0.1, // 90% success rate
      duration_ms: Math.random() * 1000 + 500,
      error_message: Math.random() > 0.9 ? `Mock error for action ${index}` : null,
      screenshot_data: null,
      logged_action: {
        id: this.generateId(),
        action_type: action.action_type,
        target_selector: action.target_selector,
        parameters: action.parameters,
        success: Math.random() > 0.1,
        timestamp: new Date().toISOString()
      }
    }));
  }

  async executorVerifyElementExists(sessionId: string, selector: string): Promise<boolean> {
    console.log(`Mock: Verifying element exists: ${selector}`, { sessionId });
    return Math.random() > 0.2; // 80% chance element exists
  }

  async executorVerifyElementVisible(sessionId: string, selector: string): Promise<boolean> {
    console.log(`Mock: Verifying element visible: ${selector}`, { sessionId });
    return Math.random() > 0.3; // 70% chance element is visible
  }

  async executorGetElementText(sessionId: string, selector: string): Promise<string> {
    console.log(`Mock: Getting element text: ${selector}`, { sessionId });
    return `Mock text for ${selector}`;
  }

  async executorCreateClickAction(selector: string, description?: string): Promise<any> {
    console.log(`Mock: Creating click action for ${selector}`, { description });
    return {
      action_type: 'Click',
      target_selector: selector,
      parameters: {},
      description: description || `Click ${selector}`
    };
  }

  async executorCreateTypeAction(selector: string, text: string, description?: string): Promise<any> {
    console.log(`Mock: Creating type action for ${selector}`, { text, description });
    return {
      action_type: 'Type',
      target_selector: selector,
      parameters: { text },
      description: description || `Type '${text}' into ${selector}`
    };
  }

  async executorCreateNavigateAction(url: string, description?: string): Promise<any> {
    console.log(`Mock: Creating navigate action for ${url}`, { description });
    return {
      action_type: 'Navigate',
      target_selector: '',
      parameters: { url },
      description: description || `Navigate to ${url}`
    };
  }

  async executorCreateWaitAction(durationMs: number, description?: string): Promise<any> {
    console.log(`Mock: Creating wait action for ${durationMs}ms`, { description });
    return {
      action_type: 'Wait',
      target_selector: '',
      parameters: { duration_ms: durationMs },
      description: description || `Wait ${durationMs}ms`
    };
  }

  // 规划者代理方法实现
  async plannerGenerateExecutionPlan(testCase: any): Promise<any> {
    console.log(`Mock: Generating execution plan for test case`, testCase);
    return {
      execution_plan: {
        id: this.generateId(),
        test_case_id: testCase.id,
        name: `执行计划: ${testCase.name}`,
        description: `为测试用例 '${testCase.name}' 生成的执行计划`,
        steps: [
          {
            id: this.generateId(),
            step_number: 1,
            name: '步骤 1: 导航',
            description: '导航到目标页面',
            actions: [],
            expected_results: ['页面加载完成'],
            timeout_ms: 10000
          }
        ],
        estimated_duration_ms: 15000,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      confidence_score: 0.85,
      estimated_duration_ms: 15000,
      risk_factors: ['网络延迟可能影响执行时间'],
      optimization_suggestions: ['建议添加更多等待条件']
    };
  }

  async plannerGenerateConcisePlan(requirement: string): Promise<any> {
    console.log(`Mock: Generating concise plan for requirement: ${requirement}`);
    return {
      execution_plan: {
        id: this.generateId(),
        test_case_id: 'concise_plan',
        name: '简洁表达计划',
        description: `基于需求生成: ${requirement}`,
        steps: [
          {
            id: this.generateId(),
            step_number: 1,
            name: '步骤 1: 执行操作',
            description: '执行主要操作',
            actions: [],
            expected_results: ['操作完成'],
            timeout_ms: 5000
          }
        ],
        estimated_duration_ms: 8000,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      confidence_score: 0.75,
      estimated_duration_ms: 8000,
      risk_factors: ['基于自然语言生成，可能需要调整'],
      optimization_suggestions: ['建议验证生成的步骤是否符合预期']
    };
  }

  async plannerCreateTestCaseFromRequirement(requirement: string, testName?: string): Promise<any> {
    console.log(`Mock: Creating test case from requirement: ${requirement}`, { testName });
    return {
      id: this.generateId(),
      name: testName || `基于需求生成: ${requirement.substring(0, 50)}`,
      description: requirement,
      interaction_commands: [
        {
          command_type: 'click',
          target_selector: '#example-button',
          parameters: {},
          description: '点击示例按钮'
        }
      ],
      verification_oracles: [
        {
          oracle_type: 'text_verification',
          target_selector: 'body',
          expected_value: 'success',
          description: '验证成功文本'
        }
      ],
      expected_results: [`满足需求: ${requirement}`],
      tags: ['自动生成'],
      priority: 'Medium',
      status: 'Draft',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  }

  // 监控者代理方法实现
  async monitorStepCompletion(sessionId: string, step: any, executionStartMs: number): Promise<any> {
    console.log(`Mock: Monitoring step completion for session ${sessionId}`, { step, executionStartMs });
    return {
      is_complete: Math.random() > 0.3,
      status: Math.random() > 0.2 ? 'Completed' : 'InProgress',
      confidence: Math.random() * 0.5 + 0.5,
      matched_indicators: ['元素存在', '页面加载完成'],
      failed_checks: [],
      recommendations: ['继续监控执行状态']
    };
  }

  async monitorExecutionPlan(sessionId: string, executionPlan: any, actionResults: any[]): Promise<any> {
    console.log(`Mock: Monitoring execution plan for session ${sessionId}`, { executionPlan, actionResults });
    const successRate = Math.random() * 0.4 + 0.6; // 60-100% success rate
    return {
      id: this.generateId(),
      execution_plan_id: executionPlan.id,
      status: successRate > 0.8 ? 'Completed' : 'InProgress',
      completion_rate: Math.min(actionResults.length / (executionPlan.steps?.length || 1), 1.0),
      success_rate: successRate,
      total_steps: executionPlan.steps?.length || 0,
      completed_steps: actionResults.length,
      successful_steps: Math.floor(actionResults.length * successRate),
      failed_steps: Math.floor(actionResults.length * (1 - successRate)),
      total_duration_ms: actionResults.reduce((sum: number, r: any) => sum + (r.duration_ms || 0), 0),
      average_step_duration_ms: actionResults.length > 0 ? 
        actionResults.reduce((sum: number, r: any) => sum + (r.duration_ms || 0), 0) / actionResults.length : 0,
      issues: [],
      recommendations: ['执行状态良好'],
      created_at: new Date().toISOString()
    };
  }

  async monitorPerformHealthCheck(sessionId: string, checkName: string): Promise<any> {
    console.log(`Mock: Performing health check ${checkName} for session ${sessionId}`);
    const healthStatuses = ['Healthy', 'Degraded', 'Unhealthy', 'Unknown'];
    return healthStatuses[Math.floor(Math.random() * healthStatuses.length)];
  }

  async monitorGetAvailableHealthChecks(): Promise<string[]> {
    console.log('Mock: Getting available health checks');
    return [
      'browser_responsive',
      'page_loaded',
      'network_connectivity',
      'javascript_errors'
    ];
  }

  async monitorCreateCompletionCriteria(
    name: string,
    successIndicators: string[],
    failureIndicators: string[],
    timeoutMs?: number,
    requiredConfidence?: number
  ): Promise<any> {
    console.log(`Mock: Creating completion criteria ${name}`, {
      successIndicators,
      failureIndicators,
      timeoutMs,
      requiredConfidence
    });
    return {
      name,
      success_indicators: successIndicators,
      failure_indicators: failureIndicators,
      timeout_ms: timeoutMs || 10000,
      required_confidence: requiredConfidence || 0.8
    };
  }

  // 集成方法实现
  async executeCompleteTestWorkflow(
    sessionId: string,
    requirement: string,
    browserType?: string
  ): Promise<any> {
    console.log(`Mock: Executing complete test workflow for session ${sessionId}`, {
      requirement,
      browserType
    });
    
    // 模拟完整工作流程结果
    const mockResult = {
      requirement,
      parsed_requirement: {
        requirement_text: requirement,
        interaction_commands: [
          {
            command_type: 'navigate',
            target_selector: '',
            parameters: { url: 'https://example.com' },
            description: '导航到页面'
          }
        ],
        verification_oracles: [
          {
            oracle_type: 'text_verification',
            target_selector: 'body',
            expected_value: 'success',
            description: '验证成功'
          }
        ]
      },
      planning_result: await this.plannerGenerateConcisePlan(requirement),
      execution_result: {
        total_steps: 3,
        successful_steps: 2,
        failed_steps: 1,
        execution_duration_ms: 5000,
        total_action_duration_ms: 4500,
        success_rate: 0.67,
        stopped_on_failure: false,
        step_results: []
      },
      monitoring_result: {
        id: this.generateId(),
        status: 'Completed',
        success_rate: 0.67,
        completion_rate: 1.0,
        recommendations: ['部分步骤失败，建议检查选择器']
      },
      overall_success: false,
      summary: {
        total_steps: 3,
        successful_steps: 2,
        execution_time_ms: 5000,
        success_rate: 0.67,
        recommendations: ['部分步骤失败，建议检查选择器']
      }
    };

    return mockResult;
  }
  
  addEventListener<T extends keyof IPCEvents>(
    event: T, 
    handler: (payload: IPCEvents[T]) => void
  ): () => void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)!.push(handler);
    
    return () => {
      const handlers = this.eventHandlers.get(event);
      if (handlers) {
        const index = handlers.indexOf(handler);
        if (index > -1) handlers.splice(index, 1);
      }
    };
  }
  
  removeEventListener<T extends keyof IPCEvents>(
    event: T, 
    handler: (payload: IPCEvents[T]) => void
  ): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) handlers.splice(index, 1);
    }
  }
  
  private generateId(): string {
    return Math.random().toString(36).substring(2, 11);
  }
  
  private triggerEvent<T extends keyof IPCEvents>(event: T, payload: IPCEvents[T]): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => handler(payload));
    }
  }
}

// IPC provider factory
export function createIPCProvider(): IPCProvider {
  // Check if running in Tauri environment
  if (typeof window !== 'undefined' && (window as any).__TAURI__) {
    return new TauriIPCProvider();
  } else {
    return new MockIPCProvider();
  }
}