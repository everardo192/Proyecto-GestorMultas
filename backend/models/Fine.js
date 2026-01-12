const pool = require('../config/database');

class Fine {
  static async create(fineData) {
    const { 
      placa, motivo, monto, fecha_infraccion, hora_infraccion,
      nombre_completo, curp, telefono, email,
      calle, colonia, municipio, usuario_id,
      // Campos para descuentos
      descuento_tipo, descuento_porcentaje, descuento_monto, monto_final, datos_descuento,
      // NUEVOS CAMPOS PARA NOMBRES DE ARCHIVOS
      foto_placa, foto_licencia
    } = fineData;

    console.log('📝 [FINE] Creando nueva multa con archivos:', {
      placa,
      monto,
      monto_final,
      descuento_tipo,
      descuento_monto,
      usuario_id,
      email,
      foto_placa,
      foto_licencia
    });

    const query = `
      INSERT INTO multas (
        placa, motivo, monto, fecha_infraccion, hora_infraccion,
        nombre_completo, curp, telefono, email,
        calle, colonia, municipio, estado, activo, usuario_id,
        descuento_tipo, descuento_porcentaje, descuento_monto, monto_final, datos_descuento,
        foto_placa, foto_licencia
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
      RETURNING *
    `;

    const values = [
      placa, motivo, monto, fecha_infraccion, hora_infraccion,
      nombre_completo, curp, telefono, email,
      calle, colonia, municipio, 'pendiente', true, usuario_id,
      descuento_tipo || null,
      descuento_porcentaje || null,
      descuento_monto || null,
      monto_final || monto, // Si no hay descuento, usar monto original
      datos_descuento ? JSON.stringify(datos_descuento) : null,
      // NUEVOS VALORES - nombres de archivos
      foto_placa || null,
      foto_licencia || null
    ];

    try {
      const result = await pool.query(query, values);
      console.log('✅ [FINE] Multa creada exitosamente con archivos:', {
        id: result.rows[0].id,
        placa: result.rows[0].placa,
        monto: result.rows[0].monto,
        monto_final: result.rows[0].monto_final,
        descuento_aplicado: result.rows[0].descuento_monto,
        foto_placa: result.rows[0].foto_placa,
        foto_licencia: result.rows[0].foto_licencia
      });
      return result.rows[0];
    } catch (error) {
      console.error('❌ [FINE] Error creando multa con archivos:', error);
      throw error;
    }
  }

  static async findAll() {
    console.log('🔍 [FINE] Buscando todas las multas activas...');
    
    const query = `
      SELECT m.*, u.nombre_completo as usuario_nombre, u.email as usuario_email 
      FROM multas m 
      LEFT JOIN usuarios u ON m.usuario_id = u.id
      WHERE m.activo = true
      ORDER BY m.fecha_infraccion DESC, m.created_at DESC
    `;
    
    try {
      const result = await pool.query(query);
      console.log(`✅ [FINE] ${result.rows.length} multas encontradas`);
      return result.rows;
    } catch (error) {
      console.error('❌ [FINE] Error buscando todas las multas:', error);
      throw error;
    }
  }

  static async findByUserId(userId) {
    console.log('🔍 [FINE] Buscando multas del usuario:', userId);
    
    const query = `
      SELECT * FROM multas 
      WHERE usuario_id = $1 AND activo = true
      ORDER BY fecha_infraccion DESC, created_at DESC
    `;
    
    try {
      const result = await pool.query(query, [userId]);
      console.log(`✅ [FINE] ${result.rows.length} multas encontradas para usuario ${userId}`);
      return result.rows;
    } catch (error) {
      console.error('❌ [FINE] Error buscando multas por usuario:', error);
      throw error;
    }
  }

