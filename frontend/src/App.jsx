import { Routes, Route } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';
import AgentPanel from './pages/AgentPanel';

export default function App() {
  return <><NavBar /><main><Routes>
    <Route path="/" element={<LoginPage />} />
    <Route path="/book" element={<ProtectedRoute><BookParcelPage /></ProtectedRoute>} />
    <Route path="/my-parcels" element={<ProtectedRoute><MyParcelsPage /></ProtectedRoute>} />
    <Route path="/agent" element={<ProtectedRoute requiredRole="agent"><AgentPanel /></ProtectedRoute>} />
    <Route path="*" element={<p>Page not found.</p>} />
  </Routes></main></>;
}
