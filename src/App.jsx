import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Layout/Sidebar';
import TopBar from './components/Layout/TopBar';
import Dashboard from './pages/Dashboard';
import ShelfAnalysis from './pages/ShelfAnalysis';
import Forecasting from './pages/Forecasting';
import Inventory from './pages/Inventory';
import Alerts from './pages/Alerts';

export default function App() {
  return (
    <Router>
      <div className="app-layout">
        <Sidebar />
        <div className="main-content">
          <TopBar />
          <main className="page-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/shelf-analysis" element={<ShelfAnalysis />} />
              <Route path="/forecasting" element={<Forecasting />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/alerts" element={<Alerts />} />
            </Routes>
          </main>
        </div>
      </div>
    </Router>
  );
}
