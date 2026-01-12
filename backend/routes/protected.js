const express = require('express');
const { authMiddleware } = require('../middleware/auth'); // ✅ Importación corregida
const router = express.Router();

// Ruta protegida - requiere token válido
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    res.json({
      message: 'Acceso autorizado a perfil protegido',
      user: req.user,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error en ruta protegida:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Ruta para verificar token
router.get('/verify-token', authMiddleware, async (req, res) => {
  try {
    res.json({
      valid: true,
      user: req.user,
      message: 'Token válido'
    });
  } catch (error) {
    console.error('Error verificando token:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;