// Error handling utilities for WuidTunnel

export interface ErrorContext {
  component?: string;
  action?: string;
  userId?: string;
  sessionId?: string;
  timestamp: string;
  userAgent: string;
  url: string;
}

export interface RetryOptions {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffFactor: number;
  retryCondition?: (error: Error) => boolean;
}

export class WuidTunnelError extends Error {
  public readonly code: string;
  public readonly context: ErrorContext;
  public readonly recoverable: boolean;
  public readonly userMessage: string;

  constructor(
    message: string,
    code: string,
    context: Partial<ErrorContext> = {},
    recoverable: boolean = true,
    userMessage?: string
  ) {
    super(message);
    this.name = 'WuidTunnelError';
    this.code = code;
    this.recoverable = recoverable;
    this.userMessage = userMessage || this.getDefaultUserMessage(code);
    this.context = {
      timestamp: new Date().toISOString(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
      url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
      ...context
    };
  }

  private getDefaultUserMessage(code: string): string {
    const messages: Record<string, string> = {
      'NETWORK_ERROR': '网络连接出现问题，请检查网络连接后重试',
      'IPC_ERROR': '与后端服务通信失败，请稍后重试',
      'BROWSER_ERROR': '浏览器操作失败，请检查浏览器状态',
      'VALIDATION_ERROR': '输入数据验证失败，请检查输入内容',
      'PERMISSION_ERROR': '权限不足，请联系管理员',
      'TIMEOUT_ERROR': '操作超时，请稍后重试',
      'UNKNOWN_ERROR': '发生未知错误，请联系技术支持'
    };
    return messages[code] || messages['UNKNOWN_ERROR'];
  }
}

export class ErrorHandler {
  private static instance: ErrorHandler;
  private errorListeners: ((error: WuidTunnelError) => void)[] = [];

  static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }

  // Add error listener for global error handling
  addErrorListener(listener: (error: WuidTunnelError) => void): () => void {
    this.errorListeners.push(listener);
    return () => {
      const index = this.errorListeners.indexOf(listener);
      if (index > -1) {
        this.errorListeners.splice(index, 1);
      }
    };
  }

  // Handle and report error
  handleError(error: Error | WuidTunnelError, context?: Partial<ErrorContext>): WuidTunnelError {
    let wuidError: WuidTunnelError;

    if (error instanceof WuidTunnelError) {
      wuidError = error;
    } else {
      // Convert generic error to WuidTunnelError
      const errorCode = this.classifyError(error);
      wuidError = new WuidTunnelError(
        error.message,
        errorCode,
        context,
        this.isRecoverable(error)
      );
    }

    // Log error
    this.logError(wuidError);

    // Notify listeners
    this.errorListeners.forEach(listener => {
      try {
        listener(wuidError);
      } catch (listenerError) {
        console.error('Error in error listener:', listenerError);
      }
    });

    return wuidError;
  }

  // Classify error type based on error message and properties
  private classifyError(error: Error): string {
    const message = error.message.toLowerCase();
    
    if (message.includes('network') || message.includes('fetch')) {
      return 'NETWORK_ERROR';
    }
    if (message.includes('ipc') || message.includes('invoke')) {
      return 'IPC_ERROR';
    }
    if (message.includes('browser') || message.includes('webdriver')) {
      return 'BROWSER_ERROR';
    }
    if (message.includes('validation') || message.includes('invalid')) {
      return 'VALIDATION_ERROR';
    }
    if (message.includes('permission') || message.includes('unauthorized')) {
      return 'PERMISSION_ERROR';
    }
    if (message.includes('timeout') || message.includes('timed out')) {
      return 'TIMEOUT_ERROR';
    }
    
    return 'UNKNOWN_ERROR';
  }

  // Determine if error is recoverable
  private isRecoverable(error: Error): boolean {
    const message = error.message.toLowerCase();
    
    // Non-recoverable errors
    if (message.includes('permission') || 
        message.includes('unauthorized') ||
        message.includes('not found') ||
        message.includes('invalid configuration')) {
      return false;
    }
    
    // Most errors are recoverable by default
    return true;
  }

