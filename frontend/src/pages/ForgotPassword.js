import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { passwordResetService } from '../services/passwordResetService';

const ForgotPassword = () => {
  const [step, setStep] = useState(1); // 1: email, 2: código, 3: nueva contraseña
  const [formData, setFormData] = useState({
    email: '',
    code: ['', '', '', '', '', ''],
    newPassword: '',
    confirmPassword: ''
  });
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [timeLeft, setTimeLeft] = useState(120); // 2 minutos
  const navigate = useNavigate();
  const inputRefs = React.useRef([]);

  // Contador regresivo
  React.useEffect(() => {
    if (step === 2 && timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft, step]);

  // Focus en primer input de código
  React.useEffect(() => {
    if (step === 2 && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [step]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    if (!formData.email.trim()) {
      setErrors({ email: 'El email es requerido' });
      setLoading(false);
      return;
    }

    try {
      const response = await passwordResetService.requestReset(formData.email);
      setUserId(response.data.userId);
      setStep(2);
      setTimeLeft(120);
    } catch (error) {
      setErrors({ 
        submit: error.response?.data?.error || 'Error al enviar el código' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCodeChange = (element, index) => {
    if (isNaN(element.value)) return false;

    const newCode = [...formData.code];
    newCode[index] = element.value;
    setFormData({ ...formData, code: newCode });

    // Auto-focus al siguiente input
    if (element.value !== '' && index < 5) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace') {
      if (!e.target.value && index > 0) {
        const newCode = [...formData.code];
        newCode[index - 1] = '';
        setFormData({ ...formData, code: newCode });
        inputRefs.current[index - 1].focus();
      }
    }
  };

  const handleVerifyAndReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    const verificationCode = formData.code.join('');

    if (verificationCode.length !== 6) {
      setErrors({ code: 'Ingresa el código completo' });
      setLoading(false);
      return;
    }

    if (!formData.newPassword || formData.newPassword.length < 6) {
      setErrors({ newPassword: 'La contraseña debe tener al menos 6 caracteres' });
      setLoading(false);
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setErrors({ confirmPassword: 'Las contraseñas no coinciden' });
      setLoading(false);
      return;
    }

    try {
      await passwordResetService.verifyAndReset(
        userId,
        verificationCode,
        formData.newPassword,
        formData.confirmPassword
      );

      navigate('/login', {
        state: { message: '¡Contraseña restablecida exitosamente! Inicia sesión con tu nueva contraseña.' }
      });
    } catch (error) {
      setErrors({ 
        submit: error.response?.data?.error || 'Error al restablecer la contraseña' 
      });
      setFormData({ ...formData, code: ['', '', '', '', '', ''] });
      if (inputRefs.current[0]) {
        inputRefs.current[0].focus();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-avatar-container">
          <img 
            src="https://cdn-icons-png.flaticon.com/512/3135/3135768.png" 
            alt="User Avatar" 
            className="auth-avatar"
          />
        </div>

        {step === 1 && (
          <>
            <h2>Recuperar Contraseña</h2>
            <p style={{ 
              textAlign: 'center', 
              color: 'var(--text-tertiary)', 
              marginBottom: '25px' 
            }}>
              Ingresa tu correo electrónico y te enviaremos un código de verificación
            </p>

            {errors.submit && (
              <div className="error-message">{errors.submit}</div>
            )}

            <form onSubmit={handleEmailSubmit}>
              <div className="form-group">
                <label>Correo Electrónico</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={errors.email ? 'error' : ''}
                  placeholder="tucorreo@ejemplo.com"
                  disabled={loading}
                />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>

              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? 'Enviando código...' : 'Enviar Código de Verificación'}
              </button>
            </form>

            <p className="auth-link">
              ¿Recordaste tu contraseña? <a href="/login">Inicia sesión</a>
            </p>
          </>
        )}

        {step === 2 && (
          <>
            <h2>Verificación y Nueva Contraseña</h2>
            <div className="verification-message">
              Ingresa el código enviado a<br />
              <strong>{formData.email}</strong>
            </div>

            <div className="countdown-container">
              <div className="countdown-timer">
                Tiempo restante: <span className={timeLeft < 30 ? 'time-warning' : ''}>
                  {formatTime(timeLeft)}
                </span>
              </div>
            </div>

            {errors.submit && (
              <div className="error-message">{errors.submit}</div>
            )}

            <form onSubmit={handleVerifyAndReset}>
              <div className="code-inputs">
                {formData.code.map((digit, index) => (
                  <input
                    key={index}
                    ref={el => inputRefs.current[index] = el}
                    type="text"
                    maxLength="1"
                    value={digit}
                    onChange={(e) => handleCodeChange(e.target, index)}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    className="code-input"
                    disabled={loading || timeLeft === 0}
                    autoComplete="off"
                    inputMode="numeric"
                  />
                ))}
              </div>
              {errors.code && <span className="field-error" style={{ textAlign: 'center', display: 'block', marginBottom: '15px' }}>{errors.code}</span>}

              <div className="form-group">
                <label>Nueva Contraseña</label>
                <input
                  type="password"
                  value={formData.newPassword}
                  onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                  className={errors.newPassword ? 'error' : ''}
                  placeholder="Mínimo 6 caracteres"
                  disabled={loading || timeLeft === 0}
                />
                {errors.newPassword && <span className="field-error">{errors.newPassword}</span>}
              </div>

              <div className="form-group">
                <label>Confirmar Contraseña</label>
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className={errors.confirmPassword ? 'error' : ''}
                  placeholder="Confirma tu contraseña"
                  disabled={loading || timeLeft === 0}
                />
                {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}
              </div>

              <button 
                type="submit" 
                disabled={loading || timeLeft === 0}
                className="btn-primary"
              >
                {loading ? 'Restableciendo...' : 'Restablecer Contraseña'}
              </button>
            </form>

            {timeLeft === 0 && (
              <div className="time-expired-message">
                <p>El código ha expirado. Por favor, solicita uno nuevo.</p>
                <button 
                  onClick={() => {
                    setStep(1);
                    setFormData({ email: formData.email, code: ['', '', '', '', '', ''], newPassword: '', confirmPassword: '' });
                    setTimeLeft(120);
                  }}
                  className="btn-secondary"
                  style={{width: '100%', marginTop: '10px'}}
                >
                  Solicitar Nuevo Código
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;