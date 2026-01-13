import React, { useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { Activity, CheckCircle, XCircle, Clock } from 'lucide-react';

interface TestResult {
  name: string;
  status: 'pending' | 'success' | 'error';
  result?: any;
  error?: string;
  duration?: number;
}

const IPCTestPanel: React.FC = () => {
  const { ipcProvider } = useAppState();
  const [tests, setTests] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const updateTest = (name: string, updates: Partial<TestResult>) => {
    setTests(prev => prev.map(test => 
      test.name === name ? { ...test, ...updates } : test
    ));
  };

  const runTest = async (name: string, testFn: () => Promise<any>) => {
    const startTime = Date.now();
    updateTest(name, { status: 'pending' });
    
    try {
      const result = await testFn();
      const duration = Date.now() - startTime;
      updateTest(name, { 
        status: 'success', 
        result, 
        duration 
      });
    } catch (error) {
      const duration = Date.now() - startTime;
      updateTest(name, { 
        status: 'error', 
        error: error instanceof Error ? error.message : String(error),
        duration 
      });
    }
  };

  const runAllTests = async () => {
    setIsRunning(true);
    
    // 初始化测试列表
    const testList: TestResult[] = [
      { name: '健康检查', status: 'pending' },
      { name: '系统信息', status: 'pending' },
      { name: '获取配置', status: 'pending' },
      { name: '获取测试用例', status: 'pending' },
      { name: '获取可用浏览器', status: 'pending' },
      { name: '获取测试统计', status: 'pending' },
      { name: '需求解析测试', status: 'pending' },
    ];
    
    setTests(testList);

    // 运行各项测试
    await runTest('健康检查', () => ipcProvider.healthCheck());
    
    await runTest('系统信息', () => ipcProvider.getSystemInfo());
    
    await runTest('获取配置', () => ipcProvider.getConfiguration());
    
    await runTest('获取测试用例', () => ipcProvider.getTestCases());
    
    await runTest('获取可用浏览器', () => ipcProvider.getAvailableBrowsers());
    
    await runTest('获取测试统计', () => ipcProvider.getTestStatistics());
    
    await runTest('需求解析测试', () => 
      ipcProvider.parseRequirement('点击登录按钮并验证页面跳转')
    );

    setIsRunning(false);
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'pending':
        return <Clock size={16} className="text-yellow-500 animate-spin" />;
      case 'success':
        return <CheckCircle size={16} className="text-green-500" />;
      case 'error':
        return <XCircle size={16} className="text-red-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">IPC 通信测试</h2>
        <button
          onClick={runAllTests}
          disabled={isRunning}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Activity size={16} className="mr-2" />
          {isRunning ? '测试中...' : '运行测试'}
        </button>
      </div>

      {tests.length > 0 && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-gray-50 border-b">
            <h3 className="text-sm font-medium text-gray-900">测试结果</h3>
          </div>
          <div className="divide-y divide-gray-200">
            {tests.map((test, index) => (
              <div key={index} className="px-4 py-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(test.status)}
                    <span className="text-sm font-medium text-gray-900">
                      {test.name}
                    </span>
                    {test.duration && (
                      <span className="text-xs text-gray-500">
                        ({test.duration}ms)
                      </span>
                    )}
                  </div>
                </div>
                
                {test.error && (
                  <div className="mt-2 text-sm text-red-600 bg-red-50 p-2 rounded">
                    错误: {test.error}
                  </div>
                )}
                
                {test.result && test.status === 'success' && (
                  <div className="mt-2">
                    <details className="text-sm">
                      <summary className="cursor-pointer text-gray-600 hover:text-gray-800">
                        查看结果
                      </summary>
                      <pre className="mt-2 p-2 bg-gray-50 rounded text-xs overflow-auto max-h-32">
                        {JSON.stringify(test.result, null, 2)}
                      </pre>
                    </details>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tests.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Activity size={48} className="mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600">点击"运行测试"开始 IPC 通信测试</p>
        </div>
      )}
    </div>
  );
};

export default IPCTestPanel;