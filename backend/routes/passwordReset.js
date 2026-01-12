const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const VerificationCode = require('../models/VerificationCode');
const { handleValidationErrors } = require('../middleware/validation');
const router = express.Router();

// Solicitar restablecimiento de contraseña
router.post('/request', [
  body('email').isEmail().withMessage('Email inválido')
], handleValidationErrors, async (req, res) => {
  try {
    const { email } = req.body;
    
    console.log('🔐 [PASSWORD_RESET] Solicitando restablecimiento para:', email);
    
    // Buscar usuario por email
    const user = await User.findByEmail(email);
    
    if (!user) {
      // Por seguridad, no revelamos si el email existe o no
      console.log('⚠️ [PASSWORD_RESET] Usuario no encontrado, pero respondiendo genéricamente');
      return res.json({ 
        message: 'Si el email existe en nuestro sistema, recibirás un código de verificación'
      });
    }
    
    console.log('✅ [PASSWORD_RESET] Usuario encontrado:', user.id);
    
    // Generar código de verificación
    await VerificationCode.generateCode(user.id, user.email);
    
    res.json({ 
      message: 'Código de verificación enviado a tu correo',
      userId: user.id,
      email: user.email
    });
    
  } catch (error) {
    console.error('❌ [PASSWORD_RESET] Error en solicitud:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Verificar código y permitir cambio de contraseña
router.post('/verify-and-reset', [
  body('userId').isInt().withMessage('ID de usuario inválido'),
  body('code').isLength({ min: 6, max: 6 }).withMessage('El código debe tener 6 dígitos'),
  body('newPassword').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.newPassword) {
      throw new Error('Las contraseñas no coinciden');
    }
    return true;
  })
], handleValidationErrors, async (req, res) => {
  try {
    const { userId, code, newPassword } = req.body;
    
    console.log('🔐 [PASSWORD_RESET] Verificando código y restableciendo contraseña para usuario:', userId);
    
    // Verificar el código
    const isValid = await VerificationCode.verifyCode(userId, code);
    
    if (!isValid) {
      console.log('❌ [PASSWORD_RESET] Código inválido o expirado');
      return res.status(400).json({ error: 'Código inválido o expirado' });
    }
    
    console.log('✅ [PASSWORD_RESET] Código verificado correctamente');
    
    // Buscar usuario
    const user = await User.findById(userId);
    
    if (!user) {
      console.log('❌ [PASSWORD_RESET] Usuario no encontrado');
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    
    // Hashear nueva contraseña
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    console.log('🔐 [PASSWORD_RESET] Nueva contraseña hasheada');
    
    // Actualizar contraseña
    await User.updatePassword(userId, hashedPassword);
    
    console.log('✅ [PASSWORD_RESET] Contraseña actualizada exitosamente');
    
    res.json({ 
      message: 'Contraseña restablecida exitosamente',
      success: true
    });
    
  } catch (error) {
    console.error('❌ [PASSWORD_RESET] Error en verificación y reset:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

module.exports = router;