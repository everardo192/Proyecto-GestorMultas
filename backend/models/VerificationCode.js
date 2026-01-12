const pool = require('../config/database');
const nodemailer = require('../config/nodemailer');

class VerificationCode {
  static async generateCode(userId, email) {
    // Eliminar códigos anteriores
    await pool.query('DELETE FROM codigos_verificacion WHERE user_id = $1', [userId]);
    
    // Generar código de 6 dígitos
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000); // 2 minutos
    
    const query = `
      INSERT INTO codigos_verificacion (user_id, code, expires_at)
      VALUES ($1, $2, $3)
    `;
    await pool.query(query, [userId, code, expiresAt]);
    
    // Mostrar código en consola del servidor (para desarrollo/offline)
    console.log('📧 CÓDIGO DE VERIFICACIÓN GENERADO:');
    console.log('===================================');
    console.log(`👤 Usuario: ${email}`);
    console.log(`🔢 Código: ${code}`);
    console.log(`⏰ Expira: ${expiresAt.toLocaleTimeString()}`);
    console.log('===================================\n');
    
    // Enviar email (solo si hay conexión)
    await this.sendVerificationEmail(email, code);
    
    return code;
  }

  static async verifyCode(userId, code) {
    const query = `
      SELECT * FROM codigos_verificacion 
      WHERE user_id = $1 AND code = $2 AND expires_at > NOW()
    `;
    const result = await pool.query(query, [userId, code]);
    
    if (result.rows.length === 0) {
      return false;
    }
    
    // Eliminar código usado
    await pool.query('DELETE FROM codigos_verificacion WHERE user_id = $1', [userId]);
    
    return true;
  }

  static async sendVerificationEmail(email, code) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Código de Verificación - Two Factor Auth',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Código de Verificación</h2>
          <p>Tu código de verificación es:</p>
          <div style="background: #f4f4f4; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
            ${code}
          </div>
          <p>Este código expirará en 2 minutos.</p>
          <p style="color: #666; font-size: 12px;">Si no solicitaste este código, puedes ignorar este mensaje.</p>
        </div>
      `
    };
    
    try {
      await nodemailer.sendMail(mailOptions);
      console.log(`✅ Código de verificación enviado a: ${email}`);
    } catch (error) {
      console.error('❌ Error enviando email:', error.message);
      console.log('💡 Modo offline: Usa el código mostrado en la consola del servidor');
      // No lanzamos error para permitir modo offline
    }
  }

  static async resetVerificationStatus(userId) {
    const query = 'UPDATE usuarios SET verificado = $1 WHERE id = $2';
    await pool.query(query, [false, userId]);
    console.log(`🔄 Estado de verificación reiniciado para usuario: ${userId}`);
  }
}

module.exports = VerificationCode;