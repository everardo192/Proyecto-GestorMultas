// backend/middleware/isAdmin.js
const isAdmin = (req, res, next) => {
  try {
    // Verificar que el usuario esté autenticado
    if (!req.user) {
      return res.status(401).json({ 
        error: 'No autorizado',
        message: 'Debe estar autenticado para acceder a este recurso'
      });
    }
    
    // Verificar que el usuario sea administrador
    if (req.user.rol !== 'administrador') {
      console.log(`⛔ [ADMIN] Acceso denegado para usuario ${req.user.email} (rol: ${req.user.rol})`);
      return res.status(403).json({ 
        error: 'Acceso denegado',
        message: 'Solo los administradores pueden acceder a este recurso'
      });
    }
    
    console.log(`✅ [ADMIN] Acceso concedido a administrador: ${req.user.email}`);
    next();
    
  } catch (error) {
    console.error('❌ [ADMIN] Error verificando permisos de administrador:', error);
    return res.status(500).json({ 
      error: 'Error interno del servidor',
      message: 'Error verificando permisos'
    });
  }
};

module.exports = isAdmin;