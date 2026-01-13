import React, { useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import ExecutionControls from './ExecutionControls';
import ExecutionStatus from './ExecutionStatus';
import LogViewer from './LogViewer';
import BrowserPreview from './BrowserPreview';
import { Play, BarChart3, Activity, Terminal, Monitor } from 'lucide-react';

const ExecutionCenter: React.FC = () => {
  const { state } = useAppState();
  const [activeTab, setActiveTab] = useState<'controls' | 'status' | 'history' | 'logs' | 'preview'>('controls');
  const [currentExecutionId, setCurrentExecutionId] = useState<string | null>(null);

  const handleExecutionStart = (executionId: string) => {
    setCurrentExecutionId(executionId);
    setActiveTab('status');
  };

  const handleExecutionComplete = (result: any) => {
    console.log('Execution completed:', result);
    // Could show a notification or update UI
  };

  const tabs = [
    {
      id: 'controls' as const,
      name: '执行控制',
      icon: Play,
      description: '启动和控制测试执行'
    },
    {
      id: 'status' as const,
      name: '执行状态',
      icon: Activity,
      description: '查看当前执行状态'
    },
    {
      id: 'history' as const,
      name: '执行历史',
      icon: BarChart3,
      description: '查看历史执行记录'
    },
    {
      id: 'logs' as const,
      name: '执行日志',
      icon: Terminal,
      description: '查看实时执行日志'
    },
    {
      id: 'preview' as const,
      name: '浏览器预览',
      icon: Monitor,
      description: '查看浏览器截图'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">执行中心</h1>
          <p className="text-gray-600 mt-1">管理和监控测试执行</p>
        </div>
        
        {/* Quick Stats */}
        <div className="flex items-center space-x-4">
          <div className="bg-white rounded-lg border px-4 py-2">
            <div className="text-sm text-gray-600">总测试用例</div>
            <div className="text-xl font-semibold text-gray-900">{state.testCases.length}</div>
          </div>
          {state.currentExecution && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
              <div className="text-sm text-blue-600">当前执行</div>
              <div className="text-xl font-semibold text-blue-900">
                {state.currentExecution.progress_percentage.toFixed(0)}%
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  isActive
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon
                  size={20}
                  className={`mr-2 ${
                    isActive ? 'text-primary-500' : 'text-gray-400 group-hover:text-gray-500'
                  }`}
                />
                <div className="text-left">
                  <div>{tab.name}</div>
                  <div className="text-xs text-gray-400 font-normal">{tab.description}</div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-96">
        {activeTab === 'controls' && (
          <ExecutionControls
            onExecutionStart={handleExecutionStart}
            onExecutionComplete={handleExecutionComplete}
          />
        )}
        
        {activeTab === 'status' && (
          <div className="space-y-6">
            {currentExecutionId ? (
              <ExecutionStatus
                executionId={currentExecutionId}
                autoRefresh={true}
              />
            ) : state.currentExecution ? (
              <ExecutionStatus
                executionId={state.currentExecution.id}
                autoRefresh={true}
              />
            ) : (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
                <Activity className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">暂无执行中的测试</h3>
                <p className="text-gray-600 mb-4">
                  请在执行控制页面启动一个测试用例
                </p>
                <button
                  onClick={() => setActiveTab('controls')}
                  className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
                >
                  <Play size={16} className="mr-2" />
                  开始执行测试
                </button>
              </div>
            )}
          </div>
        )}
        
        {activeTab === 'history' && (
          <ExecutionStatus autoRefresh={false} />
        )}
        
        {activeTab === 'logs' && (
          <LogViewer
            executionId={currentExecutionId || state.currentExecution?.id}
            autoScroll={true}
            maxLines={1000}
          />
        )}
        
        {activeTab === 'preview' && (
          <BrowserPreview
            executionId={currentExecutionId || state.currentExecution?.id}
            autoCapture={state.currentExecution ? true : false}
            captureInterval={5000}
          />
        )}
      </div>

      {/* Current Execution Summary (if any) */}
      {state.currentExecution && activeTab !== 'status' && (
        <div className="fixed bottom-4 right-4 bg-white border border-gray-200 rounded-lg shadow-lg p-4 max-w-sm">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-gray-900">当前执行</h4>
            <button
              onClick={() => {
                setCurrentExecutionId(state.currentExecution!.id);
                setActiveTab('status');
              }}
              className="text-blue-600 hover:text-blue-800 text-sm"
            >
              查看详情
            </button>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">测试用例:</span>
              <span className="font-medium">{state.currentExecution.test_case_id}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">进度:</span>
              <span className="font-medium">{state.currentExecution.progress_percentage.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1">
              <div
                className="bg-blue-600 h-1 rounded-full transition-all duration-300"
                style={{ width: `${state.currentExecution.progress_percentage}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExecutionCenter;