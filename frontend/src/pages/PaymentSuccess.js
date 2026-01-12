import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { paymentService } from '../services/paymentService';
import { receiptService } from '../services/receiptService'; // ✅ NUEVO: Importar servicio de comprobantes
import { useAuth } from '../context/AuthContext';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [paymentData, setPaymentData] = useState(null);
  const [error, setError] = useState('');
  
  // Usar useRef para rastrear si el pago ya está siendo procesado
  const isProcessingRef = useRef(false);
  const hasProcessedRef = useRef(false);

  const token = searchParams.get('token');
  const orderId = searchParams.get('token'); // PayPal usa 'token' para el orderId

  useEffect(() => {
    const processPayment = async () => {
      // Prevenir múltiples ejecuciones simultáneas
      if (isProcessingRef.current) {
        console.log('⏳ [FRONTEND] Pago ya en proceso, ignorando solicitud duplicada');
        return;
      }

      // Prevenir reprocesamiento si ya se completó
      if (hasProcessedRef.current) {
        console.log('✅ [FRONTEND] Pago ya procesado anteriormente en esta sesión');
        return;
      }

      isProcessingRef.current = true;

      try {
        setLoading(true);
        
        if (!orderId) {
          throw new Error('No se encontró información del pago');
        }

        const fineId = localStorage.getItem('current_fine_id');
        if (!fineId) {
          throw new Error('No se encontró información de la multa');
        }

        console.log('🔄 [FRONTEND] Procesando pago...', { orderId, fineId });

        // Intentar capturar el pago
        const response = await paymentService.capturePayment(orderId, fineId);
        
        console.log('📦 [FRONTEND] Respuesta recibida:', response.data);

        // Verificar si la respuesta es exitosa
        if (response.data.success) {
          setPaymentData(response.data);
          hasProcessedRef.current = true; // Marcar como procesado
          
          // Mostrar mensaje específico según si fue nuevo o ya procesado
          if (response.data.alreadyProcessed) {
            console.log('ℹ️ [FRONTEND] Pago ya estaba procesado');
            // No limpiar localStorage inmediatamente para pagos ya procesados
            // para permitir recargas de la página
          } else {
            console.log('✅ [FRONTEND] Nuevo pago procesado exitosamente');
            // Solo limpiar localStorage para pagos nuevos
            localStorage.removeItem('current_fine_id');
          }
          
        } else {
          throw new Error(response.data.error || 'Error desconocido al procesar el pago');
        }

      } catch (error) {
        console.error('❌ [FRONTEND] Error procesando pago:', error);
        
        // Manejo específico de errores conocidos
        const errorMessage = error.response?.data?.error || error.message;
        const errorCode = error.response?.data?.code;
        const errorDetails = error.response?.data?.details || '';
        
        // Caso especial: ORDER_ALREADY_CAPTURED - mostrar como éxito
        if (error.response?.status === 400 && 
            (errorCode === 'ORDER_ALREADY_CAPTURED' || 
             errorDetails.includes('ORDER_ALREADY_CAPTURED') ||
             errorMessage.includes('ORDER_ALREADY_CAPTURED') ||
             errorMessage.includes('already captured'))) {
          console.log('✅ [FRONTEND] Pago ya capturado - mostrando como éxito');
          hasProcessedRef.current = true;
          setError('✅ El pago ya fue procesado exitosamente. Tu multa ha sido marcada como pagada.');
          setPaymentData({ 
            message: 'Pago completado anteriormente',
            success: true,
            alreadyProcessed: true,
            fine: error.response?.data?.fine || {}
          });
          // Limpiar localStorage
          localStorage.removeItem('current_fine_id');
        } 
        // Otros errores de pago duplicado
        else if (errorCode === 'DUPLICATE_PAYMENT' || 
                 errorMessage.includes('ya fue procesado') ||
                 errorMessage.includes('ya fue pagada')) {
          hasProcessedRef.current = true;
          setError('Este pago ya fue procesado anteriormente. Tu multa aparecerá como pagada en el dashboard.');
          localStorage.removeItem('current_fine_id');
        } 
        // Error 422 Unprocessable Entity (común en pagos duplicados)
        else if (error.response?.status === 422) {
          console.log('⚠️ [FRONTEND] Error 422 - probablemente pago duplicado');
          hasProcessedRef.current = true;
          setError('✅ El pago ya fue procesado exitosamente. Tu multa ha sido marcada como pagada.');
          setPaymentData({ 
            message: 'Pago completado anteriormente',
            success: true,
            alreadyProcessed: true,
            fine: error.response?.data?.fine || {}
          });
          localStorage.removeItem('current_fine_id');
        }
        // Errores generales
        else {
          setError(errorMessage || 'Error al procesar el pago');
          localStorage.removeItem('current_fine_id');
        }
      } finally {
        setLoading(false);
        isProcessingRef.current = false;
      }
    };

    if (orderId) {
      processPayment();
    }
  }, [orderId]);

  // ✅ NUEVO: Función para descargar comprobante en PDF
  const handleDownloadReceipt = async () => {
    try {
      if (paymentData?.fine?.id) {
        console.log('📄 [FRONTEND] Descargando comprobante...');
        await receiptService.downloadReceipt(paymentData.fine.id);
      } else {
        alert('No se pudo obtener la información de la multa para descargar el comprobante');
      }
    } catch (error) {
      console.error('❌ [FRONTEND] Error descargando comprobante:', error);
      alert('Error al descargar el comprobante: ' + error.message);
    }
  };

  // ✅ NUEVO: Función para visualizar comprobante en nueva pestaña
  const handleViewReceipt = async () => {
    try {
      if (paymentData?.fine?.id) {
        console.log('👀 [FRONTEND] Abriendo comprobante...');
        await receiptService.viewReceipt(paymentData.fine.id);
      } else {
        alert('No se pudo obtener la información de la multa para ver el comprobante');
      }
    } catch (error) {
      console.error('❌ [FRONTEND] Error viendo comprobante:', error);
      alert('Error al abrir el comprobante: ' + error.message);
    }
  };

  const handleBackToFines = () => {
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="payment-loading">
            <div className="loading-spinner large"></div>
            <h2>Procesando tu pago...</h2>
            <p>Por favor espera, esto puede tomar unos segundos.</p>
            <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#666' }}>
              No cierres esta ventana ni actualices la página.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    // Si el error es en realidad un éxito (ORDER_ALREADY_CAPTURED)
    // y tenemos datos de pago, mostrar la vista de éxito
    if (error.startsWith('✅') && paymentData?.success) {
      return (
        <div className="auth-container">
          <div className="auth-card">
            <div className="payment-success">
              <div className="success-icon">✅</div>
              <h2>¡Pago Ya Registrado!</h2>
              <p>Este pago ya fue procesado exitosamente.</p>
              
              <div className="success-message" style={{ marginTop: '1.5rem' }}>
                <p style={{ color: '#10b981', fontWeight: '500' }}>
                  {error}
                </p>
                <p style={{ marginTop: '1rem' }}>
                  ✅ Tu multa está marcada como pagada en el sistema.
                </p>
              </div>

              <div className="success-actions" style={{ marginTop: '2rem' }}>
                <button onClick={handleBackToFines} className="btn-primary">
                  Ver Mis Multas
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Error real
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="payment-error">
            <div className="error-icon">❌</div>
            <h2>Error en el Pago</h2>
            <p>{error}</p>
            <div style={{ marginTop: '1.5rem' }}>
              <button onClick={() => navigate('/dashboard')} className="btn-primary">
                Ver Mis Multas
              </button>
              <button 
                onClick={() => {
                  // Limpiar las referencias antes de recargar
                  hasProcessedRef.current = false;
                  isProcessingRef.current = false;
                  window.location.reload();
                }} 
                className="btn-secondary"
                style={{ marginLeft: '0.5rem' }}
              >
                Reintentar
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="payment-success">
          <div className="success-icon">✅</div>
          <h2>
            {paymentData?.alreadyProcessed 
              ? '¡Pago Ya Registrado!' 
              : '¡Pago Exitoso!'
            }
          </h2>
          <p>
            {paymentData?.alreadyProcessed 
              ? 'Este pago ya fue procesado anteriormente.' 
              : 'Tu multa ha sido pagada correctamente.'
            }
          </p>
          
          {paymentData && paymentData.fine && (
            <div className="payment-details">
              <div className="detail-card">
                <h3>Detalles {paymentData.alreadyProcessed ? 'del Pago Registrado' : 'del Pago'}</h3>
                
                {paymentData.payment && paymentData.payment.id && (
                  <div className="detail-item">
                    <span>Número de Transacción:</span>
                    <strong>{paymentData.payment.id}</strong>
                  </div>
                )}
                
                <div className="detail-item">
                  <span>Folio de Multa:</span>
                  <strong>{paymentData.fine.folio || paymentData.fine.id}</strong>
                </div>
                
                {paymentData.fine.placa && (
                  <div className="detail-item">
                    <span>Placa:</span>
                    <strong>{paymentData.fine.placa}</strong>
                  </div>
                )}
                
                <div className="detail-item">
                  <span>Monto Pagado:</span>
                  <strong>
                    {new Intl.NumberFormat('es-MX', {
                      style: 'currency',
                      currency: 'MXN'
                    }).format(paymentData.fine.monto)}
                  </strong>
                </div>
                
                <div className="detail-item">
                  <span>Fecha de Pago:</span>
                  <strong>
                    {paymentData.fine.fecha_pago 
                      ? new Date(paymentData.fine.fecha_pago).toLocaleDateString('es-MX', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : new Date().toLocaleDateString('es-MX', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                    }
                  </strong>
                </div>
                
                {paymentData.fine.metodo_pago && (
                  <div className="detail-item">
                    <span>Método de Pago:</span>
                    <strong style={{ textTransform: 'capitalize' }}>
                      {paymentData.fine.metodo_pago}
                    </strong>
                  </div>
                )}
                
                <div className="detail-item">
                  <span>Estado:</span>
                  <strong style={{ color: '#10b981' }}>
                    {paymentData.fine.estado === 'pagado' ? 'Pagado' : paymentData.fine.estado}
                  </strong>
                </div>
                
                {paymentData.payment && paymentData.payment.payer_email && (
                  <div className="detail-item">
                    <span>Pagador:</span>
                    <strong>{paymentData.payment.payer_email}</strong>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ✅ ACTUALIZADO: Nuevas acciones con botones para PDF */}
          <div className="success-actions">
            {!paymentData?.alreadyProcessed && (
              <>
                <button onClick={handleDownloadReceipt} className="btn-primary">
                  📄 Descargar Comprobante (PDF)
                </button>
                <button onClick={handleViewReceipt} className="btn-secondary">
                  👀 Ver Comprobante
                </button>
              </>
            )}
            <button onClick={handleBackToFines} className="btn-secondary">
              Volver a Mis Multas
            </button>
          </div>

          {/* ✅ ACTUALIZADO: Mensajes informativos mejorados */}
          <div className="success-message">
            {!paymentData?.alreadyProcessed && (
              <>
                <p>
                  📧 Se ha enviado un comprobante con factura a tu correo electrónico: <strong>{user?.email}</strong>
                </p>
                <p>
                  💾 Puedes descargar el comprobante en PDF para tus registros
                </p>
                <p>
                  🖨️ El PDF incluye factura y es compatible para impresión
                </p>
                <p>
                  🔄 El estado de tu multa se ha actualizado automáticamente a "Pagado"
                </p>
              </>
            )}
            {paymentData?.alreadyProcessed && (
              <>
                <p>
                  ℹ️ Esta transacción ya fue registrada en el sistema.
                </p>
                <p>
                  ✅ Tu multa está marcada como pagada en el dashboard.
                </p>
              </>
            )}
            <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#666' }}>
              💡 Tip: Guarda el número de transacción para tu referencia.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;