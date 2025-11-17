/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
// FIX: Corrected import to include useState, useEffect, and useRef hooks from React.
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { DraggableCardContainer, DraggableCardBody } from './ui/draggable-card';
import { cn } from '../lib/utils';
import type { PanInfo } from 'framer-motion';
import { PixelCameraIcon, PixelDownloadIcon, PixelEditIcon, PixelEmailIcon, PixelRegenerateIcon, PixelShareIcon, PixelStoryIcon } from './PixelatedIcons';
import { playClickSound, playErrorSound, playStartSound } from '../lib/audioUtils';
import StoryPopover, { type StoryState } from './StoryPopover';
import { generateStoryForImage } from '../services/geminiService';

type ImageStatus = 'pending' | 'done' | 'error';

interface PolaroidCardProps {
    imageUrl?: string;
    thumbnailUrl?: string;
    caption: string;
    status: ImageStatus;
    error?: string;
    onShake?: (caption: string) => void;
    onDownload?: (caption: string) => void;
    onShare?: (caption: string) => void;
    onEmailShare?: (caption: string) => void;
    onEdit?: (caption: string) => void;
    onDoubleClick?: (imageUrl: string) => void;
    isMobile?: boolean;
}

const iconContainerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.1,
      },
    },
  };
  
const iconItemVariants: Variants = {
    hidden: { opacity: 0, x: 10, scale: 0.8 },
    visible: {
      opacity: 1,
      x: 0,
      scale: 1,
      transition: { type: 'spring', stiffness: 300, damping: 15 },
    },
};

const developingSteps = [
    "CONNECTING TO CHRONONET...",
    "CALIBRATING TIME MACHINE...",
    "QUANTUM TUNNELING...",
    "RENDERING VINTAGE PIXELS...",
    "PROCESSING ANALOG FILM...",
    "APPLYING DECADE FILTER...",
    "LOADING MEMORY FRAGMENT...",
    "FINALIZING TIMELINE...",
    "DEVELOPING...",
];

const DevelopingAnimation = () => {
    const [currentStep, setCurrentStep] = useState(0);

    useEffect(() => {
        const stepDuration = 1200;
        const interval = setInterval(() => {
            setCurrentStep(prev => (prev + 1) % developingSteps.length);
        }, stepDuration);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#fdfbf6] dark:bg-[#2a221c] overflow-hidden">
            {/* Static/Noise Background */}
            <div
                className="absolute inset-0 opacity-[0.03] dark:opacity-[0.03]"
                style={{
                    backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'100\' height=\'100\' viewBox=\'0 0 100 100\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E")',
                    backgroundRepeat: 'repeat'
                }}
            />
            {/* Scan Line Effect */}
            <motion.div
                className="absolute left-0 w-full h-1.5 bg-cyan-600/50 dark:bg-cyan-400/50"
                style={{ boxShadow: '0 0 10px #0891b2' }}
                initial={{ top: '-10%' }}
                animate={{ top: '110%' }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Text content with Pulsing Glow */}
            <div className="z-10 text-center px-4">
                 <motion.div
                    animate={{
                        filter: [
                            'drop-shadow(0 0 2px rgba(8, 145, 178, 0.4))',
                            'drop-shadow(0 0 8px rgba(8, 145, 178, 0.8))',
                            'drop-shadow(0 0 2px rgba(8, 145, 178, 0.4))',
                        ]
                    }}
                    transition={{
                        duration: 1.5,
                        repeat: Infinity,
                        ease: 'easeInOut'
                    }}
                 >
                    <AnimatePresence mode="wait">
                        <motion.p
                            key={currentStep}
                            className="text-sm sm:text-base md:text-lg text-stone-700 dark:text-stone-300 h-8 flex items-center justify-center"
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            transition={{ duration: 0.3 }}
                        >
                            {developingSteps[currentStep]}
                        </motion.p>
                    </AnimatePresence>
                </motion.div>

                {/* More Dynamic Progress Bar */}
                <div className="w-4/5 h-2 bg-stone-500/50 mt-4 overflow-hidden border-2 border-black">
                    <motion.div 
                        className="h-full bg-cyan-500 dark:bg-cyan-400"
                        initial={{ x: "-100%" }}
                        animate={{ x: "0%" }}
                        transition={{ duration: developingSteps.length * 1.2, ease: "easeInOut", repeat: Infinity }}
                    />
                </div>
            </div>
        </div>
    );
};

const ImageLoadingAnimation = () => (
    <div className="w-full h-full flex flex-col items-center justify-center">
        <svg className="animate-spin h-8 w-8 text-stone-700 dark:text-stone-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p className="text-base text-stone-700 dark:text-stone-300 mt-3">LOADING IMAGE...</p>
    </div>
);


const ErrorDisplay = ({ message, onRegenerate }: { message?: string; onRegenerate: () => void; }) => (
    <motion.div 
        className="flex flex-col items-center justify-center h-full text-center p-4"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
    >
         <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-red-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="font-vt323 text-stone-600 dark:text-stone-400 text-base sm:text-lg mb-4">{message || 'An unknown error occurred.'}</p>
        <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
                playClickSound();
                onRegenerate();
            }}
            className="font-press-start text-xs text-white dark:text-black bg-cyan-600 dark:bg-cyan-500 border-2 border-black rounded-none px-4 py-2 shadow-[2px_2px_0_#000] transition-all duration-100 ease-in-out hover:bg-cyan-700 dark:hover:bg-cyan-400 hover:shadow-[3px_3px_0_#000] active:shadow-[2px_2px_0_#000]"
            aria-label="Retry image generation"
        >
            RETRY
        </motion.button>
    </motion.div>
);

