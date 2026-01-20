'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { applyAllAdjustments } from '@/lib/imageFilters';
import { applySpotHealing, interpolatePoints } from '@/lib/tools/spotHealingBrush';
import { removeWatermark, pathToSelection } from '@/lib/tools/watermarkRemover';
import { removeBackground } from '@/lib/tools/backgroundRemover';
import { removeText } from '@/lib/tools/textRemover';
import { Point, Rect } from '@/types/editor';

export default function CanvasView() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

    const {
        originalImage,
        currentImageData,
        adjustments,
        zoom,
        setZoom,
        isCropping,
        cropState,
        setCropState,
        applyCrop,
        showComparison,
        comparisonMode,
        activeTool,
        brushSettings,
        saveSnapshot,
        updateCurrentImageData,
        imageWidth,
        imageHeight,
        watermarkRemoverSettings,
        backgroundRemoverSettings,
        textRemoverSettings,
    } = useEditorStore();

    const [comparisonPosition, setComparisonPosition] = useState(50);
    const [isDraggingComparison, setIsDraggingComparison] = useState(false);
    const [isDrawing, setIsDrawing] = useState(false);
    const [drawPoints, setDrawPoints] = useState<Point[]>([]);
    const [isDraggingCrop, setIsDraggingCrop] = useState(false);
    const [cropDragType, setCropDragType] = useState<string | null>(null);
    const [cropDragStart, setCropDragStart] = useState({ x: 0, y: 0 });
    const [textSelectRect, setTextSelectRect] = useState<Rect | null>(null);
    const [isSelectingText, setIsSelectingText] = useState(false);
    const [textSelectionStart, setTextSelectionStart] = useState<Point | null>(null);

    // Calculate canvas dimensions based on container and image
    useEffect(() => {
        if (!originalImage || !containerRef.current) return;

        const container = containerRef.current;
        const maxWidth = container.clientWidth - 64;
        const maxHeight = container.clientHeight - 64;

        const imageAspect = imageWidth / imageHeight;
        const containerAspect = maxWidth / maxHeight;

        let width, height;
        if (imageAspect > containerAspect) {
            width = Math.min(maxWidth, imageWidth);
            height = width / imageAspect;
        } else {
            height = Math.min(maxHeight, imageHeight);
            width = height * imageAspect;
        }

        setCanvasSize({ width, height });
    }, [originalImage, imageWidth, imageHeight]);

    // Render image with adjustments
    useEffect(() => {
        if (!currentImageData || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const img = new Image();
        img.onload = () => {
            // Set canvas size to actual image size for full quality
            canvas.width = imageWidth;
            canvas.height = imageHeight;

            // Draw current image
            ctx.drawImage(img, 0, 0);

            // Get image data and apply adjustments
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const adjustedData = applyAllAdjustments(imageData, adjustments);

            // Handle comparison mode
            if (showComparison && comparisonMode === 'slider') {
                const splitX = (comparisonPosition / 100) * canvas.width;

                // Draw original on left side
                ctx.drawImage(img, 0, 0);

                // Draw adjusted on right side
                ctx.save();
                ctx.beginPath();
                ctx.rect(splitX, 0, canvas.width - splitX, canvas.height);
                ctx.clip();
                ctx.putImageData(adjustedData, 0, 0);
                ctx.restore();

                // Draw divider line
                ctx.beginPath();
                ctx.moveTo(splitX, 0);
                ctx.lineTo(splitX, canvas.height);
                ctx.strokeStyle = 'white';
                ctx.lineWidth = 2;
                ctx.stroke();
            } else if (showComparison && comparisonMode === 'toggle') {
                // Show original when comparison is active
                ctx.drawImage(img, 0, 0);
            } else {
                // Show adjusted image
                ctx.putImageData(adjustedData, 0, 0);
            }

            // Draw crop overlay if cropping
            if (isCropping && cropState) {
                const scaleX = canvas.width / canvasSize.width;
                const scaleY = canvas.height / canvasSize.height;

                // Save the adjusted image first
                const adjustedImage = ctx.getImageData(0, 0, canvas.width, canvas.height);

                // Darken outside crop area
                ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                // Calculate crop bounds in canvas coordinates
                const cropX = (cropState.x / imageWidth) * canvas.width;
                const cropY = (cropState.y / imageHeight) * canvas.height;
                const cropW = (cropState.width / imageWidth) * canvas.width;
                const cropH = (cropState.height / imageHeight) * canvas.height;

                // Clear crop area and redraw image there
                ctx.save();
                ctx.beginPath();
                ctx.rect(cropX, cropY, cropW, cropH);
                ctx.clip();
                ctx.putImageData(adjustedImage, 0, 0);
                ctx.restore();

                // Draw grid lines (rule of thirds)
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
                ctx.lineWidth = 1;

                for (let i = 1; i < 3; i++) {
                    // Vertical lines
                    ctx.beginPath();
                    ctx.moveTo(cropX + (cropW / 3) * i, cropY);
                    ctx.lineTo(cropX + (cropW / 3) * i, cropY + cropH);
                    ctx.stroke();

                    // Horizontal lines
                    ctx.beginPath();
                    ctx.moveTo(cropX, cropY + (cropH / 3) * i);
                    ctx.lineTo(cropX + cropW, cropY + (cropH / 3) * i);
                    ctx.stroke();
                }

                // Draw crop border
                ctx.strokeStyle = '#6366f1';
                ctx.lineWidth = 2;
                ctx.strokeRect(cropX, cropY, cropW, cropH);

                // Draw corner handles
                const handleSize = 10;
                ctx.fillStyle = 'white';
                ctx.strokeStyle = '#6366f1';
                ctx.lineWidth = 2;

                const corners = [
                    { x: cropX, y: cropY, cursor: 'nw-resize' },
                    { x: cropX + cropW, y: cropY, cursor: 'ne-resize' },
                    { x: cropX, y: cropY + cropH, cursor: 'sw-resize' },
                    { x: cropX + cropW, y: cropY + cropH, cursor: 'se-resize' },
                ];

                corners.forEach(corner => {
                    ctx.fillRect(corner.x - handleSize / 2, corner.y - handleSize / 2, handleSize, handleSize);
                    ctx.strokeRect(corner.x - handleSize / 2, corner.y - handleSize / 2, handleSize, handleSize);
                });
            }

            // Draw text selection overlay
            if (activeTool === 'text' && textRemoverSettings.mode === 'rectangle' && textSelectRect) {
                const scaleX = canvas.width / imageWidth;
                const scaleY = canvas.height / imageHeight;

                const rectX = textSelectRect.x * scaleX;
                const rectY = textSelectRect.y * scaleY;
                const rectW = textSelectRect.width * scaleX;
                const rectH = textSelectRect.height * scaleY;

                ctx.strokeStyle = '#ef4444'; // Red color suitable for removal
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 5]);
                ctx.strokeRect(rectX, rectY, rectW, rectH);
                ctx.setLineDash([]);

                ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
                ctx.fillRect(rectX, rectY, rectW, rectH);
            }
        };
        img.src = currentImageData;
    }, [currentImageData, adjustments, showComparison, comparisonMode, comparisonPosition, isCropping, cropState, canvasSize, imageWidth, imageHeight, activeTool, textRemoverSettings, textSelectRect]);

    // Get canvas coordinates from mouse event
    const getCanvasCoords = useCallback((e: React.MouseEvent): Point => {
        if (!canvasRef.current) return { x: 0, y: 0 };

        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY,
        };
    }, []);

    // Draw text selection overlay
    useEffect(() => {
        if (!textSelectRect || !canvasRef.current || !activeTool || activeTool !== 'text') return;

        // We rely on the main render loop to handle the image, but we need to force updates
        // The main useEffect already depends on textSelectRect, so it will redraw the image AND the overlay
        // We don't need a separate effect that does nothing or tries to draw on top
        // But let's keep this if we want to add specific animations or logic later
        // For now, the drawing is handled in the main useEffect
    }, [textSelectRect, activeTool]);

    // Handle crop apply
    useEffect(() => {
        const applyCropBtn = document.getElementById('apply-crop-btn');
        if (!applyCropBtn) return;

        const handleApplyCrop = () => {
            if (!cropState || !canvasRef.current || !currentImageData) return;

            // Create a new canvas with the cropped dimensions
            const img = new Image();
            img.onload = () => {
                const cropCanvas = document.createElement('canvas');
                cropCanvas.width = cropState.width;
                cropCanvas.height = cropState.height;
                const ctx = cropCanvas.getContext('2d');
                if (!ctx) return;

                // Apply adjustments to original image first
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = img.width;
                tempCanvas.height = img.height;
                const tempCtx = tempCanvas.getContext('2d');
                if (!tempCtx) return;

                tempCtx.drawImage(img, 0, 0);
                const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
                const adjustedData = applyAllAdjustments(imageData, adjustments);
                tempCtx.putImageData(adjustedData, 0, 0);

                // Draw cropped portion
                ctx.drawImage(
                    tempCanvas,
                    cropState.x, cropState.y, cropState.width, cropState.height,
                    0, 0, cropState.width, cropState.height
                );

                const croppedDataUrl = cropCanvas.toDataURL('image/png');
                applyCrop(croppedDataUrl, cropState.width, cropState.height);
            };
            img.src = currentImageData;
        };

        applyCropBtn.addEventListener('click', handleApplyCrop);
        return () => applyCropBtn.removeEventListener('click', handleApplyCrop);
    }, [cropState, currentImageData, adjustments, applyCrop]);

    // Handle background removal
    useEffect(() => {
        const removeBgBtn = document.getElementById('remove-bg-btn');
        if (!removeBgBtn) return;

        const handleRemoveBg = () => {
            if (!canvasRef.current || !currentImageData) return;
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // Get current image data
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

            // Apply background removal
            const result = removeBackground(imageData, {
                threshold: backgroundRemoverSettings.threshold,
                edgeBlur: backgroundRemoverSettings.edgeBlur,
                mode: backgroundRemoverSettings.mode
            });

            // Put the result back
            ctx.putImageData(result, 0, 0);

            // Save
            const newDataUrl = canvas.toDataURL('image/png');
            updateCurrentImageData(newDataUrl);
            saveSnapshot('Remove Background');
        };

        removeBgBtn.addEventListener('click', handleRemoveBg);
        return () => removeBgBtn.removeEventListener('click', handleRemoveBg);
    }, [backgroundRemoverSettings, currentImageData, updateCurrentImageData, saveSnapshot]);

    // Handle mouse events
    const handleMouseDown = useCallback((e: React.MouseEvent) => {
        const coords = getCanvasCoords(e);

        if (showComparison && comparisonMode === 'slider') {
            setIsDraggingComparison(true);
            return;
        }

        if (isCropping && cropState) {
            // Check if clicking on crop area for dragging
            const tolerance = 20;
            const canvas = canvasRef.current;
            if (!canvas) return;

            const scaleX = canvas.width / imageWidth;
            const scaleY = canvas.height / imageHeight;

            const cropX = cropState.x * scaleX;
            const cropY = cropState.y * scaleY;
            const cropW = cropState.width * scaleX;
            const cropH = cropState.height * scaleY;

            // Check corners for resize
            const corners = [
                { x: cropX, y: cropY, type: 'nw' },
                { x: cropX + cropW, y: cropY, type: 'ne' },
                { x: cropX, y: cropY + cropH, type: 'sw' },
                { x: cropX + cropW, y: cropY + cropH, type: 'se' },
            ];

            for (const corner of corners) {
                if (Math.abs(coords.x - corner.x) < tolerance && Math.abs(coords.y - corner.y) < tolerance) {
                    setIsDraggingCrop(true);
                    setCropDragType(corner.type);
                    setCropDragStart({ x: coords.x, y: coords.y });
                    return;
                }
            }

            // Check if inside crop area for move
            if (coords.x >= cropX && coords.x <= cropX + cropW &&
                coords.y >= cropY && coords.y <= cropY + cropH) {
                setIsDraggingCrop(true);
                setCropDragType('move');
                setCropDragStart({ x: coords.x, y: coords.y });
                return;
            }
        }

        if (activeTool === 'spotHealing' || activeTool === 'cloneStamp' || activeTool === 'watermarkRemover' || (activeTool === 'text' && textRemoverSettings.mode === 'brush')) {
            setIsDrawing(true);
            setDrawPoints([coords]);
        }

        if (activeTool === 'text' && textRemoverSettings.mode === 'rectangle') {
            setIsSelectingText(true);
            setTextSelectionStart(coords);
            setTextSelectRect({ x: coords.x, y: coords.y, width: 0, height: 0 });
        }
    }, [showComparison, comparisonMode, isCropping, cropState, activeTool, getCanvasCoords, imageWidth, imageHeight, textRemoverSettings]);

    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        const coords = getCanvasCoords(e);

        if (isDraggingComparison && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const percentage = (x / rect.width) * 100;
            setComparisonPosition(Math.max(0, Math.min(100, percentage)));
            return;
        }

        if (isDraggingCrop && cropState && cropDragType) {
            const canvas = canvasRef.current;
            if (!canvas) return;

            const scaleX = imageWidth / canvas.width;
            const scaleY = imageHeight / canvas.height;

            const dx = (coords.x - cropDragStart.x) * scaleX;
            const dy = (coords.y - cropDragStart.y) * scaleY;

            let newCropState = { ...cropState };

            if (cropDragType === 'move') {
                newCropState.x = Math.max(0, Math.min(imageWidth - cropState.width, cropState.x + dx));
                newCropState.y = Math.max(0, Math.min(imageHeight - cropState.height, cropState.y + dy));
            } else if (cropDragType === 'nw') {
                newCropState.x = Math.max(0, cropState.x + dx);
                newCropState.y = Math.max(0, cropState.y + dy);
                newCropState.width = Math.max(50, cropState.width - dx);
                newCropState.height = Math.max(50, cropState.height - dy);
            } else if (cropDragType === 'ne') {
                newCropState.y = Math.max(0, cropState.y + dy);
                newCropState.width = Math.max(50, cropState.width + dx);
                newCropState.height = Math.max(50, cropState.height - dy);
            } else if (cropDragType === 'sw') {
                newCropState.x = Math.max(0, cropState.x + dx);
                newCropState.width = Math.max(50, cropState.width - dx);
                newCropState.height = Math.max(50, cropState.height + dy);
            } else if (cropDragType === 'se') {
                newCropState.width = Math.max(50, cropState.width + dx);
                newCropState.height = Math.max(50, cropState.height + dy);
            }

            // Apply aspect ratio constraint if set
            if (cropState.aspectRatio) {
                const ratio = cropState.aspectRatio;
                if (newCropState.width / newCropState.height > ratio) {
                    newCropState.width = newCropState.height * ratio;
                } else {
                    newCropState.height = newCropState.width / ratio;
                }
            }

            setCropState(newCropState);
            setCropDragStart({ x: coords.x, y: coords.y });
            return;
        }

        if (isDrawing && (activeTool === 'spotHealing' || activeTool === 'cloneStamp' || activeTool === 'watermarkRemover' || (activeTool === 'text' && textRemoverSettings.mode === 'brush'))) {
            setDrawPoints(prev => [...prev, coords]);
        }

        if (isSelectingText && textSelectionStart) {
            const width = coords.x - textSelectionStart.x;
            const height = coords.y - textSelectionStart.y;

            // Normalize rect (handle negative width/height)
            const x = width < 0 ? coords.x : textSelectionStart.x;
            const y = height < 0 ? coords.y : textSelectionStart.y;
            const w = Math.abs(width);
            const h = Math.abs(height);

            setTextSelectRect({ x, y, width: w, height: h });
        }
    }, [isDraggingComparison, isDraggingCrop, cropState, cropDragType, cropDragStart, isDrawing, activeTool, getCanvasCoords, imageWidth, imageHeight, setCropState, textRemoverSettings, isSelectingText, textSelectionStart]);

    const handleMouseUp = useCallback(() => {
        setIsDraggingComparison(false);
        setIsDraggingCrop(false);
        setCropDragType(null);

        if (isSelectingText && textSelectRect) {
            setIsSelectingText(false);
            setTextSelectionStart(null);

            // Apply text removal on local rect
            const canvas = canvasRef.current;
            if (!canvas || !currentImageData) {
                setTextSelectRect(null);
                return;
            }

            // Don't process if rect is too small
            if (textSelectRect.width < 2 || textSelectRect.height < 2) {
                setTextSelectRect(null);
                return;
            }

            const ctx = canvas.getContext('2d');
            if (ctx) {
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const result = removeText(imageData, textSelectRect);
                ctx.putImageData(result, 0, 0);

                const newDataUrl = canvas.toDataURL('image/png');
                updateCurrentImageData(newDataUrl);
                saveSnapshot('Remove Text (Rect)');
            }
            setTextSelectRect(null);
        }

        if (isDrawing && drawPoints.length > 0) {
            if (activeTool === 'spotHealing') {
                // Apply spot healing
                const canvas = canvasRef.current;
                if (!canvas || !currentImageData) {
                    setIsDrawing(false);
                    setDrawPoints([]);
                    return;
                }

                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    setIsDrawing(false);
                    setDrawPoints([]);
                    return;
                }

                // Get current image data
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

                // Interpolate points for smooth brush stroke
                const smoothPoints = interpolatePoints(drawPoints, brushSettings.size / 4);

                // Apply healing to each point
                let result = imageData;
                for (const point of smoothPoints) {
                    result = applySpotHealing(result, point, {
                        brushSize: brushSettings.size,
                        hardness: brushSettings.hardness,
                        opacity: brushSettings.opacity,
                    });
                }

                // Put the result back
                ctx.putImageData(result, 0, 0);

                // Save to state
                // Save to state
                const newDataUrl = canvas.toDataURL('image/png');
                updateCurrentImageData(newDataUrl);
                saveSnapshot('Spot Healing');
            } else if (activeTool === 'watermarkRemover') {
                const canvas = canvasRef.current;
                if (!canvas || !currentImageData) {
                    setIsDrawing(false);
                    setDrawPoints([]);
                    return;
                }
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

                // Convert points to selection rect
                // For better results, we should really use a mask from the path, but for now rect around path
                const selection = pathToSelection(drawPoints);

                // Expand selection slightly to cover brush width
                const padding = watermarkRemoverSettings.brushSize / 2;
                selection.x = Math.max(0, selection.x - padding);
                selection.y = Math.max(0, selection.y - padding);
                selection.width = Math.min(canvas.width - selection.x, selection.width + padding * 2);
                selection.height = Math.min(canvas.height - selection.y, selection.height + padding * 2);

                const result = removeWatermark(imageData, selection, {
                    patchSize: watermarkRemoverSettings.patchSize,
                    iterations: watermarkRemoverSettings.iterations
                });

                ctx.putImageData(result, 0, 0);
                const newDataUrl = canvas.toDataURL('image/png');
                updateCurrentImageData(newDataUrl);
                saveSnapshot('Remove Watermark');
            } else if (activeTool === 'text' && textRemoverSettings.mode === 'brush') {
                const canvas = canvasRef.current;
                if (!canvas || !currentImageData) {
                    setIsDrawing(false);
                    setDrawPoints([]);
                    return;
                }
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const selection = pathToSelection(drawPoints);

                // Expand selection for brush
                const padding = textRemoverSettings.brushSize / 2;
                selection.x = Math.max(0, selection.x - padding);
                selection.y = Math.max(0, selection.y - padding);
                selection.width = Math.min(canvas.width - selection.x, selection.width + padding * 2);
                selection.height = Math.min(canvas.height - selection.y, selection.height + padding * 2);

                const result = removeText(imageData, selection, {
                    brushSize: textRemoverSettings.brushSize
                });

                ctx.putImageData(result, 0, 0);
                const newDataUrl = canvas.toDataURL('image/png');
                updateCurrentImageData(newDataUrl);
                saveSnapshot('Remove Text (Brush)');
            }
        }

        setIsDrawing(false);
        setDrawPoints([]);
    }, [isDrawing, drawPoints, activeTool, brushSettings, watermarkRemoverSettings, currentImageData, updateCurrentImageData, saveSnapshot]);

    // Zoom controls
    const handleZoomIn = () => setZoom(zoom + 25);
    const handleZoomOut = () => setZoom(zoom - 25);
    const handleZoomFit = () => setZoom(100);

    // Handle wheel zoom
    const handleWheel = useCallback((e: React.WheelEvent) => {
        if (e.ctrlKey) {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -10 : 10;
            setZoom(zoom + delta);
        }
    }, [zoom, setZoom]);

    // Determine cursor based on tool
    const getCursor = () => {
        if (showComparison && comparisonMode === 'slider') return 'ew-resize';
        if (isCropping) return 'crosshair';
        if (activeTool === 'spotHealing' || activeTool === 'cloneStamp' || activeTool === 'watermarkRemover') return 'crosshair';
        if (activeTool === 'text') return 'crosshair';
        return 'default';
    };

    if (!originalImage) {
        return (
            <div className="canvas-container" ref={containerRef}>
                <div className="canvas-wrapper">
                    <div style={{
                        color: 'var(--text-tertiary)',
                        fontSize: '16px',
                        textAlign: 'center'
                    }}>
                        No image loaded
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            className="canvas-container"
            ref={containerRef}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
        >
            <div className="canvas-wrapper">
                <div
                    className="canvas-view"
                    style={{
                        width: canvasSize.width * (zoom / 100),
                        height: canvasSize.height * (zoom / 100),
                        cursor: getCursor(),
                    }}
                    onMouseDown={handleMouseDown}
                >
                    <canvas
                        ref={canvasRef}
                        className="main-canvas"
                        style={{
                            width: '100%',
                            height: '100%',
                        }}
                    />

                    {/* Brush cursor overlay */}
                    {(activeTool === 'spotHealing' || activeTool === 'cloneStamp' || activeTool === 'watermarkRemover' || (activeTool === 'text' && textRemoverSettings.mode === 'brush')) && (
                        <div
                            className="brush-cursor"
                            style={{
                                width: (activeTool === 'text' ? textRemoverSettings.brushSize : brushSettings.size) * (zoom / 100),
                                height: (activeTool === 'text' ? textRemoverSettings.brushSize : brushSettings.size) * (zoom / 100),
                                pointerEvents: 'none',
                                position: 'absolute',
                                border: '2px solid rgba(99, 102, 241, 0.8)',
                                borderRadius: '50%',
                                display: 'none', // We'll control this with JS
                            }}
                        />
                    )}

                    {/* Comparison slider handle */}
                    {showComparison && comparisonMode === 'slider' && (
                        <div
                            className="comparison-slider"
                            style={{ left: `${comparisonPosition}%` }}
                        />
                    )}
                </div>
            </div>

            {/* Zoom controls */}
            <div className="canvas-controls">
                <button
                    className="btn btn-ghost btn-icon"
                    onClick={handleZoomOut}
                    title="Zoom Out"
                    style={{ width: '32px', height: '32px' }}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        <line x1="8" y1="11" x2="14" y2="11" />
                    </svg>
                </button>

                <span className="zoom-display">{zoom}%</span>

                <button
                    className="btn btn-ghost btn-icon"
                    onClick={handleZoomIn}
                    title="Zoom In"
                    style={{ width: '32px', height: '32px' }}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        <line x1="11" y1="8" x2="11" y2="14" />
                        <line x1="8" y1="11" x2="14" y2="11" />
                    </svg>
                </button>

                <div className="toolbar-divider" style={{ height: '16px', margin: '0 4px' }} />

                <button
                    className="btn btn-ghost btn-icon"
                    onClick={handleZoomFit}
                    title="Fit to Screen"
                    style={{ width: '32px', height: '32px' }}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
