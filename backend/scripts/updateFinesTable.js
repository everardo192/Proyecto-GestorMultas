const pool = require('../config/database');

async function updateFinesTable() {
  try {
    console.log('🔄 Actualizando tabla multas con campos de archivos...');
    
    const queries = [
      // Campos de pago
      `ALTER TABLE multas ADD COLUMN IF NOT EXISTS fecha_pago TIMESTAMP`,
      `ALTER TABLE multas ADD COLUMN IF NOT EXISTS metodo_pago VARCHAR(50)`,
      `ALTER TABLE multas ADD COLUMN IF NOT EXISTS id_transaccion VARCHAR(255)`,
      `ALTER TABLE multas ADD COLUMN IF NOT EXISTS datos_pago JSONB`,
      
      // Campos para nombres de archivos
      `ALTER TABLE multas ADD COLUMN IF NOT EXISTS foto_placa VARCHAR(255)`,
      `ALTER TABLE multas ADD COLUMN IF NOT EXISTS foto_licencia VARCHAR(255)`,
      
      // Índices para optimizar consultas
      `CREATE INDEX IF NOT EXISTS idx_multas_id_transaccion ON multas(id_transaccion)`,
      `CREATE INDEX IF NOT EXISTS idx_multas_estado ON multas(estado)`,
      `CREATE INDEX IF NOT EXISTS idx_multas_fecha_pago ON multas(fecha_pago)`
    ];

    for (const query of queries) {
      await pool.query(query);
      console.log(`✅ Ejecutado: ${query.split(' ').slice(0, 4).join(' ')}...`);
    }

    console.log('✅ Tabla multas actualizada exitosamente con campos de archivos');
    
    // Verificar la estructura actual
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable, character_maximum_length
      FROM information_schema.columns 
      WHERE table_name = 'multas' 
      ORDER BY ordinal_position
    `);
    
    console.log('\n📊 Estructura actual de la tabla multas:');
    console.log('─'.repeat(70));
    result.rows.forEach(row => {
      const length = row.character_maximum_length ? `(${row.character_maximum_length})` : '';
      console.log(`   ${row.column_name.padEnd(20)} ${(row.data_type + length).padEnd(20)} Nullable: ${row.is_nullable}`);
    });
    console.log('─'.repeat(70));
    
    // Verificar índices
    const indexes = await pool.query(`
      SELECT indexname, indexdef 
      FROM pg_indexes 
      WHERE tablename = 'multas'
    `);
    
    console.log('\n📑 Índices en la tabla multas:');
    console.log('─'.repeat(70));
    indexes.rows.forEach(idx => {
      console.log(`   ${idx.indexname}`);
    });
    console.log('─'.repeat(70));
    
    console.log('\n✨ Actualización completada con éxito');
    
  } catch (error) {
    console.error('❌ Error actualizando tabla multas:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Ejecutar si es el módulo principal
if (require.main === module) {
  updateFinesTable()
    .then(() => {
      console.log('🎉 Script finalizado correctamente');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Script finalizado con errores:', error);
      process.exit(1);
    });
}

module.exports = updateFinesTable;