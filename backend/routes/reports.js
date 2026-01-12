const express = require('express');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const Fine = require('../models/Fine');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const router = express.Router();

// Generar reporte PDF
router.post('/fines/pdf', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    console.log('📄 Generando reporte PDF...');
    const filters = req.body;

    // Obtener multas con filtros
    let fines = await Fine.findAll();
    
    // Aplicar filtros
    if (filters.searchTerm) {
      fines = fines.filter(fine => 
        fine.placa.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
        fine.nombre_completo.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
        fine.motivo.toLowerCase().includes(filters.searchTerm.toLowerCase())
      );
    }

    if (filters.statusFilter && filters.statusFilter !== 'todos') {
      fines = fines.filter(fine => fine.estado === filters.statusFilter);
    }

    if (filters.dateRange && filters.dateRange.startDate && filters.dateRange.endDate) {
      fines = fines.filter(fine => {
        const fineDate = new Date(fine.fecha_infraccion);
        const startDate = new Date(filters.dateRange.startDate);
        const endDate = new Date(filters.dateRange.endDate);
        return fineDate >= startDate && fineDate <= endDate;
      });
    }

    // Crear documento PDF
    const doc = new PDFDocument({ margin: 50 });
    
    // Configurar headers para descarga
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=reporte-multas-${new Date().toISOString().split('T')[0]}.pdf`);

    doc.pipe(res);

    // Encabezado del reporte
    doc.fontSize(20)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('REPORTE DE MULTAS DE TRÁNSITO', 50, 50, { align: 'center' });

    doc.fontSize(12)
       .font('Helvetica')
       .fillColor('#666')
       .text(`Generado el: ${new Date().toLocaleDateString('es-MX')}`, 50, 80, { align: 'center' });

    // Estadísticas
    const stats = {
      total: fines.length,
      pendientes: fines.filter(f => f.estado === 'pendiente').length,
      pagadas: fines.filter(f => f.estado === 'pagado').length,
      totalRecaudado: fines.filter(f => f.estado === 'pagado').reduce((sum, f) => sum + parseFloat(f.monto_final || f.monto), 0)
    };

    let y = 120;

    // Información de resumen
    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('RESUMEN EJECUTIVO', 50, y);

    y += 30;

    const summaryItems = [
      `Total de Multas: ${stats.total}`,
      `Multas Pendientes: ${stats.pendientes}`,
      `Multas Pagadas: ${stats.pagadas}`,
      `Total Recaudado: $${stats.totalRecaudado.toFixed(2)} MXN`
    ];

    summaryItems.forEach(item => {
      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#333')
         .text(`• ${item}`, 60, y);
      y += 20;
    });

    y += 20;

    // Tabla de multas
    if (fines.length > 0) {
      doc.fontSize(14)
         .font('Helvetica-Bold')
         .fillColor('#2c3e50')
         .text('DETALLE DE MULTAS', 50, y);

      y += 30;

      // Encabezados de tabla
      const headers = ['Folio', 'Placa', 'Motivo', 'Monto', 'Estado', 'Fecha'];
      const columnWidths = [60, 80, 200, 80, 80, 100];
      let x = 50;

      doc.fontSize(9)
         .font('Helvetica-Bold')
         .fillColor('#ffffff');

      // Fondo para encabezados
      doc.rect(x, y, 500, 20)
         .fill('#2c3e50');

      headers.forEach((header, index) => {
        doc.text(header, x + 5, y + 7);
        x += columnWidths[index];
      });

      y += 25;

      // Filas de datos
      doc.fontSize(8)
         .font('Helvetica')
         .fillColor('#333');

      fines.forEach((fine, index) => {
        if (y > 700) { // Nueva página si es necesario
          doc.addPage();
          y = 50;
        }

        x = 50;
        const rowData = [
          `#${fine.id}`,
          fine.placa,
          fine.motivo.substring(0, 30) + (fine.motivo.length > 30 ? '...' : ''),
          `$${parseFloat(fine.monto).toFixed(2)}`,
          fine.estado,
          new Date(fine.fecha_infraccion).toLocaleDateString('es-MX')
        ];

        // Fondo alternado para filas
        if (index % 2 === 0) {
          doc.rect(x, y, 500, 15)
             .fill('#f8f9fa');
        }

        rowData.forEach((data, colIndex) => {
          doc.fillColor('#333')
             .text(data, x + 5, y + 5, {
               width: columnWidths[colIndex] - 10,
               align: colIndex === 3 ? 'right' : 'left'
             });
          x += columnWidths[colIndex];
        });

        y += 18;
      });
    } else {
      doc.fontSize(12)
         .fillColor('#666')
         .text('No se encontraron multas con los filtros aplicados.', 50, y);
    }

    // Pie de página
    const pageHeight = doc.page.height;
    doc.fontSize(8)
       .fillColor('#999')
       .text(`Sistema de Multas - Página ${doc.bufferedPageRange().count}`, 50, pageHeight - 50);

    doc.end();

    console.log('✅ Reporte PDF generado exitosamente');

  } catch (error) {
    console.error('❌ Error generando reporte PDF:', error);
    res.status(500).json({ error: 'Error generando reporte PDF' });
  }
});

