import React, { useState, useEffect } from 'react';
import { Monitor, CheckCircle, XCircle, AlertTriangle, Play, RefreshCw } from 'lucide-react';

interface PlatformInfo {
  os: string;
  arch: string;
  platform: string;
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

interface CompatibilityTest {
  id: string;
  name: string;
  description: string;
  category: 'platform' | 'browser' | 'feature';
  status: 'pending' | 'running' | 'passed' | 'failed' | 'warning';
  result?: string;
  details?: string;
}

const CrossPlatformCompatibilityTest: React.FC = () => {
  const [platformInfo, setPlatformInfo] = useState<PlatformInfo | null>(null);
  const [tests, setTests] = useState<CompatibilityTest[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  // Initialize platform detection
  useEffect(() => {
    detectPlatform();
    initializeTests();
  }, []);

  const detectPlatform = () => {
    const info: PlatformInfo = {
      os: getOperatingSystem(),
      arch: getArchitecture(),
      platform: navigator.platform,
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

    // Try to get hardware info if available
    if ('hardwareConcurrency' in navigator) {
      info.cores = navigator.hardwareConcurrency;
    }

    // Try to get memory info if available (Chrome only)
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      if (memory) {
        info.memory = Math.round(memory.jsHeapSizeLimit / 1024 / 1024);
      }
    }

    setPlatformInfo(info);
  };

  const getOperatingSystem = (): string => {
    const userAgent = navigator.userAgent;
    if (userAgent.includes('Windows')) return 'Windows';
    if (userAgent.includes('Mac')) return 'macOS';
    if (userAgent.includes('Linux')) return 'Linux';
    if (userAgent.includes('Android')) return 'Android';
    if (userAgent.includes('iOS')) return 'iOS';
    return 'Unknown';
  };

  const getArchitecture = (): string => {
    const userAgent = navigator.userAgent;
    if (userAgent.includes('x86_64') || userAgent.includes('Win64')) return 'x64';
    if (userAgent.includes('ARM') || userAgent.includes('arm64')) return 'ARM';
    if (userAgent.includes('x86')) return 'x86';
    return 'Unknown';
  };

  const initializeTests = () => {
    const testSuite: CompatibilityTest[] = [
      // Platform Tests
      {
        id: 'platform-os',
        name: 'Operating System Support',
        description: 'Check if current OS is supported',
        category: 'platform',
        status: 'pending'
      },
      {
        id: 'platform-arch',
        name: 'Architecture Support',
        description: 'Check if current architecture is supported',
        category: 'platform',
        status: 'pending'
      },
      {
        id: 'platform-memory',
        name: 'Memory Requirements',
        description: 'Check if system has sufficient memory',
        category: 'platform',
        status: 'pending'
      },
      {
        id: 'platform-screen',
        name: 'Screen Resolution',
        description: 'Check if screen resolution is adequate',
        category: 'platform',
        status: 'pending'
      },

      // Browser Tests
      {
        id: 'browser-version',
        name: 'Browser Version',
        description: 'Check if browser version is supported',
        category: 'browser',
        status: 'pending'
      },
      {
        id: 'browser-webdriver',
        name: 'WebDriver Support',
        description: 'Check WebDriver API availability',
        category: 'browser',
        status: 'pending'
      },
      {
        id: 'browser-permissions',
        name: 'Browser Permissions',
        description: 'Check required browser permissions',
        category: 'browser',
        status: 'pending'
      },

      // Feature Tests
      {
        id: 'feature-tauri',
        name: 'Tauri API',
        description: 'Check Tauri API availability',
        category: 'feature',
        status: 'pending'
      },
      {
        id: 'feature-ipc',
        name: 'IPC Communication',
        description: 'Test IPC communication with backend',
        category: 'feature',
        status: 'pending'
      },
      {
        id: 'feature-filesystem',
        name: 'File System Access',
        description: 'Test file system operations',
        category: 'feature',
        status: 'pending'
      },
      {
        id: 'feature-network',
        name: 'Network Connectivity',
        description: 'Test network access capabilities',
        category: 'feature',
        status: 'pending'
      }
    ];

    setTests(testSuite);
  };

  const runAllTests = async () => {
    setIsRunning(true);

    for (let i = 0; i < tests.length; i++) {
      const test = tests[i];
      
      // Update test status to running
      setTests(prev => prev.map(t => 
        t.id === test.id ? { ...t, status: 'running' } : t
      ));

      // Run the test
      const result = await runSingleTest(test);
      
      // Update test with result
      setTests(prev => prev.map(t => 
        t.id === test.id ? { ...t, ...result } : t
      ));

      // Small delay between tests
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    setIsRunning(false);
  };

  const runSingleTest = async (test: CompatibilityTest): Promise<Partial<CompatibilityTest>> => {
    try {
      switch (test.id) {
        case 'platform-os':
          return testOperatingSystem();
        case 'platform-arch':
          return testArchitecture();
        case 'platform-memory':
          return testMemoryRequirements();
        case 'platform-screen':
          return testScreenResolution();
        case 'browser-version':
          return testBrowserVersion();
        case 'browser-webdriver':
          return testWebDriverSupport();
        case 'browser-permissions':
          return testBrowserPermissions();
        case 'feature-tauri':
          return testTauriAPI();
        case 'feature-ipc':
          return testIPCCommunication();
        case 'feature-filesystem':
          return testFileSystemAccess();
        case 'feature-network':
          return testNetworkConnectivity();
        default:
          return {
            status: 'failed',
            result: 'Unknown test',
            details: 'Test implementation not found'
          };
      }
    } catch (error) {
      return {
        status: 'failed',
        result: 'Test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  };

  const testOperatingSystem = (): Partial<CompatibilityTest> => {
    if (!platformInfo) {
      return { status: 'failed', result: 'Platform info not available' };
    }

    const supportedOS = ['Windows', 'macOS', 'Linux'];
    const isSupported = supportedOS.includes(platformInfo.os);

    return {
      status: isSupported ? 'passed' : 'failed',
      result: `${platformInfo.os} - ${isSupported ? 'Supported' : 'Not supported'}`,
      details: isSupported 
        ? `${platformInfo.os} is officially supported`
        : `${platformInfo.os} is not in the supported OS list: ${supportedOS.join(', ')}`
    };
  };

  const testArchitecture = (): Partial<CompatibilityTest> => {
    if (!platformInfo) {
      return { status: 'failed', result: 'Platform info not available' };
    }

    const supportedArch = ['x64', 'ARM'];
    const isSupported = supportedArch.includes(platformInfo.arch);

    return {
      status: isSupported ? 'passed' : 'warning',
      result: `${platformInfo.arch} - ${isSupported ? 'Supported' : 'Limited support'}`,
      details: isSupported 
        ? `${platformInfo.arch} architecture is fully supported`
        : `${platformInfo.arch} may have limited support. Recommended: ${supportedArch.join(', ')}`
    };
  };

  const testMemoryRequirements = (): Partial<CompatibilityTest> => {
    if (!platformInfo?.memory) {
      return { 
        status: 'warning', 
        result: 'Memory info not available',
        details: 'Unable to detect system memory. Minimum 4GB recommended.'
      };
    }

    const minMemoryMB = 4096; // 4GB
    const recommendedMemoryMB = 8192; // 8GB
    const hasMinimum = platformInfo.memory >= minMemoryMB;
    const hasRecommended = platformInfo.memory >= recommendedMemoryMB;

    return {
      status: hasMinimum ? (hasRecommended ? 'passed' : 'warning') : 'failed',
      result: `${platformInfo.memory}MB - ${hasMinimum ? (hasRecommended ? 'Excellent' : 'Adequate') : 'Insufficient'}`,
      details: hasMinimum 
        ? (hasRecommended 
          ? `${platformInfo.memory}MB exceeds recommended ${recommendedMemoryMB}MB`
          : `${platformInfo.memory}MB meets minimum ${minMemoryMB}MB but below recommended ${recommendedMemoryMB}MB`)
        : `${platformInfo.memory}MB is below minimum requirement of ${minMemoryMB}MB`
    };
  };

  const testScreenResolution = (): Partial<CompatibilityTest> => {
    if (!platformInfo) {
      return { status: 'failed', result: 'Platform info not available' };
    }

    const minWidth = 1024;
    const minHeight = 768;
    const recommendedWidth = 1920;
    const recommendedHeight = 1080;

    const { width, height } = platformInfo.screen;
    const meetsMinimum = width >= minWidth && height >= minHeight;
    const meetsRecommended = width >= recommendedWidth && height >= recommendedHeight;

    return {
      status: meetsMinimum ? (meetsRecommended ? 'passed' : 'warning') : 'failed',
      result: `${width}x${height} - ${meetsMinimum ? (meetsRecommended ? 'Optimal' : 'Adequate') : 'Too small'}`,
      details: meetsMinimum 
        ? (meetsRecommended 
          ? `Resolution ${width}x${height} is optimal for the application`
          : `Resolution ${width}x${height} is adequate but ${recommendedWidth}x${recommendedHeight} recommended`)
        : `Resolution ${width}x${height} is below minimum ${minWidth}x${minHeight}`
    };
  };

  const testBrowserVersion = (): Partial<CompatibilityTest> => {
    const userAgent = navigator.userAgent;
    let browserInfo = 'Unknown browser';
    let isSupported = false;

    if (userAgent.includes('Chrome')) {
      const match = userAgent.match(/Chrome\/(\d+)/);
      const version = match ? parseInt(match[1]) : 0;
      browserInfo = `Chrome ${version}`;
      isSupported = version >= 86;
    } else if (userAgent.includes('Firefox')) {
      const match = userAgent.match(/Firefox\/(\d+)/);
      const version = match ? parseInt(match[1]) : 0;
      browserInfo = `Firefox ${version}`;
      isSupported = version >= 78;
    } else if (userAgent.includes('Edge')) {
      const match = userAgent.match(/Edg\/(\d+)/);
      const version = match ? parseInt(match[1]) : 0;
      browserInfo = `Edge ${version}`;
      isSupported = version >= 88;
    }

    return {
      status: isSupported ? 'passed' : 'failed',
      result: `${browserInfo} - ${isSupported ? 'Supported' : 'Not supported'}`,
      details: isSupported 
        ? `${browserInfo} meets minimum version requirements`
        : `${browserInfo} does not meet minimum requirements (Chrome 86+, Firefox 78+, Edge 88+)`
    };
  };

  const testWebDriverSupport = (): Partial<CompatibilityTest> => {
    // Check for WebDriver-related APIs
    const hasWebDriver = 'webdriver' in navigator;
    const hasAutomation = (navigator as any).webdriver === true;

    return {
      status: hasWebDriver ? 'passed' : 'warning',
      result: hasWebDriver ? 'WebDriver detected' : 'WebDriver not detected',
      details: hasWebDriver 
        ? (hasAutomation 
          ? 'Browser is running under WebDriver automation'
          : 'WebDriver API is available')
        : 'WebDriver API not detected. This is normal for regular browsing but may affect automation features.'
    };
  };

  const testBrowserPermissions = async (): Promise<Partial<CompatibilityTest>> => {
    const permissions = [];
    
    // Test clipboard permission
    try {
      const clipboardPermission = await navigator.permissions.query({ name: 'clipboard-read' as PermissionName });
      permissions.push(`Clipboard: ${clipboardPermission.state}`);
    } catch {
      permissions.push('Clipboard: Not available');
    }

    // Test notification permission
    if ('Notification' in window) {
      permissions.push(`Notifications: ${Notification.permission}`);
    }

    return {
      status: 'passed',
      result: 'Permissions checked',
      details: permissions.join(', ')
    };
  };

  const testTauriAPI = (): Partial<CompatibilityTest> => {
    const hasTauri = '__TAURI__' in window;
    
    return {
      status: hasTauri ? 'passed' : 'failed',
      result: hasTauri ? 'Tauri API available' : 'Tauri API not found',
      details: hasTauri 
        ? 'Application is running in Tauri environment'
        : 'Application is not running in Tauri environment. Some features may not work.'
    };
  };

  const testIPCCommunication = async (): Promise<Partial<CompatibilityTest>> => {
    try {
      // Try to import Tauri API
      const { invoke } = await import('@tauri-apps/api/core');
      
      // Try a simple IPC call
      await invoke('get_app_version');
      
      return {
        status: 'passed',
        result: 'IPC communication successful',
        details: 'Successfully communicated with Rust backend'
      };
    } catch (error) {
      return {
        status: 'failed',
        result: 'IPC communication failed',
        details: error instanceof Error ? error.message : 'Unknown IPC error'
      };
    }
  };

  const testFileSystemAccess = async (): Promise<Partial<CompatibilityTest>> => {
    try {
      // Try to import file system API
      const { exists } = await import('@tauri-apps/plugin-fs');
      
      // Test if we can check file existence (this should work even if file doesn't exist)
      await exists('test-file-that-does-not-exist.txt');
      
      return {
        status: 'passed',
        result: 'File system access available',
        details: 'File system operations are supported'
      };
    } catch (error) {
      return {
        status: 'failed',
        result: 'File system access failed',
        details: error instanceof Error ? error.message : 'File system API not available'
      };
    }
  };

  const testNetworkConnectivity = async (): Promise<Partial<CompatibilityTest>> => {
    try {
      // Test basic network connectivity
      const response = await fetch('https://httpbin.org/get', {
        method: 'GET',
        mode: 'cors',
        cache: 'no-cache'
      });
      
      if (response.ok) {
        return {
          status: 'passed',
          result: 'Network connectivity confirmed',
          details: 'Successfully made HTTP request to external service'
        };
      } else {
        return {
          status: 'warning',
          result: 'Limited network access',
          details: `HTTP request returned status ${response.status}`
        };
      }
    } catch (error) {
      return {
        status: 'warning',
        result: 'Network test inconclusive',
        details: 'Unable to test external connectivity. Local network may still work.'
      };
    }
  };

  const getStatusIcon = (status: CompatibilityTest['status']) => {
    switch (status) {
      case 'passed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'running':
        return <RefreshCw className="w-5 h-5 text-blue-500 animate-spin" />;
      default:
        return <div className="w-5 h-5 rounded-full bg-gray-300" />;
    }
  };

  const getStatusColor = (status: CompatibilityTest['status']) => {
    switch (status) {
      case 'passed':
        return 'text-green-700 bg-green-50 border-green-200';
      case 'failed':
        return 'text-red-700 bg-red-50 border-red-200';
      case 'warning':
        return 'text-yellow-700 bg-yellow-50 border-yellow-200';
      case 'running':
        return 'text-blue-700 bg-blue-50 border-blue-200';
      default:
        return 'text-gray-700 bg-gray-50 border-gray-200';
    }
  };

  const groupedTests = tests.reduce((acc, test) => {
    if (!acc[test.category]) {
      acc[test.category] = [];
    }
    acc[test.category].push(test);
    return acc;
  }, {} as Record<string, CompatibilityTest[]>);

  const overallStats = {
    total: tests.length,
    passed: tests.filter(t => t.status === 'passed').length,
    failed: tests.filter(t => t.status === 'failed').length,
    warnings: tests.filter(t => t.status === 'warning').length,
    pending: tests.filter(t => t.status === 'pending').length
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Monitor className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Cross-Platform Compatibility Test</h1>
            <p className="text-gray-600">Verify system compatibility and feature support</p>
          </div>
        </div>

        <div className="flex gap-4 mb-6">
          <button
            onClick={runAllTests}
            disabled={isRunning}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isRunning ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            {isRunning ? 'Running Tests...' : 'Run All Tests'}
          </button>

          <div className="flex items-center gap-4 text-sm">
            <span className="text-green-600">✓ {overallStats.passed} Passed</span>
            <span className="text-red-600">✗ {overallStats.failed} Failed</span>
            <span className="text-yellow-600">⚠ {overallStats.warnings} Warnings</span>
            <span className="text-gray-600">○ {overallStats.pending} Pending</span>
          </div>
        </div>
      </div>

      {/* Platform Information */}
      {platformInfo && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Platform Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Operating System</label>
              <p className="text-gray-900">{platformInfo.os}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Architecture</label>
              <p className="text-gray-900">{platformInfo.arch}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Platform</label>
              <p className="text-gray-900">{platformInfo.platform}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Language</label>
              <p className="text-gray-900">{platformInfo.language}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Timezone</label>
              <p className="text-gray-900">{platformInfo.timezone}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Screen Resolution</label>
              <p className="text-gray-900">{platformInfo.screen.width}x{platformInfo.screen.height}</p>
            </div>
            {platformInfo.memory && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Available Memory</label>
                <p className="text-gray-900">{platformInfo.memory}MB</p>
              </div>
            )}
            {platformInfo.cores && (
              <div>
                <label className="block text-sm font-medium text-gray-700">CPU Cores</label>
                <p className="text-gray-900">{platformInfo.cores}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Test Results */}
      <div className="space-y-6">
        {Object.entries(groupedTests).map(([category, categoryTests]) => (
          <div key={category} className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 capitalize">
              {category} Tests
            </h2>
            <div className="space-y-3">
              {categoryTests.map((test) => (
                <div
                  key={test.id}
                  className={`p-4 rounded-lg border ${getStatusColor(test.status)}`}
                >
                  <div className="flex items-start gap-3">
                    {getStatusIcon(test.status)}
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-medium">{test.name}</h3>
                        {test.result && (
                          <span className="text-sm font-medium">{test.result}</span>
                        )}
                      </div>
                      <p className="text-sm opacity-75 mb-2">{test.description}</p>
                      {test.details && (
                        <p className="text-sm opacity-90">{test.details}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CrossPlatformCompatibilityTest;