const pool = require('../config/database');
const PayPalService = require('../services/paypalService');

async function syncExistingPayments() {
  try {
    console.log('🔄 Sincronizando pagos existentes...');
    
    // Buscar multas pagadas sin id_transaccion
    const paidFines = await pool.query(`
      SELECT id, placa, estado, id_transaccion, datos_pago
      FROM multas 
      WHERE estado = 'pagado' 
      AND (id_transaccion IS NULL OR datos_pago IS NULL)
    `);
    
    console.log(`📊 Encontradas ${paidFines.rows.length} multas pagadas para sincronizar`);
    
    for (const fine of paidFines.rows) {
      console.log(`🔍 Procesando multa ${fine.id}...`);
      
      // Aquí podrías buscar en PayPal si tienes información adicional
      // Por ahora, solo logueamos el estado
      console.log(`   Multa ${fine.id}: ${fine.placa} - ID Transacción: ${fine.id_transaccion || 'N/A'}`);
    }
    
    console.log('✅ Sincronización completada');
    
  } catch (error) {
    console.error('❌ Error en sincronización:', error);
  } finally {
    pool.end();
  }
}

syncExistingPayments();