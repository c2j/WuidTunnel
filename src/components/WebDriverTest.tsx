import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface BrowserSession {
  session_id: string;
  status: string;
  current_url?: string;
  browser_type: string;
  created_at: string;
}

const WebDriverTest: React.FC = () => {
  const [sessions, setSessions] = useState<BrowserSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  };

  const startBrowserSession = async (browserType: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      addLog(`启动 ${browserType} 浏览器会话...`);
      console.log('Sending parameters:', { browserType: browserType });
      const sessionId = await invoke<string>('start_browser_session', {
        browserType: browserType // 使用 camelCase
      });
      
      addLog(`浏览器会话启动成功: ${sessionId}`);
      
      // 获取会话状态
      const status = await invoke<BrowserSession>('get_browser_session_status', {
        sessionId: sessionId // 使用 camelCase
      });
      
      setSessions(prev => [...prev, status]);
      addLog(`会话状态已更新`);
      
    } catch (err) {
      const errorMsg = err as string;
      setError(errorMsg);
      
      // 提供更有用的错误信息
      if (errorMsg.includes('Connection refused') || errorMsg.includes('connect')) {
        addLog(`启动浏览器失败: WebDriver服务未运行。请确保在localhost:4444启动Selenium Grid或WebDriver服务`);
        addLog(`推荐使用Docker启动: docker run -d -p 4444:4444 -p 7900:7900 --shm-size="2g" selenium/standalone-chrome:latest`);
      } else if (errorMsg.includes('unknown variant')) {
        addLog(`启动浏览器失败: 浏览器类型参数错误 - ${errorMsg}`);
      } else {
        addLog(`启动浏览器失败: ${errorMsg}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const stopBrowserSession = async (sessionId: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      addLog(`停止浏览器会话: ${sessionId}`);
      await invoke('stop_browser_session', { sessionId: sessionId });
      
      setSessions(prev => prev.filter(s => s.session_id !== sessionId));
      addLog(`浏览器会话已停止`);
      
    } catch (err) {
      const errorMsg = err as string;
      setError(errorMsg);
      addLog(`停止浏览器失败: ${errorMsg}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testWebDriverOperation = async (sessionId: string, operation: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      switch (operation) {
        case 'navigate':
          addLog(`导航到测试页面...`);
          await invoke('webdriver_navigate', {
            sessionId: sessionId,
            url: 'https://example.com'
          });
          addLog(`导航成功`);
          break;
          
        case 'get_page_state':
          addLog(`获取页面状态...`);
          const pageState = await invoke('webdriver_get_page_state', { sessionId: sessionId });
          addLog(`页面状态: ${JSON.stringify(pageState, null, 2)}`);
          break;
          
        case 'observe_elements':
          addLog(`观察页面元素...`);
          const elements = await invoke('observe_page_elements', { sessionId: sessionId });
          addLog(`页面元素观察完成: ${JSON.stringify(elements, null, 2)}`);
          break;
          
        case 'screenshot':
          addLog(`截图...`);
          const screenshot = await invoke<string>('webdriver_take_screenshot', { sessionId: sessionId });
          addLog(`截图成功，大小: ${screenshot.length} 字符`);
          break;
          
        default:
          addLog(`未知操作: ${operation}`);
      }
    } catch (err) {
      const errorMsg = err as string;
      setError(errorMsg);
      addLog(`操作失败: ${errorMsg}`);
    } finally {
      setIsLoading(false);
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">WebDriver 浏览器管理测试</h2>
      
      {/* 浏览器启动控制 */}
      <div className="mb-6 p-4 bg-gray-50 rounded">
        <h3 className="text-lg font-semibold mb-3">浏览器会话管理</h3>
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => startBrowserSession('Chrome')}
            disabled={isLoading}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
          >
            启动 Chrome
          </button>
          <button
            onClick={() => startBrowserSession('Firefox')}
            disabled={isLoading}
            className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 disabled:bg-gray-400"
          >
            启动 Firefox
          </button>
          <button
            onClick={() => startBrowserSession('Edge')}
            disabled={isLoading}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-400"
          >
            启动 Edge
          </button>
        </div>
        
        {/* 活动会话列表 */}
        <div className="mb-4">
          <h4 className="font-medium mb-2">活动会话 ({sessions.length})</h4>
          {sessions.length === 0 ? (
            <p className="text-gray-500">暂无活动会话</p>
          ) : (
            <div className="space-y-2">
              {sessions.map((session) => (
                <div key={session.session_id} className="bg-white p-3 rounded border">
                  <div className="flex justify-between items-start">
                    <div>
                      <p><strong>会话ID:</strong> {session.session_id}</p>
                      <p><strong>浏览器:</strong> {session.browser_type}</p>
                      <p><strong>状态:</strong> {session.status}</p>
                      {session.current_url && (
                        <p><strong>当前URL:</strong> {session.current_url}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => testWebDriverOperation(session.session_id, 'navigate')}
                        disabled={isLoading}
                        className="px-2 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 disabled:bg-gray-400"
                      >
                        导航测试
                      </button>
                      <button
                        onClick={() => testWebDriverOperation(session.session_id, 'get_page_state')}
                        disabled={isLoading}
                        className="px-2 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 disabled:bg-gray-400"
                      >
                        页面状态
                      </button>
                      <button
                        onClick={() => testWebDriverOperation(session.session_id, 'observe_elements')}
                        disabled={isLoading}
                        className="px-2 py-1 bg-yellow-500 text-white text-sm rounded hover:bg-yellow-600 disabled:bg-gray-400"
                      >
                        观察元素
                      </button>
                      <button
                        onClick={() => testWebDriverOperation(session.session_id, 'screenshot')}
                        disabled={isLoading}
                        className="px-2 py-1 bg-purple-500 text-white text-sm rounded hover:bg-purple-600 disabled:bg-gray-400"
                      >
                        截图
                      </button>
                      <button
                        onClick={() => stopBrowserSession(session.session_id)}
                        disabled={isLoading}
                        className="px-2 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 disabled:bg-gray-400"
                      >
                        停止
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 错误显示 */}
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          错误: {error}
        </div>
      )}

      {/* 操作日志 */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-lg font-semibold">操作日志</h3>
          <button
            onClick={clearLogs}
            className="px-3 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600"
          >
            清空日志
          </button>
        </div>
        <div className="bg-black text-green-400 p-4 rounded font-mono text-sm h-64 overflow-y-auto">
          {logs.length === 0 ? (
            <p>暂无日志...</p>
          ) : (
            logs.map((log, index) => (
              <div key={index}>{log}</div>
            ))
          )}
        </div>
      </div>

      {/* 使用说明 */}
      <div className="bg-blue-50 p-4 rounded">
        <h3 className="font-semibold mb-2">使用说明</h3>
        <div className="text-sm space-y-2">
          <div>
            <p className="font-medium text-red-600 mb-1">⚠️ 重要：使用前请确保WebDriver服务正在运行</p>
            <p className="mb-2">需要在localhost:4444启动WebDriver服务。推荐使用Selenium Grid:</p>
            <div className="bg-gray-100 p-2 rounded font-mono text-xs">
              <p># 使用Docker启动Selenium Grid (推荐)</p>
              <p>docker run -d -p 4444:4444 -p 7900:7900 --shm-size="2g" selenium/standalone-chrome:latest</p>
              <p className="mt-1"># 或者手动启动chromedriver</p>
              <p>chromedriver --port=9515 --whitelisted-ips=</p>
            </div>
          </div>
          <ul className="space-y-1">
            <li>• 点击"启动"按钮创建浏览器会话</li>
            <li>• 使用"导航测试"按钮测试页面导航功能</li>
            <li>• 使用"页面状态"按钮获取当前页面信息</li>
            <li>• 使用"截图"按钮测试截图功能</li>
            <li>• 使用"停止"按钮关闭浏览器会话</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default WebDriverTest;