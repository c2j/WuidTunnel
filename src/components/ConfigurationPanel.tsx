import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Save, 
  RotateCcw, 
  AlertCircle, 
  CheckCircle, 
  Monitor, 
  Database,
  Zap,
  Eye,
  HelpCircle
} from 'lucide-react';

interface Configuration {
  // 浏览器配置
  browser: {
    defaultBrowser: 'chrome' | 'firefox' | 'edge';
    headless: boolean;
    windowSize: {
      width: number;
      height: number;
    };
    timeout: {
      pageLoad: number;
      elementWait: number;
      scriptTimeout: number;
    };
    userAgent?: string;
  };
  
  // 执行配置
  execution: {
    maxRetries: number;
    retryDelay: number;
    screenshotOnFailure: boolean;
    screenshotOnSuccess: boolean;
    logLevel: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
    parallelExecution: boolean;
    maxParallelJobs: number;
  };
  
  // 验证配置
  verification: {
    strictMode: boolean;
    tolerancePixels: number;
    waitForStability: boolean;
    stabilityTimeout: number;
    enableVisualComparison: boolean;
  };
  
  // 数据库配置
  database: {
    autoBackup: boolean;
    backupInterval: number; // hours
    maxBackupFiles: number;
    compressionEnabled: boolean;
  };
}

const defaultConfig: Configuration = {
  browser: {
    defaultBrowser: 'chrome',
    headless: false,
    windowSize: {
      width: 1920,
      height: 1080
    },
    timeout: {
      pageLoad: 30000,
      elementWait: 10000,
      scriptTimeout: 30000
    }
  },
  execution: {
    maxRetries: 3,
    retryDelay: 1000,
    screenshotOnFailure: true,
    screenshotOnSuccess: false,
    logLevel: 'INFO',
    parallelExecution: false,
    maxParallelJobs: 3
  },
  verification: {
    strictMode: false,
    tolerancePixels: 5,
    waitForStability: true,
    stabilityTimeout: 2000,
    enableVisualComparison: true
  },
  database: {
    autoBackup: true,
    backupInterval: 24,
    maxBackupFiles: 7,
    compressionEnabled: true
  }
};

