const pool = require('../config/database');

async function checkFineData() {
  try {
    console.log('🔍 Verificando datos de multas en la base de datos...');
    
    // Verificar estructura de la tabla
    const structure = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'multas' 
      ORDER BY ordinal_position
    `);
    
    console.log('\n📊 Estructura de la tabla multas:');
    structure.rows.forEach(col => {
      console.log(`   ${col.column_name} (${col.data_type}) - Nullable: ${col.is_nullable}`);
    });

    // Verificar datos de multas pagadas
    const paidFines = await pool.query(`
      SELECT id, placa, monto, estado, datos_pago 
      FROM multas 
      WHERE estado = 'pagado' 
      LIMIT 5
    `);
    
    console.log('\n💰 Multas pagadas encontradas:');
    paidFines.rows.forEach(fine => {
      console.log(`   Multa ${fine.id}:`);
      console.log(`     Placa: ${fine.placa}`);
      console.log(`     Monto: ${fine.monto} (tipo: ${typeof fine.monto})`);
      console.log(`     Estado: ${fine.estado}`);
      console.log(`     Datos pago tipo: ${typeof fine.datos_pago}`);
    });

  } catch (error) {
    console.error('❌ Error verificando datos:', error);
  } finally {
    pool.end();
  }
}

checkFineData();