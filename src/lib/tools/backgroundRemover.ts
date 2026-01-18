// PixelForge Studio - Background Remover Tool
// Uses color-based segmentation to remove backgrounds client-side
// For production, consider using ML models via TensorFlow.js or external APIs

interface BackgroundRemoverOptions {
    threshold: number; // Color similarity threshold (0-100)
    edgeBlur: number; // Edge smoothing radius
    mode: 'auto' | 'color' | 'edges';
}

const DEFAULT_OPTIONS: BackgroundRemoverOptions = {
    threshold: 30,
    edgeBlur: 2,
    mode: 'auto',
};

// Get pixel value
function getPixel(data: Uint8ClampedArray, width: number, x: number, y: number): [number, number, number, number] {
    const i = (y * width + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

// Set pixel value
function setPixel(data: Uint8ClampedArray, width: number, x: number, y: number, r: number, g: number, b: number, a: number): void {
    const i = (y * width + x) * 4;
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
}

// Calculate color distance
function colorDistance(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
    // Use LAB-like distance for better perceptual matching
    const rMean = (r1 + r2) / 2;
    const dR = r1 - r2;
    const dG = g1 - g2;
    const dB = b1 - b2;

    return Math.sqrt(
        (2 + rMean / 256) * dR * dR +
        4 * dG * dG +
        (2 + (255 - rMean) / 256) * dB * dB
    );
}

// Detect dominant background color (sample corners)
function detectBackgroundColor(data: Uint8ClampedArray, width: number, height: number): [number, number, number] {
    const samples: Array<[number, number, number]> = [];
    const sampleSize = 10;

    // Sample corners
    const regions = [
        { x: 0, y: 0 },
        { x: width - sampleSize, y: 0 },
        { x: 0, y: height - sampleSize },
        { x: width - sampleSize, y: height - sampleSize },
    ];

    for (const region of regions) {
        for (let dy = 0; dy < sampleSize; dy++) {
            for (let dx = 0; dx < sampleSize; dx++) {
                const [r, g, b] = getPixel(data, width, region.x + dx, region.y + dy);
                samples.push([r, g, b]);
            }
        }
    }

    // Find most common color (simple clustering)
    let bestColor: [number, number, number] = [255, 255, 255];
    let bestCount = 0;

    for (const sample of samples) {
        let count = 0;
        for (const other of samples) {
            if (colorDistance(sample[0], sample[1], sample[2], other[0], other[1], other[2]) < 30) {
                count++;
            }
        }
        if (count > bestCount) {
            bestCount = count;
            bestColor = sample;
        }
    }

    return bestColor;
}

// Create foreground mask using flood fill from edges
function createMask(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    bgColor: [number, number, number],
    threshold: number
): Uint8Array {
    const mask = new Uint8Array(width * height);
    const visited = new Set<number>();

    // Flood fill from edges
    const queue: Array<{ x: number; y: number }> = [];

    // Add edge pixels to queue
    for (let x = 0; x < width; x++) {
        queue.push({ x, y: 0 });
        queue.push({ x, y: height - 1 });
    }
    for (let y = 0; y < height; y++) {
        queue.push({ x: 0, y });
        queue.push({ x: width - 1, y });
    }

    while (queue.length > 0) {
        const { x, y } = queue.shift()!;
        const idx = y * width + x;

        if (x < 0 || x >= width || y < 0 || y >= height) continue;
        if (visited.has(idx)) continue;
        visited.add(idx);

        const [r, g, b] = getPixel(data, width, x, y);
        const dist = colorDistance(r, g, b, bgColor[0], bgColor[1], bgColor[2]);

        if (dist <= threshold * 3) {
            mask[idx] = 0; // Background

            // Add neighbors
            queue.push({ x: x - 1, y });
            queue.push({ x: x + 1, y });
            queue.push({ x, y: y - 1 });
            queue.push({ x, y: y + 1 });
        } else {
            mask[idx] = 255; // Foreground
        }
    }

    // Mark unvisited pixels as foreground
    for (let i = 0; i < mask.length; i++) {
        if (!visited.has(i)) {
            mask[i] = 255;
        }
    }

    return mask;
}

// Apply Gaussian blur to mask for smooth edges
function blurMask(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
    if (radius <= 0) return mask;

    const result = new Uint8Array(mask.length);
    const kernel = [];
    const sigma = radius / 2;
    let kernelSum = 0;

    // Create 1D Gaussian kernel
    for (let i = -radius; i <= radius; i++) {
        const value = Math.exp(-(i * i) / (2 * sigma * sigma));
        kernel.push(value);
        kernelSum += value;
    }

    // Normalize kernel
    for (let i = 0; i < kernel.length; i++) {
        kernel[i] /= kernelSum;
    }

    // Horizontal pass
    const temp = new Uint8Array(mask.length);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let sum = 0;
            for (let k = -radius; k <= radius; k++) {
                const sx = Math.max(0, Math.min(width - 1, x + k));
                sum += mask[y * width + sx] * kernel[k + radius];
            }
            temp[y * width + x] = Math.round(sum);
        }
    }

    // Vertical pass
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let sum = 0;
            for (let k = -radius; k <= radius; k++) {
                const sy = Math.max(0, Math.min(height - 1, y + k));
                sum += temp[sy * width + x] * kernel[k + radius];
            }
            result[y * width + x] = Math.round(sum);
        }
    }

    return result;
}

