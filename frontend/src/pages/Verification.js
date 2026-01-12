import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { networkService } from '../services/networkService';

const Verification = () => {
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState(120); // 2 minutos en segundos
  const [isOnline, setIsOnline] = useState(true);
  const [debugCode, setDebugCode] = useState('');
  const { verifyCode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const inputRefs = useRef([]);

  const user = location.state?.user;

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    // Configurar listener de conexión
    const removeListener = networkService.addListener(setIsOnline);
    
    // Verificar estado inicial de conexión
    setIsOnline(networkService.isOnline());

    // Contador regresivo
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => {
        clearTimeout(timer);
        removeListener();
      };
    } else {
      removeListener();
    }
  }, [timeLeft, user, navigate]);

  // Focus en el primer input al cargar
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  // Mostrar información de debug en consola
  useEffect(() => {
    if (user) {
      console.log('🔐 MODO DEBUG - VERIFICACIÓN 2FA:');
      console.log('================================');
      console.log('💡 Para desarrollo/pruebas:');
      console.log(`👤 Usuario ID: ${user.id}`);
      console.log(`📧 Email: ${user.email}`);
      console.log('🔢 El código de verificación se muestra en:');
      console.log('   1. La consola del servidor backend');
      console.log('   2. El correo electrónico (si está configurado)');
      console.log('   3. Esta consola del navegador (si está disponible)');
      console.log('================================\n');
    }
  }, [user]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
  };

  const handleChange = (element, index) => {
    if (isNaN(element.value)) return false;

    const newCode = [...code];
    newCode[index] = element.value;
    setCode(newCode);

    // Auto-focus al siguiente input
    if (element.value !== '' && index < 5) {
      inputRefs.current[index + 1].focus();
    }

    // Si se completa el código, mostrar en consola para debug
    const verificationCode = newCode.join('');
    if (verificationCode.length === 6) {
      console.log('🔐 CÓDIGO INGRESADO (DEBUG):', verificationCode);
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace') {
      if (!e.target.value && index > 0) {
        // Mover al anterior si está vacío y presiona backspace
        const newCode = [...code];
        newCode[index - 1] = '';
        setCode(newCode);
        inputRefs.current[index - 1].focus();
      } else if (e.target.value) {
        // Limpiar el actual si tiene valor
        const newCode = [...code];
        newCode[index] = '';
        setCode(newCode);
      }
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1].focus();
    }

    if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const verificationCode = code.join('');
    
    if (verificationCode.length !== 6) {
      setError('Por favor ingresa el código completo de 6 dígitos');
      setLoading(false);
      return;
    }

    // Verificar conexión
    if (!isOnline) {
      setError('Sin conexión a internet. Por favor, conectate a internet para verificar el código.');
      setLoading(false);
      return;
    }

    try {
      await verifyCode(user.id, verificationCode);
      navigate('/dashboard');
    } catch (error) {
      console.error('Error en verificación:', error);
      
      if (error.isOffline) {
        setError('Error de conexión. Verifica tu conexión a internet e intenta nuevamente.');
      } else {
        setError(error.response?.data?.error || 'Código inválido o expirado');
      }
      
      // Limpiar todos los campos y focus en el primero
      setCode(['', '', '', '', '', '']);
      if (inputRefs.current[0]) {
        inputRefs.current[0].focus();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = () => {
    console.log('🔄 Función de reenvío de código - Requiere implementación en el backend');
    alert('Para reenviar el código, por favor vuelve a iniciar sesión. Esta función estará disponible pronto.');
  };

  const showDebugInfo = () => {
    console.log('🐛 INFORMACIÓN DE DEBUG:');
    console.log('=======================');
    console.log(`👤 Usuario: ${user.id} - ${user.email}`);
    console.log(`🌐 Estado de conexión: ${isOnline ? 'En línea' : 'Offline'}`);
    console.log(`⏰ Tiempo restante: ${formatTime(timeLeft)}`);
    console.log(`🔢 Código actual: ${code.join('')}`);
    console.log('=======================\n');
  };

  if (!user) {
    return (
      <div className="loading">
        <p>Redirigiendo...</p>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        {/* Avatar/Profile Image */}
        <div className="auth-avatar-container">
          <img 
            src="https://cdn-icons-png.flaticon.com/512/3135/3135768.png" 
            alt="User Avatar" 
            className="auth-avatar"
          />
        </div>

        <h2>Verificación en Dos Pasos</h2>
        
        {/* Indicador de Estado de Conexión */}
        <div className={`connection-status ${isOnline ? 'online' : 'offline'}`}>
          <span className="status-dot"></span>
          {isOnline ? 'Conectado' : 'Sin conexión'}
        </div>

        <div className="verification-message">
          Hemos enviado un código de verificación de 6 dígitos a<br />
          <strong>{user.email}</strong>
        </div>

        {/* Información de Debug para Desarrollo */}
        <div className="debug-info">
          <details>
            <summary>🔧 Información para desarrollo</summary>
            <div className="debug-content">
              <p><strong>Usuario ID:</strong> {user.id}</p>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Conexión:</strong> {isOnline ? '🌐 En línea' : '📴 Offline'}</p>
              <button 
                onClick={showDebugInfo}
                className="btn-debug"
                type="button"
              >
                Mostrar en Consola
              </button>
            </div>
          </details>
        </div>

        <div className="countdown-container">
          <div className="countdown-timer">
            Tiempo restante: <span className={timeLeft < 30 ? 'time-warning' : ''}>
              {formatTime(timeLeft)}
            </span>
          </div>
        </div>

        {error && (
          <div className="error-message">
            {error}
            {!isOnline && (
              <div className="offline-suggestion">
                💡 Verifica tu conexión a internet y intenta nuevamente.
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="code-inputs">
            {code.map((digit, index) => (
              <input
                key={index}
                ref={el => inputRefs.current[index] = el}
                type="text"
                maxLength="1"
                value={digit}
                onChange={(e) => handleChange(e.target, index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className="code-input"
                disabled={loading || !isOnline}
                autoComplete="off"
                inputMode="numeric"
              />
            ))}
          </div>

          <button 
            type="submit" 
            disabled={loading || timeLeft === 0 || !isOnline}
            className="btn-primary"
          >
            {loading ? 'Verificando...' : 
             !isOnline ? 'Sin Conexión' :
             timeLeft === 0 ? 'Tiempo agotado' : 'Verificar Código'}
          </button>
        </form>

        <div className="verification-actions">
          <button 
            onClick={handleResendCode}
            className="btn-link"
            type="button"
            disabled={!isOnline}
          >
            ↻ Reenviar código
          </button>
        </div>

        {timeLeft === 0 && (
          <div className="time-expired-message">
            <p>El código ha expirado. Por favor, vuelve a iniciar sesión.</p>
            <button 
              onClick={() => navigate('/login')}
              className="btn-secondary"
              style={{width: '100%', marginTop: '10px'}}
            >
              Volver al Login
            </button>
          </div>
        )}

        <div className="verification-help">
          <p>💡 <strong>Consejos:</strong></p>
          <p>• Revisa tu bandeja de entrada y la carpeta de spam</p>
          <p>• El código expirará en 2 minutos</p>
          <p>• Para desarrollo: El código se muestra en la consola del servidor</p>
          {!isOnline && (
            <p className="offline-warning">⚠️ Sin conexión a internet. La verificación requiere conexión.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Verification;