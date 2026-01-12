// backend/server.js
const express = require('express');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./routes/auth');
const verificationRoutes = require('./routes/verification');
const protectedRoutes = require('./routes/protected');
const finesRoutes = require('./routes/fines');
const paymentRoutes = require('./routes/payments');
const receiptsRoutes = require('./routes/receipts');
const discountsRoutes = require('./routes/discounts');
const reportsRoutes = require('./routes/reports');
const passwordResetRoutes = require('./routes/passwordReset');
const errorHandler = require('./middleware/errorHandler');
const { authLimiter, verificationLimiter } = require('./middleware/rateLimit');
require('dotenv').config();

const app = express();

// ============================================
// 1. MIDDLEWARES BÁSICOS (ORDEN IMPORTANTE)
// ============================================
console.log('🔧 [SERVER] Configurando middlewares básicos...');

// CORS - debe ir primero
app.use(cors());
console.log('✅ [SERVER] CORS habilitado');

// SERVIR ARCHIVOS ESTÁTICOS (IMÁGENES) - CRÍTICO: antes de las rutas de API
const uploadsPath = path.join(__dirname, 'uploads');
app.use('/uploads', express.static(uploadsPath));
console.log('✅ [SERVER] Servidor de archivos estáticos configurado');
console.log(`📁 [SERVER] Ruta de uploads: ${uploadsPath}`);
console.log('🖼️  [SERVER] Imágenes accesibles en: http://localhost:${PORT}/uploads/[filename]');

// Parser de JSON - CRÍTICO: debe ir antes de todas las rutas
app.use(express.json());
console.log('✅ [SERVER] JSON parser habilitado');

// Parser de URL encoded
app.use(express.urlencoded({ extended: true }));
console.log('✅ [SERVER] URL encoded parser habilitado');

// ============================================
// 2. LOGGING MIDDLEWARE (OPCIONAL)
// ============================================
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`📨 [${timestamp}] ${req.method} ${req.path}`);
  
  // Log del body para debugging (solo en desarrollo)
  if (process.env.NODE_ENV !== 'production' && req.body && Object.keys(req.body).length > 0) {
    console.log('📦 [SERVER] Request body:', JSON.stringify(req.body, null, 2));
  }
  
  next();
});

// ============================================
// 3. RUTAS PÚBLICAS (sin autenticación)
// ============================================
console.log('🛣️  [SERVER] Registrando rutas públicas...');

// Ruta de salud (debe ir primera para verificación rápida)
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Servidor funcionando correctamente',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    features: {
      fileUploads: true,
      staticFiles: true,
      uploadsPath: '/uploads'
    }
  });
});
console.log('✅ [SERVER] Ruta /api/health registrada');

// Rutas de autenticación (con rate limiting)
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', authRoutes);
console.log('✅ [SERVER] Rutas de autenticación registradas en /api/auth');
console.log('   - POST /api/auth/login (con rate limiting)');
console.log('   - POST /api/auth/register (con rate limiting)');

// Rutas de verificación (con rate limiting)
app.use('/api/verification/verify', verificationLimiter);
app.use('/api/verification', verificationRoutes);
console.log('✅ [SERVER] Rutas de verificación registradas en /api/verification');

// Rutas de recuperación de contraseña
app.use('/api/password-reset', passwordResetRoutes);
console.log('✅ [SERVER] Rutas de recuperación de contraseña registradas en /api/password-reset');

// ============================================
// 4. RUTAS PROTEGIDAS (requieren autenticación)
// ============================================
console.log('🔒 [SERVER] Registrando rutas protegidas...');

// Rutas protegidas generales
app.use('/api/protected', protectedRoutes);
console.log('✅ [SERVER] Rutas protegidas registradas en /api/protected');

// Rutas de multas
app.use('/api/fines', finesRoutes);
console.log('✅ [SERVER] Rutas de multas registradas en /api/fines');
console.log('   - GET    /api/fines');
console.log('   - POST   /api/fines (con soporte de archivos)');
console.log('   - GET    /api/fines/:id');
console.log('   - PUT    /api/fines/:id (con soporte de archivos)');
console.log('   - GET    /api/fines/:id/images');
console.log('   - DELETE /api/fines/:id/images');
console.log('   - GET    /api/fines/my-fines');
console.log('   - GET    /api/fines/recent');

// Rutas de pagos
app.use('/api/payments', paymentRoutes);
console.log('✅ [SERVER] Rutas de pagos registradas en /api/payments');
console.log('   - POST /api/payments/create-order');
console.log('   - POST /api/payments/capture-order');
console.log('   - GET  /api/payments/success');
console.log('   - GET  /api/payments/cancel');

// Rutas de recibos/comprobantes
app.use('/api/receipts', receiptsRoutes);
console.log('✅ [SERVER] Rutas de recibos registradas en /api/receipts');

