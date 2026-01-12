import React, { useState, useEffect } from 'react';
import { networkService } from '../services/networkService';

const NetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(true);
  const [showNotification, setShowNotification] = useState(false);

  useEffect(() => {
    const removeListener = networkService.addListener((online) => {
      setIsOnline(online);
      setShowNotification(true);
      
      // Ocultar notificación después de 3 segundos
      setTimeout(() => {
        setShowNotification(false);
      }, 3000);
    });

    return removeListener;
  }, []);

  if (!showNotification) return null;

  return (
    <div className={`network-notification ${isOnline ? 'online' : 'offline'}`}>
      {isOnline ? '✅ Conexión restaurada' : '❌ Sin conexión a internet'}
    </div>
  );
};

export default NetworkStatus;