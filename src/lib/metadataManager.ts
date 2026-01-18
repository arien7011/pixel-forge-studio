// PixelForge Studio - Metadata Manager
// EXIF/IPTC reading, editing, and writing

import exifr from 'exifr';
import { ImageMetadata } from '@/types/editor';

// Parse EXIF/IPTC metadata from image file
export async function parseMetadata(file: File): Promise<ImageMetadata> {
    try {
        // Parse all available metadata
        const exifData = await exifr.parse(file, {
            // Include all EXIF tags
            exif: true,
            // Include GPS data
            gps: true,
            // Include IPTC data
            iptc: true,
            // Include XMP data
            xmp: true,
            // Don't skip any tags
            sanitize: false,
        });

        if (!exifData) {
            return {};
        }

        // Map to our metadata format
        const metadata: ImageMetadata = {
            // Camera info
            make: exifData.Make,
            model: exifData.Model,

            // Exposure info
            exposureTime: exifData.ExposureTime ? formatExposureTime(exifData.ExposureTime) : undefined,
            fNumber: exifData.FNumber,
            iso: exifData.ISO,
            focalLength: exifData.FocalLength,

            // Date/Time
            dateTime: exifData.DateTimeOriginal?.toISOString() || exifData.CreateDate?.toISOString(),

            // GPS
            gpsLatitude: exifData.latitude,
            gpsLongitude: exifData.longitude,

            // IPTC
            title: exifData.ObjectName || exifData.Title,
            caption: exifData.Caption || exifData.Description,
            keywords: exifData.Keywords ?
                (Array.isArray(exifData.Keywords) ? exifData.Keywords : [exifData.Keywords]) : undefined,
            copyright: exifData.Copyright,
            creator: exifData.Creator || exifData.Artist,
        };

        // Remove undefined values
        Object.keys(metadata).forEach(key => {
            if (metadata[key as keyof ImageMetadata] === undefined) {
                delete metadata[key as keyof ImageMetadata];
            }
        });

        return metadata;
    } catch (error) {
        console.warn('Failed to parse metadata:', error);
        return {};
    }
}

// Format exposure time as fraction string
function formatExposureTime(exposureTime: number): string {
    if (exposureTime >= 1) {
        return `${exposureTime}s`;
    }

    const denominator = Math.round(1 / exposureTime);
    return `1/${denominator}s`;
}

// Get a summary of camera settings
export function getCameraSettingsSummary(metadata: ImageMetadata): string {
    const parts: string[] = [];

    if (metadata.fNumber) {
        parts.push(`f/${metadata.fNumber}`);
    }

    if (metadata.exposureTime) {
        parts.push(metadata.exposureTime);
    }

    if (metadata.iso) {
        parts.push(`ISO ${metadata.iso}`);
    }

    if (metadata.focalLength) {
        parts.push(`${metadata.focalLength}mm`);
    }

    return parts.join(' • ') || 'No camera data';
}

// Get camera model string
export function getCameraModel(metadata: ImageMetadata): string {
    if (metadata.make && metadata.model) {
        // Remove make from model if it's duplicated
        const model = metadata.model.replace(metadata.make, '').trim();
        return `${metadata.make} ${model}`;
    }
    return metadata.model || metadata.make || 'Unknown camera';
}

// Format GPS coordinates
export function formatGpsCoordinates(lat: number, lng: number): string {
    const latDir = lat >= 0 ? 'N' : 'S';
    const lngDir = lng >= 0 ? 'E' : 'W';

    const formatDMS = (decimal: number): string => {
        const abs = Math.abs(decimal);
        const degrees = Math.floor(abs);
        const minutes = Math.floor((abs - degrees) * 60);
        const seconds = ((abs - degrees - minutes / 60) * 3600).toFixed(1);
        return `${degrees}°${minutes}'${seconds}"`;
    };

    return `${formatDMS(lat)}${latDir}, ${formatDMS(lng)}${lngDir}`;
}

// Get Google Maps URL for GPS coordinates
export function getGoogleMapsUrl(lat: number, lng: number): string {
    return `https://www.google.com/maps?q=${lat},${lng}`;
}

// Check if metadata contains GPS data
export function hasGpsData(metadata: ImageMetadata): boolean {
    return metadata.gpsLatitude !== undefined && metadata.gpsLongitude !== undefined;
}

// Check if metadata contains IPTC data
export function hasIptcData(metadata: ImageMetadata): boolean {
    return !!(metadata.title || metadata.caption || metadata.keywords?.length ||
        metadata.copyright || metadata.creator);
}

// Create metadata object for export
export function createExportMetadata(
    original: ImageMetadata,
    edits: Partial<ImageMetadata>,
    stripExif: boolean = false
): ImageMetadata {
    if (stripExif) {
        // Only keep IPTC-style descriptive metadata
        return {
            title: edits.title || original.title,
            caption: edits.caption || original.caption,
            keywords: edits.keywords || original.keywords,
            copyright: edits.copyright || original.copyright,
            creator: edits.creator || original.creator,
            customFields: edits.customFields || original.customFields,
        };
    }

    // Merge original with edits
    return {
        ...original,
        ...edits,
    };
}

// Get human-readable date from metadata
export function formatMetadataDate(dateString: string | undefined): string {
    if (!dateString) return 'Unknown date';

    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return dateString;
    }
}

// Serialize metadata to JSON for storage
export function serializeMetadata(metadata: ImageMetadata): string {
    return JSON.stringify(metadata, null, 2);
}

// Deserialize metadata from JSON
export function deserializeMetadata(json: string): ImageMetadata {
    try {
        return JSON.parse(json);
    } catch {
        return {};
    }
}
