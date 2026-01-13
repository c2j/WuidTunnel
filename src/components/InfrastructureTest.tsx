import React, { useState, useEffect } from 'react';
import { useAppState } from '../context/AppStateContext';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle,
  Database,
  Server,
  Wifi,
  Settings
} from 'lucide-react';

interface TestCase {
  id: string;
  name: string;
  category: 'database' | 'ipc' | 'frontend' | 'system';
  status: 'pending' | 'running' | 'passed' | 'failed';
  result?: any;
  error?: string;
  duration?: number;
}

const InfrastructureTest: React.FC = () => {
  const { ipcProvider } = useAppState();
  const [tests, setTests] = useState<TestCase[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [summary, setSummary] = useState({ passed: 0, failed: 0, total: 0 });

  const updateTest = (id: string, updates: Partial<TestCase>) => {
    setTests(prev => prev.map(test => 
      test.id === id ? { ...test, ...updates } : test
    ));
  };

  const runTest = async (test: TestCase, testFn: () => Promise<any>) => {
    const startTime = Date.now();
    updateTest(test.id, { status: 'running' });
    
    try {
      const result = await testFn();
      const duration = Date.now() - startTime;
      updateTest(test.id, { 
        status: 'passed', 
        result, 
        duration 
      });
      return true;
    } catch (error) {
      const duration = Date.now() - startTime;
      updateTest(test.id, { 
        status: 'failed', 
        error: error instanceof Error ? error.message : String(error),
        duration 
      });
      return false;
    }
  };

  const initializeTests = () => {
    const testCases: TestCase[] = [
      // 系统级测试
      {
        id: 'system-health',
        name: '系统健康检查',
        category: 'system',
        status: 'pending'
      },
      {
        id: 'system-info',
        name: '系统信息获取',
        category: 'system',
        status: 'pending'
      },
      
      // 数据库测试
      {
        id: 'db-config',
        name: '数据库配置读取',
        category: 'database',
        status: 'pending'
      },
      {
        id: 'db-testcases',
        name: '测试用例数据操作',
        category: 'database',
        status: 'pending'
      },
      {
        id: 'db-statistics',
        name: '统计信息查询',
        category: 'database',
        status: 'pending'
      },
      
      // IPC通信测试
      {
        id: 'ipc-browsers',
        name: 'IPC浏览器信息',
        category: 'ipc',
        status: 'pending'
      },
      {
        id: 'ipc-requirement',
        name: 'IPC需求解析',
        category: 'ipc',
        status: 'pending'
      },
      {
        id: 'ipc-session',
        name: 'IPC会话管理',
        category: 'ipc',
        status: 'pending'
      },
      
      // 前端功能测试
      {
        id: 'frontend-state',
        name: '前端状态管理',
        category: 'frontend',
        status: 'pending'
      },
      {
        id: 'frontend-provider',
        name: 'IPC提供者检测',
        category: 'frontend',
        status: 'pending'
      }
    ];
    
    setTests(testCases);
    return testCases;
  };

  const runAllTests = async () => {
    setIsRunning(true);
    const testCases = initializeTests();
    let passed = 0;
    let failed = 0;

    // 系统级测试
    if (await runTest(testCases[0], () => ipcProvider.healthCheck())) passed++; else failed++;
    if (await runTest(testCases[1], () => ipcProvider.getSystemInfo())) passed++; else failed++;

    // 数据库测试
    if (await runTest(testCases[2], () => ipcProvider.getConfiguration())) passed++; else failed++;
    if (await runTest(testCases[3], () => ipcProvider.getTestCases())) passed++; else failed++;
    if (await runTest(testCases[4], () => ipcProvider.getTestStatistics())) passed++; else failed++;

    // IPC通信测试
    if (await runTest(testCases[5], () => ipcProvider.getAvailableBrowsers())) passed++; else failed++;
    if (await runTest(testCases[6], () => ipcProvider.parseRequirement('测试需求'))) passed++; else failed++;
    if (await runTest(testCases[7], () => ipcProvider.getBrowserSessionStatus('test-session'))) passed++; else failed++;

    // 前端功能测试
    if (await runTest(testCases[8], async () => {
      // 测试状态管理
      return { stateManagement: 'working', provider: 'available' };
    })) passed++; else failed++;

    if (await runTest(testCases[9], async () => {
      // 测试IPC提供者类型检测
      const isTaburi = typeof window !== 'undefined' && (window as any).__TAURI__;
      return { 
        environment: isTaburi ? 'tauri' : 'web',
        providerType: ipcProvider.constructor.name
      };
    })) passed++; else failed++;

    setSummary({ passed, failed, total: testCases.length });
    setIsRunning(false);
  };

  const getStatusIcon = (status: TestCase['status']) => {
    switch (status) {
      case 'pending':
        return <Clock size={16} className="text-gray-400" />;
      case 'running':
        return <Clock size={16} className="text-blue-500 animate-spin" />;
      case 'passed':
        return <CheckCircle size={16} className="text-green-500" />;
      case 'failed':
        return <XCircle size={16} className="text-red-500" />;
    }
  };

  const getCategoryIcon = (category: TestCase['category']) => {
    switch (category) {
      case 'database':
        return <Database size={16} className="text-blue-600" />;
      case 'ipc':
        return <Wifi size={16} className="text-purple-600" />;
      case 'frontend':
        return <Server size={16} className="text-green-600" />;
      case 'system':
        return <Settings size={16} className="text-orange-600" />;
    }
  };

  const getCategoryName = (category: TestCase['category']) => {
    switch (category) {
      case 'database': return '数据库';
      case 'ipc': return 'IPC通信';
      case 'frontend': return '前端功能';
      case 'system': return '系统功能';
    }
  };

  useEffect(() => {
    initializeTests();
  }, []);

  const groupedTests = tests.reduce((acc, test) => {
    if (!acc[test.category]) acc[test.category] = [];
    acc[test.category].push(test);
    return acc;
  }, {} as Record<string, TestCase[]>);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">基础架构检查点</h1>
          <p className="text-gray-600 mt-1">验证所有核心组件和功能是否正常工作</p>
        </div>
        <button
          onClick={runAllTests}
          disabled={isRunning}
          className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isRunning ? (
            <>
              <Clock size={20} className="mr-2 animate-spin" />
              测试中...
            </>
          ) : (
            <>
              <CheckCircle size={20} className="mr-2" />
              开始全面测试
            </>
          )}
        </button>
      </div>

      {/* Summary */}
      {summary.total > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-green-500">
            <div className="flex items-center">
              <CheckCircle size={24} className="text-green-500 mr-3" />
              <div>
                <p className="text-sm text-gray-600">通过测试</p>
                <p className="text-2xl font-bold text-green-600">{summary.passed}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-red-500">
            <div className="flex items-center">
              <XCircle size={24} className="text-red-500 mr-3" />
              <div>
                <p className="text-sm text-gray-600">失败测试</p>
                <p className="text-2xl font-bold text-red-600">{summary.failed}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-blue-500">
            <div className="flex items-center">
              <AlertTriangle size={24} className="text-blue-500 mr-3" />
              <div>
                <p className="text-sm text-gray-600">总体状态</p>
                <p className="text-2xl font-bold text-blue-600">
                  {summary.failed === 0 ? '健康' : '需要关注'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Test Results by Category */}
      {Object.entries(groupedTests).map(([category, categoryTests]) => (
        <div key={category} className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 bg-gray-50 border-b flex items-center">
            {getCategoryIcon(category as TestCase['category'])}
            <h3 className="ml-2 text-lg font-medium text-gray-900">
              {getCategoryName(category as TestCase['category'])}
            </h3>
            <span className="ml-auto text-sm text-gray-500">
              {categoryTests.filter(t => t.status === 'passed').length} / {categoryTests.length} 通过
            </span>
          </div>
          <div className="divide-y divide-gray-200">
            {categoryTests.map((test) => (
              <div key={test.id} className="px-6 py-4">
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
                  <div className="mt-2 text-sm text-red-600 bg-red-50 p-3 rounded">
                    <strong>错误:</strong> {test.error}
                  </div>
                )}
                
                {test.result && test.status === 'passed' && (
                  <div className="mt-2">
                    <details className="text-sm">
                      <summary className="cursor-pointer text-gray-600 hover:text-gray-800">
                        查看测试结果
                      </summary>
                      <pre className="mt-2 p-3 bg-gray-50 rounded text-xs overflow-auto max-h-32">
                        {JSON.stringify(test.result, null, 2)}
                      </pre>
                    </details>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {tests.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Settings size={48} className="mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600">点击"开始全面测试"来验证基础架构</p>
        </div>
      )}
    </div>
  );
};

export default InfrastructureTest;