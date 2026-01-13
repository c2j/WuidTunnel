import React, { createContext, useContext, useReducer, useMemo, ReactNode } from 'react';
import { createIPCProvider, IPCProvider } from '../services/ipc';
import type { AppState, AppAction, UIState, AppConfiguration } from '../types';

// Initial state
const initialUIState: UIState = {
  currentView: 'test-cases',
  sidebarCollapsed: false,
  theme: 'light',
  developmentMode: false,
};

const initialConfiguration: AppConfiguration = {
  default_browser: 'Chrome',
  default_timeout_seconds: 30,
  max_concurrent_executions: 3,
  screenshot_on_failure: true,
  log_level: 'Info',
  webdriver_settings: {
    headless_mode: false,
    window_size: { width: 1920, height: 1080 },
    implicit_wait_seconds: 10,
  },
};

const initialState: AppState = {
  testCases: [],
  currentExecution: null,
  configuration: initialConfiguration,
  ui: initialUIState,
};

// App state reducer
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_TEST_CASES':
      return {
        ...state,
        testCases: action.payload,
      };
    
    case 'ADD_TEST_CASE':
      return {
        ...state,
        testCases: [...state.testCases, action.payload],
      };
    
    case 'UPDATE_TEST_CASE':
      return {
        ...state,
        testCases: state.testCases.map(tc =>
          tc.id === action.payload.id
            ? { ...tc, ...action.payload.updates }
            : tc
        ),
      };
    
    case 'DELETE_TEST_CASE':
      return {
        ...state,
        testCases: state.testCases.filter(tc => tc.id !== action.payload),
      };
    
    case 'START_EXECUTION':
      return {
        ...state,
        currentExecution: action.payload,
      };
    
    case 'UPDATE_EXECUTION':
      return {
        ...state,
        currentExecution: state.currentExecution
          ? { ...state.currentExecution, ...action.payload }
          : null,
      };
    
    case 'END_EXECUTION':
      return {
        ...state,
        currentExecution: null,
      };
    
    case 'UPDATE_CONFIG':
      return {
        ...state,
        configuration: { ...state.configuration, ...action.payload },
      };
    
    case 'SET_UI_STATE':
      return {
        ...state,
        ui: { ...state.ui, ...action.payload },
      };
    
    default:
      return state;
  }
}

// Context type
interface AppStateContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  ipcProvider: IPCProvider;
}

// Create context
const AppStateContext = createContext<AppStateContextType | undefined>(undefined);

// Provider component
interface AppStateProviderProps {
  children: ReactNode;
}

export const AppStateProvider: React.FC<AppStateProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const ipcProvider = useMemo(() => createIPCProvider(), []);
  
  const contextValue = useMemo(() => ({
    state,
    dispatch,
    ipcProvider,
  }), [state, dispatch, ipcProvider]);
  
  return (
    <AppStateContext.Provider value={contextValue}>
      {children}
    </AppStateContext.Provider>
  );
};

// Hook to use app state
export const useAppState = (): AppStateContextType => {
  const context = useContext(AppStateContext);
  if (context === undefined) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return context;
};