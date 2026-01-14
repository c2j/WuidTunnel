import React, { useState, useEffect, useRef } from 'react';
import { 
  Monitor, 
  Camera, 
  Download, 
  RefreshCw, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  Maximize2,
  Minimize2,
  AlertCircle
} from 'lucide-react';

interface Screenshot {
  id: string;
  timestamp: string;
  url: string;
  title: string;
  executionId?: string;
  stepIndex?: number;
}

interface BrowserPreviewProps {
  executionId?: string;
  autoCapture?: boolean;
  captureInterval?: number;
}

const BrowserPreview: React.FC<BrowserPreviewProps> = ({
  executionId,
  autoCapture = false,
  captureInterval = 5000
}) => {
  const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
  const [currentScreenshot, setCurrentScreenshot] = useState<Screenshot | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [autoMode, setAutoMode] = useState(autoCapture);
  const [zoom, setZoom] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const captureIntervalRef = useRef<number | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Mock screenshot data for demonstration
  useEffect(() => {
    const mockScreenshots: Screenshot[] = [
      {
        id: '1',
        timestamp: new Date().toISOString(),
        url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjNmNGY2Ii8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzM3NDE1MSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuekuuS+i+aIquWbvjwvdGV4dD4KPC9zdmc+',
        title: '登录页面',
        executionId: executionId || 'test-exec-1',
        stepIndex: 1
      },
      {
        id: '2',
        timestamp: new Date(Date.now() - 30000).toISOString(),
        url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZWZmNmZmIi8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzM3NDE1MSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuS4u+mhtemdojwvdGV4dD4KPC9zdmc+',
        title: '主页面',
        executionId: executionId || 'test-exec-1',
        stepIndex: 2
      },
      {
        id: '3',
        timestamp: new Date(Date.now() - 60000).toISOString(),
        url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBmZGY0Ii8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzM3NDE1MSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuaIkOWKn+mhtemdojwvdGV4dD4KPC9zdmc+',
        title: '成功页面',
        executionId: executionId || 'test-exec-1',
        stepIndex: 3
      }
    ];
    
    setScreenshots(mockScreenshots);
    setCurrentScreenshot(mockScreenshots[0]);
  }, [executionId]);

  // Auto capture functionality
  useEffect(() => {
    if (autoMode && !captureIntervalRef.current) {
      startAutoCapture();
    } else if (!autoMode && captureIntervalRef.current) {
      stopAutoCapture();
    }

    return () => {
      if (captureIntervalRef.current) {
        clearInterval(captureIntervalRef.current);
      }
    };
  }, [autoMode, captureInterval]);

  const startAutoCapture = () => {
    captureIntervalRef.current = setInterval(() => {
      captureScreenshot();
    }, captureInterval);
  };

  const stopAutoCapture = () => {
    if (captureIntervalRef.current) {
      clearInterval(captureIntervalRef.current);
      captureIntervalRef.current = null;
    }
  };

  const captureScreenshot = async () => {
    if (isCapturing) return;
    
    setIsCapturing(true);
    setError(null);
    
    try {
      // In a real implementation, this would call the IPC to capture a screenshot
      // const result = await ipcProvider.captureScreenshot(executionId);
      
      // Mock screenshot capture
      const newScreenshot: Screenshot = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        url: `data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjlmYWZiIi8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzM3NDE1MSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuaWsOaIquWbvjwvdGV4dD4KPC9zdmc+`,
        title: `截图 ${new Date().toLocaleTimeString()}`,
        executionId: executionId || 'test-exec-1',
        stepIndex: screenshots.length + 1
      };
      
      setScreenshots(prev => [newScreenshot, ...prev]);
      setCurrentScreenshot(newScreenshot);
    } catch (err) {
      setError('截图失败: ' + (err as Error).message);
    } finally {
      setIsCapturing(false);
    }
  };

  const downloadScreenshot = (screenshot: Screenshot) => {
    const link = document.createElement('a');
    link.href = screenshot.url;
    link.download = `screenshot-${screenshot.id}-${new Date(screenshot.timestamp).toISOString().split('T')[0]}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 25, 200));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 25, 25));
  };

  const resetZoom = () => {
    setZoom(100);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const toggleAutoMode = () => {
    setAutoMode(!autoMode);
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${isFullscreen ? 'fixed inset-4 z-50' : ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center space-x-3">
          <Monitor size={20} className="text-gray-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">浏览器预览</h3>
            {executionId && (
              <p className="text-sm text-gray-600">执行ID: {executionId}</p>
            )}
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {/* Auto capture toggle */}
          <button
            onClick={toggleAutoMode}
            className={`flex items-center px-3 py-1 text-sm rounded transition-colors ${
              autoMode 
                ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <RefreshCw size={14} className={`mr-1 ${autoMode ? 'animate-spin' : ''}`} />
            自动截图
          </button>

          {/* Manual capture */}
          <button
            onClick={captureScreenshot}
            disabled={isCapturing}
            className="flex items-center px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors disabled:opacity-50"
          >
            <Camera size={14} className="mr-1" />
            {isCapturing ? '截图中...' : '手动截图'}
          </button>

          {/* Zoom controls */}
          <div className="flex items-center space-x-1 border rounded">
            <button
              onClick={handleZoomOut}
              className="p-1 hover:bg-gray-100 transition-colors"
              disabled={zoom <= 25}
            >
              <ZoomOut size={14} />
            </button>
            <span className="px-2 text-sm font-medium min-w-12 text-center">{zoom}%</span>
            <button
              onClick={handleZoomIn}
              className="p-1 hover:bg-gray-100 transition-colors"
              disabled={zoom >= 200}
            >
              <ZoomIn size={14} />
            </button>
            <button
              onClick={resetZoom}
              className="p-1 hover:bg-gray-100 transition-colors border-l"
            >
              <RotateCcw size={14} />
            </button>
          </div>

          {/* Fullscreen toggle */}
          <button
            onClick={toggleFullscreen}
            className="flex items-center px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      <div className="flex h-96">
        {/* Screenshot list */}
        <div className="w-64 border-r bg-gray-50 overflow-y-auto">
          <div className="p-3 border-b">
            <h4 className="font-medium text-gray-900">截图历史</h4>
            <p className="text-sm text-gray-600">{screenshots.length} 张截图</p>
          </div>
          
          <div className="space-y-1 p-2">
            {screenshots.map((screenshot) => (
              <div
                key={screenshot.id}
                onClick={() => setCurrentScreenshot(screenshot)}
                className={`p-3 rounded cursor-pointer transition-colors ${
                  currentScreenshot?.id === screenshot.id
                    ? 'bg-primary-100 border border-primary-300'
                    : 'bg-white border border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-900 truncate">
                    {screenshot.title}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadScreenshot(screenshot);
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <Download size={14} />
                  </button>
                </div>
                
                <div className="text-xs text-gray-500 space-y-1">
                  <div>{new Date(screenshot.timestamp).toLocaleString()}</div>
                  {screenshot.stepIndex && (
                    <div>步骤 {screenshot.stepIndex}</div>
                  )}
                </div>
                
                {/* Thumbnail */}
                <div className="mt-2 border rounded overflow-hidden">
                  <img
                    src={screenshot.url}
                    alt={screenshot.title}
                    className="w-full h-16 object-cover"
                  />
                </div>
              </div>
            ))}
            
            {screenshots.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Camera size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">暂无截图</p>
                <button
                  onClick={captureScreenshot}
                  className="mt-2 text-blue-600 hover:text-blue-800 text-sm underline"
                >
                  立即截图
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Main preview area */}
        <div className="flex-1 flex flex-col">
          {error && (
            <div className="bg-red-50 border-l-4 border-red-400 p-4">
              <div className="flex">
                <AlertCircle className="h-5 w-5 text-red-400" />
                <div className="ml-3">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          )}
          
          {currentScreenshot ? (
            <div className="flex-1 overflow-auto bg-gray-100 p-4">
              <div 
                ref={previewRef}
                className="mx-auto bg-white shadow-lg rounded-lg overflow-hidden"
                style={{ 
                  width: `${(800 * zoom) / 100}px`,
                  maxWidth: 'none'
                }}
              >
                <img
                  src={currentScreenshot.url}
                  alt={currentScreenshot.title}
                  className="w-full h-auto"
                  style={{ imageRendering: zoom > 100 ? 'pixelated' : 'auto' }}
                />
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-100">
              <div className="text-center text-gray-500">
                <Monitor size={64} className="mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">暂无预览</h3>
                <p className="text-sm mb-4">请选择一个截图或开始新的截图</p>
                <button
                  onClick={captureScreenshot}
                  disabled={isCapturing}
                  className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors disabled:opacity-50"
                >
                  <Camera size={16} className="mr-2" />
                  {isCapturing ? '截图中...' : '开始截图'}
                </button>
              </div>
            </div>
          )}

          {/* Preview info bar */}
          {currentScreenshot && (
            <div className="border-t bg-gray-50 px-4 py-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-4">
                  <span className="font-medium">{currentScreenshot.title}</span>
                  <span className="text-gray-600">
                    {new Date(currentScreenshot.timestamp).toLocaleString()}
                  </span>
                  {currentScreenshot.stepIndex && (
                    <span className="text-gray-600">步骤 {currentScreenshot.stepIndex}</span>
                  )}
                </div>
                
                <div className="flex items-center space-x-2">
                  <span className="text-gray-600">缩放: {zoom}%</span>
                  <button
                    onClick={() => downloadScreenshot(currentScreenshot)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    下载
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BrowserPreview;