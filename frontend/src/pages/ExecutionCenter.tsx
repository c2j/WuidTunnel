import React, { useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { LogEntry, TestStatus } from '../types';
import { mockLogs } from '../services/mockService';
import { Play, Activity, Terminal } from 'lucide-react';

export const ExecutionCenter: React.FC = () => {
  const { state } = useAppState();
  const [isExecuting, setIsExecuting] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [progress, setProgress] = useState(0);
  
  const handleStart = () => {
    setIsExecuting(true);
    setProgress(0);
    setLogs(mockLogs);
  };
  
  const handleStop = () => {
    setIsExecuting(false);
    const stopLog: LogEntry = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleTimeString(),
      level: 'ERROR',
      message: '用户停止执行',
      details: {
        stackTrace: 'Execution interrupted by user',
        params: { userId: 'admin', reason: 'manual_stop' }
      }
    };
    setLogs(prev => [...prev, stopLog]);
  };
  
  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col bg-gray-900 rounded-xl border border-gray-700 shadow-2xl overflow-hidden">
      <div className="px-6 py-4 bg-gray-800 border-b border-gray-700">
        <h1 className="text-2xl font-bold text-gray-100">执行中心</h1>
        <p className="text-gray-400">管理和监控测试执行</p>
      </div>
      
      <div className="flex-1 p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-100 mb-4">
              {isExecuting ? (
                <div className="flex items-center space-x-3">
                  <Activity className="animate-spin text-blue-400" size={24} />
                  <span>执行中...</span>
                </div>
              ) : (
                <div className="text-gray-300">准备就绪</div>
              )}
            </h2>
            
            <div className="mb-6">
              <div className="w-full bg-gray-700 rounded-full h-2 mb-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <div className="text-center text-gray-300 text-sm">{progress.toFixed(0)}%</div>
            </div>
            
            <div className="flex justify-center gap-4">
              {!isExecuting ? (
                <button
                  onClick={handleStart}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Play size={18} className="mr-2" />
                  开始执行
                </button>
              ) : (
                <button
                  onClick={handleStop}
                  className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Terminal size={18} className="mr-2" />
                  停止执行
                </button>
              )}
            </div>
          </div>
          
          <div className="bg-gray-800 rounded-lg p-6 max-h-96 overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-100 mb-4">执行日志</h3>
            {logs.length === 0 ? (
              <p className="text-gray-400 text-center py-8">暂无日志</p>
            ) : (
              <div className="space-y-2">
                {logs.map((log, index) => (
                  <div
                    key={log.id}
                    className={`p-3 rounded ${
                      log.level === 'INFO' ? 'bg-blue-900/50' :
                      log.level === 'WARN' ? 'bg-yellow-900/50' :
                      log.level === 'ERROR' ? 'bg-red-900/50' :
                      'bg-gray-700/50'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className={`text-xs font-mono px-2 py-1 rounded ${
                        log.level === 'INFO' ? 'bg-green-900' :
                        log.level === 'WARN' ? 'bg-yellow-900' :
                        log.level === 'ERROR' ? 'bg-red-900' :
                        'bg-gray-700'
                      }`}>
                        {log.level}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm text-gray-300 mb-1">{log.message}</div>
                        {log.details && (
                          <div className="text-xs text-gray-500 font-mono bg-gray-800/50 p-2 rounded">
                            {JSON.stringify(log.details, null, 2)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExecutionCenter;

