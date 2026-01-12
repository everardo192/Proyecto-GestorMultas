// backend/routes/payments.js
const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const Fine = require('../models/Fine');
const PayPalService = require('../services/paypalService');
const EmailService = require('../services/emailService'); // ✅ NUEVO: Importar servicio de email
const pool = require('../config/database');
const router = express.Router();

// =====================================================
// ✅ CREAR ORDEN DE PAGO PARA UNA MULTA
// =====================================================
router.post('/:id/create-order', authMiddleware, async (req, res) => {
  try {
    const fineId = req.params.id;
    const userId = req.user.userId;

    console.log('💳 [PAYMENT] ========== CREACIÓN DE ORDEN ==========');
    console.log(`💳 Multa ID: ${fineId}, Usuario ID: ${userId}`);

    // Verificar multa
    const fine = await Fine.findByIdForPayment(fineId);
    if (!fine) return res.status(404).json({ error: 'Multa no encontrada' });

    if (fine.usuario_id !== userId && req.user.rol !== 'administrador') {
      return res.status(403).json({ error: 'No tienes permisos para pagar esta multa' });
    }

    if (fine.estado === 'pagado') {
      return res.status(400).json({ error: 'Esta multa ya fue pagada' });
    }

    // Crear orden PayPal
    console.log('🔄 [PAYMENT] Creando orden en PayPal...');
    const order = await PayPalService.createOrder(fine);
    const approvalLink = order.links?.find(link => link.rel === 'approve');

    if (!approvalLink) {
      throw new Error('No se pudo obtener el link de aprobación de PayPal');
    }

    res.json({
      orderId: order.id,
      approvalUrl: approvalLink.href,
      fine: {
        id: fine.id,
        monto: fine.monto,
        motivo: fine.motivo,
        placa: fine.placa
      }
    });

  } catch (error) {
    console.error('❌ [PAYMENT] Error al crear orden:', error);
    res.status(500).json({ error: 'Error al crear la orden de pago', details: error.message });
  }
});

