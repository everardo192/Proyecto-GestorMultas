const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const VerificationCode = require('../models/VerificationCode');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const router = express.Router();

// ==================== ENDPOINTS PROTEGIDOS ====================

// Obtener información del usuario actual
router.get('/me', authMiddleware, async (req, res) => {
  try {
    console.log(`👤 [USER:${req.user.userId}] Solicitando información del usuario actual`);
    
    const user = await User.findById(req.user.userId);
    if (!user) {
      console.log(`❌ [USER:${req.user.userId}] Usuario no encontrado`);
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    
    console.log(`✅ [USER:${req.user.userId}] Información del usuario obtenida:`, {
      id: user.id,
      email: user.email,
      rol: user.rol,
      verificado: user.verificado
    });
    
    res.json({
      success: true,
      user: {
        id: user.id,
        nombre_completo: user.nombre_completo,
        email: user.email,
        username: user.username,
        rol: user.rol,
        verificado: user.verificado
      }
    });
  } catch (error) {
    console.error(`💥 [USER:${req.user.userId}] Error obteniendo información del usuario:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Obtener lista de ciudadanos (solo administradores) - CORREGIDO
router.get('/citizens', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    console.log(`📋 [ADMIN:${req.user.userId}] Obteniendo lista de ciudadanos...`);
    
    const citizens = await User.findCitizens();
    
    // ✅ Asegurar que siempre retorne un array
    const citizensArray = Array.isArray(citizens) ? citizens : [];
    
    console.log(`✅ [ADMIN:${req.user.userId}] Se encontraron ${citizensArray.length} ciudadanos`);
    
    // ✅ Retornar estructura consistente - SOLO el array de ciudadanos
    res.json(citizensArray);
    
  } catch (error) {
    console.error(`💥 [ADMIN:${req.user.userId}] Error obteniendo ciudadanos:`, error);
    
    // ✅ En caso de error, retornar array vacío para consistencia
    res.status(500).json([]);
  }
});

// ==================== ENDPOINTS PÚBLICOS ====================

// Registro de usuarios
router.post('/register', [
  body('nombre_completo').notEmpty().withMessage('El nombre completo es requerido'),
  body('username').notEmpty().withMessage('El nombre de usuario es requerido'),
  body('email').isEmail().withMessage('Email inválido'),
  body('password').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres')
], async (req, res) => {
  try {
    console.log('📝 Intentando registrar usuario:', req.body.email);
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Errores de validación:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { nombre_completo, username, email, password, confirmar_password, rol } = req.body;

    // Verificar si el usuario actual es admin (para permitir crear otros admins)
    const token = req.header('Authorization');
    let currentUserIsAdmin = false;
    
    if (token) {
      try {
        const actualToken = token.startsWith('Bearer ') ? token.slice(7) : token;
        const decoded = jwt.verify(actualToken, process.env.JWT_SECRET);
        currentUserIsAdmin = decoded.rol === 'administrador';
        console.log('🔐 Usuario autenticado en registro:', { 
          userId: decoded.userId, 
          rol: decoded.rol,
          puedeCrearAdmin: currentUserIsAdmin 
        });
      } catch (error) {
        // Token inválido o expirado, continuar como usuario normal
        console.log('⚠️ Token inválido en registro, continuando como usuario normal');
      }
    }

    // Si se intenta crear un admin y el usuario actual no es admin, rechazar
    if (rol === 'administrador' && !currentUserIsAdmin) {
      console.log('❌ Intento de crear admin sin permisos');
      return res.status(403).json({ 
        error: 'No tienes permisos para crear usuarios administradores' 
      });
    }

    // Validar que las contraseñas coincidan
    if (password !== confirmar_password) {
      console.log('❌ Contraseñas no coinciden');
      return res.status(400).json({ error: 'Las contraseñas no coinciden' });
    }

    // Verificar si email ya existe
    const existingUserByEmail = await User.findByEmail(email);
    if (existingUserByEmail) {
      console.log('❌ Email ya registrado:', email);
      return res.status(400).json({ error: 'El email ya está registrado' });
    }

    // Verificar si username ya existe
    const existingUserByUsername = await User.findByUsername(username);
    if (existingUserByUsername) {
      console.log('❌ Username ya registrado:', username);
      return res.status(400).json({ error: 'El nombre de usuario ya está registrado' });
    }

    // Hashear contraseña
    const hashedPassword = await bcrypt.hash(password, 12);
    console.log('🔐 Contraseña hasheada correctamente');
    
    // Determinar el rol del nuevo usuario
    // Por defecto es ciudadano, solo admin puede crear otros admins
    const userRol = currentUserIsAdmin ? (rol || 'ciudadano') : 'ciudadano';
    
    // Crear usuario
    const user = await User.create({
      nombre_completo,
      username,
      email,
      password: hashedPassword,
      rol: userRol
    });

    console.log(`✅ Usuario creado exitosamente - ID: ${user.id}, Rol: ${user.rol}`);

    res.status(201).json({ 
      message: 'Usuario registrado exitosamente',
      user: { 
        id: user.id, 
        email: user.email, 
        nombre_completo: user.nombre_completo,
        username: user.username,
        rol: user.rol
      }
    });
    
  } catch (error) {
    console.error('💥 Error en registro:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Login de usuarios
router.post('/login', [
  body('username').notEmpty().withMessage('El nombre de usuario es requerido'),
  body('password').notEmpty().withMessage('La contraseña es requerida')
], async (req, res) => {
  try {
    console.log('🔑 Intento de login para:', req.body.username);
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Errores de validación en login');
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, password } = req.body;
    
    // Buscar usuario por username
    const user = await User.findByUsername(username);

    if (!user) {
      console.log('❌ Usuario no encontrado:', username);
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Verificar contraseña
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      console.log('❌ Contraseña inválida para:', username);
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    console.log(`✅ Credenciales válidas para: ${username} (Rol: ${user.rol})`);

    // SIEMPRE requerir verificación en dos pasos
    console.log('🔄 Generando código de verificación 2FA...');
    await VerificationCode.generateCode(user.id, user.email);
    
    res.status(200).json({ 
      requiresVerification: true,
      message: 'Se requiere verificación en dos pasos',
      user: { 
        id: user.id, 
        email: user.email,
        username: user.username,
        nombre_completo: user.nombre_completo,
        rol: user.rol
      }
    });

  } catch (error) {
    console.error('💥 Error en login:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Cerrar sesión
router.post('/logout', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    console.log(`🔒 [USER:${userId}] Cerrando sesión`);
    
    // Resetear el estado de verificación para forzar 2FA en el próximo login
    await VerificationCode.resetVerificationStatus(userId);
    
    console.log(`✅ [USER:${userId}] Sesión cerrada correctamente`);
    
    res.json({ 
      message: 'Sesión cerrada correctamente. Se requerirá verificación en dos pasos en el próximo inicio de sesión.',
      success: true 
    });
  } catch (error) {
    console.error(`💥 [USER:${req.user.userId}] Error en logout:`, error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Verificar estado de autenticación (útil para validar tokens)
router.get('/verify', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        nombre_completo: user.nombre_completo,
        rol: user.rol
      }
    });
  } catch (error) {
    console.error('💥 Error verificando token:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

module.exports = router;