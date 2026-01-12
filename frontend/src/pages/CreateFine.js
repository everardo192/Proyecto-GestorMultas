import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { finesService } from '../services/finesService';
import { authService } from '../services/authService';
import { locationService } from '../services/locationService';
import { useAuth } from '../context/AuthContext';
import DiscountSelector from '../components/DiscountSelector';

const CreateFine = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [citizens, setCitizens] = useState([]);
  const [loadingCitizens, setLoadingCitizens] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [discountApplied, setDiscountApplied] = useState(false);
  
  const [formData, setFormData] = useState({
    // Información del Vehículo
    placa: '',
    motivo: '',
    monto: '',
    fecha_infraccion: new Date().toISOString().split('T')[0],
    hora_infraccion: new Date().toTimeString().slice(0, 5),
    
    // Información del Ciudadano
    nombre_completo: '',
    curp: '',
    telefono: '',
    email: '',
    
    // Ubicación
    calle: '',
    colonia: '',
    municipio: '',
    
    // Asignación a usuario
    usuario_id: '',
    
    // Campos de descuento
    descuento_tipo: null,
    descuento_porcentaje: null,
    descuento_monto: null,
    monto_final: null,
    datos_descuento: null
  });

  // Cargar lista de ciudadanos
  useEffect(() => {
    if (user?.rol === 'administrador') {
      loadCitizens();
    }
  }, [user]);

  const loadCitizens = async () => {
    try {
      setLoadingCitizens(true);
      console.log('🔄 [CREATE_FINE] Cargando lista de ciudadanos...');
      
      const response = await authService.getCitizens();
      
      let citizensData = response.data;
      
      if (!citizensData) {
        console.log('⚠️ [CREATE_FINE] Respuesta vacía de ciudadanos');
        citizensData = [];
      } else if (!Array.isArray(citizensData)) {
        console.log('⚠️ [CREATE_FINE] La respuesta no es un array:', typeof citizensData);
        if (citizensData.citizens && Array.isArray(citizensData.citizens)) {
          citizensData = citizensData.citizens;
        } else if (citizensData.data && Array.isArray(citizensData.data)) {
          citizensData = citizensData.data;
        } else {
          console.log('⚠️ [CREATE_FINE] No se pudo extraer array de ciudadanos, usando array vacío');
          citizensData = [];
        }
      }
      
      console.log(`✅ [CREATE_FINE] ${citizensData.length} ciudadanos cargados`);
      setCitizens(citizensData);
      
    } catch (error) {
      console.error('❌ [CREATE_FINE] Error cargando ciudadanos:', error);
      setErrors({ 
        submit: 'Error al cargar la lista de ciudadanos' 
      });
      setCitizens([]);
    } finally {
      setLoadingCitizens(false);
    }
  };

  const handleAutoCompleteLocation = async () => {
    try {
      setLocationLoading(true);
      console.log('📍 [CREATE_FINE] Autocompletando ubicación...');
      
      const address = await locationService.autoCompleteLocation();
      
      setFormData(prev => ({
        ...prev,
        calle: address.calle,
        colonia: address.colonia,
        municipio: address.municipio
      }));
      
      console.log('✅ [CREATE_FINE] Ubicación autocompletada:', address);
      
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.calle;
        delete newErrors.colonia;
        delete newErrors.municipio;
        return newErrors;
      });
      
    } catch (error) {
      console.error('❌ [CREATE_FINE] Error autocompletando ubicación:', error);
      
      let errorMessage = 'No se pudo autocompletar la ubicación.';
      
      if (error.message.includes('denied')) {
        errorMessage = 'Permiso de ubicación denegado. Por favor, permite el acceso a tu ubicación.';
      } else if (error.message.includes('unavailable')) {
        errorMessage = 'Ubicación no disponible. Verifica tu conexión GPS.';
      } else if (error.message.includes('timeout')) {
        errorMessage = 'Tiempo de espera agotado. Intenta nuevamente.';
      }
      
      alert(errorMessage + ' Por favor, ingrésala manualmente.');
    } finally {
      setLocationLoading(false);
    }
  };

  // Manejar cuando se aplica un descuento
  const handleDiscountApplied = (discountData) => {
    console.log('💰 [CREATE_FINE] Descuento aplicado:', discountData);
    setDiscountApplied(true);
    
    setFormData(prev => ({
      ...prev,
      descuento_tipo: discountData.fine.descuento_tipo,
      descuento_porcentaje: discountData.fine.descuento_porcentaje,
      descuento_monto: discountData.fine.descuento_monto,
      monto_final: discountData.fine.monto_final,
      datos_descuento: discountData.fine.datos_descuento
    }));
  };

  // Manejar cuando se remueve un descuento
  const handleDiscountRemoved = (fineData) => {
    console.log('🔄 [CREATE_FINE] Descuento removido');
    setDiscountApplied(false);
    
    setFormData(prev => ({
      ...prev,
      descuento_tipo: null,
      descuento_porcentaje: null,
      descuento_monto: null,
      monto_final: prev.monto,
      datos_descuento: null
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Si se cambia el monto y hay descuento aplicado, actualizar también monto_final
    if (name === 'monto' && !discountApplied) {
      setFormData(prev => ({
        ...prev,
        monto_final: value
      }));
    }
    
    // Si se selecciona un ciudadano, autocompletar sus datos
    if (name === 'usuario_id' && value) {
      const selectedCitizen = citizens.find(c => c.id === parseInt(value));
      if (selectedCitizen) {
        console.log('👤 [CREATE_FINE] Ciudadano seleccionado:', {
          id: selectedCitizen.id,
          nombre: selectedCitizen.nombre_completo,
          email: selectedCitizen.email
        });
        
        setFormData(prev => ({
          ...prev,
          nombre_completo: selectedCitizen.nombre_completo,
          email: selectedCitizen.email
        }));
      }
    }
    
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Validación de vehículo
    if (!formData.placa.trim()) newErrors.placa = 'La placa es requerida';
    if (!formData.motivo.trim()) newErrors.motivo = 'El motivo es requerido';
    if (!formData.monto || formData.monto <= 0) newErrors.monto = 'El monto debe ser mayor a 0';
    if (!formData.fecha_infraccion) newErrors.fecha_infraccion = 'La fecha es requerida';
    if (!formData.hora_infraccion) newErrors.hora_infraccion = 'La hora es requerida';

    // Validación de ciudadano
    if (!formData.nombre_completo.trim()) newErrors.nombre_completo = 'El nombre completo es requerido';
    if (!formData.curp.trim()) newErrors.curp = 'El CURP es requerido';
    if (!formData.telefono.trim()) newErrors.telefono = 'El teléfono es requerido';
    if (!formData.email.trim()) newErrors.email = 'El email es requerido';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email inválido';

    // Validación de ubicación
    if (!formData.calle.trim()) newErrors.calle = 'La calle es requerida';
    if (!formData.colonia.trim()) newErrors.colonia = 'La colonia es requerida';
    if (!formData.municipio.trim()) newErrors.municipio = 'El municipio es requerido';

    // Validación de asignación (solo para administradores)
    if (user?.rol === 'administrador' && !formData.usuario_id) {
      newErrors.usuario_id = 'Debe seleccionar un ciudadano';
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    console.log('📝 [CREATE_FINE] Enviando formulario de multa:', {
      placa: formData.placa,
      monto: formData.monto,
      monto_final: formData.monto_final,
      descuento_aplicado: discountApplied,
      descuento_monto: formData.descuento_monto,
      usuario_id: formData.usuario_id
    });

    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      console.log('❌ [CREATE_FINE] Errores de validación:', formErrors);
      setErrors(formErrors);
      setLoading(false);
      return;
    }

    try {
      console.log('🚀 [CREATE_FINE] Creando multa...');
      
      // Preparar datos para enviar - asegurarse de incluir campos de descuento
      const dataToSend = {
        ...formData,
        // Asegurar que monto_final tenga un valor
        monto_final: formData.monto_final || formData.monto,
        // Si hay datos_descuento, asegurar que sea un objeto
        datos_descuento: formData.datos_descuento ? 
          (typeof formData.datos_descuento === 'string' ? 
            JSON.parse(formData.datos_descuento) : 
            formData.datos_descuento) : 
          null
      };
      
      await finesService.createFine(dataToSend);
      
      console.log('✅ [CREATE_FINE] Multa creada exitosamente');
      
      const successMessage = discountApplied ? 
        `Multa creada exitosamente con descuento de $${formData.descuento_monto}. Notificación enviada al ciudadano.` :
        'Multa creada exitosamente y notificación enviada al ciudadano.';
      
      navigate('/dashboard', { 
        state: { 
          message: successMessage,
          type: 'success'
        }
      });
    } catch (error) {
      console.error('❌ [CREATE_FINE] Error creando multa:', error);
      const errorMessage = error.response?.data?.error || 'Error al crear la multa';
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    console.log('↩️ [CREATE_FINE] Cancelando creación de multa');
    navigate('/dashboard');
  };

  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: '700px' }}>
        <div className="auth-avatar-container">
          <img 
            src="https://cdn-icons-png.flaticon.com/512/2830/2830284.png" 
            alt="Traffic Fine" 
            className="auth-avatar"
          />
        </div>

        <h2>Crear Nueva Multa</h2>
        
        {errors.submit && (
          <div className="error-message">{errors.submit}</div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Selector de Ciudadano (solo para administradores) */}
          {user?.rol === 'administrador' && (
            <div className="form-section">
              <h3 className="section-title">👤 Asignar a Ciudadano</h3>
              <div className="form-group">
                <label>Seleccionar Ciudadano *</label>
                <select
                  name="usuario_id"
                  value={formData.usuario_id}
                  onChange={handleChange}
                  className={errors.usuario_id ? 'error citizen-select' : 'citizen-select'}
                  disabled={loadingCitizens}
                >
                  <option value="">Selecciona un ciudadano</option>
                  {Array.isArray(citizens) && citizens.map(citizen => (
                    <option key={citizen.id} value={citizen.id}>
                      {citizen.nombre_completo} - {citizen.email}
                    </option>
                  ))}
                </select>
                {errors.usuario_id && <span className="field-error">{errors.usuario_id}</span>}
                {loadingCitizens && <span className="field-info">Cargando ciudadanos...</span>}
                {!loadingCitizens && Array.isArray(citizens) && citizens.length === 0 && (
                  <span className="field-info">No hay ciudadanos registrados</span>
                )}
              </div>
            </div>
          )}

          {/* Información del Vehículo */}
          <div className="form-section">
            <h3 className="section-title">🚗 Información del Vehículo</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Placa *</label>
                <input
                  type="text"
                  name="placa"
                  value={formData.placa}
                  onChange={handleChange}
                  className={errors.placa ? 'error' : ''}
                  placeholder="Ej: ABC123"
                  maxLength="10"
                />
                {errors.placa && <span className="field-error">{errors.placa}</span>}
              </div>

              <div className="form-group">
                <label>Monto *</label>
                <input
                  type="number"
                  name="monto"
                  value={formData.monto}
                  onChange={handleChange}
                  className={errors.monto ? 'error' : ''}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                />
                {errors.monto && <span className="field-error">{errors.monto}</span>}
              </div>
            </div>

            <div className="form-group">
              <label>Motivo de la Multa *</label>
              <textarea
                name="motivo"
                value={formData.motivo}
                onChange={handleChange}
                className={errors.motivo ? 'error' : ''}
                placeholder="Describa el motivo de la infracción..."
                rows="3"
              />
              {errors.motivo && <span className="field-error">{errors.motivo}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Fecha de Infracción *</label>
                <input
                  type="date"
                  name="fecha_infraccion"
                  value={formData.fecha_infraccion}
                  onChange={handleChange}
                  className={errors.fecha_infraccion ? 'error' : ''}
                />
                {errors.fecha_infraccion && <span className="field-error">{errors.fecha_infraccion}</span>}
              </div>

              <div className="form-group">
                <label>Hora de Infracción *</label>
                <input
                  type="time"
                  name="hora_infraccion"
                  value={formData.hora_infraccion}
                  onChange={handleChange}
                  className={errors.hora_infraccion ? 'error' : ''}
                />
                {errors.hora_infraccion && <span className="field-error">{errors.hora_infraccion}</span>}
              </div>
            </div>
          </div>

          {/* Información del Ciudadano */}
          <div className="form-section">
            <h3 className="section-title">👤 Información del Ciudadano</h3>
            <div className="form-group">
              <label>Nombre Completo *</label>
              <input
                type="text"
                name="nombre_completo"
                value={formData.nombre_completo}
                onChange={handleChange}
                className={errors.nombre_completo ? 'error' : ''}
                placeholder="Nombre completo del infractor"
                readOnly={user?.rol === 'administrador' && formData.usuario_id}
              />
              {errors.nombre_completo && <span className="field-error">{errors.nombre_completo}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>CURP *</label>
                <input
                  type="text"
                  name="curp"
                  value={formData.curp}
                  onChange={handleChange}
                  className={errors.curp ? 'error' : ''}
                  placeholder="Clave Única de Registro de Población"
                  maxLength="18"
                />
                {errors.curp && <span className="field-error">{errors.curp}</span>}
              </div>

              <div className="form-group">
                <label>Teléfono *</label>
                <input
                  type="tel"
                  name="telefono"
                  value={formData.telefono}
                  onChange={handleChange}
                  className={errors.telefono ? 'error' : ''}
                  placeholder="Número de contacto"
                />
                {errors.telefono && <span className="field-error">{errors.telefono}</span>}
              </div>
            </div>

            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={errors.email ? 'error' : ''}
                placeholder="correo@ejemplo.com"
                readOnly={user?.rol === 'administrador' && formData.usuario_id}
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>
          </div>

          {/* Ubicación de la Infracción */}
          <div className="form-section">
            <div className="section-header" style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '1rem'
            }}>
              <h3 className="section-title" style={{ margin: 0 }}>📍 Ubicación de la Infracción</h3>
              <button 
                type="button"
                onClick={handleAutoCompleteLocation}
                disabled={locationLoading || loading}
                className="btn-secondary"
                style={{ 
                  padding: '8px 16px', 
                  fontSize: '14px',
                  minWidth: '200px'
                }}
              >
                {locationLoading ? '📍 Detectando...' : '📍 Autocompletar Ubicación'}
              </button>
            </div>
            
            <div className="form-group">
              <label>Calle *</label>
              <input
                type="text"
                name="calle"
                value={formData.calle}
                onChange={handleChange}
                className={errors.calle ? 'error' : ''}
                placeholder="Nombre de la calle"
              />
              {errors.calle && <span className="field-error">{errors.calle}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Colonia *</label>
                <input
                  type="text"
                  name="colonia"
                  value={formData.colonia}
                  onChange={handleChange}
                  className={errors.colonia ? 'error' : ''}
                  placeholder="Colonia o sector"
                />
                {errors.colonia && <span className="field-error">{errors.colonia}</span>}
              </div>

              <div className="form-group">
                <label>Municipio *</label>
                <input
                  type="text"
                  name="municipio"
                  value={formData.municipio}
                  onChange={handleChange}
                  className={errors.municipio ? 'error' : ''}
                  placeholder="Municipio o delegación"
                />
                {errors.municipio && <span className="field-error">{errors.municipio}</span>}
              </div>
            </div>
          </div>

          {/* Sección de Descuentos - SOLO para administradores */}
          {user?.rol === 'administrador' && formData.monto > 0 && (
            <div className="form-section" style={{ 
              border: '2px dashed #4CAF50',
              borderRadius: '8px',
              padding: '20px',
              backgroundColor: '#f9fff9'
            }}>
              <h3 className="section-title">🎁 Descuentos (Opcional)</h3>
              <p className="section-description" style={{ 
                marginBottom: '15px',
                color: '#666',
                fontSize: '14px'
              }}>
                Aplica un descuento a esta multa. El ciudadano podrá ver el descuento aplicado en su notificación.
              </p>
              
              <DiscountSelector
                fine={{
                  id: null,
                  monto: parseFloat(formData.monto) || 0,
                  ...formData
                }}
                onDiscountApplied={handleDiscountApplied}
                onDiscountRemoved={handleDiscountRemoved}
              />

              {/* Mostrar resumen si hay descuento aplicado */}
              {discountApplied && formData.datos_descuento && (
                <div className="discount-summary" style={{
                  marginTop: '20px',
                  padding: '15px',
                  backgroundColor: '#fff',
                  borderRadius: '8px',
                  border: '1px solid #4CAF50'
                }}>
                  <h4 style={{ 
                    color: '#4CAF50', 
                    marginBottom: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    ✅ Descuento Aplicado
                  </h4>
                  <div className="summary-grid" style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '10px'
                  }}>
                    <div className="summary-item">
                      <span style={{ color: '#666', fontSize: '13px' }}>Tipo:</span>
                      <span style={{ fontWeight: '500' }}>
                        {formData.datos_descuento.tipoDescuento || formData.descuento_tipo}
                      </span>
                    </div>
                    <div className="summary-item">
                      <span style={{ color: '#666', fontSize: '13px' }}>Porcentaje:</span>
                      <span style={{ fontWeight: '500', color: '#4CAF50' }}>
                        {formData.datos_descuento.porcentajeAplicado || formData.descuento_porcentaje}%
                      </span>
                    </div>
                    <div className="summary-item">
                      <span style={{ color: '#666', fontSize: '13px' }}>Monto descuento:</span>
                      <span style={{ fontWeight: '500', color: '#4CAF50' }}>
                        -${formData.datos_descuento.montoDescuento || formData.descuento_monto}
                      </span>
                    </div>
                    <div className="summary-item total" style={{
                      gridColumn: '1 / -1',
                      paddingTop: '10px',
                      borderTop: '2px solid #4CAF50',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ fontSize: '15px', fontWeight: '600' }}>Total final:</span>
                      <strong style={{ 
                        fontSize: '20px', 
                        color: '#4CAF50'
                      }}>
                        ${formData.datos_descuento.totalConDescuento || formData.monto_final}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="form-actions">
            <button 
              type="button" 
              onClick={handleCancel}
              className="btn-secondary"
              disabled={loading}
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              disabled={loading || locationLoading}
              className="btn-primary"
            >
              {loading ? 'Creando Multa...' : '🚗 Crear Multa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateFine;