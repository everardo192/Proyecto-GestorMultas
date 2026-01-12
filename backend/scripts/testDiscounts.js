const axios = require('axios');
require('dotenv').config();

async function testDiscountEndpoint() {
  const baseURL = 'http://localhost:5000/api';
  
  // Usar credenciales que sabemos que funcionan
  const loginData = {
    username: 'testuser', // Cambia por un usuario que exista en tu sistema
    password: '123456'    // Cambia por la contraseña correcta
  };

  try {
    console.log('🔐 Iniciando prueba de endpoint de descuentos...');
    console.log('📝 Credenciales:', { username: loginData.username });
    
    // Login
    const loginResponse = await axios.post(`${baseURL}/auth/login`, loginData);
    console.log('✅ Login response:', loginResponse.data);

    // En el nuevo sistema, el login SIEMPRE requiere verificación 2FA
    if (loginResponse.data.requiresVerification) {
      console.log('📧 Login requiere verificación 2FA');
      console.log('👤 User ID para verificación:', loginResponse.data.user.id);
      
      // Para pruebas, necesitamos obtener el código de verificación de la consola del servidor
      console.log('💡 Para continuar, revisa la consola del servidor backend y usa el código de verificación');
      return;
    }

    const token = loginResponse.data.token;
    console.log('✅ Token obtenido:', token ? '✅' : '❌');

    if (!token) {
      console.log('❌ No se recibió token del login');
      return;
    }
    
    // Datos de prueba
    const testData = {
      monto: 1000,
      discountTypeId: 'pronto_pago',
      customPercentage: 0
    };

    console.log('🧮 Enviando datos de prueba:', testData);

    // Probar endpoint de cálculo
    const response = await axios.post(`${baseURL}/discounts/calculate`, testData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ Respuesta exitosa:', response.data);
    
  } catch (error) {
    console.error('❌ Error en prueba:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status
    });
    
    if (error.response?.status === 401) {
      console.log('🔐 Problema de autenticación:');
      console.log('   - Verifica que el usuario y contraseña sean correctos');
      console.log('   - El usuario debe estar verificado');
      console.log('   - El token JWT debe ser válido');
    }
  }
}

testDiscountEndpoint();