import React, { useState } from 'react';
import { createIPCProvider } from '../services/ipc';

// Mock interfaces for testing - these will be replaced with actual types later

interface ExecutionStep {
  id: string;
  step_number: number;
  name: string;
  description: string;
  actions: any[];
  expected_results: string[];
  timeout_ms: number;
}

interface ExecutionPlan {
  id: string;
  test_case_id: string;
  name: string;
  description: string;
  steps: ExecutionStep[];
  estimated_duration_ms: number;
  created_at: string;
  updated_at: string;
}

const PlannerMonitorTest: React.FC = () => {
  const [sessionId, setSessionId] = useState('');
  const [requirement, setRequirement] = useState('打开百度首页，搜索"人工智能"，验证搜索结果页面显示正常');
  const [testName, setTestName] = useState('');
  const [plannerResult, setPlannerResult] = useState<any>(null);
  const [monitorResult, setMonitorResult] = useState<any>(null);
  const [workflowResult, setWorkflowResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'planner' | 'monitor' | 'workflow'>('planner');
  const [healthChecks, setHealthChecks] = useState<string[]>([]);
  const [selectedHealthCheck, setSelectedHealthCheck] = useState('');
  const [healthCheckResult, setHealthCheckResult] = useState<any>(null);

  const ipc = createIPCProvider();

  // 规划者代理测试
  const generateExecutionPlan = async () => {
    setLoading(true);
    try {
      // 首先从需求创建测试用例
      const testCase = await ipc.plannerCreateTestCaseFromRequirement(requirement, testName);
      console.log('Created test case:', testCase);

      // 然后生成执行计划
      const result = await ipc.plannerGenerateExecutionPlan(testCase);
      setPlannerResult({ testCase, planningResult: result });
      console.log('Planner result:', result);
    } catch (error) {
      console.error('Generate execution plan failed:', error);
      setPlannerResult({ error: String(error) });
    } finally {
      setLoading(false);
    }
  };

  const generateConcisePlan = async () => {
    setLoading(true);
    try {
      const result = await ipc.plannerGenerateConcisePlan(requirement);
      setPlannerResult({ concisePlan: result });
      console.log('Concise plan result:', result);
    } catch (error) {
      console.error('Generate concise plan failed:', error);
      setPlannerResult({ error: String(error) });
    } finally {
      setLoading(false);
    }
  };

  const createTestCaseFromRequirement = async () => {
    setLoading(true);
    try {
      const result = await ipc.plannerCreateTestCaseFromRequirement(requirement, testName);
      setPlannerResult({ testCase: result });
      console.log('Test case created:', result);
    } catch (error) {
      console.error('Create test case failed:', error);
      setPlannerResult({ error: String(error) });
    } finally {
      setLoading(false);
    }
  };

  // 监控者代理测试
  const loadHealthChecks = async () => {
    try {
      const checks = await ipc.monitorGetAvailableHealthChecks();
      setHealthChecks(checks);
      if (checks.length > 0) {
        setSelectedHealthCheck(checks[0]);
      }
    } catch (error) {
      console.error('Load health checks failed:', error);
    }
  };

  const performHealthCheck = async () => {
    if (!sessionId || !selectedHealthCheck) {
      alert('请输入会话ID并选择健康检查项');
      return;
    }

    setLoading(true);
    try {
      const result = await ipc.monitorPerformHealthCheck(sessionId, selectedHealthCheck);
      setHealthCheckResult({ check: selectedHealthCheck, result });
      console.log('Health check result:', result);
    } catch (error) {
      console.error('Health check failed:', error);
      setHealthCheckResult({ error: String(error) });
    } finally {
      setLoading(false);
    }
  };

  const monitorStepCompletion = async () => {
    if (!sessionId) {
      alert('请输入会话ID');
      return;
    }

    setLoading(true);
    try {
      // 创建一个模拟的执行步骤
      const mockStep: ExecutionStep = {
        id: 'step-1',
        step_number: 1,
        name: '测试步骤',
        description: '模拟执行步骤',
        actions: [],
        expected_results: ['步骤完成'],
        timeout_ms: 10000
      };

      const result = await ipc.monitorStepCompletion(sessionId, mockStep, 2000);
      setMonitorResult({ stepCompletion: result });
      console.log('Step completion result:', result);
    } catch (error) {
      console.error('Monitor step completion failed:', error);
      setMonitorResult({ error: String(error) });
    } finally {
      setLoading(false);
    }
  };

  const monitorExecutionPlan = async () => {
    if (!sessionId) {
      alert('请输入会话ID');
      return;
    }

    setLoading(true);
    try {
      // 创建模拟的执行计划和结果
      const mockPlan: ExecutionPlan = {
        id: 'plan-1',
        test_case_id: 'test-1',
        name: '测试执行计划',
        description: '模拟执行计划',
        steps: [
          {
            id: 'step-1',
            step_number: 1,
            name: '步骤1',
            description: '第一个步骤',
            actions: [],
            expected_results: ['完成'],
            timeout_ms: 5000
          }
        ],
        estimated_duration_ms: 10000,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const mockResults = [
        {
          success: true,
          duration_ms: 1500,
          error_message: null,
          screenshot_data: null,
          logged_action: null
        }
      ];

      const result = await ipc.monitorExecutionPlan(sessionId, mockPlan, mockResults);
      setMonitorResult({ executionPlan: result });
      console.log('Execution plan monitoring result:', result);
    } catch (error) {
      console.error('Monitor execution plan failed:', error);
      setMonitorResult({ error: String(error) });
    } finally {
      setLoading(false);
    }
  };

  const createCompletionCriteria = async () => {
    setLoading(true);
    try {
      const result = await ipc.monitorCreateCompletionCriteria(
        'login_completion',
        ['element:logout', 'text:welcome', 'url:dashboard'],
        ['element_not:login-error', 'text_not:error'],
        10000,
        0.8
      );
      setMonitorResult({ completionCriteria: result });
      console.log('Completion criteria created:', result);
    } catch (error) {
      console.error('Create completion criteria failed:', error);
      setMonitorResult({ error: String(error) });
    } finally {
      setLoading(false);
    }
  };

  // 完整工作流程测试
  const executeCompleteWorkflow = async () => {
    if (!sessionId) {
      alert('请输入会话ID');
      return;
    }

    setLoading(true);
    try {
      const result = await ipc.executeCompleteTestWorkflow(sessionId, requirement, 'Chrome');
      setWorkflowResult(result);
      console.log('Complete workflow result:', result);
    } catch (error) {
      console.error('Complete workflow failed:', error);
      setWorkflowResult({ error: String(error) });
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadHealthChecks();
  }, []);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">规划者和监控者代理测试</h2>
      
      {/* 会话配置 */}
      <div className="mb-6 p-4 border rounded-lg">
        <h3 className="text-lg font-semibold mb-3">会话配置</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">会话ID</label>
            <input
              type="text"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              placeholder="输入浏览器会话ID"
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">测试名称（可选）</label>
            <input
              type="text"
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              placeholder="自定义测试用例名称"
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
        </div>
        <div className="mt-4">
          <label className="block text-sm font-medium mb-1">测试需求</label>
          <textarea
            value={requirement}
            onChange={(e) => setRequirement(e.target.value)}
            placeholder="输入测试需求描述"
            rows={3}
            className="w-full px-3 py-2 border rounded-md"
          />
        </div>
      </div>

      {/* 标签页 */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { key: 'planner', label: '规划者代理' },
              { key: 'monitor', label: '监控者代理' },
              { key: 'workflow', label: '完整工作流程' }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* 规划者代理测试 */}
      {activeTab === 'planner' && (
        <div className="space-y-6">
          <div className="p-4 border rounded-lg">
            <h3 className="text-lg font-semibold mb-3">规划者代理功能</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={generateExecutionPlan}
                disabled={loading}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
              >
                生成执行计划
              </button>
              <button
                onClick={generateConcisePlan}
                disabled={loading}
                className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
              >
                生成简洁计划
              </button>
              <button
                onClick={createTestCaseFromRequirement}
                disabled={loading}
                className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
              >
                从需求创建测试用例
              </button>
            </div>
          </div>

          {/* 规划者结果显示 */}
          {plannerResult && (
            <div className="p-4 border rounded-lg">
              <h3 className="text-lg font-semibold mb-3">规划者结果</h3>
              <div className="bg-gray-50 p-4 rounded overflow-auto max-h-96">
                <pre className="text-sm">{JSON.stringify(plannerResult, null, 2)}</pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 监控者代理测试 */}
      {activeTab === 'monitor' && (
        <div className="space-y-6">
          <div className="p-4 border rounded-lg">
            <h3 className="text-lg font-semibold mb-3">监控者代理功能</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <button
                onClick={monitorStepCompletion}
                disabled={loading}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
              >
                监控步骤完成
              </button>
              <button
                onClick={monitorExecutionPlan}
                disabled={loading}
                className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
              >
                监控执行计划
              </button>
              <button
                onClick={createCompletionCriteria}
                disabled={loading}
                className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
              >
                创建完成标准
              </button>
            </div>

            {/* 健康检查 */}
            <div className="mt-4 p-3 bg-gray-50 rounded">
              <h4 className="font-medium mb-2">健康检查:</h4>
              <div className="flex items-center gap-4">
                <select
                  value={selectedHealthCheck}
                  onChange={(e) => setSelectedHealthCheck(e.target.value)}
                  className="px-3 py-2 border rounded-md"
                >
                  {healthChecks.map((check) => (
                    <option key={check} value={check}>
                      {check}
                    </option>
                  ))}
                </select>
                <button
                  onClick={performHealthCheck}
                  disabled={loading}
                  className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 disabled:opacity-50"
                >
                  执行健康检查
                </button>
              </div>
              {healthCheckResult && (
                <div className="mt-2 p-2 bg-white rounded text-sm">
                  <strong>检查结果:</strong> {JSON.stringify(healthCheckResult, null, 2)}
                </div>
              )}
            </div>
          </div>

          {/* 监控者结果显示 */}
          {monitorResult && (
            <div className="p-4 border rounded-lg">
              <h3 className="text-lg font-semibold mb-3">监控者结果</h3>
              <div className="bg-gray-50 p-4 rounded overflow-auto max-h-96">
                <pre className="text-sm">{JSON.stringify(monitorResult, null, 2)}</pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 完整工作流程测试 */}
      {activeTab === 'workflow' && (
        <div className="space-y-6">
          <div className="p-4 border rounded-lg">
            <h3 className="text-lg font-semibold mb-3">完整测试工作流程</h3>
            <p className="text-gray-600 mb-4">
              这个功能将整合需求解析、计划生成、执行和监控的完整流程
            </p>
            <button
              onClick={executeCompleteWorkflow}
              disabled={loading}
              className="px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 text-lg font-medium"
            >
              执行完整测试工作流程
            </button>
          </div>

          {/* 工作流程结果显示 */}
          {workflowResult && (
            <div className="p-4 border rounded-lg">
              <h3 className="text-lg font-semibold mb-3">工作流程结果</h3>
              
              {/* 摘要信息 */}
              {workflowResult.summary && (
                <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-medium mb-2">执行摘要:</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{workflowResult.summary.total_steps}</div>
                      <div className="text-sm text-gray-600">总步骤</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">{workflowResult.summary.successful_steps}</div>
                      <div className="text-sm text-gray-600">成功步骤</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">{workflowResult.summary.execution_time_ms}ms</div>
                      <div className="text-sm text-gray-600">执行时间</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-600">{(workflowResult.summary.success_rate * 100).toFixed(1)}%</div>
                      <div className="text-sm text-gray-600">成功率</div>
                    </div>
                  </div>
                  
                  <div className={`mt-4 p-3 rounded ${workflowResult.overall_success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    <strong>整体结果:</strong> {workflowResult.overall_success ? '成功' : '失败'}
                  </div>

                  {workflowResult.summary.recommendations && workflowResult.summary.recommendations.length > 0 && (
                    <div className="mt-4">
                      <h5 className="font-medium mb-2">建议:</h5>
                      <ul className="list-disc list-inside text-sm text-gray-700">
                        {workflowResult.summary.recommendations.map((rec: string, index: number) => (
                          <li key={index}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* 详细结果 */}
              <div className="bg-gray-50 p-4 rounded overflow-auto max-h-96">
                <pre className="text-sm">{JSON.stringify(workflowResult, null, 2)}</pre>
              </div>
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="text-center py-4">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <div className="mt-2 text-gray-600">处理中...</div>
        </div>
      )}
    </div>
  );
};

export default PlannerMonitorTest;