// Exportar a Excel
router.post('/fines/excel', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    console.log('📊 Exportando a Excel...');
    const filters = req.body;

    // Obtener multas con filtros (misma lógica que PDF)
    let fines = await Fine.findAll();
    
    // Aplicar filtros
    if (filters.searchTerm) {
      fines = fines.filter(fine => 
        fine.placa.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
        fine.nombre_completo.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
        fine.motivo.toLowerCase().includes(filters.searchTerm.toLowerCase())
      );
    }

    if (filters.statusFilter && filters.statusFilter !== 'todos') {
      fines = fines.filter(fine => fine.estado === filters.statusFilter);
    }

    if (filters.dateRange && filters.dateRange.startDate && filters.dateRange.endDate) {
      fines = fines.filter(fine => {
        const fineDate = new Date(fine.fecha_infraccion);
        const startDate = new Date(filters.dateRange.startDate);
        const endDate = new Date(filters.dateRange.endDate);
        return fineDate >= startDate && fineDate <= endDate;
      });
    }

    // Crear workbook de Excel
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Multas');

    // Estilos para encabezados
    worksheet.columns = [
      { header: 'Folio', key: 'id', width: 10 },
      { header: 'Placa', key: 'placa', width: 15 },
      { header: 'Motivo', key: 'motivo', width: 40 },
      { header: 'Monto', key: 'monto', width: 15 },
      { header: 'Monto Final', key: 'monto_final', width: 15 },
      { header: 'Descuento', key: 'descuento_monto', width: 15 },
      { header: 'Estado', key: 'estado', width: 12 },
      { header: 'Fecha Infracción', key: 'fecha_infraccion', width: 15 },
      { header: 'Hora', key: 'hora_infraccion', width: 10 },
      { header: 'Nombre', key: 'nombre_completo', width: 25 },
      { header: 'CURP', key: 'curp', width: 20 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Teléfono', key: 'telefono', width: 15 },
      { header: 'Ubicación', key: 'ubicacion', width: 30 },
      { header: 'Municipio', key: 'municipio', width: 20 },
      { header: 'Fecha Pago', key: 'fecha_pago', width: 15 },
      { header: 'Método Pago', key: 'metodo_pago', width: 15 },
      { header: 'ID Transacción', key: 'id_transaccion', width: 20 }
    ];

    // Aplicar estilo a los encabezados
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF2C3E50' }
    };

    // Agregar datos
    fines.forEach(fine => {
      worksheet.addRow({
        id: fine.id,
        placa: fine.placa,
        motivo: fine.motivo,
        monto: parseFloat(fine.monto),
        monto_final: parseFloat(fine.monto_final || fine.monto),
        descuento_monto: parseFloat(fine.descuento_monto || 0),
        estado: fine.estado,
        fecha_infraccion: new Date(fine.fecha_infraccion).toLocaleDateString('es-MX'),
        hora_infraccion: fine.hora_infraccion,
        nombre_completo: fine.nombre_completo,
        curp: fine.curp,
        email: fine.email,
        telefono: fine.telefono,
        ubicacion: `${fine.calle}, ${fine.colonia}`,
        municipio: fine.municipio,
        fecha_pago: fine.fecha_pago ? new Date(fine.fecha_pago).toLocaleDateString('es-MX') : '',
        metodo_pago: fine.metodo_pago || '',
        id_transaccion: fine.id_transaccion || ''
      });
    });

    // Formato de moneda para columnas numéricas
    [3, 4, 5].forEach(colIndex => {
      worksheet.getColumn(colIndex).numFmt = '"$"#,##0.00';
    });

    // Auto-filtro
    worksheet.autoFilter = {
      from: 'A1',
      to: `R${fines.length + 1}`
    };

    // Configurar respuesta
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=multas-${new Date().toISOString().split('T')[0]}.xlsx`);

    // Escribir workbook a la respuesta
    await workbook.xlsx.write(res);
    
    console.log('✅ Archivo Excel generado exitosamente');

  } catch (error) {
    console.error('❌ Error generando Excel:', error);
    res.status(500).json({ error: 'Error generando archivo Excel' });
  }
});

module.exports = router;