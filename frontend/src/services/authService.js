import axios from 'axios';
import { networkService } from './networkService';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

// Almacenamiento local para modo offline
const offlineStorage = {
  setItem: (key, value) => {
    try {
      localStorage.setItem(`offline_${key}`, JSON.stringify({
        data: value,
        timestamp: Date.now()
      }));
    } catch (error) {
      console.error('❌ [AUTH_SERVICE] Error guardando en almacenamiento offline:', error);
    }
  },

  getItem: (key) => {
    try {
      const item = localStorage.getItem(`offline_${key}`);
      if (!item) return null;
      
      const parsed = JSON.parse(item);
      // Verificar si los datos son muy viejos (más de 1 hora)
      if (Date.now() - parsed.timestamp > 3600000) {
        offlineStorage.removeItem(key);
        return null;
      }
      return parsed.data;
    } catch (error) {
      console.error('❌ [AUTH_SERVICE] Error leyendo del almacenamiento offline:', error);
      return null;
    }
  },

  removeItem: (key) => {
    try {
      localStorage.removeItem(`offline_${key}`);
    } catch (error) {
      console.error('❌ [AUTH_SERVICE] Error eliminando del almacenamiento offline:', error);
    }
  }
};

export const authService = {
  // Obtener lista de ciudadanos (solo administradores)
  getCitizens: async () => {
    try {
      console.log('🔄 [AUTH_SERVICE] Solicitando lista de ciudadanos...');
      
      const isOnline = await networkService.checkConnection();
      if (!isOnline) {
        console.log('❌ [AUTH_SERVICE] Sin conexión para obtener ciudadanos');
        throw new Error('Se requiere conexión a internet para obtener la lista de ciudadanos.');
      }
      
      const response = await api.get('/auth/citizens');
      
      console.log('✅ [AUTH_SERVICE] Respuesta de ciudadanos recibida:', {
        tipo: typeof response.data,
        esArray: Array.isArray(response.data),
        cantidad: Array.isArray(response.data) ? response.data.length : 'N/A'
      });
      
      return response;
    } catch (error) {
      console.error('❌ [AUTH_SERVICE] Error obteniendo ciudadanos:', {
        mensaje: error.message,
        codigo: error.code,
        status: error.response?.status
      });
      throw error;
    }
  },

  // Verificar si el usuario es administrador
  isAdmin: () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const esAdmin = user.rol === 'administrador';
      
      console.log('🔐 [AUTH_SERVICE] Verificando rol de administrador:', {
        usuario: user.email,
        rol: user.rol,
        esAdmin: esAdmin
      });
      
      return esAdmin;
    } catch (error) {
      console.error('❌ [AUTH_SERVICE] Error verificando rol de administrador:', error);
      return false;
    }
  },

  register: async (userData) => {
    try {
      console.log('📝 [AUTH_SERVICE] Iniciando registro de usuario:', {
        email: userData.email,
        username: userData.username
      });
      
      const isOnline = await networkService.checkConnection();
      if (!isOnline) {
        console.log('❌ [AUTH_SERVICE] Sin conexión para registro');
        throw new Error('Se requiere conexión a internet para registrar usuario. Verifica tu conexión e intenta nuevamente.');
      }
      
      const response = await api.post('/auth/register', userData);
      
      console.log('✅ [AUTH_SERVICE] Registro exitoso:', {
        id: response.data.user?.id,
        email: response.data.user?.email,
        rol: response.data.user?.rol
      });
      
      return response;
    } catch (error) {
      console.error('❌ [AUTH_SERVICE] Error en registro:', {
        mensaje: error.message,
        status: error.response?.status,
        datosError: error.response?.data
      });
      throw error;
    }
  },
  
  login: async (username, password) => {
    try {
      console.log('🔐 [AUTH_SERVICE] Iniciando proceso de login:', { username });
      
      const isOnline = await networkService.checkConnection();
      console.log('🌐 [AUTH_SERVICE] Estado de conexión para login:', isOnline);
      
      if (!isOnline) {
        console.log('❌ [AUTH_SERVICE] Sin conexión para login');
        throw new Error('No se puede conectar al servidor. Verifica tu conexión a internet e intenta nuevamente.');
      }

      const response = await api.post('/auth/login', { username, password });
      
      console.log('✅ [AUTH_SERVICE] Login procesado:', {
        requiereVerificacion: response.data.requiresVerification,
        usuario: response.data.user ? {
          id: response.data.user.id,
          email: response.data.user.email,
          rol: response.data.user.rol
        } : 'No disponible'
      });
      
      // Mostrar código en consola si está en modo desarrollo o offline
      if (response.data.requiresVerification) {
        console.log('🔐 [AUTH_SERVICE] INFORMACIÓN DE VERIFICACIÓN:');
        console.log('================================');
        console.log('📧 Para completar la verificación en dos pasos:');
        console.log('1. Revisa tu correo electrónico');
        console.log('2. O usa el código mostrado en la consola del servidor');
        console.log('3. El código también estará disponible en la pantalla de verificación');
        console.log('4. User ID para verificación:', response.data.user?.id);
        console.log('================================\n');
      }
      
      return response;
    } catch (error) {
      console.error('❌ [AUTH_SERVICE] Error en login:', {
        mensaje: error.message,
        codigo: error.code,
        status: error.response?.status,
        datosError: error.response?.data
      });
      
      // Mejorar el mensaje de error
      if (error.code === 'NETWORK_ERROR' || error.message.includes('Network Error')) {
        throw new Error('No se puede conectar al servidor. Verifica que el servidor esté ejecutándose y tu conexión a internet.');
      }
      
      if (error.response) {
        // Error del servidor con respuesta
        throw error;
      } else if (error.request) {
        // Error de red (sin respuesta)
        throw new Error('Error de conexión. No se pudo contactar al servidor. Verifica que el servidor esté ejecutándose en http://localhost:5000');
      } else {
        // Otro error
        throw error;
      }
    }
  },
  
  verifyCode: async (userId, code) => {
    try {
      console.log('🔢 [AUTH_SERVICE] Verificando código 2FA:', {
        userId: userId,
        codeLength: code.length
      });
      
      const isOnline = await networkService.checkConnection();
      if (!isOnline) {
        console.log('❌ [AUTH_SERVICE] Sin conexión para verificación');
        throw new Error('Se requiere conexión a internet para verificar el código. Verifica tu conexión e intenta nuevamente.');
      }
      
      const response = await api.post('/verification/verify', { user_id: userId, code });
      
      console.log('✅ [AUTH_SERVICE] Verificación exitosa:', {
        tokenRecibido: !!response.data.token,
        usuario: response.data.user ? {
          id: response.data.user.id,
          email: response.data.user.email,
          rol: response.data.user.rol
        } : 'No disponible'
      });
      
      return response;
    } catch (error) {
      console.error('❌ [AUTH_SERVICE] Error en verificación:', {
        mensaje: error.message,
        status: error.response?.status,
        datosError: error.response?.data
      });
      throw error;
    }
  },
  
  logout: async () => {
    try {
      console.log('🔒 [AUTH_SERVICE] Iniciando logout...');
      
      const isOnline = await networkService.checkConnection();
      if (isOnline) {
        console.log('🌐 [AUTH_SERVICE] Enviando logout al servidor');
        return await api.post('/auth/logout');
      }
      
      // Si está offline, solo limpiar localmente
      console.log('📴 [AUTH_SERVICE] Modo offline - logout local');
      return { data: { message: 'Sesión cerrada localmente' } };
    } catch (error) {
      console.error('⚠️ [AUTH_SERVICE] Error en logout:', error);
      // No lanzar error en logout para evitar problemas de UI
      return { data: { message: 'Sesión cerrada' } };
    }
  },
  
  verifyToken: async () => {
    try {
      console.log('🔐 [AUTH_SERVICE] Verificando token...');
      const response = await api.get('/protected/verify-token');
      console.log('✅ [AUTH_SERVICE] Token verificado correctamente');
      return response;
    } catch (error) {
      console.error('❌ [AUTH_SERVICE] Error verificando token:', error);
      throw error;
    }
  },
  
  getProfile: async () => {
    try {
      console.log('👤 [AUTH_SERVICE] Obteniendo perfil...');
      const response = await api.get('/protected/profile');
      console.log('✅ [AUTH_SERVICE] Perfil obtenido correctamente');
      return response;
    } catch (error) {
      console.error('❌ [AUTH_SERVICE] Error obteniendo perfil:', error);
      throw error;
    }
  },

  // Funciones para modo offline
  storeOfflineData: (key, data) => {
    console.log('💾 [AUTH_SERVICE] Guardando datos offline:', { key, tipo: typeof data });
    offlineStorage.setItem(key, data);
  },

  getOfflineData: (key) => {
    const data = offlineStorage.getItem(key);
    console.log('📂 [AUTH_SERVICE] Recuperando datos offline:', { key, encontrado: !!data });
    return data;
  },

  clearOfflineData: () => {
    console.log('🗑️ [AUTH_SERVICE] Limpiando datos offline');
    const keys = Object.keys(localStorage).filter(key => key.startsWith('offline_'));
    keys.forEach(key => localStorage.removeItem(key));
  },

  // Verificar si el servidor está disponible
  checkServerStatus: async () => {
    try {
      console.log('🏥 [AUTH_SERVICE] Verificando estado del servidor...');
      const response = await api.get('/health', { timeout: 5000 });
      console.log('✅ [AUTH_SERVICE] Servidor disponible');
      return response.status === 200;
    } catch (error) {
      console.error('❌ [AUTH_SERVICE] Servidor no disponible:', error.message);
      return false;
    }
  }
};

