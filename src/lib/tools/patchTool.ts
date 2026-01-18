// PixelForge Studio - Patch Tool
// Selection-based patch with Poisson blending for seamless texture replacement

import { Point, Rect } from '@/types/editor';

// Simple Poisson blending approximation using iterative relaxation
function poissonBlend(
    sourceData: Uint8ClampedArray,
    targetData: Uint8ClampedArray,
    result: Uint8ClampedArray,
    width: number,
    height: number,
    sourceRect: Rect,
    targetX: number,
    targetY: number,
    iterations: number = 100
): void {
    const { x: srcX, y: srcY, width: patchW, height: patchH } = sourceRect;

    // Initialize result with target values
    for (let y = 0; y < patchH; y++) {
        for (let x = 0; x < patchW; x++) {
            const ti = ((targetY + y) * width + (targetX + x)) * 4;
            const si = ((srcY + y) * width + (srcX + x)) * 4;

            if (targetX + x >= 0 && targetX + x < width && targetY + y >= 0 && targetY + y < height) {
                result[ti] = sourceData[si];
                result[ti + 1] = sourceData[si + 1];
                result[ti + 2] = sourceData[si + 2];
                result[ti + 3] = sourceData[si + 3];
            }
        }
    }

    // Iterative relaxation for smooth blending
    for (let iter = 0; iter < iterations; iter++) {
        for (let y = 1; y < patchH - 1; y++) {
            for (let x = 1; x < patchW - 1; x++) {
                const tx = targetX + x;
                const ty = targetY + y;

                if (tx <= 0 || tx >= width - 1 || ty <= 0 || ty >= height - 1) continue;

                const ti = (ty * width + tx) * 4;

                // Get source gradient
                const si = ((srcY + y) * width + (srcX + x)) * 4;
                const siLeft = ((srcY + y) * width + (srcX + x - 1)) * 4;
                const siRight = ((srcY + y) * width + (srcX + x + 1)) * 4;
                const siTop = ((srcY + y - 1) * width + (srcX + x)) * 4;
                const siBottom = ((srcY + y + 1) * width + (srcX + x)) * 4;

                // Get target neighbors
                const tiLeft = (ty * width + tx - 1) * 4;
                const tiRight = (ty * width + tx + 1) * 4;
                const tiTop = ((ty - 1) * width + tx) * 4;
                const tiBottom = ((ty + 1) * width + tx) * 4;

                for (let c = 0; c < 3; c++) {
                    // Source Laplacian
                    const srcLaplacian = 4 * sourceData[si + c] -
                        sourceData[siLeft + c] -
                        sourceData[siRight + c] -
                        sourceData[siTop + c] -
                        sourceData[siBottom + c];

                    // Average of result neighbors + source gradient
                    const newValue = (
                        result[tiLeft + c] +
                        result[tiRight + c] +
                        result[tiTop + c] +
                        result[tiBottom + c] +
                        srcLaplacian
                    ) / 4;

                    result[ti + c] = Math.max(0, Math.min(255, Math.round(newValue)));
                }
            }
        }
    }
}

// Simple alpha blending for edge transition
function blendEdges(
    result: Uint8ClampedArray,
    original: Uint8ClampedArray,
    width: number,
    height: number,
    targetX: number,
    targetY: number,
    patchW: number,
    patchH: number,
    blendWidth: number = 10
): void {
    for (let y = 0; y < patchH; y++) {
        for (let x = 0; x < patchW; x++) {
            const tx = targetX + x;
            const ty = targetY + y;

            if (tx < 0 || tx >= width || ty < 0 || ty >= height) continue;

            // Calculate distance to edge
            const distToEdge = Math.min(
                x,
                patchW - 1 - x,
                y,
                patchH - 1 - y
            );

            if (distToEdge < blendWidth) {
                const alpha = distToEdge / blendWidth;
                const i = (ty * width + tx) * 4;

                result[i] = Math.round(original[i] * (1 - alpha) + result[i] * alpha);
                result[i + 1] = Math.round(original[i + 1] * (1 - alpha) + result[i + 1] * alpha);
                result[i + 2] = Math.round(original[i + 2] * (1 - alpha) + result[i + 2] * alpha);
            }
        }
    }
}

