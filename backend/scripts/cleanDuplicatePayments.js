// backend/scripts/cleanDuplicatePayments.js
const pool = require('../config/database');

async function cleanDuplicatePayments() {
  try {
    console.log('🧹 Limpiando pagos duplicados...');
    
    // Buscar multas con el mismo id_transaccion
    const duplicates = await pool.query(`
      SELECT id_transaccion, COUNT(*) 
      FROM multas 
      WHERE id_transaccion IS NOT NULL 
      GROUP BY id_transaccion 
      HAVING COUNT(*) > 1
    `);
    
    console.log(`📊 Encontradas ${duplicates.rows.length} transacciones duplicadas`);
    
    for (const dup of duplicates.rows) {
      console.log(`🔄 Procesando transacción: ${dup.id_transaccion}`);
      
      // Mantener solo la más reciente
      const result = await pool.query(`
        DELETE FROM multas 
        WHERE id_transaccion = $1 
        AND id NOT IN (
          SELECT id FROM multas 
          WHERE id_transaccion = $1 
          ORDER BY updated_at DESC 
          LIMIT 1
        )
      `, [dup.id_transaccion]);
      
      console.log(`✅ Eliminados ${result.rowCount} registros duplicados para ${dup.id_transaccion}`);
    }
    
    console.log('🎉 Limpieza completada');
    
  } catch (error) {
    console.error('❌ Error en limpieza:', error);
  } finally {
    pool.end();
  }
}

cleanDuplicatePayments();