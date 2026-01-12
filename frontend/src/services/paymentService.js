import api from './authService';

export const paymentService = {
  // Crear orden de pago
  createPaymentOrder: (fineId) => 
    api.post(`/payments/${fineId}/create-order`),

  // Capturar pago exitoso
  capturePayment: (orderId, fineId) => 
    api.post(`/payments/capture/${orderId}`, { fineId }),

  // Obtener detalles de orden
  getOrderDetails: (orderId) => 
    api.get(`/payments/order/${orderId}`),

  // Obtener detalles de multa para pago
  getFineForPayment: (fineId) => 
    api.get(`/payments/fine/${fineId}`)
};