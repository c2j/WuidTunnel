import React, { useState } from 'react';
import { Play, CheckCircle, XCircle, RefreshCw, FileText, Monitor, Zap, BarChart3 } from 'lucide-react';

interface DemoStep {
  id: string;
  title: string;
  description: string;
  category: 'setup' | 'parsing' | 'execution' | 'verification' | 'reporting';
  status: 'pending' | 'running' | 'completed' | 'failed';
  duration?: number;
  result?: string;
  details?: string[];
}

interface DemoScenario {
  id: string;
  name: string;
  description: string;
  requirement: string;
  expectedOutcome: string;
}

const CompleteWorkflowDemo: React.FC = () => {
  const [currentScenario, setCurrentScenario] = useState<DemoScenario | null>(null);
  const [steps, setSteps] = useState<DemoStep[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [overallStatus, setOverallStatus] = useState<'idle' | 'running' | 'completed' | 'failed'>('idle');

  const demoScenarios: DemoScenario[] = [
    {
      id: 'login-test',
      name: '用户登录测试',
      description: '演示完整的用户登录功能测试流程',
      requirement: '打开登录页面，输入用户名"admin"和密码"password123"，点击登录按钮，验证登录成功',
      expectedOutcome: '用户成功登录并跳转到主页面，显示欢迎信息'
    },
    {
      id: 'form-submission',
      name: '表单提交测试',
      description: '演示表单填写和提交的自动化测试',
      requirement: '填写联系表单，包括姓名、邮箱、电话和消息，提交后验证成功提示',
      expectedOutcome: '表单成功提交，显示"感谢您的消息"确认页面'
    },
    {
      id: 'navigation-test',
      name: '页面导航测试',
      description: '演示多页面导航和内容验证',
      requirement: '从首页导航到产品页面，然后到关于页面，验证每个页面的标题和主要内容',
      expectedOutcome: '所有页面正确加载，标题和内容符合预期'
    }
  ];

  const initializeSteps = (): DemoStep[] => {
    return [
      {
        id: 'setup-browser',
        title: '浏览器初始化',
        description: '启动浏览器并配置WebDriver',
        category: 'setup',
        status: 'pending'
      },
      {
        id: 'parse-requirement',
        title: '需求解析',
        description: '解析自然语言测试需求',
        category: 'parsing',
        status: 'pending'
      },
      {
        id: 'generate-plan',
        title: '生成执行计划',
        description: '基于解析结果生成详细的执行步骤',
        category: 'parsing',
        status: 'pending'
      },
      {
        id: 'observe-page',
        title: '页面观察',
        description: '识别页面元素和结构',
        category: 'execution',
        status: 'pending'
      },
      {
        id: 'execute-actions',
        title: '执行操作',
        description: '按计划执行用户交互操作',
        category: 'execution',
        status: 'pending'
      },
      {
        id: 'monitor-progress',
        title: '监控执行',
        description: '实时监控执行状态和进度',
        category: 'execution',
        status: 'pending'
      },
      {
        id: 'verify-results',
        title: '结果验证',
        description: '验证执行结果是否符合预期',
        category: 'verification',
        status: 'pending'
      },
      {
        id: 'generate-report',
        title: '生成报告',
        description: '生成详细的测试执行报告',
        category: 'reporting',
        status: 'pending'
      }
    ];
  };

  const selectScenario = (scenario: DemoScenario) => {
    setCurrentScenario(scenario);
    setSteps(initializeSteps());
    setCurrentStepIndex(-1);
    setOverallStatus('idle');
  };

  const runDemo = async () => {
    if (!currentScenario) return;

    setIsRunning(true);
    setOverallStatus('running');
    setCurrentStepIndex(0);

    try {
      for (let i = 0; i < steps.length; i++) {
        setCurrentStepIndex(i);
        
        // Update step status to running
        setSteps(prev => prev.map((step, index) => 
          index === i ? { ...step, status: 'running' } : step
        ));

        // Simulate step execution
        const result = await executeStep(steps[i], currentScenario);
        
        // Update step with result
        setSteps(prev => prev.map((step, index) => 
          index === i ? { ...step, ...result } : step
        ));

        // Check if step failed
        if (result.status === 'failed') {
          setOverallStatus('failed');
          setIsRunning(false);
          return;
        }

        // Delay between steps
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      setOverallStatus('completed');
    } catch (error) {
      setOverallStatus('failed');
    } finally {
      setIsRunning(false);
      setCurrentStepIndex(-1);
    }
  };

  const executeStep = async (step: DemoStep, scenario: DemoScenario): Promise<Partial<DemoStep>> => {
    const startTime = Date.now();
    
    try {
      switch (step.id) {
        case 'setup-browser':
          await new Promise(resolve => setTimeout(resolve, 2000));
          return {
            status: 'completed',
            duration: Date.now() - startTime,
            result: '浏览器启动成功',
            details: [
              '✓ Chrome浏览器已启动',
              '✓ WebDriver连接已建立',
              '✓ 窗口大小已设置为1920x1080',
              '✓ 超时配置已应用'
            ]
          };

        case 'parse-requirement':
          await new Promise(resolve => setTimeout(resolve, 1500));
          return {
            status: 'completed',
            duration: Date.now() - startTime,
            result: '需求解析完成',
            details: [
              `✓ 解析需求: ${scenario.requirement}`,
              '✓ 识别出3个主要操作步骤',
              '✓ 提取出2个验证点',
              '✓ 生成操作序列'
            ]
          };

        case 'generate-plan':
          await new Promise(resolve => setTimeout(resolve, 1000));
          return {
            status: 'completed',
            duration: Date.now() - startTime,
            result: '执行计划已生成',
            details: [
              '✓ 创建了5个执行步骤',
              '✓ 设置了重试策略',
              '✓ 配置了等待条件',
              '✓ 定义了成功标准'
            ]
          };

        case 'observe-page':
          await new Promise(resolve => setTimeout(resolve, 2500));
          return {
            status: 'completed',
            duration: Date.now() - startTime,
            result: '页面元素识别完成',
            details: [
              '✓ 扫描页面DOM结构',
              '✓ 识别出12个可交互元素',
              '✓ 生成元素选择器',
              '✓ 验证元素可访问性'
            ]
          };

        case 'execute-actions':
          await new Promise(resolve => setTimeout(resolve, 3000));
          // Simulate occasional failures for demonstration
          const shouldFail = Math.random() < 0.1;
          if (shouldFail) {
            return {
              status: 'failed',
              duration: Date.now() - startTime,
              result: '操作执行失败',
              details: [
                '✗ 元素定位失败',
                '✗ 页面加载超时',
                '- 已尝试重试2次',
                '- 建议检查页面结构'
              ]
            };
          }
          return {
            status: 'completed',
            duration: Date.now() - startTime,
            result: '所有操作执行成功',
            details: [
              '✓ 页面导航完成',
              '✓ 表单字段填写完成',
              '✓ 按钮点击成功',
              '✓ 页面响应正常'
            ]
          };

        case 'monitor-progress':
          await new Promise(resolve => setTimeout(resolve, 1500));
          return {
            status: 'completed',
            duration: Date.now() - startTime,
            result: '执行监控完成',
            details: [
              '✓ 实时状态监控正常',
              '✓ 性能指标收集完成',
              '✓ 错误检测未发现异常',
              '✓ 执行日志记录完整'
            ]
          };

        case 'verify-results':
          await new Promise(resolve => setTimeout(resolve, 2000));
          return {
            status: 'completed',
            duration: Date.now() - startTime,
            result: '结果验证通过',
            details: [
              '✓ 页面标题验证通过',
              '✓ 内容文本验证通过',
              '✓ URL地址验证通过',
              '✓ 所有验证点均满足'
            ]
          };

        case 'generate-report':
          await new Promise(resolve => setTimeout(resolve, 1000));
          return {
            status: 'completed',
            duration: Date.now() - startTime,
            result: '测试报告已生成',
            details: [
              '✓ 执行摘要已创建',
              '✓ 详细日志已保存',
              '✓ 截图已收集',
              '✓ 报告已导出为PDF'
            ]
          };

        default:
          return {
            status: 'failed',
            duration: Date.now() - startTime,
            result: '未知步骤',
            details: ['✗ 步骤实现未找到']
          };
      }
    } catch (error) {
      return {
        status: 'failed',
        duration: Date.now() - startTime,
        result: '步骤执行异常',
        details: [`✗ ${error instanceof Error ? error.message : '未知错误'}`]
      };
    }
  };

  const getStepIcon = (status: DemoStep['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'running':
        return <RefreshCw className="w-5 h-5 text-blue-500 animate-spin" />;
      default:
        return <div className="w-5 h-5 rounded-full bg-gray-300" />;
    }
  };

  const getCategoryIcon = (category: DemoStep['category']) => {
    switch (category) {
      case 'setup':
        return <Monitor className="w-4 h-4" />;
      case 'parsing':
        return <FileText className="w-4 h-4" />;
      case 'execution':
        return <Play className="w-4 h-4" />;
      case 'verification':
        return <CheckCircle className="w-4 h-4" />;
      case 'reporting':
        return <BarChart3 className="w-4 h-4" />;
      default:
        return <Zap className="w-4 h-4" />;
    }
  };

  const getCategoryColor = (category: DemoStep['category']) => {
    switch (category) {
      case 'setup':
        return 'text-blue-600 bg-blue-50';
      case 'parsing':
        return 'text-purple-600 bg-purple-50';
      case 'execution':
        return 'text-green-600 bg-green-50';
      case 'verification':
        return 'text-orange-600 bg-orange-50';
      case 'reporting':
        return 'text-gray-600 bg-gray-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getOverallStatusColor = () => {
    switch (overallStatus) {
      case 'completed':
        return 'text-green-700 bg-green-50 border-green-200';
      case 'failed':
        return 'text-red-700 bg-red-50 border-red-200';
      case 'running':
        return 'text-blue-700 bg-blue-50 border-blue-200';
      default:
        return 'text-gray-700 bg-gray-50 border-gray-200';
    }
  };

  const completedSteps = steps.filter(s => s.status === 'completed').length;
  const failedSteps = steps.filter(s => s.status === 'failed').length;
  const totalDuration = steps.reduce((sum, step) => sum + (step.duration || 0), 0);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Zap className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">完整工作流程演示</h1>
            <p className="text-gray-600">端到端自动化测试流程演示</p>
          </div>
        </div>

        {/* Scenario Selection */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">选择演示场景</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {demoScenarios.map((scenario) => (
              <div
                key={scenario.id}
                className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                  currentScenario?.id === scenario.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => selectScenario(scenario)}
              >
                <h3 className="font-medium text-gray-900 mb-2">{scenario.name}</h3>
                <p className="text-sm text-gray-600 mb-3">{scenario.description}</p>
                <div className="text-xs text-gray-500">
                  <p className="mb-1"><strong>需求:</strong> {scenario.requirement}</p>
                  <p><strong>预期:</strong> {scenario.expectedOutcome}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Control Panel */}
        {currentScenario && (
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  当前场景: {currentScenario.name}
                </h2>
                <p className="text-gray-600">{currentScenario.description}</p>
              </div>
              <button
                onClick={runDemo}
                disabled={isRunning}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRunning ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                {isRunning ? '执行中...' : '开始演示'}
              </button>
            </div>

            {/* Status Summary */}
            {steps.length > 0 && (
              <div className={`p-4 rounded-lg border ${getOverallStatusColor()}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="font-medium">
                      状态: {overallStatus === 'idle' ? '待开始' : 
                            overallStatus === 'running' ? '执行中' :
                            overallStatus === 'completed' ? '已完成' : '失败'}
                    </span>
                    <span className="text-sm">
                      进度: {completedSteps}/{steps.length} 步骤完成
                    </span>
                    {failedSteps > 0 && (
                      <span className="text-sm text-red-600">
                        {failedSteps} 步骤失败
                      </span>
                    )}
                  </div>
                  {totalDuration > 0 && (
                    <span className="text-sm">
                      总耗时: {(totalDuration / 1000).toFixed(1)}秒
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Execution Steps */}
        {steps.length > 0 && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">执行步骤</h2>
            <div className="space-y-4">
              {steps.map((step, index) => (
                <div
                  key={step.id}
                  className={`p-4 rounded-lg border transition-all ${
                    index === currentStepIndex
                      ? 'border-blue-500 bg-blue-50'
                      : step.status === 'completed'
                      ? 'border-green-200 bg-green-50'
                      : step.status === 'failed'
                      ? 'border-red-200 bg-red-50'
                      : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 mt-1">
                      {getStepIcon(step.status)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <div className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(step.category)}`}>
                          <div className="flex items-center gap-1">
                            {getCategoryIcon(step.category)}
                            {step.category}
                          </div>
                        </div>
                        <h3 className="font-medium text-gray-900">{step.title}</h3>
                        {step.duration && (
                          <span className="text-xs text-gray-500">
                            ({(step.duration / 1000).toFixed(1)}s)
                          </span>
                        )}
                      </div>
                      
                      <p className="text-sm text-gray-600 mb-2">{step.description}</p>
                      
                      {step.result && (
                        <p className="text-sm font-medium text-gray-900 mb-2">{step.result}</p>
                      )}
                      
                      {step.details && step.details.length > 0 && (
                        <div className="text-xs text-gray-600 space-y-1">
                          {step.details.map((detail, i) => (
                            <div key={i} className="flex items-center gap-1">
                              <span>{detail}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CompleteWorkflowDemo;