  static async findRecent(limit = 5) {
    console.log('🔍 [FINE] Buscando multas recientes (límite:', limit, ')');
    
    const query = `
      SELECT m.*, u.nombre_completo as usuario_nombre 
      FROM multas m 
      LEFT JOIN usuarios u ON m.usuario_id = u.id
      WHERE m.activo = true
      ORDER BY m.fecha_infraccion DESC, m.created_at DESC 
      LIMIT $1
    `;
    
    try {
      const result = await pool.query(query, [limit]);
      console.log(`✅ [FINE] ${result.rows.length} multas recientes encontradas`);
      return result.rows;
    } catch (error) {
      console.error('❌ [FINE] Error buscando multas recientes:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      console.log('🔍 [FINE] Buscando multa por ID:', id);
      
      const query = `
        SELECT m.*, u.nombre_completo as usuario_nombre, u.email as usuario_email 
        FROM multas m 
        LEFT JOIN usuarios u ON m.usuario_id = u.id
        WHERE m.id = $1 AND m.activo = true
      `;
      
      const result = await pool.query(query, [id]);
      const fine = result.rows[0];
      
      if (fine) {
        console.log('✅ [FINE] Multa encontrada:', {
          id: fine.id,
          placa: fine.placa,
          monto: fine.monto,
          monto_final: fine.monto_final,
          descuento_tipo: fine.descuento_tipo,
          descuento_monto: fine.descuento_monto,
          foto_placa: fine.foto_placa,
          foto_licencia: fine.foto_licencia,
          tipoMonto: typeof fine.monto,
          estado: fine.estado,
          usuario_id: fine.usuario_id,
          usuario_nombre: fine.usuario_nombre
        });
      } else {
        console.log('❌ [FINE] Multa no encontrada con ID:', id);
      }
      
      return fine;
    } catch (error) {
      console.error('💥 [FINE] Error buscando multa por ID:', error);
      throw error;
    }
  }

  static async update(id, updateData) {
    console.log('✏️ [FINE] Actualizando multa:', id);
    console.log('📦 [FINE] Datos a actualizar:', Object.keys(updateData));
    
    const allowedFields = [
      'placa', 'motivo', 'monto', 'fecha_infraccion', 'hora_infraccion',
      'nombre_completo', 'curp', 'telefono', 'email',
      'calle', 'colonia', 'municipio', 'estado', 'activo', 'usuario_id',
      // Campos de descuento
      'descuento_tipo', 'descuento_porcentaje', 'descuento_monto', 'monto_final', 'datos_descuento',
      // NUEVOS CAMPOS - archivos de imagen
      'foto_placa', 'foto_licencia'
    ];

    const setClause = [];
    const values = [];
    let paramCount = 1;

    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        setClause.push(`${field} = $${paramCount}`);
        // Serializar datos_descuento si es necesario
        if (field === 'datos_descuento' && updateData[field] && typeof updateData[field] === 'object') {
          values.push(JSON.stringify(updateData[field]));
        } else {
          values.push(updateData[field]);
        }
        paramCount++;
      }
    });

    if (setClause.length === 0) {
      console.error('❌ [FINE] No hay campos para actualizar');
      throw new Error('No fields to update');
    }

    values.push(id);
    const query = `
      UPDATE multas 
      SET ${setClause.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pool.query(query, values);
      console.log('✅ [FINE] Multa actualizada exitosamente:', {
        id: result.rows[0]?.id,
        campos_actualizados: setClause.length,
        monto_final: result.rows[0]?.monto_final,
        descuento_aplicado: result.rows[0]?.descuento_monto,
        foto_placa: result.rows[0]?.foto_placa,
        foto_licencia: result.rows[0]?.foto_licencia
      });
      return result.rows[0];
    } catch (error) {
      console.error('❌ [FINE] Error actualizando multa:', error);
      throw error;
    }
  }

  static async getStats() {
    console.log('📊 [FINE] Obteniendo estadísticas generales...');
    
    const query = `
      SELECT 
        COUNT(*) as total_multas,
        COUNT(CASE WHEN estado = 'pendiente' THEN 1 END) as multas_pendientes,
        COUNT(CASE WHEN estado = 'pagado' THEN 1 END) as multas_pagadas,
        COALESCE(SUM(CASE WHEN estado = 'pendiente' THEN monto_final ELSE 0 END), 0) as total_pendiente,
        COALESCE(SUM(CASE WHEN estado = 'pagado' THEN monto_final ELSE 0 END), 0) as total_recaudado,
        COALESCE(SUM(descuento_monto), 0) as total_descuentos
      FROM multas
      WHERE activo = true
    `;
    
    try {
      const result = await pool.query(query);
      console.log('✅ [FINE] Estadísticas obtenidas:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('❌ [FINE] Error obteniendo estadísticas:', error);
      throw error;
    }
  }

  static async getStatsByUser(userId) {
    console.log('📊 [FINE] Obteniendo estadísticas del usuario:', userId);
    
    const query = `
      SELECT 
        COUNT(*) as total_multas,
        COUNT(CASE WHEN estado = 'pendiente' THEN 1 END) as multas_pendientes,
        COUNT(CASE WHEN estado = 'pagado' THEN 1 END) as multas_pagadas,
        COALESCE(SUM(CASE WHEN estado = 'pendiente' THEN monto_final ELSE 0 END), 0) as total_pendiente,
        COALESCE(SUM(CASE WHEN estado = 'pagado' THEN monto_final ELSE 0 END), 0) as total_pagado,
        COALESCE(SUM(descuento_monto), 0) as total_descuentos
      FROM multas
      WHERE usuario_id = $1 AND activo = true
    `;
    
    try {
      const result = await pool.query(query, [userId]);
      console.log('✅ [FINE] Estadísticas del usuario obtenidas:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('❌ [FINE] Error obteniendo estadísticas del usuario:', error);
      throw error;
    }
  }

  // Métodos para pagos
  static async updatePaymentStatus(id, paymentData) {
    console.log('💾 [FINE] Actualizando estado de pago para multa:', id);
    console.log('📦 [FINE] Datos de pago recibidos:', JSON.stringify(paymentData, null, 2));
    
    try {
      // Primero verificar que la multa existe y está activa
      console.log('🔍 [FINE] Verificando existencia de multa...');
      const checkQuery = `
        SELECT id, estado, activo, placa, monto, monto_final FROM multas WHERE id = $1
      `;
      const checkResult = await pool.query(checkQuery, [id]);
      
      if (!checkResult.rows[0]) {
        console.error('❌ [FINE] Multa no encontrada con ID:', id);
        throw new Error('Multa no encontrada');
      }

      console.log('📋 [FINE] Estado actual de la multa:', checkResult.rows[0]);

      if (!checkResult.rows[0].activo) {
        console.error('❌ [FINE] Multa no está activa');
        throw new Error('Multa no está activa');
      }

      if (checkResult.rows[0].estado === 'pagado') {
        console.error('❌ [FINE] Multa ya fue pagada anteriormente');
        throw new Error('Multa ya fue pagada');
      }

      // Extraer el capture_id real de PayPal (no el order_id)
      const captureId = paymentData.datos_pago?.purchase_units?.[0]?.payments?.captures?.[0]?.id || 
                        paymentData.id_transaccion || 
                        paymentData.transactionId;
      
      console.log('🔑 [FINE] ID de captura extraído:', captureId);

      // Actualizar el estado de pago
      console.log('✏️ [FINE] Procediendo a actualizar estado de pago...');
      const query = `
        UPDATE multas 
        SET estado = $1, 
            fecha_pago = CURRENT_TIMESTAMP,
            metodo_pago = $2,
            id_transaccion = $3,
            datos_pago = $4,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $5 AND activo = true
        RETURNING *
      `;
      
      const values = [
        'pagado',
        paymentData.metodo_pago || 'paypal',
        captureId,
        paymentData.datos_pago ? JSON.stringify(paymentData.datos_pago) : JSON.stringify(paymentData),
        id
      ];
      
      console.log('📝 [FINE] Ejecutando query UPDATE con valores:', {
        estado: values[0],
        metodo_pago: values[1],
        id_transaccion: values[2],
        datos_pago_length: values[3].length,
        multa_id: values[4]
      });
      
      const result = await pool.query(query, values);
      
      if (!result.rows[0]) {
        console.error('❌ [FINE] No se pudo actualizar - ninguna fila afectada');
        throw new Error('No se pudo actualizar el estado de la multa');
      }
      
      console.log('✅ [FINE] Multa actualizada exitosamente:', {
        id: result.rows[0].id,
        placa: result.rows[0].placa,
        estado: result.rows[0].estado,
        monto: result.rows[0].monto,
        monto_final: result.rows[0].monto_final,
        descuento_aplicado: result.rows[0].descuento_monto,
        metodo_pago: result.rows[0].metodo_pago,
        id_transaccion: result.rows[0].id_transaccion,
        fecha_pago: result.rows[0].fecha_pago
      });
      
      return result.rows[0];
    } catch (error) {
      console.error('❌ [FINE] Error en updatePaymentStatus:', {
        message: error.message,
        stack: error.stack,
        multa_id: id
      });
      throw error;
    }
  }

  static async findByIdForPayment(id) {
    console.log('💳 [FINE] Buscando multa para pago, ID:', id);
    
    const query = `
      SELECT 
        m.*, 
        u.email as usuario_email, 
        u.nombre_completo as usuario_nombre
      FROM multas m 
      LEFT JOIN usuarios u ON m.usuario_id = u.id
      WHERE m.id = $1 AND m.activo = true AND m.estado = 'pendiente'
    `;
    
    try {
      const result = await pool.query(query, [id]);
      const fine = result.rows[0];
      
      if (fine) {
        console.log('✅ [FINE] Multa pendiente encontrada para pago:', {
          id: fine.id,
          placa: fine.placa,
          monto: fine.monto,
          monto_final: fine.monto_final,
          descuento_tipo: fine.descuento_tipo,
          descuento_monto: fine.descuento_monto,
          estado: fine.estado
        });
      } else {
        console.log('❌ [FINE] No se encontró multa pendiente con ID:', id);
      }
      
      return fine;
    } catch (error) {
      console.error('❌ [FINE] Error buscando multa para pago:', error);
      throw error;
    }
  }

  static async checkPaymentStatus(id) {
    console.log('🔍 [FINE] Verificando estado de pago de multa:', id);
    
    const query = `
      SELECT id, estado, fecha_pago, metodo_pago, id_transaccion, monto, monto_final, descuento_monto
      FROM multas
      WHERE id = $1
    `;
    
    try {
      const result = await pool.query(query, [id]);
      const status = result.rows[0];
      
      if (status) {
        console.log('✅ [FINE] Estado de pago:', {
          id: status.id,
          estado: status.estado,
          monto_pagado: status.monto_final,
          descuento_aplicado: status.descuento_monto,
          fecha_pago: status.fecha_pago,
          metodo_pago: status.metodo_pago,
          id_transaccion: status.id_transaccion
        });
      } else {
        console.log('❌ [FINE] Multa no encontrada para verificación de pago:', id);
      }
      
      return status;
    } catch (error) {
      console.error('❌ [FINE] Error verificando estado de pago:', error);
      throw error;
    }
  }

  static async getPaymentHistory(userId = null) {
    console.log('📜 [FINE] Obteniendo historial de pagos', userId ? `para usuario ${userId}` : 'general');
    
    let query = `
      SELECT 
        m.id,
        m.placa,
        m.monto,
        m.monto_final,
        m.descuento_tipo,
        m.descuento_monto,
        m.estado,
        m.fecha_pago,
        m.metodo_pago,
        m.id_transaccion,
        u.nombre_completo as usuario_nombre
      FROM multas m
      LEFT JOIN usuarios u ON m.usuario_id = u.id
      WHERE m.estado = 'pagado' AND m.activo = true
    `;
    
    const values = [];
    if (userId) {
      query += ' AND m.usuario_id = $1';
      values.push(userId);
    }
    
    query += ' ORDER BY m.fecha_pago DESC';
    
    try {
      const result = await pool.query(query, values);
      console.log(`✅ [FINE] ${result.rows.length} pagos encontrados en historial`);
      return result.rows;
    } catch (error) {
      console.error('❌ [FINE] Error obteniendo historial de pagos:', error);
      throw error;
    }
  }

  // Aplicar descuento a una multa existente
  static async applyDiscount(id, discountData) {
    console.log('💰 [FINE] Aplicando descuento a multa:', id);
    console.log('📦 [FINE] Datos de descuento:', discountData);
    
    try {
      // Verificar que la multa existe y está pendiente
      const fine = await this.findById(id);
      
      if (!fine) {
        throw new Error('Multa no encontrada');
      }
      
      if (fine.estado !== 'pendiente') {
        throw new Error('Solo se pueden aplicar descuentos a multas pendientes');
      }

      const updateData = {
        descuento_tipo: discountData.tipo,
        descuento_porcentaje: discountData.porcentaje || null,
        descuento_monto: discountData.monto_descuento,
        monto_final: discountData.monto_final,
        datos_descuento: discountData.datos || null
      };

      const updated = await this.update(id, updateData);
      
      console.log('✅ [FINE] Descuento aplicado exitosamente:', {
        id: updated.id,
        monto_original: updated.monto,
        descuento: updated.descuento_monto,
        monto_final: updated.monto_final
      });
      
      return updated;
    } catch (error) {
      console.error('❌ [FINE] Error aplicando descuento:', error);
      throw error;
    }
  }

  // Obtener multas con descuento
  static async findWithDiscounts(userId = null) {
    console.log('🎯 [FINE] Buscando multas con descuentos aplicados');
    
    let query = `
      SELECT 
        m.*,
        u.nombre_completo as usuario_nombre,
        u.email as usuario_email
      FROM multas m
      LEFT JOIN usuarios u ON m.usuario_id = u.id
      WHERE m.activo = true 
        AND m.descuento_monto IS NOT NULL 
        AND m.descuento_monto > 0
    `;
    
    const values = [];
    if (userId) {
      query += ' AND m.usuario_id = $1';
      values.push(userId);
    }
    
    query += ' ORDER BY m.fecha_infraccion DESC';
    
    try {
      const result = await pool.query(query, values);
      console.log(`✅ [FINE] ${result.rows.length} multas con descuento encontradas`);
      return result.rows;
    } catch (error) {
      console.error('❌ [FINE] Error buscando multas con descuentos:', error);
      throw error;
    }
  }

  // NUEVO MÉTODO: Eliminar imágenes de una multa
  static async removeImages(fineId, imageTypes) {
    try {
      console.log('🗑️ [FINE] Eliminando imágenes de multa:', { fineId, imageTypes });
      
      const fine = await this.findById(fineId);
      if (!fine) {
        throw new Error('Multa no encontrada');
      }

      const updates = {};
      const { deleteImageFile } = require('../services/fileUploadService');

      // Eliminar archivos físicos y actualizar base de datos
      if (imageTypes.includes('foto_placa') && fine.foto_placa) {
        deleteImageFile(fine.foto_placa);
        updates.foto_placa = null;
      }

      if (imageTypes.includes('foto_licencia') && fine.foto_licencia) {
        deleteImageFile(fine.foto_licencia);
        updates.foto_licencia = null;
      }

      // Actualizar base de datos
      if (Object.keys(updates).length > 0) {
        await this.update(fineId, updates);
      }

      console.log('✅ [FINE] Imágenes eliminadas exitosamente');
      return true;
    } catch (error) {
      console.error('❌ [FINE] Error eliminando imágenes:', error);
      throw error;
    }
  }

  // NUEVO MÉTODO: Obtener URL completa de las imágenes
  static getImageUrl(filename) {
    if (!filename) return null;
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    return `${baseUrl}/uploads/${filename}`;
  }

  // NUEVO MÉTODO: Obtener multa con URLs de imágenes completas
  static async findByIdWithImageUrls(id) {
    try {
      const fine = await this.findById(id);
      if (!fine) return null;

      return {
        ...fine,
        foto_placa_url: this.getImageUrl(fine.foto_placa),
        foto_licencia_url: this.getImageUrl(fine.foto_licencia)
      };
    } catch (error) {
      console.error('❌ [FINE] Error obteniendo multa con URLs:', error);
      throw error;
    }
  }
}

module.exports = Fine;