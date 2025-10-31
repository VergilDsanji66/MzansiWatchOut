import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Report from './pages/Report';
import Alerts from './pages/Alerts';
import About from './pages/About';
import { ToastProvider } from './contexts/ToastContext';
import { ReportsProvider } from './contexts/ReportsContext';
import Blockchain from './pages/Blockchain';

const App: React.FC = () => {
  return (
    <ReportsProvider>
      <ToastProvider>
        <Router>
          <Navbar />
          <div className="pt-16 bg-white min-h-screen">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/report" element={<Report />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/about" element={<About />} />
              <Route path="/blockchain" element={<Blockchain />} />
            </Routes>
          </div>
        </Router>
      </ToastProvider>
    </ReportsProvider>
  );
};

export default App;