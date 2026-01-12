import React from 'react';
import { useNavigate } from 'react-router-dom';

const PaymentCancel = () => {
  const navigate = useNavigate();

  React.useEffect(() => {
    // Limpiar localStorage
    localStorage.removeItem('current_fine_id');
  }, []);

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="payment-cancel">
          <div className="cancel-icon">❌</div>
          <h2>Pago Cancelado</h2>
          <p>Has cancelado el proceso de pago. Tu multa permanece pendiente.</p>
          <p>Puedes intentar pagarla nuevamente cuando lo desees.</p>
          
          <div className="cancel-actions">
            <button onClick={() => navigate('/dashboard')} className="btn-primary">
              Volver a Mis Multas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentCancel;