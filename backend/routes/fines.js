const express = require('express');
const { body, validationResult } = require('express-validator');
const Fine = require('../models/Fine');
const nodemailer = require('../config/nodemailer');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { 
  uploadMultiple, 
  processUploadedFiles, 
  getImageUrl,
  cleanupFiles 
} = require('../services/fileUploadService');

const router = express.Router();

// ===== ENDPOINTS PARA CIUDADANOS (rutas específicas primero) =====

// Obtener multas del usuario actual
router.get('/my-fines', authMiddleware, async (req, res) => {
  try {
    console.log(`📋 [USER:${req.user.userId}] Obteniendo multas para usuario:`, {
      userId: req.user.userId,
      email: req.user.email,
      rol: req.user.rol
    });
    
    const fines = await Fine.findByUserId(req.user.userId);
    
    // Agregar URLs de imágenes a cada multa
    const finesWithImageUrls = fines.map(fine => ({
      ...fine,
      foto_placa_url: getImageUrl(fine.foto_placa),
      foto_licencia_url: getImageUrl(fine.foto_licencia)
    }));
    
    console.log(`✅ [USER:${req.user.userId}] Se encontraron ${fines.length} multas`);
    res.json(finesWithImageUrls);
  } catch (error) {
    console.error(`💥 [USER:${req.user.userId}] Error obteniendo multas:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Obtener estadísticas del usuario actual
router.get('/my-stats', authMiddleware, async (req, res) => {
  try {
    console.log(`📊 [USER:${req.user.userId}] Obteniendo estadísticas para usuario:`, {
      userId: req.user.userId,
      email: req.user.email,
      rol: req.user.rol
    });
    
    const stats = await Fine.getStatsByUser(req.user.userId);
    res.json(stats);
  } catch (error) {
    console.error(`💥 [USER:${req.user.userId}] Error obteniendo estadísticas:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// ===== ENDPOINTS PARA ADMINISTRADORES (rutas específicas) =====

// Obtener estadísticas generales
router.get('/stats', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    console.log(`📊 [ADMIN:${req.user.userId}] Usuario solicitando estadísticas generales:`, {
      userId: req.user.userId,
      email: req.user.email,
      rol: req.user.rol
    });
    
    const stats = await Fine.getStats();
    console.log(`✅ [ADMIN:${req.user.userId}] Estadísticas obtenidas exitosamente`);
    res.json(stats);
  } catch (error) {
    console.error(`💥 [ADMIN:${req.user.userId}] Error obteniendo estadísticas:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Obtener multas recientes
router.get('/recent', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    console.log(`📋 [ADMIN:${req.user.userId}] Usuario solicitando multas recientes:`, {
      userId: req.user.userId,
      email: req.user.email,
      rol: req.user.rol,
      limit: limit
    });
    
    const fines = await Fine.findRecent(limit);
    
    // Agregar URLs de imágenes
    const finesWithImageUrls = fines.map(fine => ({
      ...fine,
      foto_placa_url: getImageUrl(fine.foto_placa),
      foto_licencia_url: getImageUrl(fine.foto_licencia)
    }));
    
    console.log(`✅ [ADMIN:${req.user.userId}] Se encontraron ${fines.length} multas recientes`);
    res.json(finesWithImageUrls);
  } catch (error) {
    console.error(`💥 [ADMIN:${req.user.userId}] Error obteniendo multas recientes:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// ===== RUTAS CON PARÁMETROS ESPECÍFICOS (antes de /:id genérico) =====

// Obtener información de imágenes de una multa
router.get('/:id/images', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`🖼️ [USER:${req.user.userId}] Solicitando imágenes de multa: ${id}`);
    
    const fine = await Fine.findById(id);
    if (!fine) {
      return res.status(404).json({ error: 'Multa no encontrada' });
    }

    // Verificar permisos (solo el usuario dueño o administrador)
    if (fine.usuario_id !== req.user.userId && req.user.rol !== 'administrador') {
      return res.status(403).json({ error: 'No tienes permisos para ver esta multa' });
    }

    // Preparar respuesta con URLs
    const images = {
      foto_placa: getImageUrl(fine.foto_placa),
      foto_licencia: getImageUrl(fine.foto_licencia),
      foto_placa_filename: fine.foto_placa,
      foto_licencia_filename: fine.foto_licencia,
      has_foto_placa: !!fine.foto_placa,
      has_foto_licencia: !!fine.foto_licencia
    };

    console.log(`✅ [USER:${req.user.userId}] Imágenes enviadas:`, {
      tiene_placa: images.has_foto_placa,
      tiene_licencia: images.has_foto_licencia
    });
    
    res.json(images);
    
  } catch (error) {
    console.error(`💥 [USER:${req.user.userId}] Error obteniendo imágenes:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Eliminar imágenes específicas de una multa
router.delete('/:id/images', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { imageTypes } = req.body; // ['foto_placa', 'foto_licencia']
    
    console.log(`🗑️ [ADMIN:${req.user.userId}] Eliminando imágenes de multa:`, {
      fineId: id,
      imageTypes
    });

    if (!imageTypes || !Array.isArray(imageTypes) || imageTypes.length === 0) {
      return res.status(400).json({ 
        error: 'Se deben especificar los tipos de imagen a eliminar',
        example: { imageTypes: ['foto_placa', 'foto_licencia'] }
      });
    }

    // Validar tipos de imagen válidos
    const validTypes = ['foto_placa', 'foto_licencia'];
    const invalidTypes = imageTypes.filter(type => !validTypes.includes(type));
    
    if (invalidTypes.length > 0) {
      return res.status(400).json({ 
        error: 'Tipos de imagen inválidos',
        invalidTypes,
        validTypes
      });
    }

    await Fine.removeImages(id, imageTypes);
    
    console.log(`✅ [ADMIN:${req.user.userId}] Imágenes eliminadas exitosamente`);
    
    res.json({ 
      message: 'Imágenes eliminadas exitosamente',
      deleted: imageTypes 
    });
    
  } catch (error) {
    console.error(`💥 [ADMIN:${req.user.userId}] Error eliminando imágenes:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// ===== RUTAS GENÉRICAS (/ debe ir antes de /:id) =====

// Obtener todas las multas (solo admin)
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    console.log(`📋 [ADMIN:${req.user.userId}] Usuario solicitando todas las multas:`, {
      userId: req.user.userId,
      email: req.user.email,
      rol: req.user.rol
    });
    
    const fines = await Fine.findAll();
    
    // Agregar URLs de imágenes
    const finesWithImageUrls = fines.map(fine => ({
      ...fine,
      foto_placa_url: getImageUrl(fine.foto_placa),
      foto_licencia_url: getImageUrl(fine.foto_licencia)
    }));
    
    console.log(`✅ [ADMIN:${req.user.userId}] Se encontraron ${fines.length} multas`);
    res.json(finesWithImageUrls);
  } catch (error) {
    console.error(`💥 [ADMIN:${req.user.userId}] Error obteniendo multas:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// ===== RUTA DINÁMICA /:id (DEBE IR AL FINAL) =====

// Obtener UNA multa específica por ID (ciudadano solo ve sus propias multas, admin ve todas)
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    console.log(`🔍 [USER:${req.user.userId}] Buscando multa con ID: ${req.params.id}`, {
      userId: req.user.userId,
      email: req.user.email,
      rol: req.user.rol
    });
    
    const fine = await Fine.findById(req.params.id);
    if (!fine) {
      console.log(`❌ [USER:${req.user.userId}] Multa no encontrada: ${req.params.id}`);
      return res.status(404).json({ error: 'Multa no encontrada' });
    }
    
    // ✅ VERIFICACIÓN CRÍTICA: Solo el dueño de la multa puede verla (o admin)
    if (fine.usuario_id !== req.user.userId && req.user.rol !== 'administrador') {
      console.log(`🚫 [USER:${req.user.userId}] Acceso denegado a multa: ${req.params.id}`, {
        multaUsuarioId: fine.usuario_id,
        usuarioActualId: req.user.userId,
        rolUsuario: req.user.rol
      });
      return res.status(403).json({ 
        error: 'No tienes permisos para ver esta multa'
      });
    }
    
    // Agregar URLs de imágenes
    const fineWithImageUrls = {
      ...fine,
      foto_placa_url: getImageUrl(fine.foto_placa),
      foto_licencia_url: getImageUrl(fine.foto_licencia)
    };
    
    console.log(`✅ [USER:${req.user.userId}] Multa encontrada y accesible: ${req.params.id}`);
    res.json(fineWithImageUrls);
  } catch (error) {
    console.error(`💥 [USER:${req.user.userId}] Error obteniendo multa:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// ===== OPERACIONES DE ESCRITURA (POST, PUT, DELETE) =====

// Crear nueva multa CON SOPORTE PARA ARCHIVOS
router.post('/', [
  authMiddleware,
  adminMiddleware,
  uploadMultiple,
  body('placa').notEmpty().withMessage('La placa es requerida'),
  body('motivo').notEmpty().withMessage('El motivo es requerido'),
  body('monto').isNumeric().withMessage('El monto debe ser numérico'),
  body('fecha_infraccion').isDate().withMessage('Fecha de infracción inválida'),
  body('nombre_completo').notEmpty().withMessage('El nombre completo es requerido'),
  body('curp').notEmpty().withMessage('El CURP es requerido'),
  body('email').isEmail().withMessage('Email inválido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log(`❌ [ADMIN:${req.user.userId}] Errores de validación:`, errors.array());
      
      // Limpiar archivos si hay errores de validación
      if (req.files) {
        cleanupFiles(req.files);
      }
      
      return res.status(400).json({ errors: errors.array() });
    }

    console.log(`📝 [ADMIN:${req.user.userId}] Creando nueva multa con archivos:`, {
      userId: req.user.userId,
      archivos_recibidos: req.files ? Object.keys(req.files) : 'ninguno',
      datos: {
        placa: req.body.placa,
        motivo: req.body.motivo,
        monto: req.body.monto,
        email: req.body.email
      }
    });

    // Procesar archivos subidos
    const fileInfo = processUploadedFiles(req.files);
    console.log('📁 Información de archivos procesada:', fileInfo);

    // Preparar datos de la multa incluyendo nombres de archivos
    const fineData = {
      ...req.body,
      ...fileInfo
    };

    // Crear la multa en la base de datos
    const fine = await Fine.create(fineData);
    console.log(`✅ [ADMIN:${req.user.userId}] Multa creada con ID: ${fine.id}`);

    // Enviar email de notificación
    try {
      await sendFineNotification(fine);
      console.log(`✅ [ADMIN:${req.user.userId}] Notificación enviada a: ${fine.email}`);
    } catch (emailError) {
      console.error(`❌ [ADMIN:${req.user.userId}] Error enviando notificación:`, emailError);
    }

    // Preparar respuesta con URLs de las imágenes
    const responseFine = {
      ...fine,
      foto_placa_url: getImageUrl(fine.foto_placa),
      foto_licencia_url: getImageUrl(fine.foto_licencia)
    };

    res.status(201).json({
      message: 'Multa creada exitosamente',
      fine: responseFine
    });
    
  } catch (error) {
    // Limpiar archivos en caso de error
    if (req.files) {
      cleanupFiles(req.files);
    }
    
    console.error(`💥 [ADMIN:${req.user.userId}] Error creando multa:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Actualizar multa CON SOPORTE PARA ARCHIVOS
router.put('/:id', [
  authMiddleware,
  adminMiddleware,
  uploadMultiple
], async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`🔄 [ADMIN:${req.user.userId}] Actualizando multa: ${id}`, {
      archivos: req.files ? Object.keys(req.files) : 'ninguno',
      campos_actualizados: Object.keys(req.body)
    });

    // Verificar si la multa existe primero
    const existingFine = await Fine.findById(id);
    if (!existingFine) {
      // Limpiar archivos si la multa no existe
      if (req.files) {
        cleanupFiles(req.files);
      }
      return res.status(404).json({ error: 'Multa no encontrada' });
    }

    // Procesar archivos subidos si existen
    let fileInfo = {};
    if (req.files && Object.keys(req.files).length > 0) {
      fileInfo = processUploadedFiles(req.files);
      console.log('📁 Archivos para actualizar:', fileInfo);
      
      // Eliminar archivos antiguos si se están reemplazando
      const { deleteImageFile } = require('../services/fileUploadService');
      
      if (fileInfo.foto_placa && existingFine.foto_placa) {
        deleteImageFile(existingFine.foto_placa);
      }
      
      if (fileInfo.foto_licencia && existingFine.foto_licencia) {
        deleteImageFile(existingFine.foto_licencia);
      }
    }

    // Combinar datos del body con información de archivos
    const updateData = {
      ...req.body,
      ...fileInfo
    };

    const fine = await Fine.update(id, updateData);

    // Preparar respuesta con URLs
    const responseFine = {
      ...fine,
      foto_placa_url: getImageUrl(fine.foto_placa),
      foto_licencia_url: getImageUrl(fine.foto_licencia)
    };

    console.log(`✅ [ADMIN:${req.user.userId}] Multa actualizada exitosamente: ${id}`);
    
    res.json({
      message: 'Multa actualizada exitosamente',
      fine: responseFine
    });
    
  } catch (error) {
    // Limpiar archivos en caso de error
    if (req.files) {
      cleanupFiles(req.files);
    }
    
    console.error(`💥 [ADMIN:${req.user.userId}] Error actualizando multa:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Función para enviar notificación por email
async function sendFineNotification(fine) {
  const hasImages = fine.foto_placa || fine.foto_licencia;
  
  let imagesInfo = '';
  if (hasImages) {
    const imagesList = [];
    if (fine.foto_placa) imagesList.push('✅ Foto de placa');
    if (fine.foto_licencia) imagesList.push('✅ Foto de licencia');
    
    imagesInfo = `
      <div style="margin: 15px 0;">
        <strong>📸 Evidencia fotográfica adjunta:</strong>
        <ul style="margin: 5px 0; padding-left: 20px;">
          ${imagesList.map(item => `<li>${item}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: fine.email,
    subject: 'Notificación de Multa - Sistema de Tránsito',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #e74c3c;">Notificación de Multa</h2>
        
        <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; margin: 20px 0;">
          <h3 style="color: #2c3e50;">Detalles de la Infracción</h3>
          
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 15px 0;">
            <div>
              <strong>Folio:</strong> ${fine.id}
            </div>
            <div>
              <strong>Placa:</strong> ${fine.placa}
            </div>
            <div>
              <strong>Fecha:</strong> ${new Date(fine.fecha_infraccion).toLocaleDateString('es-MX')}
            </div>
            <div>
              <strong>Hora:</strong> ${fine.hora_infraccion}
            </div>
          </div>
          
          <div style="margin: 15px 0;">
            <strong>Motivo:</strong> ${fine.motivo}
          </div>
          
          <div style="margin: 15px 0; font-size: 18px; color: #e74c3c;">
            <strong>Monto:</strong> $${parseFloat(fine.monto).toFixed(2)} MXN
          </div>
          
          <div style="margin: 15px 0;">
            <strong>Ubicación:</strong> ${fine.calle}, ${fine.colonia}, ${fine.municipio}
          </div>
          
          ${imagesInfo}
        </div>
        
        <div style="background: #fff3cd; padding: 15px; border-radius: 5px; border: 1px solid #ffeaa7; margin: 20px 0;">
          <strong>⚠️ Importante:</strong> 
          <p style="margin: 10px 0;">Esta multa debe ser pagada dentro de los próximos 30 días naturales.</p>
          <p style="margin: 10px 0;">Puede realizar el pago en línea a través de nuestro portal o en las oficinas de tránsito municipal.</p>
        </div>
        
        <div style="background: #e8f4f8; padding: 15px; border-radius: 5px; border-left: 4px solid #3498db; margin: 20px 0;">
          <strong>💡 Descuentos disponibles:</strong>
          <p style="margin: 10px 0;">Pague dentro de los primeros 15 días y obtenga un descuento del 20%.</p>
        </div>
        
        <p style="color: #666; font-size: 12px; margin-top: 30px; text-align: center;">
          Este es un mensaje automático del Sistema de Tránsito Municipal.<br>
          Por favor no responda a este correo.
        </p>
      </div>
    `
  };
  
  await nodemailer.sendMail(mailOptions);
}

module.exports = router;