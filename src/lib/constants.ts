// PixelForge Studio - Constants

import { AspectRatioPreset } from '@/types/editor';

// Aspect Ratio Presets
export const ASPECT_RATIO_PRESETS: AspectRatioPreset[] = [
    // Freeform
    { name: 'Freeform', ratio: null, category: 'custom' },

    // Social Media
    { name: 'Instagram Post', ratio: 1, category: 'social' },
    { name: 'Instagram Story', ratio: 9 / 16, width: 1080, height: 1920, category: 'social' },
    { name: 'Facebook Cover', ratio: 820 / 312, width: 820, height: 312, category: 'social' },
    { name: 'Twitter Header', ratio: 1500 / 500, width: 1500, height: 500, category: 'social' },
    { name: 'LinkedIn Post', ratio: 1200 / 627, width: 1200, height: 627, category: 'social' },
    { name: 'YouTube Thumbnail', ratio: 16 / 9, width: 1280, height: 720, category: 'social' },
    { name: 'Pinterest Pin', ratio: 2 / 3, width: 1000, height: 1500, category: 'social' },

    // Print
    { name: '4×6"', ratio: 6 / 4, category: 'print' },
    { name: '5×7"', ratio: 7 / 5, category: 'print' },
    { name: '8×10"', ratio: 10 / 8, category: 'print' },
    { name: 'A4', ratio: 297 / 210, category: 'print' },
    { name: 'Letter', ratio: 11 / 8.5, category: 'print' },

    // Display
    { name: '16:9 Widescreen', ratio: 16 / 9, category: 'display' },
    { name: '16:10 Display', ratio: 16 / 10, category: 'display' },
    { name: '21:9 Ultrawide', ratio: 21 / 9, category: 'display' },
    { name: '4:3 Standard', ratio: 4 / 3, category: 'display' },
    { name: '3:2 Classic', ratio: 3 / 2, category: 'display' },
];

// Resize Presets
export const RESIZE_PRESETS = {
    web: [
        { name: 'Small (800px)', width: 800, category: 'web' },
        { name: 'Medium (1200px)', width: 1200, category: 'web' },
        { name: 'Large (1920px)', width: 1920, category: 'web' },
        { name: 'Full HD (1920×1080)', width: 1920, height: 1080, category: 'web' },
        { name: '4K (3840×2160)', width: 3840, height: 2160, category: 'web' },
    ],
    social: [
        { name: 'Instagram Post', width: 1080, height: 1080, category: 'social' },
        { name: 'Instagram Story', width: 1080, height: 1920, category: 'social' },
        { name: 'Facebook Post', width: 1200, height: 630, category: 'social' },
        { name: 'Twitter Post', width: 1200, height: 675, category: 'social' },
        { name: 'LinkedIn Post', width: 1200, height: 627, category: 'social' },
    ],
    thumbnail: [
        { name: 'Tiny (100px)', width: 100, height: 100, category: 'thumbnail' },
        { name: 'Small (150px)', width: 150, height: 150, category: 'thumbnail' },
        { name: 'Medium (300px)', width: 300, height: 300, category: 'thumbnail' },
        { name: 'Large (500px)', width: 500, height: 500, category: 'thumbnail' },
    ],
};

