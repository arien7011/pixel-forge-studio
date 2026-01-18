// PixelForge Studio - Content-Aware Fill
// Uses PatchMatch-based texture synthesis for intelligent object removal

import { Rect } from '@/types/editor';

interface PatchMatchOptions {
    patchSize: number;
    iterations: number;
}

const DEFAULT_OPTIONS: PatchMatchOptions = {
    patchSize: 7,
    iterations: 5,
};

// Get pixel at coordinates with bounds checking
function getPixel(data: Uint8ClampedArray, width: number, height: number, x: number, y: number): [number, number, number, number] {
    const clampedX = Math.max(0, Math.min(width - 1, Math.round(x)));
    const clampedY = Math.max(0, Math.min(height - 1, Math.round(y)));
    const i = (clampedY * width + clampedX) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

// Set pixel at coordinates
function setPixel(data: Uint8ClampedArray, width: number, x: number, y: number, r: number, g: number, b: number, a: number): void {
    if (x < 0 || x >= width) return;
    const i = (y * width + x) * 4;
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
}

// Create selection mask from rectangle
function createMask(width: number, height: number, selection: Rect): Uint8Array {
    const mask = new Uint8Array(width * height);

    for (let y = selection.y; y < selection.y + selection.height; y++) {
        for (let x = selection.x; x < selection.x + selection.width; x++) {
            if (x >= 0 && x < width && y >= 0 && y < height) {
                mask[y * width + x] = 1;
            }
        }
    }

    return mask;
}

// Expand mask to create sampling border
function expandMask(mask: Uint8Array, width: number, height: number, expansion: number): Uint8Array {
    const expanded = new Uint8Array(mask);

    for (let i = 0; i < expansion; i++) {
        const temp = new Uint8Array(expanded);

        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                if (temp[y * width + x] === 0) {
                    // Check neighbors
                    if (
                        temp[(y - 1) * width + x] === 1 ||
                        temp[(y + 1) * width + x] === 1 ||
                        temp[y * width + (x - 1)] === 1 ||
                        temp[y * width + (x + 1)] === 1
                    ) {
                        expanded[y * width + x] = 2; // Border pixel
                    }
                }
            }
        }
    }

    return expanded;
}

