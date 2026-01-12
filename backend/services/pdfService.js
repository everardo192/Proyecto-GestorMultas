const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class PDFService {
  static generateReceipt(fine, paymentData) {
    return new Promise((resolve, reject) => {
      try {
        console.log('📄 [PDF] Generando comprobante de pago...');
        console.log('💰 [PDF] Multa con descuento:', {
          id: fine.id,
          monto_original: fine.monto,
          monto_final: fine.monto_final,
          descuento_tipo: fine.descuento_tipo,
          descuento_monto: fine.descuento_monto,
          descuento_porcentaje: fine.descuento_porcentaje
        });

        const doc = new PDFDocument({ margin: 50 });
        const buffers = [];
        
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfData = Buffer.concat(buffers);
          console.log('✅ [PDF] Comprobante generado exitosamente');
          resolve(pdfData);
        });

        // Encabezado
        this.addHeader(doc, fine);
        
        // Información de la multa
        this.addFineInfo(doc, fine);
        
        // Información del pago
        this.addPaymentInfo(doc, paymentData);
        
        // Información fiscal (Factura)
        this.addInvoiceInfo(doc, fine);
        
        // Pie de página
        this.addFooter(doc);
        
        doc.end();
      } catch (error) {
        console.error('❌ [PDF] Error generando comprobante:', error);
        reject(error);
      }
    });
  }

  // Función auxiliar para asegurar que el monto sea número
  static getSafeAmount(monto) {
    if (typeof monto === 'string') {
      // Remover caracteres no numéricos excepto punto decimal
      const numericString = monto.replace(/[^\d.]/g, '');
      return parseFloat(numericString) || 0;
    }
    return Number(monto) || 0;
  }

  static addHeader(doc, fine) {
    // Logo (puedes agregar un logo si tienes)
    doc.fontSize(20)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('SISTEMA DE MULTAS DE TRÁNSITO', 50, 50, { align: 'center' });
    
    doc.fontSize(16)
       .fillColor('#7f8c8d')
       .text('COMPROBANTE DE PAGO Y FACTURA', 50, 80, { align: 'center' });
    
    // Línea separadora
    doc.moveTo(50, 110)
       .lineTo(550, 110)
       .strokeColor('#bdc3c7')
       .lineWidth(1)
       .stroke();
  }

  static addFineInfo(doc, fine) {
    let y = 130;
    
    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('INFORMACIÓN DE LA MULTA', 50, y);
    
    y += 30;
    
    const fineInfo = [
      { label: 'Folio:', value: `MULTA-${fine.id}` },
      { label: 'Placa:', value: fine.placa },
      { label: 'Motivo:', value: fine.motivo },
      { label: 'Fecha de Infracción:', value: new Date(fine.fecha_infraccion).toLocaleDateString('es-MX') },
      { label: 'Hora:', value: fine.hora_infraccion },
      { label: 'Ubicación:', value: `${fine.calle}, ${fine.colonia}, ${fine.municipio}` }
    ];
    
    fineInfo.forEach(info => {
      doc.fontSize(10)
         .font('Helvetica-Bold')
         .fillColor('#34495e')
         .text(info.label, 50, y);
      
      doc.font('Helvetica')
         .fillColor('#2c3e50')
         .text(info.value, 150, y);
      
      y += 20;
    });
    
    // Línea separadora
    doc.moveTo(50, y + 10)
       .lineTo(550, y + 10)
       .strokeColor('#bdc3c7')
       .lineWidth(1)
       .stroke();
  }

  static addPaymentInfo(doc, paymentData) {
    let y = doc.y + 30;
    
    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('INFORMACIÓN DEL PAGO', 50, y);
    
    y += 30;
    
    const paymentInfo = [
      { label: 'Fecha de Pago:', value: new Date().toLocaleDateString('es-MX') },
      { label: 'Hora de Pago:', value: new Date().toLocaleTimeString('es-MX') },
      { label: 'Método de Pago:', value: 'PayPal' },
      { label: 'ID de Transacción:', value: paymentData.id || paymentData.transactionId || 'N/A' },
      { label: 'Estado:', value: 'COMPLETADO' }
    ];
    
    paymentInfo.forEach(info => {
      doc.fontSize(10)
         .font('Helvetica-Bold')
         .fillColor('#34495e')
         .text(info.label, 50, y);
      
      doc.font('Helvetica')
         .fillColor('#2c3e50')
         .text(info.value, 150, y);
      
      y += 20;
    });
  }

  static addInvoiceInfo(doc, fine) {
    let y = doc.y + 30;
    
    // Obtener monto seguro como número
    const monto = this.getSafeAmount(fine.monto);
    const montoFinal = fine.monto_final ? this.getSafeAmount(fine.monto_final) : monto;
    const tieneDescuento = fine.descuento_tipo && fine.descuento_monto > 0;
    const descuentoMonto = tieneDescuento ? this.getSafeAmount(fine.descuento_monto) : 0;
    
    console.log('💵 [PDF] Montos para factura:', {
      monto_original: monto,
      monto_final: montoFinal,
      tiene_descuento: tieneDescuento,
      descuento_monto: descuentoMonto
    });
    
    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('FACTURA ELECTRÓNICA', 50, y);
    
    y += 30;
    
    // Información del contribuyente (municipio)
    const invoiceInfo = [
      { label: 'RFC Emisor:', value: 'MPT123456789' },
      { label: 'Razón Social:', value: `Municipio de ${fine.municipio}` },
      { label: 'Domicilio Fiscal:', value: 'Palacio Municipal S/N, Centro' },
      { label: 'Regimen Fiscal:', value: 'Régimen de Actividades Empresariales' },
      { label: 'Lugar de Expedición:', value: fine.municipio },
      { label: 'Folio Fiscal:', value: `FISC-${fine.id}-${Date.now()}` }
    ];
    
    invoiceInfo.forEach(info => {
      doc.fontSize(9)
         .font('Helvetica-Bold')
         .fillColor('#34495e')
         .text(info.label, 50, y);
      
      doc.font('Helvetica')
         .fillColor('#2c3e50')
         .text(info.value, 120, y);
      
      y += 15;
    });
    
    // Desglose de pago - ACTUALIZADO PARA INCLUIR DESCUENTOS
    y += 10;
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#34495e')
       .text('DESGLOSE DEL PAGO', 50, y);
    
    y += 20;
    
    // Tabla de conceptos
    const startY = y;
    
    // Encabezados de tabla
    doc.fontSize(8)
       .font('Helvetica-Bold')
       .fillColor('#ffffff')
       .rect(50, y, 500, 20)
       .fill('#2c3e50');
    
    doc.text('Concepto', 55, y + 7);
    doc.text('Cantidad', 350, y + 7);
    doc.text('Precio Unitario', 400, y + 7);
    doc.text('Importe', 470, y + 7);
    
    y += 20;
    
    // Fila de datos - Monto original
    doc.fontSize(8)
       .font('Helvetica')
       .fillColor('#2c3e50')
       .text(`Multa de Tránsito - ${fine.motivo}`, 55, y + 7, { width: 280 });
    doc.text('1', 350, y + 7);
    doc.text(`$${monto.toFixed(2)}`, 400, y + 7);
    doc.text(`$${monto.toFixed(2)}`, 470, y + 7);
    
    // Línea de descuento si aplica
    if (tieneDescuento) {
      y += 20;
      
      // Determinar el texto del tipo de descuento
      let tipoDescuentoTexto = fine.descuento_tipo;
      if (fine.datos_descuento) {
        try {
          const datosDescuento = typeof fine.datos_descuento === 'string' 
            ? JSON.parse(fine.datos_descuento) 
            : fine.datos_descuento;
          tipoDescuentoTexto = datosDescuento.tipoDescuento || fine.descuento_tipo;
        } catch (e) {
          console.warn('⚠️ [PDF] Error parseando datos_descuento:', e);
        }
      }
      
      doc.fontSize(8)
         .font('Helvetica')
         .fillColor('#27ae60')
         .text(
           `Descuento (${fine.descuento_porcentaje}%) - ${tipoDescuentoTexto}`, 
           55, 
           y + 7, 
           { width: 280 }
         );
      doc.text('', 350, y + 7);
      doc.text('', 400, y + 7);
      doc.text(`-$${descuentoMonto.toFixed(2)}`, 470, y + 7);
      
      // Línea separadora antes del total
      y += 25;
      doc.moveTo(350, y)
         .lineTo(540, y)
         .strokeColor('#bdc3c7')
         .lineWidth(0.5)
         .stroke();
    }
    
    // Subtotal (solo si hay descuento)
    if (tieneDescuento) {
      y += 10;
      doc.fontSize(9)
         .font('Helvetica-Bold')
         .fillColor('#34495e')
         .text('Subtotal:', 350, y);
      doc.text(`$${monto.toFixed(2)}`, 470, y);
      
      y += 15;
      doc.text('Descuento:', 350, y);
      doc.fillColor('#27ae60')
         .text(`-$${descuentoMonto.toFixed(2)}`, 470, y);
    }
    
    // Total final
    y += 25;
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor(tieneDescuento ? '#27ae60' : '#e74c3c')
       .text(`TOTAL: $${montoFinal.toFixed(2)} MXN`, 350, y, { align: 'right' });
    
    // Cuadro de ahorro destacado si hay descuento
    if (tieneDescuento) {
      y += 30;
      doc.rect(50, y, 500, 35)
         .fillAndStroke('#e8f5e9', '#27ae60');
      
      doc.fontSize(10)
         .font('Helvetica-Bold')
         .fillColor('#27ae60')
         .text('🎉 AHORRO TOTAL', 60, y + 10);
      
      doc.fontSize(14)
         .text(`$${descuentoMonto.toFixed(2)} MXN`, 400, y + 8, { align: 'right' });
    }
    
    // Información del descuento detallada
    if (tieneDescuento && fine.datos_descuento) {
      y += 50;
      doc.fontSize(8)
         .font('Helvetica-Bold')
         .fillColor('#34495e')
         .text('INFORMACIÓN DEL DESCUENTO:', 50, y);
      
      y += 15;
      
      try {
        const datosDescuento = typeof fine.datos_descuento === 'string' 
          ? JSON.parse(fine.datos_descuento) 
          : fine.datos_descuento;
        
        doc.fontSize(7)
           .font('Helvetica')
           .fillColor('#7f8c8d');
        
        const descuentoInfo = [];
        
        // Tipo de descuento
        if (datosDescuento.tipoDescuento) {
          descuentoInfo.push(`• Tipo: ${datosDescuento.tipoDescuento}`);
        }
        
        // Porcentaje
        if (datosDescuento.porcentajeAplicado || fine.descuento_porcentaje) {
          descuentoInfo.push(`• Porcentaje aplicado: ${datosDescuento.porcentajeAplicado || fine.descuento_porcentaje}%`);
        }
        
        // Información específica según el tipo
        if (datosDescuento.tipoDescuento === 'Pronto Pago' && datosDescuento.diasRestantes) {
          descuentoInfo.push(`• Pagado dentro de los ${datosDescuento.diasLimite || 30} días desde la fecha de infracción`);
          descuentoInfo.push(`• Días restantes al momento del pago: ${datosDescuento.diasRestantes}`);
        } else if (datosDescuento.tipoDescuento === 'Promoción Especial') {
          descuentoInfo.push(`• Promoción especial aplicada`);
        } else if (datosDescuento.tipoDescuento === 'Convenio') {
          descuentoInfo.push(`• Descuento por convenio especial`);
        }
        
        // Monto ahorrado
        descuentoInfo.push(`• Monto ahorrado: $${descuentoMonto.toFixed(2)} MXN`);
        
        descuentoInfo.forEach(info => {
          doc.text(info, 50, y);
          y += 12;
        });
        
      } catch (e) {
        console.warn('⚠️ [PDF] Error procesando datos de descuento para mostrar:', e);
        doc.text(`* Se aplicó descuento de ${fine.descuento_porcentaje}% (${fine.descuento_tipo})`, 50, y);
      }
    }
  }

  static addFooter(doc) {
    const y = 700;
    
    // Rectángulo de fondo para el footer
    doc.rect(50, y - 10, 500, 80)
       .fillAndStroke('#f8f9fa', '#dee2e6');
    
    doc.fontSize(8)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('Este documento es un comprobante de pago oficial.', 50, y, { align: 'center' });
    
    doc.font('Helvetica')
       .fillColor('#7f8c8d')
       .text('Para aclaraciones contactar al departamento de tránsito municipal.', 50, y + 15, { align: 'center' });
    
    doc.text(`Generado el: ${new Date().toLocaleString('es-MX')}`, 50, y + 30, { align: 'center' });
    
    // Código QR (opcional - placeholder)
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#27ae60')
       .text('✓ Documento Válido y Certificado', 50, y + 50, { align: 'center' });
  }
}

module.exports = PDFService;