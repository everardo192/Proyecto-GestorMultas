const axios = require('axios');

class PayPalService {
  constructor() {
    // Usar variables de entorno en lugar de valores hardcodeados
    this.clientId = process.env.PAYPAL_CLIENT_ID || 'Ad6oMY15Uc2yxMN7RYYVfQEJyZY_ctfQ40Bx7fVOOdGsPSyI9xSru_36rCwuCd4dGSaivwhrZvFkGctQ';
    this.clientSecret = process.env.PAYPAL_CLIENT_SECRET || 'ENISf9HkOBASq4pam2ieJ7-GU2dM2WEz5VVnHdoO0RZUXb6cJVaFqCI1xHSwGjQ2JgqGtIDJAafNgA9J';
    this.mode = process.env.PAYPAL_MODE || 'sandbox';
    
    this.baseURL = this.mode === 'production' 
      ? 'https://api-m.paypal.com' 
      : 'https://api-m.sandbox.paypal.com';
    
    this.accessToken = null;
    this.tokenExpires = null;
    
    console.log('🔧 [PAYPAL] ========== SERVICIO INICIALIZADO ==========');
    console.log('🌍 [PAYPAL] Modo:', this.mode);
    console.log('🔗 [PAYPAL] Base URL:', this.baseURL);
    console.log('🔑 [PAYPAL] Client ID:', this.clientId ? `${this.clientId.substring(0, 10)}...` : '❌ No configurado');
    console.log('🔐 [PAYPAL] Client Secret:', this.clientSecret ? '✅ Configurado' : '❌ No configurado');
  }

  async getAccessToken() {
    // Si tenemos un token válido, lo usamos
    if (this.accessToken && this.tokenExpires && Date.now() < this.tokenExpires) {
      console.log('✅ [PAYPAL] Usando token en caché');
      const timeLeft = Math.floor((this.tokenExpires - Date.now()) / 1000 / 60);
      console.log(`⏰ [PAYPAL] Token válido por ${timeLeft} minutos más`);
      return this.accessToken;
    }

    try {
      console.log('🔄 [PAYPAL] Solicitando nuevo token de acceso...');
      const auth = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
      
      const response = await axios.post(`${this.baseURL}/v1/oauth2/token`, 
        'grant_type=client_credentials',
        {
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          timeout: 10000 // 10 segundos timeout
        }
      );

      this.accessToken = response.data.access_token;
      this.tokenExpires = Date.now() + (response.data.expires_in * 1000) - 60000; // 1 minuto antes
      
      console.log('✅ [PAYPAL] Token obtenido exitosamente');
      console.log('⏰ [PAYPAL] Token expira:', new Date(this.tokenExpires).toLocaleString());
      console.log('🔑 [PAYPAL] Token:', `${this.accessToken.substring(0, 20)}...`);
      
      return this.accessToken;
    } catch (error) {
      console.error('❌ [PAYPAL] ========== ERROR OBTENIENDO TOKEN ==========');
      console.error('❌ [PAYPAL] Error message:', error.message);
      console.error('❌ [PAYPAL] Status:', error.response?.status);
      console.error('❌ [PAYPAL] Response:', JSON.stringify(error.response?.data, null, 2));
      
      if (error.response?.status === 401) {
        console.error('🚨 [PAYPAL] ERROR DE AUTENTICACIÓN - Verifica tus credenciales');
      }
      
      throw new Error('No se pudo conectar con PayPal. Verifica las credenciales.');
    }
  }

  async createOrder(fineData) {
    try {
      console.log('💳 [PAYPAL] ========== CREANDO ORDEN EN PAYPAL ==========');
      console.log('📦 [PAYPAL] Datos de la multa:', {
        id: fineData.id,
        placa: fineData.placa,
        monto: fineData.monto,
        motivo: fineData.motivo?.substring(0, 50)
      });

      const accessToken = await this.getAccessToken();
      
      // Generar IDs únicos con timestamp para evitar duplicados
      const timestamp = Date.now();
      const uniqueInvoiceId = `MULTA-${fineData.id}-${timestamp}`;
      const uniqueSku = `MULTA-${fineData.id}-${timestamp}`;

      console.log('🔢 [PAYPAL] Generando IDs únicos:', {
        invoice_id: uniqueInvoiceId,
        sku: uniqueSku,
        timestamp
      });

      const orderData = {
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: `multa_${fineData.id}`,
            description: `Multa de tránsito - ${fineData.motivo}`,
            invoice_id: uniqueInvoiceId, // ID único con timestamp
            custom_id: fineData.id.toString(),
            amount: {
              currency_code: 'MXN',
              value: fineData.monto.toString(),
              breakdown: {
                item_total: {
                  currency_code: 'MXN',
                  value: fineData.monto.toString()
                }
              }
            },
            items: [
              {
                name: `Multa de Tránsito - ${fineData.placa}`,
                description: `Infracción: ${fineData.motivo}`,
                sku: uniqueSku, // SKU único con timestamp
                unit_amount: {
                  currency_code: 'MXN',
                  value: fineData.monto.toString()
                },
                quantity: '1',
                category: 'DIGITAL_GOODS'
              }
            ]
          }
        ],
        application_context: {
          brand_name: 'Sistema Multas',
          landing_page: 'LOGIN',
          user_action: 'PAY_NOW',
          return_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/success`,
          cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/cancel`
        }
      };

      console.log('📤 [PAYPAL] Enviando orden a PayPal...');
      console.log('💰 [PAYPAL] Monto total:', orderData.purchase_units[0].amount.value, 'MXN');
      console.log('🔗 [PAYPAL] Return URL:', orderData.application_context.return_url);

