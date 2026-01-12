import React, { useState } from 'react';

const ReportModal = ({ isOpen, onClose, onGenerateReport, filters }) => {
    const [reportType, setReportType] = useState('pdf');
    const [dateRange, setDateRange] = useState({
        startDate: '',
        endDate: ''
    });
    const [includeDetails, setIncludeDetails] = useState(true);
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const reportFilters = {
                ...filters,
                reportType,
                dateRange: dateRange.startDate && dateRange.endDate ? dateRange : null,
                includeDetails,
                generatedAt: new Date().toISOString()
            };

            await onGenerateReport(reportType, reportFilters);
            onClose();
        } catch (error) {
            console.error('Error generando reporte:', error);
            alert('Error al generar el reporte: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        if (!loading) {
            onClose();
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal-container" style={{ maxWidth: '500px' }}>
                <div className="modal-header">
                    <h3>📊 Generar Reporte</h3>
                    <button
                        onClick={handleClose}
                        className="modal-close"
                        disabled={loading}
                    >
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="modal-content">
                        <div className="form-section">
                            <h4 className="section-title">Tipo de Reporte</h4>

                            <div className="report-type-selector">
                                <label className="report-type-option">
                                    <input
                                        type="radio"
                                        value="pdf"
                                        checked={reportType === 'pdf'}
                                        onChange={(e) => setReportType(e.target.value)}
                                        disabled={loading}
                                    />
                                    <div className="report-type-card">
                                        <div className="report-type-icon">📄</div>
                                        <div className="report-type-content">
                                            <div className="report-type-title">Reporte PDF</div>
                                            <div className="report-type-description">
                                                Documento formal con formato para impresión
                                            </div>
                                        </div>
                                    </div>
                                </label>

                                <label className="report-type-option">
                                    <input
                                        type="radio"
                                        value="excel"
                                        checked={reportType === 'excel'}
                                        onChange={(e) => setReportType(e.target.value)}
                                        disabled={loading}
                                    />
                                    <div className="report-type-card">
                                        <div className="report-type-icon">📊</div>
                                        <div className="report-type-content">
                                            <div className="report-type-title">Exportar Excel</div>
                                            <div className="report-type-description">
                                                Datos en formato tabular para análisis
                                            </div>
                                        </div>
                                    </div>
                                </label>
                            </div>
                        </div>

                        <div className="form-section">
                            <h4 className="section-title">Opciones del Reporte</h4>

                            <div className="form-group">
                                <label>Rango de Fechas (Opcional)</label>
                                <div className="date-range-inputs">
                                    <input
                                        type="date"
                                        value={dateRange.startDate}
                                        onChange={(e) => setDateRange(prev => ({
                                            ...prev,
                                            startDate: e.target.value
                                        }))}
                                        disabled={loading}
                                        className="form-input"
                                    />
                                    <span className="date-range-separator">a</span>
                                    <input
                                        type="date"
                                        value={dateRange.endDate}
                                        onChange={(e) => setDateRange(prev => ({
                                            ...prev,
                                            endDate: e.target.value
                                        }))}
                                        disabled={loading}
                                        className="form-input"
                                    />
                                </div>
                                <small className="field-info">
                                    Dejar vacío para incluir todas las fechas
                                </small>
                            </div>

                            <div className="form-group">
                                <label className="checkbox-label">
                                    <input
                                        type="checkbox"
                                        checked={includeDetails}
                                        onChange={(e) => setIncludeDetails(e.target.checked)}
                                        disabled={loading}
                                    />
                                    <span className="checkmark"></span>
                                    Incluir detalles completos de cada multa
                                </label>
                                <small className="field-info">
                                    Incluye información detallada de ciudadanos y ubicaciones
                                </small>
                            </div>
                        </div>

                        <div className="report-preview">
                            <h4 className="section-title">Resumen del Reporte</h4>
                            <div className="preview-info">
                                <div className="preview-item">
                                    <span>Tipo:</span>
                                    <strong>{reportType === 'pdf' ? 'PDF Document' : 'Excel Spreadsheet'}</strong>
                                </div>
                                <div className="preview-item">
                                    <span>Filtros aplicados:</span>
                                    <strong>
                                        {filters?.searchTerm ? `Búsqueda: "${filters.searchTerm}"` : 'Sin filtros de búsqueda'}
                                    </strong>
                                </div>
                                <div className="preview-item">
                                    <span>Estado:</span>
                                    <strong>{filters?.statusFilter !== 'todos' ? filters.statusFilter : 'Todos los estados'}</strong>
                                </div>
                                {dateRange.startDate && dateRange.endDate && (
                                    <div className="preview-item">
                                        <span>Período:</span>
                                        <strong>
                                            {new Date(dateRange.startDate).toLocaleDateString()} - {new Date(dateRange.endDate).toLocaleDateString()}
                                        </strong>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="btn-secondary"
                            disabled={loading}
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <div className="loading-spinner small white"></div>
                                    Generando...
                                </>
                            ) : (
                                `📥 Generar ${reportType === 'pdf' ? 'PDF' : 'Excel'}`
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ReportModal;