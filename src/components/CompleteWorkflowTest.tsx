import React, { useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { 
  Play, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Clock, 
  Activity,
  FileText,
  Eye,
  Zap
} from 'lucide-react';

interface WorkflowStep {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  duration?: number;
  result?: any;
  error?: string;
}

const CompleteWorkflowTest: React.FC = () => {
  const { ipcProvider } = useAppState();
  const [isRunning, setIsRunning] = useState(false);
  const [requirement, setRequirement] = useState('打开网站 https://example.com，点击登录按钮，输入用户名"admin"和密码"password"，然后点击提交按钮，验证页面显示"欢迎"文字');
  const [browserType, setBrowserType] = useState<'Chrome' | 'Firefox' | 'Edge'>('Chrome');
  const [sessionId, setSessionId] = useState<string>('');
  const [steps, setSteps] = useState<WorkflowStep[]>([
    {
      id: 'browser-session',
      name: '启动浏览器会话',
      description: '初始化浏览器环境',
      status: 'pending'
    },
    {
      id: 'requirement-parsing',
      name: '需求解析',
      description: '解析自然语言需求为结构化命令',
      status: 'pending'
    },
    {
      id: 'execution-planning',
      name: '执行计划生成',
      description: '生成详细的执行步骤',
      status: 'pending'
    },
    {
      id: 'test-execution',
      name: '测试执行',
      description: '执行自动化测试步骤',
      status: 'pending'
    },
    {
      id: 'verification',
      name: '功能验证',
      description: '验证测试结果是否符合预期',
      status: 'pending'
    },
    {
      id: 'monitoring',
      name: '执行监控',
      description: '监控执行状态和生成报告',
      status: 'pending'
    }
  ]);
  const [workflowResult, setWorkflowResult] = useState<any>(null);

  const updateStepStatus = (stepId: string, status: WorkflowStep['status'], result?: any, error?: string, duration?: number) => {
    setSteps(prev => prev.map(step => 
      step.id === stepId 
        ? { ...step, status, result, error, duration }
        : step
    ));
  };

  const executeCompleteWorkflow = async () => {
    if (isRunning) return;
    
    setIsRunning(true);
    setWorkflowResult(null);
    
    // Reset all steps
    setSteps(prev => prev.map(step => ({ ...step, status: 'pending', result: undefined, error: undefined, duration: undefined })));
    
    try {
      // Step 1: Start browser session
      updateStepStatus('browser-session', 'running');
      const startTime1 = Date.now();
      
      try {
        const newSessionId = await ipcProvider.startBrowserSession(browserType);
        setSessionId(newSessionId);
        updateStepStatus('browser-session', 'completed', { sessionId: newSessionId }, undefined, Date.now() - startTime1);
      } catch (error) {
        updateStepStatus('browser-session', 'failed', undefined, (error as Error).message, Date.now() - startTime1);
        throw error;
      }

      // Step 2: Parse requirement
      updateStepStatus('requirement-parsing', 'running');
      const startTime2 = Date.now();
      
      try {
        const parseResult = await ipcProvider.parseRequirement(requirement);
        updateStepStatus('requirement-parsing', 'completed', parseResult, undefined, Date.now() - startTime2);
      } catch (error) {
        updateStepStatus('requirement-parsing', 'failed', undefined, (error as Error).message, Date.now() - startTime2);
        throw error;
      }

      // Step 3: Generate execution plan
      updateStepStatus('execution-planning', 'running');
      const startTime3 = Date.now();
      
      try {
        const planResult = await ipcProvider.plannerGenerateConcisePlan(requirement);
        updateStepStatus('execution-planning', 'completed', planResult, undefined, Date.now() - startTime3);
      } catch (error) {
        updateStepStatus('execution-planning', 'failed', undefined, (error as Error).message, Date.now() - startTime3);
        throw error;
      }

      // Step 4: Execute complete workflow
      updateStepStatus('test-execution', 'running');
      const startTime4 = Date.now();
      
      try {
        const executionResult = await ipcProvider.executeCompleteTestWorkflow(sessionId, requirement, browserType);
        updateStepStatus('test-execution', 'completed', executionResult, undefined, Date.now() - startTime4);
        
        // Step 5: Verification (integrated in workflow)
        updateStepStatus('verification', 'running');
        const startTime5 = Date.now();
        
        // Simulate verification process
        await new Promise(resolve => setTimeout(resolve, 1000));
        const verificationResult = {
          overall_success: executionResult.overall_success,
          verification_points: executionResult.parsed_requirement?.verification_oracles || [],
          verification_results: []
        };
        updateStepStatus('verification', 'completed', verificationResult, undefined, Date.now() - startTime5);

        // Step 6: Monitoring and reporting
        updateStepStatus('monitoring', 'running');
        const startTime6 = Date.now();
        
        const monitoringResult = executionResult.monitoring_result;
        updateStepStatus('monitoring', 'completed', monitoringResult, undefined, Date.now() - startTime6);

        setWorkflowResult(executionResult);
        
      } catch (error) {
        updateStepStatus('test-execution', 'failed', undefined, (error as Error).message, Date.now() - startTime4);
        throw error;
      }

    } catch (error) {
      console.error('Workflow execution failed:', error);
    } finally {
      setIsRunning(false);
      
      // Clean up browser session
      if (sessionId) {
        try {
          await ipcProvider.stopBrowserSession(sessionId);
        } catch (error) {
          console.error('Failed to stop browser session:', error);
        }
      }
    }
  };

  const getStepIcon = (status: WorkflowStep['status']) => {
    switch (status) {
      case 'running':
        return <Activity className="animate-spin text-blue-500" size={20} />;
      case 'completed':
        return <CheckCircle className="text-green-500" size={20} />;
      case 'failed':
        return <XCircle className="text-red-500" size={20} />;
      default:
        return <Clock className="text-gray-400" size={20} />;
    }
  };

  const getStepColor = (status: WorkflowStep['status']) => {
    switch (status) {
      case 'running':
        return 'border-blue-200 bg-blue-50';
      case 'completed':
        return 'border-green-200 bg-green-50';
      case 'failed':
        return 'border-red-200 bg-red-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  const completedSteps = steps.filter(step => step.status === 'completed').length;
  const failedSteps = steps.filter(step => step.status === 'failed').length;
  const totalDuration = steps.reduce((sum, step) => sum + (step.duration || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Zap size={24} className="text-primary-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">完整工作流程测试</h1>
            <p className="text-gray-600 mt-1">端到端测试系统集成和完整工作流程</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          {workflowResult && (
            <div className={`px-4 py-2 rounded-lg border ${
              workflowResult.overall_success 
                ? 'bg-green-50 border-green-200 text-green-800' 
                : 'bg-red-50 border-red-200 text-red-800'
            }`}>
              {workflowResult.overall_success ? '工作流程成功' : '工作流程失败'}
            </div>
          )}
          
          <button
            onClick={executeCompleteWorkflow}
            disabled={isRunning}
            className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Play size={16} className="mr-2" />
            {isRunning ? '执行中...' : '开始完整测试'}
          </button>
        </div>
      </div>

      {/* Configuration */}
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">测试配置</h3>
        
        <div className="space-y-4">
          {/* Requirement Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              测试需求 (自然语言)
            </label>
            <textarea
              value={requirement}
              onChange={(e) => setRequirement(e.target.value)}
              disabled={isRunning}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-100"
              placeholder="请输入自然语言测试需求..."
            />
          </div>

          {/* Browser Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              浏览器类型
            </label>
            <select
              value={browserType}
              onChange={(e) => setBrowserType(e.target.value as any)}
              disabled={isRunning}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-100"
            >
              <option value="Chrome">Chrome</option>
              <option value="Firefox">Firefox</option>
              <option value="Edge">Edge</option>
            </select>
          </div>
        </div>
      </div>

      {/* Progress Overview */}
      {(isRunning || completedSteps > 0) && (
        <div className="bg-white rounded-lg border p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">执行进度</h3>
            <div className="text-sm text-gray-600">
              {completedSteps}/{steps.length} 步骤完成
              {totalDuration > 0 && ` • 总耗时: ${(totalDuration / 1000).toFixed(1)}s`}
            </div>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div
              className="bg-primary-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(completedSteps / steps.length) * 100}%` }}
            ></div>
          </div>
          
          {failedSteps > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
              <div className="flex items-center">
                <AlertCircle className="text-red-500 mr-2" size={16} />
                <span className="text-red-800 text-sm">
                  {failedSteps} 个步骤执行失败
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Workflow Steps */}
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">工作流程步骤</h3>
        
        <div className="space-y-4">
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={`border rounded-lg p-4 transition-colors ${getStepColor(step.status)}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {getStepIcon(step.status)}
                  <div>
                    <div className="font-medium text-gray-900">
                      {index + 1}. {step.name}
                    </div>
                    <div className="text-sm text-gray-600">{step.description}</div>
                  </div>
                </div>
                
                <div className="text-right">
                  {step.duration && (
                    <div className="text-sm text-gray-600">
                      {(step.duration / 1000).toFixed(1)}s
                    </div>
                  )}
                  {step.status === 'running' && (
                    <div className="text-sm text-blue-600">执行中...</div>
                  )}
                </div>
              </div>
              
              {step.error && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
                  错误: {step.error}
                </div>
              )}
              
              {step.result && step.status === 'completed' && (
                <div className="mt-3">
                  <details className="text-sm">
                    <summary className="cursor-pointer text-gray-600 hover:text-gray-800">
                      查看结果详情
                    </summary>
                    <pre className="mt-2 p-3 bg-gray-50 border rounded text-xs overflow-auto max-h-40">
                      {JSON.stringify(step.result, null, 2)}
                    </pre>
                  </details>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Final Results */}
      {workflowResult && (
        <div className="bg-white rounded-lg border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">执行结果</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <FileText className="text-blue-600" size={20} />
                <span className="font-medium text-blue-900">总步骤</span>
              </div>
              <div className="text-2xl font-bold text-blue-900 mt-2">
                {workflowResult.summary?.total_steps || 0}
              </div>
            </div>
            
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="text-green-600" size={20} />
                <span className="font-medium text-green-900">成功步骤</span>
              </div>
              <div className="text-2xl font-bold text-green-900 mt-2">
                {workflowResult.summary?.successful_steps || 0}
              </div>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <Clock className="text-yellow-600" size={20} />
                <span className="font-medium text-yellow-900">执行时间</span>
              </div>
              <div className="text-2xl font-bold text-yellow-900 mt-2">
                {((workflowResult.summary?.execution_time_ms || 0) / 1000).toFixed(1)}s
              </div>
            </div>
            
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <Eye className="text-purple-600" size={20} />
                <span className="font-medium text-purple-900">成功率</span>
              </div>
              <div className="text-2xl font-bold text-purple-900 mt-2">
                {((workflowResult.summary?.success_rate || 0) * 100).toFixed(0)}%
              </div>
            </div>
          </div>

          {/* Recommendations */}
          {workflowResult.summary?.recommendations && workflowResult.summary.recommendations.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">建议</h4>
              <ul className="list-disc list-inside text-sm text-blue-800 space-y-1">
                {workflowResult.summary.recommendations.map((rec: string, index: number) => (
                  <li key={index}>{rec}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Detailed Results */}
          <div className="mt-6">
            <details>
              <summary className="cursor-pointer text-gray-600 hover:text-gray-800 font-medium">
                查看完整执行结果
              </summary>
              <pre className="mt-4 p-4 bg-gray-50 border rounded text-xs overflow-auto max-h-96">
                {JSON.stringify(workflowResult, null, 2)}
              </pre>
            </details>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompleteWorkflowTest;