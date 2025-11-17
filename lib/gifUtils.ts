/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { loadImage } from './utils';

// We'll load the gif.js script dynamically, which attaches GIF to the window object.
// We declare it on the global scope for TypeScript.
declare global {
    interface Window {
        GIF: any;
    }
}

/**
 * Creates an animated GIF from a collection of decade images.
 * @param imageData A record mapping decade strings to their image data URLs.
 * @returns A promise that resolves to a Blob of the generated GIF file.
 */
export async function createAnimatedGif(imageData: Record<string, string>): Promise<Blob> {
    // Dynamically import the GIF library script.
    // This is an older library that expects to be run in a script tag,
    // so we import it for its side effect of attaching 'GIF' to the window object.
    await import('https://esm.sh/gif.js');

    const entries = Object.entries(imageData);
    const loadedImages = await Promise.all(
        entries.map(([, url]) => loadImage(url))
    );

    // Standard frame size for a consistent GIF output.
    const frameWidth = 500;
    const frameHeight = 600; // Polaroid-like aspect ratio
    const canvas = document.createElement('canvas');
    canvas.width = frameWidth;
    canvas.height = frameHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D canvas context');
    
    // Ensure custom fonts are loaded before drawing text.
    await document.fonts.ready;

    // Use the constructor from the window object.
    const gif = new window.GIF({
        workers: 2,
        quality: 10, // 1 is best, 10 is default, 30 is worst
        width: frameWidth,
        height: frameHeight,
        // The worker script needs to be explicitly specified when using esm.sh
        workerScript: 'https://esm.sh/gif.js/dist/gif.worker.js'
    });

    for (let i = 0; i < loadedImages.length; i++) {
        const img = loadedImages[i];
        const [caption] = entries[i];

        // 1. Draw the polaroid frame on the canvas
        ctx.fillStyle = '#f5f5f4'; // stone-100, a nice off-white
        ctx.fillRect(0, 0, frameWidth, frameHeight);
        
        // 2. Calculate image position and size to fit inside the frame
        const padding = 20;
        const imageAreaWidth = frameWidth - padding * 2;
        const imageAreaHeight = imageAreaWidth; // Maintain a square image area

        const imgAspectRatio = img.naturalWidth / img.naturalHeight;
        let drawWidth = imageAreaWidth;
        let drawHeight = drawWidth / imgAspectRatio;
        if (drawHeight > imageAreaHeight) {
            drawHeight = imageAreaHeight;
            drawWidth = drawHeight * imgAspectRatio;
        }

        const imgX = padding + (imageAreaWidth - drawWidth) / 2;
        const imgY = padding + (imageAreaHeight - drawHeight) / 2;
        
        ctx.drawImage(img, imgX, imgY, drawWidth, drawHeight);

        // 3. Draw the caption below the image
        ctx.fillStyle = '#1c1917'; // stone-900
        // FIX: Corrected font name from 'VT3323' to 'VT323'
        ctx.font = `50px 'VT323', monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const captionY = imageAreaHeight + padding + (frameHeight - (imageAreaHeight + padding)) / 2;
        ctx.fillText(caption, frameWidth / 2, captionY);
        
        // 4. Add the rendered canvas as a frame to the GIF
        gif.addFrame(ctx, { copy: true, delay: 800 }); // 800ms delay per frame
    }

    // gif.render() is asynchronous and uses an event listener for completion
    return new Promise((resolve, reject) => {
        let renderTimeout: number;

        gif.on('finished', (blob: Blob) => {
            clearTimeout(renderTimeout);
            resolve(blob);
        });

        // Add a timeout as a fallback in case the 'finished' event is never fired.
        renderTimeout = window.setTimeout(() => {
            reject(new Error('GIF rendering timed out. The worker may have failed silently.'));
        }, 30000); // 30 second timeout

        gif.render();
    });
}