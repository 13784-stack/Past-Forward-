/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { loadImage } from './utils';

// --- Video Constants ---
const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 30;

// --- Timing Constants (in seconds) ---
const INTRO_SECONDS = 2.5;
const OUTRO_SECONDS = 3.0;
const IMAGE_DURATION = 3.0; // Total time one image slot takes, including transition
const TRANSITION_DURATION = 1.0; // Crossfade/Wipe transition time

// --- Offscreen Canvas for Grain Effect (Performance) ---
const grainCanvas = document.createElement('canvas');
const grainCtx = grainCanvas.getContext('2d');
grainCanvas.width = 100;
grainCanvas.height = 100;
if (grainCtx) {
    const imageData = grainCtx.createImageData(100, 100);
    for (let i = 0; i < imageData.data.length; i += 4) {
        const value = Math.random() * 80; // Control grain intensity
        imageData.data[i] = value;
        imageData.data[i + 1] = value;
        imageData.data[i + 2] = value;
        imageData.data[i + 3] = 20; // Control grain opacity
    }
    grainCtx.putImageData(imageData, 0, 0);
}
const grainPattern = grainCtx ? grainCtx.createPattern(grainCanvas, 'repeat') : null;

// --- State interfaces for persistent film effects ---
interface Scratch { x: number; y: number; height: number; life: number; }
interface Dust { x: number; y: number; radius: number; life: number; }


// --- Drawing Helper Functions ---

function drawVignette(ctx: CanvasRenderingContext2D) {
    const gradient = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, WIDTH / 3, WIDTH / 2, HEIGHT / 2, WIDTH / 1.5);
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawFilmGrain(ctx: CanvasRenderingContext2D) {
    if (grainPattern) {
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.restore();
    }
}

function drawTextWithBackground(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `bold 64px 'Press Start 2P', cursive`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#f5f5f4'; // Slightly off-white
    ctx.fillText(text, x, y);
    ctx.restore();
}

function drawFilmFrame(ctx: CanvasRenderingContext2D) {
    const frameColor = '#0a0a0a';
    const borderWidth = 80;
    
    ctx.fillStyle = frameColor;
    // Top and bottom bars
    ctx.fillRect(0, 0, WIDTH, borderWidth);
    ctx.fillRect(0, HEIGHT - borderWidth, WIDTH, HEIGHT);

    // Sprocket holes
    const holeHeight = 40;
    const holeWidth = 25;
    const holeSpacing = 60;
    ctx.fillStyle = '#1c1917'; // Dark brown, not pure black
    for (let y = 15; y < HEIGHT; y += holeSpacing) {
        ctx.fillRect(25, y, holeWidth, holeHeight); // Left
        ctx.fillRect(WIDTH - 25 - holeWidth, y, holeWidth, holeHeight); // Right
    }
}

function updateAndDrawScratchesAndDust(ctx: CanvasRenderingContext2D, frameCount: number, scratches: Scratch[], dust: Dust[]) {
    // Add new artifacts occasionally
    if (frameCount % 5 === 0 && Math.random() > 0.7) {
        scratches.push({
            x: Math.random() * WIDTH,
            y: 0,
            height: Math.random() * HEIGHT,
            life: Math.random() * 20 + 10, // last for 10-30 frames
        });
    }
    if (frameCount % 3 === 0 && Math.random() > 0.5) {
        dust.push({
            x: Math.random() * WIDTH,
            y: Math.random() * HEIGHT,
            radius: Math.random() * 1.5 + 0.5,
            life: Math.random() * 15 + 10,
        });
    }

    // Draw and update scratches
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = Math.random() * 1.5 + 0.5;
    scratches.forEach((s, i) => {
        ctx.globalAlpha = (s.life / 20) * 0.4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x, s.y + s.height);
        ctx.stroke();
        s.life--;
        if (s.life <= 0) scratches.splice(i, 1);
    });

    // Draw and update dust
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    dust.forEach((d, i) => {
        ctx.globalAlpha = (d.life / 15) * 0.5;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
        ctx.fill();
        d.life--;
        if (d.life <= 0) dust.splice(i, 1);
    });

    ctx.globalAlpha = 1.0;
}


