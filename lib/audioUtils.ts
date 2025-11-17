/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

let audioCtx: AudioContext | null = null;
let isInitialized = false;

// Must be called from a user-initiated event (e.g., a click)
const initializeAudio = () => {
    if (isInitialized || typeof window === 'undefined') return;
    try {
        audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        isInitialized = true;
    } catch (e) {
        console.error("Web Audio API is not supported in this browser.", e);
    }
};

// Generic function to play a tone
const playTone = (freq: number, duration: number, type: OscillatorType = 'sine', volume: number = 0.2) => {
    if (!audioCtx) return;
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + duration);
};

// --- Specific Sound Effects ---

export const playClickSound = () => {
    initializeAudio();
    if (!audioCtx) return;
    playTone(880, 0.1, 'triangle');
};

export const playStartSound = () => {
    initializeAudio();
    if (!audioCtx) return;
    const freqs = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
    freqs.forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.15, 'square'), i * 80);
    });
};

export const playSuccessSound = () => {
    initializeAudio();
    if (!audioCtx) return;
    const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    freqs.forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.2, 'sine'), i * 100);
    });
};

export const playErrorSound = () => {
    initializeAudio();
    if (!audioCtx) return;
    playTone(220, 0.5, 'sawtooth');
    setTimeout(() => playTone(164, 0.5, 'sawtooth'), 150);
};

export const playCaptureSound = () => {
    initializeAudio();
    if (!audioCtx) return;
    
    const bufferSize = audioCtx.sampleRate * 0.1; // 0.1 second shutter
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const output = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
    }

    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    
    const gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);

    source.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    source.start();
};

export const playSingleSuccessSound = () => {
    initializeAudio();
    if (!audioCtx) return;
    playTone(1046.50, 0.2, 'sine'); // C6
};
