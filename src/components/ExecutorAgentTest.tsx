import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { createIPCProvider } from '../services/ipc';

interface ActionResult {
  success: boolean;
  duration_ms: number;
  error_message?: string;
  screenshot_data?: number[];
  logged_action: any;
}

interface UIAction {
  action_type: string;
  target_selector: string;
  parameters: Record<string, any>;
  description: string;
}

interface SequentialExecutionResult {
  total_steps: number;
  successful_steps: number;
  failed_steps: number;
  execution_duration_ms: number;
  total_action_duration_ms: number;
  success_rate: number;
  stopped_on_failure: boolean;
  step_results: ActionResult[];
}

interface RetryConditions {
  max_attempts: number;
  base_delay_ms: number;
  max_delay_ms: number;
  backoff_strategy: 'Fixed' | 'Linear' | 'Exponential';
  retry_on_timeout: boolean;
  retryable_errors: string[];
  non_retryable_errors: string[];
}

const ExecutorAgentTest: React.FC = () => {
  const [sessionId, setSessionId] = useState('');
  const [selector, setSelector] = useState('#example-button');
  const [text, setText] = useState('Hello World');
  const [url, setUrl] = useState('https://example.com');
  const [waitDuration, setWaitDuration] = useState(1000);
  const [description, setDescription] = useState('');
  const [result, setResult] = useState<ActionResult | null>(null);
  const [sequentialResult, setSequentialResult] = useState<SequentialExecutionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [actions, setActions] = useState<UIAction[]>([]);
  const [stopOnFailure, setStopOnFailure] = useState(true);
  const [retryConditions, setRetryConditions] = useState<RetryConditions>({
    max_attempts: 3,
    base_delay_ms: 1000,
    max_delay_ms: 10000,
    backoff_strategy: 'Exponential',
    retry_on_timeout: true,
    retryable_errors: ['timeout', 'element not found', 'stale element', 'network'],
    non_retryable_errors: ['invalid selector', 'permission denied', 'browser closed'],
  });
  const ipc = createIPCProvider();

  const executeAction = async (actionType: string, targetSelector: string, parameters: Record<string, any>, desc: string) => {
    if (!sessionId) {
      alert('请先输入会话ID');
      return;
    }

    setLoading(true);
    try {
      const result = await ipc.executorExecuteAction(
        sessionId,
        actionType,
        targetSelector,
        parameters,
        desc || `Execute ${actionType} action`
      );
      setResult(result);
      console.log('Action result:', result);
    } catch (error) {
      console.error('Action failed:', error);
      setResult({
        success: false,
        duration_ms: 0,
        error_message: String(error),
        logged_action: null,
      });
    } finally {
      setLoading(false);
    }
  };

  const executeBatch = async () => {
    if (!sessionId || actions.length === 0) {
      alert('请先输入会话ID并添加操作');
      return;
    }

    setLoading(true);
    try {
      const results = await ipc.executorExecuteActionsBatch(sessionId, actions);
      console.log('Batch results:', results);
      setResult(results[results.length - 1]); // 显示最后一个结果
    } catch (error) {
      console.error('Batch execution failed:', error);
      setResult({
        success: false,
        duration_ms: 0,
        error_message: String(error),
        logged_action: null,
      });
    } finally {
      setLoading(false);
    }
  };

  const executeSequential = async () => {
    if (!sessionId || actions.length === 0) {
      alert('请先输入会话ID并添加操作');
      return;
    }

    setLoading(true);
    try {
      // 使用 invoke 直接调用，因为 IPC 服务还没有这个方法
      const result = await invoke<SequentialExecutionResult>('executor_execute_sequential_steps', {
        sessionId,
        actions,
        stopOnFailure,
      });
      console.log('Sequential execution result:', result);
      setSequentialResult(result);
    } catch (error) {
      console.error('Sequential execution failed:', error);
      setSequentialResult({
        total_steps: 0,
        successful_steps: 0,
        failed_steps: 1,
        execution_duration_ms: 0,
        total_action_duration_ms: 0,
        success_rate: 0,
        stopped_on_failure: false,
        step_results: [],
      });
    } finally {
      setLoading(false);
    }
  };

  const executeStepWithConditions = async () => {
    if (!sessionId || actions.length === 0) {
      alert('请先输入会话ID并添加操作');
      return;
    }

    const firstAction = actions[0];
    setLoading(true);
    try {
      const result = await invoke<ActionResult>('executor_execute_step_with_conditions', {
        sessionId,
        action: firstAction,
        retryConditions,
      });
      console.log('Step with conditions result:', result);
      setResult(result);
    } catch (error) {
      console.error('Step with conditions failed:', error);
      setResult({
        success: false,
        duration_ms: 0,
        error_message: String(error),
        logged_action: null,
      });
    } finally {
      setLoading(false);
    }
  };

  const verifyElement = async (method: 'exists' | 'visible') => {
    if (!sessionId || !selector) {
      alert('请先输入会话ID和选择器');
      return;
    }

    setLoading(true);
    try {
      const result = method === 'exists' 
        ? await ipc.executorVerifyElementExists(sessionId, selector)
        : await ipc.executorVerifyElementVisible(sessionId, selector);
      console.log(`Element ${method}:`, result);
      alert(`元素${method === 'exists' ? '存在' : '可见'}: ${result}`);
    } catch (error) {
      console.error(`Verification failed:`, error);
      alert(`验证失败: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const getElementText = async () => {
    if (!sessionId || !selector) {
      alert('请先输入会话ID和选择器');
      return;
    }

    setLoading(true);
    try {
      const text = await ipc.executorGetElementText(sessionId, selector);
      console.log('Element text:', text);
      alert(`元素文本: ${text}`);
    } catch (error) {
      console.error('Get text failed:', error);
      alert(`获取文本失败: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const createAction = async (type: 'click' | 'type' | 'navigate' | 'wait') => {
    try {
      let action: UIAction;
      
      switch (type) {
        case 'click':
          action = await ipc.executorCreateClickAction(selector, description || `Click ${selector}`);
          break;
        case 'type':
          action = await ipc.executorCreateTypeAction(selector, text, description || `Type '${text}' into ${selector}`);
          break;
        case 'navigate':
          action = await ipc.executorCreateNavigateAction(url, description || `Navigate to ${url}`);
          break;
        case 'wait':
          action = await ipc.executorCreateWaitAction(waitDuration, description || `Wait ${waitDuration}ms`);
          break;
        default:
          return;
      }
      
      setActions(prev => [...prev, action]);
      console.log('Action created:', action);
    } catch (error) {
      console.error('Create action failed:', error);
      alert(`创建操作失败: ${error}`);
    }
  };

  const clearActions = () => {
    setActions([]);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">执行者代理测试</h2>
      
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
        </div>
      </div>

      {/* 操作参数 */}
      <div className="mb-6 p-4 border rounded-lg">
        <h3 className="text-lg font-semibold mb-3">操作参数</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">选择器</label>
            <input
              type="text"
              value={selector}
              onChange={(e) => setSelector(e.target.value)}
              placeholder="CSS选择器或XPath"
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">输入文本</label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="要输入的文本"
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">导航URL</label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="要导航到的URL"
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">等待时间(ms)</label>
            <input
              type="number"
              value={waitDuration}
              onChange={(e) => setWaitDuration(Number(e.target.value))}
              placeholder="等待毫秒数"
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">操作描述</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="操作描述（可选）"
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
        </div>
      </div>

      {/* 单个操作执行 */}
      <div className="mb-6 p-4 border rounded-lg">
        <h3 className="text-lg font-semibold mb-3">单个操作执行</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <button
            onClick={() => executeAction('Click', selector, {}, description)}
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            点击
          </button>
          <button
            onClick={() => executeAction('Type', selector, { text }, description)}
            disabled={loading}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
          >
            输入文本
          </button>
          <button
            onClick={() => executeAction('Navigate', '', { url }, description)}
            disabled={loading}
            className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
          >
            导航
          </button>
          <button
            onClick={() => executeAction('Wait', '', { duration_ms: waitDuration }, description)}
            disabled={loading}
            className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 disabled:opacity-50"
          >
            等待
          </button>
        </div>
      </div>

      {/* 元素验证 */}
      <div className="mb-6 p-4 border rounded-lg">
        <h3 className="text-lg font-semibold mb-3">元素验证</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <button
            onClick={() => verifyElement('exists')}
            disabled={loading}
            className="px-4 py-2 bg-indigo-500 text-white rounded hover:bg-indigo-600 disabled:opacity-50"
          >
            验证元素存在
          </button>
          <button
            onClick={() => verifyElement('visible')}
            disabled={loading}
            className="px-4 py-2 bg-pink-500 text-white rounded hover:bg-pink-600 disabled:opacity-50"
          >
            验证元素可见
          </button>
          <button
            onClick={getElementText}
            disabled={loading}
            className="px-4 py-2 bg-teal-500 text-white rounded hover:bg-teal-600 disabled:opacity-50"
          >
            获取元素文本
          </button>
        </div>
      </div>

      {/* 批量操作 */}
      <div className="mb-6 p-4 border rounded-lg">
        <h3 className="text-lg font-semibold mb-3">批量操作</h3>
        <div className="mb-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-2">
            <button
              onClick={() => createAction('click')}
              className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
            >
              添加点击
            </button>
            <button
              onClick={() => createAction('type')}
              className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm"
            >
              添加输入
            </button>
            <button
              onClick={() => createAction('navigate')}
              className="px-3 py-1 bg-purple-500 text-white rounded hover:bg-purple-600 text-sm"
            >
              添加导航
            </button>
            <button
              onClick={() => createAction('wait')}
              className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 text-sm"
            >
              添加等待
            </button>
          </div>
          <div className="flex gap-2">
            <button
              onClick={executeBatch}
              disabled={loading || actions.length === 0}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50"
            >
              执行批量操作 ({actions.length})
            </button>
            <button
              onClick={executeSequential}
              disabled={loading || actions.length === 0}
              className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 disabled:opacity-50"
            >
              顺序执行 ({actions.length})
            </button>
            <button
              onClick={executeStepWithConditions}
              disabled={loading || actions.length === 0}
              className="px-4 py-2 bg-cyan-500 text-white rounded hover:bg-cyan-600 disabled:opacity-50"
            >
              条件重试执行第一步
            </button>
            <button
              onClick={clearActions}
              className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
            >
              清空操作
            </button>
          </div>
          
          {/* 顺序执行配置 */}
          <div className="mt-4 p-3 bg-gray-50 rounded">
            <h4 className="font-medium mb-2">顺序执行配置:</h4>
            <div className="flex items-center gap-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={stopOnFailure}
                  onChange={(e) => setStopOnFailure(e.target.checked)}
                  className="mr-2"
                />
                失败时停止执行
              </label>
            </div>
          </div>

          {/* 重试条件配置 */}
          <div className="mt-4 p-3 bg-gray-50 rounded">
            <h4 className="font-medium mb-2">重试条件配置:</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              <div>
                <label className="block">最大重试次数</label>
                <input
                  type="number"
                  value={retryConditions.max_attempts}
                  onChange={(e) => setRetryConditions(prev => ({
                    ...prev,
                    max_attempts: Number(e.target.value)
                  }))}
                  className="w-full px-2 py-1 border rounded"
                />
              </div>
              <div>
                <label className="block">基础延迟(ms)</label>
                <input
                  type="number"
                  value={retryConditions.base_delay_ms}
                  onChange={(e) => setRetryConditions(prev => ({
                    ...prev,
                    base_delay_ms: Number(e.target.value)
                  }))}
                  className="w-full px-2 py-1 border rounded"
                />
              </div>
              <div>
                <label className="block">最大延迟(ms)</label>
                <input
                  type="number"
                  value={retryConditions.max_delay_ms}
                  onChange={(e) => setRetryConditions(prev => ({
                    ...prev,
                    max_delay_ms: Number(e.target.value)
                  }))}
                  className="w-full px-2 py-1 border rounded"
                />
              </div>
              <div>
                <label className="block">退避策略</label>
                <select
                  value={retryConditions.backoff_strategy}
                  onChange={(e) => setRetryConditions(prev => ({
                    ...prev,
                    backoff_strategy: e.target.value as 'Fixed' | 'Linear' | 'Exponential'
                  }))}
                  className="w-full px-2 py-1 border rounded"
                >
                  <option value="Fixed">固定</option>
                  <option value="Linear">线性</option>
                  <option value="Exponential">指数</option>
                </select>
              </div>
            </div>
          </div>
        </div>
        
        {/* 操作列表 */}
        {actions.length > 0 && (
          <div className="mt-4">
            <h4 className="font-medium mb-2">待执行操作:</h4>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {actions.map((action, index) => (
                <div key={index} className="p-2 bg-gray-50 rounded text-sm">
                  <div className="font-medium">{action.action_type}</div>
                  <div className="text-gray-600">{action.description}</div>
                  {action.target_selector && (
                    <div className="text-xs text-gray-500">选择器: {action.target_selector}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 执行结果 */}
      {result && (
        <div className="mb-6 p-4 border rounded-lg">
          <h3 className="text-lg font-semibold mb-3">执行结果</h3>
          <div className={`p-3 rounded ${result.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center gap-2 mb-2">
              <span className={`px-2 py-1 rounded text-sm ${result.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {result.success ? '成功' : '失败'}
              </span>
              <span className="text-sm text-gray-600">
                耗时: {result.duration_ms}ms
              </span>
            </div>
            {result.error_message && (
              <div className="text-red-600 text-sm mt-2">
                错误: {result.error_message}
              </div>
            )}
            {result.logged_action && (
              <div className="mt-2 text-xs text-gray-500">
                <pre>{JSON.stringify(result.logged_action, null, 2)}</pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 顺序执行结果 */}
      {sequentialResult && (
        <div className="mb-6 p-4 border rounded-lg">
          <h3 className="text-lg font-semibold mb-3">顺序执行结果</h3>
          <div className={`p-3 rounded ${sequentialResult.success_rate > 0.8 ? 'bg-green-50 border-green-200' : sequentialResult.success_rate > 0.5 ? 'bg-yellow-50 border-yellow-200' : 'bg-red-50 border-red-200'}`}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{sequentialResult.total_steps}</div>
                <div className="text-sm text-gray-600">总步骤</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{sequentialResult.successful_steps}</div>
                <div className="text-sm text-gray-600">成功</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{sequentialResult.failed_steps}</div>
                <div className="text-sm text-gray-600">失败</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{(sequentialResult.success_rate * 100).toFixed(1)}%</div>
                <div className="text-sm text-gray-600">成功率</div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <span className="text-sm text-gray-600">执行时间: </span>
                <span className="font-medium">{sequentialResult.execution_duration_ms}ms</span>
              </div>
              <div>
                <span className="text-sm text-gray-600">操作总时间: </span>
                <span className="font-medium">{sequentialResult.total_action_duration_ms}ms</span>
              </div>
            </div>

            {sequentialResult.stopped_on_failure && (
              <div className="text-orange-600 text-sm mb-2">
                ⚠️ 执行因失败而停止
              </div>
            )}

            {/* 步骤结果详情 */}
            <div className="mt-4">
              <h4 className="font-medium mb-2">步骤详情:</h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {sequentialResult.step_results.map((stepResult, index) => (
                  <div key={index} className={`p-2 rounded text-sm ${stepResult.success ? 'bg-green-100' : 'bg-red-100'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-medium">步骤 {index + 1}</span>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-xs ${stepResult.success ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                          {stepResult.success ? '成功' : '失败'}
                        </span>
                        <span className="text-xs text-gray-600">{stepResult.duration_ms}ms</span>
                      </div>
                    </div>
                    {stepResult.error_message && (
                      <div className="text-red-600 text-xs mt-1">
                        {stepResult.error_message}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="text-center py-4">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <div className="mt-2 text-gray-600">执行中...</div>
        </div>
      )}
    </div>
  );
};

export default ExecutorAgentTest;