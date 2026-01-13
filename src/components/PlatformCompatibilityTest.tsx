import React, { useState, useEffect } from 'react';
import { useAppState } from '../context/AppStateContext';
import { 
  Monitor, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Info, 
  Laptop,
  RefreshCw
} from 'lucide-react';

interface PlatformInfo {
  platform: string;
  arch: string;
  userAgent: string;
  language: string;
  timezone: string;
  screen: {
    width: number;
    height: number;
    colorDepth: number;
    pixelRatio: number;
  };
  memory?: number;
  cores?: number;
}

interface CompatibilityCheck {
  id: string;
  name: string;
  description: string;
  status: 'checking' | 'passed' | 'failed' | 'warning';
  result?: string;
  recommendation?: string;
}

const PlatformCompatibilityTest: React.FC = () => {
  const { ipcProvider } = useAppState();
  const [platformInfo, setPlatformInfo] = useState<PlatformInfo | null>(null);
  const [checks, setChecks] = useState<CompatibilityCheck[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [overallStatus, setOverallStatus] = useState<'unknown' | 'compatible' | 'partial' | 'incompatible'>('unknown');

  useEffect(() => {
    detectPlatform();
    initializeChecks();
  }, []);

  const detectPlatform = () => {
    const info: PlatformInfo = {
      platform: navigator.platform,
      arch: (navigator as any).userAgentData?.platform || 'unknown',
      userAgent: navigator.userAgent,
      language: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      screen: {
        width: screen.width,
        height: screen.height,
        colorDepth: screen.colorDepth,
        pixelRatio: window.devicePixelRatio
      }
    };

    // Try to get additional system info
    if ('hardwareConcurrency' in navigator) {
      info.cores = navigator.hardwareConcurrency;
    }

    if ('deviceMemory' in navigator) {
      info.memory = (navigator as any).deviceMemory;
    }

    setPlatformInfo(info);
  };

  const initializeChecks = () => {
    const initialChecks: CompatibilityCheck[] = [
      {
        id: 'os-support',
        name: '操作系统支持',
        description: '检查当前操作系统是否受支持',
        status: 'checking'
      },
      {
        id: 'browser-support',
        name: '浏览器兼容性',
        description: '检查浏览器版本和功能支持',
        status: 'checking'
      },
      {
        id: 'webdriver-support',
        name: 'WebDriver支持',
        description: '检查WebDriver可用性',
        status: 'checking'
      },
      {
        id: 'screen-resolution',
        name: '屏幕分辨率',
        description: '检查屏幕分辨率是否适合测试',
        status: 'checking'
      },
      {
        id: 'memory-check',
        name: '内存检查',
        description: '检查可用内存是否足够',
        status: 'checking'
      },
      {
        id: 'network-connectivity',
        name: '网络连接',
        description: '检查网络连接状态',
        status: 'checking'
      },
      {
        id: 'file-system-access',
        name: '文件系统访问',
        description: '检查文件读写权限',
        status: 'checking'
      },
      {
        id: 'tauri-features',
        name: 'Tauri功能',
        description: '检查Tauri特定功能可用性',
        status: 'checking'
      }
    ];

    setChecks(initialChecks);
  };

  const runCompatibilityChecks = async () => {
    if (isRunning) return;
    
    setIsRunning(true);
    
    // Reset all checks
    setChecks(prev => prev.map(check => ({ ...check, status: 'checking', result: undefined, recommendation: undefined })));

    try {
      // Check OS Support
      await checkOSSupport();
      
      // Check Browser Support
      await checkBrowserSupport();
      
      // Check WebDriver Support
      await checkWebDriverSupport();
      
      // Check Screen Resolution
      await checkScreenResolution();
      
      // Check Memory
      await checkMemory();
      
      // Check Network Connectivity
      await checkNetworkConnectivity();
      
      // Check File System Access
      await checkFileSystemAccess();
      
      // Check Tauri Features
      await checkTauriFeatures();
      
      // Calculate overall status
      calculateOverallStatus();
      
    } catch (error) {
      console.error('Compatibility check failed:', error);
    } finally {
      setIsRunning(false);
    }
  };

  const updateCheck = (id: string, updates: Partial<CompatibilityCheck>) => {
    setChecks(prev => prev.map(check => 
      check.id === id ? { ...check, ...updates } : check
    ));
  };

  const checkOSSupport = async () => {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const platform = navigator.platform.toLowerCase();
    const userAgent = navigator.userAgent.toLowerCase();
    
    let status: CompatibilityCheck['status'] = 'passed';
    let result = '';
    let recommendation = '';
    
    if (platform.includes('win') || userAgent.includes('windows')) {
      result = '检测到 Windows 系统';
      if (userAgent.includes('windows nt 10') || userAgent.includes('windows nt 11')) {
        status = 'passed';
        result += ' - 完全支持';
      } else {
        status = 'warning';
        result += ' - 建议使用 Windows 10 或更高版本';
        recommendation = '升级到 Windows 10 或 Windows 11 以获得最佳体验';
      }
    } else if (platform.includes('mac') || userAgent.includes('mac')) {
      result = '检测到 macOS 系统 - 完全支持';
      status = 'passed';
    } else if (platform.includes('linux') || userAgent.includes('linux')) {
      result = '检测到 Linux 系统 - 完全支持';
      status = 'passed';
    } else {
      result = '未知操作系统';
      status = 'warning';
      recommendation = '请确认您的操作系统受支持';
    }
    
    updateCheck('os-support', { status, result, recommendation });
  };

  const checkBrowserSupport = async () => {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const userAgent = navigator.userAgent;
    let status: CompatibilityCheck['status'] = 'passed';
    let result = '';
    let recommendation = '';
    
    // Check for modern browser features
    const hasWebGL = !!document.createElement('canvas').getContext('webgl');
    const hasLocalStorage = typeof Storage !== 'undefined';
    const hasWebWorkers = typeof Worker !== 'undefined';
    const hasWebAssembly = typeof WebAssembly !== 'undefined';
    
    if (userAgent.includes('Chrome')) {
      const chromeMatch = userAgent.match(/Chrome\/(\d+)/);
      const version = chromeMatch ? parseInt(chromeMatch[1]) : 0;
      
      if (version >= 86) {
        result = `Chrome ${version} - 完全支持`;
        status = 'passed';
      } else {
        result = `Chrome ${version} - 版本过低`;
        status = 'warning';
        recommendation = '建议升级到 Chrome 86 或更高版本';
      }
    } else if (userAgent.includes('Firefox')) {
      const firefoxMatch = userAgent.match(/Firefox\/(\d+)/);
      const version = firefoxMatch ? parseInt(firefoxMatch[1]) : 0;
      
      if (version >= 78) {
        result = `Firefox ${version} - 完全支持`;
        status = 'passed';
      } else {
        result = `Firefox ${version} - 版本过低`;
        status = 'warning';
        recommendation = '建议升级到 Firefox 78 或更高版本';
      }
    } else if (userAgent.includes('Edge')) {
      result = 'Microsoft Edge - 支持';
      status = 'passed';
    } else {
      result = '未知浏览器';
      status = 'warning';
      recommendation = '建议使用 Chrome、Firefox 或 Edge 浏览器';
    }
    
    // Check required features
    if (!hasWebGL || !hasLocalStorage || !hasWebWorkers || !hasWebAssembly) {
      status = 'failed';
      result += ' - 缺少必要功能';
      recommendation = '浏览器缺少必要的现代功能支持';
    }
    
    updateCheck('browser-support', { status, result, recommendation });
  };

  const checkWebDriverSupport = async () => {
    await new Promise(resolve => setTimeout(resolve, 800));
    
    try {
      // Try to get available browsers from backend
      const browsers = await ipcProvider.getAvailableBrowsers();
      
      if (browsers.length > 0) {
        const availableBrowsers = browsers.filter(b => b.available);
        if (availableBrowsers.length > 0) {
          updateCheck('webdriver-support', {
            status: 'passed',
            result: `发现 ${availableBrowsers.length} 个可用浏览器: ${availableBrowsers.map(b => b.browser_type).join(', ')}`,
          });
        } else {
          updateCheck('webdriver-support', {
            status: 'failed',
            result: '未发现可用的浏览器',
            recommendation: '请安装 Chrome、Firefox 或 Edge 浏览器'
          });
        }
      } else {
        updateCheck('webdriver-support', {
          status: 'warning',
          result: '无法检测浏览器可用性',
          recommendation: '请确保已安装支持的浏览器'
        });
      }
    } catch (error) {
      updateCheck('webdriver-support', {
        status: 'failed',
        result: 'WebDriver检查失败',
        recommendation: '请检查后端服务是否正常运行'
      });
    }
  };

  const checkScreenResolution = async () => {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const { width, height } = platformInfo?.screen || { width: 0, height: 0 };
    let status: CompatibilityCheck['status'] = 'passed';
    let result = `屏幕分辨率: ${width}x${height}`;
    let recommendation = '';
    
    if (width < 1024 || height < 768) {
      status = 'warning';
      result += ' - 分辨率较低';
      recommendation = '建议使用至少 1024x768 的分辨率以获得最佳体验';
    } else if (width >= 1920 && height >= 1080) {
      result += ' - 高分辨率，体验优秀';
    } else {
      result += ' - 分辨率适中';
    }
    
    updateCheck('screen-resolution', { status, result, recommendation });
  };

  const checkMemory = async () => {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const memory = platformInfo?.memory;
    let status: CompatibilityCheck['status'] = 'passed';
    let result = '';
    let recommendation = '';
    
    if (memory) {
      result = `可用内存: ${memory} GB`;
      if (memory < 4) {
        status = 'warning';
        result += ' - 内存较低';
        recommendation = '建议至少 4GB 内存以确保流畅运行';
      } else if (memory >= 8) {
        result += ' - 内存充足';
      } else {
        result += ' - 内存适中';
      }
    } else {
      result = '无法检测内存信息';
      status = 'warning';
      recommendation = '请确保有足够的可用内存';
    }
    
    updateCheck('memory-check', { status, result, recommendation });
  };

  const checkNetworkConnectivity = async () => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    try {
      // Simple connectivity check
      const online = navigator.onLine;
      
      if (online) {
        // Try to make a simple request to test actual connectivity
        const response = await fetch('https://httpbin.org/get', { 
          method: 'GET',
          mode: 'cors',
          cache: 'no-cache'
        });
        
        if (response.ok) {
          updateCheck('network-connectivity', {
            status: 'passed',
            result: '网络连接正常'
          });
        } else {
          updateCheck('network-connectivity', {
            status: 'warning',
            result: '网络连接不稳定',
            recommendation: '请检查网络连接质量'
          });
        }
      } else {
        updateCheck('network-connectivity', {
          status: 'failed',
          result: '无网络连接',
          recommendation: '请检查网络连接'
        });
      }
    } catch (error) {
      updateCheck('network-connectivity', {
        status: 'warning',
        result: '网络连接测试失败',
        recommendation: '可能存在网络限制或防火墙问题'
      });
    }
  };

  const checkFileSystemAccess = async () => {
    await new Promise(resolve => setTimeout(resolve, 400));
    
    try {
      // Test localStorage access
      const testKey = 'wuid-tunnel-test';
      localStorage.setItem(testKey, 'test');
      const retrieved = localStorage.getItem(testKey);
      localStorage.removeItem(testKey);
      
      if (retrieved === 'test') {
        updateCheck('file-system-access', {
          status: 'passed',
          result: '本地存储访问正常'
        });
      } else {
        updateCheck('file-system-access', {
          status: 'failed',
          result: '本地存储访问失败',
          recommendation: '请检查浏览器设置和隐私模式'
        });
      }
    } catch (error) {
      updateCheck('file-system-access', {
        status: 'failed',
        result: '文件系统访问被阻止',
        recommendation: '请检查浏览器安全设置'
      });
    }
  };

  const checkTauriFeatures = async () => {
    await new Promise(resolve => setTimeout(resolve, 600));
    
    try {
      // Check if running in Tauri environment
      const isTauri = typeof window !== 'undefined' && (window as any).__TAURI__;
      
      if (isTauri) {
        // Try to call a simple Tauri command
        const systemInfo = await ipcProvider.getSystemInfo();
        
        updateCheck('tauri-features', {
          status: 'passed',
          result: `Tauri环境正常 - 平台: ${systemInfo.platform || 'unknown'}`
        });
      } else {
        updateCheck('tauri-features', {
          status: 'warning',
          result: '运行在Web环境中',
          recommendation: '某些功能可能受限，建议使用桌面应用'
        });
      }
    } catch (error) {
      updateCheck('tauri-features', {
        status: 'failed',
        result: 'Tauri功能检查失败',
        recommendation: '请检查应用是否正确安装'
      });
    }
  };

  const calculateOverallStatus = () => {
    setChecks(current => {
      const passedCount = current.filter(c => c.status === 'passed').length;
      const failedCount = current.filter(c => c.status === 'failed').length;
      const warningCount = current.filter(c => c.status === 'warning').length;
      
      let status: typeof overallStatus;
      
      if (failedCount > 0) {
        status = 'incompatible';
      } else if (warningCount > 0) {
        status = 'partial';
      } else if (passedCount === current.length) {
        status = 'compatible';
      } else {
        status = 'unknown';
      }
      
      setOverallStatus(status);
      return current;
    });
  };

  const getStatusIcon = (status: CompatibilityCheck['status']) => {
    switch (status) {
      case 'checking':
        return <RefreshCw className="animate-spin text-blue-500" size={20} />;
      case 'passed':
        return <CheckCircle className="text-green-500" size={20} />;
      case 'failed':
        return <XCircle className="text-red-500" size={20} />;
      case 'warning':
        return <AlertTriangle className="text-yellow-500" size={20} />;
      default:
        return <Info className="text-gray-400" size={20} />;
    }
  };

  const getOverallStatusColor = () => {
    switch (overallStatus) {
      case 'compatible':
        return 'border-green-200 bg-green-50 text-green-800';
      case 'partial':
        return 'border-yellow-200 bg-yellow-50 text-yellow-800';
      case 'incompatible':
        return 'border-red-200 bg-red-50 text-red-800';
      default:
        return 'border-gray-200 bg-gray-50 text-gray-800';
    }
  };

  const getOverallStatusText = () => {
    switch (overallStatus) {
      case 'compatible':
        return '完全兼容';
      case 'partial':
        return '部分兼容';
      case 'incompatible':
        return '不兼容';
      default:
        return '未知';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Monitor size={24} className="text-primary-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">跨平台兼容性检查</h1>
            <p className="text-gray-600 mt-1">检查当前环境对WuidTunnel的兼容性</p>
          </div>
        </div>
        
        <button
          onClick={runCompatibilityChecks}
          disabled={isRunning}
          className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw size={16} className={`mr-2 ${isRunning ? 'animate-spin' : ''}`} />
          {isRunning ? '检查中...' : '开始检查'}
        </button>
      </div>

      {/* Overall Status */}
      {overallStatus !== 'unknown' && (
        <div className={`border rounded-lg p-4 ${getOverallStatusColor()}`}>
          <div className="flex items-center space-x-3">
            <Laptop size={24} />
            <div>
              <h3 className="font-semibold">总体兼容性: {getOverallStatusText()}</h3>
              <p className="text-sm mt-1">
                {overallStatus === 'compatible' && '您的环境完全支持WuidTunnel的所有功能'}
                {overallStatus === 'partial' && '您的环境基本支持WuidTunnel，但某些功能可能受限'}
                {overallStatus === 'incompatible' && '您的环境存在兼容性问题，可能影响正常使用'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Platform Information */}
      {platformInfo && (
        <div className="bg-white rounded-lg border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">平台信息</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-gray-600">操作系统</div>
              <div className="font-medium">{platformInfo.platform}</div>
            </div>
            
            <div>
              <div className="text-sm text-gray-600">用户代理</div>
              <div className="font-medium text-xs truncate" title={platformInfo.userAgent}>
                {platformInfo.userAgent}
              </div>
            </div>
            
            <div>
              <div className="text-sm text-gray-600">语言</div>
              <div className="font-medium">{platformInfo.language}</div>
            </div>
            
            <div>
              <div className="text-sm text-gray-600">时区</div>
              <div className="font-medium">{platformInfo.timezone}</div>
            </div>
            
            <div>
              <div className="text-sm text-gray-600">屏幕分辨率</div>
              <div className="font-medium">
                {platformInfo.screen.width}x{platformInfo.screen.height}
              </div>
            </div>
            
            <div>
              <div className="text-sm text-gray-600">像素比</div>
              <div className="font-medium">{platformInfo.screen.pixelRatio}x</div>
            </div>
            
            {platformInfo.cores && (
              <div>
                <div className="text-sm text-gray-600">CPU核心数</div>
                <div className="font-medium">{platformInfo.cores}</div>
              </div>
            )}
            
            {platformInfo.memory && (
              <div>
                <div className="text-sm text-gray-600">内存</div>
                <div className="font-medium">{platformInfo.memory} GB</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Compatibility Checks */}
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">兼容性检查</h3>
        
        <div className="space-y-4">
          {checks.map((check) => (
            <div key={check.id} className="border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(check.status)}
                  <div>
                    <div className="font-medium text-gray-900">{check.name}</div>
                    <div className="text-sm text-gray-600">{check.description}</div>
                  </div>
                </div>
                
                <div className="text-right">
                  {check.status === 'checking' && (
                    <div className="text-sm text-blue-600">检查中...</div>
                  )}
                </div>
              </div>
              
              {check.result && (
                <div className="mt-3 text-sm text-gray-700">
                  <strong>结果:</strong> {check.result}
                </div>
              )}
              
              {check.recommendation && (
                <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                  <strong>建议:</strong> {check.recommendation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      {overallStatus !== 'unknown' && overallStatus !== 'compatible' && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-start space-x-3">
            <Info className="text-blue-500 mt-0.5" size={20} />
            <div>
              <h4 className="font-medium text-blue-900 mb-2">优化建议</h4>
              <div className="text-sm text-blue-800 space-y-2">
                {overallStatus === 'partial' && (
                  <ul className="list-disc list-inside space-y-1">
                    <li>解决上述警告项目以获得最佳体验</li>
                    <li>确保浏览器版本为最新</li>
                    <li>检查网络连接稳定性</li>
                    <li>考虑升级硬件配置</li>
                  </ul>
                )}
                {overallStatus === 'incompatible' && (
                  <ul className="list-disc list-inside space-y-1">
                    <li>必须解决失败的检查项目才能正常使用</li>
                    <li>升级操作系统和浏览器到支持的版本</li>
                    <li>检查网络和安全设置</li>
                    <li>联系技术支持获取帮助</li>
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlatformCompatibilityTest;