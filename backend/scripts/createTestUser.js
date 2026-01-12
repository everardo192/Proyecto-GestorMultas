const pool = require('../config/database');
const bcrypt = require('bcryptjs');

async function createTestUser() {
  try {
    console.log('👤 Creando usuario de prueba...');
    
    const testUser = {
      nombre_completo: 'Usuario Prueba',
      username: 'testuser',
      email: 'test@example.com',
      password: '123456',
      rol: 'ciudadano'
    };

    // Verificar si el usuario ya existe
    const existingUser = await pool.query(
      'SELECT id FROM usuarios WHERE username = $1 OR email = $2',
      [testUser.username, testUser.email]
    );

    if (existingUser.rows.length > 0) {
      console.log('⚠️ Usuario de prueba ya existe');
      return existingUser.rows[0];
    }

    // Hashear contraseña
    const hashedPassword = await bcrypt.hash(testUser.password, 12);

    // Crear usuario
    const query = `
      INSERT INTO usuarios (nombre_completo, email, password, username, verificado, rol)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, nombre_completo, email, username, verificado, rol
    `;
    
    const values = [
      testUser.nombre_completo,
      testUser.email,
      hashedPassword,
      testUser.username,
      true, // Marcado como verificado para evitar 2FA en pruebas
      testUser.rol
    ];

    const result = await pool.query(query, values);
    console.log('✅ Usuario de prueba creado:', result.rows[0]);
    return result.rows[0];

  } catch (error) {
    console.error('❌ Error creando usuario de prueba:', error);
  } finally {
    pool.end();
  }
}

createTestUser();