import React, { useState, useEffect } from 'react';
import FileUploadService from '../services/fileUploadService';

const ImageGallery = ({ fineId }) => {
  const [images, setImages] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (fineId) {
      loadImages();
    }
  }, [fineId]);

  const loadImages = async () => {
    try {
      setLoading(true);
      setError('');
      
      console.log('🖼️ [IMAGE_GALLERY] Cargando imágenes para multa:', fineId);
      const imageData = await FileUploadService.getFineImages(fineId);
      
      console.log('✅ [IMAGE_GALLERY] URLs de imágenes cargadas:', imageData);
      setImages(imageData);
      
    } catch (error) {
      console.error('❌ [IMAGE_GALLERY] Error cargando imágenes:', error);
      setError('No se pudieron cargar las imágenes');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '20px' }}>
        <div>🔄 Cargando imágenes...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ 
        textAlign: 'center', 
        padding: '20px',
        color: '#f44336'
      }}>
        ⚠️ {error}
      </div>
    );
  }

  if (!images.foto_placa && !images.foto_licencia) {
    return (
      <div style={{ 
        textAlign: 'center', 
        padding: '20px',
        color: '#666',
        fontStyle: 'italic'
      }}>
        No hay imágenes disponibles para esta multa
      </div>
    );
  }

  return (
    <div className="image-gallery" style={{
      padding: '20px'
    }}>
      <h4 style={{ 
        marginBottom: '20px',
        color: '#2196F3',
        borderBottom: '2px solid #2196F3',
        paddingBottom: '10px'
      }}>
        📷 Evidencia Fotográfica
      </h4>

      <div className="images-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '20px'
      }}>
        {images.foto_placa && (
          <div className="image-card" style={{
            border: '1px solid #ddd',
            borderRadius: '8px',
            overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
          }}>
            <div className="image-header" style={{
              backgroundColor: '#2196F3',
              color: 'white',
              padding: '10px',
              textAlign: 'center',
              fontWeight: '600'
            }}>
              🚗 Foto de la Placa
            </div>
            <div className="image-container" style={{
              padding: '10px',
              textAlign: 'center'
            }}>
              <img 
                src={images.foto_placa} 
                alt="Foto de la placa del vehículo"
                style={{
                  maxWidth: '100%',
                  maxHeight: '300px',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
                onClick={() => window.open(images.foto_placa, '_blank')}
              />
              <div style={{ 
                marginTop: '10px',
                fontSize: '12px',
                color: '#666'
              }}>
                📁 {images.foto_placa_filename}
              </div>
            </div>
          </div>
        )}

        {images.foto_licencia && (
          <div className="image-card" style={{
            border: '1px solid #ddd',
            borderRadius: '8px',
            overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
          }}>
            <div className="image-header" style={{
              backgroundColor: '#4CAF50',
              color: 'white',
              padding: '10px',
              textAlign: 'center',
              fontWeight: '600'
            }}>
              🪪 Foto de la Licencia
            </div>
            <div className="image-container" style={{
              padding: '10px',
              textAlign: 'center'
            }}>
              <img 
                src={images.foto_licencia} 
                alt="Foto de la licencia de conducir"
                style={{
                  maxWidth: '100%',
                  maxHeight: '300px',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
                onClick={() => window.open(images.foto_licencia, '_blank')}
              />
              <div style={{ 
                marginTop: '10px',
                fontSize: '12px',
                color: '#666'
              }}>
                📁 {images.foto_licencia_filename}
              </div>
            </div>
          </div>
        )}
      </div>

      <div style={{ 
        marginTop: '15px',
        fontSize: '12px',
        color: '#666',
        textAlign: 'center'
      }}>
        Haz clic en las imágenes para verlas en tamaño completo
      </div>
    </div>
  );
};

export default ImageGallery;