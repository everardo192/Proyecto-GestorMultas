import api from './authService';

export const discountService = {
  // Obtener todos los tipos de descuento
  getDiscountTypes: () => api.get('/discounts/types'),

  // Calcular descuento - versión mejorada con manejo de errores
  calculateDiscount: (monto, discountTypeId, customPercentage = 0) => {
    // Asegurar que los datos sean numéricos
    const montoNumerico = typeof monto === 'string' ? parseFloat(monto) : Number(monto);
    const porcentajePersonalizado = Number(customPercentage);

    console.log('📤 Enviando cálculo de descuento:', {
      monto: montoNumerico,
      discountTypeId,
      customPercentage: porcentajePersonalizado
    });

    return api.post('/discounts/calculate', { 
      monto: montoNumerico, 
      discountTypeId, 
      customPercentage: porcentajePersonalizado 
    });
  },

  // Aplicar descuento a una multa
  applyDiscount: (fineId, discountTypeId, customPercentage = 0) => {
    const porcentajePersonalizado = Number(customPercentage);
    
    return api.post(`/discounts/apply/${fineId}`, { 
      discountTypeId, 
      customPercentage: porcentajePersonalizado 
    });
  },

  // Remover descuento de una multa
  removeDiscount: (fineId) => api.delete(`/discounts/remove/${fineId}`),

  // Verificar elegibilidad
  checkEligibility: (fineId) => api.get(`/discounts/eligibility/${fineId}`)
};