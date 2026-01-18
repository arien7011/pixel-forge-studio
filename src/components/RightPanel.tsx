'use client';

import React from 'react';
import { useEditorStore } from '@/store/editorStore';
import { ComparisonMode } from '@/types/editor';

const comparisonModes: { id: ComparisonMode; label: string; icon: React.ReactNode }[] = [
    {
        id: 'toggle',
        label: 'Toggle',
        icon: (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
            </svg>
        ),
    },
    {
        id: 'slider',
        label: 'Slider',
        icon: (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <line x1="12" y1="3" x2="12" y2="21" />
            </svg>
        ),
    },
    {
        id: 'side-by-side',
        label: 'Side',
        icon: (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="18" rx="1" />
                <rect x="14" y="3" width="7" height="18" rx="1" />
            </svg>
        ),
    },
];

export default function RightPanel() {
    const {
        history,
        historyIndex,
        originalImage,
        comparisonMode,
        setComparisonMode,
        showComparison,
        toggleComparison,
        imageWidth,
        imageHeight,
        fileName,
        fileSize,
        restoreSnapshot,
        activeTool,
    } = useEditorStore();

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    if (!originalImage) {
        return (
            <aside className="right-panel">
                <div className="sidebar-section" style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    color: 'var(--text-tertiary)',
                    fontSize: '14px',
                    textAlign: 'center',
                    padding: '20px'
                }}>
                    <div>
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" style={{ opacity: 0.5, marginBottom: '12px' }}>
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                        </svg>
                        <p>History will appear here</p>
                    </div>
                </div>
            </aside>
        );
    }

    return (
        <aside className="right-panel">
            {/* Image Info */}
            <div className="sidebar-section">
                <span className="sidebar-section-title">Image Info</span>
                <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-tertiary)' }}>Dimensions</span>
                        <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                            {imageWidth} × {imageHeight}
                        </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-tertiary)' }}>Size</span>
                        <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                            {formatFileSize(fileSize)}
                        </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-tertiary)' }}>Name</span>
                        <span style={{
                            color: 'var(--text-secondary)',
                            maxWidth: '120px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                        }}>
                            {fileName}
                        </span>
                    </div>
                </div>
            </div>

            {/* Comparison */}
            <div className="sidebar-section">
                <span className="sidebar-section-title">Compare</span>
                <div style={{ display: 'flex', gap: '4px', marginBottom: '12px' }}>
                    {comparisonModes.map((mode) => (
                        <button
                            key={mode.id}
                            className={`btn btn-ghost ${comparisonMode === mode.id ? 'active' : ''}`}
                            onClick={() => setComparisonMode(mode.id)}
                            title={mode.label}
                            style={{ flex: 1, padding: '8px', gap: '4px', flexDirection: 'column' }}
                        >
                            {mode.icon}
                            <span style={{ fontSize: '10px' }}>{mode.label}</span>
                        </button>
                    ))}
                </div>
                <button
                    className={`btn ${showComparison ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={toggleComparison}
                    style={{ width: '100%' }}
                >
                    {showComparison ? 'Hide Original' : 'Show Original'}
                </button>
            </div>

            {/* History */}
            <div className="sidebar-section" style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span className="sidebar-section-title">History</span>
                    <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                        {history.length} state{history.length !== 1 ? 's' : ''}
                    </span>
                </div>
                <div className="history-list" style={{ flex: 1, overflowY: 'auto' }}>
                    {history.length === 0 ? (
                        <div style={{
                            color: 'var(--text-tertiary)',
                            fontSize: '13px',
                            padding: '8px',
                            textAlign: 'center'
                        }}>
                            No history yet
                        </div>
                    ) : (
                        history.map((entry, index) => (
                            <button
                                key={entry.id}
                                className={`history-item ${index === historyIndex ? 'current' : ''} ${index > historyIndex ? 'future' : ''}`}
                                onClick={() => restoreSnapshot(index)}
                                style={{
                                    opacity: index > historyIndex ? 0.4 : 1,
                                    pointerEvents: index > historyIndex ? 'none' : 'auto',
                                }}
                            >
                                <span className="history-icon">
                                    {entry.type === 'initial' ? (
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <rect x="3" y="3" width="18" height="18" rx="2" />
                                            <circle cx="8.5" cy="8.5" r="1.5" />
                                            <polyline points="21 15 16 10 5 21" />
                                        </svg>
                                    ) : entry.label.includes('Crop') ? (
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M6.13 1L6 16a2 2 0 0 0 2 2h15" />
                                            <path d="M1 6.13L16 6a2 2 0 0 1 2 2v15" />
                                        </svg>
                                    ) : entry.label.includes('Rotate') ? (
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M21.5 2v6h-6" />
                                            <path d="M21.34 15.57a10 10 0 1 1-.57-8.38" />
                                        </svg>
                                    ) : entry.label.includes('Heal') ? (
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M4.5 12.5L12 5l7.5 7.5L12 20z" />
                                        </svg>
                                    ) : (
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <circle cx="12" cy="12" r="3" />
                                        </svg>
                                    )}
                                </span>
                                <span style={{ flex: 1 }}>{entry.label}</span>
                                {index === historyIndex && (
                                    <span style={{
                                        fontSize: '10px',
                                        background: 'var(--accent-primary)',
                                        color: 'white',
                                        padding: '2px 6px',
                                        borderRadius: '4px'
                                    }}>
                                        Current
                                    </span>
                                )}
                            </button>
                        ))
                    )}
                </div>
            </div>
        </aside>
    );
}
