// PixelForge Studio - TypeScript Types

export type ToolType =
  | 'select'
  | 'crop'
  | 'rotate'
  | 'adjustments'
  | 'spotHealing'
  | 'watermarkRemover'
  | 'backgroundRemover'
  | 'cloneStamp'
  | 'patch'
  | 'text'
  | 'export';

// Aspect Ratio Presets
export interface AspectRatioPreset {
  name: string;
  ratio: number | null; // null = freeform
  width?: number;
  height?: number;
  category: 'social' | 'print' | 'display' | 'custom';
}

// Image Adjustments
export interface ImageAdjustments {
  brightness: number;      // -100 to 100
  contrast: number;        // -100 to 100
  saturation: number;      // -100 to 100
  exposure: number;        // -100 to 100
  highlights: number;      // -100 to 100
  shadows: number;         // -100 to 100
  temperature: number;     // -100 to 100
  tint: number;            // -100 to 100
  vibrance: number;        // -100 to 100
  clarity: number;         // -100 to 100
  sharpness: number;       // 0 to 100
  vignette: number;        // 0 to 100
}

// Default Adjustments
export const defaultAdjustments: ImageAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  exposure: 0,
  highlights: 0,
  shadows: 0,
  temperature: 0,
  tint: 0,
  vibrance: 0,
  clarity: 0,
  sharpness: 0,
  vignette: 0,
};

// Crop State
export interface CropState {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  aspectRatio: number | null;
}

// Watermark Remover Settings
export interface WatermarkRemoverSettings {
  patchSize: number;       // 5 to 50
  iterations: number;      // 1 to 10
  brushSize: number;       // 5 to 100
}

// Background Remover Settings
export interface BackgroundRemoverSettings {
  threshold: number;       // 0 to 100
  edgeBlur: number;        // 0 to 20
  mode: 'auto' | 'color' | 'edges';
}

// Text Remover Settings
export interface TextRemoverSettings {
  mode: 'brush' | 'rectangle';
  brushSize: number;       // 5 to 100
}

// Brush Settings
export interface BrushSettings {
  size: number;           // 1 to 500
  hardness: number;       // 0 to 100
  opacity: number;        // 0 to 100
  flow: number;           // 0 to 100
}

// Clone Stamp Settings
export interface CloneStampSettings extends BrushSettings {
  sourceX: number | null;
  sourceY: number | null;
  aligned: boolean;
}


// History Entry
export interface HistoryEntry {
  id: string;
  type: string;
  label: string;
  timestamp: number;
  imageData: ImageData | null;
  thumbnail?: string;
  snapshot?: string; // base64 data URL for undo/redo
  adjustments?: ImageAdjustments;
  width?: number;
  height?: number;
}

// Export Settings
export type ExportFormat = 'jpeg' | 'png' | 'webp' | 'tiff';

export interface ExportSettings {
  format: ExportFormat;
  quality: number;         // 1 to 100
  width: number;
  height: number;
  maintainAspectRatio: boolean;
  stripMetadata: boolean;
  colorSpace: 'srgb' | 'adobe-rgb' | 'display-p3';
}

// Watermark Settings
export interface TextWatermark {
  type: 'text';
  text: string;
  font: string;
  fontSize: number;
  color: string;
  opacity: number;
  position: WatermarkPosition;
  rotation: number;
}

export interface ImageWatermark {
  type: 'image';
  imageUrl: string;
  scale: number;
  opacity: number;
  position: WatermarkPosition;
  tile: boolean;
}

export type WatermarkPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'center-left'
  | 'center'
  | 'center-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type WatermarkSettings = TextWatermark | ImageWatermark | null;

// Metadata
export interface ImageMetadata {
  // EXIF
  make?: string;
  model?: string;
  exposureTime?: string;
  fNumber?: number;
  iso?: number;
  focalLength?: number;
  dateTime?: string;
  gpsLatitude?: number;
  gpsLongitude?: number;

  // IPTC
  title?: string;
  caption?: string;
  keywords?: string[];
  copyright?: string;
  creator?: string;

  // Custom
  customFields?: Record<string, string>;
}

// Batch Processing
export interface BatchItem {
  id: string;
  file: File;
  name: string;
  status: 'pending' | 'processing' | 'complete' | 'error';
  progress: number;
  thumbnail?: string;
  error?: string;
}

export interface BatchPreset {
  id: string;
  name: string;
  adjustments: Partial<ImageAdjustments>;
  exportSettings: Partial<ExportSettings>;
  watermark?: WatermarkSettings;
}

// Comparison Mode
export type ComparisonMode = 'toggle' | 'slider' | 'side-by-side' | 'hover';

// Editor State (for Zustand)
export interface EditorState {
  // Image State
  originalImage: HTMLImageElement | null;
  currentImageData: string | null; // base64 data URL for current state
  imageWidth: number;
  imageHeight: number;
  fileName: string;
  fileSize: number;
  rotation: number;

  // Tool State
  activeTool: ToolType;
  brushSettings: BrushSettings;
  cloneStampSettings: CloneStampSettings;
  watermarkRemoverSettings: WatermarkRemoverSettings;
  backgroundRemoverSettings: BackgroundRemoverSettings;
  textRemoverSettings: TextRemoverSettings;

  // Adjustments
  adjustments: ImageAdjustments;

  // Crop
  cropState: CropState | null;
  isCropping: boolean;

  // History
  history: HistoryEntry[];
  historyIndex: number;

  // Export
  exportSettings: ExportSettings;
  isExportModalOpen: boolean;

  // Watermark
  watermarkSettings: WatermarkSettings;

  // Metadata
  metadata: ImageMetadata;

  // Batch
  batchMode: boolean;
  batchItems: BatchItem[];
  batchPresets: BatchPreset[];

  // Comparison
  comparisonMode: ComparisonMode;
  showComparison: boolean;

  // UI State
  zoom: number;
  panX: number;
  panY: number;
  isLoading: boolean;

  // Actions
  setImage: (image: HTMLImageElement, file: File) => void;
  setActiveTool: (tool: ToolType) => void;
  setAdjustment: (key: keyof ImageAdjustments, value: number) => void;
  resetAdjustments: () => void;
  setBrushSize: (size: number) => void;
  setBrushHardness: (hardness: number) => void;
  setBrushOpacity: (opacity: number) => void;
  setWatermarkRemoverSettings: (settings: Partial<WatermarkRemoverSettings>) => void;
  setBackgroundRemoverSettings: (settings: Partial<BackgroundRemoverSettings>) => void;
  setTextRemoverSettings: (settings: Partial<TextRemoverSettings>) => void;
  setCropState: (crop: CropState | null) => void;
  applyCrop: (croppedDataUrl: string, newWidth: number, newHeight: number) => void;
  cancelCrop: () => void;
  setRotation: (rotation: number) => void;
  rotateImage: (degrees: number) => void;
  setZoom: (zoom: number) => void;
  undo: () => void;
  redo: () => void;
  addToHistory: (entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => void;
  saveSnapshot: (label: string) => void;
  restoreSnapshot: (index: number) => void;
  updateCurrentImageData: (dataUrl: string) => void;
  setExportSettings: (settings: Partial<ExportSettings>) => void;
  toggleExportModal: () => void;
  setComparisonMode: (mode: ComparisonMode) => void;
  toggleComparison: () => void;
  reset: () => void;
}

// Canvas Context with additional properties
export interface CanvasContext {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
}

// Point for drawing operations
export interface Point {
  x: number;
  y: number;
}

// Rectangle for selections
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Color
export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

// Filter function type
export type FilterFunction = (imageData: ImageData, ...args: number[]) => ImageData;

// Resize algorithm
export type ResizeAlgorithm = 'bilinear' | 'bicubic' | 'lanczos';
