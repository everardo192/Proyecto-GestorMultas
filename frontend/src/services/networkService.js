class NetworkService {
  constructor() {
    this.online = navigator.onLine;
    this.listeners = [];
    this.checkInProgress = false;
    
    this.init();
  }

  init() {
    window.addEventListener('online', this.handleOnline.bind(this));
    window.addEventListener('offline', this.handleOffline.bind(this));
    
    // Verificar conexión inicial
    this.checkConnection().then(online => {
      if (online !== this.online) {
        this.online = online;
        this.notifyListeners();
      }
    });
  }

  handleOnline() {
    console.log('🌐 Conexión a internet restaurada (evento del navegador)');
    this.online = true;
    this.notifyListeners();
    
    // Verificar conexión real después del evento
    setTimeout(() => {
      this.checkConnection().then(online => {
        if (!online) {
          console.log('⚠️ Evento online pero sin conexión real');
          this.online = false;
          this.notifyListeners();
        }
      });
    }, 1000);
  }

  handleOffline() {
    console.log('📴 Sin conexión a internet (evento del navegador)');
    this.online = false;
    this.notifyListeners();
  }

  addListener(callback) {
    this.listeners.push(callback);
    // Ejecutar callback inmediatamente con el estado actual
    callback(this.online);
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  notifyListeners() {
    this.listeners.forEach(callback => callback(this.online));
  }

  isOnline() {
    return this.online;
  }

  // Verificar conexión con múltiples métodos
  async checkConnection() {
    if (this.checkInProgress) {
      return this.online;
    }

    this.checkInProgress = true;
    
    try {
      // Método 1: Usar navigator.onLine (más rápido)
      if (!navigator.onLine) {
        console.log('🔍 Check conexión: navigator.onLine = false');
        return false;
      }

      // Método 2: Intentar hacer fetch a un endpoint conocido
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      try {
        const response = await fetch('/api/health', {
          method: 'GET',
          headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        const isOnline = response.ok;
        console.log(`🔍 Check conexión: API health = ${isOnline}`);
        return isOnline;
      } catch (fetchError) {
        clearTimeout(timeoutId);
        
        // Método 3: Intentar hacer ping a Google (fallback)
        try {
          const googleResponse = await fetch('https://www.google.com/favicon.ico', {
            method: 'HEAD',
            mode: 'no-cors',
            cache: 'no-cache'
          });
          console.log('🔍 Check conexión: Google ping = true');
          return true;
        } catch (googleError) {
          console.log('🔍 Check conexión: Todos los métodos fallaron = false');
          return false;
        }
      }
    } catch (error) {
      console.log('🔍 Check conexión: Error = false', error.message);
      return false;
    } finally {
      this.checkInProgress = false;
    }
  }

  // Esperar hasta que haya conexión
  async waitForConnection(timeout = 15000) {
    if (await this.checkConnection()) {
      return true;
    }

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        this.removeListener(checkOnline);
        reject(new Error('Timeout esperando por conexión'));
      }, timeout);

      const checkOnline = async (online) => {
        if (online) {
          // Verificar conexión real
          const reallyOnline = await this.checkConnection();
          if (reallyOnline) {
            clearTimeout(timeoutId);
            this.removeListener(checkOnline);
            resolve(true);
          }
        }
      };

      this.addListener(checkOnline);
    });
  }

  removeListener(callback) {
    this.listeners = this.listeners.filter(listener => listener !== callback);
  }

  destroy() {
    window.removeEventListener('online', this.handleOnline);
    window.removeEventListener('offline', this.handleOffline);
    this.listeners = [];
  }
}

// Singleton
export const networkService = new NetworkService();
export default networkService;