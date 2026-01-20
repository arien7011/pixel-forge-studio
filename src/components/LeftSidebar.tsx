'use client';

import React, { useState } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { ImageAdjustments } from '@/types/editor';
import { ADJUSTMENT_LABELS, ASPECT_RATIO_PRESETS } from '@/lib/constants';

interface SliderControlProps {
    label: string;
    value: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
    onDoubleClick?: () => void;
}

function SliderControl({ label, value, min, max, onChange, onDoubleClick }: SliderControlProps) {
    return (
        <div className="slider-control">
            <div className="slider-header">
                <span className="slider-label">{label}</span>
                <span className="slider-value" onDoubleClick={onDoubleClick} style={{ cursor: 'pointer' }}>{value}</span>
            </div>
            <input
                type="range"
                className="slider"
                min={min}
                max={max}
                value={value}
                onChange={(e) => onChange(Number(e.target.value))}
            />
        </div>
    );
}

function AdjustmentsPanel() {
    const { adjustments, setAdjustment, resetAdjustments, saveSnapshot } = useEditorStore();

    const handleAdjustmentChange = (key: keyof ImageAdjustments, value: number) => {
        setAdjustment(key, value);
    };

    const handleAdjustmentComplete = () => {
        saveSnapshot('Adjustments');
    };

    return (
        <>
            <div className="sidebar-section">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <span className="sidebar-section-title">Light</span>
                    <button className="btn btn-ghost" onClick={resetAdjustments} style={{ fontSize: '12px', padding: '4px 8px' }}>
                        Reset All
                    </button>
                </div>
                {['brightness', 'contrast', 'exposure', 'highlights', 'shadows'].map((key) => {
                    const k = key as keyof ImageAdjustments;
                    const info = ADJUSTMENT_LABELS[k];
                    return (
                        <SliderControl
                            key={k}
                            label={info.label}
                            value={adjustments[k]}
                            min={info.min}
                            max={info.max}
                            onChange={(v) => handleAdjustmentChange(k, v)}
                            onDoubleClick={() => setAdjustment(k, 0)}
                        />
                    );
                })}
            </div>

            <div className="sidebar-section">
                <span className="sidebar-section-title">Color</span>
                {['saturation', 'vibrance', 'temperature', 'tint'].map((key) => {
                    const k = key as keyof ImageAdjustments;
                    const info = ADJUSTMENT_LABELS[k];
                    return (
                        <SliderControl
                            key={k}
                            label={info.label}
                            value={adjustments[k]}
                            min={info.min}
                            max={info.max}
                            onChange={(v) => handleAdjustmentChange(k, v)}
                            onDoubleClick={() => setAdjustment(k, 0)}
                        />
                    );
                })}
            </div>

            <div className="sidebar-section">
                <span className="sidebar-section-title">Effects</span>
                {['clarity', 'sharpness', 'vignette'].map((key) => {
                    const k = key as keyof ImageAdjustments;
                    const info = ADJUSTMENT_LABELS[k];
                    return (
                        <SliderControl
                            key={k}
                            label={info.label}
                            value={adjustments[k]}
                            min={info.min}
                            max={info.max}
                            onChange={(v) => handleAdjustmentChange(k, v)}
                            onDoubleClick={() => setAdjustment(k, 0)}
                        />
                    );
                })}
            </div>
        </>
    );
}

