const pool = require('../config/database');

async function diagnosePayment() {
  try {
    console.log('🔍 DIAGNÓSTICO DEL SISTEMA DE PAGOS\n');
    
    // 1. Verificar estructura de la tabla multas
    console.log('1. 📊 Verificando estructura de la tabla multas...');
    const columns = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'multas' 
      ORDER BY ordinal_position
    `);
    
    const requiredColumns = ['fecha_pago', 'metodo_pago', 'id_transaccion', 'datos_pago'];
    console.log('Columnas encontradas:');
    columns.rows.forEach(col => {
      const isRequired = requiredColumns.includes(col.column_name);
      console.log(`   ${isRequired ? '✅' : '   '} ${col.column_name} (${col.data_type})`);
    });

    // 2. Verificar multas existentes
    console.log('\n2. 📋 Verificando multas existentes...');
    const fines = await pool.query('SELECT id, placa, estado, fecha_pago FROM multas LIMIT 5');
    console.log('Multas encontradas:');
    fines.rows.forEach(fine => {
      console.log(`   Multa ${fine.id}: ${fine.placa} - ${fine.estado} - Fecha pago: ${fine.fecha_pago}`);
    });

    // 3. Verificar configuración de PayPal
    console.log('\n3. 🔗 Verificando configuración de PayPal...');
    console.log(`   Base URL: ${process.env.NODE_ENV === 'production' ? 'Producción' : 'Sandbox'}`);
    console.log(`   Client ID: ${process.env.PAYPAL_CLIENT_ID ? '✅ Configurado' : '❌ No configurado'}`);
    
    // 4. Verificar variables de entorno
    console.log('\n4. ⚙️ Variables de entorno:');
    console.log(`   NODE_ENV: ${process.env.NODE_ENV}`);
    console.log(`   JWT_SECRET: ${process.env.JWT_SECRET ? '✅ Configurado' : '❌ No configurado'}`);
    console.log(`   DB_CONNECTION: ${process.env.DB_HOST ? '✅ Configurado' : '❌ No configurado'}`);

  } catch (error) {
    console.error('❌ Error en diagnóstico:', error);
  } finally {
    pool.end();
  }
}

diagnosePayment();