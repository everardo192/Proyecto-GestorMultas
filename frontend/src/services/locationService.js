// Servicio para autocompletar ubicación basado en coordenadas
export const locationService = {
  // Obtener ubicación actual del usuario
  getCurrentLocation: () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('La geolocalización no es soportada por este navegador'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          reject(new Error(`Error obteniendo ubicación: ${error.message}`));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    });
  },

  // Obtener dirección a partir de coordenadas (usando Nominatim de OpenStreetMap)
  getAddressFromCoords: async (latitude, longitude) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1&accept-language=es`
      );
      
      if (!response.ok) {
        throw new Error('Error al obtener la dirección');
      }
      
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      const address = data.address;
      
      return {
        calle: address.road || address.pedestrian || address.footway || '',
        colonia: address.suburb || address.neighbourhood || address.quarter || '',
        municipio: address.city || address.town || address.village || address.municipality || '',
        estado: address.state || '',
        codigoPostal: address.postcode || '',
        direccionCompleta: data.display_name || ''
      };
    } catch (error) {
      console.error('Error obteniendo dirección:', error);
      throw error;
    }
  },

  // Autocompletar ubicación automáticamente
  autoCompleteLocation: async () => {
    try {
      // Obtener ubicación actual
      const location = await locationService.getCurrentLocation();
      
      // Obtener dirección
      const address = await locationService.getAddressFromCoords(
        location.latitude, 
        location.longitude
      );
      
      return address;
    } catch (error) {
      console.error('Error en autocompletado de ubicación:', error);
      
      // Fallback: intentar con IP
      try {
        const fallbackAddress = await locationService.getLocationByIP();
        return fallbackAddress;
      } catch (ipError) {
        throw new Error('No se pudo determinar la ubicación automáticamente');
      }
    }
  },

  // Fallback: obtener ubicación aproximada por IP
  getLocationByIP: async () => {
    try {
      const response = await fetch('https://ipapi.co/json/');
      const data = await response.json();
      
      return {
        calle: '',
        colonia: '',
        municipio: data.city || '',
        estado: data.region || '',
        codigoPostal: data.postal || '',
        direccionCompleta: `${data.city}, ${data.region}, ${data.country_name}` 
      };
    } catch (error) {
      throw new Error('No se pudo obtener ubicación por IP');
    }
  }
};