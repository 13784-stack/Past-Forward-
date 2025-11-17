/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PixelStarIcon } from './PixelatedIcons';
import { playClickSound } from '../lib/audioUtils';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (rating: number) => void;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose, onSubmit }) => {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);

    const handleSubmit = () => {
        if (rating > 0) {
            onSubmit(rating);
        }
    };

    const handleClose = () => {
        playClickSound();
        onClose();
    };

    const motionButtonProps = {
        whileHover: { y: -3, scale: 1.05 },
        whileTap: { y: 0, scale: 1 },
        transition: { type: 'spring' as const, stiffness: 400, damping: 15 }
    };

    const primaryButtonClasses = "font-press-start text-sm text-white dark:text-black bg-cyan-600 dark:bg-cyan-400 border-2 border-black rounded-none px-6 py-3 shadow-[4px_4px_0_#000] transition-all duration-100 ease-in-out hover:bg-cyan-700 dark:hover:bg-cyan-300 hover:shadow-[6px_6px_0_#000] disabled:bg-slate-400 disabled:shadow-none disabled:cursor-not-allowed";
    const secondaryButtonClasses = "font-press-start text-sm text-white bg-gray-600 dark:bg-slate-700 border-2 border-black rounded-none px-6 py-3 shadow-[4px_4px_0_#000] transition-all duration-100 ease-in-out hover:bg-gray-700 dark:hover:bg-slate-600";

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="fixed inset-0 bg-gray-900/95 dark:bg-stone-900/95 z-[100] flex flex-col items-center justify-center p-4"
                    onClick={handleClose}
                    aria-modal="true"
                    role="dialog"
                >
                    <motion.div
                        className="w-full max-w-lg bg-white dark:bg-slate-900 border-4 border-cyan-500 dark:border-cyan-400 shadow-[8px_8px_0px_#000000] p-6 relative"
                        initial={{ scale: 0.8, y: -50, opacity: 0 }}
                        animate={{ scale: 1, y: 0, opacity: 1 }}
                        exit={{ scale: 0.8, y: 50, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <motion.button
                            whileHover={{ scale: 1.1, rotate: 90 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={handleClose}
                            className="absolute -top-4 -right-4 text-white dark:text-black bg-cyan-600 dark:bg-cyan-400 border-2 border-black px-3 py-1 text-2xl font-press-start hover:bg-red-500 transition-colors z-[110]"
                            aria-label="Close modal"
                        >
                            X
                        </motion.button>
                        
                        <motion.h2 
                            className="font-press-start text-xl md:text-2xl text-center mb-2 text-cyan-600 dark:text-cyan-400 text-shadow-retro"
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0, transition: { delay: 0.2 } }}
                        >
                            RATE YOUR RESULTS
                        </motion.h2>
                        <motion.p 
                            className="text-center text-gray-600 dark:text-slate-400 mb-6 text-xs"
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0, transition: { delay: 0.3 } }}
                        >
                            How was your trip through time?
                        </motion.p>
                        
                        <div className="flex justify-center items-center my-6">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <motion.div
                                    key={star}
                                    onMouseEnter={() => setHoverRating(star)}
                                    onMouseLeave={() => setHoverRating(0)}
                                    onClick={() => {
                                        playClickSound();
                                        setRating(star);
                                    }}
                                    className="cursor-pointer"
                                    whileHover={{ scale: 1.2, y: -5 }}
                                    whileTap={{ scale: 0.9 }}
                                    transition={{ type: 'spring', stiffness: 400, damping: 10 }}
                                >
                                    <PixelStarIcon
                                        className={`w-10 h-10 md:w-14 md:h-14 transition-colors duration-150 ${
                                            (hoverRating || rating) >= star
                                                ? 'text-yellow-400'
                                                : 'text-gray-400 dark:text-slate-600'
                                        }`}
                                    />
                                </motion.div>
                            ))}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-4 mt-8">
                            <motion.button
                                {...motionButtonProps}
                                onClick={handleClose}
                                className={secondaryButtonClasses}
                            >
                                SKIP
                            </motion.button>
                            <motion.button
                                {...motionButtonProps}
                                onClick={handleSubmit}
                                disabled={rating === 0}
                                className={primaryButtonClasses}
                            >
                                SUBMIT
                            </motion.button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default FeedbackModal;