import React, { useState, useEffect } from 'react';
import { Globe, CheckCircle, XCircle, AlertTriangle, Play, RefreshCw } from 'lucide-react';

interface BrowserInfo {
  name: string;
  version: string;
  engine: string;
  userAgent: string;
  features: {
    webdriver: boolean;
    automation: boolean;
    localStorage: boolean;
    sessionStorage: boolean;
    indexedDB: boolean;
    webWorkers: boolean;
    serviceWorkers: boolean;
    webGL: boolean;
    canvas: boolean;
    geolocation: boolean;
    notifications: boolean;
    clipboard: boolean;
  };
}

interface BrowserTest {
  id: string;
  name: string;
  description: string;
  category: 'version' | 'webdriver' | 'features' | 'performance';
  status: 'pending' | 'running' | 'passed' | 'failed' | 'warning';
  result?: string;
  details?: string;
  requirement?: string;
}

const BrowserCompatibilityTest: React.FC = () => {
  const [browserInfo, setBrowserInfo] = useState<BrowserInfo | null>(null);
  const [tests, setTests] = useState<BrowserTest[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    detectBrowser();
    initializeTests();
  }, []);

  const detectBrowser = () => {
    const userAgent = navigator.userAgent;
    const info: BrowserInfo = {
      name: getBrowserName(userAgent),
      version: getBrowserVersion(userAgent),
      engine: getBrowserEngine(userAgent),
      userAgent,
      features: {
        webdriver: 'webdriver' in navigator,
        automation: (navigator as any).webdriver === true,
        localStorage: typeof Storage !== 'undefined' && !!window.localStorage,
        sessionStorage: typeof Storage !== 'undefined' && !!window.sessionStorage,
        indexedDB: 'indexedDB' in window,
        webWorkers: typeof Worker !== 'undefined',
        serviceWorkers: 'serviceWorker' in navigator,
        webGL: isWebGLSupported(),
        canvas: isCanvasSupported(),
        geolocation: 'geolocation' in navigator,
        notifications: 'Notification' in window,
        clipboard: 'clipboard' in navigator
      }
    };

    setBrowserInfo(info);
  };

  const getBrowserName = (userAgent: string): string => {
    if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Edg')) return 'Edge';
    if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return 'Safari';
    if (userAgent.includes('Opera')) return 'Opera';
    return 'Unknown';
  };

  const getBrowserVersion = (userAgent: string): string => {
    let match;
    if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
      match = userAgent.match(/Chrome\/(\d+\.\d+)/);
    } else if (userAgent.includes('Firefox')) {
      match = userAgent.match(/Firefox\/(\d+\.\d+)/);
    } else if (userAgent.includes('Edg')) {
      match = userAgent.match(/Edg\/(\d+\.\d+)/);
    } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
      match = userAgent.match(/Version\/(\d+\.\d+)/);
    } else if (userAgent.includes('Opera')) {
      match = userAgent.match(/Opera\/(\d+\.\d+)/);
    }
    return match ? match[1] : 'Unknown';
  };

  const getBrowserEngine = (userAgent: string): string => {
    if (userAgent.includes('WebKit')) {
      if (userAgent.includes('Blink')) return 'Blink';
      return 'WebKit';
    }
    if (userAgent.includes('Gecko')) return 'Gecko';
    if (userAgent.includes('Trident')) return 'Trident';
    return 'Unknown';
  };

  const isWebGLSupported = (): boolean => {
    try {
      const canvas = document.createElement('canvas');
      return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
    } catch {
      return false;
    }
  };

  const isCanvasSupported = (): boolean => {
    try {
      const canvas = document.createElement('canvas');
      return !!(canvas.getContext && canvas.getContext('2d'));
    } catch {
      return false;
    }
  };

  const initializeTests = () => {
    const testSuite: BrowserTest[] = [
      // Version Tests
      {
        id: 'version-chrome',
        name: 'Chrome Version Support',
        description: 'Check if Chrome version meets minimum requirements',
        category: 'version',
        status: 'pending',
        requirement: 'Chrome 86+'
      },
      {
        id: 'version-firefox',
        name: 'Firefox Version Support',
        description: 'Check if Firefox version meets minimum requirements',
        category: 'version',
        status: 'pending',
        requirement: 'Firefox 78+'
      },
      {
        id: 'version-edge',
        name: 'Edge Version Support',
        description: 'Check if Edge version meets minimum requirements',
        category: 'version',
        status: 'pending',
        requirement: 'Edge 88+'
      },

      // WebDriver Tests
      {
        id: 'webdriver-api',
        name: 'WebDriver API',
        description: 'Check WebDriver API availability',
        category: 'webdriver',
        status: 'pending'
      },
      {
        id: 'webdriver-automation',
        name: 'Automation Detection',
        description: 'Check if browser is running under automation',
        category: 'webdriver',
        status: 'pending'
      },
      {
        id: 'webdriver-selenium',
        name: 'Selenium Compatibility',
        description: 'Test Selenium WebDriver compatibility',
        category: 'webdriver',
        status: 'pending'
      },

      // Feature Tests
      {
        id: 'feature-storage',
        name: 'Storage APIs',
        description: 'Test localStorage and sessionStorage support',
        category: 'features',
        status: 'pending'
      },
      {
        id: 'feature-indexeddb',
        name: 'IndexedDB Support',
        description: 'Test IndexedDB database support',
        category: 'features',
        status: 'pending'
      },
      {
        id: 'feature-workers',
        name: 'Web Workers',
        description: 'Test Web Workers and Service Workers support',
        category: 'features',
        status: 'pending'
      },
      {
        id: 'feature-graphics',
        name: 'Graphics APIs',
        description: 'Test Canvas and WebGL support',
        category: 'features',
        status: 'pending'
      },
      {
        id: 'feature-permissions',
        name: 'Browser Permissions',
        description: 'Test permission APIs (notifications, clipboard, etc.)',
        category: 'features',
        status: 'pending'
      },

      // Performance Tests
      {
        id: 'performance-memory',
        name: 'Memory Performance',
        description: 'Test memory usage and garbage collection',
        category: 'performance',
        status: 'pending'
      },
      {
        id: 'performance-timing',
        name: 'Performance Timing',
        description: 'Test performance measurement APIs',
        category: 'performance',
        status: 'pending'
      },
      {
        id: 'performance-rendering',
        name: 'Rendering Performance',
        description: 'Test DOM rendering and animation performance',
        category: 'performance',
        status: 'pending'
      }
    ];

    setTests(testSuite);
  };

  const runAllTests = async () => {
    setIsRunning(true);

    for (let i = 0; i < tests.length; i++) {
      const test = tests[i];
      
      setTests(prev => prev.map(t => 
        t.id === test.id ? { ...t, status: 'running' } : t
      ));

      const result = await runSingleTest(test);
      
      setTests(prev => prev.map(t => 
        t.id === test.id ? { ...t, ...result } : t
      ));

      await new Promise(resolve => setTimeout(resolve, 300));
    }

    setIsRunning(false);
  };

  const runSingleTest = async (test: BrowserTest): Promise<Partial<BrowserTest>> => {
    try {
      switch (test.id) {
        case 'version-chrome':
          return testChromeVersion();
        case 'version-firefox':
          return testFirefoxVersion();
        case 'version-edge':
          return testEdgeVersion();
        case 'webdriver-api':
          return testWebDriverAPI();
        case 'webdriver-automation':
          return testAutomationDetection();
        case 'webdriver-selenium':
          return testSeleniumCompatibility();
        case 'feature-storage':
          return testStorageAPIs();
        case 'feature-indexeddb':
          return testIndexedDB();
        case 'feature-workers':
          return testWorkers();
        case 'feature-graphics':
          return testGraphicsAPIs();
        case 'feature-permissions':
          return testPermissions();
        case 'performance-memory':
          return testMemoryPerformance();
        case 'performance-timing':
          return testPerformanceTiming();
        case 'performance-rendering':
          return testRenderingPerformance();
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

  const testChromeVersion = (): Partial<BrowserTest> => {
    if (!browserInfo || browserInfo.name !== 'Chrome') {
      return {
        status: 'warning',
        result: 'Not Chrome browser',
        details: `Current browser: ${browserInfo?.name || 'Unknown'}`
      };
    }

    const version = parseInt(browserInfo.version);
    const minVersion = 86;
    const isSupported = version >= minVersion;

    return {
      status: isSupported ? 'passed' : 'failed',
      result: `Chrome ${browserInfo.version} - ${isSupported ? 'Supported' : 'Not supported'}`,
      details: isSupported 
        ? `Chrome ${browserInfo.version} meets minimum requirement (${minVersion}+)`
        : `Chrome ${browserInfo.version} is below minimum requirement (${minVersion}+)`
    };
  };

  const testFirefoxVersion = (): Partial<BrowserTest> => {
    if (!browserInfo || browserInfo.name !== 'Firefox') {
      return {
        status: 'warning',
        result: 'Not Firefox browser',
        details: `Current browser: ${browserInfo?.name || 'Unknown'}`
      };
    }

    const version = parseInt(browserInfo.version);
    const minVersion = 78;
    const isSupported = version >= minVersion;

    return {
      status: isSupported ? 'passed' : 'failed',
      result: `Firefox ${browserInfo.version} - ${isSupported ? 'Supported' : 'Not supported'}`,
      details: isSupported 
        ? `Firefox ${browserInfo.version} meets minimum requirement (${minVersion}+)`
        : `Firefox ${browserInfo.version} is below minimum requirement (${minVersion}+)`
    };
  };

  const testEdgeVersion = (): Partial<BrowserTest> => {
    if (!browserInfo || browserInfo.name !== 'Edge') {
      return {
        status: 'warning',
        result: 'Not Edge browser',
        details: `Current browser: ${browserInfo?.name || 'Unknown'}`
      };
    }

    const version = parseInt(browserInfo.version);
    const minVersion = 88;
    const isSupported = version >= minVersion;

    return {
      status: isSupported ? 'passed' : 'failed',
      result: `Edge ${browserInfo.version} - ${isSupported ? 'Supported' : 'Not supported'}`,
      details: isSupported 
        ? `Edge ${browserInfo.version} meets minimum requirement (${minVersion}+)`
        : `Edge ${browserInfo.version} is below minimum requirement (${minVersion}+)`
    };
  };

  const testWebDriverAPI = (): Partial<BrowserTest> => {
    if (!browserInfo) {
      return { status: 'failed', result: 'Browser info not available' };
    }

    const hasWebDriver = browserInfo.features.webdriver;
    
    return {
      status: hasWebDriver ? 'passed' : 'warning',
      result: hasWebDriver ? 'WebDriver API available' : 'WebDriver API not detected',
      details: hasWebDriver 
        ? 'WebDriver API is present and can be used for automation'
        : 'WebDriver API not detected. This is normal for regular browsing.'
    };
  };

  const testAutomationDetection = (): Partial<BrowserTest> => {
    if (!browserInfo) {
      return { status: 'failed', result: 'Browser info not available' };
    }

    const isAutomated = browserInfo.features.automation;
    
    return {
      status: 'passed',
      result: isAutomated ? 'Running under automation' : 'Not under automation',
      details: isAutomated 
        ? 'Browser is currently running under WebDriver automation'
        : 'Browser is running in normal user mode'
    };
  };

  const testSeleniumCompatibility = (): Partial<BrowserTest> => {
    // Test for common Selenium-related properties
    const seleniumIndicators = [
      'webdriver' in navigator,
      '__webdriver_script_fn' in document,
      '__selenium_unwrapped' in window,
      '__webdriver_unwrapped' in window
    ];

    const compatibilityScore = seleniumIndicators.filter(Boolean).length;
    
    return {
      status: compatibilityScore > 0 ? 'passed' : 'warning',
      result: `Selenium compatibility: ${compatibilityScore}/4 indicators`,
      details: compatibilityScore > 0 
        ? 'Browser shows signs of Selenium compatibility'
        : 'No Selenium indicators detected. May still be compatible.'
    };
  };

  const testStorageAPIs = (): Partial<BrowserTest> => {
    if (!browserInfo) {
      return { status: 'failed', result: 'Browser info not available' };
    }

    const { localStorage, sessionStorage } = browserInfo.features;
    const bothSupported = localStorage && sessionStorage;
    
    return {
      status: bothSupported ? 'passed' : 'failed',
      result: `Storage APIs: ${localStorage ? '✓' : '✗'} localStorage, ${sessionStorage ? '✓' : '✗'} sessionStorage`,
      details: bothSupported 
        ? 'Both localStorage and sessionStorage are supported'
        : 'One or more storage APIs are not supported'
    };
  };

  const testIndexedDB = async (): Promise<Partial<BrowserTest>> => {
    if (!browserInfo?.features.indexedDB) {
      return {
        status: 'failed',
        result: 'IndexedDB not supported',
        details: 'IndexedDB API is not available in this browser'
      };
    }

    try {
      // Try to open a test database
      const request = indexedDB.open('test-db', 1);
      
      return new Promise((resolve) => {
        request.onsuccess = () => {
          request.result.close();
          indexedDB.deleteDatabase('test-db');
          resolve({
            status: 'passed',
            result: 'IndexedDB working',
            details: 'Successfully created and deleted test database'
          });
        };
        
        request.onerror = () => {
          resolve({
            status: 'failed',
            result: 'IndexedDB error',
            details: 'Failed to create test database'
          });
        };
        
        // Timeout after 2 seconds
        setTimeout(() => {
          resolve({
            status: 'warning',
            result: 'IndexedDB timeout',
            details: 'Database operation timed out'
          });
        }, 2000);
      });
    } catch (error) {
      return {
        status: 'failed',
        result: 'IndexedDB exception',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  };

  const testWorkers = (): Partial<BrowserTest> => {
    if (!browserInfo) {
      return { status: 'failed', result: 'Browser info not available' };
    }

    const { webWorkers, serviceWorkers } = browserInfo.features;
    const score = (webWorkers ? 1 : 0) + (serviceWorkers ? 1 : 0);
    
    return {
      status: score === 2 ? 'passed' : (score === 1 ? 'warning' : 'failed'),
      result: `Workers: ${webWorkers ? '✓' : '✗'} Web Workers, ${serviceWorkers ? '✓' : '✗'} Service Workers`,
      details: score === 2 
        ? 'Both Web Workers and Service Workers are supported'
        : score === 1 
        ? 'Partial worker support available'
        : 'Worker APIs are not supported'
    };
  };

  const testGraphicsAPIs = (): Partial<BrowserTest> => {
    if (!browserInfo) {
      return { status: 'failed', result: 'Browser info not available' };
    }

    const { canvas, webGL } = browserInfo.features;
    const score = (canvas ? 1 : 0) + (webGL ? 1 : 0);
    
    return {
      status: score === 2 ? 'passed' : (score === 1 ? 'warning' : 'failed'),
      result: `Graphics: ${canvas ? '✓' : '✗'} Canvas, ${webGL ? '✓' : '✗'} WebGL`,
      details: score === 2 
        ? 'Both Canvas and WebGL are supported'
        : score === 1 
        ? 'Partial graphics support available'
        : 'Graphics APIs are not supported'
    };
  };

  const testPermissions = async (): Promise<Partial<BrowserTest>> => {
    if (!browserInfo) {
      return { status: 'failed', result: 'Browser info not available' };
    }

    const { notifications, clipboard, geolocation } = browserInfo.features;
    const supportedFeatures = [];
    
    if (notifications) supportedFeatures.push('Notifications');
    if (clipboard) supportedFeatures.push('Clipboard');
    if (geolocation) supportedFeatures.push('Geolocation');
    
    const score = supportedFeatures.length;
    
    return {
      status: score >= 2 ? 'passed' : (score === 1 ? 'warning' : 'failed'),
      result: `Permissions: ${score}/3 APIs supported`,
      details: score > 0 
        ? `Supported: ${supportedFeatures.join(', ')}`
        : 'No permission APIs are supported'
    };
  };

  const testMemoryPerformance = (): Partial<BrowserTest> => {
    try {
      const memory = (performance as any).memory;
      if (!memory) {
        return {
          status: 'warning',
          result: 'Memory API not available',
          details: 'Performance memory API is not supported (Chrome-only feature)'
        };
      }

      const usedMB = Math.round(memory.usedJSHeapSize / 1024 / 1024);
      const totalMB = Math.round(memory.totalJSHeapSize / 1024 / 1024);
      const limitMB = Math.round(memory.jsHeapSizeLimit / 1024 / 1024);
      
      return {
        status: 'passed',
        result: `Memory: ${usedMB}MB used, ${totalMB}MB total`,
        details: `Heap limit: ${limitMB}MB. Memory monitoring is available.`
      };
    } catch (error) {
      return {
        status: 'warning',
        result: 'Memory test failed',
        details: 'Unable to access memory performance data'
      };
    }
  };

  const testPerformanceTiming = (): Partial<BrowserTest> => {
    try {
      const timing = performance.timing;
      const navigation = performance.navigation;
      
      if (!timing) {
        return {
          status: 'failed',
          result: 'Performance Timing API not available',
          details: 'Browser does not support Performance Timing API'
        };
      }

      const loadTime = timing.loadEventEnd - timing.navigationStart;
      
      return {
        status: 'passed',
        result: `Performance Timing API available`,
        details: `Page load time: ${loadTime}ms. Navigation type: ${navigation.type}`
      };
    } catch (error) {
      return {
        status: 'failed',
        result: 'Performance timing test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  };

  const testRenderingPerformance = async (): Promise<Partial<BrowserTest>> => {
    try {
      // Test requestAnimationFrame
      if (!window.requestAnimationFrame) {
        return {
          status: 'failed',
          result: 'requestAnimationFrame not supported',
          details: 'Animation APIs are not available'
        };
      }

      // Measure frame timing
      const startTime = performance.now();
      let frameCount = 0;
      
      return new Promise((resolve) => {
        const measureFrames = () => {
          frameCount++;
          if (frameCount < 10) {
            requestAnimationFrame(measureFrames);
          } else {
            const endTime = performance.now();
            const avgFrameTime = (endTime - startTime) / frameCount;
            const fps = Math.round(1000 / avgFrameTime);
            
            resolve({
              status: fps >= 30 ? 'passed' : 'warning',
              result: `Rendering: ~${fps} FPS`,
              details: `Average frame time: ${avgFrameTime.toFixed(2)}ms`
            });
          }
        };
        
        requestAnimationFrame(measureFrames);
      });
    } catch (error) {
      return {
        status: 'failed',
        result: 'Rendering test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  };

  const getStatusIcon = (status: BrowserTest['status']) => {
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

  const getStatusColor = (status: BrowserTest['status']) => {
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
  }, {} as Record<string, BrowserTest[]>);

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
          <Globe className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Browser Compatibility Test</h1>
            <p className="text-gray-600">Verify browser support and WebDriver compatibility</p>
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

      {/* Browser Information */}
      {browserInfo && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Browser Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Browser</label>
              <p className="text-gray-900">{browserInfo.name} {browserInfo.version}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Engine</label>
              <p className="text-gray-900">{browserInfo.engine}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">WebDriver</label>
              <p className="text-gray-900">{browserInfo.features.webdriver ? 'Available' : 'Not detected'}</p>
            </div>
          </div>
          
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Feature Support</label>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {Object.entries(browserInfo.features).map(([feature, supported]) => (
                <div key={feature} className={`px-2 py-1 rounded text-xs ${
                  supported ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {supported ? '✓' : '✗'} {feature}
                </div>
              ))}
            </div>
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
                      <p className="text-sm opacity-75 mb-1">{test.description}</p>
                      {test.requirement && (
                        <p className="text-xs opacity-60 mb-2">Requirement: {test.requirement}</p>
                      )}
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

export default BrowserCompatibilityTest;