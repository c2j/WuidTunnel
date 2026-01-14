import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { TestCase, AppConfiguration, BrowserType, DraftState } from '../types';
import { getTestCases } from '../api/tauri';

interface AppState {
  testCases: TestCase[];
  config: AppConfiguration;
  draft: DraftState;
  currentExecution: any | null;
  executions: any[];
}

type Action =
  | { type: 'START_EXECUTION'; payload: any }
  | { type: 'ADD_TEST_CASE'; payload: TestCase }
  | { type: 'DELETE_TEST_CASE'; payload: string }
  | { type: 'UPDATE_CONFIG'; payload: Partial<AppConfiguration> }
  | { type: 'UPDATE_DRAFT'; payload: Partial<DraftState> }
  | { type: 'RESET_DRAFT' }
  | { type: 'SET_CURRENT_EXECUTION'; payload: any | null }
  | { type: 'ADD_EXECUTIONS'; payload: any[] }
  | { type: 'UPDATE_EXECUTION'; payload: any }
  | { type: 'SET_TEST_CASES'; payload: TestCase[] };

const initialDraft: DraftState = {
  agentState: 'idle',
  recordingState: 'idle',
  chatHistory: [{
    id: 'init',
    role: 'system',
    content: 'AUITestAgent Initialized. Describe your test requirement (e.g., "Verify login flow").',
    timestamp: new Date().toLocaleTimeString()
  }],
  userInput: '',
  generatedSteps: [],
  browserUrl: 'about:blank',
  urlInput: '',
  activeTab: 'steps',
  formData: {
    name: '',
    description: '',
    targetUrl: 'https://',
    browserType: BrowserType.Chrome,
    tags: []
  },
  editorContent: '',
  scriptCache: {}
};

const initialState: AppState = {
  testCases: [],
  config: {
    language: 'zh-CN',
    theme: 'light',
    autoSave: true,
    defaultBrowser: BrowserType.Chrome,
    headless: false,
    webDriverPath: '/usr/local/bin/chromedriver',
    maxHistory: 1000
  },
  draft: initialDraft,
  currentExecution: null,
  executions: []
};

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<Action>;
}>({ state: initialState, dispatch: () => null });

const appReducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'START_EXECUTION':
      return { ...state, currentExecution: action.payload };
    case 'ADD_TEST_CASE':
      return { ...state, testCases: [action.payload, ...state.testCases] };
    case 'DELETE_TEST_CASE':
      return { ...state, testCases: state.testCases.filter(tc => tc.id !== action.payload) };
    case 'UPDATE_CONFIG':
      return { ...state, config: { ...state.config, ...action.payload } };
    case 'UPDATE_DRAFT':
      return { ...state, draft: { ...state.draft, ...action.payload } };
    case 'RESET_DRAFT':
      return { ...state, draft: initialDraft };
    case 'SET_CURRENT_EXECUTION':
      return { ...state, currentExecution: action.payload };
    case 'ADD_EXECUTIONS':
      return { ...state, executions: action.payload };
    case 'UPDATE_EXECUTION':
      return { ...state, executions: state.executions.map(ex =>
        ex.id === action.payload.id ? action.payload : ex
      )};
    case 'SET_TEST_CASES':
      return { ...state, testCases: action.payload };
    default:
      return state;
  }
};

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load test cases from backend on app start
  useEffect(() => {
    const loadTestCases = async () => {
      try {
        const testCases = await getTestCases();
        dispatch({ type: 'SET_TEST_CASES', payload: testCases });
      } catch (error) {
        console.error('Failed to load test cases:', error);
      }
    };

    loadTestCases();
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppState = () => useContext(AppContext);
