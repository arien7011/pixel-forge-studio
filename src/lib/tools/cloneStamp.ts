// PixelForge Studio - Clone Stamp Tool
// Duplicates texture from a source region to target region

import { Point, CloneStampSettings } from '@/types/editor';

interface CloneOptions {
    sourceX: number;
    sourceY: number;
    brushSize: number;
    hardness: number;
    opacity: number;
    aligned: boolean;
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

// Get pixel at coordinates with bounds checking
function getPixel(data: Uint8ClampedArray, width: number, height: number, x: number, y: number): [number, number, number, number] {
    const clampedX = Math.max(0, Math.min(width - 1, Math.round(x)));
    const clampedY = Math.max(0, Math.min(height - 1, Math.round(y)));
    const i = (clampedY * width + clampedX) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

// Set pixel at coordinates
function setPixel(data: Uint8ClampedArray, width: number, x: number, y: number, r: number, g: number, b: number, a: number): void {
    if (x < 0 || x >= width || y < 0 || y >= Math.ceil(data.length / (width * 4))) return;
    const i = (y * width + x) * 4;
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
}

// Apply clone stamp at a single point
export function applyCloneStamp(
    imageData: ImageData,
    targetPoint: Point,
    sourceOffset: { x: number; y: number },
    options: Omit<CloneOptions, 'sourceX' | 'sourceY' | 'aligned'>
): ImageData {
    const { brushSize, hardness, opacity } = options;
    const { data, width, height } = imageData;
    const result = new Uint8ClampedArray(data);

    const radius = brushSize / 2;

    // Calculate source center based on target and offset
    const sourceX = targetPoint.x + sourceOffset.x;
    const sourceY = targetPoint.y + sourceOffset.y;

    // Apply clone to pixels within brush
    for (let y = -radius; y <= radius; y++) {
        for (let x = -radius; x <= radius; x++) {
            const distance = Math.sqrt(x * x + y * y);

            if (distance <= radius) {
                const targetX = Math.round(targetPoint.x + x);
                const targetY = Math.round(targetPoint.y + y);
                const srcX = Math.round(sourceX + x);
                const srcY = Math.round(sourceY + y);

                if (targetX >= 0 && targetX < width && targetY >= 0 && targetY < height) {
                    const falloff = calculateFalloff(distance, radius, hardness);
                    const alpha = falloff * (opacity / 100);

                    const [srcR, srcG, srcB, srcA] = getPixel(data, width, height, srcX, srcY);
                    const [origR, origG, origB, origA] = getPixel(data, width, height, targetX, targetY);

                    // Alpha blend source onto target
                    const newR = Math.round(origR * (1 - alpha) + srcR * alpha);
                    const newG = Math.round(origG * (1 - alpha) + srcG * alpha);
                    const newB = Math.round(origB * (1 - alpha) + srcB * alpha);
                    const newA = Math.max(origA, Math.round(srcA * alpha));

                    setPixel(result, width, targetX, targetY, newR, newG, newB, newA);
                }
            }
        }
    }

    return new ImageData(result, width, height);
}

// Apply clone stamp along a stroke path
export function applyCloneStampStroke(
    imageData: ImageData,
    points: Point[],
    initialSourcePoint: Point,
    options: Omit<CloneOptions, 'sourceX' | 'sourceY'>,
    aligned: boolean = true
): ImageData {
    if (points.length === 0) return imageData;

    let result = imageData;

    // Calculate initial offset from first target point to source
    const initialOffset = {
        x: initialSourcePoint.x - points[0].x,
        y: initialSourcePoint.y - points[0].y,
    };

    for (let i = 0; i < points.length; i++) {
        const point = points[i];

        // In aligned mode, offset stays constant
        // In non-aligned mode, always use initial source point
        const offset = aligned
            ? initialOffset
            : {
                x: initialSourcePoint.x - point.x,
                y: initialSourcePoint.y - point.y
            };

        result = applyCloneStamp(result, point, offset, options);
    }

    return result;
}

// Clone stamp state manager for tracking source and offset
export class CloneStampState {
    private sourcePoint: Point | null = null;
    private offset: { x: number; y: number } | null = null;
    private aligned: boolean = true;

    constructor(aligned: boolean = true) {
        this.aligned = aligned;
    }

    setSource(point: Point): void {
        this.sourcePoint = point;
        this.offset = null; // Reset offset when setting new source
    }

    getSource(): Point | null {
        return this.sourcePoint;
    }

    hasSource(): boolean {
        return this.sourcePoint !== null;
    }

    startStroke(firstPoint: Point): void {
        if (this.sourcePoint && !this.offset) {
            this.offset = {
                x: this.sourcePoint.x - firstPoint.x,
                y: this.sourcePoint.y - firstPoint.y,
            };
        }
    }

    getOffset(): { x: number; y: number } | null {
        return this.offset;
    }

    getSourceForTarget(targetPoint: Point): Point | null {
        if (!this.sourcePoint) return null;

        if (this.aligned && this.offset) {
            return {
                x: targetPoint.x + this.offset.x,
                y: targetPoint.y + this.offset.y,
            };
        }

        return this.sourcePoint;
    }

    setAligned(aligned: boolean): void {
        this.aligned = aligned;
    }

    reset(): void {
        this.sourcePoint = null;
        this.offset = null;
    }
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
