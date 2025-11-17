/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
 
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Converts a data URL string into a File object.
 * @param dataUrl The data URL to convert.
 * @param filename The desired name for the output file.
 * @returns A promise that resolves to a File object, or null on error.
 */
export async function dataURLtoFile(dataUrl: string, filename:string): Promise<File | null> {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], filename, { type: blob.type });
  } catch (error) {
    console.error("Error converting data URL to File:", error);
    return null;
  }
}

/**
 * Helper function to load an image and return it as an HTMLImageElement
 * @param src The source URL of the image to load.
 * @returns A promise that resolves with the loaded HTMLImageElement.
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        // Setting crossOrigin is good practice for canvas operations, even with data URLs
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(new Error(`Failed to load image: ${src.substring(0, 50)}...`));
        img.src = src;
    });
}

const THUMBNAIL_DIMENSION = 400;
const THUMBNAIL_JPEG_QUALITY = 0.85;

/**
 * Creates a smaller, compressed thumbnail from an image data URL for fast loading.
 * @param dataUrl The original, high-resolution data URL.
 * @returns A promise that resolves to a smaller, compressed JPEG data URL.
 */
export async function createThumbnail(dataUrl: string): Promise<string> {
    try {
        const img = await loadImage(dataUrl);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return dataUrl; // Fallback to original if canvas fails

        let { width, height } = img;

        if (width > height) {
            if (width > THUMBNAIL_DIMENSION) {
                height = Math.round(height * (THUMBNAIL_DIMENSION / width));
                width = THUMBNAIL_DIMENSION;
            }
        } else {
            if (height > THUMBNAIL_DIMENSION) {
                width = Math.round(width * (THUMBNAIL_DIMENSION / height));
                height = THUMBNAIL_DIMENSION;
            }
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        return canvas.toDataURL('image/jpeg', THUMBNAIL_JPEG_QUALITY);
    } catch (error) {
        console.error("Failed to create thumbnail, using original image.", error);
        return dataUrl; // Fallback to the original URL if compression fails
    }
}