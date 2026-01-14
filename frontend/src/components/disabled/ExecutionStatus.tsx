import React, { useState, useEffect } from 'react';
import { useAppState } from '../context/AppStateContext';
import { 
  Activity, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Clock, 
  Eye,
  Download
} from 'lucide-react';
import type { ExecutionStatus as ExecutionStatusType } from '../types';

interface ExecutionStatusProps {
  executionId?: string;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

const ExecutionStatus: React.FC<ExecutionStatusProps> = ({
  executionId,
  autoRefresh = true,
  refreshInterval = 2000
}) => {
  const { ipcProvider } = useAppState();
  const [execution, setExecution] = useState<ExecutionStatusType | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [executionHistory, setExecutionHistory] = useState<ExecutionStatusType[]>([]);

  // Load execution status
  useEffect(() => {
    if (executionId) {
      loadExecutionStatus(executionId);
    } else {
      loadExecutionHistory();
    }
  }, [executionId]);

  // Auto refresh when execution is running
  useEffect(() => {
    let interval: number;
    
    if (autoRefresh && execution && execution.status === ExecutionStatusType.RUNNING) {
      interval = setInterval(() => {
        if (executionId) {
          loadExecutionStatus(executionId);
        }
      }, refreshInterval);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh, execution, executionId, refreshInterval]);

  const loadExecutionStatus = async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      const status = await ipcProvider.getExecutionStatus(id);
      setExecution(status);
    } catch (err) {
      setError(err as string);
    } finally {
      setLoading(false);
    }
  };

  const loadExecutionHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      const history = await ipcProvider.getExecutionHistory(undefined, 10);
      setExecutionHistory(history);
    } catch (err) {
      setError(err as string);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string, size: number = 20) => {
    switch (status) {
      case 'Running':
        return <Activity className="animate-spin text-blue-500" size={size} />;
      case 'Completed':
        return <CheckCircle className="text-green-500" size={size} />;
      case 'Failed':
        return <XCircle className="text-red-500" size={size} />;
      case 'Cancelled':
        return <AlertCircle className="text-yellow-500" size={size} />;
      default:
        return <Clock className="text-gray-400" size={size} />;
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
        return '未知状态';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Running':
        return 'border-blue-200 bg-blue-50';
      case 'Completed':
        return 'border-green-200 bg-green-50';
      case 'Failed':
        return 'border-red-200 bg-red-50';
      case 'Cancelled':
        return 'border-yellow-200 bg-yellow-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  const formatDuration = (startTime: string, endTime?: string) => {
    const start = new Date(startTime);
    const end = endTime ? new Date(endTime) : new Date();
    const duration = Math.floor((end.getTime() - start.getTime()) / 1000);
    
    const hours = Math.floor(duration / 3600);
    const minutes = Math.floor((duration % 3600) / 60);
    const seconds = duration % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
  };

  if (loading && !execution && executionHistory.length === 0) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center">
          <XCircle className="text-red-500 mr-2" size={20} />
          <span className="text-red-800">加载执行状态失败: {error}</span>
        </div>
      </div>
    );
  }

  // Single execution view
  if (execution) {
    return (
      <div className={`border rounded-lg p-6 ${getStatusColor(execution.status)}`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            {getStatusIcon(execution.status, 24)}
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                执行状态: {getStatusText(execution.status)}
              </h3>
              <p className="text-sm text-gray-600">执行ID: {execution.id}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-600">测试用例ID</div>
            <div className="font-mono text-sm">{execution.test_case_id}</div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>执行进度</span>
            <span>{execution.progress_percentage.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${execution.progress_percentage}%` }}
            ></div>
          </div>
        </div>

        {/* Execution Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          <div>
            <div className="text-sm text-gray-600">开始时间</div>
            <div className="text-sm font-medium">
              {new Date(execution.start_time).toLocaleString()}
            </div>
          </div>
          {execution.end_time && (
            <div>
              <div className="text-sm text-gray-600">结束时间</div>
              <div className="text-sm font-medium">
                {new Date(execution.end_time).toLocaleString()}
              </div>
            </div>
          )}
          <div>
            <div className="text-sm text-gray-600">执行时长</div>
            <div className="text-sm font-medium">
              {formatDuration(execution.start_time, execution.end_time)}
            </div>
          </div>
        </div>

        {/* Current Step */}
        {execution.current_step && (
          <div className="mb-4 p-3 bg-white rounded-lg border">
            <div className="text-sm text-gray-600">当前步骤</div>
            <div className="text-sm font-medium">{execution.current_step}</div>
          </div>
        )}

        {/* Error Message */}
        {execution.error_message && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="text-sm text-red-800">
              <span className="font-medium">错误信息:</span> {execution.error_message}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => loadExecutionStatus(execution.id)}
            className="flex items-center px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            <Activity size={14} className="mr-1" />
            刷新状态
          </button>
          <button
            onClick={() => {/* TODO: View detailed logs */}}
            className="flex items-center px-3 py-1 text-sm bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
          >
            <Eye size={14} className="mr-1" />
            查看详情
          </button>
          {execution.status !== 'Running' && (
            <button
              onClick={() => {/* TODO: Export results */}}
              className="flex items-center px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
            >
              <Download size={14} className="mr-1" />
              导出结果
            </button>
          )}
        </div>
      </div>
    );
  }

  // Execution history view
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">执行历史</h3>
        <button
          onClick={loadExecutionHistory}
          className="flex items-center px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          <Activity size={14} className="mr-1" />
          刷新
        </button>
      </div>

      {executionHistory.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          暂无执行历史
        </div>
      ) : (
        <div className="space-y-3">
          {executionHistory.map((exec) => (
            <div
              key={exec.id}
              className={`border rounded-lg p-4 ${getStatusColor(exec.status)} hover:shadow-md transition-shadow cursor-pointer`}
              onClick={() => setExecution(exec)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(exec.status)}
                  <div>
                    <div className="font-medium text-gray-900">
                      {getStatusText(exec.status)}
                    </div>
                    <div className="text-sm text-gray-600">
                      测试用例: {exec.test_case_id}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-gray-600">
                    {new Date(exec.start_time).toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-500">
                    {formatDuration(exec.start_time, exec.end_time)}
                  </div>
                </div>
              </div>
              
              {/* Progress indicator for running executions */}
              {exec.status === ExecutionStatusType.RUNNING && (
                <div className="mt-3">
                  <div className="w-full bg-gray-200 rounded-full h-1">
                    <div
                      className="bg-blue-600 h-1 rounded-full transition-all duration-300"
                      style={{ width: `${exec.progress_percentage}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ExecutionStatus;