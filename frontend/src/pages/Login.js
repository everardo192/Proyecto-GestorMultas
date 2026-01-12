import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

/**
 * Componente de Login Mejorado
 * Incluye validación, manejo de errores mejorado y mensajes específicos
 */
const Login = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    rememberMe: false
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  /**
   * Capturar mensajes desde state (por ejemplo, desde registro exitoso)
   */
  useEffect(() => {
    console.log('📍 Location state:', location.state);

    if (location.state?.message) {
      console.log('✅ Mensaje del state:', location.state.message);
      setMessage(location.state.message);
      
      // Limpiar el state del historial de navegación después de mostrarlo
      const timer = setTimeout(() => {
        window.history.replaceState({}, document.title);
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [location]);

  /**
   * Auto-ocultar mensajes de éxito después de 5 segundos
   */
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage('');
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [message]);

  /**
   * Manejar cambios en los inputs del formulario
   */
  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({
      ...formData,
      [e.target.name]: value
    });
    
    // Limpiar error del campo cuando el usuario empiece a escribir
    if (errors[e.target.name]) {
      setErrors({
        ...errors,
        [e.target.name]: ''
      });
    }
  };

  /**
   * Validar formulario antes de enviar
   */
  const validateForm = () => {
    const newErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = 'El nombre de usuario es requerido';
    } else if (formData.username.length < 3) {
      newErrors.username = 'El nombre de usuario debe tener al menos 3 caracteres';
    }

    if (!formData.password) {
      newErrors.password = 'La contraseña es requerida';
    } else if (formData.password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
    }

    return newErrors;
  };

  /**
   * Obtener mensaje de error específico según el tipo de error
   */
  const getErrorMessage = (error) => {
    // Error de red o servidor no disponible
    if (error.message.includes('localhost:5000') || error.message.includes('ECONNREFUSED')) {
      return {
        title: '🔌 Servidor no disponible',
        details: [
          'Verifica que el servidor backend esté ejecutándose:',
          '1. Abre una terminal en la carpeta backend',
          '2. Ejecuta: npm run dev',
          '3. Espera a que muestre "🚀 Servidor corriendo en puerto 5000"'
        ]
      };
    }
    
    // Error de conexión a internet
    if (error.message.includes('Network Error') || error.message.includes('conexión a internet')) {
      return {
        title: '🌐 Problema de conexión',
        details: [
          'Verifica tu conexión a internet',
          'Asegúrate de que el servidor esté ejecutándose',
          'Revisa tu firewall o antivirus'
        ]
      };
    }
    
    // Error de credenciales inválidas
    if (error.response?.status === 401 || error.message.includes('credenciales')) {
      return {
        title: '❌ Credenciales incorrectas',
        details: [
          'Usuario o contraseña incorrectos',
          'Verifica que tus datos sean correctos',
          '¿Olvidaste tu contraseña?'
        ]
      };
    }
    
    // Error de cuenta no verificada
    if (error.response?.status === 403 || error.message.includes('verificada')) {
      return {
        title: '⚠️ Cuenta no verificada',
        details: [
          'Tu cuenta aún no ha sido verificada',
          'Revisa tu correo electrónico',
          'Ingresa el código de verificación'
        ]
      };
    }
    
    // Error de cuenta bloqueada
    if (error.message.includes('bloqueada') || error.message.includes('suspendida')) {
      return {
        title: '🚫 Cuenta bloqueada',
        details: [
          'Tu cuenta ha sido bloqueada',
          'Contacta al administrador del sistema',
          'Email: soporte@sistema.com'
        ]
      };
    }

    // Error genérico
    return {
      title: '❌ Error en el inicio de sesión',
      details: [
        error.response?.data?.error || error.message || 'Ocurrió un error inesperado',
        'Por favor, intenta nuevamente'
      ]
    };
  };

  /**
   * Manejar envío del formulario
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(''); // Limpiar mensaje anterior
    setErrors({}); // Limpiar errores anteriores

    // Validación del formulario
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      setLoading(false);
      return;
    }

    try {
      console.log('🔄 Enviando credenciales...');
      const result = await login(formData.username, formData.password);
      
      console.log('📊 Resultado del login:', result);
      
      if (result.requiresVerification) {
        console.log('➡️ Redirigiendo a verificación...');
        navigate('/verification', { 
          state: { user: result.user } 
        });
      } else {
        console.log('✅ Login exitoso - Redirigiendo a dashboard...');
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('❌ Error en login:', error);
      
      // Obtener mensaje de error específico
      const errorInfo = getErrorMessage(error);
      
      setErrors({ 
        submit: errorInfo
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Manejar funcionalidad de "Olvidé mi contraseña"
   */
  const handleForgotPassword = (e) => {
    e.preventDefault();
    console.log('🔐 Navegando a recuperación de contraseña...');
    navigate('/forgot-password');
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        {/* Header con avatar e interruptor de tema */}
        <div className="auth-header">
          <div className="auth-avatar-container">
            <img 
              src="https://cdn-icons-png.flaticon.com/512/3135/3135768.png" 
              alt="User Avatar" 
              className="auth-avatar"
            />
          </div>
          
          {/* Interruptor en páginas de auth */}
          <div className="auth-theme-toggle">
            <ThemeToggle />
          </div>
        </div>

        <h2>Iniciar Sesión</h2>
        
        {/* Mensaje de éxito (por ejemplo, desde registro) */}
        {message && (
          <div className="success-message">
            ✅ {message}
          </div>
        )}

        {/* Mensaje de error detallado */}
        {errors.submit && (
          <div className="error-message">
            <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>
              {errors.submit.title}
            </div>
            {errors.submit.details && (
              <ul style={{ 
                margin: '8px 0 0 0', 
                paddingLeft: '20px', 
                fontSize: '13px',
                lineHeight: '1.6' 
              }}>
                {errors.submit.details.map((detail, index) => (
                  <li key={index}>{detail}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Nombre de Usuario</label>
            <input
              id="username"
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className={errors.username ? 'error' : ''}
              placeholder="Ingresa tu nombre de usuario"
              autoComplete="username"
              disabled={loading}
            />
            {errors.username && (
              <span className="field-error">{errors.username}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className={errors.password ? 'error' : ''}
              placeholder="Ingresa tu contraseña"
              autoComplete="current-password"
              disabled={loading}
            />
            {errors.password && (
              <span className="field-error">{errors.password}</span>
            )}
          </div>

          <div className="remember-forgot">
            <label className="remember-me">
              <input
                type="checkbox"
                name="rememberMe"
                checked={formData.rememberMe}
                onChange={handleChange}
                disabled={loading}
              />
              Recordarme
            </label>
            <button 
              type="button" 
              className="forgot-password"
              onClick={handleForgotPassword}
              disabled={loading}
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="btn-primary"
          >
            {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
          </button>
        </form>

        <p className="auth-link">
          ¿No tienes cuenta? <Link to="/register">Regístrate aquí</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;