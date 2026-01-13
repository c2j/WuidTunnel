import React, { useState } from 'react';
import { Book, ChevronRight, ChevronDown, Search, ExternalLink, Play, Settings, TestTube, Monitor, AlertTriangle } from 'lucide-react';

interface GuideSection {
  id: string;
  title: string;
  icon: React.ComponentType<any>;
  content: GuideContent[];
}

interface GuideContent {
  id: string;
  title: string;
  type: 'text' | 'steps' | 'code' | 'image' | 'video';
  content: string | string[];
  note?: string;
}

const UserGuide: React.FC = () => {
  const [activeSection, setActiveSection] = useState<string>('getting-started');
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['getting-started']));
  const [searchTerm, setSearchTerm] = useState('');

  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  const guideSections: GuideSection[] = [
    {
      id: 'getting-started',
      title: '快速开始',
      icon: Play,
      content: [
        {
          id: 'welcome',
          title: '欢迎使用WuidTunnel',
          type: 'text',
          content: 'WuidTunnel是一个强大的自动化GUI测试工具，支持自然语言需求解析、智能测试执行和功能验证。本指南将帮助您快速上手使用。'
        },
        {
          id: 'installation',
          title: '安装和启动',
          type: 'steps',
          content: [
            '下载适合您操作系统的安装包',
            '运行安装程序并按照提示完成安装',
            '启动WuidTunnel应用程序',
            '首次启动时会进行初始化配置'
          ]
        },
        {
          id: 'first-test',
          title: '创建第一个测试',
          type: 'steps',
          content: [
            '点击左侧导航栏的"测试用例"',
            '点击"新建测试用例"按钮',
            '填写测试用例基本信息',
            '在需求描述中输入自然语言测试需求',
            '保存测试用例',
            '点击"执行"按钮开始测试'
          ],
          note: '建议从简单的页面导航测试开始，例如："打开百度首页，搜索WuidTunnel"'
        }
      ]
    },
    {
      id: 'test-cases',
      title: '测试用例管理',
      icon: TestTube,
      content: [
        {
          id: 'create-test-case',
          title: '创建测试用例',
          type: 'text',
          content: '测试用例是WuidTunnel的核心概念。每个测试用例包含测试名称、描述、自然语言需求、预期结果等信息。'
        },
        {
          id: 'test-case-fields',
          title: '测试用例字段说明',
          type: 'steps',
          content: [
            '测试名称：简短描述测试目的',
            '测试描述：详细说明测试场景',
            '需求描述：用自然语言描述测试步骤',
            '预期结果：描述期望的测试结果',
            '标签：用于分类和筛选测试用例',
            '优先级：设置测试用例的重要程度'
          ]
        },
        {
          id: 'natural-language',
          title: '自然语言需求编写',
          type: 'text',
          content: 'WuidTunnel支持中文自然语言需求描述。您可以像写文档一样描述测试步骤，系统会自动解析并生成执行计划。'
        },
        {
          id: 'requirement-examples',
          title: '需求描述示例',
          type: 'code',
          content: [
            '// 登录测试示例',
            '打开登录页面',
            '输入用户名"admin"',
            '输入密码"password123"',
            '点击登录按钮',
            '验证页面显示"欢迎回来"',
            '',
            '// 表单提交示例',
            '填写姓名字段为"张三"',
            '填写邮箱字段为"zhangsan@example.com"',
            '选择性别为"男"',
            '点击提交按钮',
            '验证显示成功提示信息'
          ]
        }
      ]
    },
    {
      id: 'execution',
      title: '测试执行',
      icon: Play,
      content: [
        {
          id: 'execution-overview',
          title: '执行流程概述',
          type: 'text',
          content: 'WuidTunnel的测试执行分为需求解析、计划生成、页面观察、操作执行、结果验证等阶段。每个阶段都有详细的日志和状态反馈。'
        },
        {
          id: 'execution-modes',
          title: '执行模式',
          type: 'steps',
          content: [
            '单个测试执行：执行选中的单个测试用例',
            '批量测试执行：按顺序执行多个测试用例',
            '调试模式：逐步执行，可以暂停和检查',
            '无头模式：后台执行，不显示浏览器界面'
          ]
        },
        {
          id: 'monitoring',
          title: '执行监控',
          type: 'text',
          content: '在执行中心可以实时查看测试执行状态、日志输出、浏览器截图等信息。系统会自动记录每个步骤的执行时间和结果。'
        },
        {
          id: 'error-handling',
          title: '错误处理',
          type: 'steps',
          content: [
            '自动重试：遇到临时性错误时自动重试',
            '智能等待：等待页面元素加载完成',
            '异常恢复：尝试从错误状态恢复执行',
            '详细日志：记录错误详情和调试信息'
          ]
        }
      ]
    },
    {
      id: 'configuration',
      title: '系统配置',
      icon: Settings,
      content: [
        {
          id: 'browser-config',
          title: '浏览器配置',
          type: 'text',
          content: '在配置页面可以设置默认浏览器、窗口大小、超时时间等参数。支持Chrome、Firefox、Edge等主流浏览器。'
        },
        {
          id: 'execution-config',
          title: '执行配置',
          type: 'steps',
          content: [
            '默认超时时间：设置操作和页面加载的超时时间',
            '重试次数：设置失败时的自动重试次数',
            '等待策略：配置元素等待和页面加载策略',
            '截图设置：配置自动截图的时机和质量'
          ]
        },
        {
          id: 'verification-config',
          title: '验证配置',
          type: 'text',
          content: '可以配置验证的严格程度、容错范围、比较方法等。支持文本匹配、数值比较、图像对比等多种验证方式。'
        }
      ]
    },
    {
      id: 'compatibility',
      title: '兼容性测试',
      icon: Monitor,
      content: [
        {
          id: 'platform-support',
          title: '平台支持',
          type: 'text',
          content: 'WuidTunnel支持Windows 10+、macOS 10.13+、Ubuntu 18.04+等主流操作系统。建议使用8GB以上内存和1920x1080以上分辨率。'
        },
        {
          id: 'browser-support',
          title: '浏览器支持',
          type: 'steps',
          content: [
            'Chrome 86+：完全支持，推荐使用',
            'Firefox 78+：完全支持',
            'Edge 88+：完全支持',
            'Safari：部分支持（仅macOS）'
          ]
        },
        {
          id: 'compatibility-testing',
          title: '兼容性检测',
          type: 'text',
          content: '使用内置的兼容性测试工具可以检测当前环境是否满足运行要求，包括操作系统、浏览器版本、WebDriver支持等。'
        }
      ]
    },
    {
      id: 'troubleshooting',
      title: '故障排除',
      icon: AlertTriangle,
      content: [
        {
          id: 'common-issues',
          title: '常见问题',
          type: 'steps',
          content: [
            '浏览器启动失败：检查浏览器版本和WebDriver配置',
            '元素定位失败：检查页面结构变化和选择器准确性',
            '执行超时：调整超时设置或检查网络连接',
            '验证失败：检查预期结果和实际结果的差异'
          ]
        },
        {
          id: 'debug-tips',
          title: '调试技巧',
          type: 'steps',
          content: [
            '使用调试模式逐步执行测试',
            '查看详细日志了解执行过程',
            '检查浏览器截图确认页面状态',
            '使用浏览器开发者工具检查元素'
          ]
        },
        {
          id: 'performance-optimization',
          title: '性能优化',
          type: 'text',
          content: '如果测试执行较慢，可以尝试使用无头模式、减少截图频率、优化等待策略、并行执行测试等方法提升性能。'
        }
      ]
    },
    {
      id: 'advanced',
      title: '高级功能',
      icon: Settings,
      content: [
        {
          id: 'custom-selectors',
          title: '自定义选择器',
          type: 'text',
          content: '除了自动生成的选择器，您还可以使用CSS选择器、XPath表达式等自定义元素定位方式。'
        },
        {
          id: 'data-driven',
          title: '数据驱动测试',
          type: 'text',
          content: '支持从CSV、JSON等文件导入测试数据，实现参数化测试和批量数据验证。'
        },
        {
          id: 'api-integration',
          title: 'API集成',
          type: 'text',
          content: '可以在GUI测试中集成API调用，实现更复杂的测试场景和数据准备。'
        },
        {
          id: 'reporting',
          title: '测试报告',
          type: 'steps',
          content: [
            '自动生成HTML格式的详细测试报告',
            '包含执行摘要、步骤详情、截图等信息',
            '支持导出PDF格式报告',
            '可以配置报告模板和样式'
          ]
        }
      ]
    }
  ];

  const filteredSections = guideSections.filter(section =>
    searchTerm === '' ||
    section.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    section.content.some(content =>
      content.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (typeof content.content === 'string' && content.content.toLowerCase().includes(searchTerm.toLowerCase()))
    )
  );

  const renderContent = (content: GuideContent) => {
    switch (content.type) {
      case 'text':
        return (
          <div className="prose prose-sm max-w-none">
            <p className="text-gray-700 leading-relaxed">{content.content}</p>
          </div>
        );

      case 'steps':
        return (
          <div className="space-y-2">
            {(content.content as string[]).map((step, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                  {index + 1}
                </div>
                <p className="text-gray-700 leading-relaxed">{step}</p>
              </div>
            ))}
          </div>
        );

      case 'code':
        return (
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm">
            {(content.content as string[]).map((line, index) => (
              <div key={index} className={line.startsWith('//') ? 'text-green-600' : 'text-gray-800'}>
                {line || '\u00A0'}
              </div>
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-3 mb-4">
            <Book className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">用户指南</h1>
              <p className="text-sm text-gray-600">WuidTunnel使用手册</p>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="搜索指南内容..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto">
          <nav className="p-4 space-y-2">
            {filteredSections.map((section) => (
              <div key={section.id}>
                <button
                  onClick={() => {
                    setActiveSection(section.id);
                    toggleSection(section.id);
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-lg text-left transition-colors ${
                    activeSection === section.id
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <section.icon className="w-5 h-5" />
                    <span className="font-medium">{section.title}</span>
                  </div>
                  {expandedSections.has(section.id) ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>

                {expandedSections.has(section.id) && (
                  <div className="ml-8 mt-2 space-y-1">
                    {section.content.map((content) => (
                      <button
                        key={content.id}
                        onClick={() => setActiveSection(section.id)}
                        className="block w-full text-left p-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded"
                      >
                        {content.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <ExternalLink className="w-4 h-4" />
            <a href="#" className="hover:text-gray-700">在线文档</a>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto p-8">
          {filteredSections.find(s => s.id === activeSection) && (
            <div>
              <div className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                  {React.createElement(
                    filteredSections.find(s => s.id === activeSection)!.icon,
                    { className: "w-8 h-8 text-blue-600" }
                  )}
                  <h1 className="text-3xl font-bold text-gray-900">
                    {filteredSections.find(s => s.id === activeSection)!.title}
                  </h1>
                </div>
              </div>

              <div className="space-y-8">
                {filteredSections.find(s => s.id === activeSection)!.content.map((content) => (
                  <div key={content.id} className="bg-white rounded-lg border border-gray-200 p-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">
                      {content.title}
                    </h2>
                    
                    {renderContent(content)}
                    
                    {content.note && (
                      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-start gap-2">
                          <div className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold mt-0.5">
                            i
                          </div>
                          <p className="text-blue-800 text-sm">{content.note}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserGuide;