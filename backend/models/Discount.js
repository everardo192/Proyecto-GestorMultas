const pool = require('../config/database');

class Discount {
  // Tipos de descuento predefinidos
  static DISCOUNT_TYPES = {
    pronto_pago: { 
      id: 'pronto_pago', 
      name: 'Pronto Pago', 
      percentage: 20, 
      description: 'Descuento por pago dentro de los primeros 30 días',
      diasLimite: 30
    },
    primera_vez: { 
      id: 'primera_vez', 
      name: 'Primera Vez', 
      percentage: 30, 
      description: 'Descuento para primera infracción' 
    },
    varias_multas: { 
      id: 'varias_multas', 
      name: 'Varias Multas', 
      percentage: 15, 
      description: 'Descuento por tener múltiples multas' 
    },
    adulto_mayor: { 
      id: 'adulto_mayor', 
      name: 'Adulto Mayor', 
      percentage: 40, 
      description: 'Descuento para personas de la tercera edad' 
    },
    estudiante: { 
      id: 'estudiante', 
      name: 'Estudiante', 
      percentage: 25, 
      description: 'Descuento para estudiantes' 
    },
    promocion: {
      id: 'promocion',
      name: 'Promoción Especial',
      percentage: 10,
      description: 'Descuento por promoción especial'
    },
    convenio: {
      id: 'convenio',
      name: 'Convenio',
      percentage: 15,
      description: 'Descuento por convenio especial'
    },
    personalizado: { 
      id: 'personalizado', 
      name: 'Personalizado', 
      percentage: 0, 
      description: 'Descuento personalizado (solo administrador)' 
    }
  };

  // Obtener todos los tipos de descuento
  static getAllDiscountTypes() {
    console.log('📋 [DISCOUNT_MODEL] Obteniendo todos los tipos de descuento');
    const types = Object.values(this.DISCOUNT_TYPES);
    console.log(`✅ [DISCOUNT_MODEL] ${types.length} tipos de descuento disponibles`);
    return types;
  }

  // Obtener descuento por ID
  static getDiscountTypeById(id) {
    console.log('🔍 [DISCOUNT_MODEL] Buscando tipo de descuento:', id);
    
    // Buscar con diferentes formatos de key
    const discountType = this.DISCOUNT_TYPES[id] || 
                        this.DISCOUNT_TYPES[id.toUpperCase()] ||
                        Object.values(this.DISCOUNT_TYPES).find(type => type.id === id);
    
    if (discountType) {
      console.log('✅ [DISCOUNT_MODEL] Tipo de descuento encontrado:', discountType);
    } else {
      console.log('❌ [DISCOUNT_MODEL] Tipo de descuento no encontrado:', id);
      console.log('📋 [DISCOUNT_MODEL] Tipos disponibles:', Object.keys(this.DISCOUNT_TYPES));
    }
    
    return discountType || null;
  }

