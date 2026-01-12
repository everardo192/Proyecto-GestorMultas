const rateLimit = require('express-rate-limit');

// Límite para login y registro
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // máximo 5 intentos por ventana de tiempo
  message: {
    error: 'Demasiados intentos de autenticación. Intenta nuevamente en 15 minutos.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Límite para verificación de código
const verificationLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutos
  max: 10, // máximo 10 intentos
  message: {
    error: 'Demasiados intentos de verificación. Intenta nuevamente en 10 minutos.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  authLimiter,
  verificationLimiter
};