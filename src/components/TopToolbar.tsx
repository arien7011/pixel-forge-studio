'use client';

import React from 'react';
import { useEditorStore } from '@/store/editorStore';
import { ToolType } from '@/types/editor';

const tools: { id: ToolType; label: string; shortcut: string; icon: React.ReactNode }[] = [
    {
        id: 'select',
        label: 'Select',
        shortcut: 'V',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z" />
                <path d="M13 13l6 6" />
            </svg>
        ),
    },
    {
        id: 'text',
        label: 'Text',
        shortcut: 'T',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                <line x1="8" x2="16" y1="9" y2="15" />
                <line x1="16" x2="8" y1="9" y2="15" />
            </svg>
        ),
    },
    {
        id: 'crop',
        label: 'Crop',
        shortcut: 'C',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6.13 1L6 16a2 2 0 0 0 2 2h15" />
                <path d="M1 6.13L16 6a2 2 0 0 1 2 2v15" />
            </svg>
        ),
    },
    {
        id: 'rotate',
        label: 'Rotate',
        shortcut: 'R',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21.5 2v6h-6" />
                <path d="M21.34 15.57a10 10 0 1 1-.57-8.38" />
            </svg>
        ),
    },
    {
        id: 'adjustments',
        label: 'Adjust',
        shortcut: 'A',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
            </svg>
        ),
    },
    {
        id: 'spotHealing',
        label: 'Heal',
        shortcut: 'J',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4.5 12.5L12 5l7.5 7.5L12 20z" />
                <path d="M9 9l6 6M15 9l-6 6" />
            </svg>
        ),
    },
    {
        id: 'cloneStamp',
        label: 'Clone',
        shortcut: 'S',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
        ),
    },
    {
        id: 'watermarkRemover',
        label: 'W-Mark',
        shortcut: 'W',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                <path d="M12 2v20" />
            </svg>
        ),
    },
    {
        id: 'backgroundRemover',
        label: 'BG Remove',
        shortcut: 'D',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 8a4 4 0 0 1-4-4 4 4 0 0 1-4 4 4 4 0 0 1 4 4 4 4 0 0 1 4-4z" />
                <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2z" />
                <path d="M2.5 14.5l5.5-5.5" />
                <path d="M13.5 19.5l6-6" />
            </svg>
        ),
    },
];

export default function TopToolbar() {
    const {
        activeTool,
        setActiveTool,
        originalImage,
        undo,
        redo,
        history,
        historyIndex,
        toggleExportModal,
        toggleComparison,
        showComparison,
        reset,
    } = useEditorStore();

    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < history.length - 1;

    const handleNewImage = () => {
        reset();
    };

    return (
        <header className="top-toolbar">
            {/* Logo */}
            <div className="toolbar-section">
                <div className="logo">
                    <div className="logo-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
                            <polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5" />
                        </svg>
                    </div>
                    PixelForge
                </div>

                {originalImage && (
                    <>
                        <div className="toolbar-divider" />
                        <button
                            className="btn btn-ghost"
                            onClick={handleNewImage}
                            title="Upload New Image"
                            style={{ fontSize: '12px' }}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="17 8 12 3 7 8" />
                                <line x1="12" y1="3" x2="12" y2="15" />
                            </svg>
                            New
                        </button>
                    </>
                )}
            </div>

            {/* Tools */}
            <div className="toolbar-section">
                {tools.map((tool) => (
                    <button
                        key={tool.id}
                        className={`tool-btn ${activeTool === tool.id ? 'active' : ''}`}
                        onClick={() => setActiveTool(tool.id)}
                        disabled={!originalImage}
                        title={`${tool.label} (${tool.shortcut})`}
                    >
                        {tool.icon}
                        <span>{tool.label}</span>
                    </button>
                ))}
            </div>

            {/* Actions */}
            <div className="toolbar-section">
                <button
                    className="btn btn-ghost btn-icon"
                    onClick={undo}
                    disabled={!canUndo}
                    title="Undo (Ctrl+Z)"
                    style={{ opacity: canUndo ? 1 : 0.4 }}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 7v6h6" />
                        <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
                    </svg>
                </button>

                <button
                    className="btn btn-ghost btn-icon"
                    onClick={redo}
                    disabled={!canRedo}
                    title="Redo (Ctrl+Shift+Z)"
                    style={{ opacity: canRedo ? 1 : 0.4 }}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 7v6h-6" />
                        <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
                    </svg>
                </button>

                <div className="toolbar-divider" />

                <button
                    className={`btn btn-ghost btn-icon ${showComparison ? 'active' : ''}`}
                    onClick={toggleComparison}
                    disabled={!originalImage}
                    title="Before/After (B)"
                    style={{ opacity: originalImage ? 1 : 0.4 }}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <line x1="12" y1="3" x2="12" y2="21" />
                    </svg>
                </button>

                <div className="toolbar-divider" />

                <button
                    className="btn btn-primary"
                    onClick={toggleExportModal}
                    disabled={!originalImage}
                    style={{ opacity: originalImage ? 1 : 0.5 }}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    Export
                </button>
            </div>
        </header>
    );
}
