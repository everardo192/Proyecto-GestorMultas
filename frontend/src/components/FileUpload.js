import React, { useState, useRef } from 'react';
import FileUploadService from '../services/fileUploadService';

const FileUpload = ({ 
  onFilesChange, 
  initialFiles = {},
  maxSize = 10, // MB
  allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
}) => {
  const [files, setFiles] = useState(initialFiles);
  const [previews, setPreviews] = useState({});
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);

  const placaInputRef = useRef(null);
  const licenciaInputRef = useRef(null);

  // Manejar selección de archivos
  const handleFileSelect = async (event, fieldName) => {
    const selectedFile = event.target.files[0];
    
    if (!selectedFile) return;

    try {
      console.log(`🖼️ [FILE_UPLOAD] Validando archivo para ${fieldName}:`, {
        name: selectedFile.name,
        type: selectedFile.type,
        size: selectedFile.size
      });

      // Validar archivo
      FileUploadService.validateFile(selectedFile, maxSize * 1024 * 1024);

      // Limpiar error anterior
      setErrors(prev => ({ ...prev, [fieldName]: '' }));

      // Previsualizar imagen
      const preview = await FileUploadService.previewImage(selectedFile);
      
      // Actualizar estado
      const newFiles = { 
        ...files, 
        [fieldName]: [selectedFile] 
      };
      
      const newPreviews = {
        ...previews,
        [fieldName]: preview
      };

      setFiles(newFiles);
      setPreviews(newPreviews);

      console.log(`✅ [FILE_UPLOAD] Archivo ${fieldName} procesado exitosamente`);

      // Notificar al componente padre
      if (onFilesChange) {
        onFilesChange(newFiles);
      }

    } catch (error) {
      console.error(`❌ [FILE_UPLOAD] Error procesando archivo ${fieldName}:`, error);
      setErrors(prev => ({ ...prev, [fieldName]: error.message }));
      
      // Limpiar input
      event.target.value = '';
    }
  };

  // Eliminar archivo
  const handleRemoveFile = (fieldName) => {
    console.log(`🗑️ [FILE_UPLOAD] Eliminando archivo: ${fieldName}`);
    
    const newFiles = { ...files };
    const newPreviews = { ...previews };
    const newErrors = { ...errors };

    delete newFiles[fieldName];
    delete newPreviews[fieldName];
    delete newErrors[fieldName];

    setFiles(newFiles);
    setPreviews(newPreviews);
    setErrors(newErrors);

    // Limpiar input
    if (fieldName === 'foto_placa' && placaInputRef.current) {
      placaInputRef.current.value = '';
    }
    if (fieldName === 'foto_licencia' && licenciaInputRef.current) {
      licenciaInputRef.current.value = '';
    }

    // Notificar al componente padre
    if (onFilesChange) {
      onFilesChange(newFiles);
    }
  };

  // Renderizar campo de subida de archivo
  const renderFileField = (fieldName, label, description) => {
    const hasFile = files[fieldName] && files[fieldName][0];
    const hasPreview = previews[fieldName];
    const error = errors[fieldName];

    return (
      <div className="file-upload-field" style={{
        marginBottom: '20px',
        padding: '15px',
        border: `2px dashed ${error ? '#f44336' : hasFile ? '#4CAF50' : '#ccc'}`,
        borderRadius: '8px',
        backgroundColor: hasFile ? '#f8fff8' : '#fafafa',
        transition: 'all 0.3s ease'
      }}>
        <label style={{
          display: 'block',
          marginBottom: '10px',
          fontWeight: '600',
          color: '#333'
        }}>
          {label} {!hasFile && <span style={{ color: '#666', fontSize: '12px' }}>(Opcional)</span>}
        </label>

        {description && (
          <p style={{
            fontSize: '12px',
            color: '#666',
            marginBottom: '10px',
            fontStyle: 'italic'
          }}>
            {description}
          </p>
        )}

        {!hasFile ? (
          <div>
            <input
              ref={fieldName === 'foto_placa' ? placaInputRef : licenciaInputRef}
              type="file"
              accept={allowedTypes.join(',')}
              onChange={(e) => handleFileSelect(e, fieldName)}
              style={{ display: 'none' }}
              id={`file-${fieldName}`}
            />
            <label
              htmlFor={`file-${fieldName}`}
              style={{
                display: 'inline-block',
                padding: '10px 20px',
                backgroundColor: '#2196F3',
                color: 'white',
                borderRadius: '4px',
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'background-color 0.3s'
              }}
              onMouseEnter={(e) => e.target.style.backgroundColor = '#1976D2'}
              onMouseLeave={(e) => e.target.style.backgroundColor = '#2196F3'}
            >
              📁 Seleccionar Archivo
            </label>
            <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
              Formatos: {allowedTypes.map(type => type.split('/')[1]).join(', ')} • Máx: {maxSize}MB
            </div>
          </div>
        ) : (
          <div className="file-preview" style={{
            display: 'flex',
            alignItems: 'center',
            gap: '15px'
          }}>
            {hasPreview && (
              <div className="preview-image" style={{
                width: '100px',
                height: '80px',
                borderRadius: '4px',
                overflow: 'hidden',
                border: '2px solid #4CAF50'
              }}>
                <img 
                  src={previews[fieldName]} 
                  alt={`Preview ${label}`}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                />
              </div>
            )}
            
            <div className="file-info" style={{ flex: 1 }}>
              <div style={{ fontWeight: '600', color: '#4CAF50' }}>
                ✅ {files[fieldName][0].name}
              </div>
              <div style={{ fontSize: '12px', color: '#666' }}>
                Tamaño: {(files[fieldName][0].size / 1024 / 1024).toFixed(2)} MB
              </div>
            </div>
            
            <button
              type="button"
              onClick={() => handleRemoveFile(fieldName)}
              style={{
                padding: '8px 12px',
                backgroundColor: '#f44336',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
              onMouseEnter={(e) => e.target.style.backgroundColor = '#d32f2f'}
              onMouseLeave={(e) => e.target.style.backgroundColor = '#f44336'}
            >
              🗑️ Eliminar
            </button>
          </div>
        )}

        {error && (
          <div style={{
            color: '#f44336',
            fontSize: '12px',
            marginTop: '5px',
            padding: '5px',
            backgroundColor: '#ffebee',
            borderRadius: '4px'
          }}>
            ⚠️ {error}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="file-upload-container">
      <h4 style={{ 
        color: '#2196F3', 
        marginBottom: '20px',
        borderBottom: '2px solid #2196F3',
        paddingBottom: '10px'
      }}>
        📷 Evidencia Fotográfica
      </h4>

      {renderFileField(
        'foto_placa', 
        'Foto de la Placa del Vehículo',
        'Foto clara que muestre la placa del vehículo involucrado en la infracción'
      )}

      {renderFileField(
        'foto_licencia', 
        'Foto de la Licencia de Conducir',
        'Foto clara de la licencia de conducir del infractor'
      )}

      {/* Resumen de archivos seleccionados */}
      {(files.foto_placa || files.foto_licencia) && (
        <div style={{
          padding: '15px',
          backgroundColor: '#e3f2fd',
          borderRadius: '8px',
          marginTop: '15px'
        }}>
          <h5 style={{ margin: '0 0 10px 0', color: '#1976D2' }}>
            📋 Archivos Listos para Subir:
          </h5>
          <ul style={{ margin: 0, paddingLeft: '20px' }}>
            {files.foto_placa && (
              <li style={{ color: '#4CAF50' }}>
                ✅ Foto de placa: {files.foto_placa[0].name}
              </li>
            )}
            {files.foto_licencia && (
              <li style={{ color: '#4CAF50' }}>
                ✅ Foto de licencia: {files.foto_licencia[0].name}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default FileUpload;