// =====================================================
// ✅ CAPTURAR PAGO EXITOSO (CON VERIFICACIÓN MEJORADA Y EMAIL)
// =====================================================
router.post('/capture/:orderId', authMiddleware, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { fineId } = req.body;

    console.log('💰 [PAYMENT] ========== CAPTURA DE PAGO ==========');
    console.log('💰 Order ID:', orderId, 'Fine ID:', fineId, 'User ID:', req.user.userId);

    // Validación
    if (!fineId) return res.status(400).json({ error: 'ID de multa requerido' });

    // Verificar multa y permisos
    const fine = await Fine.findById(fineId);
    if (!fine) return res.status(404).json({ error: 'Multa no encontrada' });

    if (fine.usuario_id !== req.user.userId && req.user.rol !== 'administrador') {
      return res.status(403).json({ error: 'No tienes permisos para pagar esta multa' });
    }

    // 🔍 VERIFICACIÓN MEJORADA DE DUPLICADOS
    console.log('⚡ [PAYMENT] Verificación rápida de duplicados...');
    
    // Verificar por order_id
    const existingByOrderId = await pool.query(
      'SELECT m.*, u.nombre_completo as usuario_nombre FROM multas m LEFT JOIN usuarios u ON m.usuario_id = u.id WHERE m.id_transaccion = $1 AND m.estado = $2',
      [orderId, 'pagado']
    );

    if (existingByOrderId.rows.length > 0) {
      console.log('✅ [PAYMENT] Pago ya procesado (order_id):', existingByOrderId.rows[0].id);
      return res.json({
        success: true,
        message: 'Pago ya procesado anteriormente',
        fine: existingByOrderId.rows[0],
        alreadyProcessed: true
      });
    }

    // También verificar si la multa ya está pagada (por si acaso)
    const existingFine = await pool.query(
      'SELECT m.*, u.nombre_completo as usuario_nombre FROM multas m LEFT JOIN usuarios u ON m.usuario_id = u.id WHERE m.id = $1 AND m.estado = $2',
      [fineId, 'pagado']
    );

    if (existingFine.rows.length > 0) {
      console.log('✅ [PAYMENT] Multa ya pagada:', existingFine.rows[0].id);
      return res.json({
        success: true,
        message: 'Esta multa ya fue pagada anteriormente',
        fine: existingFine.rows[0],
        alreadyProcessed: true
      });
    }

    // Verificar estado de la orden PayPal
    console.log('🔍 [PAYMENT] Verificando estado de la orden...');
    let orderDetails;
    try {
      orderDetails = await PayPalService.getOrderDetails(orderId);
    } catch (err) {
      return res.status(400).json({ error: 'No se pudo verificar el estado del pago' });
    }

    // Si ya fue completado, verificar por capture_id
    if (orderDetails.status === 'COMPLETED') {
      const captureId = orderDetails.purchase_units[0]?.payments?.captures[0]?.id;
      
      if (captureId) {
        const existingWithCapture = await pool.query(
          'SELECT m.*, u.nombre_completo as usuario_nombre FROM multas m LEFT JOIN usuarios u ON m.usuario_id = u.id WHERE m.id_transaccion = $1 AND m.estado = $2',
          [captureId, 'pagado']
        );

        if (existingWithCapture.rows.length > 0) {
          console.log('✅ [PAYMENT] Pago ya procesado (capture_id):', existingWithCapture.rows[0].id);
          return res.json({
            success: true,
            message: 'Pago ya procesado anteriormente',
            fine: existingWithCapture.rows[0],
            alreadyProcessed: true
          });
        }
      }
    }

    // Validar que esté listo para captura
    if (orderDetails.status !== 'APPROVED') {
      return res.status(400).json({ 
        error: `La orden no está lista para capturar. Estado: ${orderDetails.status}` 
      });
    }

    // Capturar pago en PayPal
    console.log('🔄 [PAYMENT] Capturando pago...');
    const captureData = await PayPalService.capturePayment(orderId);
    
    if (captureData.status !== 'COMPLETED') {
      throw new Error('El pago no se completó correctamente');
    }

    // Extraer el capture_id real
    const captureId = captureData.purchase_units?.[0]?.payments?.captures?.[0]?.id || captureData.id;
    console.log('🔑 [PAYMENT] Capture ID obtenido:', captureId);

    // Actualizar multa con el capture_id
    console.log('✅ [PAYMENT] Actualizando multa con capture_id...');
    const updatedFine = await Fine.updatePaymentStatus(fineId, {
      metodo_pago: 'paypal',
      id_transaccion: captureId,
      datos_pago: captureData
    });

    // ✅ ENVIAR EMAIL CON COMPROBANTE (no bloqueante, con mejor manejo de errores)
    console.log('📧 [PAYMENT] Enviando email de confirmación...');
    EmailService.sendPaymentConfirmation(updatedFine, captureData)
      .then(() => {
        console.log('✅ [EMAIL] Email de confirmación enviado correctamente');
      })
      .catch(emailError => {
        console.error('❌ [EMAIL] Error enviando email de confirmación:', {
          message: emailError.message,
          fineId: updatedFine.id,
          email: updatedFine.email,
          stack: emailError.stack
        });
        // No rechazamos la promesa principal - el pago ya fue procesado exitosamente
      });

    res.json({
      success: true,
      message: 'Pago completado exitosamente',
      fine: updatedFine,
      payment: captureData,
      alreadyProcessed: false
    });

  } catch (error) {
    console.error('❌ [PAYMENT] Error en captura:', error.message);
    console.error(error.stack);

    // Manejar pagos ya capturados
    if (error.message.includes('ORDER_ALREADY_CAPTURED') || error.message.includes('already captured')) {
      try {
        console.log('🔄 [PAYMENT] Orden ya capturada, recuperando detalles...');
        const orderDetails = await PayPalService.getOrderDetails(req.params.orderId);
        const captureData = orderDetails.purchase_units[0]?.payments?.captures[0];

        if (captureData) {
          const captureId = captureData.id;
          console.log('🔑 [PAYMENT] Capture ID recuperado:', captureId);

          // Verificar si ya existe en la BD
          const existing = await pool.query(
            'SELECT m.*, u.nombre_completo as usuario_nombre FROM multas m LEFT JOIN usuarios u ON m.usuario_id = u.id WHERE m.id_transaccion = $1 AND m.estado = $2',
            [captureId, 'pagado']
          );

          if (existing.rows.length > 0) {
            console.log('✅ [PAYMENT] Pago ya registrado en BD');
            return res.json({
              success: true,
              message: 'Pago ya procesado anteriormente',
              fine: existing.rows[0],
              alreadyProcessed: true
            });
          }

          // Si no existe, registrarlo ahora
          console.log('📝 [PAYMENT] Registrando pago capturado...');
          const updatedFine = await Fine.updatePaymentStatus(req.body.fineId, {
            metodo_pago: 'paypal',
            id_transaccion: captureId,
            datos_pago: orderDetails
          });

          // ✅ ENVIAR EMAIL CON COMPROBANTE (orden ya capturada)
          console.log('📧 [PAYMENT] Enviando email de confirmación (orden capturada)...');
          EmailService.sendPaymentConfirmation(updatedFine, captureData)
            .then(() => {
              console.log('✅ [EMAIL] Email de confirmación enviado correctamente');
            })
            .catch(emailError => {
              console.error('❌ [EMAIL] Error enviando email de confirmación:', {
                message: emailError.message,
                fineId: updatedFine.id,
                email: updatedFine.email,
                stack: emailError.stack
              });
              // No rechazamos la promesa principal - el pago ya fue procesado exitosamente
            });

          return res.json({
            success: true,
            message: 'Pago registrado exitosamente',
            fine: updatedFine,
            payment: captureData,
            alreadyProcessed: false
          });
        }
      } catch (err) {
        console.error('❌ [PAYMENT] Error buscando orden capturada:', err);
      }

      return res.status(400).json({ error: 'Este pago ya fue procesado anteriormente.' });
    }

    res.status(500).json({ error: 'Error al procesar el pago', details: error.message });
  }
});

