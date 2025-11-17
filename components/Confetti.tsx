/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

const CONFETTI_COUNT = 150;
const COLORS = ['#67e8f9', '#a5f3fc', '#22d3ee', '#f8fafc', '#f5f5f4', '#fcd34d']; // Cyan, white, yellow

interface ConfettiPiece {
  id: number;
  x: number; // percentage
  y: number; // percentage
  rotate: number; // degrees
  color: string;
  scale: number;
  duration: number;
  delay: number;
}

const Confetti: React.FC = () => {
  const confetti = useMemo<ConfettiPiece[]>(() => {
    return Array.from({ length: CONFETTI_COUNT }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: -10 - Math.random() * 20, // Start above the screen
      rotate: Math.random() * 360,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      scale: Math.random() * 0.5 + 0.5,
      duration: Math.random() * 3 + 4, // Fall duration between 4 and 7 seconds
      delay: Math.random() * 2, // Stagger the start
    }));
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[101]" aria-hidden="true">
      {confetti.map(({ id, x, y, rotate, color, scale, duration, delay }) => (
        <motion.div
          key={id}
          className="absolute"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            backgroundColor: color,
            scale,
            rotate,
          }}
          initial={{ y: `${y}%`, opacity: 1 }}
          animate={{ 
            y: `110vh`, 
            rotate: rotate + (Math.random() - 0.5) * 720,
            opacity: 0 
          }}
          transition={{
            duration,
            delay,
            ease: 'linear',
          }}
        >
          {/* Simple square confetti */}
          <div className="w-3 h-5" />
        </motion.div>
      ))}
    </div>
  );
};

export default Confetti;