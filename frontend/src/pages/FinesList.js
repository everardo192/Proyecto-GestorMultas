import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { finesService } from '../services/finesService';
import { reportService } from '../services/reportService'; // ✅ NUEVO
import ReportModal from '../components/ReportModal'; // ✅ NUEVO

const FinesList = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [fines, setFines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingFine, setEditingFine] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [activeFilter, setActiveFilter] = useState('todos');
  const [selectedFines, setSelectedFines] = useState(new Set());
  const [viewMode, setViewMode] = useState('table');
  const [showEditModal, setShowEditModal] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // ✅ NUEVOS ESTADOS PARA REPORTES
  const [showReportModal, setShowReportModal] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);

  // Verificar autenticación
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  // Cargar multas
  useEffect(() => {
    loadFines();
  }, []);

  const loadFines = async () => {
    try {
      setLoading(true);
      const response = await finesService.getAllFines();
      setFines(response.data);
    } catch (error) {
      console.error('Error cargando multas:', error);
      setError('Error al cargar las multas');
    } finally {
      setLoading(false);
    }
  };

  // Filtrar multas
  const filteredFines = fines.filter(fine => {
    const matchesSearch =
      fine.placa.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fine.nombre_completo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fine.motivo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fine.id.toString().includes(searchTerm) ||
      fine.curp.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'todos' || fine.estado === statusFilter;
    const matchesActive = activeFilter === 'todos' ||
      (activeFilter === 'activas' && fine.activo) ||
      (activeFilter === 'inactivas' && !fine.activo);

    return matchesSearch && matchesStatus && matchesActive;
  });

  // Estadísticas rápidas
  const stats = {
    total: filteredFines.length,
    pendientes: filteredFines.filter(f => f.estado === 'pendiente').length,
    pagadas: filteredFines.filter(f => f.estado === 'pagado').length,
    activas: filteredFines.filter(f => f.activo).length
  };

  // Selección múltiple
  const toggleFineSelection = (fineId) => {
    const newSelected = new Set(selectedFines);
    if (newSelected.has(fineId)) {
      newSelected.delete(fineId);
    } else {
      newSelected.add(fineId);
    }
    setSelectedFines(newSelected);
  };

  const selectAllFines = () => {
    if (selectedFines.size === filteredFines.length) {
      setSelectedFines(new Set());
    } else {
      setSelectedFines(new Set(filteredFines.map(fine => fine.id)));
    }
  };

  // Acciones en lote
  const handleBatchAction = async (action, value) => {
    try {
      const promises = Array.from(selectedFines).map(fineId =>
        finesService.updateFine(fineId, { [action]: value })
      );
      await Promise.all(promises);
      await loadFines();
      setSelectedFines(new Set());
    } catch (error) {
      console.error('Error en acción por lote:', error);
      setError('Error al realizar la acción');
    }
  };

  // ✅ NUEVA FUNCIÓN PARA GENERAR REPORTES
  const handleGenerateReport = async (reportType, reportFilters) => {
    try {
      setGeneratingReport(true);

      // Combinar filtros del modal con los filtros actuales
      const combinedFilters = {
        ...reportFilters,
        searchTerm,
        statusFilter,
        activeFilter
      };

      if (reportType === 'pdf') {
        await reportService.generatePDFReport(combinedFilters);
      } else if (reportType === 'excel') {
        await reportService.exportToExcel(combinedFilters);
      }

      // El servicio ya maneja la descarga automática
      setShowReportModal(false);
    } catch (error) {
      console.error('Error generando reporte:', error);
      setError('Error al generar el reporte. Por favor intente nuevamente.');
      throw error;
    } finally {
      setGeneratingReport(false);
    }
  };

  // Iniciar edición
  const handleEdit = (fine) => {
    setEditingFine(fine);
    setEditFormData({
      placa: fine.placa,
      motivo: fine.motivo,
      monto: fine.monto,
      fecha_infraccion: fine.fecha_infraccion,
      hora_infraccion: fine.hora_infraccion,
      nombre_completo: fine.nombre_completo,
      curp: fine.curp,
      telefono: fine.telefono || '',
      email: fine.email,
      calle: fine.calle,
      colonia: fine.colonia,
      municipio: fine.municipio,
      estado: fine.estado,
      activo: fine.activo
    });
    setShowEditModal(true);
  };

  // Cerrar modal de edición
  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setEditingFine(null);
    setEditFormData({});
    setSaveLoading(false);
  };

  // Manejar cambios en el formulario de edición
  const handleEditChange = (field, value) => {
    setEditFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Guardar cambios
  const handleSaveEdit = async () => {
    if (!editingFine) return;

    try {
      setSaveLoading(true);
      await finesService.updateFine(editingFine.id, editFormData);
      await loadFines();
      handleCloseEditModal();
    } catch (error) {
      console.error('Error actualizando multa:', error);
      setError('Error al actualizar la multa');
    } finally {
      setSaveLoading(false);
    }
  };

  // Cambiar estado activo/inactivo
  const handleToggleStatus = async (fineId, currentStatus) => {
    try {
      await finesService.toggleFineStatus(fineId, !currentStatus);
      await loadFines();
    } catch (error) {
      console.error('Error cambiando estado:', error);
      setError('Error al cambiar el estado de la multa');
    }
  };

  // Cambiar estado de pago
  const handleStatusChange = async (fineId, newStatus) => {
    try {
      await finesService.updateFineStatus(fineId, newStatus);
      await loadFines();
    } catch (error) {
      console.error('Error cambiando estado de pago:', error);
      setError('Error al cambiar el estado de pago');
    }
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
                <h1>Gestión de Multas</h1>
                <span className="logo-subtitle">Administración completa</span>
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
                <span className="user-role">Administrador</span>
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
            </div>

            <div className="nav-section">
              <div className="nav-header">VISTA</div>
              <div className="view-toggle">
                <button
                  className={`view-btn ${viewMode === 'table' ? 'active' : ''}`}
                  onClick={() => setViewMode('table')}
                >
                  <span className="view-icon">📊</span>
                  Tabla
                </button>
                <button
                  className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                  onClick={() => setViewMode('grid')}
                >
                  <span className="view-icon">🟰</span>
                  Grid
                </button>
              </div>
            </div>
          </nav>
        </aside>

        {/* Content Area */}
        <main className="dashboard-content">
          {/* Header Section */}
          <section className="content-header">
            <div className="header-main">
              <h2>Gestión de Multas</h2>
              <p>Administra y supervisa todas las infracciones registradas</p>
            </div>
            <div className="header-actions">
              <button
                onClick={() => navigate('/fines/create')}
                className="btn-primary large"
              >
                <span className="btn-icon">🚗</span>
                Nueva Multa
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
                  <div className="stat-value">{stats.total}</div>
                  <div className="stat-label">Total Multas</div>
                </div>
              </div>

              <div className="stat-card mini">
                <div className="stat-icon pending">
                  <span>⏳</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{stats.pendientes}</div>
                  <div className="stat-label">Pendientes</div>
                </div>
              </div>

              <div className="stat-card mini">
                <div className="stat-icon paid">
                  <span>✅</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{stats.pagadas}</div>
                  <div className="stat-label">Pagadas</div>
                </div>
              </div>

              <div className="stat-card mini">
                <div className="stat-icon active">
                  <span>🟢</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{stats.activas}</div>
                  <div className="stat-label">Activas</div>
                </div>
              </div>
            </div>
          </section>

          {/* Filters and Search */}
          <section className="filters-section">
            <div className="search-container">
              <div className="search-box">
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  placeholder="Buscar por placa, nombre, motivo, folio o CURP..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="clear-search"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div className="filters-container">
              <div className="filter-group">
                <label>Estado:</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="todos">Todos los estados</option>
                  <option value="pendiente">Pendientes</option>
                  <option value="pagado">Pagadas</option>
                  <option value="vencido">Vencidas</option>
                </select>
              </div>

              <div className="filter-group">
                <label>Actividad:</label>
                <select
                  value={activeFilter}
                  onChange={(e) => setActiveFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="todos">Todas</option>
                  <option value="activas">Solo activas</option>
                  <option value="inactivas">Solo inactivas</option>
                </select>
              </div>
            </div>

            {/* Batch Actions */}
            {selectedFines.size > 0 && (
              <div className="batch-actions">
                <span className="batch-count">{selectedFines.size} seleccionadas</span>
                <div className="batch-buttons">
                  <button
                    onClick={() => handleBatchAction('estado', 'pagado')}
                    className="btn-success"
                  >
                    Marcar como Pagado
                  </button>
                  <button
                    onClick={() => handleBatchAction('estado', 'pendiente')}
                    className="btn-warning"
                  >
                    Marcar Pendiente
                  </button>
                  <button
                    onClick={() => handleBatchAction('activo', false)}
                    className="btn-danger"
                  >
                    Desactivar
                  </button>
                  <button
                    onClick={() => setSelectedFines(new Set())}
                    className="btn-secondary"
                  >
                    Limpiar
                  </button>
                </div>
              </div>
            )}
          </section>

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
            {viewMode === 'table' ? (
              /* Table View */
              <div className="table-container">
                <div className="table-wrapper">
                  <table className="fines-table professional">
                    <thead>
                      <tr>
                        <th className="checkbox-cell">
                          <input
                            type="checkbox"
                            checked={selectedFines.size === filteredFines.length && filteredFines.length > 0}
                            onChange={selectAllFines}
                            className="row-checkbox"
                          />
                        </th>
                        <th>Folio</th>
                        <th>Vehículo</th>
                        <th>Infracción</th>
                        <th>Ciudadano</th>
                        <th>Estado</th>
                        <th>Activo</th>
                        <th>Fecha</th>
                        <th className="actions-cell">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredFines.map(fine => (
                        <tr key={fine.id} className={!fine.activo ? 'inactive-row' : ''}>
                          <td className="checkbox-cell">
                            <input
                              type="checkbox"
                              checked={selectedFines.has(fine.id)}
                              onChange={() => toggleFineSelection(fine.id)}
                              className="row-checkbox"
                            />
                          </td>

                          <td className="folio-cell">
                            <div className="folio-badge">#{fine.id}</div>
                          </td>

                          <td className="vehicle-cell">
                            <div className="placa">{fine.placa}</div>
                            <div className="vehicle-meta">{fine.municipio}</div>
                          </td>

                          <td className="infraction-cell">
                            <div className="motivo">{fine.motivo}</div>
                            <div className="monto">{formatCurrency(fine.monto)}</div>
                          </td>

                          <td className="citizen-cell">
                            <div className="citizen-name">{fine.nombre_completo}</div>
                            <div className="citizen-meta">{fine.curp}</div>
                            <div className="citizen-contact">{fine.email}</div>
                          </td>

                          <td className="status-cell">
                            <select
                              value={fine.estado}
                              onChange={(e) => handleStatusChange(fine.id, e.target.value)}
                              className="status-select professional"
                            >
                              <option value="pendiente">Pendiente</option>
                              <option value="pagado">Pagado</option>
                              <option value="vencido">Vencido</option>
                            </select>
                          </td>

                          <td className="active-cell">
                            <button
                              onClick={() => handleToggleStatus(fine.id, fine.activo)}
                              className={`toggle-btn professional ${fine.activo ? 'active' : 'inactive'}`}
                              title={fine.activo ? 'Desactivar' : 'Activar'}
                            >
                              {fine.activo ? '🟢' : '🔴'}
                            </button>
                          </td>

                          <td className="date-cell">
                            <div className="date">{formatDate(fine.fecha_infraccion)}</div>
                            <div className="time">{fine.hora_infraccion}</div>
                          </td>

                          <td className="actions-cell">
                            <div className="action-buttons compact">
                              <button
                                onClick={() => handleEdit(fine)}
                                className="btn-edit professional"
                                title="Editar multa"
                              >
                                <span className="btn-icon">✏️</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {filteredFines.length === 0 && (
                    <div className="empty-state professional">
                      <div className="empty-icon">📋</div>
                      <h3>No se encontraron multas</h3>
                      <p>
                        {searchTerm || statusFilter !== 'todos' || activeFilter !== 'todos'
                          ? 'Prueba ajustando los filtros de búsqueda'
                          : 'Comienza registrando la primera multa en el sistema'
                        }
                      </p>
                      <button
                        onClick={() => navigate('/fines/create')}
                        className="btn-primary"
                      >
                        🚗 Crear Primera Multa
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Grid View */
              <div className="grid-container">
                <div className="fines-grid">
                  {filteredFines.map(fine => (
                    <div key={fine.id} className={`fine-card ${!fine.activo ? 'inactive' : ''}`}>
                      <div className="card-header">
                        <div className="card-placa">{fine.placa}</div>
                        <div className="card-folio">#{fine.id}</div>
                      </div>

                      <div className="card-content">
                        <div className="card-motivo">{fine.motivo}</div>
                        <div className="card-monto">{formatCurrency(fine.monto)}</div>

                        <div className="card-citizen">
                          <div className="citizen-name">{fine.nombre_completo}</div>
                          <div className="citizen-curp">{fine.curp}</div>
                        </div>

                        <div className="card-meta">
                          <div className="meta-item">
                            <span className="meta-label">Fecha:</span>
                            <span className="meta-value">{formatDate(fine.fecha_infraccion)}</span>
                          </div>
                          <div className="meta-item">
                            <span className="meta-label">Hora:</span>
                            <span className="meta-value">{fine.hora_infraccion}</span>
                          </div>
                          <div className="meta-item">
                            <span className="meta-label">Ubicación:</span>
                            <span className="meta-value">{fine.municipio}</span>
                          </div>
                        </div>
                      </div>

                      <div className="card-footer">
                        <select
                          value={fine.estado}
                          onChange={(e) => handleStatusChange(fine.id, e.target.value)}
                          className="status-select compact"
                        >
                          <option value="pendiente">Pendiente</option>
                          <option value="pagado">Pagado</option>
                          <option value="vencido">Vencido</option>
                        </select>

                        <div className="card-actions">
                          <button
                            onClick={() => handleToggleStatus(fine.id, fine.activo)}
                            className={`toggle-btn compact ${fine.activo ? 'active' : 'inactive'}`}
                          >
                            {fine.activo ? '🟢' : '🔴'}
                          </button>
                          <button
                            onClick={() => handleEdit(fine)}
                            className="btn-edit compact"
                          >
                            ✏️
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {filteredFines.length === 0 && (
                  <div className="empty-state professional">
                    <div className="empty-icon">📋</div>
                    <h3>No se encontraron multas</h3>
                    <p>No hay multas que coincidan con los criterios actuales</p>
                    <button
                      onClick={() => navigate('/fines/create')}
                      className="btn-primary"
                    >
                      🚗 Crear Nueva Multa
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Pagination and Summary */}
          <section className="content-footer">
            <div className="results-summary">
              Mostrando <strong>{filteredFines.length}</strong> de <strong>{fines.length}</strong> multas
            </div>

            {/* ✅ SECCIÓN ACTUALIZADA CON BOTÓN DE REPORTES */}
            <div className="export-actions">
              <button
                onClick={() => setShowReportModal(true)}
                className="btn-primary"
                disabled={generatingReport || filteredFines.length === 0}
              >
                {generatingReport ? (
                  <>
                    <div className="loading-spinner small white"></div>
                    Generando...
                  </>
                ) : (
                  <>
                    📊 Generar Reporte
                  </>
                )}
              </button>
            </div>
          </section>
        </main>
      </div>

      {/* Modal de Edición */}
      {showEditModal && editingFine && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3>Editar Multa #{editingFine.id}</h3>
              <button
                onClick={handleCloseEditModal}
                className="modal-close"
              >
                ✕
              </button>
            </div>

            <div className="modal-content">
              <div className="edit-form">
                <div className="form-section">
                  <h4 className="section-title">🚗 Información del Vehículo</h4>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Placa *</label>
                      <input
                        type="text"
                        value={editFormData.placa || ''}
                        onChange={(e) => handleEditChange('placa', e.target.value)}
                        className="form-input"
                        placeholder="Ej: ABC123"
                      />
                    </div>

                    <div className="form-group">
                      <label>Monto *</label>
                      <input
                        type="number"
                        value={editFormData.monto || ''}
                        onChange={(e) => handleEditChange('monto', parseFloat(e.target.value))}
                        className="form-input"
                        step="0.01"
                        min="0"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Motivo de la Multa *</label>
                    <textarea
                      value={editFormData.motivo || ''}
                      onChange={(e) => handleEditChange('motivo', e.target.value)}
                      className="form-textarea"
                      rows="3"
                      placeholder="Describa el motivo de la infracción..."
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Fecha de Infracción *</label>
                      <input
                        type="date"
                        value={editFormData.fecha_infraccion || ''}
                        onChange={(e) => handleEditChange('fecha_infraccion', e.target.value)}
                        className="form-input"
                      />
                    </div>

                    <div className="form-group">
                      <label>Hora de Infracción *</label>
                      <input
                        type="time"
                        value={editFormData.hora_infraccion || ''}
                        onChange={(e) => handleEditChange('hora_infraccion', e.target.value)}
                        className="form-input"
                      />
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h4 className="section-title">👤 Información del Ciudadano</h4>
                  <div className="form-group">
                    <label>Nombre Completo *</label>
                    <input
                      type="text"
                      value={editFormData.nombre_completo || ''}
                      onChange={(e) => handleEditChange('nombre_completo', e.target.value)}
                      className="form-input"
                      placeholder="Nombre completo del infractor"
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>CURP *</label>
                      <input
                        type="text"
                        value={editFormData.curp || ''}
                        onChange={(e) => handleEditChange('curp', e.target.value)}
                        className="form-input"
                        placeholder="Clave Única de Registro de Población"
                      />
                    </div>

                    <div className="form-group">
                      <label>Teléfono</label>
                      <input
                        type="tel"
                        value={editFormData.telefono || ''}
                        onChange={(e) => handleEditChange('telefono', e.target.value)}
                        className="form-input"
                        placeholder="Número de contacto"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      value={editFormData.email || ''}
                      onChange={(e) => handleEditChange('email', e.target.value)}
                      className="form-input"
                      placeholder="correo@ejemplo.com"
                    />
                  </div>
                </div>

                <div className="form-section">
                  <h4 className="section-title">📍 Ubicación de la Infracción</h4>
                  <div className="form-group">
                    <label>Calle *</label>
                    <input
                      type="text"
                      value={editFormData.calle || ''}
                      onChange={(e) => handleEditChange('calle', e.target.value)}
                      className="form-input"
                      placeholder="Nombre de la calle"
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Colonia *</label>
                      <input
                        type="text"
                        value={editFormData.colonia || ''}
                        onChange={(e) => handleEditChange('colonia', e.target.value)}
                        className="form-input"
                        placeholder="Colonia o sector"
                      />
                    </div>

                    <div className="form-group">
                      <label>Municipio *</label>
                      <input
                        type="text"
                        value={editFormData.municipio || ''}
                        onChange={(e) => handleEditChange('municipio', e.target.value)}
                        className="form-input"
                        placeholder="Municipio o delegación"
                      />
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h4 className="section-title">⚙️ Configuración</h4>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Estado</label>
                      <select
                        value={editFormData.estado || 'pendiente'}
                        onChange={(e) => handleEditChange('estado', e.target.value)}
                        className="form-select"
                      >
                        <option value="pendiente">Pendiente</option>
                        <option value="pagado">Pagado</option>
                        <option value="vencido">Vencido</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Estado de Actividad</label>
                      <select
                        value={editFormData.activo ? 'true' : 'false'}
                        onChange={(e) => handleEditChange('activo', e.target.value === 'true')}
                        className="form-select"
                      >
                        <option value="true">Activa</option>
                        <option value="false">Inactiva</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                onClick={handleCloseEditModal}
                className="btn-secondary"
                disabled={saveLoading}
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveEdit}
                className="btn-primary"
                disabled={saveLoading}
              >
                {saveLoading ? (
                  <>
                    <div className="loading-spinner small white"></div>
                    Guardando...
                  </>
                ) : (
                  '💾 Guardar Cambios'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ MODAL DE REPORTES */}
      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        onGenerateReport={handleGenerateReport}
        filters={{
          searchTerm,
          statusFilter,
          activeFilter
        }}
      />
    </div>
  );
};

export default FinesList;