  // Calcular descuento con validaciones robustas
  static calculateDiscount(monto, discountType, customPercentage = 0) {
    try {
      console.log('🧮 [DISCOUNT_MODEL] Iniciando cálculo de descuento:', {
        monto,
        montoTipo: typeof monto,
        discountType: discountType?.id,
        discountTypeName: discountType?.name,
        customPercentage,
        customPercentageTipo: typeof customPercentage
      });

      // Validar discountType
      if (!discountType) {
        throw new Error('Tipo de descuento no puede ser nulo');
      }

      if (!discountType.id || !discountType.name || discountType.percentage === undefined) {
        throw new Error('Tipo de descuento inválido: falta información requerida');
      }

      // Convertir monto a número de manera segura
      let montoNumerico;
      
      if (typeof monto === 'string') {
        console.log('🔄 [DISCOUNT_MODEL] Convirtiendo monto de string a número');
        // Remover cualquier caracter no numérico excepto punto decimal
        const numericString = monto.replace(/[^\d.]/g, '');
        console.log('🔄 [DISCOUNT_MODEL] String limpiado:', numericString);
        montoNumerico = parseFloat(numericString);
      } else if (typeof monto === 'number') {
        montoNumerico = monto;
      } else {
        montoNumerico = Number(monto);
      }

      console.log('✅ [DISCOUNT_MODEL] Monto convertido:', {
        original: monto,
        convertido: montoNumerico,
        tipo: typeof montoNumerico
      });

      // Validar monto
      if (isNaN(montoNumerico)) {
        throw new Error(`Monto no es un número válido: ${monto} (tipo: ${typeof monto})`);
      }

      if (montoNumerico < 0) {
        throw new Error(`Monto no puede ser negativo: ${montoNumerico}`);
      }

      if (montoNumerico === 0) {
        console.log('⚠️ [DISCOUNT_MODEL] Monto es 0, retornando descuento 0');
        return {
          montoOriginal: 0,
          porcentajeAplicado: 0,
          montoDescuento: 0,
          totalConDescuento: 0,
          tipoDescuento: discountType.name,
          descripcionDescuento: discountType.description,
          ahorro: 0
        };
      }

      // Determinar porcentaje a aplicar
      let porcentaje = discountType.percentage;

      // Si es personalizado, usar el porcentaje personalizado
      if (discountType.id === 'personalizado') {
        console.log('🎯 [DISCOUNT_MODEL] Procesando descuento personalizado');
        
        const porcentajePersonalizado = Number(customPercentage);
        
        console.log('🔄 [DISCOUNT_MODEL] Porcentaje personalizado:', {
          original: customPercentage,
          convertido: porcentajePersonalizado,
          tipo: typeof porcentajePersonalizado
        });

        if (isNaN(porcentajePersonalizado)) {
          throw new Error(`Porcentaje personalizado no es un número válido: ${customPercentage}`);
        }

        if (porcentajePersonalizado < 0 || porcentajePersonalizado > 100) {
          throw new Error(`Porcentaje personalizado debe estar entre 0 y 100: ${porcentajePersonalizado}`);
        }

        porcentaje = porcentajePersonalizado;
        console.log('✅ [DISCOUNT_MODEL] Usando porcentaje personalizado:', porcentaje);
      }

      // Calcular descuento
      console.log('💰 [DISCOUNT_MODEL] Calculando descuento con:', {
        monto: montoNumerico,
        porcentaje: porcentaje
      });

      const montoDescuento = (montoNumerico * porcentaje) / 100;
      const totalConDescuento = montoNumerico - montoDescuento;

      // Preparar resultado
      const resultado = {
        montoOriginal: parseFloat(montoNumerico.toFixed(2)),
        porcentajeAplicado: parseFloat(porcentaje.toFixed(2)),
        montoDescuento: parseFloat(montoDescuento.toFixed(2)),
        totalConDescuento: parseFloat(totalConDescuento.toFixed(2)),
        tipoDescuento: discountType.name,
        descripcionDescuento: discountType.description,
        ahorro: parseFloat(montoDescuento.toFixed(2)),
        // Agregar información adicional si existe
        ...(discountType.diasLimite && { diasLimite: discountType.diasLimite })
      };

      console.log('✅ [DISCOUNT_MODEL] Cálculo de descuento exitoso:', {
        montoOriginal: resultado.montoOriginal,
        descuento: resultado.montoDescuento,
        porcentaje: resultado.porcentajeAplicado,
        total: resultado.totalConDescuento,
        ahorro: resultado.ahorro
      });

      return resultado;

    } catch (error) {
      console.error('❌ [DISCOUNT_MODEL] Error en calculateDiscount:', {
        message: error.message,
        stack: error.stack,
        inputs: {
          monto,
          discountType: discountType?.id,
          customPercentage
        }
      });
      throw error;
    }
  }

  // Aplicar descuento a una multa
  static async applyDiscountToFine(fineId, discountTypeId, customPercentage = 0) {
    try {
      console.log('💾 [DISCOUNT_MODEL] Aplicando descuento a multa:', {
        fineId,
        discountTypeId,
        customPercentage
      });

      // Obtener la multa
      console.log('🔍 [DISCOUNT_MODEL] Buscando multa en base de datos...');
      const fine = await pool.query('SELECT * FROM multas WHERE id = $1', [fineId]);
      
      if (!fine.rows[0]) {
        throw new Error(`Multa no encontrada con ID: ${fineId}`);
      }

      console.log('✅ [DISCOUNT_MODEL] Multa encontrada:', {
        id: fine.rows[0].id,
        placa: fine.rows[0].placa,
        monto: fine.rows[0].monto,
        estado: fine.rows[0].estado
      });

      // Validar que no esté pagada
      if (fine.rows[0].estado === 'pagado') {
        throw new Error('No se puede aplicar descuento a una multa ya pagada');
      }

      // Obtener tipo de descuento
      const discountType = this.getDiscountTypeById(discountTypeId);
      if (!discountType) {
        throw new Error(`Tipo de descuento no válido: ${discountTypeId}`);
      }

      // Calcular descuento
      console.log('🧮 [DISCOUNT_MODEL] Calculando descuento...');
      const calculo = this.calculateDiscount(fine.rows[0].monto, discountType, customPercentage);

      // Preparar datos adicionales del descuento
      const datosDescuento = {
        ...calculo,
        fechaAplicacion: new Date().toISOString(),
        discountTypeId: discountType.id
      };

      // Si es pronto pago, calcular días restantes
      if (discountType.id === 'pronto_pago' && fine.rows[0].fecha_infraccion) {
        const fechaInfraccion = new Date(fine.rows[0].fecha_infraccion);
        const fechaActual = new Date();
        const diasTranscurridos = Math.floor((fechaActual - fechaInfraccion) / (1000 * 60 * 60 * 24));
        const diasRestantes = discountType.diasLimite - diasTranscurridos;
        
        datosDescuento.diasTranscurridos = diasTranscurridos;
        datosDescuento.diasRestantes = Math.max(0, diasRestantes);
        
        console.log('📅 [DISCOUNT_MODEL] Información de pronto pago:', {
          diasTranscurridos,
          diasRestantes: datosDescuento.diasRestantes,
          diasLimite: discountType.diasLimite
        });
      }

      // Guardar información del descuento en la multa
      console.log('💾 [DISCOUNT_MODEL] Guardando descuento en base de datos...');
      const updateQuery = `
        UPDATE multas 
        SET descuento_tipo = $1,
            descuento_porcentaje = $2,
            descuento_monto = $3,
            monto_final = $4,
            datos_descuento = $5,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $6
        RETURNING *
      `;

      const values = [
        discountType.id,
        calculo.porcentajeAplicado,
        calculo.montoDescuento,
        calculo.totalConDescuento,
        JSON.stringify(datosDescuento),
        fineId
      ];

      console.log('📝 [DISCOUNT_MODEL] Ejecutando UPDATE con valores:', {
        descuento_tipo: values[0],
        descuento_porcentaje: values[1],
        descuento_monto: values[2],
        monto_final: values[3],
        datos_descuento_length: values[4].length
      });

      const result = await pool.query(updateQuery, values);

      console.log('✅ [DISCOUNT_MODEL] Descuento aplicado exitosamente:', {
        fineId: result.rows[0].id,
        montoOriginal: result.rows[0].monto,
        montoFinal: result.rows[0].monto_final,
        descuentoMonto: result.rows[0].descuento_monto
      });

      return {
        fine: result.rows[0],
        calculo: calculo
      };

    } catch (error) {
      console.error('❌ [DISCOUNT_MODEL] Error aplicando descuento:', {
        message: error.message,
        stack: error.stack,
        fineId,
        discountTypeId,
        customPercentage
      });
      throw error;
    }
  }

  // Remover descuento de una multa
  static async removeDiscountFromFine(fineId) {
    try {
      console.log('🗑️ [DISCOUNT_MODEL] Removiendo descuento de multa:', fineId);

      // Primero verificar que la multa existe y tiene descuento
      const checkQuery = 'SELECT * FROM multas WHERE id = $1';
      const checkResult = await pool.query(checkQuery, [fineId]);

      if (!checkResult.rows[0]) {
        throw new Error(`Multa no encontrada con ID: ${fineId}`);
      }

      const fine = checkResult.rows[0];
      console.log('✅ [DISCOUNT_MODEL] Multa encontrada:', {
        id: fine.id,
        descuento_tipo: fine.descuento_tipo,
        descuento_monto: fine.descuento_monto,
        monto: fine.monto,
        monto_final: fine.monto_final
      });

      if (!fine.descuento_tipo) {
        console.log('⚠️ [DISCOUNT_MODEL] Multa no tiene descuento aplicado');
      }

      // Remover descuento
      const query = `
        UPDATE multas 
        SET descuento_tipo = NULL,
            descuento_porcentaje = NULL,
            descuento_monto = NULL,
            monto_final = monto,
            datos_descuento = NULL,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING *
      `;

      const result = await pool.query(query, [fineId]);

      console.log('✅ [DISCOUNT_MODEL] Descuento removido exitosamente:', {
        fineId: result.rows[0].id,
        montoRestaurado: result.rows[0].monto,
        montoFinal: result.rows[0].monto_final
      });

      return result.rows[0];

    } catch (error) {
      console.error('❌ [DISCOUNT_MODEL] Error removiendo descuento:', {
        message: error.message,
        stack: error.stack,
        fineId
      });
      throw error;
    }
  }

