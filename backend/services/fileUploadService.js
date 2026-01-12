const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configuración de almacenamiento para imágenes
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/images/';
    
    // Crear directorio si no existe
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generar nombre único para el archivo
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const fileExtension = path.extname(file.originalname);
    const fileName = file.fieldname + '-' + uniqueSuffix + fileExtension;
    
    console.log('📁 Guardando archivo:', fileName);
    cb(null, fileName);
  }
});

// Filtro para validar tipos de archivo
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Tipo de archivo no permitido. Solo se permiten imágenes JPEG, JPG, PNG, GIF y WEBP.'), false);
  }
};

// Configuración de multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // Límite de 10MB por archivo
  }
});

// Middleware para subir múltiples archivos
const uploadMultiple = upload.fields([
  { name: 'foto_placa', maxCount: 1 },
  { name: 'foto_licencia', maxCount: 1 }
]);

// Función para guardar información de archivos en la base de datos
const processUploadedFiles = (files) => {
  const fileInfo = {};
  
  if (files) {
    if (files.foto_placa && files.foto_placa[0]) {
      fileInfo.foto_placa = files.foto_placa[0].filename;
      console.log('✅ Foto de placa procesada:', fileInfo.foto_placa);
    }
    
    if (files.foto_licencia && files.foto_licencia[0]) {
      fileInfo.foto_licencia = files.foto_licencia[0].filename;
      console.log('✅ Foto de licencia procesada:', fileInfo.foto_licencia);
    }
  }
  
  return fileInfo;
};

// Función para obtener la URL pública de una imagen
const getImageUrl = (filename) => {
  if (!filename) return null;
  return `/uploads/images/${filename}`;
};

// Función para eliminar archivos físicos
const deleteImageFile = (filename) => {
  if (!filename) return;
  
  const filePath = path.join('uploads/images', filename);
  
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log('🗑️ Archivo eliminado:', filename);
    }
  } catch (error) {
    console.error('❌ Error eliminando archivo:', error);
  }
};

// Función para limpiar archivos temporales en caso de error
const cleanupFiles = (files) => {
  if (!files) return;
  
  Object.values(files).forEach(fileArray => {
    fileArray.forEach(file => {
      deleteImageFile(file.filename);
    });
  });
};

module.exports = {
  uploadMultiple,
  processUploadedFiles,
  getImageUrl,
  deleteImageFile,
  cleanupFiles
};