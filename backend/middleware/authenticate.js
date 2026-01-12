// backend/middleware/authenticate.js
const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  try {
    // Obtener token del header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        error: 'No autorizado',
        message: 'Token no proporcionado' 
      });
    }
    
    // Extraer token
    const token = authHeader.substring(7); // Remover "Bearer "
    
    // Verificar token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Agregar información del usuario al request
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      rol: decoded.rol,
      username: decoded.username
    };
    
    console.log(`✅ [AUTH] Usuario autenticado: ${req.user.email} (${req.user.rol})`);
    
    next();
    
  } catch (error) {
    console.error('❌ [AUTH] Error de autenticación:', error.message);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Token expirado',
        message: 'Por favor, inicia sesión nuevamente'
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        error: 'Token inválido',
        message: 'Token de autenticación inválido'
      });
    }
    
    return res.status(401).json({ 
      error: 'No autorizado',
      message: 'Error de autenticación'
    });
  }
};

module.exports = authenticate;