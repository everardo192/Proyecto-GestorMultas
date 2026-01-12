// backend/models/User.js
const pool = require('../config/database');

class User {
  static async create(userData) {
    try {
      const { nombre_completo, email, password, username, rol } = userData;
      const query = `
        INSERT INTO usuarios (nombre_completo, email, password, username, verificado, rol)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, nombre_completo, email, username, verificado, rol
      `;
      const values = [nombre_completo, email, password, username, false, rol || 'ciudadano'];
      
      console.log('📝 [USER] Creando usuario:', { email, username, rol: rol || 'ciudadano' });
      
      const result = await pool.query(query, values);
      
      console.log('✅ [USER] Usuario creado exitosamente:', { 
        id: result.rows[0].id, 
        email: result.rows[0].email,
        rol: result.rows[0].rol 
      });
      
      return result.rows[0];
    } catch (error) {
      console.error('💥 [USER] Error creando usuario:', error);
      throw error;
    }
  }

  static async findByEmail(email) {
    try {
      console.log('🔍 [USER] Buscando usuario por email:', email);
      const query = 'SELECT * FROM usuarios WHERE email = $1';
      const result = await pool.query(query, [email]);
      
      const user = result.rows[0];
      if (user) {
        console.log('✅ [USER] Usuario encontrado por email:', { id: user.id, email: user.email });
      } else {
        console.log('❌ [USER] Usuario no encontrado por email:', email);
      }
      
      return user;
    } catch (error) {
      console.error('💥 [USER] Error buscando usuario por email:', error);
      throw error;
    }
  }

  static async findByUsername(username) {
    try {
      console.log('🔍 [USER] Buscando usuario por username:', username);
      const query = 'SELECT * FROM usuarios WHERE username = $1';
      const result = await pool.query(query, [username]);
      
      const user = result.rows[0];
      if (user) {
        console.log('✅ [USER] Usuario encontrado por username:', { id: user.id, username: user.username });
      } else {
        console.log('❌ [USER] Usuario no encontrado por username:', username);
      }
      
      return user;
    } catch (error) {
      console.error('💥 [USER] Error buscando usuario por username:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      console.log('🔍 [USER] Buscando usuario por ID:', id);
      const query = 'SELECT * FROM usuarios WHERE id = $1';
      const result = await pool.query(query, [id]);
      
      const user = result.rows[0];
      if (user) {
        console.log('✅ [USER] Usuario encontrado por ID:', { id: user.id, email: user.email, rol: user.rol });
      } else {
        console.log('❌ [USER] Usuario no encontrado por ID:', id);
      }
      
      return user;
    } catch (error) {
      console.error('💥 [USER] Error buscando usuario por ID:', error);
      throw error;
    }
  }

  static async updateVerificationStatus(userId, status) {
    try {
      console.log('🔄 [USER] Actualizando estado de verificación:', { userId, status });
      const query = 'UPDATE usuarios SET verificado = $1 WHERE id = $2';
      await pool.query(query, [status, userId]);
      
      console.log('✅ [USER] Estado de verificación actualizado:', { userId, status });
    } catch (error) {
      console.error('💥 [USER] Error actualizando estado de verificación:', error);
      throw error;
    }
  }

  // Método para actualizar contraseña
  static async updatePassword(userId, hashedPassword) {
    try {
      console.log('🔄 [USER] Actualizando contraseña para usuario:', userId);
      const query = 'UPDATE usuarios SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2';
      await pool.query(query, [hashedPassword, userId]);
      console.log('✅ [USER] Contraseña actualizada exitosamente');
    } catch (error) {
      console.error('💥 [USER] Error actualizando contraseña:', error);
      throw error;
    }
  }

  // Método mejorado para buscar ciudadanos - SIEMPRE retorna array
  static async findCitizens() {
    try {
      console.log('👥 [USER] Buscando lista de ciudadanos...');
      
      const query = 'SELECT id, nombre_completo, email, username FROM usuarios WHERE rol = $1';
      const result = await pool.query(query, ['ciudadano']);
      
      // ✅ Asegurar que siempre retorne un array
      const citizens = result.rows || [];
      
      console.log(`✅ [USER] Se encontraron ${citizens.length} ciudadanos`);
      
      return citizens;
    } catch (error) {
      console.error('💥 [USER] Error buscando ciudadanos:', error);
      
      // ✅ En caso de error, retornar array vacío para consistencia
      console.log('🔄 [USER] Retornando array vacío por error');
      return [];
    }
  }
}

module.exports = User;