// Rutas de descuentos
app.use('/api/discounts', discountsRoutes);
console.log('✅ [SERVER] Rutas de descuentos registradas en /api/discounts');
console.log('   - GET    /api/discounts/types');
console.log('   - POST   /api/discounts/calculate');
console.log('   - POST   /api/discounts/apply/:fineId');
console.log('   - DELETE /api/discounts/remove/:fineId');
console.log('   - GET    /api/discounts/eligibility/:fineId');
console.log('   - GET    /api/discounts/stats (admin)');

// Rutas de reportes
app.use('/api/reports', reportsRoutes);
console.log('✅ [SERVER] Rutas de reportes registradas en /api/reports');
console.log('   - POST /api/reports/generate-pdf');
console.log('   - POST /api/reports/generate-excel');
console.log('   - GET  /api/reports/stats');
console.log('   - GET  /api/reports/summary');

// ============================================
// 5. MANEJO DE ERRORES 404
// ============================================

// Para rutas de API no encontradas
app.use((req, res, next) => {
  // Solo manejar rutas que empiecen con /api/
  if (req.path.startsWith('/api/')) {
    console.log('❌ [SERVER] Endpoint de API no encontrado:', req.originalUrl);
    return res.status(404).json({ 
      error: 'Endpoint de API no encontrado',
      path: req.originalUrl,
      method: req.method,
      message: 'Verifica que la ruta y el método HTTP sean correctos'
    });
  }
  
  // Para cualquier otra ruta
  console.log('❌ [SERVER] Ruta no encontrada:', req.originalUrl);
  res.status(404).json({ 
    error: 'Ruta no encontrada',
    path: req.originalUrl,
    message: 'Por favor, usa los endpoints de la API en /api'
  });
});

// ============================================
// 6. MIDDLEWARE DE MANEJO DE ERRORES GLOBAL
// ============================================
// IMPORTANTE: Este debe ir al FINAL de todas las rutas
app.use(errorHandler);
console.log('✅ [SERVER] Error handler registrado');

// ============================================
// 7. INICIO DEL SERVIDOR
// ============================================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('🚀 SERVIDOR INICIADO EXITOSAMENTE');
  console.log('='.repeat(60));
  console.log(`📍 Puerto: ${PORT}`);
  console.log(`📊 Entorno: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🕐 Timestamp: ${new Date().toISOString()}`);
  console.log(`🖼️  Archivos estáticos: http://localhost:${PORT}/uploads/`);
  console.log('='.repeat(60));
  console.log('\n📋 RUTAS DISPONIBLES:\n');
  console.log('  Públicas:');
  console.log('    GET  /api/health');
  console.log('    POST /api/auth/login');
  console.log('    POST /api/auth/register');
  console.log('    POST /api/verification/verify');
  console.log('    POST /api/password-reset/request');
  console.log('    POST /api/password-reset/verify');
  console.log('    POST /api/password-reset/reset');
  console.log('    GET  /uploads/:filename (archivos estáticos) 🆕');
  console.log('');
  console.log('  Protegidas (requieren autenticación):');
  console.log('    GET    /api/protected/*');
  console.log('    GET    /api/fines');
  console.log('    POST   /api/fines (multipart/form-data) 🆕');
  console.log('    GET    /api/fines/:id');
  console.log('    PUT    /api/fines/:id (multipart/form-data) 🆕');
  console.log('    GET    /api/fines/:id/images 🆕');
  console.log('    DELETE /api/fines/:id/images 🆕');
  console.log('    GET    /api/fines/my-fines');
  console.log('    GET    /api/fines/recent');
  console.log('    POST   /api/payments/create-order');
  console.log('    GET    /api/receipts/:id');
  console.log('    GET    /api/discounts/types');
  console.log('    POST   /api/discounts/calculate');
  console.log('    POST   /api/discounts/apply/:fineId');
  console.log('    DELETE /api/discounts/remove/:fineId');
  console.log('    POST   /api/reports/generate-pdf');
  console.log('    POST   /api/reports/generate-excel');
  console.log('    GET    /api/reports/stats');
  console.log('');
  console.log('='.repeat(60));
  console.log('✅ Servidor listo para recibir peticiones');
  console.log('✅ Sistema de archivos configurado y funcionando');
  console.log('='.repeat(60) + '\n');
});

// ============================================
// 8. MANEJO DE ERRORES NO CAPTURADOS
// ============================================

// Manejo de promesas no capturadas
process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 [SERVER] Promesa rechazada no manejada:', reason);
  console.error('En:', promise);
});

// Manejo de excepciones no capturadas
process.on('uncaughtException', (error) => {
  console.error('💥 [SERVER] Excepción no capturada:', error);
  // En producción, aquí deberías cerrar el servidor gracefully
  if (process.env.NODE_ENV === 'production') {
    console.error('🛑 [SERVER] Cerrando servidor debido a excepción no capturada...');
    process.exit(1);
  }
});

// Manejo de señales de terminación
process.on('SIGTERM', () => {
  console.log('👋 [SERVER] Señal SIGTERM recibida, cerrando servidor...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n👋 [SERVER] Señal SIGINT recibida (Ctrl+C), cerrando servidor...');
  process.exit(0);
});

module.exports = app;