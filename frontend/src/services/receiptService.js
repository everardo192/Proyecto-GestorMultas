import api from './authService';

export const receiptService = {
  // Descargar comprobante en PDF
  downloadReceipt: async (fineId) => {
    try {
      console.log('📄 Descargando comprobante para multa:', fineId);
      
      const response = await api.get(`/receipts/${fineId}/download`, {
        responseType: 'blob' // Importante para archivos binarios
      });

      // Crear URL para el blob
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      
      // Crear enlace y simular click
      const link = document.createElement('a');
      link.href = url;
      link.download = `comprobante-multa-${fineId}.pdf`;
      document.body.appendChild(link);
      link.click();
      
      // Limpiar
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      console.log('✅ Comprobante descargado exitosamente');
      return true;
    } catch (error) {
      console.error('❌ Error descargando comprobante:', error);
      throw error;
    }
  },

  // Ver PDF en nueva pestaña
  viewReceipt: async (fineId) => {
    try {
      console.log('👀 Abriendo comprobante para multa:', fineId);
      
      const response = await api.get(`/receipts/${fineId}/download`, {
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      
      // Abrir en nueva pestaña
      window.open(url, '_blank');
      
      console.log('✅ Comprobante abierto en nueva pestaña');
      return true;
    } catch (error) {
      console.error('❌ Error abriendo comprobante:', error);
      throw error;
    }
  }
};