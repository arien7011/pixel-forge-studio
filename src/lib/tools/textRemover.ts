// PixelForge Studio - Text Remover Tool
// Uses inpainting technique to remove text from images
// Currently reuses the Watermark Remover logic as the underlying algorithm is similar (inpainting)

import { Rect, Point } from '@/types/editor';
import { removeWatermark } from './watermarkRemover';

interface TextRemoverOptions {
    brushSize: number;
    // We can add specific text removal optimizations here later
}

// Wrapper around watermark remover for now
export function removeText(
    imageData: ImageData,
    selection: Rect,
    options: Partial<TextRemoverOptions> = {}
): ImageData {
    // Forward to watermark remover which implements the inpainting logic
    // We use slightly more aggressive settings by default for text
    return removeWatermark(imageData, selection, {
        patchSize: 11, // Slightly larger patch size for text
        iterations: 4, // More iterations for better coverage
    });
}
