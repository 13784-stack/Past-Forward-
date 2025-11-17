/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const PARTICLE_LIFESPAN_MS = 800;
const PARTICLE_GENERATION_INTERVAL_MS = 50;

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
}

const colors = ['#67e8f9', '#a5f3fc', '#22d3ee', '#f8fafc'];

const CursorTrail: React.FC = () => {
    const [particles, setParticles] = useState<Particle[]>([]);
    const [lastPosition, setLastPosition] = useState<{ x: number, y: number } | null>(null);

    const handleMouseMove = useCallback((e: MouseEvent) => {
        setLastPosition({ x: e.clientX, y: e.clientY });
    }, []);

    useEffect(() => {
        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, [handleMouseMove]);

    useEffect(() => {
        const interval = setInterval(() => {
            if (lastPosition) {
                setParticles(prev => {
                    const newParticle: Particle = {
                        id: Date.now(),
                        x: lastPosition.x,
                        y: lastPosition.y,
                        color: colors[Math.floor(Math.random() * colors.length)],
                    };
                    // Add new particle and limit total number for performance
                    const updatedParticles = [...prev, newParticle];
                    if (updatedParticles.length > 50) {
                        updatedParticles.shift();
                    }
                    return updatedParticles;
                });
            }
        }, PARTICLE_GENERATION_INTERVAL_MS);

        return () => clearInterval(interval);
    }, [lastPosition]);
    
    useEffect(() => {
        const cleanupInterval = setInterval(() => {
            const now = Date.now();
            setParticles(prev => prev.filter(p => now - p.id < PARTICLE_LIFESPAN_MS));
        }, PARTICLE_LIFESPAN_MS);

        return () => clearInterval(cleanupInterval);
    }, []);

    return (
        <div className="fixed inset-0 pointer-events-none z-[9999]">
            <AnimatePresence>
                {particles.map(p => (
                    <motion.div
                        key={p.id}
                        className="absolute rounded-full"
                        style={{
                            left: p.x,
                            top: p.y,
                            backgroundColor: p.color,
                            boxShadow: `0 0 8px ${p.color}`,
                        }}
                        initial={{ scale: 1, opacity: 1, width: '8px', height: '8px' }}
                        animate={{
                            x: (Math.random() - 0.5) * 20,
                            y: (Math.random() - 0.5) * 20,
                        }}
                        exit={{ scale: 0, opacity: 0, width: '0px', height: '0px' }}
                        transition={{ duration: PARTICLE_LIFESPAN_MS / 1000, ease: "easeOut" }}
                    />
                ))}
            </AnimatePresence>
        </div>
    );
};

export default CursorTrail;