const Placeholder = () => (
    <div className="flex flex-col items-center justify-center h-full text-stone-500 group-hover:text-stone-800 transition-colors duration-300">
        <PixelCameraIcon className="h-20 w-20 mb-2" />
        <span className="text-base sm:text-xl">SELECT IMAGE</span>
    </div>
);


const PolaroidCard: React.FC<PolaroidCardProps> = ({ imageUrl, thumbnailUrl, caption, status, error, onShake, onDownload, onShare, onEmailShare, onEdit, onDoubleClick, isMobile }) => {
    const [isDeveloped, setIsDeveloped] = useState(false);
    const [isImageLoaded, setIsImageLoaded] = useState(false);
    const [showMobileActions, setShowMobileActions] = useState(false);
    const [showFlash, setShowFlash] = useState(false);
    const [storyState, setStoryState] = useState<StoryState>({ status: 'idle', content: '' });
    const [isStoryOpen, setIsStoryOpen] = useState(false);
    const lastShakeTime = useRef(0);
    const lastVelocity = useRef({ x: 0, y: 0 });

    const isActionable = status === 'done' && !!imageUrl;
    const iconButtonClasses = "p-2.5 bg-gray-200 dark:bg-slate-800 border-2 border-gray-400 dark:border-slate-900 text-gray-800 dark:text-white shadow-[2px_2px_0px_#000] transition-all duration-100 ease-in-out hover:bg-gray-300 dark:hover:bg-slate-700 hover:shadow-[3px_3px_0px_#000,0_0_10px_#22d3ee] focus:outline-none focus:ring-2 ring-offset-2 ring-offset-gray-200 dark:ring-offset-slate-800 focus:ring-cyan-500";


    // When the image has loaded and the card is 'done', start the animation sequence.
    useEffect(() => {
        if (isImageLoaded && status === 'done') {
            // 1. Trigger a quick flash effect.
            setShowFlash(true);
            // 2. A moment later, set the state to begin the 'developing' animation.
            const timer = setTimeout(() => {
                setIsDeveloped(true);
            }, 250);
            return () => clearTimeout(timer);
        }
    }, [isImageLoaded, status]);


    const handleDragStart = () => {
        // Reset velocity on new drag to prevent false triggers from old data
        lastVelocity.current = { x: 0, y: 0 };
    };

    const handleDrag = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        if (!onShake || isMobile) return;

        const velocityThreshold = 1500; // Require a high velocity to be considered a "shake".
        const shakeCooldown = 2000; // 2 seconds cooldown to prevent spamming.

        const { x, y } = info.velocity;
        const { x: prevX, y: prevY } = lastVelocity.current;
        const now = Date.now();

        const magnitude = Math.sqrt(x * x + y * y);
        const dotProduct = (x * prevX) + (y * prevY);

        if (magnitude > velocityThreshold && dotProduct < 0 && (now - lastShakeTime.current > shakeCooldown)) {
            lastShakeTime.current = now;
            onShake(caption);
        }

        lastVelocity.current = { x, y };
    };
    
    const handleCardClick = () => {
        if (isMobile && isActionable) {
            setShowMobileActions(prev => !prev);
        }
    };

    const handleCardDoubleClick = () => {
        if (isActionable && onDoubleClick && imageUrl) {
            onDoubleClick(imageUrl);
        }
    };
    
    const handleRegenerate = () => {
        if (onShake) {
            onShake(caption);
        }
    };
    
    const handleGenerateStory = async () => {
        if (!imageUrl) return;
        playStartSound();
        setIsStoryOpen(true);
        setStoryState({ status: 'loading', content: '' });
        try {
            const story = await generateStoryForImage(imageUrl, caption);
            setStoryState({ status: 'done', content: story });
        } catch (err) {
            playErrorSound();
            const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
            setStoryState({ status: 'error', content: errorMessage });
        }
    };
    
    const cardInnerContent = (
        <>
            <StoryPopover
                isOpen={isStoryOpen}
                onClose={() => {
                    playClickSound();
                    setIsStoryOpen(false);
                }}
                onRegenerate={handleGenerateStory}
                storyState={storyState}
            />
            <div className="w-full bg-gray-300 dark:bg-neutral-900 shadow-inner flex-grow relative overflow-hidden group border-2 border-stone-800">
                {status === 'pending' && <DevelopingAnimation />}
                {status === 'error' && <ErrorDisplay message={error} onRegenerate={handleRegenerate} />}
                {status === 'done' && (thumbnailUrl || imageUrl) && (
                    <>
                        <AnimatePresence>
                        {(showMobileActions || !isMobile) && (
                            <motion.div
                                variants={iconContainerVariants}
                                initial="hidden"
                                animate="visible"
                                exit="hidden"
                                className={cn(
                                    "absolute top-2 right-2 z-20 flex flex-col gap-4 sm:gap-6",
                                    !isMobile && "opacity-0 group-hover:opacity-100 transition-opacity duration-200",
                                )}
                            >
                                {onDownload && (
                                    <motion.div className="relative group/icon flex justify-center" variants={iconItemVariants}>
                                        <motion.button
                                            whileHover={{ scale: 1.2, y: -3, rotate: 5 }}
                                            whileTap={{ scale: 0.9, y: 0, rotate: 0 }}
                                            transition={{ type: 'spring' as const, stiffness: 500, damping: 15 }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                playClickSound();
                                                onDownload(caption);
                                            }}
                                            className={iconButtonClasses}
                                            aria-label={`Download image for ${caption}`}
                                        >
                                            <PixelDownloadIcon className="h-7 w-7" />
                                        </motion.button>
                                        <span className={cn(
                                            "absolute top-full mt-1.5 whitespace-nowrap rounded bg-gray-800 text-white dark:bg-slate-900 px-1.5 py-0.5 text-xs dark:text-cyan-400 transition-opacity pointer-events-none z-10",
                                            isMobile ? "opacity-100" : "opacity-0 group-hover/icon:opacity-100"
                                        )}>Download</span>
                                    </motion.div>
                                )}
                                {onShare && (
                                    <motion.div className="relative group/icon flex justify-center" variants={iconItemVariants}>
                                        <motion.button
                                            whileHover={{ scale: 1.2, y: -3, rotate: 5 }}
                                            whileTap={{ scale: 0.9, y: 0, rotate: 0 }}
                                            transition={{ type: 'spring' as const, stiffness: 500, damping: 15 }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                playClickSound();
                                                onShare(caption);
                                            }}
                                            className={iconButtonClasses}
                                            aria-label={`Share image for ${caption}`}
                                        >
                                            <PixelShareIcon className="h-7 w-7" />
                                        </motion.button>
                                        <span className={cn(
                                            "absolute top-full mt-1.5 whitespace-nowrap rounded bg-gray-800 text-white dark:bg-slate-900 px-1.5 py-0.5 text-xs dark:text-cyan-400 transition-opacity pointer-events-none z-10",
                                            isMobile ? "opacity-100" : "opacity-0 group-hover/icon:opacity-100"
                                        )}>Share</span>
                                    </motion.div>
                                )}
                                {onEmailShare && (
                                    <motion.div className="relative group/icon flex justify-center" variants={iconItemVariants}>
                                        <motion.button
                                            whileHover={{ scale: 1.2, y: -3, rotate: 5 }}
                                            whileTap={{ scale: 0.9, y: 0, rotate: 0 }}
                                            transition={{ type: 'spring' as const, stiffness: 500, damping: 15 }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                playClickSound();
                                                onEmailShare(caption);
                                            }}
                                            className={iconButtonClasses}
                                            aria-label={`Share image for ${caption} via Email`}
                                        >
                                            <PixelEmailIcon className="h-7 w-7" />
                                        </motion.button>
                                        <span className={cn(
                                            "absolute top-full mt-1.5 whitespace-nowrap rounded bg-gray-800 text-white dark:bg-slate-900 px-1.5 py-0.5 text-xs dark:text-cyan-400 transition-opacity pointer-events-none z-10",
                                            isMobile ? "opacity-100" : "opacity-0 group-hover/icon:opacity-100"
                                        )}>Email</span>
                                    </motion.div>
                                )}
                                <motion.div className="relative group/icon flex justify-center" variants={iconItemVariants}>
                                    <motion.button
                                        whileHover={{ scale: 1.2, y: -3, rotate: 5 }}
                                        whileTap={{ scale: 0.9, y: 0, rotate: 0 }}
                                        transition={{ type: 'spring' as const, stiffness: 500, damping: 15 }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleGenerateStory();
                                        }}
                                        className={iconButtonClasses}
                                        aria-label={`Generate story for ${caption}`}
                                    >
                                        <PixelStoryIcon className="h-7 w-7" />
                                    </motion.button>
                                    <span className={cn(
                                        "absolute top-full mt-1.5 whitespace-nowrap rounded bg-gray-800 text-white dark:bg-slate-900 px-1.5 py-0.5 text-xs dark:text-cyan-400 transition-opacity pointer-events-none z-10",
                                        isMobile ? "opacity-100" : "opacity-0 group-hover/icon:opacity-100"
                                    )}>Story</span>
                                </motion.div>
                                {onEdit && (
                                    <motion.div className="relative group/icon flex justify-center" variants={iconItemVariants}>
                                        <motion.button
                                            whileHover={{ scale: 1.2, y: -3, rotate: 5 }}
                                            whileTap={{ scale: 0.9, y: 0, rotate: 0 }}
                                            transition={{ type: 'spring' as const, stiffness: 500, damping: 15 }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                playClickSound();
                                                onEdit(caption);
                                            }}
                                            className={iconButtonClasses}
                                            aria-label={`Edit image for ${caption}`}
                                        >
                                            <PixelEditIcon className="h-7 w-7" />
                                        </motion.button>
                                        <span className={cn(
                                            "absolute top-full mt-1.5 whitespace-nowrap rounded bg-gray-800 text-white dark:bg-slate-900 px-1.5 py-0.5 text-xs dark:text-cyan-400 transition-opacity pointer-events-none z-10",
                                            isMobile ? "opacity-100" : "opacity-0 group-hover/icon:opacity-100"
                                        )}>Edit</span>
                                    </motion.div>
                                )}
                                {onShake && (
                                    <motion.div className="relative group/icon flex justify-center" variants={iconItemVariants}>
                                        <motion.button
                                            whileHover={{ scale: 1.2, y: -3, rotate: 5 }}
                                            whileTap={{ scale: 0.9, y: 0, rotate: 0 }}
                                            transition={{ type: 'spring' as const, stiffness: 500, damping: 15 }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleRegenerate();
                                            }}
                                            className={iconButtonClasses}
                                            aria-label={`Regenerate image for ${caption}`}
                                        >
                                            <PixelRegenerateIcon className="h-7 w-7" />
                                        </motion.button>
                                        <span className={cn(
                                            "absolute top-full mt-1.5 whitespace-nowrap rounded bg-gray-800 text-white dark:bg-slate-900 px-1.5 py-0.5 text-xs dark:text-cyan-400 transition-opacity pointer-events-none z-10",
                                            isMobile ? "opacity-100" : "opacity-0 group-hover/icon:opacity-100"
                                        )}>Regen</span>
                                    </motion.div>
                                )}
                            </motion.div>
                         )}
                        </AnimatePresence>

                        {/* Flash Effect */}
                        {showFlash && (
                             <motion.div
                                className="absolute inset-0 z-30 bg-white"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: [0, 1, 0] }}
                                transition={{ duration: 0.4, times: [0, 0.1, 1], ease: "easeOut" }}
                                onAnimationComplete={() => setShowFlash(false)}
                                style={{ pointerEvents: 'none' }}
                             />
                        )}

                        {/* Developing Overlay */}
                        <motion.div
                            className="absolute inset-0 z-10 bg-[#fdfbf6] dark:bg-[#2a221c]"
                            aria-hidden="true"
                            initial={{ opacity: 1 }}
                            animate={{ opacity: isDeveloped ? 0 : 1 }}
                            transition={{ duration: 4.0, delay: 0.3, ease: 'easeIn' }}
                            style={{ pointerEvents: isDeveloped ? 'none' : 'auto' }}
                        >
                             <AnimatePresence>
                                {!isImageLoaded && (
                                    <motion.div className="w-full h-full" exit={{ opacity: 0 }}>
                                        <ImageLoadingAnimation />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                        
                        {/* Hover Dust Effect */}
                        <div
                            className="absolute inset-0 z-5 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                            style={{
                                backgroundImage: `
                                radial-gradient(circle at 20% 30%, rgba(255, 255, 255, 0.4) 0px, transparent 1px),
                                radial-gradient(circle at 80% 10%, rgba(255, 255, 255, 0.3) 0px, transparent 0.8px),
                                radial-gradient(circle at 50% 70%, rgba(255, 255, 255, 0.5) 0px, transparent 1.5px),
                                radial-gradient(circle at 35% 85%, rgba(255, 255, 255, 0.25) 0px, transparent 0.7px),
                                radial-gradient(circle at 90% 60%, rgba(255, 255, 255, 0.4) 0px, transparent 1.2px),
                                radial-gradient(circle at 10% 80%, rgba(255, 255, 255, 0.3) 0px, transparent 1px),
                                radial-gradient(circle at 65% 45%, rgba(255, 255, 255, 0.35) 0px, transparent 1.3px)
                                `,
                                backgroundSize: '100px 100px',
                            }}
                            aria-hidden="true"
                        />
                        
                        {/* The actual Image */}
                        <motion.img
                            layoutId={`polaroid-${imageUrl}`}
                            key={imageUrl}
                            src={thumbnailUrl || imageUrl}
                            alt={caption}
                            loading="lazy"
                            decoding="async"
                            onLoad={() => setIsImageLoaded(true)}
                            className="w-full h-full object-cover"
                            animate={{
                                opacity: isImageLoaded ? 1 : 0,
                                filter: isDeveloped ? "saturate(1) brightness(1) contrast(1)" : "saturate(0.1) brightness(0.6) contrast(1.3)",
                            }}
                            transition={{
                                opacity: { duration: 0.5, ease: 'easeIn' },
                                filter: { duration: 4.5, delay: 0.3, ease: 'linear' }
                            }}
                        />

                        {/* Vignette and Grain Overlays */}
                        {isDeveloped && (
                            <>
                                {/* Vignette */}
                                <div
                                    className="absolute inset-0 pointer-events-none z-10"
                                    style={{
                                        boxShadow: 'inset 0px 0px 60px 20px rgba(0,0,0,0.5)',
                                    }}
                                    aria-hidden="true"
                                />
                                {/* Film Grain */}
                                <div
                                    className="absolute inset-0 pointer-events-none z-10 opacity-15"
                                    style={{
                                        backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'100\' height=\'100\' viewBox=\'0 0 100 100\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E")',
                                        backgroundRepeat: 'repeat',
                                    }}
                                    aria-hidden="true"
                                />
                            </>
                        )}
                    </>
                )}
                {status === 'done' && !imageUrl && !thumbnailUrl && <Placeholder />}
            </div>
            <div className="absolute bottom-4 left-4 right-4 text-center px-2">
                <p className={cn(
                    "text-sm sm:text-base md:text-lg truncate text-shadow-polaroid",
                    status === 'done' && imageUrl ? 'text-stone-900' : 'text-stone-800'
                )}>
                    {caption}
                </p>
            </div>
        </>
    );

    const cardBaseClasses = "bg-stone-100 dark:bg-stone-100 !p-4 !pb-16 flex flex-col items-center justify-start aspect-[3/4] w-full max-w-xs border-2 border-stone-900 shadow-[6px_6px_0px_rgba(0,0,0,0.5)] relative";

    if (isMobile) {
        return (
            <motion.div
                className={cn(
                    cardBaseClasses,
                    isActionable && "cursor-pointer"
                )}
                onClick={handleCardClick}
                onDoubleClick={handleCardDoubleClick}
                whileTap={isActionable ? { scale: 0.95, y: 5, boxShadow: '2px 2px 0px rgba(0,0,0,0.7)' } : {}}
                transition={{ type: 'spring', stiffness: 400, damping: 17 }}
            >
                {cardInnerContent}
            </motion.div>
        );
    }

    return (
        <DraggableCardContainer>
            <DraggableCardBody 
                onClick={handleCardClick}
                onDoubleClick={handleCardDoubleClick}
                onDragStart={handleDragStart}
                onDrag={handleDrag}
                className={cn(
                    cardBaseClasses,
                    "!w-80", // Override width for desktop
                    isActionable && "cursor-pointer"
                )}
            >
                {cardInnerContent}
            </DraggableCardBody>
        </DraggableCardContainer>
    );
};

export default PolaroidCard;