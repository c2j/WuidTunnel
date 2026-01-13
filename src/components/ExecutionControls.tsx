import React, { useState, useEffect } from 'react';
import { useAppState } from '../context/AppStateContext';
import { Play, Square, RotateCcw, Activity, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import type { ExecutionStatus, TestCase } from '../types';

interface ExecutionControlsProps {
  testCase?: TestCase;
  onExecutionStart?: (executionId: string) => void;
  onExecutionComplete?: (result: any) => void;
}

const ExecutionControls: React.FC<ExecutionControlsProps> = ({
  testCase,
  onExecutionStart,
  onExecutionComplete
}) => {
  const { state, dispatch, ipcProvider } = useAppState();
  const [currentExecution, setCurrentExecution] = useState<ExecutionStatus | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionLog, setExecutionLog] = useState<string[]>([]);
  const [selectedTestCase, setSelectedTestCase] = useState<TestCase | null>(testCase || null);

  // Poll execution status when there's an active execution
  useEffect(() => {
    let interval: number;
    
    if (currentExecution && currentExecution.status === 'Running') {
      interval = setInterval(async () => {
        try {
          const status = await ipcProvider.getExecutionStatus(currentExecution.id);
          setCurrentExecution(status);
          
          if (status.status !== 'Running') {
            setIsExecuting(false);
            onExecutionComplete?.(status);
          }
        } catch (error) {
          console.error('Failed to get execution status:', error);
          setIsExecuting(false);
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentExecution, ipcProvider, onExecutionComplete]);

  const handleStartExecution = async () => {
    if (!selectedTestCase) {
      alert('请选择一个测试用例');
      return;
    }

    try {
      setIsExecuting(true);
      setExecutionLog([`开始执行测试用例: ${selectedTestCase.name}`]);
      
      const executionId = await ipcProvider.executeTest(selectedTestCase.id);
      const execution = await ipcProvider.getExecutionStatus(executionId);
      
      setCurrentExecution(execution);
      dispatch({ type: 'START_EXECUTION', payload: execution });
      onExecutionStart?.(executionId);
      
      setExecutionLog(prev => [...prev, `执行ID: ${executionId}`, '测试执行已启动...']);
    } catch (error) {
      console.error('Failed to start execution:', error);
      setIsExecuting(false);
      setExecutionLog(prev => [...prev, `执行失败: ${error}`]);
    }
  };

  const handleStopExecution = async () => {
    if (!currentExecution) return;

    try {
      await ipcProvider.cancelExecution(currentExecution.id);
      setCurrentExecution(prev => prev ? { ...prev, status: 'Cancelled' } : null);
      setIsExecuting(false);
      setExecutionLog(prev => [...prev, '测试执行已取消']);
    } catch (error) {
      console.error('Failed to stop execution:', error);
      setExecutionLog(prev => [...prev, `取消执行失败: ${error}`]);
    }
  };

  const handleRetryExecution = async () => {
    if (selectedTestCase) {
      setCurrentExecution(null);
      setExecutionLog([]);
      await handleStartExecution();
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Running':
        return <Activity className="animate-spin text-blue-500" size={20} />;
      case 'Completed':
        return <CheckCircle className="text-green-500" size={20} />;
      case 'Failed':
        return <XCircle className="text-red-500" size={20} />;
      case 'Cancelled':
        return <AlertCircle className="text-yellow-500" size={20} />;
      default:
        return <Clock className="text-gray-400" size={20} />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'Running':
        return '执行中';
      case 'Completed':
        return '已完成';
      case 'Failed':
        return '执行失败';
      case 'Cancelled':
        return '已取消';
      default:
        return '未开始';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Running':
        return 'text-blue-600 bg-blue-50';
      case 'Completed':
        return 'text-green-600 bg-green-50';
      case 'Failed':
        return 'text-red-600 bg-red-50';
      case 'Cancelled':
        return 'text-yellow-600 bg-yellow-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">执行控制</h2>
        {currentExecution && (
          <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${getStatusColor(currentExecution.status)}`}>
            {getStatusIcon(currentExecution.status)}
            <span className="text-sm font-medium">{getStatusText(currentExecution.status)}</span>
          </div>
        )}
      </div>

      {/* Test Case Selection */}
      {!testCase && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            选择测试用例
          </label>
          <select
            value={selectedTestCase?.id || ''}
            onChange={(e) => {
              const testCase = state.testCases.find(tc => tc.id === e.target.value);
              setSelectedTestCase(testCase || null);
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            disabled={isExecuting}
          >
            <option value="">请选择测试用例</option>
            {state.testCases.map(tc => (
              <option key={tc.id} value={tc.id}>
                {tc.name} ({tc.browser_type})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Selected Test Case Info */}
      {selectedTestCase && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-medium text-gray-900 mb-2">{selectedTestCase.name}</h3>
          <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
            <div>
              <span className="font-medium">浏览器:</span> {selectedTestCase.browser_type}
            </div>
            <div>
              <span className="font-medium">超时:</span> {selectedTestCase.timeout_seconds}秒
            </div>
            <div className="col-span-2">
              <span className="font-medium">目标URL:</span> {selectedTestCase.target_url}
            </div>
            {selectedTestCase.description && (
              <div className="col-span-2">
                <span className="font-medium">描述:</span> {selectedTestCase.description}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Control Buttons */}
      <div className="flex items-center space-x-3 mb-6">
        <button
          onClick={handleStartExecution}
          disabled={!selectedTestCase || isExecuting}
          className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Play size={16} className="mr-2" />
          开始执行
        </button>

        <button
          onClick={handleStopExecution}
          disabled={!isExecuting}
          className="flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Square size={16} className="mr-2" />
          停止执行
        </button>

        <button
          onClick={handleRetryExecution}
          disabled={!selectedTestCase || isExecuting}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <RotateCcw size={16} className="mr-2" />
          重新执行
        </button>
      </div>

      {/* Execution Status */}
      {currentExecution && (
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">执行状态</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600">执行ID</div>
              <div className="font-mono text-sm">{currentExecution.id}</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600">开始时间</div>
              <div className="text-sm">{new Date(currentExecution.start_time).toLocaleString()}</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600">进度</div>
              <div className="text-sm">{currentExecution.progress_percentage.toFixed(1)}%</div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>执行进度</span>
              <span>{currentExecution.progress_percentage.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${currentExecution.progress_percentage}%` }}
              ></div>
            </div>
          </div>

          {/* Current Step */}
          {currentExecution.current_step && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <div className="text-sm text-blue-800">
                <span className="font-medium">当前步骤:</span> {currentExecution.current_step}
              </div>
            </div>
          )}

          {/* Error Message */}
          {currentExecution.error_message && (
            <div className="mt-4 p-3 bg-red-50 rounded-lg">
              <div className="text-sm text-red-800">
                <span className="font-medium">错误信息:</span> {currentExecution.error_message}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Execution Log */}
      {executionLog.length > 0 && (
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-3">执行日志</h3>
          <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm max-h-64 overflow-y-auto">
            {executionLog.map((log, index) => (
              <div key={index} className="mb-1">
                <span className="text-gray-500">[{new Date().toLocaleTimeString()}]</span> {log}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExecutionControls;