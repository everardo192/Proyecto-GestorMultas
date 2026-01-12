import api from './authService';

export const reportService = {
  // Generar reporte PDF
  generatePDFReport: async (filters = {}) => {
    try {
      console.log('📊 Generando reporte PDF con filtros:', filters);
      
      const response = await api.post('/reports/fines/pdf', filters, {
        responseType: 'blob'
      });

      // Crear URL para el blob
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      
      // Crear enlace y simular click
      const link = document.createElement('a');
      link.href = url;
      link.download = `reporte-multas-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      
      // Limpiar
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      console.log('✅ Reporte PDF generado exitosamente');
      return true;
    } catch (error) {
      console.error('❌ Error generando reporte PDF:', error);
      throw error;
    }
  },

  // Exportar datos a Excel
  exportToExcel: async (filters = {}) => {
    try {
      console.log('📊 Exportando datos a Excel con filtros:', filters);
      
      const response = await api.post('/reports/fines/excel', filters, {
        responseType: 'blob'
      });

      // Crear URL para el blob
      const blob = new Blob([response.data], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      const url = window.URL.createObjectURL(blob);
      
      // Crear enlace y simular click
      const link = document.createElement('a');
      link.href = url;
      link.download = `multas-${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      
      // Limpiar
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      console.log('✅ Datos exportados a Excel exitosamente');
      return true;
    } catch (error) {
      console.error('❌ Error exportando a Excel:', error);
      throw error;
    }
  },

  // Obtener estadísticas para reportes
  getReportStats: async (filters = {}) => {
    try {
      const response = await api.post('/reports/fines/stats', filters);
      return response.data;
    } catch (error) {
      console.error('❌ Error obteniendo estadísticas para reporte:', error);
      throw error;
    }
  }
};