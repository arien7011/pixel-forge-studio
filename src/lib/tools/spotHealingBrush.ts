// PixelForge Studio - Spot Healing Brush
// Uses texture synthesis from surrounding pixels to remove blemishes

import { Point } from '@/types/editor';

interface HealingOptions {
    brushSize: number;
    hardness: number;
    opacity: number;
}

// Get pixel at coordinates with bounds checking
function getPixel(data: Uint8ClampedArray, width: number, height: number, x: number, y: number): [number, number, number, number] {
    if (x < 0 || x >= width || y < 0 || y >= height) {
        return [0, 0, 0, 0];
    }
    const i = (y * width + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

// Set pixel at coordinates
function setPixel(data: Uint8ClampedArray, width: number, x: number, y: number, r: number, g: number, b: number, a: number): void {
    const i = (y * width + x) * 4;
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
}

// Calculate brush falloff based on distance and hardness
function calculateFalloff(distance: number, radius: number, hardness: number): number {
    const normalizedDist = distance / radius;
    if (normalizedDist >= 1) return 0;

    const hardnessNorm = hardness / 100;
    const softRadius = radius * (1 - hardnessNorm);
    const hardRadius = radius * hardnessNorm;

    if (distance <= hardRadius) {
        return 1;
    } else {
        const softDist = distance - hardRadius;
        const softRange = softRadius;
        return 1 - (softDist / softRange);
    }
}

// Sample surrounding pixels for texture synthesis
function sampleSurroundingArea(
    imageData: ImageData,
    centerX: number,
    centerY: number,
    brushRadius: number,
    sampleRadius: number
): { avgR: number; avgG: number; avgB: number; samples: Array<{ x: number; y: number; r: number; g: number; b: number }> } {
    const { data, width, height } = imageData;
    const samples: Array<{ x: number; y: number; r: number; g: number; b: number }> = [];

    let totalR = 0, totalG = 0, totalB = 0, count = 0;

    // Sample from ring around the brush area
    const innerRadius = brushRadius + 2;
    const outerRadius = brushRadius + sampleRadius;

    for (let y = centerY - outerRadius; y <= centerY + outerRadius; y++) {
        for (let x = centerX - outerRadius; x <= centerX + outerRadius; x++) {
            const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);

            // Only sample from the ring outside the brush area
            if (distance >= innerRadius && distance <= outerRadius) {
                const [r, g, b, a] = getPixel(data, width, height, Math.round(x), Math.round(y));
                if (a > 0) {
                    samples.push({ x: Math.round(x), y: Math.round(y), r, g, b });
                    totalR += r;
                    totalG += g;
                    totalB += b;
                    count++;
                }
            }
        }
    }

    return {
        avgR: count > 0 ? totalR / count : 128,
        avgG: count > 0 ? totalG / count : 128,
        avgB: count > 0 ? totalB / count : 128,
        samples,
    };
}

// Find best matching patch from samples
function findBestMatch(
    samples: Array<{ x: number; y: number; r: number; g: number; b: number }>,
    targetR: number,
    targetG: number,
    targetB: number
): { r: number; g: number; b: number } {
    if (samples.length === 0) {
        return { r: targetR, g: targetG, b: targetB };
    }

    // Randomly select from samples weighted by similarity
    let bestMatch = samples[0];
    let bestScore = Infinity;

    for (const sample of samples) {
        const score = Math.sqrt(
            (sample.r - targetR) ** 2 +
            (sample.g - targetG) ** 2 +
            (sample.b - targetB) ** 2
        );
        if (score < bestScore) {
            bestScore = score;
            bestMatch = sample;
        }
    }

    return { r: bestMatch.r, g: bestMatch.g, b: bestMatch.b };
}

// Apply spot healing at a single point
export function applySpotHealing(
    imageData: ImageData,
    point: Point,
    options: HealingOptions
): ImageData {
    const { brushSize, hardness, opacity } = options;
    const { data, width, height } = imageData;
    const result = new Uint8ClampedArray(data);

    const radius = brushSize / 2;
    const sampleRadius = Math.max(brushSize, 20);

    // Sample surrounding area
    const { avgR, avgG, avgB, samples } = sampleSurroundingArea(
        imageData,
        Math.round(point.x),
        Math.round(point.y),
        radius,
        sampleRadius
    );

    // Apply healing to pixels within brush
    for (let y = point.y - radius; y <= point.y + radius; y++) {
        for (let x = point.x - radius; x <= point.x + radius; x++) {
            const distance = Math.sqrt((x - point.x) ** 2 + (y - point.y) ** 2);

            if (distance <= radius) {
                const px = Math.round(x);
                const py = Math.round(y);

                if (px >= 0 && px < width && py >= 0 && py < height) {
                    const falloff = calculateFalloff(distance, radius, hardness);
                    const alpha = falloff * (opacity / 100);

                    const [origR, origG, origB, origA] = getPixel(data, width, height, px, py);

                    // Find best matching pixel from samples
                    const match = findBestMatch(samples, origR, origG, origB);

                    // Blend with slight color matching
                    const blendR = avgR * 0.3 + match.r * 0.7;
                    const blendG = avgG * 0.3 + match.g * 0.7;
                    const blendB = avgB * 0.3 + match.b * 0.7;

                    // Apply with alpha blending
                    const newR = Math.round(origR * (1 - alpha) + blendR * alpha);
                    const newG = Math.round(origG * (1 - alpha) + blendG * alpha);
                    const newB = Math.round(origB * (1 - alpha) + blendB * alpha);

                    setPixel(result, width, px, py, newR, newG, newB, origA);
                }
            }
        }
    }

    return new ImageData(result, width, height);
}

// Apply healing along a stroke path
export function applyHealingStroke(
    imageData: ImageData,
    points: Point[],
    options: HealingOptions
): ImageData {
    let result = imageData;

    for (const point of points) {
        result = applySpotHealing(result, point, options);
    }

    return result;
}

// Interpolate points for smooth stroke
export function interpolatePoints(points: Point[], spacing: number = 4): Point[] {
    if (points.length < 2) return points;

    const result: Point[] = [points[0]];

    for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const distance = Math.sqrt((curr.x - prev.x) ** 2 + (curr.y - prev.y) ** 2);
        const steps = Math.max(1, Math.floor(distance / spacing));

        for (let j = 1; j <= steps; j++) {
            const t = j / steps;
            result.push({
                x: prev.x + (curr.x - prev.x) * t,
                y: prev.y + (curr.y - prev.y) * t,
            });
        }
    }

    return result;
}
