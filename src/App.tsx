import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AppStateProvider } from './context/AppStateContext';
import ErrorBoundary from './components/ErrorBoundary';
import Layout from './components/Layout';
import TestCaseManager from './components/TestCaseManager';
import ExecutionCenter from './components/ExecutionCenter';
import ConfigurationPanel from './components/ConfigurationPanel';
import CompleteWorkflowTest from './components/CompleteWorkflowTest';
import CompleteWorkflowDemo from './components/CompleteWorkflowDemo';
import UserGuide from './components/UserGuide';
import SystemValidation from './components/SystemValidation';
import PlatformCompatibilityTest from './components/PlatformCompatibilityTest';
import CrossPlatformCompatibilityTest from './components/CrossPlatformCompatibilityTest';
import BrowserCompatibilityTest from './components/BrowserCompatibilityTest';
import IPCTestPanel from './components/IPCTestPanel';
import InfrastructureTest from './components/InfrastructureTest';
import RequirementParserTest from './components/RequirementParserTest';
import WebDriverTest from './components/WebDriverTest';
import SimpleIPCTest from './components/SimpleIPCTest';
import ExecutorAgentTest from './components/ExecutorAgentTest';
import PlannerMonitorTest from './components/PlannerMonitorTest';
import VerificationModuleTest from './components/VerificationModuleTest';

function App() {
  return (
    <ErrorBoundary>
      <AppStateProvider>
        <Router>
          <Layout>
            <Routes>
              <Route path="/" element={<TestCaseManager />} />
              <Route path="/test-cases" element={<TestCaseManager />} />
              <Route path="/executor" element={<ExecutionCenter />} />
              <Route path="/config" element={<ConfigurationPanel />} />
              <Route path="/complete-workflow" element={<CompleteWorkflowTest />} />
              <Route path="/workflow-demo" element={<CompleteWorkflowDemo />} />
              <Route path="/user-guide" element={<UserGuide />} />
              <Route path="/system-validation" element={<SystemValidation />} />
              <Route path="/platform-compatibility" element={<PlatformCompatibilityTest />} />
              <Route path="/cross-platform-test" element={<CrossPlatformCompatibilityTest />} />
              <Route path="/browser-compatibility" element={<BrowserCompatibilityTest />} />
              <Route path="/verification-test" element={<VerificationModuleTest />} />
              <Route path="/ipc-test" element={<IPCTestPanel />} />
              <Route path="/infrastructure-test" element={<InfrastructureTest />} />
              <Route path="/requirement-parser" element={<RequirementParserTest />} />
              <Route path="/webdriver-test" element={<WebDriverTest />} />
              <Route path="/simple-ipc-test" element={<SimpleIPCTest />} />
              <Route path="/executor-agent-test" element={<ExecutorAgentTest />} />
              <Route path="/planner-monitor-test" element={<PlannerMonitorTest />} />
            </Routes>
          </Layout>
        </Router>
      </AppStateProvider>
    </ErrorBoundary>
  );
}

export default App;