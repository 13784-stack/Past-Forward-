/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface GeneratedImage {
    status: 'pending' | 'done' | 'error';
    url?: string;
    error?: string;
}

interface GeneratingDisplayProps {
    styles: string[];
    generatedImages: Record<string, GeneratedImage>;
}

// A simple star object for our canvas animation
interface Star {
    x: number;
    y: number;
    z: number;
}

const GeneratingDisplay: React.FC<GeneratingDisplayProps> = ({ styles, generatedImages }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentIndex(prevIndex => (prevIndex + 1) % styles.length);
        }, 1500);
        return () => clearInterval(interval);
    }, [styles.length]);

    // Enhanced canvas-based time travel vortex effect
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        let time = 0;
        
        const numStars = 500;
        const stars: Star[] = [];
        const numDust = 1000;
        const dustParticles: Star[] = [];

        const setup = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            stars.length = 0;
            dustParticles.length = 0;

            for (let i = 0; i < numStars; i++) {
                stars.push({
                    x: Math.random() * canvas.width - canvas.width / 2,
                    y: Math.random() * canvas.height - canvas.height / 2,
                    z: Math.random() * canvas.width,
                });
            }
            
            for (let i = 0; i < numDust; i++) {
                dustParticles.push({
                    x: Math.random() * canvas.width - canvas.width / 2,
                    y: Math.random() * canvas.height - canvas.height / 2,
                    z: Math.random() * canvas.width,
                });
            }
        };

        const draw = () => {
            time++;
            // Use a semi-transparent fill to create motion blur/trails
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            ctx.save();
            // Create a subtle temporal distortion/wobble
            const warpX = Math.sin(time * 0.005) * 20;
            const warpY = Math.cos(time * 0.003) * 20;
            ctx.translate(canvas.width / 2 + warpX, canvas.height / 2 + warpY);
            
            // Create a pulsing speed effect
            const starSpeed = 1.5 + Math.sin(time * 0.01) * 1.0;
            const dustSpeed = 4.0 + Math.sin(time * 0.01) * 1.5;

            // Draw primary stars (cyan)
            for (const star of stars) {
                star.z -= starSpeed;
                if (star.z < 1) {
                    star.z = canvas.width;
                    star.x = Math.random() * canvas.width - canvas.width / 2;
                    star.y = Math.random() * canvas.height - canvas.height / 2;
                }
                const sx = (star.x / star.z) * canvas.width;
                const sy = (star.y / star.z) * canvas.height;
                const r = Math.max(0.1, (1 - star.z / canvas.width) * 3);
                const alpha = Math.min(1, (1 - star.z / canvas.width) * 2);

                ctx.beginPath();
                ctx.arc(sx, sy, r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(103, 232, 249, ${alpha})`;
                ctx.fill();
            }
            
            // Draw secondary dust particles (white)
            for (const dust of dustParticles) {
                dust.z -= dustSpeed;
                if (dust.z < 1) {
                    dust.z = canvas.width;
                    dust.x = Math.random() * canvas.width - canvas.width / 2;
                    dust.y = Math.random() * canvas.height - canvas.height / 2;
                }
                const sx = (dust.x / dust.z) * canvas.width;
                const sy = (dust.y / dust.z) * canvas.height;
                const r = Math.max(0.1, (1 - dust.z / canvas.width) * 1.5);
                const alpha = Math.min(1, (1 - dust.z / canvas.width) * 1.5);

                ctx.beginPath();
                ctx.arc(sx, sy, r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
                ctx.fill();
            }
            
            ctx.restore();
            animationFrameId = requestAnimationFrame(draw);
        };

        const handleResize = () => {
            setup();
        };

        setup();
        draw();
        window.addEventListener('resize', handleResize);

        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    const completedCount = Object.values(generatedImages).filter((img: GeneratedImage) => img.status === 'done' || img.status === 'error').length;

    return (
        <motion.div
            key="generating-state"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.5 } }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center text-center w-full h-full bg-black"
        >
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

            <div className="relative z-10">
                <div className="relative w-72 h-72 md:w-96 md:h-96 flex items-center justify-center mb-8">
                    {/* Outer rings */}
                    <motion.div
                        className="absolute inset-0 border-4 border-cyan-500/30 rounded-full"
                        animate={{ scale: [1, 1.05, 1, 1.1, 1], rotate: 360 }}
                        transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                    />
                    <motion.div
                        className="absolute inset-4 border-2 border-cyan-500/50 rounded-full"
                        animate={{ scale: [1, 0.95, 1, 0.9, 1], rotate: -360 }}
                        transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                    />
                    <motion.div
                        className="absolute inset-8 border border-cyan-500/20 rounded-full"
                        animate={{ rotate: 720 }}
                        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                    />
                    
                    {/* Central Time Vortex */}
                    <motion.div
                        className="absolute w-full h-full rounded-full"
                        style={{
                            background: 'radial-gradient(circle, rgba(14,165,233,0.2) 0%, rgba(0,0,0,0) 70%)',
                        }}
                        animate={{ scale: [1, 1.02, 1], opacity: [0.8, 1, 0.8] }}
                        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                    />

                    {/* Cycling Decade Text */}
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentIndex}
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.5 }}
                            transition={{ duration: 0.5 }}
                            className="text-4xl sm:text-5xl md:text-6xl text-cyan-400 z-10 glitch"
                            data-text={styles[currentIndex]}
                        >
                            {styles[currentIndex]}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>

            <motion.h2 
                className="text-base sm:text-xl text-slate-200 mb-6 z-10 glitch"
                data-text="CALIBRATING TIME MACHINE..."
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.5 }}
            >
                CALIBRATING TIME MACHINE...
            </motion.h2>

            {/* Progress indicators */}
            <motion.div 
                className="flex flex-wrap justify-center gap-x-4 sm:gap-x-6 gap-y-3 max-w-lg z-10"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8, duration: 0.5 }}
            >
                {styles.map((style) => {
                    const status = generatedImages[style]?.status || 'pending';
                    const isDone = status === 'done';
                    return (
                        <motion.div
                            key={style}
                            className="flex items-center gap-2 text-xs sm:text-sm"
                            animate={{ 
                                color: isDone ? '#67e8f9' : '#64748b',
                                scale: isDone ? 1.1 : 1,
                            }}
                            transition={{ type: 'spring', stiffness: 300 }}
                        >
                            {status === 'pending' && <div className="w-3 h-3 border-2 border-slate-500 rounded-full" />}
                            {isDone && <div className="w-3 h-3 bg-cyan-400 rounded-full shadow-[0_0_8px_#22d3ee]" />}
                            {status === 'error' && <div className="w-3 h-3 bg-red-500 rounded-full" />}
                            <span>{style}</span>
                        </motion.div>
                    );
                })}
            </motion.div>
            
            <div className="w-full max-w-md h-2 bg-slate-700 mt-8 overflow-hidden z-10">
                <motion.div
                    className="h-2 bg-cyan-400"
                    initial={{ width: '0%' }}
                    animate={{ width: `${(completedCount / styles.length) * 100}%` }}
                    transition={{ type: 'spring', stiffness: 50, damping: 20 }}
                />
            </div>
        </motion.div>
    );
};

export default GeneratingDisplay;