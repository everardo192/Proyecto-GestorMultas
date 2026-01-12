import api from './authService';

export const finesService = {
  // =============================================
  // MÉTODOS PARA ADMINISTRADORES
  // =============================================
  
  // Estadísticas generales del sistema
  getStats: () => api.get('/fines/stats'),
  
  // Multas recientes del sistema
  getRecentFines: (limit = 5) => api.get(`/fines/recent?limit=${limit}`),
  
  // Todas las multas (solo admin)
  getAllFines: () => api.get('/fines'),
  
  // Multa por ID
  getFineById: (id) => api.get(`/fines/${id}`),
  
  // Crear multa (solo admin)
  createFine: (fineData) => api.post('/fines', fineData),
  
  // Actualizar multa (solo admin)
  updateFine: (id, updateData) => api.put(`/fines/${id}`, updateData),
  
  // Cambiar estado activo/inactivo (solo admin)
  toggleFineStatus: (id, active) => api.put(`/fines/${id}`, { activo: active }),
  
  // Cambiar estado de pago (solo admin)
  updateFineStatus: (id, estado) => api.put(`/fines/${id}`, { estado }),
  
  // =============================================
  // MÉTODOS PARA CIUDADANOS
  // =============================================
  
  // Multas del usuario actual (para ciudadanos)
  getMyFines: () => api.get('/fines/my-fines'),
  
  // Estadísticas del usuario actual
  getMyStats: () => api.get('/fines/my-stats'),
  
  // Pagar multa (para ciudadanos)
  payFine: (id, paymentData) => api.post(`/fines/${id}/pay`, paymentData),
  
  // Consultar multa por folio (pública o autenticada)
  getFineByFolio: (folio) => api.get(`/fines/folio/${folio}`),
  
  // =============================================
  // MÉTODOS GENERALES
  // =============================================
  
  // Descargar comprobante de pago
  downloadReceipt: (id) => api.get(`/fines/${id}/receipt`, { responseType: 'blob' }),
  
  // Generar reporte de multas
  generateReport: (filters) => api.post('/fines/report', filters, { responseType: 'blob' })
};