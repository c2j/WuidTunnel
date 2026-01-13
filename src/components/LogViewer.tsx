import React, { useState, useEffect, useRef } from 'react';
import { 
  Terminal, 
  Download, 
  Trash2, 
  Search, 
  Filter, 
  Play, 
  Pause,
  AlertCircle,
  Info,
  CheckCircle,
  XCircle
} from 'lucide-react';

interface LogEntry {
  id: string;
  timestamp: string;
  level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
  message: string;
  source?: string;
  executionId?: string;
}

interface LogViewerProps {
  executionId?: string;
  autoScroll?: boolean;
  maxLines?: number;
}

const LogViewer: React.FC<LogViewerProps> = ({
  executionId,
  autoScroll = true,
  maxLines = 1000
}) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<LogEntry[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const streamIntervalRef = useRef<number | null>(null);

  // Mock log data for demonstration
  useEffect(() => {
    // Generate some mock logs
    const mockLogs: LogEntry[] = [
      {
        id: '1',
        timestamp: new Date().toISOString(),
        level: 'INFO',
        message: '开始执行测试用例',
        source: 'ExecutorAgent',
        executionId: executionId || 'test-exec-1'
      },
      {
        id: '2',
        timestamp: new Date(Date.now() - 1000).toISOString(),
        level: 'DEBUG',
        message: '初始化WebDriver客户端',
        source: 'BrowserManager',
        executionId: executionId || 'test-exec-1'
      },
      {
        id: '3',
        timestamp: new Date(Date.now() - 2000).toISOString(),
        level: 'INFO',
        message: '浏览器会话已启动: Chrome',
        source: 'BrowserManager',
        executionId: executionId || 'test-exec-1'
      },
      {
        id: '4',
        timestamp: new Date(Date.now() - 3000).toISOString(),
        level: 'DEBUG',
        message: '导航到目标URL: https://example.com',
        source: 'WebDriverClient',
        executionId: executionId || 'test-exec-1'
      },
      {
        id: '5',
        timestamp: new Date(Date.now() - 4000).toISOString(),
        level: 'INFO',
        message: '页面加载完成',
        source: 'ObserverAgent',
        executionId: executionId || 'test-exec-1'
      },
      {
        id: '6',
        timestamp: new Date(Date.now() - 5000).toISOString(),
        level: 'WARN',
        message: '元素定位耗时较长: #login-button',
        source: 'ExecutorAgent',
        executionId: executionId || 'test-exec-1'
      },
      {
        id: '7',
        timestamp: new Date(Date.now() - 6000).toISOString(),
        level: 'ERROR',
        message: '元素未找到: #submit-btn',
        source: 'ExecutorAgent',
        executionId: executionId || 'test-exec-1'
      }
    ];
    
    setLogs(mockLogs);
  }, [executionId]);

  // Filter logs based on search term and level
  useEffect(() => {
    let filtered = logs;

    if (searchTerm) {
      filtered = filtered.filter(log =>
        log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.source?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (levelFilter !== 'all') {
      filtered = filtered.filter(log => log.level === levelFilter);
    }

    setFilteredLogs(filtered);
  }, [logs, searchTerm, levelFilter]);

  // Auto scroll to bottom when new logs arrive
  useEffect(() => {
    if (autoScroll && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [filteredLogs, autoScroll]);

  // Simulate real-time log streaming
  const startStreaming = () => {
    setIsStreaming(true);
    streamIntervalRef.current = setInterval(() => {
      const newLog: LogEntry = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        level: ['DEBUG', 'INFO', 'WARN', 'ERROR'][Math.floor(Math.random() * 4)] as LogEntry['level'],
        message: [
          '执行UI操作: 点击按钮',
          '等待元素出现',
          '验证页面状态',
          '截图已保存',
          '步骤执行完成',
          '检查元素可见性',
          '输入文本到字段',
          '滚动页面到底部'
        ][Math.floor(Math.random() * 8)],
        source: ['ExecutorAgent', 'ObserverAgent', 'BrowserManager', 'WebDriverClient'][Math.floor(Math.random() * 4)],
        executionId: executionId || 'test-exec-1'
      };

      setLogs(prev => {
        const updated = [...prev, newLog];
        return updated.slice(-maxLines); // Keep only the last maxLines entries
      });
    }, 2000);
  };

  const stopStreaming = () => {
    setIsStreaming(false);
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const exportLogs = () => {
    const logText = filteredLogs.map(log => 
      `[${new Date(log.timestamp).toLocaleString()}] ${log.level} [${log.source || 'Unknown'}] ${log.message}`
    ).join('\n');
    
    const blob = new Blob([logText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `execution-logs-${executionId || 'all'}-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'ERROR':
        return <XCircle size={14} className="text-red-500" />;
      case 'WARN':
        return <AlertCircle size={14} className="text-yellow-500" />;
      case 'INFO':
        return <Info size={14} className="text-blue-500" />;
      case 'DEBUG':
        return <CheckCircle size={14} className="text-gray-500" />;
      default:
        return <Info size={14} className="text-gray-500" />;
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'ERROR':
        return 'text-red-600 bg-red-50';
      case 'WARN':
        return 'text-yellow-600 bg-yellow-50';
      case 'INFO':
        return 'text-blue-600 bg-blue-50';
      case 'DEBUG':
        return 'text-gray-600 bg-gray-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamIntervalRef.current) {
        clearInterval(streamIntervalRef.current);
      }
    };
  }, []);

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center space-x-3">
          <Terminal size={20} className="text-gray-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">执行日志</h3>
            {executionId && (
              <p className="text-sm text-gray-600">执行ID: {executionId}</p>
            )}
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {/* Streaming controls */}
          <button
            onClick={isStreaming ? stopStreaming : startStreaming}
            className={`flex items-center px-3 py-1 text-sm rounded transition-colors ${
              isStreaming 
                ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                : 'bg-green-100 text-green-700 hover:bg-green-200'
            }`}
          >
            {isStreaming ? (
              <>
                <Pause size={14} className="mr-1" />
                停止流式
              </>
            ) : (
              <>
                <Play size={14} className="mr-1" />
                开始流式
              </>
            )}
          </button>

          {/* Export logs */}
          <button
            onClick={exportLogs}
            className="flex items-center px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
          >
            <Download size={14} className="mr-1" />
            导出
          </button>

          {/* Clear logs */}
          <button
            onClick={clearLogs}
            className="flex items-center px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
          >
            <Trash2 size={14} className="mr-1" />
            清空
          </button>

          {/* Toggle filters */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center px-3 py-1 text-sm rounded transition-colors ${
              showFilters 
                ? 'bg-primary-100 text-primary-700' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Filter size={14} className="mr-1" />
            筛选
          </button>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="p-4 border-b bg-gray-50">
          <div className="flex items-center space-x-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="搜索日志内容..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
              />
            </div>

            {/* Level filter */}
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
            >
              <option value="all">所有级别</option>
              <option value="DEBUG">DEBUG</option>
              <option value="INFO">INFO</option>
              <option value="WARN">WARN</option>
              <option value="ERROR">ERROR</option>
            </select>
          </div>
        </div>
      )}

      {/* Log content */}
      <div 
        ref={logContainerRef}
        className="h-96 overflow-y-auto bg-gray-900 text-green-400 font-mono text-sm"
      >
        {filteredLogs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <Terminal size={48} className="mx-auto mb-4 opacity-50" />
              <p>暂无日志数据</p>
              {!isStreaming && (
                <button
                  onClick={startStreaming}
                  className="mt-2 text-green-400 hover:text-green-300 underline"
                >
                  开始流式日志
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-1">
            {filteredLogs.map((log) => (
              <div key={log.id} className="flex items-start space-x-3 hover:bg-gray-800 px-2 py-1 rounded">
                <span className="text-gray-500 text-xs whitespace-nowrap">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded font-medium ${getLevelColor(log.level)}`}>
                  {log.level}
                </span>
                {log.source && (
                  <span className="text-blue-400 text-xs">
                    [{log.source}]
                  </span>
                )}
                <span className="text-green-400 flex-1">
                  {log.message}
                </span>
              </div>
            ))}
            
            {/* Streaming indicator */}
            {isStreaming && (
              <div className="flex items-center space-x-2 text-yellow-400 px-2 py-1">
                <div className="animate-pulse w-2 h-2 bg-yellow-400 rounded-full"></div>
                <span className="text-xs">实时流式日志中...</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer with stats */}
      <div className="flex items-center justify-between p-3 border-t bg-gray-50 text-sm text-gray-600">
        <div className="flex items-center space-x-4">
          <span>总计: {logs.length} 条</span>
          <span>显示: {filteredLogs.length} 条</span>
          {isStreaming && (
            <span className="flex items-center text-green-600">
              <div className="animate-pulse w-2 h-2 bg-green-500 rounded-full mr-1"></div>
              实时更新
            </span>
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            {['ERROR', 'WARN', 'INFO', 'DEBUG'].map(level => {
              const count = logs.filter(log => log.level === level).length;
              return count > 0 ? (
                <span key={level} className="flex items-center space-x-1">
                  {getLevelIcon(level)}
                  <span className="text-xs">{count}</span>
                </span>
              ) : null;
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogViewer;