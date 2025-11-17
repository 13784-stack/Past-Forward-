/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, ChangeEvent, useRef, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { generateDecadeImage, getDetailedPromptForStyle } from './services/geminiService';
import PolaroidCard from './components/PolaroidCard';
import { createThumbnail, dataURLtoFile } from './lib/utils';
import Footer from './components/Footer';
import { playClickSound, playErrorSound, playSingleSuccessSound, playStartSound, playSuccessSound } from './lib/audioUtils';
import { addToHistory } from './lib/historyUtils';
import GeneratingDisplay from './components/GeneratingDisplay';
import CursorTrail from './components/CursorTrail';
import Confetti from './components/Confetti';
import { createAlbumPage } from './lib/albumUtils';

// Lazy load modals to improve initial page load speed
const FullScreenModal = lazy(() => import('./components/FullScreenModal'));
const CameraModal = lazy(() => import('./components/CameraModal'));
const EditModal = lazy(() => import('./components/EditModal'));
const HowItWorksModal = lazy(() => import('./components/HowItWorksModal'));
const HistoryModal = lazy(() => import('./components/HistoryModal'));
const AboutModal = lazy(() => import('./components/AboutModal'));
const FeedbackModal = lazy(() => import('./components/FeedbackModal'));


const INITIAL_STYLES = ['1970s', '1980s', '1990s', '2000s'];

const GHOST_POLAROIDS_CONFIG = [
  { initial: { x: "-150%", y: "-100%", rotate: -30 }, transition: { delay: 0.2 } },
  { initial: { x: "150%", y: "-80%", rotate: 25 }, transition: { delay: 0.4 } },
  { initial: { x: "-120%", y: "120%", rotate: 45 }, transition: { delay: 0.6 } },
  { initial: { x: "180%", y: "90%", rotate: -20 }, transition: { delay: 0.8 } },
  { initial: { x: "0%", y: "-200%", rotate: 0 }, transition: { delay: 0.5 } },
  { initial: { x: "100%", y: "150%", rotate: 10 }, transition: { delay: 0.3 } },
];


type ImageStatus = 'pending' | 'done' | 'error';
interface GeneratedImage {
    status: ImageStatus;
    url?: string;
    thumbnailUrl?: string;
    error?: string;
}

export type Theme = 'light' | 'dark';

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    color: string;
}


const primaryButtonClasses = "font-press-start text-sm md:text-base text-white dark:text-black bg-cyan-600 dark:bg-cyan-400 border-2 border-black rounded-none px-6 py-3 shadow-[4px_4px_0_#000] transition-all duration-100 ease-in-out hover:bg-cyan-700 dark:hover:bg-cyan-300 hover:shadow-[6px_6px_0_#000,0_0_15px_#22d3ee] disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:shadow-none disabled:text-slate-200 dark:disabled:text-slate-400 disabled:cursor-not-allowed";
const secondaryButtonClasses = "font-press-start text-sm md:text-base text-white bg-gray-600 dark:bg-slate-700 border-2 border-black rounded-none px-6 py-3 shadow-[4px_4px_0_#000] transition-all duration-100 ease-in-out hover:bg-gray-700 dark:hover:bg-slate-600 hover:shadow-[6px_6px_0_#000,0_0_15px_#22d3ee] disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:shadow-none disabled:text-slate-200 dark:disabled:text-slate-400 disabled:cursor-not-allowed";

const motionButtonProps = {
    whileHover: { y: -3, scale: 1.05 },
    whileTap: { y: 0, scale: 1 },
    // FIX: Explicitly cast 'spring' to a const to satisfy framer-motion's Transition type.
    transition: { type: 'spring' as const, stiffness: 400, damping: 15 }
};

const useMediaQuery = (query: string) => {
    const [matches, setMatches] = useState(false);
    useEffect(() => {
        const media = window.matchMedia(query);
        if (media.matches !== matches) {
            setMatches(media.matches);
        }
        const listener = () => setMatches(media.matches);
        window.addEventListener('resize', listener);
        return () => window.removeEventListener('resize', listener);
    }, [matches, query]);
    return matches;
};

const titleContainerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.08,
            delayChildren: 0.2,
        },
    },
};

const titleLetterVariants: Variants = {
    hidden: { opacity: 0, y: 50, scale: 0.5 },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
            type: 'spring',
            stiffness: 250,
            damping: 12,
        }
    },
};
const titleString = "Past Forward";

const subtitleContainerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.015,
            delayChildren: 0.8,
        },
    },
    hover: {
        transition: {
            staggerChildren: 0.03,
        }
    }
};

