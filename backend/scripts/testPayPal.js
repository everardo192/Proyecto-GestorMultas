require('dotenv').config();
const PayPalService = require('../services/paypalService');

async function testPayPal() {
  try {
    console.log('🧪 Probando conexión con PayPal...\n');
    
    // Probar obtención de token
    console.log('1. 🔑 Obteniendo access token...');
    const token = await PayPalService.getAccessToken();
    console.log('✅ Token obtenido exitosamente\n');
    
    // Probar creación de orden de prueba
    console.log('2. 📝 Creando orden de prueba...');
    const testFine = {
      id: 999,
      placa: 'TEST123',
      motivo: 'Prueba de conexión',
      monto: '10.00'
    };
    
    const order = await PayPalService.createOrder(testFine);
    console.log('✅ Orden creada exitosamente:', {
      id: order.id,
      status: order.status,
      approvalUrl: order.links.find(link => link.rel === 'approve')?.href
    });
    
    console.log('\n🎉 ¡Conexión con PayPal funcionando correctamente!');
    
  } catch (error) {
    console.error('❌ Error en prueba de PayPal:', error.message);
    console.log('\n💡 Posibles soluciones:');
    console.log('   • Verifica que las credenciales de PayPal sean correctas');
    console.log('   • Asegúrate de estar usando credenciales de Sandbox');
    console.log('   • Verifica tu conexión a internet');
    console.log('   • Revisa que el Client ID y Secret sean válidos');
  }
}

testPayPal();