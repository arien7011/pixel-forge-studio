// PixelForge Studio - Zustand Store (Fixed)

import { create } from 'zustand';
import {
    EditorState,
    ToolType,
    ImageAdjustments,
    defaultAdjustments,
    CropState,
    BrushSettings,
    CloneStampSettings,
    ExportSettings,
    HistoryEntry,
    ComparisonMode,
    WatermarkRemoverSettings,
    BackgroundRemoverSettings,
    TextRemoverSettings,
} from '@/types/editor';



const defaultBrushSettings: BrushSettings = {
    size: 30,
    hardness: 50,
    opacity: 100,
    flow: 100,
};

const defaultCloneStampSettings: CloneStampSettings = {
    ...defaultBrushSettings,
    sourceX: null,
    sourceY: null,
    aligned: true,
};

const defaultWatermarkRemoverSettings: WatermarkRemoverSettings = {
    patchSize: 9,
    iterations: 3,
    brushSize: 20,
};

const defaultBackgroundRemoverSettings: BackgroundRemoverSettings = {
    threshold: 30,
    edgeBlur: 2,
    mode: 'auto',
};

const defaultTextRemoverSettings: TextRemoverSettings = {
    mode: 'brush',
    brushSize: 20,
};

const defaultExportSettings: ExportSettings = {
    format: 'jpeg',
    quality: 85,
    width: 0,
    height: 0,
    maintainAspectRatio: true,
    stripMetadata: false,
    colorSpace: 'srgb',
};

