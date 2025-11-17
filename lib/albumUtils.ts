/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { loadImage } from './utils';

/**
 * Creates a single "photo album" page image from a collection of decade images.
 * @param imageData A record mapping decade strings to their image data URLs.
 * @returns A promise that resolves to a data URL of the generated album page (JPEG format).
 */
export async function createAlbumPage(imageData: Record<string, string>): Promise<string> {
    const canvas = document.createElement('canvas');
    // FIX: Reduce canvas dimensions to prevent browser limits and improve performance.
    // The original 2480x3508 can cause `toDataURL` to fail silently in some environments.
    const scale = 0.75;
    const canvasWidth = 2480 * scale;
    const canvasHeight = 3508 * scale;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error('Could not get 2D canvas context');
    }

    // Ensure custom fonts are loaded before drawing text to the canvas
    await document.fonts.ready;

    // 1. Draw the album page background
    ctx.fillStyle = '#e7e5e4'; // stone-200
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 2. Draw the title
    ctx.fillStyle = '#1c1917'; // stone-900
    ctx.textAlign = 'center';

    ctx.font = `bold ${90 * scale}px 'Press Start 2P', cursive`;
    ctx.fillText('Past Forward', canvasWidth / 2, 150 * scale);

    ctx.font = `${50 * scale}px 'VT323', monospace`;
    ctx.fillStyle = '#44403c'; // stone-700
    ctx.fillText('Generated with Google AI Studio', canvasWidth / 2, 220 * scale);

    const styles = Object.keys(imageData);
    const loadedImages = await Promise.all(
        Object.values(imageData).map(url => loadImage(url))
    );

    const imagesWithStyles = styles.map((style, index) => ({
        style,
        img: loadedImages[index],
    }));

    const numImages = imagesWithStyles.length;
    if (numImages === 0) return canvas.toDataURL('image/jpeg', 0.9);

    // 3. Dynamic and Centered Grid Calculation
    const padding = 120 * scale;
    const contentTopMargin = 300 * scale;
    
    let cols: number;
    if (numImages <= 2) {
        cols = numImages;
    } else if (numImages <= 6) {
        cols = 2;
    } else if (numImages <= 12) {
        cols = 3;
    } else {
        cols = 4;
    }
    const rows = Math.ceil(numImages / cols);

    const gridAreaWidth = canvas.width - padding * 2;
    const gridAreaHeight = canvas.height - contentTopMargin - padding * 2;

    const cellWidth = (gridAreaWidth - padding * (cols - 1)) / cols;
    const cellHeight = (gridAreaHeight - padding * (rows - 1)) / rows;

    // 4. Polaroid Sizing (adaptive to fit within the calculated cell)
    const polaroidAspectRatio = 1.2; 
    let polaroidWidth = cellWidth * 0.9;
    let polaroidHeight = polaroidWidth * polaroidAspectRatio;

    if (polaroidHeight > cellHeight * 0.9) {
        polaroidHeight = cellHeight * 0.9;
        polaroidWidth = polaroidHeight / polaroidAspectRatio;
    }
    
    const imageContainerWidth = polaroidWidth * 0.9;
    const imageContainerHeight = imageContainerWidth; // Keep image area square-ish

    // 5. Drawing Loop with Centering Logic for the Last Row
    imagesWithStyles.forEach(({ style, img }, index) => {
        const row = Math.floor(index / cols);
        const col = index % cols;

        let rowStartX = padding;
        const isLastRow = row === rows - 1;
        const numInLastRow = numImages % cols || cols;

        if (isLastRow && numInLastRow < cols) {
            const lastRowContentWidth = (numInLastRow * cellWidth) + ((numInLastRow - 1) * padding);
            rowStartX = (canvas.width - lastRowContentWidth) / 2;
        }

        const cellTopLeftX = rowStartX + (col * (cellWidth + padding));
        const cellTopLeftY = contentTopMargin + padding + (row * (cellHeight + padding));
        
        ctx.save();
        
        const centerX = cellTopLeftX + cellWidth / 2;
        const centerY = cellTopLeftY + cellHeight / 2;
        
        ctx.translate(centerX, centerY);
        
        // Apply a slight random rotation for a scattered look
        const rotation = (Math.random() - 0.5) * 0.1; // +/- ~5.7 degrees
        ctx.rotate(rotation);
        
        // Draw shadow for depth
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 35 * scale;
        ctx.shadowOffsetX = 10 * scale;
        ctx.shadowOffsetY = 15 * scale;
        
        // Draw polaroid body
        ctx.fillStyle = '#f5f5f4'; // stone-100
        ctx.fillRect(-polaroidWidth / 2, -polaroidHeight / 2, polaroidWidth, polaroidHeight);
        
        ctx.shadowColor = 'transparent'; // Reset shadow for inner content
        
        // Calculate image dimensions to fit inside the polaroid frame
        const aspectRatio = img.naturalWidth / img.naturalHeight;
        let drawWidth = imageContainerWidth;
        let drawHeight = drawWidth / aspectRatio;

        if (drawHeight > imageContainerHeight) {
            drawHeight = imageContainerHeight;
            drawWidth = drawHeight * aspectRatio;
        }

        const imageAreaTopMargin = (polaroidWidth - imageContainerWidth) / 2;
        const imageContainerY = -polaroidHeight / 2 + imageAreaTopMargin;
        
        const imgX = -drawWidth / 2; // Center horizontally
        const imgY = imageContainerY + (imageContainerHeight - drawHeight) / 2; // Center vertically
        
        ctx.drawImage(img, imgX, imgY, drawWidth, drawHeight);
        
        // Draw caption
        ctx.fillStyle = '#1c1917'; // stone-900
        ctx.font = `${80 * scale}px 'VT323', monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const captionAreaTop = imageContainerY + imageContainerHeight;
        const captionAreaBottom = polaroidHeight / 2;
        const captionY = captionAreaTop + (captionAreaBottom - captionAreaTop) / 2;

        ctx.fillText(style, 0, captionY);
        
        ctx.restore();
    });

    return canvas.toDataURL('image/jpeg', 0.9);
}