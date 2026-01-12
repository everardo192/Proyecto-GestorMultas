const errorHandler = (error, req, res, next) => {
  console.error('Error capturado:', error);

  // Error de validación de express-validator
  if (error.status === 400) {
    return res.status(400).json({
      error: 'Datos de entrada inválidos',
      details: error.message
    });
  }

  // Error de autenticación JWT
  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'Token inválido' });
  }

  if (error.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Token expirado' });
  }

  // Error de base de datos
  if (error.code === '23505') { // Violación de unique constraint
    return res.status(400).json({ error: 'El registro ya existe' });
  }

  if (error.code === '23503') { // Violación de foreign key
    return res.status(400).json({ error: 'Referencia inválida' });
  }

  // Error general del servidor
  res.status(500).json({ 
    error: 'Error interno del servidor',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
};

module.exports = errorHandler;