// Remove background from image
export function removeBackground(
    imageData: ImageData,
    options: Partial<BackgroundRemoverOptions> = {}
): ImageData {
    const { threshold, edgeBlur, mode } = { ...DEFAULT_OPTIONS, ...options };
    const { data, width, height } = imageData;
    const result = new Uint8ClampedArray(data);

    // Detect background color
    const bgColor = detectBackgroundColor(data, width, height);

    // Create foreground mask
    let mask = createMask(data, width, height, bgColor, threshold);

    // Blur mask for smooth edges
    mask = blurMask(mask, width, height, edgeBlur);

    // Apply mask to alpha channel
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const maskValue = mask[y * width + x];

            // Apply mask to alpha
            result[i + 3] = Math.min(result[i + 3], maskValue);
        }
    }

    return new ImageData(result, width, height);
}

// Remove background with specific color
export function removeBackgroundByColor(
    imageData: ImageData,
    targetColor: [number, number, number],
    options: Partial<BackgroundRemoverOptions> = {}
): ImageData {
    const { threshold, edgeBlur } = { ...DEFAULT_OPTIONS, ...options };
    const { data, width, height } = imageData;
    const result = new Uint8ClampedArray(data);

    // Create mask based on color similarity
    let mask = createMask(data, width, height, targetColor, threshold);

    // Blur for smooth edges
    mask = blurMask(mask, width, height, edgeBlur);

    // Apply to alpha
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            result[i + 3] = Math.min(result[i + 3], mask[y * width + x]);
        }
    }

    return new ImageData(result, width, height);
}

// Replace background with solid color
export function replaceBackground(
    imageData: ImageData,
    newColor: [number, number, number],
    options: Partial<BackgroundRemoverOptions> = {}
): ImageData {
    const { threshold, edgeBlur } = { ...DEFAULT_OPTIONS, ...options };
    const { data, width, height } = imageData;
    const result = new Uint8ClampedArray(data);

    // Detect and create mask
    const bgColor = detectBackgroundColor(data, width, height);
    let mask = createMask(data, width, height, bgColor, threshold);
    mask = blurMask(mask, width, height, edgeBlur);

    // Blend foreground with new background
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const alpha = mask[y * width + x] / 255;

            result[i] = Math.round(data[i] * alpha + newColor[0] * (1 - alpha));
            result[i + 1] = Math.round(data[i + 1] * alpha + newColor[1] * (1 - alpha));
            result[i + 2] = Math.round(data[i + 2] * alpha + newColor[2] * (1 - alpha));
            result[i + 3] = 255;
        }
    }

    return new ImageData(result, width, height);
}

// Get preview of background detection
export function previewBackgroundMask(
    imageData: ImageData,
    options: Partial<BackgroundRemoverOptions> = {}
): ImageData {
    const { threshold, edgeBlur } = { ...DEFAULT_OPTIONS, ...options };
    const { data, width, height } = imageData;
    const result = new Uint8ClampedArray(data.length);

    const bgColor = detectBackgroundColor(data, width, height);
    let mask = createMask(data, width, height, bgColor, threshold);
    mask = blurMask(mask, width, height, edgeBlur);

    // Create visualization - red overlay on background
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const maskValue = mask[y * width + x];
            const alpha = maskValue / 255;

            // Original pixel blended with red for background
            result[i] = Math.round(data[i] * alpha + 255 * (1 - alpha));
            result[i + 1] = Math.round(data[i + 1] * alpha + 100 * (1 - alpha));
            result[i + 2] = Math.round(data[i + 2] * alpha + 100 * (1 - alpha));
            result[i + 3] = 255;
        }
    }

    return new ImageData(result, width, height);
}
