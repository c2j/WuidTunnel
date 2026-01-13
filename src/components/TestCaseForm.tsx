import React, { useState } from 'react';
import { X, Save, AlertCircle, HelpCircle } from 'lucide-react';
import type { TestCase, CreateTestCaseRequest, UpdateTestCaseRequest, BrowserType } from '../types';

interface TestCaseFormProps {
  testCase?: TestCase; // If provided, we're editing; otherwise creating
  onSave: (request: CreateTestCaseRequest | UpdateTestCaseRequest) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

const TestCaseForm: React.FC<TestCaseFormProps> = ({
  testCase,
  onSave,
  onCancel,
  loading = false
}) => {
  const [formData, setFormData] = useState({
    name: testCase?.name || '',
    description: testCase?.description || '',
    requirement_text: testCase?.requirement_text || '',
    target_url: testCase?.target_url || '',
    browser_type: testCase?.browser_type || 'Chrome' as BrowserType,
    timeout_seconds: testCase?.timeout_seconds || 30,
    tags: testCase?.tags?.join(', ') || ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showHelp, setShowHelp] = useState<Record<string, boolean>>({});

  const isEditing = !!testCase;

  // Validation rules
  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = '测试用例名称不能为空';
    } else if (formData.name.length < 3) {
      newErrors.name = '测试用例名称至少需要3个字符';
    }

    if (!formData.requirement_text.trim()) {
      newErrors.requirement_text = '需求描述不能为空';
    } else if (formData.requirement_text.length < 10) {
      newErrors.requirement_text = '需求描述至少需要10个字符';
    }

    if (!formData.target_url.trim()) {
      newErrors.target_url = '目标URL不能为空';
    } else {
      try {
        new URL(formData.target_url);
      } catch {
        newErrors.target_url = '请输入有效的URL格式';
      }
    }

    if (formData.timeout_seconds < 5 || formData.timeout_seconds > 300) {
      newErrors.timeout_seconds = '超时时间必须在5-300秒之间';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      const tags = formData.tags
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);

      const request = {
        name: formData.name,
        description: formData.description || undefined,
        requirement_text: formData.requirement_text,
        target_url: formData.target_url,
        browser_type: formData.browser_type,
        timeout_seconds: formData.timeout_seconds,
        tags
      };

      await onSave(request);
    } catch (error) {
      console.error('Failed to save test case:', error);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const toggleHelp = (field: string) => {
    setShowHelp(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const helpTexts = {
    name: '为测试用例起一个清晰、描述性的名称，便于识别和管理。',
    description: '可选的详细描述，用于说明测试用例的目的和背景。',
    requirement_text: '用自然语言描述测试需求，例如："打开登录页面，输入用户名和密码，点击登录按钮，验证登录成功"。',
    target_url: '测试的起始URL，必须是完整的网址，例如：https://example.com',
    browser_type: '选择执行测试的浏览器类型。Chrome通常兼容性最好。',
    timeout_seconds: '单个测试用例的最大执行时间，超时后会自动停止。',
    tags: '用逗号分隔的标签，用于分类和筛选测试用例，例如：登录,核心功能,回归测试'
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {isEditing ? '编辑测试用例' : '创建测试用例'}
          </h2>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={loading}
          >
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Name */}
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                测试用例名称 *
              </label>
              <button
                type="button"
                onClick={() => toggleHelp('name')}
                className="text-gray-400 hover:text-gray-600"
              >
                <HelpCircle size={16} />
              </button>
            </div>
            {showHelp.name && (
              <div className="mb-2 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
                {helpTexts.name}
              </div>
            )}
            <input
              type="text"
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                errors.name ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="例如：用户登录功能测试"
              disabled={loading}
            />
            {errors.name && (
              <div className="mt-1 flex items-center text-sm text-red-600">
                <AlertCircle size={16} className="mr-1" />
                {errors.name}
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                描述
              </label>
              <button
                type="button"
                onClick={() => toggleHelp('description')}
                className="text-gray-400 hover:text-gray-600"
              >
                <HelpCircle size={16} />
              </button>
            </div>
            {showHelp.description && (
              <div className="mb-2 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
                {helpTexts.description}
              </div>
            )}
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="可选的详细描述..."
              disabled={loading}
            />
          </div>

          {/* Requirement Text */}
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <label htmlFor="requirement_text" className="block text-sm font-medium text-gray-700">
                需求描述 *
              </label>
              <button
                type="button"
                onClick={() => toggleHelp('requirement_text')}
                className="text-gray-400 hover:text-gray-600"
              >
                <HelpCircle size={16} />
              </button>
            </div>
            {showHelp.requirement_text && (
              <div className="mb-2 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
                {helpTexts.requirement_text}
              </div>
            )}
            <textarea
              id="requirement_text"
              value={formData.requirement_text}
              onChange={(e) => handleInputChange('requirement_text', e.target.value)}
              rows={4}
              className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                errors.requirement_text ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="用自然语言描述测试需求，例如：打开登录页面，输入用户名admin和密码123456，点击登录按钮，验证登录成功"
              disabled={loading}
            />
            {errors.requirement_text && (
              <div className="mt-1 flex items-center text-sm text-red-600">
                <AlertCircle size={16} className="mr-1" />
                {errors.requirement_text}
              </div>
            )}
          </div>

          {/* Target URL */}
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <label htmlFor="target_url" className="block text-sm font-medium text-gray-700">
                目标URL *
              </label>
              <button
                type="button"
                onClick={() => toggleHelp('target_url')}
                className="text-gray-400 hover:text-gray-600"
              >
                <HelpCircle size={16} />
              </button>
            </div>
            {showHelp.target_url && (
              <div className="mb-2 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
                {helpTexts.target_url}
              </div>
            )}
            <input
              type="url"
              id="target_url"
              value={formData.target_url}
              onChange={(e) => handleInputChange('target_url', e.target.value)}
              className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                errors.target_url ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="https://example.com"
              disabled={loading}
            />
            {errors.target_url && (
              <div className="mt-1 flex items-center text-sm text-red-600">
                <AlertCircle size={16} className="mr-1" />
                {errors.target_url}
              </div>
            )}
          </div>

          {/* Browser Type and Timeout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Browser Type */}
            <div>
              <div className="flex items-center space-x-2 mb-2">
                <label htmlFor="browser_type" className="block text-sm font-medium text-gray-700">
                  浏览器类型
                </label>
                <button
                  type="button"
                  onClick={() => toggleHelp('browser_type')}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <HelpCircle size={16} />
                </button>
              </div>
              {showHelp.browser_type && (
                <div className="mb-2 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
                  {helpTexts.browser_type}
                </div>
              )}
              <select
                id="browser_type"
                value={formData.browser_type}
                onChange={(e) => handleInputChange('browser_type', e.target.value as BrowserType)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                disabled={loading}
              >
                <option value="Chrome">Chrome</option>
                <option value="Firefox">Firefox</option>
                <option value="Edge">Edge</option>
                <option value="Safari">Safari</option>
              </select>
            </div>

            {/* Timeout */}
            <div>
              <div className="flex items-center space-x-2 mb-2">
                <label htmlFor="timeout_seconds" className="block text-sm font-medium text-gray-700">
                  超时时间（秒）
                </label>
                <button
                  type="button"
                  onClick={() => toggleHelp('timeout_seconds')}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <HelpCircle size={16} />
                </button>
              </div>
              {showHelp.timeout_seconds && (
                <div className="mb-2 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
                  {helpTexts.timeout_seconds}
                </div>
              )}
              <input
                type="number"
                id="timeout_seconds"
                value={formData.timeout_seconds}
                onChange={(e) => handleInputChange('timeout_seconds', parseInt(e.target.value) || 30)}
                min={5}
                max={300}
                className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                  errors.timeout_seconds ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={loading}
              />
              {errors.timeout_seconds && (
                <div className="mt-1 flex items-center text-sm text-red-600">
                  <AlertCircle size={16} className="mr-1" />
                  {errors.timeout_seconds}
                </div>
              )}
            </div>
          </div>

          {/* Tags */}
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <label htmlFor="tags" className="block text-sm font-medium text-gray-700">
                标签
              </label>
              <button
                type="button"
                onClick={() => toggleHelp('tags')}
                className="text-gray-400 hover:text-gray-600"
              >
                <HelpCircle size={16} />
              </button>
            </div>
            {showHelp.tags && (
              <div className="mb-2 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
                {helpTexts.tags}
              </div>
            )}
            <input
              type="text"
              id="tags"
              value={formData.tags}
              onChange={(e) => handleInputChange('tags', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="登录, 核心功能, 回归测试"
              disabled={loading}
            />
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              取消
            </button>
            <button
              type="submit"
              className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              )}
              <Save size={16} className="mr-2" />
              {isEditing ? '更新' : '创建'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TestCaseForm;