// PixelForge Studio - Image Filters

import { ImageAdjustments, RGBA, HSL } from '@/types/editor';

// Convert RGB to HSL
export function rgbToHsl(r: number, g: number, b: number): HSL {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

        switch (max) {
            case r:
                h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
                break;
            case g:
                h = ((b - r) / d + 2) / 6;
                break;
            case b:
                h = ((r - g) / d + 4) / 6;
                break;
        }
    }

    return { h: h * 360, s: s * 100, l: l * 100 };
}

// Convert HSL to RGB
export function hslToRgb(h: number, s: number, l: number): RGBA {
    h /= 360;
    s /= 100;
    l /= 100;

    let r, g, b;

    if (s === 0) {
        r = g = b = l;
    } else {
        const hue2rgb = (p: number, q: number, t: number) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };

        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1 / 3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1 / 3);
    }

    return {
        r: Math.round(r * 255),
        g: Math.round(g * 255),
        b: Math.round(b * 255),
        a: 255,
    };
}

// Clamp value between min and max
function clamp(value: number, min: number = 0, max: number = 255): number {
    return Math.min(max, Math.max(min, value));
}

// Apply brightness adjustment
export function applyBrightness(data: Uint8ClampedArray, brightness: number): void {
    const factor = brightness * 2.55; // Convert -100..100 to -255..255
    for (let i = 0; i < data.length; i += 4) {
        data[i] = clamp(data[i] + factor);
        data[i + 1] = clamp(data[i + 1] + factor);
        data[i + 2] = clamp(data[i + 2] + factor);
    }
}

// Apply contrast adjustment
export function applyContrast(data: Uint8ClampedArray, contrast: number): void {
    const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
    for (let i = 0; i < data.length; i += 4) {
        data[i] = clamp(factor * (data[i] - 128) + 128);
        data[i + 1] = clamp(factor * (data[i + 1] - 128) + 128);
        data[i + 2] = clamp(factor * (data[i + 2] - 128) + 128);
    }
}

// Apply saturation adjustment
export function applySaturation(data: Uint8ClampedArray, saturation: number): void {
    const factor = 1 + saturation / 100;
    for (let i = 0; i < data.length; i += 4) {
        const gray = 0.2989 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        data[i] = clamp(gray + factor * (data[i] - gray));
        data[i + 1] = clamp(gray + factor * (data[i + 1] - gray));
        data[i + 2] = clamp(gray + factor * (data[i + 2] - gray));
    }
}

// Apply exposure adjustment
export function applyExposure(data: Uint8ClampedArray, exposure: number): void {
    const factor = Math.pow(2, exposure / 50);
    for (let i = 0; i < data.length; i += 4) {
        data[i] = clamp(data[i] * factor);
        data[i + 1] = clamp(data[i + 1] * factor);
        data[i + 2] = clamp(data[i + 2] * factor);
    }
}

// Apply temperature adjustment (warm/cool)
export function applyTemperature(data: Uint8ClampedArray, temperature: number): void {
    const factor = temperature / 100;
    for (let i = 0; i < data.length; i += 4) {
        // Warm: increase red, decrease blue
        // Cool: decrease red, increase blue
        data[i] = clamp(data[i] + factor * 30); // Red
        data[i + 2] = clamp(data[i + 2] - factor * 30); // Blue
    }
}

// Apply tint adjustment (green/magenta)
export function applyTint(data: Uint8ClampedArray, tint: number): void {
    const factor = tint / 100;
    for (let i = 0; i < data.length; i += 4) {
        // Positive: magenta (more red, less green)
        // Negative: green (less red, more green)
        data[i] = clamp(data[i] + factor * 20); // Red
        data[i + 1] = clamp(data[i + 1] - factor * 20); // Green
    }
}

// Apply vibrance adjustment (smart saturation)
export function applyVibrance(data: Uint8ClampedArray, vibrance: number): void {
    const factor = vibrance / 100;
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const sat = (max - min) / 255;

        // Apply more saturation to less saturated pixels
        const adjustment = factor * (1 - sat) * 0.5;
        const gray = 0.2989 * r + 0.587 * g + 0.114 * b;

        data[i] = clamp(gray + (1 + adjustment) * (r - gray));
        data[i + 1] = clamp(gray + (1 + adjustment) * (g - gray));
        data[i + 2] = clamp(gray + (1 + adjustment) * (b - gray));
    }
}

// Apply highlights adjustment
export function applyHighlights(data: Uint8ClampedArray, highlights: number): void {
    const factor = highlights / 100;
    for (let i = 0; i < data.length; i += 4) {
        const luminance = 0.2989 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (luminance > 128) {
            const highlightFactor = ((luminance - 128) / 127) * factor * 50;
            data[i] = clamp(data[i] + highlightFactor);
            data[i + 1] = clamp(data[i + 1] + highlightFactor);
            data[i + 2] = clamp(data[i + 2] + highlightFactor);
        }
    }
}

// Apply shadows adjustment
export function applyShadows(data: Uint8ClampedArray, shadows: number): void {
    const factor = shadows / 100;
    for (let i = 0; i < data.length; i += 4) {
        const luminance = 0.2989 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (luminance < 128) {
            const shadowFactor = ((128 - luminance) / 128) * factor * 50;
            data[i] = clamp(data[i] + shadowFactor);
            data[i + 1] = clamp(data[i + 1] + shadowFactor);
            data[i + 2] = clamp(data[i + 2] + shadowFactor);
        }
    }
}

