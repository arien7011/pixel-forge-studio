// PixelForge Studio - Watermark Manager
// Text and image watermark compositing

import { TextWatermark, ImageWatermark, WatermarkSettings, WatermarkPosition } from '@/types/editor';

interface PositionCoords {
    x: number;
    y: number;
}

// Calculate position based on preset
function calculatePosition(
    position: WatermarkPosition,
    canvasWidth: number,
    canvasHeight: number,
    elementWidth: number,
    elementHeight: number,
    padding: number = 20
): PositionCoords {
    let x = 0;
    let y = 0;

    // Horizontal position
    if (position.includes('left')) {
        x = padding;
    } else if (position.includes('right')) {
        x = canvasWidth - elementWidth - padding;
    } else {
        x = (canvasWidth - elementWidth) / 2;
    }

    // Vertical position
    if (position.includes('top')) {
        y = padding;
    } else if (position.includes('bottom')) {
        y = canvasHeight - elementHeight - padding;
    } else {
        y = (canvasHeight - elementHeight) / 2;
    }

    return { x, y };
}

// Apply text watermark to canvas
export function applyTextWatermark(
    ctx: CanvasRenderingContext2D,
    watermark: TextWatermark,
    canvasWidth: number,
    canvasHeight: number
): void {
    const { text, font, fontSize, color, opacity, position, rotation } = watermark;

    ctx.save();

    // Set font and measure text
    ctx.font = `${fontSize}px ${font}`;
    const metrics = ctx.measureText(text);
    const textWidth = metrics.width;
    const textHeight = fontSize;

    // Calculate position
    const pos = calculatePosition(position, canvasWidth, canvasHeight, textWidth, textHeight);

    // Apply rotation
    if (rotation !== 0) {
        ctx.translate(pos.x + textWidth / 2, pos.y + textHeight / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.translate(-(pos.x + textWidth / 2), -(pos.y + textHeight / 2));
    }

    // Set opacity
    ctx.globalAlpha = opacity / 100;

    // Draw text with shadow for visibility
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;

    ctx.fillStyle = color;
    ctx.fillText(text, pos.x, pos.y + textHeight * 0.8);

    ctx.restore();
}

// Apply image watermark to canvas
export async function applyImageWatermark(
    ctx: CanvasRenderingContext2D,
    watermark: ImageWatermark,
    canvasWidth: number,
    canvasHeight: number
): Promise<void> {
    const { imageUrl, scale, opacity, position, tile } = watermark;

    // Load image
    const img = new Image();
    img.crossOrigin = 'anonymous';

    await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load watermark image'));
        img.src = imageUrl;
    });

    const scaledWidth = img.width * (scale / 100);
    const scaledHeight = img.height * (scale / 100);

    ctx.save();
    ctx.globalAlpha = opacity / 100;

    if (tile) {
        // Tile the watermark across the entire canvas
        const spacing = Math.max(scaledWidth, scaledHeight) * 1.5;

        for (let y = 0; y < canvasHeight; y += spacing) {
            for (let x = 0; x < canvasWidth; x += spacing) {
                ctx.drawImage(img, x, y, scaledWidth, scaledHeight);
            }
        }
    } else {
        // Single watermark at position
        const pos = calculatePosition(position, canvasWidth, canvasHeight, scaledWidth, scaledHeight);
        ctx.drawImage(img, pos.x, pos.y, scaledWidth, scaledHeight);
    }

    ctx.restore();
}

// Apply watermark to canvas
export async function applyWatermark(
    ctx: CanvasRenderingContext2D,
    watermark: WatermarkSettings,
    canvasWidth: number,
    canvasHeight: number
): Promise<void> {
    if (!watermark) return;

    if (watermark.type === 'text') {
        applyTextWatermark(ctx, watermark, canvasWidth, canvasHeight);
    } else if (watermark.type === 'image') {
        await applyImageWatermark(ctx, watermark, canvasWidth, canvasHeight);
    }
}

// Create a text watermark with defaults
export function createTextWatermark(overrides: Partial<TextWatermark> = {}): TextWatermark {
    return {
        type: 'text',
        text: '© PixelForge Studio',
        font: 'Inter, Arial, sans-serif',
        fontSize: 24,
        color: '#ffffff',
        opacity: 50,
        position: 'bottom-right',
        rotation: 0,
        ...overrides,
    };
}

// Create an image watermark with defaults
export function createImageWatermark(imageUrl: string, overrides: Partial<Omit<ImageWatermark, 'type' | 'imageUrl'>> = {}): ImageWatermark {
    return {
        type: 'image',
        imageUrl,
        scale: 20,
        opacity: 50,
        position: 'bottom-right',
        tile: false,
        ...overrides,
    };
}

// Preview watermark on a small canvas
export function createWatermarkPreview(
    watermark: WatermarkSettings,
    width: number = 200,
    height: number = 150
): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    // Draw checkered background to show transparency
    const tileSize = 10;
    for (let y = 0; y < height; y += tileSize) {
        for (let x = 0; x < width; x += tileSize) {
            ctx.fillStyle = ((x / tileSize + y / tileSize) % 2 === 0) ? '#ccc' : '#fff';
            ctx.fillRect(x, y, tileSize, tileSize);
        }
    }

    // Apply watermark
    if (watermark) {
        if (watermark.type === 'text') {
            // Scale down font size for preview
            const previewWatermark = {
                ...watermark,
                fontSize: Math.max(12, watermark.fontSize * 0.5),
            };
            applyTextWatermark(ctx, previewWatermark, width, height);
        }
        // Note: Image watermarks would need async handling
    }

    return canvas;
}
