const pool = require('../config/database');
require('dotenv').config();

async function updateUserToAdmin() {
  try {
    console.log('🔄 Actualizando usuario a administrador...');
    
    // Primero, veamos qué usuarios existen
    const usersResult = await pool.query('SELECT id, username, email, rol FROM usuarios');
    console.log('👥 Usuarios existentes:', usersResult.rows);
    
    // Actualizar el primer usuario a administrador
    if (usersResult.rows.length > 0) {
      const userId = usersResult.rows[0].id;
      await pool.query('UPDATE usuarios SET rol = $1 WHERE id = $2', ['administrador', userId]);
      console.log('✅ Usuario actualizado a administrador:', usersResult.rows[0].email);
    } else {
      console.log('❌ No hay usuarios en la base de datos');
    }
    
    // Verificar el cambio
    const updatedUsers = await pool.query('SELECT id, username, email, rol FROM usuarios');
    console.log('👥 Usuarios después de la actualización:', updatedUsers.rows);
    
  } catch (error) {
    console.error('💥 Error actualizando usuario:', error);
  } finally {
    pool.end();
  }
}

updateUserToAdmin();