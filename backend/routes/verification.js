const express = require('express');
const { body } = require('express-validator');
const VerificationCode = require('../models/VerificationCode');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { handleValidationErrors } = require('../middleware/validation');
const router = express.Router();

// Verificar código
router.post('/verify', [
  body('user_id').isInt().withMessage('ID de usuario inválido'),
  body('code').isLength({ min: 6, max: 6 }).withMessage('El código debe tener 6 dígitos')
], handleValidationErrors, async (req, res) => {
  try {
    console.log('🔍 Verificando código para user_id:', req.body.user_id);
    console.log('🔢 Código recibido:', req.body.code);

    const { user_id, code } = req.body;

    const isValid = await VerificationCode.verifyCode(user_id, code);
    
    if (!isValid) {
      console.log('❌ Código inválido o expirado');
      return res.status(400).json({ error: 'Código inválido o expirado' });
    }

    console.log('✅ Código verificado correctamente');

    // Marcar usuario como verificado
    await User.updateVerificationStatus(user_id, true);
    console.log('✅ Usuario marcado como verificado');

    // Obtener usuario actualizado
    const user = await User.findById(user_id);
    
    if (!user) {
      console.log('❌ Usuario no encontrado después de verificación');
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    console.log('✅ Usuario encontrado:', user.email);

    // Generar token JWT con información del rol
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        rol: user.rol  // ← Rol incluido en el token
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    console.log('✅ Token JWT generado');

    res.json({
      token,
      user: {
        id: user.id,
        nombre_completo: user.nombre_completo,
        email: user.email,
        rol: user.rol  // ← Rol incluido en la respuesta
      }
    });

  } catch (error) {
    console.error('💥 Error en verificación:', error);
    console.error('💥 Stack trace:', error.stack);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Reenviar código de verificación
router.post('/resend', [
  body('user_id').isInt().withMessage('ID de usuario inválido'),
  body('email').isEmail().withMessage('Email inválido')
], handleValidationErrors, async (req, res) => {
  try {
    const { user_id, email } = req.body;

    // Verificar que el usuario existe
    const user = await User.findById(user_id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Generar nuevo código
    await VerificationCode.generateCode(user_id, email);

    res.json({ message: 'Código de verificación reenviado' });
  } catch (error) {
    console.error('Error al reenviar código:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;