function getKenBurnsTransform(img: HTMLImageElement, progress: number, index: number) {
    const imgAspect = img.width / img.height;
    const canvasAspect = WIDTH / HEIGHT;

    let sWidth, sHeight;
    if (imgAspect > canvasAspect) { // Image is wider
        sHeight = img.height;
        sWidth = sHeight * canvasAspect;
    } else { // Image is taller
        sWidth = img.width;
        sHeight = sWidth / canvasAspect;
    }

    const zoom = 1.2;
    const isZoomIn = index % 2 === 0;
    const currentScale = isZoomIn ? 1 + (zoom - 1) * progress : zoom - (zoom - 1) * progress;
    
    const newWidth = sWidth / currentScale;
    const newHeight = sHeight / currentScale;

    const startX = (img.width - newWidth) * (index % 2);
    const endX = (img.width - newWidth) * (1 - (index % 2));
    const startY = (img.height - newHeight) * (Math.floor(index / 2) % 2);
    const endY = (img.height - newHeight) * (1 - (Math.floor(index / 2) % 2));

    const sx = startX + (endX - startX) * progress;
    const sy = startY + (endY - startY) * progress;

    return { sx, sy, sWidth: newWidth, sHeight: newHeight };
}

/**
 * Creates a montage video from a collection of decade images.
 * @param imageData A record mapping decade strings to their image data URLs.
 * @returns A promise that resolves to a Blob of the generated video file.
 */