// Apply clarity (local contrast enhancement)
export function applyClarity(imageData: ImageData, clarity: number): ImageData {
    if (clarity === 0) return imageData;

    const { data, width, height } = imageData;
    const output = new Uint8ClampedArray(data);
    const factor = clarity / 100;
    const radius = 2;

    for (let y = radius; y < height - radius; y++) {
        for (let x = radius; x < width - radius; x++) {
            const i = (y * width + x) * 4;

            // Calculate local average
            let sumR = 0, sumG = 0, sumB = 0, count = 0;
            for (let dy = -radius; dy <= radius; dy++) {
                for (let dx = -radius; dx <= radius; dx++) {
                    const ni = ((y + dy) * width + (x + dx)) * 4;
                    sumR += data[ni];
                    sumG += data[ni + 1];
                    sumB += data[ni + 2];
                    count++;
                }
            }

            const avgR = sumR / count;
            const avgG = sumG / count;
            const avgB = sumB / count;

            // Enhance difference from local average
            output[i] = clamp(data[i] + factor * (data[i] - avgR));
            output[i + 1] = clamp(data[i + 1] + factor * (data[i + 1] - avgG));
            output[i + 2] = clamp(data[i + 2] + factor * (data[i + 2] - avgB));
        }
    }

    return new ImageData(output, width, height);
}

// Apply sharpness using unsharp mask
export function applySharpness(imageData: ImageData, sharpness: number): ImageData {
    if (sharpness === 0) return imageData;

    const { data, width, height } = imageData;
    const output = new Uint8ClampedArray(data);
    const factor = sharpness / 50;

    // Simple 3x3 sharpen kernel
    const kernel = [
        0, -1, 0,
        -1, 5, -1,
        0, -1, 0
    ];

    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            const i = (y * width + x) * 4;

            let sumR = 0, sumG = 0, sumB = 0;
            let ki = 0;

            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    const ni = ((y + dy) * width + (x + dx)) * 4;
                    const k = kernel[ki++];
                    sumR += data[ni] * k;
                    sumG += data[ni + 1] * k;
                    sumB += data[ni + 2] * k;
                }
            }

            // Blend original with sharpened based on factor
            output[i] = clamp(data[i] + factor * (sumR - data[i]));
            output[i + 1] = clamp(data[i + 1] + factor * (sumG - data[i + 1]));
            output[i + 2] = clamp(data[i + 2] + factor * (sumB - data[i + 2]));
        }
    }

    return new ImageData(output, width, height);
}

// Apply vignette effect
export function applyVignette(imageData: ImageData, vignette: number): ImageData {
    if (vignette === 0) return imageData;

    const { data, width, height } = imageData;
    const output = new Uint8ClampedArray(data);
    const centerX = width / 2;
    const centerY = height / 2;
    const maxDistance = Math.sqrt(centerX * centerX + centerY * centerY);
    const factor = vignette / 100;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const dx = x - centerX;
            const dy = y - centerY;
            const distance = Math.sqrt(dx * dx + dy * dy) / maxDistance;
            const vignetteAmount = 1 - Math.pow(distance, 2) * factor;

            output[i] = clamp(data[i] * vignetteAmount);
            output[i + 1] = clamp(data[i + 1] * vignetteAmount);
            output[i + 2] = clamp(data[i + 2] * vignetteAmount);
        }
    }

    return new ImageData(output, width, height);
}

// Apply all adjustments to image data
export function applyAllAdjustments(
    sourceImageData: ImageData,
    adjustments: ImageAdjustments
): ImageData {
    // Create a copy of the image data
    const imageData = new ImageData(
        new Uint8ClampedArray(sourceImageData.data),
        sourceImageData.width,
        sourceImageData.height
    );
    const data = imageData.data;

    // Apply basic adjustments
    if (adjustments.brightness !== 0) applyBrightness(data, adjustments.brightness);
    if (adjustments.contrast !== 0) applyContrast(data, adjustments.contrast);
    if (adjustments.saturation !== 0) applySaturation(data, adjustments.saturation);
    if (adjustments.exposure !== 0) applyExposure(data, adjustments.exposure);
    if (adjustments.temperature !== 0) applyTemperature(data, adjustments.temperature);
    if (adjustments.tint !== 0) applyTint(data, adjustments.tint);
    if (adjustments.vibrance !== 0) applyVibrance(data, adjustments.vibrance);
    if (adjustments.highlights !== 0) applyHighlights(data, adjustments.highlights);
    if (adjustments.shadows !== 0) applyShadows(data, adjustments.shadows);

    // Apply filters that need full image data
    let result = imageData;
    if (adjustments.clarity !== 0) result = applyClarity(result, adjustments.clarity);
    if (adjustments.sharpness !== 0) result = applySharpness(result, adjustments.sharpness);
    if (adjustments.vignette !== 0) result = applyVignette(result, adjustments.vignette);

    return result;
}

// Grayscale filter
export function grayscale(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += 4) {
        const gray = 0.2989 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        data[i] = gray;
        data[i + 1] = gray;
        data[i + 2] = gray;
    }
}

// Sepia filter
export function sepia(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        data[i] = clamp(r * 0.393 + g * 0.769 + b * 0.189);
        data[i + 1] = clamp(r * 0.349 + g * 0.686 + b * 0.168);
        data[i + 2] = clamp(r * 0.272 + g * 0.534 + b * 0.131);
    }
}

// Invert filter
export function invert(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += 4) {
        data[i] = 255 - data[i];
        data[i + 1] = 255 - data[i + 1];
        data[i + 2] = 255 - data[i + 2];
    }
}