  // Log error to console and external services
  private logError(error: WuidTunnelError): void {
    console.error('WuidTunnel Error:', {
      code: error.code,
      message: error.message,
      context: error.context,
      recoverable: error.recoverable,
      stack: error.stack
    });

    // Send to error tracking service
    this.sendToErrorService(error);
  }

  // Send error to external error tracking service
  private sendToErrorService(error: WuidTunnelError): void {
    // Implementation would depend on your error tracking service
    // Example: Sentry, LogRocket, Bugsnag, etc.
    try {
      // Mock implementation
      fetch('/api/errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          code: error.code,
          message: error.message,
          context: error.context,
          recoverable: error.recoverable,
          stack: error.stack,
          timestamp: error.context.timestamp
        })
      }).catch(err => {
        console.error('Failed to send error to service:', err);
      });
    } catch (err) {
      console.error('Error in sendToErrorService:', err);
    }
  }
}

// Retry mechanism with exponential backoff
export async function withRetry<T>(
  operation: () => Promise<T>,
  options: Partial<RetryOptions> = {}
): Promise<T> {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 10000,
    backoffFactor = 2,
    retryCondition = () => true
  } = options;

  let lastError: Error;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      
      // Don't retry on last attempt or if retry condition fails
      if (attempt === maxRetries || !retryCondition(lastError)) {
        break;
      }
      
      // Calculate delay with exponential backoff
      const delay = Math.min(
        baseDelay * Math.pow(backoffFactor, attempt),
        maxDelay
      );
      
      console.warn(`Operation failed (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delay}ms:`, lastError.message);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError!;
}

// Graceful degradation helper
export function withFallback<T>(
  primaryOperation: () => Promise<T>,
  fallbackOperation: () => Promise<T> | T,
  fallbackCondition?: (error: Error) => boolean
): Promise<T> {
  return primaryOperation().catch(async (error) => {
    if (fallbackCondition && !fallbackCondition(error)) {
      throw error;
    }
    
    console.warn('Primary operation failed, using fallback:', error.message);
    return await fallbackOperation();
  });
}

// Circuit breaker pattern for preventing cascading failures
export class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';

  constructor(
    private threshold: number = 5,
    private resetTimeout: number = 30000
  ) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.resetTimeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new WuidTunnelError(
          'Circuit breaker is OPEN',
          'CIRCUIT_BREAKER_OPEN',
          {},
          false,
          '服务暂时不可用，请稍后重试'
        );
      }
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    this.failures = 0;
    this.state = 'CLOSED';
  }

  private onFailure(): void {
    this.failures++;
    this.lastFailureTime = Date.now();
    
    if (this.failures >= this.threshold) {
      this.state = 'OPEN';
    }
  }

  getState(): string {
    return this.state;
  }

  reset(): void {
    this.failures = 0;
    this.state = 'CLOSED';
    this.lastFailureTime = 0;
  }
}

// Global error handler instance
export const globalErrorHandler = ErrorHandler.getInstance();

// Utility function to wrap async operations with error handling
export function handleAsync<T>(
  operation: () => Promise<T>,
  context?: Partial<ErrorContext>
): Promise<T> {
  return operation().catch(error => {
    const wuidError = globalErrorHandler.handleError(error, context);
    throw wuidError;
  });
}

// Default retry options for different operation types
export const RetryPresets = {
  NETWORK: {
    maxRetries: 3,
    baseDelay: 1000,
    maxDelay: 5000,
    backoffFactor: 2,
    retryCondition: (error: Error) => 
      error.message.includes('network') || 
      error.message.includes('timeout') ||
      error.message.includes('fetch')
  },
  
  IPC: {
    maxRetries: 2,
    baseDelay: 500,
    maxDelay: 2000,
    backoffFactor: 2,
    retryCondition: (error: Error) => 
      error.message.includes('ipc') || 
      error.message.includes('invoke')
  },
  
  BROWSER: {
    maxRetries: 2,
    baseDelay: 2000,
    maxDelay: 8000,
    backoffFactor: 2,
    retryCondition: (error: Error) => 
      !error.message.includes('not found') &&
      !error.message.includes('invalid selector')
  }
};