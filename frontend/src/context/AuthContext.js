import React, { createContext, useState, useContext, useEffect } from 'react';
import { authService } from '../services/authService';
import { networkService } from '../services/networkService';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);
  const [networkStatus, setNetworkStatus] = useState(true);

  // Verificar autenticación al inicializar
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const storedToken = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');
        
        console.log('🔄 [AUTH] Verificando autenticación inicial...', {
          storedToken: !!storedToken,
          storedUser: !!storedUser,
          networkStatus: networkService.isOnline()
        });

        if (storedToken && storedUser) {
          const userData = JSON.parse(storedUser);
          
          // Si estamos online, verificar el token
          if (networkService.isOnline()) {
            try {
              console.log('🔐 [AUTH] Verificando token con servidor...');
              await authService.verifyToken();
              console.log('✅ [AUTH] Token válido, restaurando sesión:', {
                id: userData.id,
                email: userData.email,
                rol: userData.rol
              });
              setToken(storedToken);
              setUser(userData);
            } catch (error) {
              console.log('❌ [AUTH] Token inválido o expirado, limpiando sesión');
              localStorage.removeItem('token');
              localStorage.removeItem('user');
              setToken(null);
              setUser(null);
            }
          } else {
            // Si estamos offline, usar datos locales
            console.log('📴 [AUTH] Modo offline, usando datos locales:', {
              id: userData.id,
              email: userData.email,
              rol: userData.rol
            });
            setToken(storedToken);
            setUser(userData);
          }
        } else {
          console.log('ℹ️ [AUTH] No hay sesión guardada');
          setToken(null);
          setUser(null);
        }
      } catch (error) {
        console.error('💥 [AUTH] Error verificando autenticación:', error);
        // Limpiar datos corruptos
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
        console.log('🏁 [AUTH] Verificación de autenticación completada');
      }
    };

    // Escuchar cambios de red
    const removeNetworkListener = networkService.addListener((status) => {
      console.log('🌐 [AUTH] Estado de red cambiado:', status);
      setNetworkStatus(status);
    });
    
    checkAuth();

    return () => {
      removeNetworkListener();
    };
  }, []);

  const login = async (username, password) => {
    try {
      console.log('🔐 [AUTH] Intentando login...', { username });
      
      // Verificar conexión primero
      const isOnline = await networkService.checkConnection();
      console.log('🌐 [AUTH] Estado de conexión para login:', isOnline);
      
      if (!isOnline) {
        throw new Error('No se puede conectar al servidor. Verifica:\n1. Tu conexión a internet\n2. Que el servidor esté ejecutándose en http://localhost:5000\n3. Que no haya bloqueos del firewall');
      }

      const response = await authService.login(username, password);
      
      // SIEMPRE requerirá verificación en dos pasos
      if (response.data.requiresVerification) {
        console.log('📧 [AUTH] Requiere verificación 2FA:', {
          id: response.data.user.id,
          email: response.data.user.email,
          rol: response.data.user.rol
        });
        return {
          requiresVerification: true,
          user: response.data.user
        };
      }

      // Este caso no debería ocurrir con la nueva implementación
      const { token, user } = response.data;
      
      console.log('✅ [AUTH] Login exitoso, guardando datos...');
      // Guardar en localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      // Actualizar estado
      setToken(token);
      setUser(user);
      
      console.log('✅ [AUTH] Estado actualizado después del login:', {
        id: user.id,
        email: user.email,
        rol: user.rol
      });
      return { success: true };
    } catch (error) {
      console.error('❌ [AUTH] Error en login:', error);
      
      // Mejorar mensaje de error para el usuario
      let userMessage = error.message;
      
      if (error.message.includes('Network Error') || error.message.includes('ECONNREFUSED')) {
        userMessage = 'No se puede conectar al servidor. Verifica que el servidor backend esté ejecutándose en http://localhost:5000';
      } else if (error.message.includes('timeout')) {
        userMessage = 'El servidor no responde. Puede que esté caído o muy lento.';
      }
      
      throw new Error(userMessage);
    }
  };

  const register = async (userData) => {
    try {
      console.log('📝 [AUTH] Registrando nuevo usuario...', {
        email: userData.email,
        username: userData.username
      });
      
      await authService.register(userData);
      
      console.log('✅ [AUTH] Registro exitoso');
      return { success: true };
    } catch (error) {
      console.error('❌ [AUTH] Error en registro:', error);
      throw error;
    }
  };

  const verifyCode = async (userId, code) => {
    try {
      console.log('🔢 [AUTH] Verificando código 2FA...', {
        userId: userId,
        codeLength: code.length
      });
      
      const response = await authService.verifyCode(userId, code);
      const { token, user } = response.data;
      
      // Guardar en localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      // Actualizar estado
      setToken(token);
      setUser(user);
      
      console.log('✅ [AUTH] Verificación exitosa:', {
        id: user.id,
        email: user.email,
        rol: user.rol,
        isAdmin: user.rol === 'administrador',
        isCitizen: user.rol === 'ciudadano'
      });
      return { success: true };
    } catch (error) {
      console.error('❌ [AUTH] Error en verificación:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      console.log('🔒 [AUTH] Ejecutando logout...', {
        userId: user?.id,
        email: user?.email,
        rol: user?.rol
      });
      
      // Llamar al endpoint de logout en el backend si hay conexión
      if (token && networkService.isOnline()) {
        await authService.logout();
      }
    } catch (error) {
      console.error('⚠️ [AUTH] Error llamando al endpoint de logout:', error);
      // Continuar con el logout local aunque falle el endpoint
    } finally {
      // 1. Limpiar localStorage
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // 2. Limpiar estados
      setToken(null);
      setUser(null);
      
      console.log('✅ [AUTH] Logout completado');
    }
  };

  const value = {
    user,
    token,
    login,
    register,
    verifyCode,
    logout,
    isAuthenticated: !!token,
    loading,
    isOnline: networkStatus,
    isAdmin: user?.rol === 'administrador',
    isCitizen: user?.rol === 'ciudadano'
  };

  console.log('🔄 [AUTH] Estado actual del contexto:', {
    isAuthenticated: !!token,
    user: user ? { id: user.id, email: user.email, rol: user.rol } : null,
    loading: loading,
    isOnline: networkStatus,
    isAdmin: user?.rol === 'administrador',
    isCitizen: user?.rol === 'ciudadano'
  });

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};