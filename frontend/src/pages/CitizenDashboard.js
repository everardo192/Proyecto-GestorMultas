import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { finesService } from '../services/finesService';

const CitizenDashboard = () => {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [stats, setStats] = useState({
    total_multas: 0,
    multas_pendientes: 0,
    multas_pagadas: 0,
    total_pagado: 0
  });
  const [myFines, setMyFines] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, loading, navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      loadCitizenData();
    }
  }, [isAuthenticated]);

  const loadCitizenData = async () => {
    try {
      setLoadingData(true);
      const [statsResponse, finesResponse] = await Promise.all([
        finesService.getMyStats(),
        finesService.getMyFines()
      ]);
      
      setStats(statsResponse.data);
      setMyFines(finesResponse.data);
    } catch (error) {
      console.error('Error cargando datos del ciudadano:', error);
    } finally {
      setLoadingData(false);
    }
  };

  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      await logout();
      navigate('/login');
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
                <span className="logo-subtitle">Panel del Ciudadano</span>
              </div>
            </div>
          </div>
          
          <div className="header-right">
            <div className="user-info">
              <div className="user-avatar">
                {user.nombre_completo.split(' ').map(n => n[0]).join('').toUpperCase()}
              </div>
              <div className="user-details">
                <span className="user-name">{user.nombre_completo}</span>
                <span className="user-role">Ciudadano</span>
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
              <div className="nav-header">MENÚ</div>
              <button 
                className="nav-item active"
                onClick={() => navigate('/dashboard')}
              >
                <span className="nav-icon">📊</span>
                <span className="nav-text">Dashboard</span>
              </button>
              <button 
                className="nav-item"
                onClick={() => navigate('/my-fines')}
              >
                <span className="nav-icon">📋</span>
                <span className="nav-text">Mis Multas Completas</span>
              </button>
            </div>
            
            <div className="nav-section">
              <div className="nav-header">INFORMACIÓN</div>
              <div className="system-status">
                <div className="status-item">
                  <span className="status-dot active"></span>
                  <span>Cuenta Activa</span>
                </div>
                <div className="status-item">
                  <span className={`status-dot ${stats.multas_pendientes > 0 ? 'warning' : 'active'}`}></span>
                  <span>{stats.multas_pendientes} Multas Pendientes</span>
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
              <p>Aquí puedes consultar el estado de tus multas de tránsito</p>
            </div>
          </section>

          {/* Stats Grid para Ciudadano */}
          <section className="stats-section">
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-header">
                  <div className="stat-icon total">
                    <span>📄</span>
                  </div>
                </div>
                <div className="stat-content">
                  <h3>Total de Multas</h3>
                  <div className="stat-value">{stats.total_multas}</div>
                  <div className="stat-description">
                    Multas registradas a tu nombre
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-header">
                  <div className="stat-icon pending">
                    <span>⏳</span>
                  </div>
                </div>
                <div className="stat-content">
                  <h3>Pendientes</h3>
                  <div className="stat-value">{stats.multas_pendientes}</div>
                  <div className="stat-description">
                    Por pagar
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-header">
                  <div className="stat-icon paid">
                    <span>✅</span>
                  </div>
                </div>
                <div className="stat-content">
                  <h3>Multas Pagadas</h3>
                  <div className="stat-value">{stats.multas_pagadas}</div>
                  <div className="stat-description">
                    Liquidadas
                  </div>
                </div>
              </div>

              <div className="stat-card highlight">
                <div className="stat-header">
                  <div className="stat-icon revenue">
                    <span>💰</span>
                  </div>
                </div>
                <div className="stat-content">
                  <h3>Total Pagado</h3>
                  <div className="stat-value">{formatCurrency(stats.total_pagado)}</div>
                  <div className="stat-description">
                    Monto total pagado
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Notificación de Multas Pendientes */}
          {stats.multas_pendientes > 0 && (
            <section className="notification-section">
              <div className="notification-card warning">
                <div className="notification-icon">⚠️</div>
                <div className="notification-content">
                  <h3>Tienes {stats.multas_pendientes} multa(s) pendiente(s) de pago</h3>
                  <p>Por favor, revisa la información de tus multas y realiza el pago correspondiente.</p>
                </div>
              </div>
            </section>
          )}

          {/* Mis Multas */}
          <section className="recent-fines-section">
            <div className="section-header">
              <h3>Mis Multas</h3>
              <button 
                onClick={() => navigate('/my-fines')}
                className="view-all-btn"
              >
                Ver todas →
              </button>
            </div>
            
            <div className="fines-table-container">
              {loadingData ? (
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
                      <th>Ubicación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myFines.map(fine => (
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
                        <td className="ubicacion">
                          {fine.municipio}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              
              {!loadingData && myFines.length === 0 && (
                <div className="empty-state">
                  <div className="empty-icon">📋</div>
                  <p>No tienes multas registradas</p>
                  <p className="text-muted">Tus multas aparecerán aquí cuando sean asignadas</p>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default CitizenDashboard;