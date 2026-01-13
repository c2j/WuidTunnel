import React, { useEffect, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { Plus, Search, Filter, Edit, Trash2, Play, Activity } from 'lucide-react';
import TestCaseForm from './TestCaseForm';
import type { TestCase, CreateTestCaseRequest, UpdateTestCaseRequest } from '../types';

const TestCaseManager: React.FC = () => {
  const { state, dispatch, ipcProvider } = useAppState();
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTestCase, setEditingTestCase] = useState<TestCase | null>(null);
  const [loading, setLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'checking' | 'connected' | 'error'>('checking');
  const [filterBrowser, setFilterBrowser] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  // Load test cases and check connection on component mount
  useEffect(() => {
    checkConnection();
    loadTestCases();
  }, []);

  // Close filters when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showFilters && !(event.target as Element).closest('.filter-dropdown')) {
        setShowFilters(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showFilters]);

  const checkConnection = async () => {
    try {
      setConnectionStatus('checking');
      const healthResult = await ipcProvider.healthCheck();
      console.log('Health check result:', healthResult);
      setConnectionStatus('connected');
    } catch (error) {
      console.error('Health check failed:', error);
      setConnectionStatus('error');
    }
  };

  const loadTestCases = async () => {
    try {
      setLoading(true);
      const testCases = await ipcProvider.getTestCases();
      dispatch({ type: 'SET_TEST_CASES', payload: testCases });
    } catch (error) {
      console.error('Failed to load test cases:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTestCase = async (request: CreateTestCaseRequest) => {
    try {
      setFormLoading(true);
      const testCase = await ipcProvider.createTestCase(request);
      dispatch({ type: 'ADD_TEST_CASE', payload: testCase });
      setShowCreateForm(false);
    } catch (error) {
      console.error('Failed to create test case:', error);
      throw error; // Re-throw to let form handle the error
    } finally {
      setFormLoading(false);
    }
  };

  const handleUpdateTestCase = async (request: UpdateTestCaseRequest) => {
    if (!editingTestCase) return;
    
    try {
      setFormLoading(true);
      const updatedTestCase = await ipcProvider.updateTestCase(editingTestCase.id, request);
      dispatch({ type: 'UPDATE_TEST_CASE', payload: { id: editingTestCase.id, updates: updatedTestCase } });
      setEditingTestCase(null);
    } catch (error) {
      console.error('Failed to update test case:', error);
      throw error; // Re-throw to let form handle the error
    } finally {
      setFormLoading(false);
    }
  };

  const handleSaveTestCase = async (request: CreateTestCaseRequest | UpdateTestCaseRequest) => {
    if (editingTestCase) {
      // Editing existing test case
      await handleUpdateTestCase(request as UpdateTestCaseRequest);
    } else {
      // Creating new test case
      await handleCreateTestCase(request as CreateTestCaseRequest);
    }
  };

  const handleDeleteTestCase = async (id: string) => {
    if (window.confirm('确定要删除这个测试用例吗？')) {
      try {
        await ipcProvider.deleteTestCase(id);
        dispatch({ type: 'DELETE_TEST_CASE', payload: id });
      } catch (error) {
        console.error('Failed to delete test case:', error);
      }
    }
  };

  const handleExecuteTest = async (testCase: TestCase) => {
    try {
      const executionId = await ipcProvider.executeTest(testCase.id);
      const execution = await ipcProvider.getExecutionStatus(executionId);
      dispatch({ type: 'START_EXECUTION', payload: execution });
    } catch (error) {
      console.error('Failed to execute test:', error);
    }
  };

  const filteredTestCases = state.testCases.filter(testCase => {
    const matchesSearch = testCase.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      testCase.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      testCase.requirement_text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      testCase.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesBrowser = filterBrowser === 'all' || testCase.browser_type === filterBrowser;
    
    return matchesSearch && matchesBrowser;
  });

  // Get unique browser types for filter
  const availableBrowsers = Array.from(new Set(state.testCases.map(tc => tc.browser_type)));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-bold text-gray-900">测试用例管理</h1>
          {/* Connection status indicator */}
          <div className="flex items-center space-x-2">
            <Activity 
              size={16} 
              className={`${
                connectionStatus === 'connected' ? 'text-green-500' : 
                connectionStatus === 'error' ? 'text-red-500' : 
                'text-yellow-500'
              }`} 
            />
            <span className={`text-sm ${
              connectionStatus === 'connected' ? 'text-green-600' : 
              connectionStatus === 'error' ? 'text-red-600' : 
              'text-yellow-600'
            }`}>
              {connectionStatus === 'connected' ? '已连接' : 
               connectionStatus === 'error' ? '连接失败' : 
               '检查连接中...'}
            </span>
            {connectionStatus === 'error' && (
              <button
                onClick={checkConnection}
                className="text-xs text-blue-600 hover:text-blue-800 underline"
              >
                重试
              </button>
            )}
          </div>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
        >
          <Plus size={20} className="mr-2" />
          新建测试用例
        </button>
      </div>

      {/* Search and filters */}
      <div className="flex items-center space-x-4">
        <div className="flex-1 relative">
          <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="搜索测试用例（名称、描述、需求、标签）..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
        <div className="relative filter-dropdown">
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            <Filter size={20} className="mr-2" />
            筛选
            {(filterBrowser !== 'all') && (
              <span className="ml-2 px-2 py-1 bg-primary-100 text-primary-800 text-xs rounded-full">
                1
              </span>
            )}
          </button>
          
          {showFilters && (
            <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-10">
              <div className="p-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  浏览器类型
                </label>
                <select
                  value={filterBrowser}
                  onChange={(e) => setFilterBrowser(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="all">全部</option>
                  {availableBrowsers.map(browser => (
                    <option key={browser} value={browser}>{browser}</option>
                  ))}
                </select>
              </div>
              <div className="border-t border-gray-200 p-3">
                <button
                  onClick={() => {
                    setFilterBrowser('all');
                    setShowFilters(false);
                  }}
                  className="text-sm text-gray-600 hover:text-gray-800"
                >
                  清除筛选
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Test cases table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                名称
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                目标URL
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                浏览器
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                标签
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                创建时间
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredTestCases.map((testCase) => (
              <tr key={testCase.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      {testCase.name}
                    </div>
                    {testCase.description && (
                      <div className="text-sm text-gray-500">
                        {testCase.description}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {testCase.target_url}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {testCase.browser_type}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-wrap gap-1">
                    {testCase.tags.slice(0, 3).map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                      >
                        {tag}
                      </span>
                    ))}
                    {testCase.tags.length > 3 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        +{testCase.tags.length - 3}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(testCase.created_at).toLocaleDateString('zh-CN')}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                  <button
                    onClick={() => handleExecuteTest(testCase)}
                    className="text-green-600 hover:text-green-900"
                    title="执行测试"
                  >
                    <Play size={16} />
                  </button>
                  <button
                    onClick={() => setEditingTestCase(testCase)}
                    className="text-primary-600 hover:text-primary-900"
                    title="编辑"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => handleDeleteTestCase(testCase.id)}
                    className="text-red-600 hover:text-red-900"
                    title="删除"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredTestCases.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-500">
              {searchTerm ? '没有找到匹配的测试用例' : '还没有测试用例'}
            </div>
            {!searchTerm && (
              <button
                onClick={() => setShowCreateForm(true)}
                className="mt-4 text-primary-600 hover:text-primary-700"
              >
                创建第一个测试用例
              </button>
            )}
          </div>
        )}
      </div>

      {/* Create/Edit form modal */}
      {(showCreateForm || editingTestCase) && (
        <TestCaseForm
          testCase={editingTestCase || undefined}
          onSave={handleSaveTestCase}
          onCancel={() => {
            setShowCreateForm(false);
            setEditingTestCase(null);
          }}
          loading={formLoading}
        />
      )}
    </div>
  );
};

export default TestCaseManager;