// PixelForge Studio - Watermark Remover Tool
// Uses inpainting technique to remove watermarks from images

import { Rect, Point } from '@/types/editor';

interface WatermarkRemoverOptions {
    patchSize: number;
    iterations: number;
}

const DEFAULT_OPTIONS: WatermarkRemoverOptions = {
    patchSize: 9,
    iterations: 3,
};

// Get pixel value with bounds checking
function getPixel(data: Uint8ClampedArray, width: number, height: number, x: number, y: number): [number, number, number, number] {
    const clampedX = Math.max(0, Math.min(width - 1, Math.round(x)));
    const clampedY = Math.max(0, Math.min(height - 1, Math.round(y)));
    const i = (clampedY * width + clampedX) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

// Set pixel value
function setPixel(data: Uint8ClampedArray, width: number, x: number, y: number, r: number, g: number, b: number, a: number): void {
    if (x < 0 || x >= width || y < 0) return;
    const i = (y * width + x) * 4;
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
}

// Calculate color distance between two pixels
function colorDistance(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
    return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

// Find best matching patch outside the selection
function findBestPatch(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    targetX: number,
    targetY: number,
    selection: Rect,
    patchSize: number
): { x: number; y: number } {
    let bestX = targetX;
    let bestY = targetY;
    let bestScore = Infinity;

    const halfPatch = Math.floor(patchSize / 2);
    const searchRadius = Math.max(selection.width, selection.height) + 50;

    // Sample random positions outside selection
    for (let i = 0; i < 100; i++) {
        const sampleX = Math.floor(Math.random() * (width - patchSize)) + halfPatch;
        const sampleY = Math.floor(Math.random() * (height - patchSize)) + halfPatch;

        // Skip if inside selection
        if (sampleX >= selection.x - halfPatch && sampleX <= selection.x + selection.width + halfPatch &&
            sampleY >= selection.y - halfPatch && sampleY <= selection.y + selection.height + halfPatch) {
            continue;
        }

        // Calculate patch similarity (just boundary pixels)
        let score = 0;
        let count = 0;

        // Check boundary pixels
        for (let dy = -halfPatch; dy <= halfPatch; dy++) {
            for (let dx = -halfPatch; dx <= halfPatch; dx++) {
                if (Math.abs(dx) === halfPatch || Math.abs(dy) === halfPatch) {
                    const tx = targetX + dx;
                    const ty = targetY + dy;
                    const sx = sampleX + dx;
                    const sy = sampleY + dy;

                    // Only compare if target pixel is outside selection
                    if (tx < selection.x || tx >= selection.x + selection.width ||
                        ty < selection.y || ty >= selection.y + selection.height) {
                        const [tr, tg, tb] = getPixel(data, width, height, tx, ty);
                        const [sr, sg, sb] = getPixel(data, width, height, sx, sy);
                        score += colorDistance(tr, tg, tb, sr, sg, sb);
                        count++;
                    }
                }
            }
        }

        if (count > 0) {
            score /= count;
            if (score < bestScore) {
                bestScore = score;
                bestX = sampleX;
                bestY = sampleY;
            }
        }
    }

    return { x: bestX, y: bestY };
}

// Apply inpainting to remove watermark from selected region
export function removeWatermark(
    imageData: ImageData,
    selection: Rect,
    options: Partial<WatermarkRemoverOptions> = {}
): ImageData {
    const { patchSize, iterations } = { ...DEFAULT_OPTIONS, ...options };
    const { data, width, height } = imageData;
    const result = new Uint8ClampedArray(data);

    // Process in multiple iterations for better quality
    for (let iter = 0; iter < iterations; iter++) {
        // Process each pixel in selection from outside in
        const processed = new Set<string>();
        const queue: Point[] = [];

        // Start from boundary pixels
        for (let y = selection.y; y < selection.y + selection.height; y++) {
            for (let x = selection.x; x < selection.x + selection.width; x++) {
                const isBoundary =
                    x === selection.x || x === selection.x + selection.width - 1 ||
                    y === selection.y || y === selection.y + selection.height - 1;

                if (isBoundary) {
                    queue.push({ x, y });
                }
            }
        }

        // Process queue in order (boundary first)
        while (queue.length > 0) {
            const { x, y } = queue.shift()!;
            const key = `${x},${y}`;

            if (processed.has(key)) continue;
            processed.add(key);

            // Find best matching patch
            const patch = findBestPatch(result, width, height, x, y, selection, patchSize);

            // Copy center pixel from best patch
            const [r, g, b, a] = getPixel(result, width, height, patch.x, patch.y);

            // Blend with surrounding pixels for smoother result
            let totalR = r, totalG = g, totalB = b;
            let weight = 1;

            const neighbors = [
                { dx: -1, dy: 0 }, { dx: 1, dy: 0 },
                { dx: 0, dy: -1 }, { dx: 0, dy: 1 }
            ];

            for (const { dx, dy } of neighbors) {
                const nx = x + dx;
                const ny = y + dy;

                // Only blend with pixels outside selection or already processed
                if (nx < selection.x || nx >= selection.x + selection.width ||
                    ny < selection.y || ny >= selection.y + selection.height ||
                    processed.has(`${nx},${ny}`)) {
                    const [nr, ng, nb] = getPixel(result, width, height, nx, ny);
                    totalR += nr;
                    totalG += ng;
                    totalB += nb;
                    weight++;
                }
            }

            setPixel(result, width, x, y,
                Math.round(totalR / weight),
                Math.round(totalG / weight),
                Math.round(totalB / weight),
                255
            );

            // Add unprocessed neighbors to queue
            for (const { dx, dy } of neighbors) {
                const nx = x + dx;
                const ny = y + dy;
                if (nx >= selection.x && nx < selection.x + selection.width &&
                    ny >= selection.y && ny < selection.y + selection.height &&
                    !processed.has(`${nx},${ny}`)) {
                    queue.push({ x: nx, y: ny });
                }
            }
        }
    }

    return new ImageData(result, width, height);
}

// Auto-detect and remove watermarks (basic detection)
export function autoDetectWatermark(imageData: ImageData): Rect | null {
    const { data, width, height } = imageData;

    // Look for semi-transparent or repeated patterns in corners
    const regions = [
        { x: 0, y: height - 100, width: 200, height: 100 }, // Bottom-left
        { x: width - 200, y: height - 100, width: 200, height: 100 }, // Bottom-right
        { x: 0, y: 0, width: 200, height: 100 }, // Top-left
        { x: width - 200, y: 0, width: 200, height: 100 }, // Top-right
    ];

    let bestRegion: Rect | null = null;
    let bestScore = 0;

    for (const region of regions) {
        if (region.x < 0 || region.y < 0 ||
            region.x + region.width > width ||
            region.y + region.height > height) {
            continue;
        }

        // Calculate variance in region (watermarks often have different variance)
        let sum = 0;
        let sumSq = 0;
        let count = 0;

        for (let y = region.y; y < region.y + region.height; y++) {
            for (let x = region.x; x < region.x + region.width; x++) {
                const [r, g, b] = getPixel(data, width, height, x, y);
                const brightness = (r + g + b) / 3;
                sum += brightness;
                sumSq += brightness * brightness;
                count++;
            }
        }

        const mean = sum / count;
        const variance = (sumSq / count) - (mean * mean);

        // Higher variance might indicate watermark
        if (variance > bestScore) {
            bestScore = variance;
            bestRegion = region;
        }
    }

    return bestRegion;
}

// Create selection from user drawn path
export function pathToSelection(points: Point[]): Rect {
    if (points.length === 0) {
        return { x: 0, y: 0, width: 0, height: 0 };
    }

    let minX = Infinity, minY = Infinity;
    let maxX = -Infinity, maxY = -Infinity;

    for (const point of points) {
        minX = Math.min(minX, point.x);
        minY = Math.min(minY, point.y);
        maxX = Math.max(maxX, point.x);
        maxY = Math.max(maxY, point.y);
    }

    return {
        x: Math.floor(minX),
        y: Math.floor(minY),
        width: Math.ceil(maxX - minX) + 1,
        height: Math.ceil(maxY - minY) + 1,
    };
}
