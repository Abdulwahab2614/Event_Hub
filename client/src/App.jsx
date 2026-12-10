import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import { Spinner } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Events from './pages/Events.jsx';
import EventNew from './pages/EventNew.jsx';
import EventManage from './pages/EventManage.jsx';
import PublicEvent from './pages/PublicEvent.jsx';
import Confirmation from './pages/Confirmation.jsx';
import Admin from './pages/Admin.jsx';

function Guard({ role, children }) {
  const { org, loading } = useAuth();
  if (loading) return <Spinner full />;
  if (!org) return <Navigate to="/login" replace />;
  if (org.role !== role) return <Navigate to={org.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  return <Layout>{children}</Layout>;
}
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/event/:slug" element={<PublicEvent />} />
      <Route path="/registration/:regId" element={<Confirmation />} />
      <Route path="/dashboard" element={<Guard role="org"><Dashboard /></Guard>} />
      <Route path="/events" element={<Guard role="org"><Events /></Guard>} />
      <Route path="/events/new" element={<Guard role="org"><EventNew /></Guard>} />
      <Route path="/events/:id" element={<Guard role="org"><EventManage /></Guard>} />
      <Route path="/admin" element={<Guard role="admin"><Admin /></Guard>} />
      <Route path="*" element={<div className="center-page"><h1>Page not found</h1><a href="/">Go home</a></div>} />
    </Routes>
  );
}
