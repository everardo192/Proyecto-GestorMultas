// frontend/src/pages/Dashboard.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { finesService } from '../services/finesService';
import CitizenDashboard from './CitizenDashboard';
import ThemeToggle from '../components/ThemeToggle';

const Dashboard = () => {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  
  // Todos los hooks deben ir ANTES de cualquier return condicional
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [stats, setStats] = useState({
    total_multas: 0,
    multas_pendientes: 0,
    multas_pagadas: 0,
    total_recaudado: 0
  });
  const [recentFines, setRecentFines] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  // Verificar autenticación
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, loading, navigate]);

  // Cargar estadísticas y multas recientes
  useEffect(() => {
    if (isAuthenticated && user?.rol !== 'ciudadano') {
      loadDashboardData();
    }
  }, [isAuthenticated, user]);

  // AHORA sí podemos hacer el return condicional después de todos los hooks
  if (user?.rol === 'ciudadano') {
    return <CitizenDashboard />;
  }

  const loadDashboardData = async () => {
    try {
      setLoadingStats(true);
      const [statsResponse, recentFinesResponse] = await Promise.all([
        finesService.getStats(),
        finesService.getRecentFines(8)
      ]);
      
      setStats(statsResponse.data);
      setRecentFines(recentFinesResponse.data);
    } catch (error) {
      console.error('Error cargando datos del dashboard:', error);
    } finally {
      setLoadingStats(false);
    }
  };

  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      await logout();
      navigate('/login', { 
        state: { message: 'Sesión cerrada correctamente' } 
      });
    } catch (error) {
      console.error('Error durante logout:', error);
      navigate('/login');
    } finally {
      setLogoutLoading(false);
    }
  };

  const getStatusBadge = (estado) => {
    const statusConfig = {
      pendiente: { class: 'status-pending', text: 'Pendiente' },
      pagado: { class: 'status-paid', text: 'Pagado' },
      vencido: { class: 'status-expired', text: 'Vencido' }
    };
    
    const config = statusConfig[estado] || { class: 'status-default', text: estado };
    return <span className={`status-badge ${config.class}`}>{config.text}</span>;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Buenos días';
    if (hour < 18) return 'Buenas tardes';
    return 'Buenas noches';
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Cargando dashboard...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="dashboard-loading">
        <p>Redirigiendo...</p>
      </div>
    );
  }

  return (
    <div className="professional-dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <div className="logo-section">
              <div className="logo-icon">🚓</div>
              <div className="logo-text">
                <h1>Sistema de Multas</h1>
                <span className="logo-subtitle">Panel de Administración</span>
              </div>
            </div>
            
            {/* Interruptor de tema en el header */}
            <div className="header-theme-toggle">
              <ThemeToggle />
            </div>
          </div>
          
          <div className="header-right">
            <div className="user-info">
              <div className="user-avatar">
                {user.nombre_completo.split(' ').map(n => n[0]).join('').toUpperCase()}
              </div>
              <div className="user-details">
                <span className="user-name">{user.nombre_completo}</span>
                <span className="user-role">Administrador</span>
              </div>
            </div>
            <button 
              onClick={handleLogout} 
              disabled={logoutLoading}
              className="logout-btn"
            >
              {logoutLoading ? '...' : '🚪'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="dashboard-main">
        {/* Sidebar */}
        <aside className="dashboard-sidebar">
          <nav className="sidebar-nav">
            <div className="nav-section">
              <div className="nav-header">PRINCIPAL</div>
              <button 
                className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                <span className="nav-icon">📊</span>
                <span className="nav-text">Resumen</span>
              </button>
              <button 
                className={`nav-item ${activeTab === 'fines' ? 'active' : ''}`}
                onClick={() => setActiveTab('fines')}
              >
                <span className="nav-icon">📋</span>
                <span className="nav-text">Todas las Multas</span>
              </button>
            </div>
            
            <div className="nav-section">
              <div className="nav-header">ACCIONES</div>
              <button 
                className="nav-item primary-action"
                onClick={() => navigate('/fines/create')}
              >
                <span className="nav-icon">🚗</span>
                <span className="nav-text">Nueva Multa</span>
              </button>
              <button 
                className="nav-item"
                onClick={() => navigate('/fines')}
              >
                <span className="nav-icon">👁️</span>
                <span className="nav-text">Gestionar Multas</span>
              </button>
            </div>

            <div className="nav-section">
              <div className="nav-header">SISTEMA</div>
              <div className="system-status">
                <div className="status-item">
                  <span className="status-dot active"></span>
                  <span>Sistema Operativo</span>
                </div>
                <div className="status-item">
                  <span className="status-dot active"></span>
                  <span>Base de Datos</span>
                </div>
                <div className="status-item">
                  <span className="status-dot active"></span>
                  <span>Servicio de Email</span>
                </div>
              </div>
            </div>
          </nav>
        </aside>

        {/* Content Area */}
        <main className="dashboard-content">
          {/* Welcome Section */}
          <section className="welcome-section">
            <div className="welcome-content">
              <h2>{getGreeting()}, {user.nombre_completo.split(' ')[0]} 👋</h2>
              <p>Aquí tienes un resumen de la actividad del sistema</p>
            </div>
            <div className="welcome-actions">
              <button 
                onClick={() => navigate('/fines/create')}
                className="btn-primary large"
              >
                <span className="btn-icon">🚗</span>
                Crear Nueva Multa
              </button>
            </div>
          </section>

          {/* Stats Grid */}
          <section className="stats-section">
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-header">
                  <div className="stat-icon total">
                    <span>📄</span>
                  </div>
                  <div className="stat-trend positive">
                    +12%
                  </div>
                </div>
                <div className="stat-content">
                  <h3>Total de Multas</h3>
                  <div className="stat-value">{stats.total_multas}</div>
                  <div className="stat-description">
                    <span className="trend-text">+2 esta semana</span>
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-header">
                  <div className="stat-icon pending">
                    <span>⏳</span>
                  </div>
                  <div className="stat-trend warning">
                    +5%
                  </div>
                </div>
                <div className="stat-content">
                  <h3>Pendientes</h3>
                  <div className="stat-value">{stats.multas_pendientes}</div>
                  <div className="stat-description">
                    <span className="trend-text">Por cobrar</span>
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-header">
                  <div className="stat-icon paid">
                    <span>✅</span>
                  </div>
                  <div className="stat-trend positive">
                    +8%
                  </div>
                </div>
                <div className="stat-content">
                  <h3>Multas Pagadas</h3>
                  <div className="stat-value">{stats.multas_pagadas}</div>
                  <div className="stat-description">
                    <span className="trend-text">Cobradas</span>
                  </div>
                </div>
              </div>

              <div className="stat-card highlight">
                <div className="stat-header">
                  <div className="stat-icon revenue">
                    <span>💰</span>
                  </div>
                  <div className="stat-trend positive">
                    +15%
                  </div>
                </div>
                <div className="stat-content">
                  <h3>Total Recaudado</h3>
                  <div className="stat-value">{formatCurrency(stats.total_recaudado)}</div>
                  <div className="stat-description">
                    <span className="trend-text">Este mes</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Recent Activity & Quick Actions */}
          <div className="content-grid">
            {/* Recent Fines */}
            <section className="recent-fines-section">
              <div className="section-header">
                <h3>Multas Recientes</h3>
                <button 
                  onClick={() => navigate('/fines')}
                  className="view-all-btn"
                >
                  Ver todas →
                </button>
              </div>
              
              <div className="fines-table-container">
                {loadingStats ? (
                  <div className="table-loading">
                    <div className="loading-spinner small"></div>
                    <span>Cargando multas...</span>
                  </div>
                ) : (
                  <table className="fines-table compact">
                    <thead>
                      <tr>
                        <th>Folio</th>
                        <th>Placa</th>
                        <th>Motivo</th>
                        <th>Monto</th>
                        <th>Estado</th>
                        <th>Fecha</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentFines.slice(0, 6).map(fine => (
                        <tr key={fine.id} className="fine-row">
                          <td className="folio">#{fine.id}</td>
                          <td className="placa">
                            <span className="placa-badge">{fine.placa}</span>
                          </td>
                          <td className="motivo">
                            <div className="motivo-text">{fine.motivo}</div>
                          </td>
                          <td className="monto">{formatCurrency(fine.monto)}</td>
                          <td>{getStatusBadge(fine.estado)}</td>
                          <td className="fecha">
                            {new Date(fine.fecha_infraccion).toLocaleDateString('es-MX')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                
                {!loadingStats && recentFines.length === 0 && (
                  <div className="empty-state">
                    <div className="empty-icon">📋</div>
                    <p>No hay multas registradas</p>
                    <button 
                      onClick={() => navigate('/fines/create')}
                      className="btn-primary"
                    >
                      Crear primera multa
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Quick Actions */}
            <section className="quick-actions-section">
              <div className="section-header">
                <h3>Acciones Rápidas</h3>
              </div>
              
              <div className="actions-grid">
                <button 
                  onClick={() => navigate('/fines/create')}
                  className="action-card primary"
                >
                  <div className="action-icon">🚗</div>
                  <div className="action-content">
                    <h4>Nueva Multa</h4>
                    <p>Registrar una nueva infracción</p>
                  </div>
                  <div className="action-arrow">→</div>
                </button>

                <button 
                  onClick={() => navigate('/fines')}
                  className="action-card"
                >
                  <div className="action-icon">📋</div>
                  <div className="action-content">
                    <h4>Gestionar Multas</h4>
                    <p>Ver y editar todas las multas</p>
                  </div>
                  <div className="action-arrow">→</div>
                </button>

                <button 
                  onClick={() => navigate('/fines')}
                  className="action-card"
                >
                  <div className="action-icon">📊</div>
                  <div className="action-content">
                    <h4>Reportes</h4>
                    <p>Generar reportes detallados</p>
                  </div>
                  <div className="action-arrow">→</div>
                </button>

                <button 
                  onClick={loadDashboardData}
                  className="action-card"
                >
                  <div className="action-icon">🔄</div>
                  <div className="action-content">
                    <h4>Actualizar Datos</h4>
                    <p>Sincronizar información</p>
                  </div>
                  <div className="action-arrow">→</div>
                </button>
              </div>

              {/* System Info */}
              <div className="system-info-card">
                <h4>Información del Sistema</h4>
                <div className="system-stats">
                  <div className="system-stat">
                    <span className="stat-label">Usuario:</span>
                    <span className="stat-value">{user.username}</span>
                  </div>
                  <div className="system-stat">
                    <span className="stat-label">Sesión:</span>
                    <span className="stat-value active">Activa</span>
                  </div>
                  <div className="system-stat">
                    <span className="stat-label">2FA:</span>
                    <span className="stat-value enabled">Habilitado</span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;