function RotatePanel() {
    const { rotateImage, setActiveTool, imageWidth, imageHeight } = useEditorStore();
    const [customAngle, setCustomAngle] = useState(0);

    const handleRotate = (degrees: number) => {
        rotateImage(degrees);
    };

    return (
        <div className="sidebar-section">
            <span className="sidebar-section-title">Rotate & Flip</span>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
                <button
                    className="btn btn-secondary"
                    onClick={() => handleRotate(-90)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px' }}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M2.5 2v6h6" />
                        <path d="M2.66 15.57a10 10 0 1 0 .57-8.38" />
                    </svg>
                    90° Left
                </button>
                <button
                    className="btn btn-secondary"
                    onClick={() => handleRotate(90)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px' }}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21.5 2v6h-6" />
                        <path d="M21.34 15.57a10 10 0 1 1-.57-8.38" />
                    </svg>
                    90° Right
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
                <button
                    className="btn btn-secondary"
                    onClick={() => handleRotate(180)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px' }}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 12a9 9 0 1 1-9-9" />
                        <path d="M21 3v9h-9" />
                    </svg>
                    180°
                </button>
                <button
                    className="btn btn-secondary"
                    onClick={() => setActiveTool('select')}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px' }}
                >
                    Done
                </button>
            </div>

            <div style={{
                padding: '12px',
                background: 'var(--bg-tertiary)',
                borderRadius: 'var(--radius-md)',
                fontSize: '13px',
                color: 'var(--text-secondary)'
            }}>
                Current size: {imageWidth} × {imageHeight}
            </div>
        </div>
    );
}

function CropPanel() {
    const { cropState, setCropState, setActiveTool, imageWidth, imageHeight } = useEditorStore();
    const [selectedRatio, setSelectedRatio] = useState<string>('Freeform');

    const handleAspectRatioSelect = (preset: typeof ASPECT_RATIO_PRESETS[0]) => {
        setSelectedRatio(preset.name);

        if (!preset.ratio) {
            // Freeform - reset to full image
            setCropState({
                x: 0,
                y: 0,
                width: imageWidth,
                height: imageHeight,
                rotation: 0,
                aspectRatio: null,
            });
        } else {
            // Calculate crop area based on aspect ratio
            const targetRatio = preset.ratio;
            const imageRatio = imageWidth / imageHeight;

            let newWidth, newHeight;
            if (imageRatio > targetRatio) {
                // Image is wider, constrain by height
                newHeight = imageHeight;
                newWidth = imageHeight * targetRatio;
            } else {
                // Image is taller, constrain by width
                newWidth = imageWidth;
                newHeight = imageWidth / targetRatio;
            }

            setCropState({
                x: (imageWidth - newWidth) / 2,
                y: (imageHeight - newHeight) / 2,
                width: newWidth,
                height: newHeight,
                rotation: 0,
                aspectRatio: targetRatio,
            });
        }
    };

    const handleCancel = () => {
        setCropState(null);
        setActiveTool('select');
    };

    // Group presets by category
    const socialPresets = ASPECT_RATIO_PRESETS.filter(p => p.category === 'social');
    const displayPresets = ASPECT_RATIO_PRESETS.filter(p => p.category === 'display');
    const printPresets = ASPECT_RATIO_PRESETS.filter(p => p.category === 'print');

    return (
        <>
            <div className="sidebar-section">
                <span className="sidebar-section-title">Freeform</span>
                <button
                    className={`btn btn-ghost ${selectedRatio === 'Freeform' ? 'active' : ''}`}
                    onClick={() => handleAspectRatioSelect(ASPECT_RATIO_PRESETS[0])}
                    style={{ width: '100%', justifyContent: 'flex-start', marginBottom: '8px' }}
                >
                    Freeform (No Constraint)
                </button>
            </div>

            <div className="sidebar-section">
                <span className="sidebar-section-title">Social Media</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {socialPresets.map((preset, idx) => (
                        <button
                            key={idx}
                            className={`btn btn-ghost ${selectedRatio === preset.name ? 'active' : ''}`}
                            onClick={() => handleAspectRatioSelect(preset)}
                            style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                        >
                            {preset.name}
                            {preset.width && <span style={{ marginLeft: 'auto', opacity: 0.5, fontSize: '11px' }}>{preset.width}×{preset.height}</span>}
                        </button>
                    ))}
                </div>
            </div>

            <div className="sidebar-section">
                <span className="sidebar-section-title">Display</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {displayPresets.map((preset, idx) => (
                        <button
                            key={idx}
                            className={`btn btn-ghost ${selectedRatio === preset.name ? 'active' : ''}`}
                            onClick={() => handleAspectRatioSelect(preset)}
                            style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                        >
                            {preset.name}
                        </button>
                    ))}
                </div>
            </div>

            <div className="sidebar-section">
                <span className="sidebar-section-title">Print</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {printPresets.slice(0, 5).map((preset, idx) => (
                        <button
                            key={idx}
                            className={`btn btn-ghost ${selectedRatio === preset.name ? 'active' : ''}`}
                            onClick={() => handleAspectRatioSelect(preset)}
                            style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                        >
                            {preset.name}
                        </button>
                    ))}
                </div>
            </div>

            <div className="sidebar-section" style={{ position: 'sticky', bottom: 0, background: 'var(--bg-secondary)', paddingTop: '8px' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="btn btn-secondary" onClick={handleCancel} style={{ flex: 1 }}>
                        Cancel
                    </button>
                    <button className="btn btn-primary" id="apply-crop-btn" style={{ flex: 1 }}>
                        Apply Crop
                    </button>
                </div>
                <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '8px', textAlign: 'center' }}>
                    Drag the corners on the image to adjust crop area
                </p>
            </div>
        </>
    );
}

function BrushPanel() {
    const { brushSettings, setBrushSize, setBrushHardness, setBrushOpacity } = useEditorStore();

    return (
        <div className="sidebar-section">
            <span className="sidebar-section-title">Brush Settings</span>
            <SliderControl
                label="Size"
                value={brushSettings.size}
                min={1}
                max={200}
                onChange={setBrushSize}
            />
            <SliderControl
                label="Hardness"
                value={brushSettings.hardness}
                min={0}
                max={100}
                onChange={setBrushHardness}
            />
            <SliderControl
                label="Opacity"
                value={brushSettings.opacity}
                min={0}
                max={100}
                onChange={setBrushOpacity}
            />
        </div>
    );
}

function HealingPanel() {
    const { brushSettings, setBrushSize, setBrushHardness, setBrushOpacity } = useEditorStore();

    return (
        <>
            <div className="sidebar-section">
                <span className="sidebar-section-title">Spot Healing Brush</span>
                <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '12px' }}>
                    Click and drag on blemishes, spots, or unwanted objects to remove them. The tool automatically samples surrounding pixels.
                </p>
                <div style={{
                    padding: '12px',
                    background: 'rgba(99, 102, 241, 0.1)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                    fontSize: '12px',
                    color: 'var(--accent-primary)'
                }}>
                    💡 Tip: Use smaller brush for fine details, larger for bigger areas
                </div>
            </div>
            <div className="sidebar-section">
                <span className="sidebar-section-title">Brush Settings</span>
                <SliderControl
                    label="Size"
                    value={brushSettings.size}
                    min={5}
                    max={150}
                    onChange={setBrushSize}
                />
                <SliderControl
                    label="Hardness"
                    value={brushSettings.hardness}
                    min={0}
                    max={100}
                    onChange={setBrushHardness}
                />
                <SliderControl
                    label="Opacity"
                    value={brushSettings.opacity}
                    min={50}
                    max={100}
                    onChange={setBrushOpacity}
                />
            </div>
        </>
    );
}

function CloneStampPanel() {
    const { cloneStampSettings, setBrushSize, setBrushHardness, setBrushOpacity } = useEditorStore();

    return (
        <>
            <div className="sidebar-section">
                <span className="sidebar-section-title">Clone Stamp</span>
                <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '12px' }}>
                    <strong>Alt+Click</strong> to set source point, then paint to clone that area.
                </p>
                <div style={{
                    padding: '12px',
                    background: 'var(--bg-tertiary)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '13px',
                    color: 'var(--text-secondary)'
                }}>
                    Source: {cloneStampSettings.sourceX !== null
                        ? `(${Math.round(cloneStampSettings.sourceX)}, ${Math.round(cloneStampSettings.sourceY || 0)})`
                        : 'Not set - Alt+Click to set'}
                </div>
            </div>
            <div className="sidebar-section">
                <span className="sidebar-section-title">Brush Settings</span>
                <SliderControl
                    label="Size"
                    value={cloneStampSettings.size}
                    min={5}
                    max={200}
                    onChange={setBrushSize}
                />
                <SliderControl
                    label="Hardness"
                    value={cloneStampSettings.hardness}
                    min={0}
                    max={100}
                    onChange={setBrushHardness}
                />
                <SliderControl
                    label="Opacity"
                    value={cloneStampSettings.opacity}
                    min={0}
                    max={100}
                    onChange={setBrushOpacity}
                />
            </div>
        </>
    );
}