// =====================================================
// ✅ CONSULTAR ESTADO DE UNA ORDEN
// =====================================================
router.get('/order/:orderId', authMiddleware, async (req, res) => {
  try {
    const { orderId } = req.params;
    console.log('🔍 [PAYMENT] Consultando orden:', orderId);
    const orderDetails = await PayPalService.getOrderDetails(orderId);
    res.json({ order: orderDetails });
  } catch (error) {
    console.error('❌ [PAYMENT] Error consultando orden:', error);
    res.status(500).json({ error: 'Error al obtener detalles del pago' });
  }
});

// =====================================================
// ✅ OBTENER DETALLES DE MULTA PARA PAGO
// =====================================================
router.get('/fine/:id', authMiddleware, async (req, res) => {
  try {
    const fineId = req.params.id;
    const fine = await Fine.findByIdForPayment(fineId);

    if (!fine) return res.status(404).json({ error: 'Multa no encontrada' });
    if (fine.usuario_id !== req.user.userId && req.user.rol !== 'administrador') {
      return res.status(403).json({ error: 'No tienes permisos para ver esta multa' });
    }

    res.json({ fine });
  } catch (error) {
    console.error('❌ [PAYMENT] Error obteniendo multa:', error);
    res.status(500).json({ error: 'Error al obtener detalles de la multa' });
  }
});

// =====================================================
// ✅ CANCELAR ORDEN DE PAGO
// =====================================================
router.post('/cancel/:orderId', authMiddleware, async (req, res) => {
  try {
    const { orderId } = req.params;
    console.log('🚫 [PAYMENT] Cancelando orden:', orderId);
    res.json({ success: true, message: 'Orden cancelada exitosamente' });
  } catch (error) {
    console.error('❌ [PAYMENT] Error cancelando orden:', error);
    res.status(500).json({ error: 'Error al cancelar la orden' });
  }
});

module.exports = router;