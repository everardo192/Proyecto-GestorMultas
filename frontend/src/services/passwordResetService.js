import api from './authService';

export const passwordResetService = {
  // Solicitar código de recuperación
  requestReset: (email) => {
    console.log('📧 [PASSWORD_RESET] Solicitando código para:', email);
    return api.post('/password-reset/request', { email });
  },

  // Verificar código y restablecer contraseña
  verifyAndReset: (userId, code, newPassword, confirmPassword) => {
    console.log('🔐 [PASSWORD_RESET] Verificando y restableciendo contraseña');
    return api.post('/password-reset/verify-and-reset', {
      userId,
      code,
      newPassword,
      confirmPassword
    });
  }
};