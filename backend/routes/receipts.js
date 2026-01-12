const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const Fine = require('../models/Fine');
const PDFService = require('../services/pdfService');
const router = express.Router();

// Descargar comprobante en PDF
router.get('/:id/download', authMiddleware, async (req, res) => {
  try {
    const fineId = req.params.id;
    const userId = req.user.userId;

    console.log('📄 Solicitando descarga de comprobante:', { 
      fineId, 
      userId,
      endpoint: req.originalUrl 
    });

    // Verificar multa y permisos
    const fine = await Fine.findById(fineId);
    if (!fine) {
      console.log('❌ Multa no encontrada:', fineId);
      return res.status(404).json({ error: 'Multa no encontrada' });
    }

    if (fine.usuario_id !== userId && req.user.rol !== 'administrador') {
      console.log('❌ Sin permisos para descargar comprobante:', { userId, fineUsuarioId: fine.usuario_id });
      return res.status(403).json({ error: 'No tienes permisos para descargar este comprobante' });
    }

    if (fine.estado !== 'pagado') {
      console.log('❌ Multa no pagada:', { estado: fine.estado });
      return res.status(400).json({ error: 'La multa no ha sido pagada' });
    }

    console.log('📊 Datos de la multa para PDF:', {
      id: fine.id,
      monto: fine.monto,
      tipoMonto: typeof fine.monto,
      placa: fine.placa,
      estado: fine.estado
    });

    // Preparar datos de pago
    const paymentData = fine.datos_pago || {};
    if (typeof paymentData === 'string') {
      try {
        paymentData = JSON.parse(paymentData);
      } catch (e) {
        console.log('⚠️ No se pudo parsear datos_pago, usando objeto vacío');
        paymentData = {};
      }
    }

    // Generar PDF
    const pdfBuffer = await PDFService.generateReceipt(fine, paymentData);

    // Configurar headers para descarga
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=comprobante-multa-${fine.id}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);

    // Enviar PDF
    res.send(pdfBuffer);

    console.log('✅ Comprobante PDF generado y enviado correctamente');

  } catch (error) {
    console.error('❌ Error generando comprobante PDF:', {
      message: error.message,
      stack: error.stack,
      fineId: req.params.id
    });
    res.status(500).json({ 
      error: 'Error al generar el comprobante',
      details: error.message 
    });
  }
});

module.exports = router;