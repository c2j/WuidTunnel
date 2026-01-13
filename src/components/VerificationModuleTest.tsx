import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface VerificationTestResult {
  status: string;
  message: string;
  verification_result?: any;
  test_summary?: {
    oracles_tested: number;
    overall_success: boolean;
    execution_time_ms: number;
  };
  error_details?: string;
}

const VerificationModuleTest: React.FC = () => {
  const [testResult, setTestResult] = useState<VerificationTestResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runVerificationTest = async () => {
    setIsLoading(true);
    setError(null);
    setTestResult(null);

    try {
      const result = await invoke<VerificationTestResult>('test_verification_module');
      setTestResult(result);
    } catch (err) {
      setError(err as string);
    } finally {
      setIsLoading(false);
    }
  };

  const testCustomVerification = async () => {
    setIsLoading(true);
    setError(null);
    setTestResult(null);

    try {
      // 创建测试数据
      const testOracles = [
        {
          id: "custom_oracle_1",
          oracle_type: "ElementExists",
          target_selector: "#submit-button",
          parameters: {
            selector: "#submit-button"
          },
          description: "Submit button should exist"
        },
        {
          id: "custom_oracle_2", 
          oracle_type: "TextContains",
          target_selector: ".title",
          parameters: {
            selector: ".title",
            expected_text: "Welcome"
          },
          description: "Title should contain 'Welcome'"
        }
      ];

      const testLog = {
        execution_id: "custom_test",
        test_case_id: "custom_case",
        start_time: new Date().toISOString(),
        end_time: new Date().toISOString(),
        actions: [],
        page_states: [
          {
            id: "state_1",
            timestamp: new Date().toISOString(),
            page_state: {
              url: "https://example.com/test",
              title: "Welcome to Test Page",
              elements: [
                {
                  id: "submit_btn",
                  element_type: "Button",
                  selector: "#submit-button",
                  tag_name: "button",
                  attributes: {
                    type: "submit",
                    id: "submit-button"
                  },
                  text_content: "Submit",
                  is_visible: true,
                  is_enabled: true,
                  position: {
                    x: 150.0,
                    y: 300.0,
                    width: 100.0,
                    height: 40.0
                  }
                },
                {
                  id: "title_elem",
                  element_type: "Div",
                  selector: ".title",
                  tag_name: "h1",
                  attributes: {
                    class: "title"
                  },
                  text_content: "Welcome to our application",
                  is_visible: true,
                  is_enabled: true,
                  position: {
                    x: 50.0,
                    y: 50.0,
                    width: 300.0,
                    height: 50.0
                  }
                }
              ],
              page_type: "Form",
              load_time_ms: 800,
              timestamp: new Date().toISOString()
            },
            screenshot_path: null,
            action_before: null
          }
        ],
        screenshots: []
      };

      const result = await invoke<any>('verify_functionality', {
        interactionLog: testLog,
        oracles: testOracles
      });

      setTestResult({
        status: "success",
        message: "Custom verification test completed",
        verification_result: result,
        test_summary: {
          oracles_tested: testOracles.length,
          overall_success: result.overall_success,
          execution_time_ms: result.execution_summary.execution_time_ms
        }
      });
    } catch (err) {
      setError(err as string);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">功能验证模块测试</h2>
      
      <div className="space-y-4 mb-6">
        <button
          onClick={runVerificationTest}
          disabled={isLoading}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
        >
          {isLoading ? '测试中...' : '运行基础验证测试'}
        </button>

        <button
          onClick={testCustomVerification}
          disabled={isLoading}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50 ml-4"
        >
          {isLoading ? '测试中...' : '运行自定义验证测试'}
        </button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          <strong>错误:</strong> {error}
        </div>
      )}

      {testResult && (
        <div className="bg-white border rounded-lg p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">测试结果</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <span className="font-medium">状态:</span>
              <span className={`ml-2 px-2 py-1 rounded text-sm ${
                testResult.status === 'success' 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {testResult.status}
              </span>
            </div>
            
            <div>
              <span className="font-medium">消息:</span>
              <span className="ml-2">{testResult.message}</span>
            </div>
          </div>

          {testResult.test_summary && (
            <div className="bg-gray-50 p-4 rounded mb-4">
              <h4 className="font-medium mb-2">测试摘要</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="font-medium">测试预言数:</span>
                  <span className="ml-2">{testResult.test_summary.oracles_tested}</span>
                </div>
                <div>
                  <span className="font-medium">整体成功:</span>
                  <span className={`ml-2 ${
                    testResult.test_summary.overall_success 
                      ? 'text-green-600' 
                      : 'text-red-600'
                  }`}>
                    {testResult.test_summary.overall_success ? '是' : '否'}
                  </span>
                </div>
                <div>
                  <span className="font-medium">执行时间:</span>
                  <span className="ml-2">{testResult.test_summary.execution_time_ms}ms</span>
                </div>
              </div>
            </div>
          )}

          {testResult.verification_result && (
            <div className="bg-gray-50 p-4 rounded">
              <h4 className="font-medium mb-2">详细验证结果</h4>
              <div className="space-y-2">
                <div>
                  <span className="font-medium">总体成功:</span>
                  <span className={`ml-2 ${
                    testResult.verification_result.overall_success 
                      ? 'text-green-600' 
                      : 'text-red-600'
                  }`}>
                    {testResult.verification_result.overall_success ? '是' : '否'}
                  </span>
                </div>
                
                {testResult.verification_result.point_results && (
                  <div>
                    <span className="font-medium">验证点结果:</span>
                    <div className="mt-2 space-y-2">
                      {testResult.verification_result.point_results.map((point: any, index: number) => (
                        <div key={index} className="bg-white p-3 rounded border">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="font-medium">{point.point_id}</div>
                              <div className="text-sm text-gray-600">{point.explanation}</div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className={`px-2 py-1 rounded text-xs ${
                                point.success 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {point.success ? '成功' : '失败'}
                              </span>
                              <span className="text-xs text-gray-500">
                                置信度: {(point.confidence * 100).toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {testResult.verification_result.recommendations && (
                  <div>
                    <span className="font-medium">建议:</span>
                    <ul className="mt-2 list-disc list-inside text-sm text-gray-600">
                      {testResult.verification_result.recommendations.map((rec: string, index: number) => (
                        <li key={index}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {testResult.error_details && (
            <div className="bg-red-50 p-4 rounded">
              <h4 className="font-medium text-red-800 mb-2">错误详情</h4>
              <pre className="text-sm text-red-700 whitespace-pre-wrap">
                {testResult.error_details}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default VerificationModuleTest;