// Calculate patch distance (SSD)
function patchDistance(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    patchSize: number,
    mask: Uint8Array
): number {
    const halfPatch = Math.floor(patchSize / 2);
    let sum = 0;
    let count = 0;

    for (let dy = -halfPatch; dy <= halfPatch; dy++) {
        for (let dx = -halfPatch; dx <= halfPatch; dx++) {
            const px1 = x1 + dx;
            const py1 = y1 + dy;
            const px2 = x2 + dx;
            const py2 = y2 + dy;

            // Skip if source patch pixel is in masked area
            if (px2 >= 0 && px2 < width && py2 >= 0 && py2 < height) {
                if (mask[py2 * width + px2] === 1) {
                    continue; // Don't sample from masked area
                }
            }

            const [r1, g1, b1] = getPixel(data, width, height, px1, py1);
            const [r2, g2, b2] = getPixel(data, width, height, px2, py2);

            sum += (r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2;
            count++;
        }
    }

    return count > 0 ? sum / count : Infinity;
}

// Find best matching patch for a given location
function findBestPatch(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    x: number,
    y: number,
    patchSize: number,
    mask: Uint8Array,
    searchRadius: number = 50
): { x: number; y: number } {
    let bestX = x;
    let bestY = y;
    let bestDist = Infinity;

    const halfPatch = Math.floor(patchSize / 2);
    const startX = Math.max(halfPatch, x - searchRadius);
    const endX = Math.min(width - halfPatch - 1, x + searchRadius);
    const startY = Math.max(halfPatch, y - searchRadius);
    const endY = Math.min(height - halfPatch - 1, y + searchRadius);

    // Random sampling for efficiency
    const sampleCount = Math.min(200, (endX - startX) * (endY - startY));

    for (let i = 0; i < sampleCount; i++) {
        const sampleX = Math.floor(startX + Math.random() * (endX - startX));
        const sampleY = Math.floor(startY + Math.random() * (endY - startY));

        // Skip if sample center is in masked area
        if (mask[sampleY * width + sampleX] === 1) continue;

        const dist = patchDistance(data, width, height, x, y, sampleX, sampleY, patchSize, mask);

        if (dist < bestDist) {
            bestDist = dist;
            bestX = sampleX;
            bestY = sampleY;
        }
    }

    return { x: bestX, y: bestY };
}

// Apply content-aware fill to a rectangular selection
export function applyContentAwareFill(
    imageData: ImageData,
    selection: Rect,
    options: Partial<PatchMatchOptions> = {}
): ImageData {
    const { patchSize, iterations } = { ...DEFAULT_OPTIONS, ...options };
    const { data, width, height } = imageData;
    const result = new Uint8ClampedArray(data);

    // Create mask from selection
    const mask = createMask(width, height, selection);
    const expandedMask = expandMask(mask, width, height, patchSize);

    // Initialize NNF (Nearest Neighbor Field) with random assignments
    const nnfWidth = selection.width;
    const nnfHeight = selection.height;
    const nnf: Array<{ x: number; y: number }> = [];

    for (let y = 0; y < nnfHeight; y++) {
        for (let x = 0; x < nnfWidth; x++) {
            // Initialize with random position outside mask
            let randX, randY;
            do {
                randX = Math.floor(Math.random() * width);
                randY = Math.floor(Math.random() * height);
            } while (mask[randY * width + randX] === 1);

            nnf.push({ x: randX, y: randY });
        }
    }

    // Iterate to refine NNF
    for (let iter = 0; iter < iterations; iter++) {
        // Process in scanline order (alternating direction)
        const reverse = iter % 2 === 1;

        for (let i = 0; i < nnfWidth * nnfHeight; i++) {
            const idx = reverse ? nnfWidth * nnfHeight - 1 - i : i;
            const localX = idx % nnfWidth;
            const localY = Math.floor(idx / nnfWidth);
            const globalX = selection.x + localX;
            const globalY = selection.y + localY;

            // Propagation
            const candidates = [nnf[idx]];

            // Check left/right neighbor
            if (localX > 0) {
                const leftIdx = localY * nnfWidth + (localX - 1);
                candidates.push({
                    x: nnf[leftIdx].x + 1,
                    y: nnf[leftIdx].y,
                });
            }
            if (localX < nnfWidth - 1) {
                const rightIdx = localY * nnfWidth + (localX + 1);
                candidates.push({
                    x: nnf[rightIdx].x - 1,
                    y: nnf[rightIdx].y,
                });
            }

            // Check top/bottom neighbor
            if (localY > 0) {
                const topIdx = (localY - 1) * nnfWidth + localX;
                candidates.push({
                    x: nnf[topIdx].x,
                    y: nnf[topIdx].y + 1,
                });
            }
            if (localY < nnfHeight - 1) {
                const bottomIdx = (localY + 1) * nnfWidth + localX;
                candidates.push({
                    x: nnf[bottomIdx].x,
                    y: nnf[bottomIdx].y - 1,
                });
            }

            // Random search
            candidates.push(findBestPatch(data, width, height, globalX, globalY, patchSize, mask));

            // Find best candidate
            let bestDist = Infinity;
            let bestCandidate = nnf[idx];

            for (const candidate of candidates) {
                if (candidate.x < 0 || candidate.x >= width || candidate.y < 0 || candidate.y >= height) continue;
                if (mask[candidate.y * width + candidate.x] === 1) continue;

                const dist = patchDistance(data, width, height, globalX, globalY, candidate.x, candidate.y, patchSize, mask);
                if (dist < bestDist) {
                    bestDist = dist;
                    bestCandidate = candidate;
                }
            }

            nnf[idx] = bestCandidate;
        }
    }

    // Synthesize result using NNF
    for (let y = 0; y < nnfHeight; y++) {
        for (let x = 0; x < nnfWidth; x++) {
            const globalX = selection.x + x;
            const globalY = selection.y + y;
            const idx = y * nnfWidth + x;
            const source = nnf[idx];

            const [r, g, b, a] = getPixel(data, width, height, source.x, source.y);
            setPixel(result, width, globalX, globalY, r, g, b, a);
        }
    }

    // Apply edge blending for smoother transitions
    const blendRadius = Math.min(5, Math.floor(patchSize / 2));

    for (let y = selection.y - blendRadius; y < selection.y + selection.height + blendRadius; y++) {
        for (let x = selection.x - blendRadius; x < selection.x + selection.width + blendRadius; x++) {
            if (x < 0 || x >= width || y < 0 || y >= height) continue;

            const inSelection = x >= selection.x && x < selection.x + selection.width &&
                y >= selection.y && y < selection.y + selection.height;

            if (!inSelection) continue;

            // Check if near edge
            const distToEdge = Math.min(
                x - selection.x,
                selection.x + selection.width - 1 - x,
                y - selection.y,
                selection.y + selection.height - 1 - y
            );

            if (distToEdge < blendRadius) {
                const blendFactor = distToEdge / blendRadius;

                const i = (y * width + x) * 4;
                const origI = (y * width + x) * 4;

                result[i] = Math.round(data[origI] * (1 - blendFactor) + result[i] * blendFactor);
                result[i + 1] = Math.round(data[origI + 1] * (1 - blendFactor) + result[i + 1] * blendFactor);
                result[i + 2] = Math.round(data[origI + 2] * (1 - blendFactor) + result[i + 2] * blendFactor);
            }
        }
    }

    return new ImageData(result, width, height);
}

// Helper to create selection from user-drawn path
export function pathToRect(points: Array<{ x: number; y: number }>): Rect {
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