  // Verificar elegibilidad para descuentos
  static async checkEligibility(userId, fineId) {
    try {
      console.log('🔍 [DISCOUNT_MODEL] Verificando elegibilidad:', {
        userId,
        fineId
      });

      // Obtener multas pagadas del usuario
      const userFines = await pool.query(
        'SELECT COUNT(*) as total_multas FROM multas WHERE usuario_id = $1 AND estado = $2',
        [userId, 'pagado']
      );

      const totalMultas = parseInt(userFines.rows[0].total_multas);
      console.log('📊 [DISCOUNT_MODEL] Total de multas pagadas:', totalMultas);

      // Obtener la multa actual
      const currentFine = await pool.query(
        'SELECT * FROM multas WHERE id = $1',
        [fineId]
      );

      if (!currentFine.rows[0]) {
        throw new Error(`Multa no encontrada con ID: ${fineId}`);
      }

      const fine = currentFine.rows[0];
      console.log('✅ [DISCOUNT_MODEL] Multa actual:', {
        id: fine.id,
        fecha_infraccion: fine.fecha_infraccion,
        estado: fine.estado
      });

      // Verificar elegibilidad para pronto pago
      let prontoPagoElegible = true;
      if (fine.fecha_infraccion) {
        const fechaInfraccion = new Date(fine.fecha_infraccion);
        const fechaActual = new Date();
        const diasTranscurridos = Math.floor((fechaActual - fechaInfraccion) / (1000 * 60 * 60 * 24));
        const diasLimite = this.DISCOUNT_TYPES.pronto_pago.diasLimite;
        
        prontoPagoElegible = diasTranscurridos <= diasLimite;
        
        console.log('📅 [DISCOUNT_MODEL] Elegibilidad pronto pago:', {
          diasTranscurridos,
          diasLimite,
          elegible: prontoPagoElegible
        });
      }

      const elegibilidad = {
        pronto_pago: prontoPagoElegible,
        primera_vez: totalMultas === 0,
        varias_multas: totalMultas >= 2,
        adulto_mayor: false, // Esto debería venir del perfil del usuario
        estudiante: false,   // Esto debería venir del perfil del usuario
        promocion: true,     // Disponible siempre (o según reglas de negocio)
        convenio: false,     // Requiere verificación especial
        personalizado: true  // Siempre disponible para administradores
      };

      console.log('✅ [DISCOUNT_MODEL] Elegibilidad calculada:', elegibilidad);

      return elegibilidad;

    } catch (error) {
      console.error('❌ [DISCOUNT_MODEL] Error verificando elegibilidad:', {
        message: error.message,
        stack: error.stack,
        userId,
        fineId
      });
      throw error;
    }
  }

  // Método adicional: Obtener estadísticas de descuentos
  static async getDiscountStats() {
    try {
      console.log('📊 [DISCOUNT_MODEL] Obteniendo estadísticas de descuentos');

      const query = `
        SELECT 
          descuento_tipo,
          COUNT(*) as total_aplicados,
          AVG(descuento_porcentaje) as porcentaje_promedio,
          SUM(descuento_monto) as total_descuentos,
          SUM(monto) as monto_original_total,
          SUM(monto_final) as monto_final_total
        FROM multas
        WHERE descuento_tipo IS NOT NULL
        GROUP BY descuento_tipo
      `;

      const result = await pool.query(query);

      console.log('✅ [DISCOUNT_MODEL] Estadísticas obtenidas:', result.rows);

      return result.rows;

    } catch (error) {
      console.error('❌ [DISCOUNT_MODEL] Error obteniendo estadísticas:', error);
      throw error;
    }
  }
}

module.exports = Discount;