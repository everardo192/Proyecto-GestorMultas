const nodemailer = require('../config/nodemailer');
const PDFService = require('./pdfService');

class EmailService {
  static async sendPaymentConfirmation(fine, paymentData) {
    try {
      console.log('📧 Enviando confirmación de pago...', {
        email: fine.email,
        fineId: fine.id,
        monto: fine.monto,
        tipoMonto: typeof fine.monto
      });

      // Verificar y convertir monto si es necesario
      const monto = PDFService.getSafeAmount(fine.monto);
      const fineConMontoCorregido = {
        ...fine,
        monto: monto
      };

      // Generar PDF
      const pdfBuffer = await PDFService.generateReceipt(fineConMontoCorregido, paymentData);
      
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: fine.email,
        subject: `Comprobante de Pago - Multa ${fine.id}`,
        html: this.getPaymentEmailTemplate(fineConMontoCorregido, paymentData),
        attachments: [
          {
            filename: `comprobante-multa-${fine.id}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf'
          }
        ]
      };

      await nodemailer.sendMail(mailOptions);
      console.log('✅ Email de confirmación enviado correctamente');
      
    } catch (error) {
      console.error('❌ Error enviando email de confirmación:', error);
      throw error;
    }
  }

  static getPaymentEmailTemplate(fine, paymentData) {
    // Asegurar que el monto esté formateado correctamente
    const monto = PDFService.getSafeAmount(fine.monto);
    const montoFormateado = monto.toFixed(2);
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; color: #333; }
          .header { background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; background: #f8f9fa; }
          .receipt { background: white; padding: 25px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); margin: 20px 0; }
          .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          .amount { font-size: 24px; color: #27ae60; font-weight: bold; }
          .button { background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>✅ Pago Completado Exitosamente</h1>
          <p>Comprobante de pago de multa de tránsito</p>
        </div>
        
        <div class="content">
          <div class="receipt">
            <h2>Detalles del Pago</h2>
            <p><strong>Folio de Multa:</strong> ${fine.id}</p>
            <p><strong>Placa:</strong> ${fine.placa}</p>
            <p><strong>Motivo:</strong> ${fine.motivo}</p>
            <p><strong>Monto Pagado:</strong> <span class="amount">$${montoFormateado} MXN</span></p>
            <p><strong>Fecha de Pago:</strong> ${new Date().toLocaleDateString('es-MX')}</p>
            <p><strong>Método de Pago:</strong> PayPal</p>
            <p><strong>ID de Transacción:</strong> ${paymentData.id || paymentData.transactionId || 'N/A'}</p>
          </div>

          <div style="text-align: center;">
            <p>🔍 <strong>Se ha adjuntado el comprobante en PDF</strong> con la factura correspondiente.</p>
            <p>Puedes descargarlo e imprimirlo para tus registros.</p>
          </div>
        </div>

        <div class="footer">
          <p>Este es un mensaje automático, por favor no responda a este correo.</p>
          <p>Municipio de ${fine.municipio} - Departamento de Tránsito</p>
        </div>
      </body>
      </html>
    `;
  }
}

module.exports = EmailService;