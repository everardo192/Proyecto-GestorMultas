const { validationResult } = require('express-validator');
const jwt = require('jsonwebtoken'); // ✅ Importación faltante agregada

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
      field: error.param,
      message: error.msg
    }));
    
    return res.status(400).json({
      error: 'Errores de validación',
      details: errorMessages
    });
  }
  
  next();
};

const optionalAuth = (req, res, next) => {
  const token = req.header('Authorization');
  
  if (token) {
    const actualToken = token.startsWith('Bearer ') ? token.slice(7) : token;
    
    try {
      const decoded = jwt.verify(actualToken, process.env.JWT_SECRET);
      req.user = decoded;
    } catch (error) {
      // Si el token es inválido, continuamos sin usuario autenticado
      req.user = null;
    }
  }
  
  next();
};

module.exports = {
  handleValidationErrors,
  optionalAuth
};