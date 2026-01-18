'use client';

import React, { useState, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { ExportFormat } from '@/types/editor';
import { FILE_FORMATS } from '@/lib/constants';
import { applyAllAdjustments } from '@/lib/imageFilters';

export default function ExportModal() {
    const {
        toggleExportModal,
        exportSettings,
        setExportSettings,
        originalImage,
        imageWidth,
        imageHeight,
        fileName,
        adjustments,
    } = useEditorStore();

    const [isExporting, setIsExporting] = useState(false);
    const [estimatedSize, setEstimatedSize] = useState<string>('Calculating...');

    // Estimate file size based on quality and format
    const updateEstimatedSize = useCallback(() => {
        if (!originalImage) return;

        const baseSizeKB = (imageWidth * imageHeight * 3) / 1024; // Rough uncompressed size
        let estimatedKB = baseSizeKB;

        switch (exportSettings.format) {
            case 'jpeg':
                estimatedKB = baseSizeKB * (exportSettings.quality / 100) * 0.15;
                break;
            case 'png':
                estimatedKB = baseSizeKB * 0.5;
                break;
            case 'webp':
                estimatedKB = baseSizeKB * (exportSettings.quality / 100) * 0.1;
                break;
            case 'tiff':
                estimatedKB = baseSizeKB * 0.9;
                break;
        }

        if (estimatedKB < 1024) {
            setEstimatedSize(`~${Math.round(estimatedKB)} KB`);
        } else {
            setEstimatedSize(`~${(estimatedKB / 1024).toFixed(1)} MB`);
        }
    }, [originalImage, imageWidth, imageHeight, exportSettings.format, exportSettings.quality]);

    React.useEffect(() => {
        updateEstimatedSize();
    }, [updateEstimatedSize]);

    const handleExport = async () => {
        if (!originalImage) return;

        setIsExporting(true);

        try {
            // Create canvas with export dimensions
            const canvas = document.createElement('canvas');
            canvas.width = exportSettings.width || imageWidth;
            canvas.height = exportSettings.height || imageHeight;
            const ctx = canvas.getContext('2d');

            if (!ctx) throw new Error('Could not get canvas context');

            // Draw and scale image
            ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);

            // Apply adjustments
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const adjustedData = applyAllAdjustments(imageData, adjustments);
            ctx.putImageData(adjustedData, 0, 0);

            // Get format info
            const formatInfo = FILE_FORMATS[exportSettings.format];
            const quality = exportSettings.format === 'png' ? undefined : exportSettings.quality / 100;

            // Convert to blob
            const blob = await new Promise<Blob>((resolve, reject) => {
                canvas.toBlob(
                    (blob) => {
                        if (blob) resolve(blob);
                        else reject(new Error('Failed to create blob'));
                    },
                    formatInfo.mimeType,
                    quality
                );
            });

            // Create download link
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const baseName = fileName.replace(/\.[^/.]+$/, '');
            a.href = url;
            a.download = `${baseName}_edited${formatInfo.extension}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            toggleExportModal();
        } catch (error) {
            console.error('Export failed:', error);
            alert('Export failed. Please try again.');
        } finally {
            setIsExporting(false);
        }
    };

    const formats: ExportFormat[] = ['jpeg', 'png', 'webp'];

    return (
        <>
            <div className="modal-backdrop" onClick={toggleExportModal} />

            <div className="export-panel animate-slide-up">
                <div className="export-panel-header">
                    <h2 className="export-panel-title">Export Image</h2>
                    <button
                        className="btn btn-ghost btn-icon"
                        onClick={toggleExportModal}
                        style={{ width: '32px', height: '32px' }}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                <div className="export-panel-body">
                    {/* Format Selection */}
                    <div className="export-option-group">
                        <label className="export-option-label">Format</label>
                        <div className="format-options">
                            {formats.map((format) => (
                                <button
                                    key={format}
                                    className={`format-btn ${exportSettings.format === format ? 'active' : ''}`}
                                    onClick={() => setExportSettings({ format })}
                                >
                                    {FILE_FORMATS[format].label}
                                </button>
                            ))}
                        </div>
                        <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '8px' }}>
                            {FILE_FORMATS[exportSettings.format].description}
                        </p>
                    </div>

                    {/* Quality Slider (not for PNG) */}
                    {exportSettings.format !== 'png' && (
                        <div className="export-option-group">
                            <label className="export-option-label">Quality</label>
                            <input
                                type="range"
                                className="slider"
                                min="1"
                                max="100"
                                value={exportSettings.quality}
                                onChange={(e) => setExportSettings({ quality: Number(e.target.value) })}
                            />
                            <div className="quality-preview">
                                <span className="quality-label">{exportSettings.quality}%</span>
                                <span className="file-size-preview">{estimatedSize}</span>
                            </div>
                        </div>
                    )}

                    {/* Dimensions */}
                    <div className="export-option-group">
                        <label className="export-option-label">Dimensions</label>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <input
                                type="number"
                                className="input"
                                value={exportSettings.width || imageWidth}
                                onChange={(e) => {
                                    const newWidth = Number(e.target.value);
                                    if (exportSettings.maintainAspectRatio) {
                                        const ratio = imageHeight / imageWidth;
                                        setExportSettings({
                                            width: newWidth,
                                            height: Math.round(newWidth * ratio)
                                        });
                                    } else {
                                        setExportSettings({ width: newWidth });
                                    }
                                }}
                                style={{ width: '100px' }}
                            />
                            <span style={{ color: 'var(--text-tertiary)' }}>×</span>
                            <input
                                type="number"
                                className="input"
                                value={exportSettings.height || imageHeight}
                                onChange={(e) => {
                                    const newHeight = Number(e.target.value);
                                    if (exportSettings.maintainAspectRatio) {
                                        const ratio = imageWidth / imageHeight;
                                        setExportSettings({
                                            height: newHeight,
                                            width: Math.round(newHeight * ratio)
                                        });
                                    } else {
                                        setExportSettings({ height: newHeight });
                                    }
                                }}
                                style={{ width: '100px' }}
                            />
                            <button
                                className={`btn btn-icon ${exportSettings.maintainAspectRatio ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setExportSettings({ maintainAspectRatio: !exportSettings.maintainAspectRatio })}
                                title="Lock Aspect Ratio"
                                style={{ width: '36px', height: '36px' }}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    {exportSettings.maintainAspectRatio ? (
                                        <>
                                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                        </>
                                    ) : (
                                        <>
                                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                            <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                                        </>
                                    )}
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Metadata Option */}
                    <div className="export-option-group">
                        <label style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '13px',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer'
                        }}>
                            <input
                                type="checkbox"
                                checked={exportSettings.stripMetadata}
                                onChange={(e) => setExportSettings({ stripMetadata: e.target.checked })}
                                style={{ width: '16px', height: '16px' }}
                            />
                            Strip metadata (EXIF, IPTC) for privacy
                        </label>
                    </div>
                </div>

                <div className="export-panel-footer">
                    <button className="btn btn-secondary" onClick={toggleExportModal}>
                        Cancel
                    </button>
                    <button
                        className="btn btn-primary"
                        onClick={handleExport}
                        disabled={isExporting}
                    >
                        {isExporting ? (
                            <>
                                <div className="loading-spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }} />
                                Exporting...
                            </>
                        ) : (
                            <>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="7 10 12 15 17 10" />
                                    <line x1="12" y1="15" x2="12" y2="3" />
                                </svg>
                                Export
                            </>
                        )}
                    </button>
                </div>
            </div>
        </>
    );
}