      const response = await axios.post(
        `${this.baseURL}/v2/checkout/orders`,
        orderData,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          timeout: 30000 // 30 segundos timeout
        }
      );

      console.log('✅ [PAYPAL] Orden creada exitosamente');
      console.log('🆔 [PAYPAL] Order ID:', response.data.id);
      console.log('📊 [PAYPAL] Status:', response.data.status);
      console.log('🔗 [PAYPAL] Links disponibles:', response.data.links?.map(l => l.rel));
      
      const approvalLink = response.data.links?.find(l => l.rel === 'approve');
      if (approvalLink) {
        console.log('✅ [PAYPAL] Approval URL:', approvalLink.href);
      }

      return response.data;
    } catch (error) {
      console.error('❌ [PAYPAL] ========== ERROR CREANDO ORDEN ==========');
      console.error('❌ [PAYPAL] Error message:', error.message);
      console.error('❌ [PAYPAL] Response status:', error.response?.status);
      console.error('❌ [PAYPAL] Response data:', JSON.stringify(error.response?.data, null, 2));
      console.error('❌ [PAYPAL] Fine data:', {
        id: fineData.id,
        monto: fineData.monto,
        placa: fineData.placa
      });
      
      throw new Error(`Error al crear la orden de pago: ${error.response?.data?.message || error.message}`);
    }
  }

  async capturePayment(orderId) {
    try {
      console.log('💰 [PAYPAL] ========== CAPTURANDO PAGO ==========');
      console.log('🆔 [PAYPAL] Order ID:', orderId);
      
      const accessToken = await this.getAccessToken();
      
      console.log('📤 [PAYPAL] Enviando solicitud de captura a PayPal...');
      const response = await axios.post(
        `${this.baseURL}/v2/checkout/orders/${orderId}/capture`,
        {},
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          timeout: 30000 // 30 segundos timeout
        }
      );

      console.log('✅ [PAYPAL] Pago capturado exitosamente');
      console.log('📊 [PAYPAL] Status:', response.data.status);
      console.log('🆔 [PAYPAL] Capture ID:', response.data.id);
      console.log('💳 [PAYPAL] Payer email:', response.data.payer?.email_address);
      console.log('👤 [PAYPAL] Payer name:', response.data.payer?.name?.given_name, response.data.payer?.name?.surname);
      
      // Extraer información de la captura
      const captureDetails = response.data.purchase_units?.[0]?.payments?.captures?.[0];
      if (captureDetails) {
        console.log('💰 [PAYPAL] Monto capturado:', captureDetails.amount?.value, captureDetails.amount?.currency_code);
        console.log('🆔 [PAYPAL] Transaction ID:', captureDetails.id);
        console.log('📅 [PAYPAL] Fecha de captura:', captureDetails.create_time);
        console.log('✅ [PAYPAL] Status captura:', captureDetails.status);
      }

      // Validar que el pago fue completado
      if (response.data.status !== 'COMPLETED') {
        console.warn('⚠️ [PAYPAL] ADVERTENCIA: Estado de pago no es COMPLETED:', response.data.status);
      } else {
        console.log('🎉 [PAYPAL] PAGO COMPLETADO EXITOSAMENTE');
      }

      return response.data;
    } catch (error) {
      console.error('❌ [PAYPAL] ========== ERROR CAPTURANDO PAGO ==========');
      console.error('❌ [PAYPAL] Error message:', error.message);
      console.error('❌ [PAYPAL] Response status:', error.response?.status);
      console.error('❌ [PAYPAL] Response data:', JSON.stringify(error.response?.data, null, 2));
      console.error('❌ [PAYPAL] Order ID:', orderId);
      
      // Información más detallada del error
      if (error.response?.data?.details) {
        console.error('📋 [PAYPAL] Detalles del error:');
        error.response.data.details.forEach((detail, index) => {
          console.error(`   ${index + 1}. ${detail.issue}: ${detail.description}`);
        });
      }
      
      throw new Error(`Error al capturar el pago: ${error.response?.data?.message || error.message}`);
    }
  }

  async getOrderDetails(orderId) {
    try {
      console.log('🔍 [PAYPAL] Obteniendo detalles de orden:', orderId);
      
      const accessToken = await this.getAccessToken();
      
      const response = await axios.get(
        `${this.baseURL}/v2/checkout/orders/${orderId}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000 // 10 segundos timeout
        }
      );

      console.log('✅ [PAYPAL] Detalles obtenidos');
      console.log('📊 [PAYPAL] Status:', response.data.status);
      console.log('💰 [PAYPAL] Monto:', response.data.purchase_units?.[0]?.amount?.value, 'MXN');
      console.log('🆔 [PAYPAL] Custom ID:', response.data.purchase_units?.[0]?.custom_id);

      return response.data;
    } catch (error) {
      console.error('❌ [PAYPAL] Error obteniendo detalles de orden:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        orderId: orderId
      });
      throw new Error('Error al obtener detalles de la orden');
    }
  }

  // Método adicional para verificar el estado del servicio
  async healthCheck() {
    try {
      console.log('🏥 [PAYPAL] ========== VERIFICANDO SALUD DEL SERVICIO ==========');
      console.log('🔧 [PAYPAL] Modo:', this.mode);
      console.log('🔗 [PAYPAL] Base URL:', this.baseURL);
      
      await this.getAccessToken();
      
      console.log('✅ [PAYPAL] Servicio funcionando correctamente');
      return { 
        status: 'ok', 
        mode: this.mode,
        baseURL: this.baseURL,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ [PAYPAL] Servicio no disponible:', error.message);
      return { 
        status: 'error', 
        error: error.message,
        mode: this.mode,
        baseURL: this.baseURL,
        timestamp: new Date().toISOString()
      };
    }
  }
}

module.exports = new PayPalService();