// Keyboard Shortcuts
export const KEYBOARD_SHORTCUTS = {
    // General
    'ctrl+z': { action: 'undo', label: 'Undo' },
    'ctrl+shift+z': { action: 'redo', label: 'Redo' },
    'ctrl+y': { action: 'redo', label: 'Redo' },
    'ctrl+s': { action: 'export', label: 'Export' },
    'ctrl+shift+s': { action: 'exportAs', label: 'Export As' },
    'ctrl+o': { action: 'open', label: 'Open Image' },

    // Tools
    'v': { action: 'selectTool', tool: 'select', label: 'Select Tool' },
    'c': { action: 'selectTool', tool: 'crop', label: 'Crop Tool' },
    'r': { action: 'selectTool', tool: 'rotate', label: 'Rotate Tool' },
    'j': { action: 'selectTool', tool: 'spotHealing', label: 'Spot Healing' },
    's': { action: 'selectTool', tool: 'cloneStamp', label: 'Clone Stamp' },
    'p': { action: 'selectTool', tool: 'patch', label: 'Patch Tool' },
    'w': { action: 'selectTool', tool: 'watermarkRemover', label: 'Watermark Remover' },
    'd': { action: 'selectTool', tool: 'backgroundRemover', label: 'Background Remover' },

    // View
    'ctrl+0': { action: 'fitToScreen', label: 'Fit to Screen' },
    'ctrl+1': { action: 'zoom100', label: 'Zoom 100%' },
    'ctrl+=': { action: 'zoomIn', label: 'Zoom In' },
    'ctrl+-': { action: 'zoomOut', label: 'Zoom Out' },
    'space': { action: 'panMode', label: 'Pan Mode (hold)' },
    'b': { action: 'toggleComparison', label: 'Toggle Comparison' },

    // Crop
    'enter': { action: 'applyCrop', label: 'Apply Crop' },
    'escape': { action: 'cancelCrop', label: 'Cancel Crop' },

    // Brush
    '[': { action: 'decreaseBrushSize', label: 'Decrease Brush Size' },
    ']': { action: 'increaseBrushSize', label: 'Increase Brush Size' },
};

// File Format Info
export const FILE_FORMATS = {
    jpeg: {
        label: 'JPEG',
        extension: '.jpg',
        mimeType: 'image/jpeg',
        supportsTransparency: false,
        supportsAnimation: false,
        description: 'Best for photographs, smaller file size',
    },
    png: {
        label: 'PNG',
        extension: '.png',
        mimeType: 'image/png',
        supportsTransparency: true,
        supportsAnimation: false,
        description: 'Best for graphics with transparency',
    },
    webp: {
        label: 'WebP',
        extension: '.webp',
        mimeType: 'image/webp',
        supportsTransparency: true,
        supportsAnimation: true,
        description: 'Modern format, excellent compression',
    },
    tiff: {
        label: 'TIFF',
        extension: '.tiff',
        mimeType: 'image/tiff',
        supportsTransparency: true,
        supportsAnimation: false,
        description: 'Archival quality, large file size',
    },
};

// Color Space Info
export const COLOR_SPACES = {
    srgb: {
        label: 'sRGB',
        description: 'Standard for web and most displays',
    },
    'adobe-rgb': {
        label: 'Adobe RGB',
        description: 'Wider gamut, best for print',
    },
    'display-p3': {
        label: 'Display P3',
        description: 'Wide gamut for modern displays',
    },
};

// Supported Import Formats
export const SUPPORTED_IMPORT_FORMATS = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/bmp',
    'image/svg+xml',
    'image/tiff',
    'image/heic',
    'image/heif',
];

// Max File Size (in bytes) - 50MB
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

// Max Image Dimensions
export const MAX_IMAGE_DIMENSION = 8000;

// History Limit
export const MAX_HISTORY_ENTRIES = 50;

// Tool Labels
export const TOOL_LABELS: Record<string, string> = {
    select: 'Select',
    crop: 'Crop',
    rotate: 'Rotate',
    adjustments: 'Adjustments',
    spotHealing: 'Spot Healing',
    cloneStamp: 'Clone Stamp',
    patch: 'Patch',
    watermarkRemover: 'Watermark Remover',
    backgroundRemover: 'Remove Background',
    text: 'Text',
    export: 'Export',
};

// Adjustment Labels
export const ADJUSTMENT_LABELS: Record<string, { label: string; min: number; max: number }> = {
    brightness: { label: 'Brightness', min: -100, max: 100 },
    contrast: { label: 'Contrast', min: -100, max: 100 },
    saturation: { label: 'Saturation', min: -100, max: 100 },
    exposure: { label: 'Exposure', min: -100, max: 100 },
    highlights: { label: 'Highlights', min: -100, max: 100 },
    shadows: { label: 'Shadows', min: -100, max: 100 },
    temperature: { label: 'Temperature', min: -100, max: 100 },
    tint: { label: 'Tint', min: -100, max: 100 },
    vibrance: { label: 'Vibrance', min: -100, max: 100 },
    clarity: { label: 'Clarity', min: -100, max: 100 },
    sharpness: { label: 'Sharpness', min: 0, max: 100 },
    vignette: { label: 'Vignette', min: 0, max: 100 },
};
