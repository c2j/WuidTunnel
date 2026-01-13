import React, { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAppState } from '../context/AppStateContext';
import { 
  TestTube, 
  Play, 
  BarChart3, 
  Settings, 
  Menu,
  X,
  Activity,
  Shield,
  FileText,
  Globe,
  Zap,
  Monitor,
  Book
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { state, dispatch } = useAppState();
  const location = useLocation();

  const toggleSidebar = () => {
    dispatch({
      type: 'SET_UI_STATE',
      payload: { sidebarCollapsed: !state.ui.sidebarCollapsed }
    });
  };

  // Production feature menus - core functionality
  const productionNavigation = [
    { name: '测试用例', href: '/test-cases', icon: TestTube },
    { name: '执行中心', href: '/executor', icon: Play },
    { name: '配置', href: '/config', icon: Settings },
    { name: '用户指南', href: '/user-guide', icon: Book },
    { name: '工作流程演示', href: '/workflow-demo', icon: Zap },
  ];

  // Development/test menus - hidden in production mode
  const developmentNavigation = [
    { name: '完整工作流程', href: '/complete-workflow', icon: Zap },
    { name: '系统验证', href: '/system-validation', icon: Shield },
    { name: '历史记录', href: '/results', icon: BarChart3 },
    { name: '平台兼容性', href: '/platform-compatibility', icon: Monitor },
    { name: '跨平台测试', href: '/cross-platform-test', icon: Monitor },
    { name: '浏览器兼容性', href: '/browser-compatibility', icon: Globe },
    { name: 'IPC测试', href: '/ipc-test', icon: Activity },
    { name: '架构检查', href: '/infrastructure-test', icon: Shield },
    { name: '需求解析', href: '/requirement-parser', icon: FileText },
    { name: 'WebDriver测试', href: '/webdriver-test', icon: Globe },
    { name: '简单IPC测试', href: '/simple-ipc-test', icon: Activity },
    { name: '执行者代理测试', href: '/executor-agent-test', icon: Play },
    { name: '规划监控代理测试', href: '/planner-monitor-test', icon: BarChart3 },
    { name: '功能验证测试', href: '/verification-test', icon: Shield },
  ];

  // Use production navigation by default, include development menus if in development mode
  const navigation = state.ui.developmentMode 
    ? [...productionNavigation, ...developmentNavigation]
    : productionNavigation;

  const toggleDevelopmentMode = () => {
    dispatch({
      type: 'SET_UI_STATE',
      payload: { developmentMode: !state.ui.developmentMode }
    });
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className={`bg-white shadow-lg transition-all duration-300 ${
        state.ui.sidebarCollapsed ? 'w-16' : 'w-64'
      }`}>
        {/* Logo */}
        <div className="flex items-center justify-between p-4 border-b">
          {!state.ui.sidebarCollapsed && (
            <h1 className="text-xl font-bold text-gray-800">WuidTunnel</h1>
          )}
          <button
            onClick={toggleSidebar}
            className="p-2 rounded-md hover:bg-gray-100"
          >
            {state.ui.sidebarCollapsed ? <Menu size={20} /> : <X size={20} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="mt-6 flex-1">
          <div className="px-3">
            {!state.ui.sidebarCollapsed && (
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                核心功能
              </p>
            )}
          </div>
          
          {/* Production navigation */}
          {productionNavigation.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href;
            
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center px-4 py-3 mx-2 mb-1 text-sm font-medium rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-primary-100 text-primary-700 shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon size={20} />
                {!state.ui.sidebarCollapsed && (
                  <span className="ml-3">{item.name}</span>
                )}
              </Link>
            );
          })}

          {/* Development navigation - only show if development mode is enabled */}
          {state.ui.developmentMode && (
            <>
              <div className="px-3 mt-6 mb-3">
                {!state.ui.sidebarCollapsed && (
                  <>
                    <div className="border-t border-gray-200 mb-3"></div>
                    <p className="text-xs font-semibold text-yellow-600 uppercase tracking-wider">
                      开发测试
                    </p>
                  </>
                )}
              </div>
              
              {developmentNavigation.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.href;
                
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`flex items-center px-4 py-3 mx-2 mb-1 text-sm font-medium rounded-lg transition-all duration-200 ${
                      isActive
                        ? 'bg-yellow-100 text-yellow-700 shadow-sm'
                        : 'text-gray-500 hover:bg-yellow-50 hover:text-yellow-700'
                    }`}
                  >
                    <Icon size={18} />
                    {!state.ui.sidebarCollapsed && (
                      <span className="ml-3 text-xs">{item.name}</span>
                    )}
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        {/* Development mode toggle */}
        <div className="border-t p-4">
          {!state.ui.sidebarCollapsed ? (
            <button
              onClick={toggleDevelopmentMode}
              className={`w-full flex items-center px-3 py-2 text-xs font-medium rounded-md transition-colors ${
                state.ui.developmentMode
                  ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Settings size={16} />
              <span className="ml-2">
                {state.ui.developmentMode ? '退出开发模式' : '开发模式'}
              </span>
            </button>
          ) : (
            <button
              onClick={toggleDevelopmentMode}
              className={`w-full flex items-center justify-center p-2 rounded-md transition-colors ${
                state.ui.developmentMode
                  ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title={state.ui.developmentMode ? '退出开发模式' : '开发模式'}
            >
              <Settings size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white shadow-sm border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h2 className="text-xl font-semibold text-gray-800">
                {navigation.find(item => item.href === location.pathname)?.name || 'WuidTunnel'}
              </h2>
              <div className="hidden sm:block w-px h-6 bg-gray-300"></div>
              <p className="hidden sm:block text-sm text-gray-500">
                自动化GUI测试工具
              </p>
            </div>
            
            {/* Status indicators */}
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm text-gray-600">系统正常</span>
              </div>
              
              {state.currentExecution && (
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  <span className="text-sm text-gray-600">测试执行中</span>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto bg-gray-50">
          <div className="w-full h-full p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;