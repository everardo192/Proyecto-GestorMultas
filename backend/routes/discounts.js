const express = require('express');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const Discount = require('../models/Discount');
const Fine = require('../models/Fine');
const router = express.Router();

// Obtener todos los tipos de descuento
router.get('/types', authMiddleware, async (req, res) => {
  try {
    console.log('📋 [DISCOUNT_ROUTES] Solicitando tipos de descuento');
    console.log('👤 [DISCOUNT_ROUTES] Usuario:', {
      userId: req.user.userId,
      rol: req.user.rol
    });
    
    const discountTypes = Discount.getAllDiscountTypes();
    
    console.log('✅ [DISCOUNT_ROUTES] Tipos de descuento obtenidos:', discountTypes.length);
    res.json(discountTypes);
    
  } catch (error) {
    console.error('❌ [DISCOUNT_ROUTES] Error obteniendo tipos de descuento:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Calcular descuento (simulación)
router.post('/calculate', authMiddleware, async (req, res) => {
  try {
    console.log('🧮 [DISCOUNT_ROUTES] Recibiendo solicitud de cálculo de descuento');
    console.log('📦 [DISCOUNT_ROUTES] Body completo:', JSON.stringify(req.body, null, 2));
    console.log('📋 [DISCOUNT_ROUTES] Headers relevantes:', {
      'content-type': req.headers['content-type'],
      'authorization': req.headers['authorization'] ? 'Present' : 'Missing'
    });
    console.log('👤 [DISCOUNT_ROUTES] Usuario:', {
      userId: req.user.userId,
      rol: req.user.rol
    });
    
    const { monto, discountTypeId, customPercentage } = req.body;
    
    console.log('🔍 [DISCOUNT_ROUTES] Datos recibidos:', {
      monto,
      tipoMonto: typeof monto,
      discountTypeId,
      tipoDiscountTypeId: typeof discountTypeId,
      customPercentage,
      tipoCustomPercentage: typeof customPercentage
    });

    // Validación de monto
    if (monto === undefined || monto === null) {
      console.log('❌ [DISCOUNT_ROUTES] Monto faltante o inválido:', monto);
      return res.status(400).json({ 
        error: 'Monto es requerido',
        received: monto,
        type: typeof monto
      });
    }

    // Validación de discountTypeId
    if (!discountTypeId) {
      console.log('❌ [DISCOUNT_ROUTES] discountTypeId faltante');
      return res.status(400).json({ 
        error: 'Tipo de descuento es requerido',
        received: discountTypeId
      });
    }

    // Convertir monto a número si es string
    console.log('🔄 [DISCOUNT_ROUTES] Convirtiendo monto a número...');
    const montoNumerico = typeof monto === 'string' ? parseFloat(monto) : Number(monto);
    
    console.log('✅ [DISCOUNT_ROUTES] Monto convertido:', {
      original: monto,
      convertido: montoNumerico,
      tipo: typeof montoNumerico
    });
    
    if (isNaN(montoNumerico)) {
      console.log('❌ [DISCOUNT_ROUTES] Monto no es un número válido:', monto);
      return res.status(400).json({ 
        error: 'Monto debe ser un número válido',
        received: monto,
        converted: montoNumerico
      });
    }

    if (montoNumerico <= 0) {
      console.log('❌ [DISCOUNT_ROUTES] Monto debe ser mayor a 0:', montoNumerico);
      return res.status(400).json({ 
        error: 'Monto debe ser mayor a 0',
        received: montoNumerico
      });
    }

    // Obtener tipo de descuento
    console.log('🔍 [DISCOUNT_ROUTES] Buscando tipo de descuento:', discountTypeId);
    const discountType = Discount.getDiscountTypeById(discountTypeId);
    
    if (!discountType) {
      const availableTypes = Object.keys(Discount.DISCOUNT_TYPES);
      console.log('❌ [DISCOUNT_ROUTES] Tipo de descuento no encontrado:', {
        requested: discountTypeId,
        available: availableTypes
      });
      return res.status(400).json({ 
        error: 'Tipo de descuento no válido',
        received: discountTypeId,
        available: availableTypes
      });
    }

    console.log('✅ [DISCOUNT_ROUTES] Tipo de descuento encontrado:', discountType);

    // Validar porcentaje personalizado
    let porcentajePersonalizado = customPercentage || 0;
    
    if (discountType.id === 'personalizado') {
      console.log('🎯 [DISCOUNT_ROUTES] Procesando descuento personalizado...');
      
      if (customPercentage === undefined || customPercentage === null) {
        console.log('❌ [DISCOUNT_ROUTES] Porcentaje personalizado faltante');
        return res.status(400).json({ 
          error: 'Porcentaje personalizado es requerido para este tipo de descuento',
          received: customPercentage
        });
      }
      
      porcentajePersonalizado = Number(customPercentage);
      console.log('🔄 [DISCOUNT_ROUTES] Porcentaje personalizado convertido:', {
        original: customPercentage,
        convertido: porcentajePersonalizado
      });
      
      if (isNaN(porcentajePersonalizado)) {
        console.log('❌ [DISCOUNT_ROUTES] Porcentaje no es un número válido:', customPercentage);
        return res.status(400).json({ 
          error: 'Porcentaje personalizado debe ser un número válido',
          received: customPercentage,
          converted: porcentajePersonalizado
        });
      }
      
      if (porcentajePersonalizado < 0 || porcentajePersonalizado > 100) {
        console.log('❌ [DISCOUNT_ROUTES] Porcentaje fuera de rango:', porcentajePersonalizado);
        return res.status(400).json({ 
          error: 'Porcentaje personalizado debe estar entre 0 y 100',
          received: porcentajePersonalizado
        });
      }

      console.log('✅ [DISCOUNT_ROUTES] Porcentaje personalizado válido:', porcentajePersonalizado);
    }

    console.log('✅ [DISCOUNT_ROUTES] Datos validados, calculando descuento...', {
      monto: montoNumerico,
      discountType: discountType,
      customPercentage: porcentajePersonalizado
    });

    const calculo = Discount.calculateDiscount(montoNumerico, discountType, porcentajePersonalizado);
    
    console.log('✅ [DISCOUNT_ROUTES] Cálculo completado:', {
      montoOriginal: calculo.montoOriginal,
      porcentaje: calculo.porcentajeAplicado,
      descuento: calculo.montoDescuento,
      total: calculo.totalConDescuento,
      tipo: calculo.tipoDescuento
    });
    
    res.json(calculo);
    
  } catch (error) {
    console.error('💥 [DISCOUNT_ROUTES] Error calculando descuento:', {
      message: error.message,
      stack: error.stack,
      body: req.body
    });
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Aplicar descuento a una multa
router.post('/apply/:fineId', authMiddleware, async (req, res) => {
  try {
    const { fineId } = req.params;
    const { discountTypeId, customPercentage } = req.body;

    console.log('💾 [DISCOUNT_ROUTES] Aplicando descuento a multa');
    console.log('📋 [DISCOUNT_ROUTES] Datos:', {
      fineId,
      discountTypeId,
      customPercentage,
      userId: req.user.userId,
      userRole: req.user.rol
    });

    // Verificar que la multa existe
    console.log('🔍 [DISCOUNT_ROUTES] Buscando multa con ID:', fineId);
    const fine = await Fine.findById(fineId);
    
    if (!fine) {
      console.log('❌ [DISCOUNT_ROUTES] Multa no encontrada:', fineId);
      return res.status(404).json({ error: 'Multa no encontrada' });
    }

    console.log('✅ [DISCOUNT_ROUTES] Multa encontrada:', {
      id: fine.id,
      placa: fine.placa,
      monto: fine.monto,
      estado: fine.estado,
      usuario_id: fine.usuario_id
    });

    // Verificar permisos
    if (fine.usuario_id !== req.user.userId && req.user.rol !== 'administrador') {
      console.log('❌ [DISCOUNT_ROUTES] Usuario sin permisos:', {
        fineUserId: fine.usuario_id,
        requestUserId: req.user.userId,
        userRole: req.user.rol
      });
      return res.status(403).json({ 
        error: 'No tienes permisos para aplicar descuentos a esta multa' 
      });
    }

    // Verificar estado de la multa
    if (fine.estado === 'pagado') {
      console.log('❌ [DISCOUNT_ROUTES] Multa ya está pagada');
      return res.status(400).json({ 
        error: 'No se puede aplicar descuento a una multa ya pagada' 
      });
    }

    console.log('✅ [DISCOUNT_ROUTES] Permisos y estado verificados, aplicando descuento...');
    
    const result = await Discount.applyDiscountToFine(fineId, discountTypeId, customPercentage);
    
    console.log('✅ [DISCOUNT_ROUTES] Descuento aplicado exitosamente:', {
      fineId: result.fine.id,
      montoOriginal: result.fine.monto,
      montoFinal: result.fine.monto_final,
      descuentoMonto: result.fine.descuento_monto,
      descuentoPorcentaje: result.fine.descuento_porcentaje
    });
    
    res.json({
      message: 'Descuento aplicado correctamente',
      fine: result.fine,
      calculo: result.calculo
    });

  } catch (error) {
    console.error('❌ [DISCOUNT_ROUTES] Error aplicando descuento:', {
      message: error.message,
      stack: error.stack,
      fineId: req.params.fineId,
      body: req.body
    });
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Remover descuento de una multa
router.delete('/remove/:fineId', authMiddleware, async (req, res) => {
  try {
    const { fineId } = req.params;

    console.log('🗑️ [DISCOUNT_ROUTES] Removiendo descuento de multa:', fineId);
    console.log('👤 [DISCOUNT_ROUTES] Usuario solicitante:', {
      userId: req.user.userId,
      rol: req.user.rol
    });

    // Verificar que la multa existe
    const fine = await Fine.findById(fineId);
    
    if (!fine) {
      console.log('❌ [DISCOUNT_ROUTES] Multa no encontrada:', fineId);
      return res.status(404).json({ error: 'Multa no encontrada' });
    }

    console.log('✅ [DISCOUNT_ROUTES] Multa encontrada:', {
      id: fine.id,
      placa: fine.placa,
      descuentoActual: fine.descuento_tipo,
      montoFinal: fine.monto_final
    });

    // Verificar permisos
    if (fine.usuario_id !== req.user.userId && req.user.rol !== 'administrador') {
      console.log('❌ [DISCOUNT_ROUTES] Usuario sin permisos para remover descuento');
      return res.status(403).json({ 
        error: 'No tienes permisos para modificar esta multa' 
      });
    }

    // Verificar que tenga un descuento aplicado
    if (!fine.descuento_tipo) {
      console.log('⚠️ [DISCOUNT_ROUTES] Multa no tiene descuento aplicado');
      return res.status(400).json({ 
        error: 'Esta multa no tiene un descuento aplicado',
        fine: fine
      });
    }

    console.log('✅ [DISCOUNT_ROUTES] Permisos verificados, removiendo descuento...');
    
    const updatedFine = await Discount.removeDiscountFromFine(fineId);
    
    console.log('✅ [DISCOUNT_ROUTES] Descuento removido exitosamente:', {
      fineId: updatedFine.id,
      montoRestaurado: updatedFine.monto,
      montoFinal: updatedFine.monto_final
    });
    
    res.json({
      message: 'Descuento removido correctamente',
      fine: updatedFine
    });

  } catch (error) {
    console.error('❌ [DISCOUNT_ROUTES] Error removiendo descuento:', {
      message: error.message,
      stack: error.stack,
      fineId: req.params.fineId
    });
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Verificar elegibilidad para descuentos
router.get('/eligibility/:fineId', authMiddleware, async (req, res) => {
  try {
    const { fineId } = req.params;
    
    console.log('🔍 [DISCOUNT_ROUTES] Verificando elegibilidad para multa:', fineId);
    console.log('👤 [DISCOUNT_ROUTES] Usuario:', {
      userId: req.user.userId,
      rol: req.user.rol
    });
    
    const fine = await Fine.findById(fineId);
    
    if (!fine) {
      console.log('❌ [DISCOUNT_ROUTES] Multa no encontrada:', fineId);
      return res.status(404).json({ error: 'Multa no encontrada' });
    }

    console.log('✅ [DISCOUNT_ROUTES] Multa encontrada, verificando elegibilidad...');
    
    const elegibilidad = await Discount.checkEligibility(req.user.userId, fineId);
    
    console.log('✅ [DISCOUNT_ROUTES] Elegibilidad verificada:', elegibilidad);
    
    res.json(elegibilidad);

  } catch (error) {
    console.error('❌ [DISCOUNT_ROUTES] Error verificando elegibilidad:', {
      message: error.message,
      stack: error.stack,
      fineId: req.params.fineId
    });
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Ruta adicional: Obtener estadísticas de descuentos (admin)
router.get('/stats', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    console.log('📊 [DISCOUNT_ROUTES] Obteniendo estadísticas de descuentos');
    console.log('👤 [DISCOUNT_ROUTES] Admin:', req.user.userId);
    
    const stats = await Discount.getDiscountStats();
    
    console.log('✅ [DISCOUNT_ROUTES] Estadísticas obtenidas:', stats);
    
    res.json(stats);
    
  } catch (error) {
    console.error('❌ [DISCOUNT_ROUTES] Error obteniendo estadísticas:', {
      message: error.message,
      stack: error.stack
    });
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

module.exports = router;