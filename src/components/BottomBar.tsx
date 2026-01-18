'use client';

import React from 'react';
import { useEditorStore } from '@/store/editorStore';

export default function BottomBar() {
    const {
        zoom,
        setZoom,
        undo,
        redo,
        history,
        historyIndex,
        originalImage,
        imageWidth,
        imageHeight,
        fileName,
        activeTool,
    } = useEditorStore();

    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < history.length - 1;

    const zoomPresets = [25, 50, 75, 100, 150, 200, 400];

    if (!originalImage) {
        return (
            <footer className="bottom-bar">
                <div className="toolbar-section">
                    <span style={{ color: 'var(--text-tertiary)', fontSize: '13px' }}>
                        Ready to edit • Upload an image to get started
                    </span>
                </div>
            </footer>
        );
    }

    return (
        <footer className="bottom-bar">
            {/* Left Section - Undo/Redo */}
            <div className="toolbar-section">
                <button
                    className="btn btn-ghost btn-icon"
                    onClick={undo}
                    disabled={!canUndo}
                    title="Undo (Ctrl+Z)"
                    style={{ width: '28px', height: '28px', opacity: canUndo ? 1 : 0.4 }}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 7v6h6" />
                        <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
                    </svg>
                </button>
                <button
                    className="btn btn-ghost btn-icon"
                    onClick={redo}
                    disabled={!canRedo}
                    title="Redo (Ctrl+Shift+Z)"
                    style={{ width: '28px', height: '28px', opacity: canRedo ? 1 : 0.4 }}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 7v6h-6" />
                        <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
                    </svg>
                </button>

                <div className="toolbar-divider" style={{ height: '16px' }} />

                <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
                    {historyIndex + 1} / {history.length}
                </span>
            </div>

            {/* Center Section - Image Info */}
            <div className="toolbar-section" style={{ flex: 1, justifyContent: 'center' }}>
                <span style={{
                    fontSize: '12px',
                    color: 'var(--text-secondary)',
                    fontFamily: 'var(--font-mono)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                }}>
                    <span>{imageWidth} × {imageHeight}</span>
                    <span style={{ color: 'var(--text-tertiary)' }}>•</span>
                    <span style={{
                        maxWidth: '200px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        color: 'var(--text-tertiary)'
                    }}>
                        {fileName}
                    </span>
                    {activeTool !== 'select' && (
                        <>
                            <span style={{ color: 'var(--text-tertiary)' }}>•</span>
                            <span style={{ color: 'var(--accent-primary)' }}>
                                {activeTool === 'crop' ? 'Cropping' :
                                    activeTool === 'rotate' ? 'Rotating' :
                                        activeTool === 'adjustments' ? 'Adjusting' :
                                            activeTool === 'spotHealing' ? 'Healing' :
                                                activeTool === 'cloneStamp' ? 'Cloning' : activeTool}
                            </span>
                        </>
                    )}
                </span>
            </div>

            {/* Right Section - Zoom */}
            <div className="toolbar-section">
                <button
                    className="btn btn-ghost btn-icon"
                    onClick={() => setZoom(zoom - 25)}
                    disabled={zoom <= 10}
                    title="Zoom Out"
                    style={{ width: '28px', height: '28px' }}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                </button>

                <input
                    type="range"
                    className="slider"
                    min={10}
                    max={400}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    style={{ width: '100px' }}
                />

                <button
                    className="btn btn-ghost btn-icon"
                    onClick={() => setZoom(zoom + 25)}
                    disabled={zoom >= 800}
                    title="Zoom In"
                    style={{ width: '28px', height: '28px' }}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                </button>

                <div className="toolbar-divider" style={{ height: '16px' }} />

                <button
                    className="btn btn-ghost"
                    onClick={() => setZoom(100)}
                    title="Fit to Screen (Ctrl+0)"
                    style={{
                        fontSize: '12px',
                        padding: '4px 8px',
                        minWidth: '52px',
                        fontFamily: 'var(--font-mono)'
                    }}
                >
                    {zoom}%
                </button>
            </div>
        </footer>
    );
}
