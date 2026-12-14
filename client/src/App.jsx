import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import CreateStudy from './pages/CreateStudy';
import StudyPage from './pages/StudyPage';
import NodeForm from './pages/NodeForm';
import NodePage from './pages/NodePage';
import DeviationDetail from './pages/DeviationDetail';
import RiskSummary from './pages/RiskSummary';

export default function App() {
  return (
    <BrowserRouter>
      <header className="topbar">
        <Link to="/" className="topbar-brand">
          HAZOP Assistant
        </Link>
        <span className="topbar-sub">
          Chemical Process Safety &bull; IEC 61882 PHA Workflow
        </span>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/studies/new" element={<CreateStudy />} />
          <Route path="/studies/:studyId" element={<StudyPage />} />
          <Route path="/studies/:studyId/risk-summary" element={<RiskSummary />} />
          <Route path="/studies/:studyId/nodes/new" element={<NodeForm />} />
          <Route path="/studies/:studyId/nodes/:nodeId/edit" element={<NodeForm />} />
          <Route path="/nodes/:nodeId" element={<NodePage />} />
          <Route path="/deviations/:deviationId" element={<DeviationDetail />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}