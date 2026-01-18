// PixelForge Studio - Batch Processor
// Batch processing with Web Workers for parallel operations

import { BatchItem, BatchPreset, ExportSettings, ImageAdjustments } from '@/types/editor';
import { applyAllAdjustments } from './imageFilters';
import { exportImage, ExportResult } from './exportManager';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

export interface BatchProcessorCallbacks {
    onProgress?: (itemId: string, progress: number) => void;
    onItemComplete?: (itemId: string, result: ExportResult) => void;
    onItemError?: (itemId: string, error: Error) => void;
    onComplete?: (results: ExportResult[]) => void;
}

// Process a single image
async function processImage(
    file: File,
    adjustments: Partial<ImageAdjustments>,
    exportSettings: Partial<ExportSettings>,
    callbacks?: BatchProcessorCallbacks
): Promise<ExportResult> {
    // Load image
    const img = new Image();
    const url = URL.createObjectURL(file);

    await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error(`Failed to load image: ${file.name}`));
        img.src = url;
    });

    URL.revokeObjectURL(url);

    // Create canvas
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');

    // Draw original image
    ctx.drawImage(img, 0, 0);

    // Apply adjustments if any
    const defaultAdjustments: ImageAdjustments = {
        brightness: 0, contrast: 0, saturation: 0, exposure: 0,
        highlights: 0, shadows: 0, temperature: 0, tint: 0,
        vibrance: 0, clarity: 0, sharpness: 0, vignette: 0,
    };

    const mergedAdjustments = { ...defaultAdjustments, ...adjustments };
    const hasAdjustments = Object.values(adjustments).some(v => v !== 0);

    if (hasAdjustments) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const adjustedData = applyAllAdjustments(imageData, mergedAdjustments);
        ctx.putImageData(adjustedData, 0, 0);
    }

    // Export with settings
    const defaultExportSettings: ExportSettings = {
        format: 'jpeg',
        quality: 85,
        width: canvas.width,
        height: canvas.height,
        maintainAspectRatio: true,
        stripMetadata: false,
        colorSpace: 'srgb',
    };

    const mergedExportSettings = { ...defaultExportSettings, ...exportSettings };

    return exportImage(canvas, mergedExportSettings, file.name);
}

// Process multiple images with a preset
export async function processBatch(
    items: BatchItem[],
    preset: BatchPreset,
    callbacks?: BatchProcessorCallbacks
): Promise<ExportResult[]> {
    const results: ExportResult[] = [];

    for (const item of items) {
        try {
            callbacks?.onProgress?.(item.id, 0);

            const result = await processImage(
                item.file,
                preset.adjustments,
                preset.exportSettings,
                callbacks
            );

            results.push(result);
            callbacks?.onProgress?.(item.id, 100);
            callbacks?.onItemComplete?.(item.id, result);
        } catch (error) {
            callbacks?.onItemError?.(item.id, error as Error);
        }
    }

    callbacks?.onComplete?.(results);
    return results;
}

// Download all results as a ZIP file
export async function downloadBatchAsZip(
    results: ExportResult[],
    zipFilename: string = 'pixelforge_batch_export.zip'
): Promise<void> {
    const zip = new JSZip();

    for (const result of results) {
        zip.file(result.filename, result.blob);
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    saveAs(zipBlob, zipFilename);
}

// Download results individually
export function downloadBatchIndividually(results: ExportResult[]): void {
    results.forEach((result, index) => {
        // Stagger downloads slightly to avoid browser blocking
        setTimeout(() => {
            const a = document.createElement('a');
            a.href = result.url;
            a.download = result.filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }, index * 200);
    });
}

// Revoke all blob URLs
export function cleanupBatch(results: ExportResult[]): void {
    results.forEach(result => {
        URL.revokeObjectURL(result.url);
    });
}

// Create batch items from files
export function createBatchItems(files: FileList | File[]): BatchItem[] {
    const fileArray = Array.from(files);

    return fileArray.map((file, index) => ({
        id: `batch-${Date.now()}-${index}`,
        file,
        name: file.name,
        status: 'pending' as const,
        progress: 0,
    }));
}

// Create a batch preset from current adjustments
export function createPresetFromAdjustments(
    name: string,
    adjustments: Partial<ImageAdjustments>,
    exportSettings: Partial<ExportSettings>
): BatchPreset {
    return {
        id: `preset-${Date.now()}`,
        name,
        adjustments,
        exportSettings,
    };
}

// Get thumbnail for batch item
export async function generateThumbnail(file: File, maxSize: number = 100): Promise<string> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);

        img.onload = () => {
            const canvas = document.createElement('canvas');
            const scale = Math.min(maxSize / img.width, maxSize / img.height);
            canvas.width = img.width * scale;
            canvas.height = img.height * scale;

            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.7));
            } else {
                reject(new Error('Could not get canvas context'));
            }

            URL.revokeObjectURL(url);
        };

        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error(`Failed to load: ${file.name}`));
        };

        img.src = url;
    });
}

// Run processing in a Web Worker (if available)
export function supportsWebWorker(): boolean {
    return typeof Worker !== 'undefined';
}