// Interceptor para manejar errores de conexión de manera más inteligente
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log('🔐 [AUTH_SERVICE] Token agregado a la solicitud');
  }
  
  console.log('🚀 [AUTH_SERVICE] Enviando solicitud:', {
    metodo: config.method?.toUpperCase(),
    url: config.url,
    datos: config.data ? 'Presente' : 'No presente'
  });
  
  // Agregar timestamp para evitar cache
  if (config.url && config.url.includes('?')) {
    config.url += `&_t=${Date.now()}`;
  } else {
    config.url += `?_t=${Date.now()}`;
  }
  
  return config;
});

// Interceptor para respuestas mejorado
api.interceptors.response.use(
  (response) => {
    console.log('✅ [AUTH_SERVICE] Respuesta recibida:', {
      status: response.status,
      url: response.config.url,
      datos: response.data ? 'Presente' : 'No presente'
    });
    return response;
  },
  (error) => {
    console.error('🔌 [AUTH_SERVICE] Error de API:', {
      mensaje: error.message,
      codigo: error.code,
      status: error.response?.status,
      url: error.config?.url
    });
    
    // Determinar tipo de error
    if (!navigator.onLine) {
      error.isOffline = true;
      error.message = 'No hay conexión a internet. Verifica tu conexión de red.';
    } else if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error') {
      error.isOffline = true;
      error.message = 'No se puede conectar al servidor. Verifica que el servidor esté ejecutándose en http://localhost:5000';
    } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      error.isOffline = true;
      error.message = 'El servidor no responde. Verifica que el servidor esté ejecutándose.';
    } else if (error.response?.status === 0) {
      error.isOffline = true;
      error.message = 'No se puede contactar al servidor. Verifica la conexión y que el servidor esté activo.';
    }

    if (error.response?.status === 401) {
      console.log('🔐 [AUTH_SERVICE] Token inválido o expirado, cerrando sesión...');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      if (!window.location.pathname.includes('/login') && 
          !window.location.pathname.includes('/register')) {
        window.location.href = '/login?message=La sesión ha expirado';
      }
    }
    
    return Promise.reject(error);
  }
);

export default api;