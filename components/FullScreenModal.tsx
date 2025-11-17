/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playClickSound } from '../lib/audioUtils';

interface FullScreenModalProps {
  imageUrl: string | null;
  onClose: () => void;
}

const FullScreenModal: React.FC<FullScreenModalProps> = ({ imageUrl, onClose }) => {
  const [scale, setScale] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // Reset scale when modal opens or image changes
  useEffect(() => {
    setScale(1);
  }, [imageUrl]);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  };

  useEffect(() => {
    if (imageUrl) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [imageUrl, onClose]);

  // FIX: Implement custom pinch-to-zoom as `onPinch` is not a valid framer-motion prop.
  // This uses native touch events to calculate distance and scale.
  const scaleRef = useRef(scale);
  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  useEffect(() => {
    const el = imgRef.current;
    if (!el || !imageUrl) return;

    let initialDistance = 0;
    let initialScale = 1;

    const getDistance = (touches: TouchList): number => {
      return Math.sqrt(
        Math.pow(touches[0].clientX - touches[1].clientX, 2) +
        Math.pow(touches[0].clientY - touches[1].clientY, 2)
      );
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        initialDistance = getDistance(e.touches);
        initialScale = scaleRef.current;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        if (initialDistance > 0) {
            const currentDistance = getDistance(e.touches);
            const newScale = initialScale * (currentDistance / initialDistance);
            setScale(Math.min(Math.max(1, newScale), 5));
        }
      }
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: false });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
    };
  }, [imageUrl]);

  const handleClose = () => {
    playClickSound();
    onClose();
  };

  const handleWheel = (event: React.WheelEvent) => {
    event.stopPropagation();
    event.preventDefault();
    // Adjust sensitivity by changing the multiplier
    const newScale = scale - event.deltaY * 0.005;
    // Clamp the scale between a minimum of 1 and a max of 5
    setScale(Math.min(Math.max(1, newScale), 5));
  };
  
  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (scale > 1) {
        setScale(1);
    } else {
        setScale(2); // Zoom to 2x on double click if not zoomed
    }
  };

  const isZoomed = scale > 1.05;

  return (
    <AnimatePresence>
      {imageUrl && (
        <motion.div
          ref={containerRef}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={handleClose}
          className="fixed inset-0 bg-gray-900/90 dark:bg-stone-900/90 z-[200] flex items-center justify-center p-4 overflow-hidden"
          aria-modal="true"
          role="dialog"
        >
          {/* This wrapper handles the layout animation from the card to the modal */}
          <motion.div
            layoutId={`polaroid-${imageUrl}`}
            className="flex items-center justify-center shadow-2xl"
            // Let the inner image handle interactions to not interfere with the layout animation
          >
            <motion.img
                ref={imgRef}
                src={imageUrl}
                alt="Full screen view"
                className="max-w-[95vw] max-h-[95vh] w-auto h-auto object-contain rounded-none border-4 border-cyan-500 dark:border-cyan-400"
                style={{ scale, touchAction: 'none' }} // Apply zoom from state and disable browser touch actions
                onClick={(e) => e.stopPropagation()} // Prevent backdrop click
                onWheel={handleWheel}
                onDoubleClick={handleDoubleClick}
                drag={scale > 1}
                dragConstraints={containerRef}
                dragElastic={0.1}
                dragMomentum={false}
                // Dynamically change cursor to give user feedback
                animate={{ cursor: isZoomed ? 'grab' : 'zoom-in' }}
                whileDrag={{ cursor: 'grabbing' }}
            />
          </motion.div>
          
          <motion.button 
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1, transition: { delay: 0.2 } }}
            exit={{ opacity: 0, scale: 0.5 }}
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleClose} 
            className="absolute top-4 right-4 text-cyan-500 dark:text-cyan-400 text-6xl font-press-start hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors"
            aria-label="Close full screen view"
            >
            X
          </motion.button>

          {/* Reset Zoom Button appears only when zoomed */}
          <AnimatePresence>
          {isZoomed && (
            <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={(e) => {
                    e.stopPropagation(); // Prevent backdrop click
                    setScale(1);
                }}
                className="absolute bottom-6 font-press-start text-xs text-white bg-slate-800/80 backdrop-blur-sm border-2 border-black rounded-none px-4 py-2 shadow-[3px_3px_0_#000]"
            >
                RESET ZOOM
            </motion.button>
          )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default FullScreenModal;