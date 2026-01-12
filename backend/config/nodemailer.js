const nodemailer = require('nodemailer');
require('dotenv').config(); // Cargar .env explícitamente

console.log('🔍 Debug - Variables de entorno:');
console.log('EMAIL_USER:', process.env.EMAIL_USER);
console.log('EMAIL_PASS length:', process.env.EMAIL_PASS ? process.env.EMAIL_PASS.length : 0);

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

transporter.verify(function (error, success) {
  if (error) {
    console.log('❌ Error configurando email:', error.message);
    console.log('💡 Sugerencia: Verifica que la contraseña de aplicación sea correcta');
  } else {
    console.log('✅ Servidor de email listo para enviar mensajes');
  }
});

module.exports = transporter;