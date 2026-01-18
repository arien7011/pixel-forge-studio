'use client';

import React, { useEffect, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import TopToolbar from './TopToolbar';
import LeftSidebar from './LeftSidebar';
import CanvasView from './CanvasView';
import RightPanel from './RightPanel';
import BottomBar from './BottomBar';
import ImageUploader from './ImageUploader';
import ExportModal from './ExportModal';

export default function EditorWorkspace() {
    const {
        originalImage,
        undo,
        redo,
        setZoom,
        zoom,
        toggleComparison,
        setActiveTool,
        isExportModalOpen,
        cancelCrop,
        isCropping,
    } = useEditorStore();

    // Keyboard shortcuts
    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        // Ignore if focused on input
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
            return;
        }

        const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
        const modifier = isMac ? e.metaKey : e.ctrlKey;

        // Undo: Ctrl/Cmd + Z
        if (modifier && e.key === 'z' && !e.shiftKey) {
            e.preventDefault();
            undo();
        }

        // Redo: Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y
        if ((modifier && e.key === 'z' && e.shiftKey) || (modifier && e.key === 'y')) {
            e.preventDefault();
            redo();
        }

        // Zoom: Ctrl/Cmd + +/-
        if (modifier && (e.key === '=' || e.key === '+')) {
            e.preventDefault();
            setZoom(zoom + 25);
        }
        if (modifier && e.key === '-') {
            e.preventDefault();
            setZoom(zoom - 25);
        }

        // Fit to screen: Ctrl/Cmd + 0
        if (modifier && e.key === '0') {
            e.preventDefault();
            setZoom(100);
        }

        // Zoom 100%: Ctrl/Cmd + 1
        if (modifier && e.key === '1') {
            e.preventDefault();
            setZoom(100);
        }

        // Escape - cancel current operation
        if (e.key === 'Escape') {
            if (isCropping) {
                cancelCrop();
                setActiveTool('select');
            }
        }

        // Tool shortcuts (only when not using modifier)
        if (!modifier && !e.shiftKey && !e.altKey && originalImage) {
            switch (e.key.toLowerCase()) {
                case 'v':
                    setActiveTool('select');
                    break;
                case 'c':
                    setActiveTool('crop');
                    break;
                case 'r':
                    setActiveTool('rotate');
                    break;
                case 'a':
                    setActiveTool('adjustments');
                    break;
                case 'j':
                    setActiveTool('spotHealing');
                    break;
                case 's':
                    setActiveTool('cloneStamp');
                    break;
                case 'w':
                    setActiveTool('watermarkRemover');
                    break;
                case 'd':
                    setActiveTool('backgroundRemover');
                    break;
                case 'b':
                    toggleComparison();
                    break;
            }
        }
    }, [undo, redo, setZoom, zoom, toggleComparison, setActiveTool, originalImage, cancelCrop, isCropping]);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);

    return (
        <div className="editor-container">
            <TopToolbar />

            <div className="editor-main">
                <LeftSidebar />

                {originalImage ? (
                    <CanvasView />
                ) : (
                    <ImageUploader />
                )}

                <RightPanel />
            </div>

            <BottomBar />

            {isExportModalOpen && <ExportModal />}
        </div>
    );
}