const subtitleLetterVariants: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
    hover: {
        y: -2,
        scale: 1.05,
        color: '#0891b2', // dark: '#a5f3fc'
        transition: { type: 'spring', stiffness: 350, damping: 10 }
    }
};
const subtitleString = "UPLOAD A PHOTO. TRAVEL THROUGH TIME. AI REIMAGINES YOU IN DIFFERENT DECADES.";

const polaroidGridItemVariants: Variants = {
    hidden: {
        opacity: 0,
        y: 30, // Shorter slide-up for a more subtle entrance
        scale: 0.95, // Less dramatic zoom effect
        rotate: -8, // Start with a slight tilt for a "falling" effect
    },
    visible: (index: number) => ({
        opacity: 1,
        y: 0,
        scale: 1,
        rotate: (Math.random() - 0.5) * 4, // Settle to a very gentle, random final rotation
        transition: {
            type: 'spring',
            stiffness: 80, // Softer spring for a smoother feel
            damping: 18,    // More damping to reduce bounciness
            delay: 0.5 + index * 0.08, // Slightly adjusted stagger timing
        },
    }),
};

const resultsActionsContainerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        delay: 1.2,
        staggerChildren: 0.1,
      },
    },
};
  
const resultsActionsItemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
};

function App() {
    const [uploadedImage, setUploadedImage] = useState<string | null>(null);
    const [generatedImages, setGeneratedImages] = useState<Record<string, GeneratedImage>>({});
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [appState, setAppState] = useState<'idle' | 'image-uploaded' | 'generating' | 'results-shown'>('idle');
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [styles, setStyles] = useState<string[]>(INITIAL_STYLES);
    const [customPrompt, setCustomPrompt] = useState('');
    const [isCustomGenerating, setIsCustomGenerating] = useState(false);
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const [isShareSupported, setIsShareSupported] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<number | null>(null);
    const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
    const [editingState, setEditingState] = useState<{
        isOpen: boolean;
        imageUrl: string | null;
        caption: string | null;
    }>({ isOpen: false, imageUrl: null, caption: null });
    const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [isAboutOpen, setIsAboutOpen] = useState(false);
    const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
    const [feedbackGiven, setFeedbackGiven] = useState(() => !!sessionStorage.getItem('feedbackGiven'));
    const [theme, setTheme] = useState<Theme>('dark');
    const [isAlbumDownloading, setIsAlbumDownloading] = useState(false);
    const audioRef = useRef<HTMLAudioElement>(null);
    const isMobile = useMediaQuery('(max-width: 768px)');
    const prevGeneratedImagesRef = useRef(generatedImages);

    useEffect(() => {
        const savedTheme = localStorage.getItem('theme') as Theme | null;
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
        setTheme(initialTheme);
    }, []);

    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('theme', theme);
    }, [theme]);

    // Effect for light mode's animated canvas background
    useEffect(() => {
        if (theme !== 'light') {
            return; // Only run this effect in light mode
        }

        const canvas = document.getElementById('light-mode-background') as HTMLCanvasElement;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        let particles: Particle[] = [];
        
        const colors = {
            main: 'rgba(156, 163, 175, 0.5)', // gray-400
            accent: 'rgba(34, 211, 238, 0.7)', // cyan-400
            line: 'rgba(209, 213, 219, 0.4)' // gray-300
        };

        const init = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            const numParticles = window.innerWidth > 768 ? 100 : 50;
            particles = [];
            for (let i = 0; i < numParticles; i++) {
                particles.push({
                    x: Math.random() * canvas.width,
                    y: Math.random() * canvas.height,
                    vx: (Math.random() - 0.5) * 0.5,
                    vy: (Math.random() - 0.5) * 0.5,
                    radius: Math.random() * 1.5 + 1,
                    color: Math.random() > 0.9 ? colors.accent : colors.main,
                });
            }
        };

        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const connectDistance = window.innerWidth > 768 ? 120 : 80;

            // Update and draw particles
            for (const p of particles) {
                p.x += p.vx;
                p.y += p.vy;

                // Wrap around edges
                if (p.x < 0) p.x = canvas.width;
                if (p.x > canvas.width) p.x = 0;
                if (p.y < 0) p.y = canvas.height;
                if (p.y > canvas.height) p.y = 0;

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = p.color;
                ctx.fill();
            }

            // Draw connecting lines
            ctx.strokeStyle = colors.line;
            ctx.lineWidth = 0.5;
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < connectDistance) {
                        ctx.globalAlpha = 1 - (distance / connectDistance);
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.stroke();
                        ctx.globalAlpha = 1.0;
                    }
                }
            }
            
            animationFrameId = requestAnimationFrame(animate);
        };

        const handleResize = () => init();

        init();
        animate();
        window.addEventListener('resize', handleResize);

        // Cleanup function
        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
            if (ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
        };
    }, [theme]); // This effect depends on the theme

    const toggleTheme = () => {
        setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
        playClickSound();
    };

    // Effect to handle music autoplay
    useEffect(() => {
        const audioEl = audioRef.current;
        if (audioEl) {
            audioEl.volume = 0.4; // Set a pleasant volume
            const playPromise = audioEl.play();
            if (playPromise !== undefined) {
                playPromise.catch(error => {
                    console.warn("Music autoplay was prevented by the browser. It will start after the first user interaction.", error);
                    // Define a function to start music on the first click/tap
                    const startMusicOnInteraction = () => {
                        audioEl.play().catch(e => console.error("Could not play music even after interaction:", e));
                        // Clean up the event listener so it only runs once
                        window.removeEventListener('click', startMusicOnInteraction);
                        window.removeEventListener('touchend', startMusicOnInteraction);
                    };
                    // Add listeners for both click and touch events
                    window.addEventListener('click', startMusicOnInteraction);
                    window.removeEventListener('touchend', startMusicOnInteraction);
                });
            }
        }
    }, []); // Empty dependency array ensures this runs only once on mount

    useEffect(() => {
        if (navigator.share && typeof navigator.canShare === 'function') {
            const dummyFile = new File(["dummy"], "dummy.txt", { type: "text/plain" });
            if (navigator.canShare({ files: [dummyFile] })) {
                setIsShareSupported(true);
            }
        }
    }, []);

    useEffect(() => {
        const prevImages = prevGeneratedImagesRef.current;
        Object.keys(generatedImages).forEach(decade => {
            const currentStatus = generatedImages[decade]?.status;
            const prevStatus = prevImages[decade]?.status;
            if (prevStatus === 'pending' && currentStatus === 'done') {
                playSingleSuccessSound();
            } else if (prevStatus === 'pending' && currentStatus === 'error') {
                playErrorSound();
            }
        });
        prevGeneratedImagesRef.current = generatedImages;
    }, [generatedImages]);
    
    const setupUploadedImage = (imageDataUrl: string) => {
        setUploadedImage(imageDataUrl);
        setAppState('image-uploaded');
        setGeneratedImages({});
        setStyles(INITIAL_STYLES);
        setUploadProgress(null);
        setUploadedFileName(null);
    };

    const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
        playClickSound();
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            setUploadedFileName(file.name);
            
            reader.onloadstart = () => {
                setUploadProgress(0);
            };

            reader.onprogress = (event) => {
                if (event.lengthComputable) {
                    const progress = (event.loaded / event.total) * 100;
                    setUploadProgress(progress);
                }
            };
            
            reader.onloadend = () => {
                setUploadProgress(100);
                setTimeout(() => {
                    setupUploadedImage(reader.result as string);
                }, 500); // Wait for the progress bar to hit 100%
            };

            reader.onerror = (err) => {
                console.error("File reading error:", err);
                alert(`Error reading file: ${file.name}`);
                setUploadProgress(null);
                setUploadedFileName(null);
            };

            reader.readAsDataURL(file);
        }
    };

    const handlePhotoTaken = (imageDataUrl: string) => {
        setupUploadedImage(imageDataUrl);
        setIsCameraOpen(false);
    };

    const handleGenerateClick = async () => {
        if (!uploadedImage) return;

        playStartSound();
        setIsLoading(true);
        setAppState('generating');
        setStyles(INITIAL_STYLES);

        const initialImages: Record<string, GeneratedImage> = {};
        INITIAL_STYLES.forEach(decade => {
            initialImages[decade] = { status: 'pending' };
        });
        setGeneratedImages(initialImages);

        const stylesToProcess = [...INITIAL_STYLES];

        for (let i = 0; i < stylesToProcess.length; i++) {
            const style = stylesToProcess[i];
            try {
                const prompt = getDetailedPromptForStyle(style);
                const resultUrl = await generateDecadeImage(uploadedImage, prompt);
                const thumbnailUrl = await createThumbnail(resultUrl);
                await addToHistory({ url: resultUrl, caption: style });
                setGeneratedImages(prev => ({
                    ...prev,
                    [style]: { status: 'done', url: resultUrl, thumbnailUrl },
                }));
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
                setGeneratedImages(prev => ({
                    ...prev,
                    [style]: { status: 'error', error: errorMessage },
                }));
                console.error(`Failed to generate image for ${style}:`, err);

                if (errorMessage.includes("You've exceeded the daily limit")) {
                    console.warn("Daily quota reached. Halting all further image generation.");
                    const remainingStyles = stylesToProcess.slice(i + 1);
                    if (remainingStyles.length > 0) {
                        setGeneratedImages(prev => {
                            const updatedImages = { ...prev };
                            remainingStyles.forEach(remStyle => {
                                updatedImages[remStyle] = { status: 'error', error: 'Cancelled due to API limit.' };
                            });
                            return updatedImages;
                        });
                    }
                    break;
                }
            }
        }

        setIsLoading(false);
        setAppState('results-shown');
    };

    const handleRegenerateDecade = async (style: string) => {
        if (!uploadedImage) return;
        if (generatedImages[style]?.status === 'pending') return;
        
        playStartSound();
        console.log(`Regenerating image for ${style}...`);
        setGeneratedImages(prev => ({ ...prev, [style]: { status: 'pending' } }));

        try {
            const prompt = getDetailedPromptForStyle(style);
            const resultUrl = await generateDecadeImage(uploadedImage, prompt);
            const thumbnailUrl = await createThumbnail(resultUrl);
            await addToHistory({ url: resultUrl, caption: style });
            setGeneratedImages(prev => ({ ...prev, [style]: { status: 'done', url: resultUrl, thumbnailUrl } }));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
            setGeneratedImages(prev => ({ ...prev, [style]: { status: 'error', error: errorMessage } }));
            console.error(`Failed to regenerate image for ${style}:`, err);
        }
    };
    
    const handleReset = () => {
        playClickSound();
        setUploadedImage(null);
        setGeneratedImages({});
        setAppState('idle');
        setStyles(INITIAL_STYLES);
        setCustomPrompt('');
        setUploadProgress(null);
        setUploadedFileName(null);
        sessionStorage.removeItem('feedbackGiven');
        setFeedbackGiven(false);
    };

    const handleDownloadIndividualImage = (style: string) => {
        const image = generatedImages[style];
        if (image?.status === 'done' && image.url) {
            if (window.confirm(`Are you sure you want to download the ${style} image?`)) {
                const link = document.createElement('a');
                link.href = image.url;
                link.download = `past-forward-${style}.jpg`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
        }
    };
    
    const handleShareIndividualImage = async (style: string) => {
        const image = generatedImages[style];
        if (image?.status === 'done' && image.url) {
            try {
                const file = await dataURLtoFile(image.url, `past-forward-${style}.jpg`);
                if (file && navigator.canShare({ files: [file] })) {
                    await navigator.share({
                        files: [file],
                        title: `Past Forward: My ${style} Look!`,
                        text: `Check out my photo reimagined in the ${style} with Past Forward on Google AI Studio!`,
                    });
                } else {
                    alert("This image can't be shared from your browser.");
                }
            } catch (error) {
                if (error instanceof DOMException && error.name === 'AbortError') return;
                console.error('Error sharing image:', error);
                alert('Sharing failed. Please try again.');
            }
        }
    };
    
    const handleEmailShareIndividualImage = (style: string) => {
        const image = generatedImages[style];
        if (image?.status === 'done' && image.url) {
            // First, trigger the download automatically for the user.
            handleDownloadIndividualImage(style);

            // Then, open the email client with a helpful message.
            setTimeout(() => {
                const subject = encodeURIComponent(`Check out my ${style} look from Past Forward!`);
                const body = encodeURIComponent(
`Hi there,

I've just downloaded my ${style} photo from the Past Forward app. I'm sharing it with you as an attachment!

Cheers,
A Fellow Time-Traveler`
                );
                const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`;
                window.open(gmailUrl, '_blank', 'noopener,noreferrer');
            }, 500); // A small delay to ensure the download has time to start.
        } else {
            alert("The image must be generated before you can share it via email.");
        }
    };

    const handleCustomGenerate = async () => {
        if (!customPrompt.trim() || !uploadedImage || isCustomGenerating) return;

        playStartSound();
        setIsCustomGenerating(true);
        const newStyle = customPrompt.trim();
        
        setStyles(prev => [...prev, newStyle]);
        setGeneratedImages(prev => ({ ...prev, [newStyle]: { status: 'pending' } }));
        setCustomPrompt('');

        try {
            const prompt = getDetailedPromptForStyle(newStyle);
            const resultUrl = await generateDecadeImage(uploadedImage, prompt);
            const thumbnailUrl = await createThumbnail(resultUrl);
            await addToHistory({ url: resultUrl, caption: newStyle });
            // FIX: Corrected variable name from `newUrl` to `resultUrl`.
            setGeneratedImages(prev => ({ ...prev, [newStyle]: { status: 'done', url: resultUrl, thumbnailUrl } }));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
            setGeneratedImages(prev => ({ ...prev, [newStyle]: { status: 'error', error: errorMessage } }));
            console.error(`Failed to generate image for ${newStyle}:`, err);
        } finally {
            setIsCustomGenerating(false);
        }
    };

    const handleDownloadAlbum = async () => {
        // FIX: Explicitly cast the result of Object.entries to fix type inference issues
        // where `image` was being inferred as `unknown`.
        const successfulImages = (Object.entries(generatedImages) as [string, GeneratedImage][])
            .filter(([, image]) => image.status === 'done' && image.url)
            .reduce((acc, [style, image]) => {
                acc[style] = image.url!;
                return acc;
            }, {} as Record<string, string>);
    
        if (Object.keys(successfulImages).length === 0) {
            alert("No images have been successfully generated to create an album.");
            return;
        }
        
        playStartSound();
        setIsAlbumDownloading(true);
    
        try {
            const albumDataUrl = await createAlbumPage(successfulImages);
            const link = document.createElement('a');
            link.href = albumDataUrl;
            link.download = 'past-forward-album.jpg';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            playSuccessSound();
        } catch (error) {
            console.error("Failed to create or download album:", error);
            alert("Sorry, there was an error creating the album. Please try again.");
            playErrorSound();
        } finally {
            setIsAlbumDownloading(false);
        }
    };

    const handleCardDoubleClick = (imageUrl: string) => {
        setSelectedImage(imageUrl);
    };

    const handleOpenEditModal = (caption: string) => {
        const image = generatedImages[caption];
        if (image?.status === 'done' && image.url) {
            playClickSound();
            setEditingState({ isOpen: true, imageUrl: image.url, caption });
        }
    };

    const handleCloseEditModal = () => {
        setEditingState({ isOpen: false, imageUrl: null, caption: null });
    };

    const handleSaveEdit = async (newImageUrl: string, originalCaption: string) => {
        playSuccessSound();
        let newCaption = `${originalCaption} (edit)`;
        let counter = 1;
        // Ensure the new caption is unique
        while (styles.includes(newCaption)) {
            counter++;
            newCaption = `${originalCaption} (edit ${counter})`;
        }
        
        const newThumbnailUrl = await createThumbnail(newImageUrl);
        await addToHistory({ url: newImageUrl, caption: newCaption });
        setStyles(prev => [...prev, newCaption]);
        setGeneratedImages(prev => ({
            ...prev,
            [newCaption]: { status: 'done', url: newImageUrl, thumbnailUrl: newThumbnailUrl }
        }));
        handleCloseEditModal();
    };

    const handleOpenFeedbackModal = () => {
        playClickSound();
        setIsFeedbackModalOpen(true);
    };

    const handleFeedbackSubmit = (rating: number) => {
        playClickSound();
        console.log(`Feedback received: ${rating} stars.`);
        sessionStorage.setItem('feedbackGiven', 'true');
        setFeedbackGiven(true);
        setIsFeedbackModalOpen(false);
        alert('Thank you for your feedback!');
    };

    return (
        <main className={`min-h-screen w-full flex flex-col items-center p-2 sm:p-4 md:p-6 lg:p-8 pb-28 sm:pb-32 md:pb-24 relative ${
            appState === 'generating' || appState === 'results-shown' ? 'justify-start pt-8 sm:pt-12 md:pt-16' : 'justify-center'
        }`}>
            
            {appState === 'results-shown' && <Confetti />}

            {/* Audio element for background music. 
                NOTE: A synthwave track must be placed at 'synthwave-retro-80s-321106.mp3' for this to work. */}
            <audio ref={audioRef} src="synthwave-retro-80s-321106.mp3" loop preload="auto" />
            
            {/* The cursor trail should only be active in dark mode for the 'stars' theme */}
            {theme === 'dark' && <CursorTrail />}
            
            <div className="z-10 flex flex-col items-center justify-center w-full flex-1 min-h-0">
                <div className="text-center mb-6 md:mb-10 p-2 sm:p-4 border-4 border-cyan-500 dark:border-cyan-400 bg-white/75 dark:bg-slate-900/75 backdrop-blur-sm shadow-[8px_8px_0px_#000000] w-full max-w-5xl">
                    <motion.h1 
                        className="text-2xl sm:text-4xl lg:text-5xl font-press-start text-cyan-600 dark:text-cyan-400 flex flex-wrap justify-center overflow-hidden tracking-tighter cursor-pointer text-shadow-retro"
                        variants={titleContainerVariants}
                        initial="hidden"
                        animate="visible"
                        aria-label={titleString}
                        onClick={() => {
                            playClickSound();
                            setIsHowItWorksOpen(true);
                        }}
                    >
                        {titleString.split('').map((char, index) => (
                            <motion.span 
                                key={index} 
                                variants={titleLetterVariants} 
                                className={`transition-colors ${char === ' ' ? 'w-2 sm:w-4 lg:w-6' : ''}`}
                                whileHover={{ y: -5, scale: 1.1, color: theme === 'light' ? '#0e7490' : '#67e8f9' }}
                                whileTap={{ scale: 0.9 }}
                                transition={{ type: 'spring', stiffness: 350, damping: 10 }}
                            >
                                {char}
                            </motion.span>
                        ))}
                    </motion.h1>
                    <motion.p
                        className="text-gray-700 dark:text-slate-300 mt-4 text-[10px] sm:text-xs lg:text-sm leading-relaxed sm:leading-relaxed mx-auto flex flex-wrap justify-center text-shadow-retro"
                        variants={subtitleContainerVariants}
                        initial="hidden"
                        animate="visible"
                        whileHover="hover"
                    >
                        {subtitleString.split('').map((char, index) => (
                            <motion.span
                                key={index}
                                variants={subtitleLetterVariants}
                                className={`transition-colors ${char === ' ' ? 'w-2' : ''}`}
                            >
                                {char}
                            </motion.span>
                        ))}
                    </motion.p>
                </div>

                <AnimatePresence mode="wait">
                    {appState === 'idle' && (
                        <motion.div
                            key="idle-state"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="relative flex flex-col items-center justify-center w-full"
                        >
                            <div className="dark:hidden">
                                {GHOST_POLAROIDS_CONFIG.map((config, index) => (
                                    <motion.div
                                        key={index}
                                        className="absolute w-64 h-[21rem] md:w-80 md:h-[26rem] rounded-md p-4 bg-gray-900/5 blur-sm"
                                        initial={config.initial}
                                        animate={{ x: "0%", y: "0%", rotate: (Math.random() - 0.5) * 20, scale: 0, opacity: 0 }}
                                        transition={{ ...config.transition, ease: "circOut", duration: 2 }}
                                    />
                                ))}
                            </div>
                             <div className="hidden dark:block">
                                {GHOST_POLAROIDS_CONFIG.map((config, index) => (
                                    <motion.div
                                        key={index}
                                        className="absolute w-64 h-[21rem] md:w-80 md:h-[26rem] rounded-md p-4 bg-slate-900/10 blur-sm"
                                        initial={config.initial}
                                        animate={{ x: "0%", y: "0%", rotate: (Math.random() - 0.5) * 20, scale: 0, opacity: 0 }}
                                        transition={{ ...config.transition, ease: "circOut", duration: 2 }}
                                    />
                                ))}
                            </div>
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 2, duration: 0.8, type: 'spring' }}
                                className="flex flex-col items-center"
                            >
                                {/* Webcam button is now the primary call to action */}
                                <motion.button
                                    {...motionButtonProps}
                                    onClick={() => {
                                        playClickSound();
                                        setIsCameraOpen(true)
                                    }}
                                    className={`${primaryButtonClasses} px-8 py-3 md:px-10 md:py-4 text-lg md:text-2xl`}
                                    aria-label="Use camera to take a photo"
                                >
                                    USE WEBCAM
                                </motion.button>
                                
                                {/* Upload option is now the secondary choice */}
                                <motion.div
                                    className="mt-12 flex flex-col items-center gap-4"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 2.5, duration: 0.5 }}
                                >
                                    <p className="text-gray-600 dark:text-slate-400 text-lg">OR</p>
                                    <AnimatePresence mode="wait">
                                        {uploadProgress === null ? (
                                            <motion.div
                                                key="upload-idle"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                                transition={{ duration: 0.3 }}
                                                className="contents"
                                            >
                                                <div className="transform scale-90 md:scale-100">
                                                    <label htmlFor="file-upload" className="cursor-pointer group transform hover:scale-105 transition-transform duration-300 hover:drop-shadow-[0_0_15px_#22d3ee] dark:hover:drop-shadow-[0_0_15px_#a5f3fc]" onClick={playClickSound}>
                                                        <PolaroidCard caption="UPLOAD_PHOTO.EXE" status="done" />
                                                    </label>
                                                    <input id="file-upload" type="file" className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleImageUpload} />
                                                </div>
                                                <p className="text-gray-600 dark:text-slate-400 text-sm">&gt; Click to upload from disk</p>
                                            </motion.div>
                                        ) : (
                                            <motion.div
                                                key="upload-progress"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                                transition={{ duration: 0.3 }}
                                                className="contents"
                                            >
                                                <div className="transform scale-90 md:scale-100">
                                                    <div className="w-80 h-[26rem] bg-white dark:bg-slate-900 border-4 border-cyan-500 dark:border-cyan-400 shadow-[6px_6px_0px_rgba(0,0,0,0.5)] p-6 flex flex-col items-center justify-center gap-6">
                                                        <svg className="animate-spin h-12 w-12 text-cyan-500 dark:text-cyan-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                        <p className="text-cyan-600 dark:text-cyan-400 text-sm truncate w-full text-center px-2" title={uploadedFileName ?? ''}>{uploadedFileName}</p>
                                                        <div className="w-full h-6 bg-gray-200 dark:bg-slate-700 border-2 border-black p-1">
                                                            <motion.div 
                                                                className="h-full bg-cyan-500 dark:bg-cyan-400" 
                                                                initial={{ width: '0%'}}
                                                                animate={{ width: `${uploadProgress}%` }}
                                                                transition={{ duration: 0.1, ease: 'linear' }}
                                                            />
                                                        </div>
                                                        <p className="text-gray-800 dark:text-white text-lg">{Math.round(uploadProgress ?? 0)}%</p>
                                                    </div>
                                                </div>
                                                <p className="text-gray-600 dark:text-slate-400 text-sm">&gt; Reading from disk...</p>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </motion.div>
                                <motion.p 
                                    className="font-vt323 text-gray-500 dark:text-slate-500 text-[12px] mt-8 max-w-xs text-center"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: 2.8, duration: 0.5 }}
                                >
                                    Your photos are not stored. All processing happens in your current session.
                                </motion.p>
                            </motion.div>
                        </motion.div>
                    )}

                    {appState === 'image-uploaded' && uploadedImage && (
                        <motion.div
                            key="uploaded-state"
                            className="flex flex-col items-center gap-6"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1, transition: { type: 'spring', damping: 15, stiffness: 100 } }}
                            exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.4, ease: 'easeIn' } }}
                        >
                            <PolaroidCard imageUrl={uploadedImage} caption="SOURCE_IMG.JPG" status="done" onDoubleClick={handleCardDoubleClick} />
                            <div className="flex flex-col sm:flex-row items-center gap-4 mt-4">
                                <motion.button {...motionButtonProps} onClick={handleReset} className={secondaryButtonClasses}>BACK</motion.button>
                                <motion.button {...motionButtonProps} onClick={handleGenerateClick} className={primaryButtonClasses}>GENERATE</motion.button>
                            </div>
                        </motion.div>
                    )}

                    {appState === 'generating' && (
                        <GeneratingDisplay 
                            styles={styles}
                            generatedImages={generatedImages}
                        />
                    )}
                    
                    {appState === 'results-shown' && (
                        <motion.div
                            key="results-state"
                            className="w-full flex-1 flex flex-col items-center"
                            initial="hidden"
                            animate="visible"
                        >
                            <div className="w-full max-w-7xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8 md:gap-12 p-2 sm:p-4 md:p-6 lg:p-8">
                                {styles.map((style, index) => (
                                    <motion.div
                                        key={`${style}-${generatedImages[style]?.url}`}
                                        className="flex justify-center"
                                        variants={polaroidGridItemVariants}
                                        custom={index}
                                    >
                                        <PolaroidCard
                                            caption={style}
                                            status={generatedImages[style]?.status || 'pending'}
                                            imageUrl={generatedImages[style]?.url}
                                            thumbnailUrl={generatedImages[style]?.thumbnailUrl}
                                            error={generatedImages[style]?.error}
                                            onShake={handleRegenerateDecade}
                                            onDownload={handleDownloadIndividualImage}
                                            onShare={isShareSupported ? handleShareIndividualImage : undefined}
                                            onEmailShare={handleEmailShareIndividualImage}
                                            onEdit={handleOpenEditModal}
                                            onDoubleClick={handleCardDoubleClick}
                                            isMobile={isMobile}
                                        />
                                    </motion.div>
                                ))}
                            </div>
                            <div className="my-6 md:my-8 flex flex-col items-center justify-center gap-8 w-full px-4">
                                <>
                                    <motion.div
                                        className="flex flex-col md:flex-row flex-wrap items-center justify-center gap-4"
                                        variants={resultsActionsContainerVariants}
                                        initial="hidden"
                                        animate="visible"
                                    >
                                        <motion.div variants={resultsActionsItemVariants}>
                                            <motion.button {...motionButtonProps} onClick={handleReset} className={secondaryButtonClasses}>START OVER</motion.button>
                                        </motion.div>
                                        <motion.div variants={resultsActionsItemVariants}>
                                            <motion.button 
                                                {...motionButtonProps} 
                                                onClick={handleDownloadAlbum}
                                                disabled={isAlbumDownloading}
                                                className={`${secondaryButtonClasses} flex items-center justify-center`}
                                                aria-label="Download all images as a single album JPEG"
                                            >
                                                {isAlbumDownloading ? (
                                                    <svg className="animate-spin h-5 w-5 text-white dark:text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                ) : 'DOWNLOAD ALBUM'}
                                            </motion.button>
                                        </motion.div>
                                        {!feedbackGiven && (
                                            <motion.div variants={resultsActionsItemVariants}>
                                                <motion.button 
                                                    {...motionButtonProps} 
                                                    onClick={handleOpenFeedbackModal}
                                                    className={secondaryButtonClasses}
                                                >
                                                    GIVE FEEDBACK
                                                </motion.button>
                                            </motion.div>
                                        )}
                                    </motion.div>
                                    <motion.div 
                                        className="w-full max-w-lg flex flex-col items-center gap-2"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 1.5, duration: 0.5 }}
                                    >
                                        <label htmlFor="custom-prompt" className="text-base text-gray-800 dark:text-slate-200 text-shadow-retro">
                                            &gt; Or create your own style:
                                        </label>
                                        <div className="flex flex-col sm:flex-row w-full gap-2">
                                            <input
                                                id="custom-prompt"
                                                type="text"
                                                value={customPrompt}
                                                onChange={(e) => setCustomPrompt(e.target.value)}
                                                placeholder="e.g. Cyberpunk, Art Deco"
                                                className="flex-grow bg-gray-200 dark:bg-slate-800 border-2 border-gray-400 dark:border-slate-600 rounded-none px-4 py-2 text-gray-800 dark:text-slate-200 text-xl sm:text-2xl placeholder-gray-500 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 font-vt323"
                                                onKeyDown={(e) => e.key === 'Enter' && handleCustomGenerate()}
                                            />
                                            <motion.button 
                                                {...motionButtonProps}
                                                onClick={handleCustomGenerate} 
                                                disabled={isCustomGenerating || !customPrompt.trim()}
                                                className={`${primaryButtonClasses} px-6 flex items-center justify-center sm:w-auto`}
                                                aria-label="Generate custom style"
                                            >
                                                {isCustomGenerating ? (
                                                <svg className="animate-spin h-5 w-5 text-white dark:text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                ) : 'GO'}
                                            </motion.button>
                                        </div>
                                    </motion.div>
                                </>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
            <Footer 
                onHistoryClick={() => setIsHistoryOpen(true)} 
                onAboutClick={() => setIsAboutOpen(true)}
                theme={theme}
                onToggleTheme={toggleTheme}
            />
            <Suspense fallback={null}>
                <FullScreenModal imageUrl={selectedImage} onClose={() => setSelectedImage(null)} />
                <CameraModal 
                    isOpen={isCameraOpen}
                    onClose={() => setIsCameraOpen(false)}
                    onCapture={handlePhotoTaken}
                />
                <EditModal
                    isOpen={editingState.isOpen}
                    onClose={handleCloseEditModal}
                    onSave={handleSaveEdit}
                    imageUrl={editingState.imageUrl}
                    baseCaption={editingState.caption}
                />
                <HowItWorksModal
                    isOpen={isHowItWorksOpen}
                    onClose={() => setIsHowItWorksOpen(false)}
                />
                <HistoryModal
                    isOpen={isHistoryOpen}
                    onClose={() => setIsHistoryOpen(false)}
                    onImageClick={handleCardDoubleClick}
                />
                <AboutModal
                    isOpen={isAboutOpen}
                    onClose={() => setIsAboutOpen(false)}
                />
                <FeedbackModal
                    isOpen={isFeedbackModalOpen}
                    onClose={() => setIsFeedbackModalOpen(false)}
                    onSubmit={handleFeedbackSubmit}
                />
            </Suspense>
        </main>
    );
}

export default App;