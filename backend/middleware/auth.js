const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  try {
    const token = req.header('Authorization');
    
    if (!token) {
      console.log('❌ [AUTH] No se proporcionó token de autorización');
      return res.status(401).json({ error: 'Token de acceso requerido' });
    }

    // Eliminar "Bearer " del token si está presente
    const actualToken = token.startsWith('Bearer ') ? token.slice(7) : token;
    
    console.log('🔐 [AUTH] Verificando token...', {
      tokenLength: actualToken.length,
      endpoint: req.originalUrl
    });
    
    try {
      const decoded = jwt.verify(actualToken, process.env.JWT_SECRET);
      req.user = decoded;
      console.log('✅ [AUTH] Usuario autenticado:', {
        userId: decoded.userId,
        email: decoded.email,
        rol: decoded.rol,
        endpoint: req.originalUrl
      });
      next();
    } catch (jwtError) {
      console.log('❌ [AUTH] Error verificando token:', {
        error: jwtError.message,
        type: jwtError.name,
        endpoint: req.originalUrl
      });
      
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expirado' });
      } else if (jwtError.name === 'JsonWebTokenError') {
        return res.status(401).json({ error: 'Token inválido' });
      } else {
        throw jwtError;
      }
    }
  } catch (error) {
    console.error('💥 [AUTH] Error en middleware de autenticación:', error);
    res.status(500).json({ error: 'Error interno del servidor en autenticación' });
  }
};

// Middleware para verificar rol de administrador
const adminMiddleware = (req, res, next) => {
  try {
    if (!req.user) {
      console.log('❌ [ADMIN] Usuario no autenticado en adminMiddleware');
      return res.status(401).json({ error: 'Usuario no autenticado' });
    }

    console.log('🔐 [ADMIN] Verificando rol de administrador:', {
      userId: req.user.userId,
      email: req.user.email,
      rolActual: req.user.rol,
      rolRequerido: 'administrador',
      endpoint: req.originalUrl
    });

    if (req.user.rol !== 'administrador') {
      console.log('❌ [ADMIN] Acceso denegado - Rol incorrecto:', {
        userId: req.user.userId,
        email: req.user.email,
        rolActual: req.user.rol,
        rolRequerido: 'administrador',
        endpoint: req.originalUrl
      });
      return res.status(403).json({ 
        error: 'Acceso denegado. Se requiere rol de administrador.',
        userRol: req.user.rol 
      });
    }
    
    console.log('✅ [ADMIN] Acceso de administrador permitido:', {
      userId: req.user.userId,
      email: req.user.email,
      endpoint: req.originalUrl
    });
    next();
  } catch (error) {
    console.error('💥 [ADMIN] Error en middleware de administrador:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = {
  authMiddleware,
  adminMiddleware
};