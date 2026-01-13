import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface ParsedRequirement {
  id: string;
  description: string;
  interaction_commands: Array<{
    id: string;
    command_type: string;
    target_selector: string;
    parameters: Record<string, string>;
    order: number;
    description: string;
  }>;
  verification_oracles: Array<{
    id: string;
    oracle_type: string;
    target_selector: string;
    parameters: Record<string, string>;
    description: string;
  }>;
  complexity_level: string;
  parsed_at: string;
}

const RequirementParserTest: React.FC = () => {
  const [requirementText, setRequirementText] = useState('');
  const [parsedResult, setParsedResult] = useState<ParsedRequirement | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 预设的测试用例
  const testCases = [
    "点击登录按钮，然后输入用户名到用户名输入框，验证页面包含欢迎文本",
    "导航到 https://example.com，点击 #submit-btn，验证 .success-message 存在",
    "Click the login button, type 'admin' into username field, verify page contains 'Welcome'",
    "Navigate to login page, enter credentials, check success message appears"
  ];

  const handleParseRequirement = async () => {
    if (!requirementText.trim()) {
      setError('请输入需求文本');
      return;
    }

    setIsLoading(true);
    setError(null);
    setParsedResult(null);

    try {
      const result = await invoke<ParsedRequirement>('parse_requirement', {
        requirementText: requirementText.trim()
      });
      setParsedResult(result);
    } catch (err) {
      setError(err as string);
    } finally {
      setIsLoading(false);
    }
  };

  const loadTestCase = (testCase: string) => {
    setRequirementText(testCase);
    setParsedResult(null);
    setError(null);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">需求解析器测试</h2>
      
      {/* 测试用例选择 */}
      <div className="mb-4">
        <h3 className="text-lg font-semibold mb-2">预设测试用例:</h3>
        <div className="grid grid-cols-1 gap-2">
          {testCases.map((testCase, index) => (
            <button
              key={index}
              onClick={() => loadTestCase(testCase)}
              className="text-left p-2 bg-gray-100 hover:bg-gray-200 rounded text-sm"
            >
              {testCase}
            </button>
          ))}
        </div>
      </div>

      {/* 输入区域 */}
      <div className="mb-4">
        <label className="block text-sm font-medium mb-2">
          需求文本 (支持中英文):
        </label>
        <textarea
          value={requirementText}
          onChange={(e) => setRequirementText(e.target.value)}
          className="w-full h-32 p-3 border border-gray-300 rounded-md resize-none"
          placeholder="输入自然语言测试需求，例如：点击登录按钮，输入用户名，验证登录成功..."
        />
      </div>

      {/* 解析按钮 */}
      <button
        onClick={handleParseRequirement}
        disabled={isLoading || !requirementText.trim()}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
      >
        {isLoading ? '解析中...' : '解析需求'}
      </button>

      {/* 错误显示 */}
      {error && (
        <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          错误: {error}
        </div>
      )}

      {/* 解析结果显示 */}
      {parsedResult && (
        <div className="mt-6 space-y-4">
          <h3 className="text-xl font-semibold">解析结果</h3>
          
          {/* 基本信息 */}
          <div className="bg-gray-50 p-4 rounded">
            <h4 className="font-medium mb-2">基本信息</h4>
            <p><strong>ID:</strong> {parsedResult.id}</p>
            <p><strong>描述:</strong> {parsedResult.description}</p>
            <p><strong>复杂度级别:</strong> {parsedResult.complexity_level === 'specific_steps' ? '具体步骤模式' : '简洁表达模式'}</p>
            <p><strong>解析时间:</strong> {new Date(parsedResult.parsed_at).toLocaleString()}</p>
          </div>

          {/* 交互命令 */}
          <div className="bg-blue-50 p-4 rounded">
            <h4 className="font-medium mb-2">交互命令 ({parsedResult.interaction_commands.length})</h4>
            {parsedResult.interaction_commands.length === 0 ? (
              <p className="text-gray-500">未识别到交互命令</p>
            ) : (
              <div className="space-y-2">
                {parsedResult.interaction_commands.map((command) => (
                  <div key={command.id} className="bg-white p-3 rounded border">
                    <p><strong>步骤 {command.order + 1}:</strong> {command.description}</p>
                    <p><strong>类型:</strong> {command.command_type}</p>
                    <p><strong>目标选择器:</strong> {command.target_selector || '无'}</p>
                    {Object.keys(command.parameters).length > 0 && (
                      <div>
                        <strong>参数:</strong>
                        <ul className="ml-4 list-disc">
                          {Object.entries(command.parameters).map(([key, value]) => (
                            <li key={key}>{key}: {value}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 验证预言 */}
          <div className="bg-green-50 p-4 rounded">
            <h4 className="font-medium mb-2">验证预言 ({parsedResult.verification_oracles.length})</h4>
            {parsedResult.verification_oracles.length === 0 ? (
              <p className="text-gray-500">未识别到验证预言</p>
            ) : (
              <div className="space-y-2">
                {parsedResult.verification_oracles.map((oracle) => (
                  <div key={oracle.id} className="bg-white p-3 rounded border">
                    <p><strong>验证:</strong> {oracle.description}</p>
                    <p><strong>类型:</strong> {oracle.oracle_type}</p>
                    <p><strong>目标选择器:</strong> {oracle.target_selector || '无'}</p>
                    {Object.keys(oracle.parameters).length > 0 && (
                      <div>
                        <strong>参数:</strong>
                        <ul className="ml-4 list-disc">
                          {Object.entries(oracle.parameters).map(([key, value]) => (
                            <li key={key}>{key}: {value}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* JSON 原始数据 */}
          <details className="bg-gray-50 p-4 rounded">
            <summary className="font-medium cursor-pointer">查看原始 JSON 数据</summary>
            <pre className="mt-2 text-sm bg-white p-3 rounded border overflow-auto">
              {JSON.stringify(parsedResult, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </div>
  );
};

export default RequirementParserTest;