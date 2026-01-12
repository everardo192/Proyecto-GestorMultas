// frontend/src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import NetworkStatus from './components/NetworkStatus';
import Login from './pages/Login';
import Register from './pages/Register';
import Verification from './pages/Verification';
import ForgotPassword from './pages/ForgotPassword'; // ✅ NUEVA IMPORTACIÓN
import Dashboard from './pages/Dashboard';
import CreateFine from './pages/CreateFine';
import FinesList from './pages/FinesList';
import CitizenFinesList from './pages/CitizenFinesList';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentCancel from './pages/PaymentCancel';
import './styles/App.css';

/**
 * Componente ProtectedRoute
 * Protege rutas que requieren autenticación y opcionalmente verifica roles
 */
const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Cargando...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Si se requiere rol de administrador
  if (adminOnly && user?.rol !== 'administrador') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

/**
 * Componente PublicRoute
 * Redirige a dashboard si el usuario ya está autenticado
 */
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Cargando...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

/**
 * Componente Principal de la Aplicación
 */
function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <div className="App">
            {/* Indicador de estado de red */}
            <NetworkStatus />

            {/* NOTA: El interruptor de tema ahora está integrado en el Dashboard */}
            {/* Se eliminó el theme-toggle-global para una mejor experiencia de usuario */}

            {/* Rutas de la aplicación */}
            <Routes>
              {/* ========== RUTAS PÚBLICAS ========== */}
              <Route
                path="/login"
                element={
                  <PublicRoute>
                    <Login />
                  </PublicRoute>
                }
              />

              <Route
                path="/register"
                element={
                  <PublicRoute>
                    <Register />
                  </PublicRoute>
                }
              />

              <Route
                path="/verification"
                element={
                  <PublicRoute>
                    <Verification />
                  </PublicRoute>
                }
              />

              {/* ✅ NUEVA RUTA: Recuperación de contraseña */}
              <Route
                path="/forgot-password"
                element={
                  <PublicRoute>
                    <ForgotPassword />
                  </PublicRoute>
                }
              />

              {/* ========== DASHBOARD (Maneja roles internamente) ========== */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />

              {/* ========== RUTAS DE CIUDADANO ========== */}
              <Route
                path="/my-fines"
                element={
                  <ProtectedRoute>
                    <CitizenFinesList />
                  </ProtectedRoute>
                }
              />

              {/* ========== RUTAS DE ADMINISTRADOR ========== */}
              <Route
                path="/fines/create"
                element={
                  <ProtectedRoute adminOnly={true}>
                    <CreateFine />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/fines"
                element={
                  <ProtectedRoute adminOnly={true}>
                    <FinesList />
                  </ProtectedRoute>
                }
              />

              
              <Route
                path="/payment/success"
                element={
                  <ProtectedRoute>
                    <PaymentSuccess />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/payment/cancel"
                element={
                  <ProtectedRoute>
                    <PaymentCancel />
                  </ProtectedRoute>
                }
              />

              {/* ========== RUTA RAÍZ Y CATCH-ALL ========== */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;