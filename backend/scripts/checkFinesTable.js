const pool = require('../config/database');

async function checkFinesTable() {
  try {
    console.log('🔍 Verificando estructura de la tabla multas...');
    
    // Verificar columnas existentes
    const columnsResult = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'multas' 
      ORDER BY ordinal_position
    `);
    
    console.log('\n📋 Columnas de la tabla multas:');
    const requiredColumns = [
      'fecha_pago', 'metodo_pago', 'id_transaccion', 'datos_pago'
    ];
    let missingColumns = [];
    
    columnsResult.rows.forEach(col => {
      console.log(`   ${col.column_name} (${col.data_type}) - Nullable: ${col.is_nullable}`);
    });
    
    // Verificar columnas requeridas
    requiredColumns.forEach(reqCol => {
      const exists = columnsResult.rows.find(col => col.column_name === reqCol);
      if (!exists) {
        missingColumns.push(reqCol);
        console.log(`❌ Faltante: ${reqCol}`);
      } else {
        console.log(`✅ Presente: ${reqCol}`);
      }
    });
    
    if (missingColumns.length > 0) {
      console.log(`\n⚠️  Columnas faltantes: ${missingColumns.join(', ')}`);
      console.log('💡 Ejecuta el script de actualización para agregarlas.');
    } else {
      console.log('\n✅ Todas las columnas requeridas están presentes.');
    }
    
    // Verificar datos de ejemplo
    const sampleData = await pool.query('SELECT id, placa, estado, fecha_pago FROM multas LIMIT 3');
    console.log('\n📊 Datos de ejemplo:');
    sampleData.rows.forEach(row => {
      console.log(`   Multa ${row.id}: ${row.placa} - ${row.estado} - Fecha pago: ${row.fecha_pago}`);
    });
    
  } catch (error) {
    console.error('❌ Error verificando tabla:', error);
  } finally {
    pool.end();
  }
}

checkFinesTable();