export const useEditorStore = create<EditorState>((set, get) => ({
    // Image State
    originalImage: null,
    currentImageData: null,
    imageWidth: 0,
    imageHeight: 0,
    fileName: '',
    fileSize: 0,
    rotation: 0,

    // Tool State
    activeTool: 'select',
    brushSettings: defaultBrushSettings,
    cloneStampSettings: defaultCloneStampSettings,
    watermarkRemoverSettings: defaultWatermarkRemoverSettings,
    backgroundRemoverSettings: defaultBackgroundRemoverSettings,
    textRemoverSettings: defaultTextRemoverSettings,

    // Adjustments
    adjustments: { ...defaultAdjustments },

    // Crop
    cropState: null,
    isCropping: false,

    // History
    history: [],
    historyIndex: -1,

    // Watermark
    watermarkSettings: null,

    // Metadata
    metadata: {},

    // Batch
    batchMode: false,
    batchItems: [],
    batchPresets: [],

    // Export
    exportSettings: defaultExportSettings,
    isExportModalOpen: false,

    // Comparison
    comparisonMode: 'slider',
    showComparison: false,

    // UI State
    zoom: 100,
    panX: 0,
    panY: 0,
    isLoading: false,

    // Actions
    setImage: (image: HTMLImageElement, file: File) => {
        // Create initial snapshot
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(image, 0, 0);
            const dataUrl = canvas.toDataURL('image/png');

            set({
                originalImage: image,
                currentImageData: dataUrl,
                imageWidth: image.naturalWidth,
                imageHeight: image.naturalHeight,
                fileName: file.name,
                fileSize: file.size,
                rotation: 0,
                exportSettings: {
                    ...get().exportSettings,
                    width: image.naturalWidth,
                    height: image.naturalHeight,
                },
                adjustments: { ...defaultAdjustments },
                history: [{
                    id: `history-${Date.now()}`,
                    type: 'initial',
                    label: 'Original Image',
                    imageData: null,
                    timestamp: Date.now(),
                    snapshot: dataUrl,
                    adjustments: { ...defaultAdjustments },
                    width: image.naturalWidth,
                    height: image.naturalHeight,
                }],
                historyIndex: 0,
                zoom: 100,
                panX: 0,
                panY: 0,
                isCropping: false,
                cropState: null,
            });
        }
    },

    setActiveTool: (tool: ToolType) => {
        const { activeTool, isCropping } = get();

        // If leaving crop mode without applying, cancel it
        if (activeTool === 'crop' && tool !== 'crop' && isCropping) {
            get().cancelCrop();
        }

        set({ activeTool: tool });

        if (tool === 'crop') {
            const { imageWidth, imageHeight } = get();
            set({
                isCropping: true,
                cropState: {
                    x: 0,
                    y: 0,
                    width: imageWidth,
                    height: imageHeight,
                    rotation: 0,
                    aspectRatio: null,
                },
            });
        }
    },

    setAdjustment: (key: keyof ImageAdjustments, value: number) => {
        set((state) => ({
            adjustments: {
                ...state.adjustments,
                [key]: value,
            },
        }));
    },

    resetAdjustments: () => {
        set({ adjustments: { ...defaultAdjustments } });
    },

    setBrushSize: (size: number) => {
        set((state) => ({
            brushSettings: { ...state.brushSettings, size },
            cloneStampSettings: { ...state.cloneStampSettings, size },
        }));
    },

    setBrushHardness: (hardness: number) => {
        set((state) => ({
            brushSettings: { ...state.brushSettings, hardness },
            cloneStampSettings: { ...state.cloneStampSettings, hardness },
        }));
    },

    setBrushOpacity: (opacity: number) => {
        set((state) => ({
            brushSettings: { ...state.brushSettings, opacity },
            cloneStampSettings: { ...state.cloneStampSettings, opacity },
        }));
    },

    setWatermarkRemoverSettings: (settings: Partial<WatermarkRemoverSettings>) => {
        set((state) => ({
            watermarkRemoverSettings: { ...state.watermarkRemoverSettings, ...settings },
        }));
    },

    setBackgroundRemoverSettings: (settings: Partial<BackgroundRemoverSettings>) => {
        set((state) => ({
            backgroundRemoverSettings: { ...state.backgroundRemoverSettings, ...settings },
        }));
    },

    setTextRemoverSettings: (settings: Partial<TextRemoverSettings>) => {
        set((state) => ({
            textRemoverSettings: { ...state.textRemoverSettings, ...settings },
        }));
    },

    setCropState: (crop: CropState | null) => {
        set({ cropState: crop });
    },

    applyCrop: (croppedDataUrl: string, newWidth: number, newHeight: number) => {
        // Load the cropped image
        const img = new Image();
        img.onload = () => {
            set({
                originalImage: img,
                currentImageData: croppedDataUrl,
                imageWidth: newWidth,
                imageHeight: newHeight,
                isCropping: false,
                cropState: null,
                activeTool: 'select',
                adjustments: { ...defaultAdjustments },
                exportSettings: {
                    ...get().exportSettings,
                    width: newWidth,
                    height: newHeight,
                },
            });

            get().saveSnapshot('Crop');
        };
        img.src = croppedDataUrl;
    },

    cancelCrop: () => {
        set({ isCropping: false, cropState: null });
    },

    setRotation: (rotation: number) => {
        set({ rotation: rotation % 360 });
    },

    rotateImage: (degrees: number) => {
        const { originalImage, currentImageData, imageWidth, imageHeight, adjustments } = get();
        if (!currentImageData) return;

        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // For 90 or 270 degree rotation, swap dimensions
            const isVerticalRotation = Math.abs(degrees) === 90 || Math.abs(degrees) === 270;
            canvas.width = isVerticalRotation ? img.height : img.width;
            canvas.height = isVerticalRotation ? img.width : img.height;

            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((degrees * Math.PI) / 180);
            ctx.drawImage(img, -img.width / 2, -img.height / 2);

            const newDataUrl = canvas.toDataURL('image/png');

            // Create new image for originalImage
            const newImg = new Image();
            newImg.onload = () => {
                set({
                    originalImage: newImg,
                    currentImageData: newDataUrl,
                    imageWidth: canvas.width,
                    imageHeight: canvas.height,
                    adjustments: { ...defaultAdjustments },
                    exportSettings: {
                        ...get().exportSettings,
                        width: canvas.width,
                        height: canvas.height,
                    },
                });

                get().saveSnapshot(`Rotate ${degrees > 0 ? 'CW' : 'CCW'}`);
            };
            newImg.src = newDataUrl;
        };
        img.src = currentImageData;
    },

    setZoom: (zoom: number) => {
        set({ zoom: Math.max(10, Math.min(800, zoom)) });
    },

    undo: () => {
        const { historyIndex, history } = get();
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            get().restoreSnapshot(newIndex);
        }
    },

    redo: () => {
        const { historyIndex, history } = get();
        if (historyIndex < history.length - 1) {
            const newIndex = historyIndex + 1;
            get().restoreSnapshot(newIndex);
        }
    },

    addToHistory: (entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => {
        const { history, historyIndex, currentImageData, adjustments, imageWidth, imageHeight } = get();

        const newEntry: HistoryEntry & { snapshot?: string; adjustments?: ImageAdjustments; width?: number; height?: number } = {
            ...entry,
            id: `history-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
            timestamp: Date.now(),
            snapshot: currentImageData || undefined,
            adjustments: { ...adjustments },
            width: imageWidth,
            height: imageHeight,
        };

        // Remove future entries if we're in the middle of history
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newEntry);

        // Keep only last 30 entries to save memory
        if (newHistory.length > 30) {
            newHistory.shift();
        }

        set({
            history: newHistory,
            historyIndex: newHistory.length - 1,
        });
    },

    saveSnapshot: (label: string) => {
        get().addToHistory({
            type: 'edit',
            label,
            imageData: null,
        });
    },

    restoreSnapshot: (index: number) => {
        const { history } = get();
        const entry = history[index] as HistoryEntry & { snapshot?: string; adjustments?: ImageAdjustments; width?: number; height?: number };

        if (entry && entry.snapshot) {
            const img = new Image();
            img.onload = () => {
                set({
                    originalImage: img,
                    currentImageData: entry.snapshot,
                    imageWidth: entry.width || img.width,
                    imageHeight: entry.height || img.height,
                    adjustments: entry.adjustments || { ...defaultAdjustments },
                    historyIndex: index,
                });
            };
            img.src = entry.snapshot;
        } else {
            set({ historyIndex: index });
        }
    },

    updateCurrentImageData: (dataUrl: string) => {
        set({ currentImageData: dataUrl });
    },

    setExportSettings: (settings: Partial<ExportSettings>) => {
        set((state) => ({
            exportSettings: { ...state.exportSettings, ...settings },
        }));
    },

    toggleExportModal: () => {
        set((state) => ({ isExportModalOpen: !state.isExportModalOpen }));
    },

    setComparisonMode: (mode: ComparisonMode) => {
        set({ comparisonMode: mode });
    },

    toggleComparison: () => {
        set((state) => ({ showComparison: !state.showComparison }));
    },

    reset: () => {
        set({
            originalImage: null,
            currentImageData: null,
            imageWidth: 0,
            imageHeight: 0,
            fileName: '',
            fileSize: 0,
            rotation: 0,
            activeTool: 'select',
            brushSettings: defaultBrushSettings,
            cloneStampSettings: defaultCloneStampSettings,
            watermarkRemoverSettings: defaultWatermarkRemoverSettings,
            backgroundRemoverSettings: defaultBackgroundRemoverSettings,
            textRemoverSettings: defaultTextRemoverSettings,
            adjustments: { ...defaultAdjustments },
            cropState: null,
            isCropping: false,
            history: [],
            historyIndex: -1,
            exportSettings: defaultExportSettings,
            isExportModalOpen: false,
            zoom: 100,
            panX: 0,
            panY: 0,
            isLoading: false,
        });
    },
}));
