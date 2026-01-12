import React, { useState, useEffect } from 'react';
import { discountService } from '../services/discountService';

const DiscountSelector = ({ fine, onDiscountApplied, onDiscountRemoved }) => {
  const [discountTypes, setDiscountTypes] = useState([]);
  const [selectedDiscount, setSelectedDiscount] = useState('');
  const [customPercentage, setCustomPercentage] = useState('');
  const [calculation, setCalculation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [eligibility, setEligibility] = useState({});
  const [showDiscountPanel, setShowDiscountPanel] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [actionType, setActionType] = useState(''); // 'apply' or 'remove'

  useEffect(() => {
    console.log('🔄 [DISCOUNT_SELECTOR] Componente montado/actualizado con fine:', {
      fineId: fine?.id,
      monto: fine?.monto,
      tipoMonto: typeof fine?.monto,
      descuentoExistente: fine?.descuento_tipo,
      estado: fine?.estado
    });
    
    loadDiscountTypes();
    if (fine?.id) {
      checkEligibility();
    }
  }, [fine]);

  const loadDiscountTypes = async () => {
    try {
      console.log('📋 [DISCOUNT_SELECTOR] Cargando tipos de descuento...');
      const response = await discountService.getDiscountTypes();
      console.log('✅ [DISCOUNT_SELECTOR] Tipos de descuento cargados:', response.data);
      setDiscountTypes(response.data);
    } catch (error) {
      console.error('❌ [DISCOUNT_SELECTOR] Error cargando tipos de descuento:', {
        message: error.message,
        response: error.response?.data
      });
    }
  };

  const checkEligibility = async () => {
    try {
      console.log('🔍 [DISCOUNT_SELECTOR] Verificando elegibilidad para multa:', fine.id);
      const response = await discountService.checkEligibility(fine.id);
      console.log('✅ [DISCOUNT_SELECTOR] Elegibilidad verificada:', response.data);
      setEligibility(response.data);
    } catch (error) {
      console.error('❌ [DISCOUNT_SELECTOR] Error verificando elegibilidad:', {
        message: error.message,
        response: error.response?.data
      });
    }
  };

  const handleCalculateDiscount = async () => {
    console.log('🧮 [DISCOUNT_SELECTOR] Iniciando cálculo de descuento...');
    
    // Validación detallada
    if (!selectedDiscount) {
      console.log('❌ [DISCOUNT_SELECTOR] No hay tipo de descuento seleccionado');
      alert('Por favor selecciona un tipo de descuento');
      return;
    }

    if (!fine?.monto) {
      console.log('❌ [DISCOUNT_SELECTOR] No hay monto en la multa:', {
        fine,
        tieneMonto: !!fine?.monto,
        valorMonto: fine?.monto,
        tipoMonto: typeof fine?.monto
      });
      alert('No se puede calcular el descuento. Monto de multa no disponible.');
      return;
    }

    if (selectedDiscount === 'personalizado' && !customPercentage) {
      console.log('❌ [DISCOUNT_SELECTOR] Descuento personalizado requiere porcentaje');
      alert('Por favor ingresa un porcentaje personalizado');
      return;
    }

    try {
      setLoading(true);
      
      // Preparar datos para enviar
      const montoNumerico = parseFloat(fine.monto);
      const porcentajePersonalizado = selectedDiscount === 'personalizado' 
        ? parseFloat(customPercentage) 
        : 0;
      
      const requestData = {
        monto: montoNumerico,
        discountTypeId: selectedDiscount,
        customPercentage: porcentajePersonalizado
      };
      
      console.log('📤 [DISCOUNT_SELECTOR] Enviando datos para cálculo:', requestData);
      console.log('📋 [DISCOUNT_SELECTOR] Detalles de la solicitud:', {
        selectedDiscount,
        esPersonalizado: selectedDiscount === 'personalizado',
        porcentajePersonalizado,
        montoOriginal: fine.monto,
        montoConvertido: montoNumerico
      });
      
      const response = await discountService.calculateDiscount(
        montoNumerico,
        selectedDiscount,
        porcentajePersonalizado
      );
      
      console.log('✅ [DISCOUNT_SELECTOR] Respuesta recibida:', {
        status: response.status,
        data: response.data
      });
      
      console.log('💰 [DISCOUNT_SELECTOR] Cálculo completado:', {
        montoOriginal: response.data.montoOriginal,
        descuento: response.data.montoDescuento,
        porcentaje: response.data.porcentajeAplicado,
        total: response.data.totalConDescuento,
        tipo: response.data.tipoDescuento
      });
      
      setCalculation(response.data);
      
    } catch (error) {
      console.error('❌ [DISCOUNT_SELECTOR] Error calculando descuento:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        config: {
          url: error.config?.url,
          method: error.config?.method,
          data: error.config?.data
        }
      });
      
      const errorMessage = error.response?.data?.error 
        || error.response?.data?.message 
        || error.message 
        || 'Error desconocido al calcular descuento';
      
      alert('Error al calcular el descuento: ' + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyDiscount = async () => {
    if (!calculation) {
      console.log('❌ [DISCOUNT_SELECTOR] No hay cálculo para aplicar');
      return;
    }

    if (!fine?.id) {
      console.log('❌ [DISCOUNT_SELECTOR] No hay ID de multa para aplicar descuento');
      alert('Error: No se puede aplicar descuento sin ID de multa');
      return;
    }

    // Mostrar modal de confirmación en lugar de usar confirm()
    setActionType('apply');
    setShowConfirmModal(true);
  };

  const handleRemoveDiscount = async () => {
    if (!fine?.id) {
      console.log('❌ [DISCOUNT_SELECTOR] No hay ID de multa para remover descuento');
      return;
    }

    // Mostrar modal de confirmación en lugar de usar confirm()
    setActionType('remove');
    setShowConfirmModal(true);
  };

  // Función para ejecutar la acción después de la confirmación
  const executeConfirmedAction = async () => {
    setShowConfirmModal(false);
    
    if (actionType === 'apply') {
      await executeApplyDiscount();
    } else if (actionType === 'remove') {
      await executeRemoveDiscount();
    }
  };

  const executeApplyDiscount = async () => {
    try {
      setLoading(true);
      
      const porcentajePersonalizado = selectedDiscount === 'personalizado' 
        ? parseFloat(customPercentage) 
        : 0;
      
      console.log('💾 [DISCOUNT_SELECTOR] Aplicando descuento a multa:', {
        fineId: fine.id,
        discountType: selectedDiscount,
        customPercentage: porcentajePersonalizado,
        calculation: calculation
      });
      
      const response = await discountService.applyDiscount(
        fine.id,
        selectedDiscount,
        porcentajePersonalizado
      );
      
      console.log('✅ [DISCOUNT_SELECTOR] Descuento aplicado exitosamente:', response.data);
      
      if (onDiscountApplied) {
        console.log('📢 [DISCOUNT_SELECTOR] Notificando aplicación de descuento al componente padre');
        onDiscountApplied(response.data);
      }
      
      setShowDiscountPanel(false);
      setCalculation(null);
      setSelectedDiscount('');
      setCustomPercentage('');
      
      alert('✅ Descuento aplicado correctamente');
      
    } catch (error) {
      console.error('❌ [DISCOUNT_SELECTOR] Error aplicando descuento:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      
      const errorMessage = error.response?.data?.error 
        || error.response?.data?.message 
        || error.message 
        || 'Error desconocido al aplicar descuento';
      
      alert('Error al aplicar descuento: ' + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const executeRemoveDiscount = async () => {
    try {
      setLoading(true);
      console.log('🗑️ [DISCOUNT_SELECTOR] Removiendo descuento de multa:', fine.id);
      
      const response = await discountService.removeDiscount(fine.id);
      
      console.log('✅ [DISCOUNT_SELECTOR] Descuento removido exitosamente:', response.data);
      
      if (onDiscountRemoved) {
        console.log('📢 [DISCOUNT_SELECTOR] Notificando remoción de descuento al componente padre');
        onDiscountRemoved(response.data);
      }
      
      setCalculation(null);
      setSelectedDiscount('');
      setCustomPercentage('');
      
      alert('✅ Descuento removido correctamente');
      
    } catch (error) {
      console.error('❌ [DISCOUNT_SELECTOR] Error removiendo descuento:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      
      const errorMessage = error.response?.data?.error 
        || error.response?.data?.message 
        || error.message 
        || 'Error desconocido al remover descuento';
      
      alert('Error al remover descuento: ' + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const isEligible = (discountTypeId) => {
    const eligible = eligibility[discountTypeId] !== false;
    console.log(`🔍 [DISCOUNT_SELECTOR] Verificando elegibilidad para ${discountTypeId}:`, eligible);
    return eligible;
  };

  const getEligibilityMessage = (discountTypeId) => {
    if (eligibility[discountTypeId] === false) {
      switch (discountTypeId) {
        case 'pronto_pago': 
          return 'Disponible solo dentro de los primeros 30 días';
        case 'primera_vez': 
          return 'No disponible para multas recurrentes';
        case 'varias_multas': 
          return 'Requiere tener al menos 2 multas previas';
        case 'adulto_mayor': 
          return 'Disponible solo para adultos mayores';
        case 'estudiante': 
          return 'Disponible solo para estudiantes';
        case 'promocion':
          return 'Promoción no disponible actualmente';
        case 'convenio':
          return 'Requiere convenio especial';
        default: 
          return 'No disponible';
      }
    }
    return '✓ Disponible';
  };

  if (!fine) {
    console.log('⚠️ [DISCOUNT_SELECTOR] No hay multa para mostrar descuentos');
    return null;
  }

  console.log('🎨 [DISCOUNT_SELECTOR] Renderizando componente:', {
    showPanel: showDiscountPanel,
    hasCalculation: !!calculation,
    hasDiscount: !!fine.descuento_tipo,
    selectedDiscount,
    loading
  });

  return (
    <>
      <div className="discount-section" style={{
        padding: '15px',
        backgroundColor: '#fff',
        borderRadius: '8px',
        border: '1px solid #e0e0e0'
      }}>
        <div className="section-header" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '15px'
        }}>
          <h3 style={{ margin: 0, color: '#4CAF50' }}>🎁 Aplicar Descuento</h3>
          <button 
            onClick={() => {
              console.log('🔄 [DISCOUNT_SELECTOR] Toggling panel:', !showDiscountPanel);
              setShowDiscountPanel(!showDiscountPanel);
            }}
            className="btn-secondary"
            style={{
              padding: '8px 16px',
              fontSize: '14px'
            }}
          >
            {showDiscountPanel ? 'Ocultar' : 'Mostrar Descuentos'}
          </button>
        </div>

        {showDiscountPanel && (
          <div className="discount-panel" style={{ marginTop: '15px' }}>
            {/* Selector de tipo de descuento */}
            <div className="form-group" style={{ marginBottom: '15px' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '8px',
                fontWeight: '600',
                color: '#333'
              }}>
                Tipo de Descuento
              </label>
              <select
                value={selectedDiscount}
                onChange={(e) => {
                  console.log('🔄 [DISCOUNT_SELECTOR] Tipo de descuento seleccionado:', e.target.value);
                  setSelectedDiscount(e.target.value);
                  setCalculation(null);
                  setCustomPercentage('');
                }}
                className="form-select"
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '4px',
                  border: '1px solid #ccc'
                }}
              >
                <option value="">Selecciona un descuento</option>
                {discountTypes.map(type => (
                  <option 
                    key={type.id} 
                    value={type.id}
                    disabled={!isEligible(type.id)}
                  >
                    {type.name} ({type.percentage}%) - {getEligibilityMessage(type.id)}
                  </option>
                ))}
              </select>
            </div>

            {/* Campo para porcentaje personalizado */}
            {selectedDiscount === 'personalizado' && (
              <div className="form-group" style={{ marginBottom: '15px' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '8px',
                  fontWeight: '600',
                  color: '#333'
                }}>
                  Porcentaje de Descuento Personalizado
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={customPercentage}
                  onChange={(e) => {
                    console.log('🔢 [DISCOUNT_SELECTOR] Porcentaje personalizado:', e.target.value);
                    setCustomPercentage(e.target.value);
                  }}
                  placeholder="Ej: 15"
                  className="form-input"
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '4px',
                    border: '1px solid #ccc'
                  }}
                />
                <small style={{ color: '#666', fontSize: '12px' }}>
                  Ingresa un porcentaje entre 0 y 100
                </small>
              </div>
            )}

            {/* Botón para calcular */}
            {selectedDiscount && (
              <button
                onClick={handleCalculateDiscount}
                disabled={loading || (selectedDiscount === 'personalizado' && !customPercentage)}
                className="btn-primary"
                style={{
                  width: '100%',
                  padding: '12px',
                  marginBottom: '15px',
                  backgroundColor: '#2196F3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading || (selectedDiscount === 'personalizado' && !customPercentage) ? 0.6 : 1
                }}
              >
                {loading ? '🔄 Calculando...' : '🧮 Calcular Descuento'}
              </button>
            )}

            {/* Mostrar cálculo */}
            {calculation && (
              <div className="discount-calculation" style={{
                padding: '15px',
                backgroundColor: '#f0f9ff',
                borderRadius: '8px',
                border: '2px solid #2196F3',
                marginBottom: '15px'
              }}>
                <h4 style={{ color: '#2196F3', marginBottom: '15px' }}>
                  📊 Resumen del Descuento
                </h4>
                <div className="calculation-grid" style={{
                  display: 'grid',
                  gap: '10px',
                  marginBottom: '15px'
                }}>
                  <div className="calculation-item" style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '10px 0',
                    borderBottom: '1px solid #ddd'
                  }}>
                    <span>Monto Original:</span>
                    <strong>${calculation.montoOriginal.toFixed(2)}</strong>
                  </div>
                  <div className="calculation-item" style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '10px 0',
                    borderBottom: '1px solid #ddd'
                  }}>
                    <span>Descuento ({calculation.porcentajeAplicado}%):</span>
                    <strong className="discount-amount" style={{ color: '#4CAF50' }}>
                      -${calculation.montoDescuento.toFixed(2)}
                    </strong>
                  </div>
                  <div className="calculation-item total" style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '15px 0 10px 0',
                    borderTop: '2px solid #2196F3'
                  }}>
                    <span style={{ fontSize: '16px', fontWeight: '600' }}>Total a Pagar:</span>
                    <strong className="total-amount" style={{ 
                      fontSize: '20px', 
                      color: '#2196F3' 
                    }}>
                      ${calculation.totalConDescuento.toFixed(2)}
                    </strong>
                  </div>
                </div>
                
                <div className="calculation-actions">
                  <button
                    onClick={handleApplyDiscount}
                    disabled={loading}
                    className="btn-success"
                    style={{
                      width: '100%',
                      padding: '12px',
                      backgroundColor: '#4CAF50',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      opacity: loading ? 0.6 : 1,
                      fontWeight: '600'
                    }}
                  >
                    {loading ? '⏳ Aplicando...' : '✅ Aplicar Descuento'}
                  </button>
                </div>
              </div>
            )}

            {/* Mostrar descuento actual si existe */}
            {fine.descuento_tipo && !calculation && (
              <div className="current-discount" style={{
                padding: '15px',
                backgroundColor: '#e8f5e9',
                borderRadius: '8px',
                border: '2px solid #4CAF50'
              }}>
                <h4 style={{ color: '#4CAF50', marginBottom: '15px' }}>
                  ✅ Descuento Aplicado
                </h4>
                <div className="current-discount-info" style={{
                  display: 'grid',
                  gap: '8px',
                  marginBottom: '15px'
                }}>
                  <p style={{ margin: '5px 0' }}>
                    <strong>Tipo:</strong> {fine.datos_descuento?.tipoDescuento || fine.descuento_tipo}
                  </p>
                  <p style={{ margin: '5px 0' }}>
                    <strong>Porcentaje:</strong> {fine.descuento_porcentaje}%
                  </p>
                  <p style={{ margin: '5px 0' }}>
                    <strong>Descuento:</strong> <span style={{ color: '#4CAF50' }}>
                      -${parseFloat(fine.descuento_monto).toFixed(2)}
                    </span>
                  </p>
                  <p style={{ margin: '5px 0' }}>
                    <strong>Total con descuento:</strong> <span style={{ 
                      fontSize: '18px', 
                      color: '#4CAF50',
                      fontWeight: '600' 
                    }}>
                      ${parseFloat(fine.monto_final).toFixed(2)}
                    </span>
                  </p>
                </div>
                <button
                  onClick={handleRemoveDiscount}
                  disabled={loading}
                  className="btn-danger"
                  style={{
                    width: '100%',
                    padding: '12px',
                    backgroundColor: '#f44336',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    opacity: loading ? 0.6 : 1
                  }}
                >
                  {loading ? '⏳ Removiendo...' : '❌ Remover Descuento'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal de Confirmación */}
      {showConfirmModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '10px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
            maxWidth: '400px',
            width: '90%',
            textAlign: 'center'
          }}>
            <h3 style={{ marginBottom: '15px', color: '#333' }}>
              {actionType === 'apply' ? '¿Aplicar Descuento?' : '¿Remover Descuento?'}
            </h3>
            
            <p style={{ marginBottom: '25px', color: '#666', lineHeight: '1.5' }}>
              {actionType === 'apply' 
                ? `¿Estás seguro de que deseas aplicar un descuento de ${calculation?.porcentajeAplicado}% a esta multa?`
                : '¿Estás seguro de que deseas remover el descuento aplicado a esta multa?'
              }
            </p>

            {actionType === 'apply' && calculation && (
              <div style={{
                backgroundColor: '#f0f9ff',
                padding: '15px',
                borderRadius: '5px',
                marginBottom: '20px',
                border: '1px solid #2196F3'
              }}>
                <p style={{ margin: '5px 0', fontWeight: '600' }}>
                  Nuevo total: <span style={{ color: '#2196F3' }}>
                    ${calculation.totalConDescuento.toFixed(2)}
                  </span>
                </p>
                <p style={{ margin: '5px 0', fontSize: '14px' }}>
                  Ahorro: <span style={{ color: '#4CAF50' }}>
                    ${calculation.montoDescuento.toFixed(2)}
                  </span>
                </p>
              </div>
            )}

            <div style={{
              display: 'flex',
              gap: '15px',
              justifyContent: 'center'
            }}>
              <button
                onClick={() => setShowConfirmModal(false)}
                style={{
                  padding: '12px 25px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                Cancelar
              </button>
              <button
                onClick={executeConfirmedAction}
                disabled={loading}
                style={{
                  padding: '12px 25px',
                  backgroundColor: actionType === 'apply' ? '#4CAF50' : '#f44336',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.6 : 1,
                  fontWeight: '600'
                }}
              >
                {loading 
                  ? '⏳ Procesando...' 
                  : actionType === 'apply' ? '✅ Aplicar' : '❌ Remover'
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default DiscountSelector;