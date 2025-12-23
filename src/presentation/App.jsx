import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ApplicationForm from './components/ApplicationForm';
import StatusPage from './components/StatusPage';
import AdminDashboard from './components/AdminDashboard';
import Login from './components/Login';
import './styles/discord-theme.css';

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/" element={<ApplicationForm />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="/status/:uuid" element={<StatusPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;