export async function createMontageVideo(imageData: Record<string, string>): Promise<Blob> {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D canvas context');
    
    const scratches: Scratch[] = [];
    const dust: Dust[] = [];

    await document.fonts.ready;
    
    const entries = Object.entries(imageData);
    const loadedImages = await Promise.all(
        entries.map(([, url]) => loadImage(url))
    );
    
    const TransitionType = {
        CROSSFADE: 'crossfade',
        WIPE_RIGHT: 'wipe_right',
        FILM_BURN: 'film_burn'
    };
    const transitionOptions = Object.values(TransitionType);
    const transitions = entries.map(() => transitionOptions[Math.floor(Math.random() * transitionOptions.length)]);

    function drawImageWithEffects(
        ctx: CanvasRenderingContext2D,
        img: HTMLImageElement,
        transform: { sx: number; sy: number; sWidth: number; sHeight: number },
        caption: string | null,
        timeInSlot: number
    ) {
        const savedAlpha = ctx.globalAlpha;
        ctx.save();
        ctx.globalAlpha = savedAlpha;

        ctx.drawImage(img, transform.sx, transform.sy, transform.sWidth, transform.sHeight, 0, 0, WIDTH, HEIGHT);
        
        ctx.globalCompositeOperation = 'color';
        ctx.fillStyle = '#704214'; // Sepia color
        ctx.globalAlpha *= 0.4;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = savedAlpha;
        
        if (caption) {
            const captionFadeDuration = 0.5;
            let captionAlpha = 1;
            if (timeInSlot < captionFadeDuration) {
                captionAlpha = timeInSlot / captionFadeDuration;
            } else if (timeInSlot > IMAGE_DURATION - captionFadeDuration) {
                captionAlpha = (IMAGE_DURATION - timeInSlot) / captionFadeDuration;
            }
            drawTextWithBackground(ctx, caption, WIDTH / 2, HEIGHT - 100, captionAlpha * savedAlpha);
        }
        
        ctx.restore();
    }


    const stream = canvas.captureStream(FPS);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm; codecs=vp9' });
    const chunks: Blob[] = [];
    recorder.ondataavailable = e => chunks.push(e.data);
    
    return new Promise((resolve, reject) => {
        recorder.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            resolve(blob);
        };
        recorder.onerror = (e) => {
            reject(new Error(`MediaRecorder error: ${e}`));
        };
        
        recorder.start();

        let startTime: number | null = null;
        let frameCount = 0;
        const totalImageDuration = entries.length * IMAGE_DURATION;
        const totalDuration = INTRO_SECONDS + totalImageDuration + OUTRO_SECONDS;

        const animate = (timestamp: number) => {
            if (!startTime) startTime = timestamp;
            const elapsed = (timestamp - startTime) / 1000;
            
            if (elapsed >= totalDuration) {
                recorder.stop();
                return;
            }
            frameCount++;

            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, WIDTH, HEIGHT);

            const jitterY = (Math.random() - 0.5) * 4;
            ctx.save();
            ctx.translate(0, jitterY);

            if (elapsed < INTRO_SECONDS) {
                const introProgress = elapsed / INTRO_SECONDS;
                const alpha = Math.sin(introProgress * Math.PI);
                drawTextWithBackground(ctx, "Past Forward", WIDTH / 2, HEIGHT / 2 + 30, alpha);
            } else if (elapsed >= INTRO_SECONDS + totalImageDuration) {
                const outroProgress = (elapsed - (INTRO_SECONDS + totalImageDuration)) / OUTRO_SECONDS;
                const alpha = Math.sin(outroProgress * Math.PI);
                drawTextWithBackground(ctx, "Made with Google AI", WIDTH / 2, HEIGHT / 2 + 30, alpha);
            } else {
                const imageTime = elapsed - INTRO_SECONDS;
                const imageIndex = Math.floor(imageTime / IMAGE_DURATION);
                const timeInSlot = imageTime % IMAGE_DURATION;

                if (imageIndex < entries.length) {
                    const currentImg = loadedImages[imageIndex];
                    const currentCaption = entries[imageIndex][0];
                    const kenBurnsProgress = timeInSlot / IMAGE_DURATION;
                    const currentTransform = getKenBurnsTransform(currentImg, kenBurnsProgress, imageIndex);
                    
                    const isLastImage = imageIndex === entries.length - 1;
                    const transitionStart = IMAGE_DURATION - TRANSITION_DURATION;
                    const inTransition = timeInSlot >= transitionStart && !isLastImage;
                    
                    const transitionType = transitions[imageIndex];

                    if (inTransition && transitionType === TransitionType.CROSSFADE) {
                        const transitionProgress = (timeInSlot - transitionStart) / TRANSITION_DURATION;
                        const nextImg = loadedImages[imageIndex + 1];
                        const nextKenBurnsProgress = (timeInSlot - transitionStart) / TRANSITION_DURATION;
                        const nextTransform = getKenBurnsTransform(nextImg, nextKenBurnsProgress, imageIndex + 1);

                        ctx.globalAlpha = 1 - transitionProgress;
                        drawImageWithEffects(ctx, currentImg, currentTransform, currentCaption, timeInSlot);
                        
                        ctx.globalAlpha = transitionProgress;
                        drawImageWithEffects(ctx, nextImg, nextTransform, null, timeInSlot);

                        ctx.globalAlpha = 1.0;
                    } else {
                        drawImageWithEffects(ctx, currentImg, currentTransform, currentCaption, timeInSlot);
                        
                        if (inTransition) {
                            const transitionProgress = (timeInSlot - transitionStart) / TRANSITION_DURATION;
                            const nextImg = loadedImages[imageIndex + 1];
                            const nextKenBurnsProgress = (timeInSlot - transitionStart) / TRANSITION_DURATION;
                            const nextTransform = getKenBurnsTransform(nextImg, nextKenBurnsProgress, imageIndex + 1);

                            if (transitionType === TransitionType.WIPE_RIGHT) {
                                ctx.save();
                                ctx.beginPath();
                                ctx.rect(0, 0, WIDTH * transitionProgress, HEIGHT);
                                ctx.clip();
                                drawImageWithEffects(ctx, nextImg, nextTransform, null, timeInSlot);
                                ctx.restore();
                            } else if (transitionType === TransitionType.FILM_BURN) {
                                const burnProgress = transitionProgress;
                                const gradient = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 0, WIDTH / 2, HEIGHT / 2, WIDTH * 0.7);
                                gradient.addColorStop(0, `rgba(255, 200, 100, ${Math.sin(burnProgress * Math.PI) * 0.7})`);
                                gradient.addColorStop(1, `rgba(255, 50, 0, 0)`);
                                ctx.fillStyle = gradient;
                                ctx.fillRect(0, 0, WIDTH, HEIGHT);
                            }
                        }
                    }
                }
            }
            updateAndDrawScratchesAndDust(ctx, frameCount, scratches, dust);
            drawFilmGrain(ctx);
            drawVignette(ctx);
            
            ctx.restore();

            drawFilmFrame(ctx);

            requestAnimationFrame(animate);
        };
        
        requestAnimationFrame(animate);
    });
}
