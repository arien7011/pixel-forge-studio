'use client';

import React, { useCallback, useRef, useState, useEffect } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { SUPPORTED_IMPORT_FORMATS, MAX_FILE_SIZE } from '@/lib/constants';

interface ImageUploaderProps {
    onImageLoad?: () => void;
}

export default function ImageUploader({ onImageLoad }: ImageUploaderProps) {
    const { setImage } = useEditorStore();
    const [error, setError] = useState<string | null>(null);
    const [isDragActive, setIsDragActive] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFile = useCallback(async (file: File) => {
        setError(null);
        setIsLoading(true);

        // Validate file type
        const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'image/tiff'];
        if (!validTypes.some(type => file.type.startsWith('image/'))) {
            setError('Unsupported file format. Please use JPEG, PNG, WebP, or GIF.');
            setIsLoading(false);
            return;
        }

        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
            setError('File is too large. Maximum size is 50MB.');
            setIsLoading(false);
            return;
        }

        // Load image
        const img = new Image();
        const url = URL.createObjectURL(file);

        img.onload = () => {
            setImage(img, file);
            URL.revokeObjectURL(url);
            setIsLoading(false);
            onImageLoad?.();
        };

        img.onerror = () => {
            setError('Failed to load image. Please try another file.');
            URL.revokeObjectURL(url);
            setIsLoading(false);
        };

        img.src = url;
    }, [setImage, onImageLoad]);

    // Handle file input change
    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            handleFile(files[0]);
        }
    };

    // Handle click on upload zone
    const handleClick = () => {
        fileInputRef.current?.click();
    };

    // Handle drag events
    const handleDragEnter = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragActive(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragActive(false);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragActive(false);

        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            handleFile(files[0]);
        }
    };

    // Handle paste from clipboard
    useEffect(() => {
        const handlePaste = (e: ClipboardEvent) => {
            const items = e.clipboardData?.items;
            if (!items) return;

            for (let i = 0; i < items.length; i++) {
                if (items[i].type.indexOf('image') !== -1) {
                    const file = items[i].getAsFile();
                    if (file) {
                        handleFile(file);
                        break;
                    }
                }
            }
        };

        window.addEventListener('paste', handlePaste);
        return () => window.removeEventListener('paste', handlePaste);
    }, [handleFile]);

    return (
        <div className="upload-container">
            {/* Hidden file input */}
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileInputChange}
                style={{ display: 'none' }}
            />

            {/* Clickable upload zone */}
            <div
                className={`upload-zone ${isDragActive ? 'drag-active' : ''}`}
                onClick={handleClick}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                style={{ cursor: 'pointer' }}
            >
                {/* Upload Icon */}
                <svg
                    className="upload-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                </svg>

                <h2 className="upload-title">
                    {isDragActive ? 'Drop your image here' : 'Upload an Image'}
                </h2>
                <p className="upload-subtitle">
                    Drag and drop or click anywhere to browse
                </p>

                <div className="upload-methods">
                    <span className="upload-method">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        Drop file
                    </span>
                    <span className="upload-method">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                        Paste (Ctrl+V)
                    </span>
                    <span className="upload-method">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                        </svg>
                        Click to Browse
                    </span>
                </div>

                <p className="upload-formats">
                    Supports JPEG, PNG, WebP, GIF, BMP, TIFF • Max 50MB
                </p>

                {error && (
                    <div style={{
                        marginTop: '16px',
                        color: 'var(--accent-danger)',
                        fontSize: '14px',
                        padding: '12px',
                        background: 'rgba(239, 68, 68, 0.1)',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid rgba(239, 68, 68, 0.3)'
                    }}>
                        ⚠️ {error}
                    </div>
                )}

                {isLoading && (
                    <div style={{ marginTop: '24px' }}>
                        <div className="loading-spinner" />
                        <p style={{ marginTop: '8px', color: 'var(--text-tertiary)', fontSize: '13px' }}>
                            Loading image...
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
