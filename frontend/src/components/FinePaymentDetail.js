import React from 'react';
import { useNavigate } from 'react-router-dom';
import { paymentService } from '../services/paymentService';
import DiscountSelector from './DiscountSelector';

const FinePaymentDetail = ({ fine, onClose, onFineUpdated }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(false);
  const [currentFine, setCurrentFine] = React.useState(fine);

  // Actualizar fine local cuando cambie el prop
  React.useEffect(() => {
    setCurrentFine(fine);
  }, [fine]);

  const handleDiscountApplied = (discountData) => {
    console.log('💰 [PAYMENT_DETAIL] Descuento aplicado:', discountData);
    
    // Actualizar el estado local con la multa actualizada
    setCurrentFine(discountData.fine);
    
    // Notificar al componente padre si existe la callback
    if (onFineUpdated) {
      onFineUpdated(discountData.fine);
    }
  };

  const handleDiscountRemoved = (fineData) => {
    console.log('🔄 [PAYMENT_DETAIL] Descuento removido:', fineData);
    
    // Actualizar el estado local
    setCurrentFine(fineData);
    
    // Notificar al componente padre si existe la callback
    if (onFineUpdated) {
      onFineUpdated(fineData);
    }
  };

  const handlePayWithPayPal = async () => {
    try {
      setLoading(true);
      console.log(`💳 [PAYMENT_DETAIL] Iniciando pago para multa: ${currentFine.id}`);
      console.log(`💵 [PAYMENT_DETAIL] Monto a pagar: $${currentFine.monto_final || currentFine.monto}`);
      
      const response = await paymentService.createPaymentOrder(currentFine.id);
      
      if (response.data.approvalUrl) {
        console.log('✅ [PAYMENT_DETAIL] Redirigiendo a PayPal...');
        // Redirigir a PayPal
        window.location.href = response.data.approvalUrl;
      }
    } catch (error) {
      console.error('❌ [PAYMENT_DETAIL] Error iniciando pago:', error);
      alert('Error al iniciar el pago: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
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
      month: 'long',
      day: 'numeric'
    });
  };

  const hasDiscount = currentFine.descuento_tipo && currentFine.descuento_monto > 0;
  const finalAmount = currentFine.monto_final || currentFine.monto;

  return (
    <div className="payment-detail-modal">
      <div className="payment-detail-content">
        <div className="payment-header">
          <h2>Pagar Multa</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <div className="fine-details">
          <div className="detail-section">
            <h3>📋 Detalles de la Multa</h3>
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">Folio:</span>
                <span className="detail-value">#{currentFine.id}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Vehículo:</span>
                <span className="detail-value">{currentFine.placa}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Motivo:</span>
                <span className="detail-value">{currentFine.motivo}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Fecha de Infracción:</span>
                <span className="detail-value">{formatDate(currentFine.fecha_infraccion)}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Hora:</span>
                <span className="detail-value">{currentFine.hora_infraccion}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Ubicación:</span>
                <span className="detail-value">
                  {currentFine.calle}, {currentFine.colonia}, {currentFine.municipio}
                </span>
              </div>
            </div>
          </div>

          <div className="detail-section">
            <h3>👤 Información del Infractor</h3>
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">Nombre:</span>
                <span className="detail-value">{currentFine.nombre_completo}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">CURP:</span>
                <span className="detail-value">{currentFine.curp}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Email:</span>
                <span className="detail-value">{currentFine.email}</span>
              </div>
            </div>
          </div>

          {/* Sección de Descuentos - Solo visible si la multa está pendiente */}
          {currentFine.estado === 'pendiente' && (
            <div className="discount-section-payment" style={{
              marginTop: '20px',
              padding: '20px',
              backgroundColor: '#f9fff9',
              borderRadius: '8px',
              border: '2px dashed #4CAF50'
            }}>
              <h3 style={{ 
                color: '#4CAF50', 
                marginBottom: '10px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                🎁 Descuentos Disponibles
              </h3>
              <p style={{ 
                fontSize: '14px', 
                color: '#666', 
                marginBottom: '15px' 
              }}>
                Verifica si calificas para algún descuento en tu multa
              </p>
              <DiscountSelector
                fine={currentFine}
                onDiscountApplied={handleDiscountApplied}
                onDiscountRemoved={handleDiscountRemoved}
              />
            </div>
          )}

          {/* Resumen de Pago con Descuento */}
          <div className="payment-summary" style={{
            marginTop: '20px',
            padding: '20px',
            backgroundColor: '#fff',
            borderRadius: '8px',
            border: '2px solid #2196F3'
          }}>
            <h3 style={{ 
              marginBottom: '15px',
              color: '#2196F3'
            }}>
              💰 Resumen de Pago
            </h3>
            
            {hasDiscount ? (
              <div className="amount-breakdown">
                <div className="amount-row" style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 0',
                  borderBottom: '1px solid #eee'
                }}>
                  <span className="amount-label">Monto Original:</span>
                  <span className="original-amount" style={{
                    textDecoration: 'line-through',
                    color: '#999',
                    fontSize: '16px'
                  }}>
                    {formatCurrency(currentFine.monto)}
                  </span>
                </div>

                <div className="amount-row" style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 0',
                  borderBottom: '1px solid #eee'
                }}>
                  <span className="amount-label">
                    Descuento ({currentFine.descuento_porcentaje}% - {currentFine.descuento_tipo}):
                  </span>
                  <span className="discount-amount" style={{
                    color: '#4CAF50',
                    fontWeight: '600',
                    fontSize: '16px'
                  }}>
                    -{formatCurrency(currentFine.descuento_monto)}
                  </span>
                </div>

                {currentFine.datos_descuento && (
                  <div className="discount-info" style={{
                    padding: '10px',
                    backgroundColor: '#f0f9ff',
                    borderRadius: '4px',
                    margin: '10px 0',
                    fontSize: '13px',
                    color: '#666'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>ℹ️</span>
                      <span>
                        {currentFine.datos_descuento.tipoDescuento === 'Pronto Pago' && 
                          `Descuento por pago anticipado dentro de ${currentFine.datos_descuento.diasRestantes || 0} días`}
                        {currentFine.datos_descuento.tipoDescuento === 'Promoción Especial' && 
                          'Descuento promocional aplicado'}
                        {currentFine.datos_descuento.tipoDescuento === 'Convenio' && 
                          'Descuento por convenio especial'}
                      </span>
                    </div>
                  </div>
                )}

                <div className="total-amount" style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '15px 0',
                  marginTop: '10px',
                  borderTop: '2px solid #2196F3'
                }}>
                  <span className="total-label" style={{
                    fontSize: '18px',
                    fontWeight: '700',
                    color: '#333'
                  }}>
                    Total a Pagar:
                  </span>
                  <span className="total-value" style={{
                    fontSize: '24px',
                    fontWeight: '700',
                    color: '#2196F3'
                  }}>
                    {formatCurrency(finalAmount)}
                  </span>
                </div>

                <div className="savings-badge" style={{
                  marginTop: '10px',
                  padding: '10px',
                  backgroundColor: '#e8f5e9',
                  borderRadius: '4px',
                  textAlign: 'center',
                  color: '#2e7d32',
                  fontWeight: '600'
                }}>
                  🎉 ¡Ahorras {formatCurrency(currentFine.descuento_monto)}!
                </div>
              </div>
            ) : (
              <div className="total-amount" style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '15px 0',
                borderTop: '2px solid #2196F3'
              }}>
                <span className="total-label" style={{
                  fontSize: '18px',
                  fontWeight: '700',
                  color: '#333'
                }}>
                  Total a Pagar:
                </span>
                <span className="total-value" style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: '#2196F3'
                }}>
                  {formatCurrency(currentFine.monto)}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="payment-actions" style={{
          display: 'flex',
          gap: '10px',
          marginTop: '20px'
        }}>
          <button 
            onClick={onClose}
            className="btn-secondary"
            style={{ flex: 1 }}
          >
            Cancelar
          </button>
          <button 
            onClick={handlePayWithPayPal}
            disabled={loading}
            className="btn-paypal"
            style={{ 
              flex: 2,
              backgroundColor: '#0070ba',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              fontSize: '16px',
              fontWeight: '600',
              opacity: loading ? 0.7 : 1
            }}
          >
            {loading ? (
              <>
                <div className="loading-spinner small white"></div>
                Procesando...
              </>
            ) : (
              <>
                <img 
                  src="https://www.paypalobjects.com/webstatic/en_US/i/buttons/PP_logo_h_100x26.png" 
                  alt="PayPal" 
                  style={{ height: '20px' }}
                />
                Pagar {formatCurrency(finalAmount)}
              </>
            )}
          </button>
        </div>

        <div className="payment-info" style={{
          marginTop: '20px',
          padding: '15px',
          backgroundColor: '#f5f5f5',
          borderRadius: '4px',
          fontSize: '13px',
          color: '#666'
        }}>
          <p style={{ margin: '5px 0' }}>🔒 El pago se procesa de forma segura a través de PayPal</p>
          <p style={{ margin: '5px 0' }}>✅ Recibirás un comprobante por email al completar el pago</p>
          {hasDiscount && (
            <p style={{ margin: '5px 0', color: '#4CAF50', fontWeight: '600' }}>
              🎁 Tu descuento de {formatCurrency(currentFine.descuento_monto)} ya está aplicado
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default FinePaymentDetail;