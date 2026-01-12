import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

class FileUploadService {
  // Subir archivos al crear una multa
  static async createFineWithImages(fineData, files) {
    try {
      console.log('📤 [FILE_UPLOAD] Preparando datos para crear multa con archivos...');

      const formData = new FormData();

      // Agregar datos de la multa
      Object.keys(fineData).forEach(key => {
        if (fineData[key] !== null && fineData[key] !== undefined) {
          formData.append(key, fineData[key]);
        }
      });

      // Agregar archivos si existen
      if (files) {
        if (files.foto_placa && files.foto_placa[0]) {
          formData.append('foto_placa', files.foto_placa[0]);
          console.log('🖼️ [FILE_UPLOAD] Foto de placa agregada:', files.foto_placa[0].name);
        }
        
        if (files.foto_licencia && files.foto_licencia[0]) {
          formData.append('foto_licencia', files.foto_licencia[0]);
          console.log('🖼️ [FILE_UPLOAD] Foto de licencia agregada:', files.foto_licencia[0].name);
        }
      }

      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_URL}/fines`, formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        },
        timeout: 30000
      });

      console.log('✅ [FILE_UPLOAD] Multa creada exitosamente con archivos');
      return response.data;

    } catch (error) {
      console.error('❌ [FILE_UPLOAD] Error creando multa con archivos:', error);
      throw error;
    }
  }

  // Obtener URLs de imágenes de una multa
  static async getFineImages(fineId) {
    try {
      console.log('🖼️ [FILE_UPLOAD] Solicitando imágenes de multa:', fineId);
      
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/fines/${fineId}/images`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('✅ [FILE_UPLOAD] URLs de imágenes obtenidas exitosamente');
      return response.data;

    } catch (error) {
      console.error('❌ [FILE_UPLOAD] Error obteniendo imágenes:', error);
      throw error;
    }
  }

  // Obtener URL completa de una imagen
  static getImageUrl(filename) {
    if (!filename) return null;
    return `${API_URL.replace('/api', '')}/uploads/images/${filename}`;
  }

  // Validar archivo
  static validateFile(file, maxSize = 10 * 1024 * 1024) {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    
    if (!allowedTypes.includes(file.type)) {
      throw new Error('Tipo de archivo no permitido. Solo se permiten imágenes JPEG, JPG, PNG, GIF y WEBP.');
    }
    
    if (file.size > maxSize) {
      throw new Error(`El archivo es demasiado grande. Tamaño máximo permitido: ${maxSize / 1024 / 1024}MB.`);
    }
    
    return true;
  }

  // Previsualizar imagen
  static previewImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        resolve(e.target.result);
      };
      
      reader.onerror = (error) => {
        reject(error);
      };
      
      reader.readAsDataURL(file);
    });
  }
}

export default FileUploadService;