function WatermarkRemoverPanel() {
    const { watermarkRemoverSettings, setWatermarkRemoverSettings } = useEditorStore();

    return (
        <>
            <div className="sidebar-section">
                <span className="sidebar-section-title">Watermark Remover</span>
                <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '12px' }}>
                    Draw over the watermark to remove it. The tool will fill the area using surrounding pixels.
                </p>
            </div>
            <div className="sidebar-section">
                <span className="sidebar-section-title">Settings</span>
                <SliderControl
                    label="Brush Size"
                    value={watermarkRemoverSettings.brushSize}
                    min={5}
                    max={100}
                    onChange={(v) => setWatermarkRemoverSettings({ brushSize: v })}
                />
                <SliderControl
                    label="Patch Quality"
                    value={watermarkRemoverSettings.patchSize}
                    min={5}
                    max={25}
                    onChange={(v) => setWatermarkRemoverSettings({ patchSize: v })}
                />
                <SliderControl
                    label="Iterations"
                    value={watermarkRemoverSettings.iterations}
                    min={1}
                    max={5}
                    onChange={(v) => setWatermarkRemoverSettings({ iterations: v })}
                />
            </div>
        </>
    );
}

function BackgroundRemoverPanel() {
    const { backgroundRemoverSettings, setBackgroundRemoverSettings } = useEditorStore();

    return (
        <>
            <div className="sidebar-section">
                <span className="sidebar-section-title">Background Remover</span>
                <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '12px' }}>
                    Remove background from your image.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '8px', marginBottom: '16px' }}>
                    <button
                        className={`btn ${backgroundRemoverSettings.mode === 'auto' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setBackgroundRemoverSettings({ mode: 'auto' })}
                    >
                        Auto Detect
                    </button>
                </div>
            </div>
            <div className="sidebar-section">
                <span className="sidebar-section-title">Refinement</span>
                <SliderControl
                    label="Threshold"
                    value={backgroundRemoverSettings.threshold}
                    min={0}
                    max={100}
                    onChange={(v) => setBackgroundRemoverSettings({ threshold: v })}
                />
                <SliderControl
                    label="Edge Smoothness"
                    value={backgroundRemoverSettings.edgeBlur}
                    min={0}
                    max={10}
                    onChange={(v) => setBackgroundRemoverSettings({ edgeBlur: v })}
                />
            </div>
            <div className="sidebar-section">
                <button className="btn btn-primary" style={{ width: '100%' }} id="remove-bg-btn">
                    Process Removal
                </button>
            </div>
        </>
    );
}

function TextRemoverPanel() {
    const { textRemoverSettings, setTextRemoverSettings } = useEditorStore();

    return (
        <>
            <div className="sidebar-section">
                <span className="sidebar-section-title">Text Remover</span>
                <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '12px' }}>
                    Remove unwanted text from your images.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
                    <button
                        className={`btn ${textRemoverSettings.mode === 'brush' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setTextRemoverSettings({ mode: 'brush' })}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 13.29C18 16.99 15.31 20 12 20c-3.31 0-6-3.01-6-6.71C6 9.59 8.69 6.58 12 6.58c3.31 0 6 3.01 6 6.71z" opacity="0.3" />
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
                        </svg>
                        Brush
                    </button>
                    <button
                        className={`btn ${textRemoverSettings.mode === 'rectangle' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setTextRemoverSettings({ mode: 'rectangle' })}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                        </svg>
                        Rectangle
                    </button>
                </div>
            </div>

            {textRemoverSettings.mode === 'brush' && (
                <div className="sidebar-section">
                    <span className="sidebar-section-title">Brush Settings</span>
                    <SliderControl
                        label="Size"
                        value={textRemoverSettings.brushSize}
                        min={5}
                        max={100}
                        onChange={(v) => setTextRemoverSettings({ brushSize: v })}
                    />
                </div>
            )}

            {textRemoverSettings.mode === 'rectangle' && (
                <div className="sidebar-section">
                    <div style={{
                        padding: '12px',
                        background: 'var(--bg-tertiary)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '13px',
                        color: 'var(--text-secondary)'
                    }}>
                        Draw a rectangle over the text to automatically remove it.
                    </div>
                </div>
            )}
        </>
    );
}

export default function LeftSidebar() {
    const { activeTool, originalImage } = useEditorStore();

    if (!originalImage) {
        return (
            <aside className="left-sidebar">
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
                            <rect x="3" y="3" width="18" height="18" rx="2" />
                            <circle cx="8.5" cy="8.5" r="1.5" />
                            <polyline points="21 15 16 10 5 21" />
                        </svg>
                        <p>Upload an image to start editing</p>
                    </div>
                </div>
            </aside>
        );
    }

    const renderPanel = () => {
        switch (activeTool) {
            case 'adjustments':
                return <AdjustmentsPanel />;
            case 'rotate':
                return <RotatePanel />;
            case 'crop':
                return <CropPanel />;
            case 'spotHealing':
                return <HealingPanel />;
            case 'cloneStamp':
                return <CloneStampPanel />;
            case 'watermarkRemover':
                return <WatermarkRemoverPanel />;
            case 'backgroundRemover':
                return <BackgroundRemoverPanel />;
            case 'text':
                return <TextRemoverPanel />;
            case 'patch':
                return (
                    <div className="sidebar-section">
                        <span className="sidebar-section-title">Patch Tool</span>
                        <p style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
                            Draw a selection around the area to patch, then drag it to a clean area.
                        </p>
                    </div>
                );
            default:
                return (
                    <div className="sidebar-section">
                        <span className="sidebar-section-title">Quick Actions</span>
                        <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '12px' }}>
                            Select a tool from the toolbar above to get started.
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <button className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="12" cy="12" r="3" />
                                    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                                </svg>
                                Adjust - Enhance your photo
                            </button>
                            <button className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M6.13 1L6 16a2 2 0 0 0 2 2h15" />
                                    <path d="M1 6.13L16 6a2 2 0 0 1 2 2v15" />
                                </svg>
                                Crop - Reframe your image
                            </button>
                            <button className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21.5 2v6h-6" />
                                    <path d="M21.34 15.57a10 10 0 1 1-.57-8.38" />
                                </svg>
                                Rotate - Straighten your photo
                            </button>
                        </div>
                    </div>
                );
        }
    };

    return (
        <aside className="left-sidebar">
            {renderPanel()}
        </aside>
    );
}
