/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { loadImage } from './utils';

export type FilterType = 'grayscale' | 'sepia' | 'vintage' | 'cool' | 'contrast' | 'invert';

/**
 * Applies a specified visual filter to an image using the Canvas API.
 * @param imageUrl The data URL of the image to filter.
 * @param filter The type of filter to apply.
 * @returns A promise that resolves to a new data URL of the filtered image.
 */
export async function applyCanvasFilter(imageUrl: string, filter: FilterType): Promise<string> {
    const img = await loadImage(imageUrl);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Could not get canvas context');

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    ctx.drawImage(img, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        switch (filter) {
            case 'grayscale': {
                // Use the luminosity method for a more natural B&W conversion
                const avg = 0.299 * r + 0.587 * g + 0.114 * b;
                data[i] = data[i + 1] = data[i + 2] = avg;
                break;
            }
            case 'sepia': {
                const tr = 0.393 * r + 0.769 * g + 0.189 * b;
                const tg = 0.349 * r + 0.686 * g + 0.168 * b;
                const tb = 0.272 * r + 0.534 * g + 0.131 * b;
                data[i] = Math.min(255, tr);
                data[i + 1] = Math.min(255, tg);
                data[i + 2] = Math.min(255, tb);
                break;
            }
            case 'vintage': {
                // Increase reds, decrease blues for a warm, aged look
                data[i] = Math.min(255, r * 1.05);
                data[i + 1] = Math.min(255, g * 1.02);
                data[i + 2] = b * 0.85;
                break;
            }
            case 'cool': {
                // Increase blues, decrease reds for a cinematic, cool look
                data[i] = r * 0.9;
                data[i + 1] = Math.min(255, g * 1.02);
                data[i + 2] = Math.min(255, b * 1.15);
                break;
            }
            case 'contrast': {
                // Apply a high-contrast effect
                const factor = (259 * (128 + 255)) / (255 * (259 - 128));
                const applyContrast = (val: number) => Math.max(0, Math.min(255, factor * (val - 128) + 128));
                data[i] = applyContrast(r);
                data[i + 1] = applyContrast(g);
                data[i + 2] = applyContrast(b);
                break;
            }
            case 'invert': {
                data[i] = 255 - r;
                data[i + 1] = 255 - g;
                data[i + 2] = 255 - b;
                break;
            }
        }
    }
    
    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.95);
}
