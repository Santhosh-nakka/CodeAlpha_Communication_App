import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { WebRTCProvider } from './contexts/WebRTCContext';
import { CallOverlay } from './components/chat/CallOverlay';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import DashboardLayout from './pages/DashboardLayout';

import { DirectMessages } from './pages/DirectMessages';
import { WorkspaceView } from './pages/WorkspaceView';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen bg-nexus-darker flex items-center justify-center text-white">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AnimatedRoutes() {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }>
          <Route index element={
            <div className="p-8 flex items-center justify-center h-full text-white/50">
              Overview Dashboard Placeholder
            </div>
          } />
          <Route path="dms" element={<DirectMessages />} />
          <Route path="workspace/:id" element={<WorkspaceView />} />
        </Route>
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <WebRTCProvider>
          <Router>
            <div className="min-h-screen bg-nexus-darker text-white font-sans selection:bg-nexus-purple/30 selection:text-white">
              <AnimatedRoutes />
              <CallOverlay />
              <Toaster 
                position="bottom-right"
                toastOptions={{
                  style: {
                    background: '#050505',
                    color: '#fff',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(10px)',
                  },
                }}
              />
            </div>
          </Router>
        </WebRTCProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