// Apply patch from source region to target location
export function applyPatch(
    imageData: ImageData,
    sourceRect: Rect,
    targetPoint: Point,
    usePoisson: boolean = true
): ImageData {
    const { data, width, height } = imageData;
    const result = new Uint8ClampedArray(data);

    const targetX = Math.round(targetPoint.x - sourceRect.width / 2);
    const targetY = Math.round(targetPoint.y - sourceRect.height / 2);

    if (usePoisson) {
        poissonBlend(
            data,
            data,
            result,
            width,
            height,
            sourceRect,
            targetX,
            targetY
        );

        // Blend edges for smooth transition
        blendEdges(
            result,
            data,
            width,
            height,
            targetX,
            targetY,
            sourceRect.width,
            sourceRect.height
        );
    } else {
        // Simple copy with edge blending
        for (let y = 0; y < sourceRect.height; y++) {
            for (let x = 0; x < sourceRect.width; x++) {
                const tx = targetX + x;
                const ty = targetY + y;
                const sx = sourceRect.x + x;
                const sy = sourceRect.y + y;

                if (tx >= 0 && tx < width && ty >= 0 && ty < height &&
                    sx >= 0 && sx < width && sy >= 0 && sy < height) {
                    const ti = (ty * width + tx) * 4;
                    const si = (sy * width + sx) * 4;

                    result[ti] = data[si];
                    result[ti + 1] = data[si + 1];
                    result[ti + 2] = data[si + 2];
                    result[ti + 3] = data[si + 3];
                }
            }
        }

        blendEdges(
            result,
            data,
            width,
            height,
            targetX,
            targetY,
            sourceRect.width,
            sourceRect.height
        );
    }

    return new ImageData(result, width, height);
}

// Patch tool state manager
export class PatchToolState {
    private selectionPoints: Point[] = [];
    private selectionRect: Rect | null = null;
    private isSelecting: boolean = false;
    private isDragging: boolean = false;
    private dragOffset: Point = { x: 0, y: 0 };

    startSelection(point: Point): void {
        this.selectionPoints = [point];
        this.isSelecting = true;
        this.selectionRect = null;
    }

    addSelectionPoint(point: Point): void {
        if (this.isSelecting) {
            this.selectionPoints.push(point);
        }
    }

    endSelection(): void {
        if (this.selectionPoints.length > 2) {
            this.selectionRect = this.pointsToRect(this.selectionPoints);
        }
        this.isSelecting = false;
    }

    startDrag(point: Point): boolean {
        if (this.selectionRect && this.isPointInRect(point, this.selectionRect)) {
            this.isDragging = true;
            this.dragOffset = {
                x: point.x - (this.selectionRect.x + this.selectionRect.width / 2),
                y: point.y - (this.selectionRect.y + this.selectionRect.height / 2),
            };
            return true;
        }
        return false;
    }

    getTargetPoint(point: Point): Point {
        return {
            x: point.x - this.dragOffset.x,
            y: point.y - this.dragOffset.y,
        };
    }

    endDrag(): void {
        this.isDragging = false;
    }

    getSelectionRect(): Rect | null {
        return this.selectionRect;
    }

    getSelectionPoints(): Point[] {
        return this.selectionPoints;
    }

    isInSelectionMode(): boolean {
        return this.isSelecting;
    }

    isInDragMode(): boolean {
        return this.isDragging;
    }

    hasSelection(): boolean {
        return this.selectionRect !== null;
    }

    reset(): void {
        this.selectionPoints = [];
        this.selectionRect = null;
        this.isSelecting = false;
        this.isDragging = false;
    }

    private pointsToRect(points: Point[]): Rect {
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

    private isPointInRect(point: Point, rect: Rect): boolean {
        return point.x >= rect.x && point.x < rect.x + rect.width &&
            point.y >= rect.y && point.y < rect.y + rect.height;
    }
}
