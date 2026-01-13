import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';

const SimpleIPCTest: React.FC = () => {
  const [result, setResult] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const testSystemInfo = async () => {
    setIsLoading(true);
    try {
      const info = await invoke('get_system_info');
      setResult(`系统信息: ${JSON.stringify(info, null, 2)}`);
    } catch (err) {
      setResult(`错误: ${err}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testHealthCheck = async () => {
    setIsLoading(true);
    try {
      const health = await invoke('health_check');
      setResult(`健康检查: ${JSON.stringify(health, null, 2)}`);
    } catch (err) {
      setResult(`错误: ${err}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testBrowserType = async () => {
    setIsLoading(true);
    try {
      console.log('Testing browser type parameter...');
      const result = await invoke<string>('test_browser_type', {
        browserType: 'Chrome' // 使用 camelCase
      });
      setResult(`浏览器类型测试: ${result}`);
    } catch (err) {
      setResult(`浏览器类型测试错误: ${err}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testBrowserStart = async () => {
    setIsLoading(true);
    try {
      console.log('Sending parameters:', { browserType: 'Chrome' });
      const sessionId = await invoke<string>('start_browser_session', {
        browserType: 'Chrome' // 使用 camelCase
      });
      setResult(`浏览器会话启动成功: ${sessionId}`);
    } catch (err) {
      setResult(`浏览器启动错误: ${err}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">简单 IPC 测试</h2>
      
      <div className="space-y-4 mb-6">
        <button
          onClick={testSystemInfo}
          disabled={isLoading}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
        >
          测试系统信息
        </button>
        
        <button
          onClick={testHealthCheck}
          disabled={isLoading}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-400"
        >
          测试健康检查
        </button>
        
        <button
          onClick={testBrowserType}
          disabled={isLoading}
          className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:bg-gray-400"
        >
          测试浏览器类型参数
        </button>
        
        <button
          onClick={testBrowserStart}
          disabled={isLoading}
          className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 disabled:bg-gray-400"
        >
          测试浏览器启动 (预期失败)
        </button>
      </div>

      <div className="bg-gray-100 p-4 rounded">
        <h3 className="font-semibold mb-2">结果:</h3>
        <pre className="whitespace-pre-wrap text-sm">{result || '点击按钮进行测试...'}</pre>
      </div>
    </div>
  );
};

export default SimpleIPCTest;