import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { finesService } from '../services/finesService';
import FinePaymentDetail from '../components/FinePaymentDetail';

const CitizenFinesList = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [fines, setFines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    total_multas: 0,
    multas_pendientes: 0,
    multas_pagadas: 0,
    total_pagado: 0
  });

  // Estados para el modal de pago
  const [selectedFine, setSelectedFine] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Verificar autenticación
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  // Cargar multas del ciudadano
  useEffect(() => {
    loadFines();
  }, []);

  const loadFines = async () => {
    try {
      setLoading(true);
      const [finesResponse, statsResponse] = await Promise.all([
        finesService.getMyFines(),
        finesService.getMyStats()
      ]);

      setFines(finesResponse.data);
      setStats(statsResponse.data);
    } catch (error) {
      console.error('Error cargando multas:', error);
      setError('Error al cargar las multas');
    } finally {
      setLoading(false);
    }
  };

  // Función para manejar el pago de una multa
  const handlePayFine = (fine) => {
    // Guardar ID de multa en localStorage para el proceso de pago
    localStorage.setItem('current_fine_id', fine.id);
    setSelectedFine(fine);
    setShowPaymentModal(true);
  };

  // Función para cerrar el modal y recargar multas
  const handleClosePaymentModal = () => {
    setShowPaymentModal(false);
    setSelectedFine(null);
    localStorage.removeItem('current_fine_id');
    // Recargar las multas para reflejar cambios
    loadFines();
  };

  const getStatusBadge = (estado) => {
    const statusConfig = {
      pendiente: { class: 'status-pending', text: 'Pendiente', icon: '⏳' },
      pagado: { class: 'status-paid', text: 'Pagado', icon: '✅' },
      vencido: { class: 'status-expired', text: 'Vencido', icon: '⚠️' }
    };

    const config = statusConfig[estado] || { class: 'status-default', text: estado, icon: '❓' };
    return (
      <span className={`status-badge ${config.class}`}>
        <span className="status-icon">{config.icon}</span>
        {config.text}
      </span>
    );
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="professional-dashboard">
        <div className="dashboard-loading">
          <div className="loading-spinner"></div>
          <p>Cargando multas...</p>
        </div>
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
              <div className="logo-icon">📋</div>
              <div className="logo-text">
                <h1>Mis Multas</h1>
                <span className="logo-subtitle">Consulta y gestión de tus multas</span>
              </div>
            </div>
          </div>

          <div className="header-right">
            <div className="user-info">
              <div className="user-avatar">
                {user?.nombre_completo?.split(' ').map(n => n[0]).join('').toUpperCase()}
              </div>
              <div className="user-details">
                <span className="user-name">{user?.nombre_completo}</span>
                <span className="user-role">Ciudadano</span>
              </div>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="logout-btn"
            >
              ←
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
              <div className="nav-header">NAVEGACIÓN</div>
              <button
                className="nav-item"
                onClick={() => navigate('/dashboard')}
              >
                <span className="nav-icon">📊</span>
                <span className="nav-text">Dashboard</span>
              </button>
              <button
                className="nav-item active"
              >
                <span className="nav-icon">📋</span>
                <span className="nav-text">Mis Multas</span>
              </button>
            </div>

            <div className="nav-section">
              <div className="nav-header">ESTADÍSTICAS</div>
              <div className="system-status">
                <div className="status-item">
                  <span className="status-dot active"></span>
                  <span>Total: {stats.total_multas}</span>
                </div>
                <div className="status-item">
                  <span className={`status-dot ${stats.multas_pendientes > 0 ? 'warning' : 'active'}`}></span>
                  <span>Pendientes: {stats.multas_pendientes}</span>
                </div>
                <div className="status-item">
                  <span className="status-dot active"></span>
                  <span>Pagadas: {stats.multas_pagadas}</span>
                </div>
              </div>
            </div>
          </nav>
        </aside>

        {/* Content Area */}
        <main className="dashboard-content">
          {/* Header Section */}
          <section className="content-header">
            <div className="header-main">
              <h2>Mis Multas de Tránsito</h2>
              <p>Consulta el detalle de todas las multas asignadas a tu nombre</p>
            </div>
            <div className="header-actions">
              <button
                onClick={loadFines}
                className="btn-primary large"
              >
                <span className="btn-icon">🔄</span>
                Actualizar
              </button>
            </div>
          </section>

          {/* Stats Overview */}
          <section className="stats-overview">
            <div className="stats-grid compact">
              <div className="stat-card mini">
                <div className="stat-icon">
                  <span>📄</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{stats.total_multas}</div>
                  <div className="stat-label">Total Multas</div>
                </div>
              </div>

              <div className="stat-card mini">
                <div className="stat-icon pending">
                  <span>⏳</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{stats.multas_pendientes}</div>
                  <div className="stat-label">Pendientes</div>
                </div>
              </div>

              <div className="stat-card mini">
                <div className="stat-icon paid">
                  <span>✅</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{stats.multas_pagadas}</div>
                  <div className="stat-label">Pagadas</div>
                </div>
              </div>

              <div className="stat-card mini">
                <div className="stat-icon revenue">
                  <span>💰</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{formatCurrency(stats.total_pagado)}</div>
                  <div className="stat-label">Total Pagado</div>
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
                  <p>Puedes realizar el pago en línea haciendo clic en el botón "Pagar" de cada multa.</p>
                </div>
              </div>
            </section>
          )}

          {/* Error Message */}
          {error && (
            <div className="error-message professional">
              <div className="error-content">
                <span className="error-icon">⚠️</span>
                {error}
              </div>
              <button
                onClick={() => setError('')}
                className="error-close"
              >
                ✕
              </button>
            </div>
          )}

          {/* Fines Content */}
          <section className="fines-content">
            <div className="table-container">
              <div className="table-wrapper">
                <table className="fines-table professional">
                  <thead>
                    <tr>
                      <th>Folio</th>
                      <th>Vehículo</th>
                      <th>Infracción</th>
                      <th>Monto</th>
                      <th>Estado</th>
                      <th>Fecha</th>
                      <th>Hora</th>
                      <th>Ubicación</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fines.map(fine => (
                      <tr key={fine.id} className="fine-row">
                        <td className="folio-cell">
                          <div className="folio-badge">#{fine.id}</div>
                        </td>

                        <td className="vehicle-cell">
                          <div className="placa">{fine.placa}</div>
                        </td>

                        <td className="infraction-cell">
                          <div className="motivo">{fine.motivo}</div>
                        </td>

                        <td className="monto-cell">
                          <div className="monto">{formatCurrency(fine.monto)}</div>
                        </td>

                        <td className="status-cell">
                          {getStatusBadge(fine.estado)}
                        </td>

                        <td className="date-cell">
                          <div className="date">{formatDate(fine.fecha_infraccion)}</div>
                        </td>

                        <td className="time-cell">
                          <div className="time">{fine.hora_infraccion}</div>
                        </td>

                        <td className="location-cell">
                          <div className="location">
                            {fine.calle}, {fine.colonia}, {fine.municipio}
                          </div>
                        </td>

                        <td className="actions-cell">
                          {fine.estado === 'pendiente' ? (
                            <button
                              onClick={() => handlePayFine(fine)}
                              className="btn-pay"
                              title="Pagar multa"
                            >
                              💳 Pagar
                            </button>
                          ) : fine.estado === 'pagado' ? (
                            <span className="paid-badge">✅ Pagada</span>
                          ) : (
                            <span className="status-badge status-default">{fine.estado}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {fines.length === 0 && (
                  <div className="empty-state professional">
                    <div className="empty-icon">📋</div>
                    <h3>No tienes multas registradas</h3>
                    <p>Actualmente no hay multas asignadas a tu nombre en el sistema.</p>
                    <p className="text-muted">Las multas aparecerán aquí cuando sean registradas por el administrador.</p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Información de Contacto */}
          <section className="info-section">
            <div className="info-card">
              <h3>📞 Información de Contacto</h3>
              <div className="info-content">
                <p>Si tienes dudas sobre tus multas, puedes contactarnos:</p>
                <div className="contact-info">
                  <div className="contact-item">
                    <strong>Teléfono:</strong> (555) 123-4567
                  </div>
                  <div className="contact-item">
                    <strong>Email:</strong> multas@transito.gob.mx
                  </div>
                  <div className="contact-item">
                    <strong>Horario:</strong> Lunes a Viernes 8:00 - 16:00
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* Modal de Pago */}
      {showPaymentModal && selectedFine && (
        <FinePaymentDetail
          fine={selectedFine}
          onClose={handleClosePaymentModal}
        />
      )}
    </div>
  );
};

export default CitizenFinesList;