const ConfigurationPanel: React.FC = () => {
  const [config, setConfig] = useState<Configuration>(defaultConfig);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [activeSection, setActiveSection] = useState<'browser' | 'execution' | 'verification' | 'database'>('browser');
  const [hasChanges, setHasChanges] = useState(false);

  // Load configuration on component mount
  useEffect(() => {
    loadConfiguration();
  }, []);

  const loadConfiguration = async () => {
    try {
      setLoading(true);
      setError(null);
      // In a real implementation, this would load from IPC
      // const loadedConfig = await ipcProvider.getConfiguration();
      // setConfig(loadedConfig);
      
      // For now, use default config
      setConfig(defaultConfig);
      setHasChanges(false);
    } catch (err) {
      setError('加载配置失败: ' + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const saveConfiguration = async () => {
    try {
      setSaving(true);
      setError(null);
      
      // Validate configuration
      const validationError = validateConfiguration(config);
      if (validationError) {
        setError(validationError);
        return;
      }
      
      // In a real implementation, this would save via IPC
      // await ipcProvider.saveConfiguration(config);
      
      // Simulate save delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setSuccess(true);
      setHasChanges(false);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError('保存配置失败: ' + (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const resetConfiguration = () => {
    if (window.confirm('确定要重置所有配置到默认值吗？')) {
      setConfig(defaultConfig);
      setHasChanges(true);
    }
  };

  const validateConfiguration = (cfg: Configuration): string | null => {
    // Browser validation
    if (cfg.browser.windowSize.width < 800 || cfg.browser.windowSize.height < 600) {
      return '浏览器窗口尺寸不能小于 800x600';
    }
    
    if (cfg.browser.timeout.pageLoad < 1000 || cfg.browser.timeout.pageLoad > 300000) {
      return '页面加载超时必须在 1-300 秒之间';
    }
    
    // Execution validation
    if (cfg.execution.maxRetries < 0 || cfg.execution.maxRetries > 10) {
      return '最大重试次数必须在 0-10 之间';
    }
    
    if (cfg.execution.maxParallelJobs < 1 || cfg.execution.maxParallelJobs > 10) {
      return '最大并行任务数必须在 1-10 之间';
    }
    
    // Database validation
    if (cfg.database.backupInterval < 1 || cfg.database.backupInterval > 168) {
      return '备份间隔必须在 1-168 小时之间';
    }
    
    return null;
  };

  const updateConfig = (section: keyof Configuration, field: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
    setHasChanges(true);
  };

  const updateNestedConfig = (section: keyof Configuration, nestedField: string, field: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [nestedField]: {
          ...(prev[section] as any)[nestedField],
          [field]: value
        }
      }
    }));
    setHasChanges(true);
  };

  const sections = [
    {
      id: 'browser' as const,
      name: '浏览器配置',
      icon: Monitor,
      description: '浏览器类型、窗口大小、超时设置'
    },
    {
      id: 'execution' as const,
      name: '执行配置',
      icon: Zap,
      description: '重试策略、日志级别、并行执行'
    },
    {
      id: 'verification' as const,
      name: '验证配置',
      icon: Eye,
      description: '验证模式、容差设置、视觉比较'
    },
    {
      id: 'database' as const,
      name: '数据库配置',
      icon: Database,
      description: '备份策略、存储设置'
    }
  ];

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
        <div className="flex items-center space-x-3">
          <Settings size={24} className="text-gray-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">系统配置</h1>
            <p className="text-gray-600 mt-1">管理WuidTunnel的系统设置和参数</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          {hasChanges && (
            <span className="text-sm text-yellow-600 bg-yellow-50 px-3 py-1 rounded-full">
              有未保存的更改
            </span>
          )}
          
          <button
            onClick={resetConfiguration}
            className="flex items-center px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
          >
            <RotateCcw size={16} className="mr-2" />
            重置默认
          </button>
          
          <button
            onClick={saveConfiguration}
            disabled={saving || !hasChanges}
            className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={16} className="mr-2" />
            {saving ? '保存中...' : '保存配置'}
          </button>
        </div>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="text-red-500 mr-3" size={20} />
            <span className="text-red-800">{error}</span>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <CheckCircle className="text-green-500 mr-3" size={20} />
            <span className="text-green-800">配置保存成功</span>
          </div>
        </div>
      )}

      <div className="flex gap-6">
        {/* Section Navigation */}
        <div className="w-64 bg-white rounded-lg border p-4">
          <h3 className="font-semibold text-gray-900 mb-4">配置分类</h3>
          <nav className="space-y-2">
            {sections.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;
              
              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-primary-100 text-primary-700 border border-primary-200'
                      : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon size={20} className={isActive ? 'text-primary-600' : 'text-gray-400'} />
                    <div>
                      <div className="font-medium">{section.name}</div>
                      <div className="text-xs text-gray-500 mt-1">{section.description}</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Configuration Content */}
        <div className="flex-1 bg-white rounded-lg border p-6">
          {activeSection === 'browser' && (
            <div className="space-y-6">
              <div className="flex items-center space-x-3 mb-6">
                <Monitor size={24} className="text-primary-600" />
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">浏览器配置</h2>
                  <p className="text-gray-600">配置浏览器类型、窗口大小和超时设置</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Default Browser */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    默认浏览器
                  </label>
                  <select
                    value={config.browser.defaultBrowser}
                    onChange={(e) => updateConfig('browser', 'defaultBrowser', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="chrome">Chrome</option>
                    <option value="firefox">Firefox</option>
                    <option value="edge">Edge</option>
                  </select>
                </div>

                {/* Headless Mode */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={config.browser.headless}
                      onChange={(e) => updateConfig('browser', 'headless', e.target.checked)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">无头模式</span>
                  </label>
                  <p className="text-xs text-gray-500 mt-1">在后台运行浏览器，不显示界面</p>
                </div>

                {/* Window Size */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    窗口宽度 (px)
                  </label>
                  <input
                    type="number"
                    min="800"
                    max="3840"
                    value={config.browser.windowSize.width}
                    onChange={(e) => updateNestedConfig('browser', 'windowSize', 'width', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    窗口高度 (px)
                  </label>
                  <input
                    type="number"
                    min="600"
                    max="2160"
                    value={config.browser.windowSize.height}
                    onChange={(e) => updateNestedConfig('browser', 'windowSize', 'height', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                {/* Timeouts */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    页面加载超时 (毫秒)
                  </label>
                  <input
                    type="number"
                    min="1000"
                    max="300000"
                    step="1000"
                    value={config.browser.timeout.pageLoad}
                    onChange={(e) => updateNestedConfig('browser', 'timeout', 'pageLoad', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    元素等待超时 (毫秒)
                  </label>
                  <input
                    type="number"
                    min="1000"
                    max="60000"
                    step="1000"
                    value={config.browser.timeout.elementWait}
                    onChange={(e) => updateNestedConfig('browser', 'timeout', 'elementWait', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                {/* User Agent */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    自定义User Agent (可选)
                  </label>
                  <input
                    type="text"
                    value={config.browser.userAgent || ''}
                    onChange={(e) => updateConfig('browser', 'userAgent', e.target.value || undefined)}
                    placeholder="留空使用默认User Agent"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          )}

          {activeSection === 'execution' && (
            <div className="space-y-6">
              <div className="flex items-center space-x-3 mb-6">
                <Zap size={24} className="text-primary-600" />
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">执行配置</h2>
                  <p className="text-gray-600">配置测试执行的重试策略和日志设置</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Retry Settings */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    最大重试次数
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={config.execution.maxRetries}
                    onChange={(e) => updateConfig('execution', 'maxRetries', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    重试延迟 (毫秒)
                  </label>
                  <input
                    type="number"
                    min="100"
                    max="10000"
                    step="100"
                    value={config.execution.retryDelay}
                    onChange={(e) => updateConfig('execution', 'retryDelay', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                {/* Screenshot Settings */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={config.execution.screenshotOnFailure}
                      onChange={(e) => updateConfig('execution', 'screenshotOnFailure', e.target.checked)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">失败时自动截图</span>
                  </label>
                </div>

                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={config.execution.screenshotOnSuccess}
                      onChange={(e) => updateConfig('execution', 'screenshotOnSuccess', e.target.checked)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">成功时自动截图</span>
                  </label>
                </div>

                {/* Log Level */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    日志级别
                  </label>
                  <select
                    value={config.execution.logLevel}
                    onChange={(e) => updateConfig('execution', 'logLevel', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="DEBUG">DEBUG</option>
                    <option value="INFO">INFO</option>
                    <option value="WARN">WARN</option>
                    <option value="ERROR">ERROR</option>
                  </select>
                </div>

                {/* Parallel Execution */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={config.execution.parallelExecution}
                      onChange={(e) => updateConfig('execution', 'parallelExecution', e.target.checked)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">启用并行执行</span>
                  </label>
                </div>

                {config.execution.parallelExecution && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      最大并行任务数
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={config.execution.maxParallelJobs}
                      onChange={(e) => updateConfig('execution', 'maxParallelJobs', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === 'verification' && (
            <div className="space-y-6">
              <div className="flex items-center space-x-3 mb-6">
                <Eye size={24} className="text-primary-600" />
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">验证配置</h2>
                  <p className="text-gray-600">配置功能验证的模式和参数</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Strict Mode */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={config.verification.strictMode}
                      onChange={(e) => updateConfig('verification', 'strictMode', e.target.checked)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">严格模式</span>
                  </label>
                  <p className="text-xs text-gray-500 mt-1">启用更严格的验证规则</p>
                </div>

                {/* Visual Comparison */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={config.verification.enableVisualComparison}
                      onChange={(e) => updateConfig('verification', 'enableVisualComparison', e.target.checked)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">启用视觉比较</span>
                  </label>
                  <p className="text-xs text-gray-500 mt-1">比较截图差异</p>
                </div>

                {/* Tolerance */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    容差像素数
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={config.verification.tolerancePixels}
                    onChange={(e) => updateConfig('verification', 'tolerancePixels', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">允许的像素差异数量</p>
                </div>

                {/* Stability */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={config.verification.waitForStability}
                      onChange={(e) => updateConfig('verification', 'waitForStability', e.target.checked)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">等待页面稳定</span>
                  </label>
                </div>

                {config.verification.waitForStability && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      稳定性超时 (毫秒)
                    </label>
                    <input
                      type="number"
                      min="500"
                      max="10000"
                      step="500"
                      value={config.verification.stabilityTimeout}
                      onChange={(e) => updateConfig('verification', 'stabilityTimeout', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === 'database' && (
            <div className="space-y-6">
              <div className="flex items-center space-x-3 mb-6">
                <Database size={24} className="text-primary-600" />
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">数据库配置</h2>
                  <p className="text-gray-600">配置数据备份和存储设置</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Auto Backup */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={config.database.autoBackup}
                      onChange={(e) => updateConfig('database', 'autoBackup', e.target.checked)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">自动备份</span>
                  </label>
                  <p className="text-xs text-gray-500 mt-1">定期自动备份数据库</p>
                </div>

                {/* Compression */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={config.database.compressionEnabled}
                      onChange={(e) => updateConfig('database', 'compressionEnabled', e.target.checked)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">启用压缩</span>
                  </label>
                  <p className="text-xs text-gray-500 mt-1">压缩备份文件以节省空间</p>
                </div>

                {config.database.autoBackup && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        备份间隔 (小时)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="168"
                        value={config.database.backupInterval}
                        onChange={(e) => updateConfig('database', 'backupInterval', parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        最大备份文件数
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={config.database.maxBackupFiles}
                        onChange={(e) => updateConfig('database', 'maxBackupFiles', parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                      <p className="text-xs text-gray-500 mt-1">超过此数量时自动删除旧备份</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Help Section */}
          <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start space-x-3">
              <HelpCircle className="text-blue-500 mt-0.5" size={20} />
              <div>
                <h4 className="font-medium text-blue-900 mb-2">配置说明</h4>
                <div className="text-sm text-blue-800 space-y-1">
                  {activeSection === 'browser' && (
                    <ul className="list-disc list-inside space-y-1">
                      <li>无头模式适用于服务器环境或批量测试</li>
                      <li>窗口大小影响页面布局和元素定位</li>
                      <li>超时设置过短可能导致测试失败</li>
                    </ul>
                  )}
                  {activeSection === 'execution' && (
                    <ul className="list-disc list-inside space-y-1">
                      <li>重试次数过多可能延长测试时间</li>
                      <li>并行执行可提高效率但消耗更多资源</li>
                      <li>DEBUG级别会产生大量日志</li>
                    </ul>
                  )}
                  {activeSection === 'verification' && (
                    <ul className="list-disc list-inside space-y-1">
                      <li>严格模式会提高验证精度但可能增加误报</li>
                      <li>容差设置需要根据实际情况调整</li>
                      <li>视觉比较适用于UI回归测试</li>
                    </ul>
                  )}
                  {activeSection === 'database' && (
                    <ul className="list-disc list-inside space-y-1">
                      <li>自动备份可防止数据丢失</li>
                      <li>备份间隔应根据数据重要性设置</li>
                      <li>压缩可显著减少存储空间占用</li>
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfigurationPanel;