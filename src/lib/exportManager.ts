// PixelForge Studio - Export Manager
// Multi-format export with quality controls and metadata handling

import { ExportSettings, ExportFormat, ImageMetadata } from '@/types/editor';
import { FILE_FORMATS } from '@/lib/constants';

export interface ExportResult {
    blob: Blob;
    url: string;
    filename: string;
    size: number;
    format: ExportFormat;
}

// Export image to blob with specified settings
export async function exportImage(
    canvas: HTMLCanvasElement,
    settings: ExportSettings,
    originalFilename: string,
    metadata?: ImageMetadata
): Promise<ExportResult> {
    const formatInfo = FILE_FORMATS[settings.format];

    // Create output canvas with specified dimensions
    const outputCanvas = document.createElement('canvas');
    outputCanvas.width = settings.width || canvas.width;
    outputCanvas.height = settings.height || canvas.height;

    const ctx = outputCanvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');

    // Draw with appropriate scaling
    ctx.drawImage(canvas, 0, 0, outputCanvas.width, outputCanvas.height);

    // Determine quality (only for lossy formats)
    const quality = settings.format === 'png' ? undefined : settings.quality / 100;

    // Convert to blob
    const blob = await new Promise<Blob>((resolve, reject) => {
        outputCanvas.toBlob(
            (blob) => {
                if (blob) resolve(blob);
                else reject(new Error('Failed to create blob'));
            },
            formatInfo.mimeType,
            quality
        );
    });

    // Generate filename
    const baseName = originalFilename.replace(/\.[^/.]+$/, '');
    const filename = `${baseName}_edited${formatInfo.extension}`;

    // Create URL
    const url = URL.createObjectURL(blob);

    return {
        blob,
        url,
        filename,
        size: blob.size,
        format: settings.format,
    };
}

// Download the exported image
export function downloadExport(result: ExportResult): void {
    const a = document.createElement('a');
    a.href = result.url;
    a.download = result.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// Revoke the blob URL to free memory
export function revokeExport(result: ExportResult): void {
    URL.revokeObjectURL(result.url);
}

// Estimate file size based on settings
export function estimateFileSize(
    width: number,
    height: number,
    format: ExportFormat,
    quality: number
): string {
    const baseSizeKB = (width * height * 3) / 1024;
    let estimatedKB = baseSizeKB;

    switch (format) {
        case 'jpeg':
            estimatedKB = baseSizeKB * (quality / 100) * 0.15;
            break;
        case 'png':
            estimatedKB = baseSizeKB * 0.5;
            break;
        case 'webp':
            estimatedKB = baseSizeKB * (quality / 100) * 0.1;
            break;
        case 'tiff':
            estimatedKB = baseSizeKB * 0.9;
            break;
    }

    if (estimatedKB < 1024) {
        return `~${Math.round(estimatedKB)} KB`;
    } else {
        return `~${(estimatedKB / 1024).toFixed(1)} MB`;
    }
}

// Get suggested export settings based on use case
export function getSuggestedSettings(useCase: 'web' | 'print' | 'archive' | 'social'): Partial<ExportSettings> {
    switch (useCase) {
        case 'web':
            return {
                format: 'webp',
                quality: 85,
                colorSpace: 'srgb',
                stripMetadata: true,
            };
        case 'print':
            return {
                format: 'tiff',
                quality: 100,
                colorSpace: 'adobe-rgb',
                stripMetadata: false,
            };
        case 'archive':
            return {
                format: 'png',
                quality: 100,
                colorSpace: 'srgb',
                stripMetadata: false,
            };
        case 'social':
            return {
                format: 'jpeg',
                quality: 90,
                colorSpace: 'srgb',
                stripMetadata: true,
            };
        default:
            return {};
    }
}

// Format bytes to human readable string
export function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
