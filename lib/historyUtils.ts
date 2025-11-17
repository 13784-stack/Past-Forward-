/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { loadImage } from './utils';

export interface HistoryItem {
    id: string;
    url: string;
    caption: string;
    timestamp: number;
}

const HISTORY_KEY = 'past-forward-history';
const MAX_HISTORY_ITEMS = 50;
const MAX_HISTORY_DIMENSION = 800; // Max width/height for stored images
const HISTORY_JPEG_QUALITY = 0.8; // JPEG quality for stored images

/**
 * Compresses an image data URL to a smaller JPEG data URL for storage.
 * @param dataUrl The original data URL.
 * @returns A promise that resolves to the compressed data URL.
 */
async function compressImageForHistory(dataUrl: string): Promise<string> {
    try {
        const img = await loadImage(dataUrl);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return dataUrl; // Fallback to original if canvas fails

        let { width, height } = img;

        if (width > height) {
            if (width > MAX_HISTORY_DIMENSION) {
                height = Math.round(height * (MAX_HISTORY_DIMENSION / width));
                width = MAX_HISTORY_DIMENSION;
            }
        } else {
            if (height > MAX_HISTORY_DIMENSION) {
                width = Math.round(width * (MAX_HISTORY_DIMENSION / height));
                height = MAX_HISTORY_DIMENSION;
            }
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        return canvas.toDataURL('image/jpeg', HISTORY_JPEG_QUALITY);
    } catch (error) {
        console.error("Failed to compress image for history, using original.", error);
        return dataUrl; // Return original if compression fails
    }
}


/**
 * Retrieves the image generation history from local storage.
 * @returns An array of HistoryItem objects.
 */
export function getHistory(): HistoryItem[] {
    try {
        const historyJson = localStorage.getItem(HISTORY_KEY);
        return historyJson ? JSON.parse(historyJson) : [];
    } catch (error) {
        console.error("Failed to parse history from localStorage:", error);
        return [];
    }
}

/**
 * Adds a new generated image to the history in local storage.
 * @param newImage An object containing the image url and caption.
 */
export async function addToHistory(newImage: { url: string; caption: string }): Promise<void> {
    const compressedUrl = await compressImageForHistory(newImage.url);
    const newItem: HistoryItem = {
        id: `${Date.now()}-${newImage.caption}`,
        url: compressedUrl,
        caption: newImage.caption,
        timestamp: Date.now(),
    };

    try {
        const history = getHistory();
        const updatedHistory = [newItem, ...history];

        // Trim the history to the maximum allowed size
        if (updatedHistory.length > MAX_HISTORY_ITEMS) {
            updatedHistory.splice(MAX_HISTORY_ITEMS);
        }

        localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory));
    } catch (error) {
        console.error("Failed to add item to history in localStorage:", error);
        // If we failed due to quota, try to make space by removing the oldest item(s) and retry.
        if (error instanceof DOMException && (error.name === 'QuotaExceededError' || error.message.includes('exceeded the quota'))) {
             console.warn('Quota exceeded on add. Attempting to prune and retry.');
             try {
                let history = getHistory();
                // If history is not empty, prune it and try again
                if (history.length > 0) {
                    // Remove 2 oldest items to be safe, then add the new one
                    const prunedHistory = [newItem, ...history.slice(0, Math.max(0, history.length - 2))];
                    localStorage.setItem(HISTORY_KEY, JSON.stringify(prunedHistory));
                    console.log('Successfully pruned history and added new item.');
                }
             } catch (pruneError) {
                 console.error('Failed to save even after pruning history.', pruneError);
             }
        }
    }
}

/**
 * Removes a single item from the history in local storage.
 * @param id The ID of the item to remove.
 */
export function removeFromHistory(id: string): void {
    try {
        const history = getHistory();
        const updatedHistory = history.filter(item => item.id !== id);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory));
    } catch (error) {
        console.error(`Failed to remove item ${id} from history:`, error);
    }
}

/**
 * Clears the entire image generation history from local storage.
 */
export function clearHistory(): void {
    try {
        localStorage.removeItem(HISTORY_KEY);
    } catch (error) {
        console.error("Failed to clear history from localStorage:", error);
    }
}