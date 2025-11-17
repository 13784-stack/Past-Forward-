/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { editImage } from '../services/geminiService';
import { playClickSound, playErrorSound, playStartSound } from '../lib/audioUtils';
import { applyCanvasFilter, type FilterType } from '../lib/canvasUtils';

interface EditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (newImageUrl: string, baseCaption: string) => Promise<void>;
  imageUrl: string | null;
  baseCaption: string | null;
}

const staggerContainer: Variants = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
};
  
const staggerItem: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
};

const FILTERS: { name: string; id: FilterType }[] = [
    { name: 'Sepia', id: 'sepia' },
    { name: 'Grayscale', id: 'grayscale' },
    { name: 'Vintage', id: 'vintage' },
    { name: 'Cool', id: 'cool' },
    { name: 'Contrast', id: 'contrast' },
    { name: 'Invert', id: 'invert' },
];

const EditModal: React.FC<EditModalProps> = ({ isOpen, onClose, onSave, imageUrl, baseCaption }) => {
    const [prompt, setPrompt] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [processingFilter, setProcessingFilter] = useState<FilterType | null>(null);
    const [resultUrl, setResultUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Reset state when the modal is closed or the image changes
    useEffect(() => {
        if (!isOpen) {
            // Delay reset to allow for exit animation
            setTimeout(() => {
                setPrompt('');
                setIsLoading(false);
                setResultUrl(null);
                setError(null);
                setProcessingFilter(null);
            }, 300);
        }
    }, [isOpen]);

    const handleGenerate = async () => {
        if (!prompt.trim() || !imageUrl) return;

        playStartSound();
        setIsLoading(true);
        setError(null);
        setResultUrl(null);

        try {
            const newImage = await editImage(imageUrl, prompt);
            setResultUrl(newImage);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
            setError(errorMessage);
            playErrorSound();
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleApplyFilter = async (filter: FilterType) => {
        if (!imageUrl || isLoading || processingFilter) return;
        playClickSound();
        setProcessingFilter(filter);
        setError(null);

        try {
            // Apply filter to the original image, not the potentially edited result
            const filteredImage = await applyCanvasFilter(imageUrl, filter);
            setResultUrl(filteredImage);
        } catch (err) {
            console.error("Failed to apply filter:", err);
            setError("Could not apply the selected filter.");
            playErrorSound();
        } finally {
            setProcessingFilter(null);
        }
    };

    const handleSaveAndClose = async () => {
        if (resultUrl && baseCaption) {
            await onSave(resultUrl, baseCaption);
        }
    };

    const handleDiscard = () => {
        playClickSound();
        setResultUrl(null);
        setError(null);
    };
    
    const primaryButtonClasses = "font-press-start text-sm text-white dark:text-black bg-cyan-600 dark:bg-cyan-400 border-2 border-black rounded-none px-6 py-3 shadow-[4px_4px_0_#000] transition-all duration-100 ease-in-out hover:bg-cyan-700 dark:hover:bg-cyan-300 hover:shadow-[6px_6px_0_#000,0_0_15px_#22d3ee] disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:shadow-none disabled:text-slate-200 dark:disabled:text-slate-400 disabled:cursor-not-allowed";
    const secondaryButtonClasses = "font-press-start text-sm text-white bg-gray-600 dark:bg-slate-700 border-2 border-black rounded-none px-6 py-3 shadow-[4px_4px_0_#000] transition-all duration-100 ease-in-out hover:bg-gray-700 dark:hover:bg-slate-600 hover:shadow-[6px_6px_0_#000,0_0_15px_#22d3ee] disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:shadow-none disabled:text-slate-200 dark:disabled:text-slate-400 disabled:cursor-not-allowed";
    const filterButtonClasses = "font-press-start text-xs text-white bg-gray-600 dark:bg-slate-700 border-2 border-black rounded-none px-3 py-2 shadow-[2px_2px_0_#000] hover:bg-gray-700 dark:hover:bg-slate-600 hover:shadow-[3px_3px_0_#000] disabled:bg-gray-400 dark:disabled:bg-slate-800 disabled:text-gray-200 dark:disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed";

    const motionButtonProps = {
        whileHover: { y: -3, scale: 1.05 },
        whileTap: { y: 0, scale: 1 },
        // FIX: Explicitly cast 'spring' to a const to satisfy framer-motion's Transition type.
        transition: { type: 'spring' as const, stiffness: 400, damping: 15 }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="fixed inset-0 bg-gray-900/95 dark:bg-stone-900/95 z-[100] flex flex-col items-center justify-center p-2 sm:p-4"
                    onClick={onClose}
                    aria-modal="true"
                    role="dialog"
                >
                    <motion.div
                        className="w-full max-w-5xl bg-white dark:bg-slate-900 border-4 border-cyan-500 dark:border-cyan-400 shadow-[8px_8px_0px_#000000] p-4 sm:p-6 relative flex flex-col max-h-[95vh] sm:max-h-[90vh]"
                        initial={{ scale: 0.8, y: -50, opacity: 0 }}
                        animate={{ scale: 1, y: 0, opacity: 1 }}
                        exit={{ scale: 0.8, y: 50, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <motion.button
                            whileHover={{ scale: 1.1, rotate: 90 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={onClose}
                            className="absolute -top-4 -right-4 text-white dark:text-black bg-cyan-600 dark:bg-cyan-400 border-2 border-black px-3 py-1 text-2xl font-press-start hover:bg-red-500 transition-colors z-[110]"
                            aria-label="Close edit modal"
                        >
                            X
                        </motion.button>
                        
                        <motion.h2 
                            className="font-press-start text-xl sm:text-2xl md:text-3xl text-center mb-4 text-cyan-600 dark:text-cyan-400 flex-shrink-0 text-shadow-retro"
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0, transition: { delay: 0.2 } }}
                        >
                            IMAGE EDITOR
                        </motion.h2>

                        <div className="flex-grow min-h-0 overflow-y-auto pr-2">
                            <motion.div 
                                className="grid grid-cols-1 md:grid-cols-2 gap-6"
                                variants={staggerContainer}
                                initial="hidden"
                                animate="visible"
                            >
                                {/* Left Side: Original Image & Prompt */}
                                <motion.div variants={staggerItem} className="flex flex-col gap-4">
                                    <h3 className="text-lg text-gray-700 dark:text-slate-300 text-center">ORIGINAL</h3>
                                    <div className="aspect-square bg-gray-200 dark:bg-slate-800 border-2 border-gray-400 dark:border-slate-600 p-2">
                                        {imageUrl && <img src={imageUrl} alt={baseCaption || 'Original image'} className="w-full h-full object-contain"/>}
                                    </div>
                                    <div className="flex flex-col gap-4 mt-auto">
                                        {/* AI Prompt Section */}
                                        <div className="flex flex-col gap-2">
                                            <label htmlFor="edit-prompt" className="text-base text-gray-800 dark:text-slate-200">
                                                &gt; EDIT WITH AI:
                                            </label>
                                            <textarea
                                                id="edit-prompt"
                                                value={prompt}
                                                onChange={(e) => setPrompt(e.target.value)}
                                                placeholder="e.g., Add a retro filter..."
                                                className="h-24 resize-none bg-gray-200 dark:bg-slate-800 border-2 border-gray-400 dark:border-slate-600 rounded-none p-2 text-gray-800 dark:text-slate-200 text-xl placeholder-gray-500 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 font-vt323"
                                                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleGenerate(); } }}
                                            />
                                            <motion.button
                                                {...motionButtonProps}
                                                onClick={handleGenerate}
                                                disabled={isLoading || !!processingFilter || !prompt.trim()}
                                                className={`${primaryButtonClasses} w-full`}
                                            >
                                                {isLoading ? 'GENERATING...' : 'GENERATE EDIT'}
                                            </motion.button>
                                        </div>
                                        {/* Canvas Filter Section */}
                                        <div className="flex flex-col gap-2">
                                            <label className="text-base text-gray-800 dark:text-slate-200">
                                                &gt; APPLY A FILTER:
                                            </label>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                                {FILTERS.map(filter => (
                                                    <motion.button
                                                        key={filter.id}
                                                        {...motionButtonProps}
                                                        onClick={() => handleApplyFilter(filter.id)}
                                                        disabled={isLoading || !!processingFilter}
                                                        className={filterButtonClasses}
                                                        transition={{ type: 'spring' as const, stiffness: 500, damping: 20 }}
                                                    >
                                                        {processingFilter === filter.id ? '...' : filter.name}
                                                    </motion.button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>

                                {/* Right Side: Result */}
                                <motion.div variants={staggerItem} className="flex flex-col gap-4">
                                    <h3 className="text-lg text-gray-700 dark:text-slate-300 text-center">RESULT</h3>
                                    <div className="aspect-square bg-gray-200 dark:bg-slate-800 border-2 border-gray-400 dark:border-slate-600 p-2 flex items-center justify-center">
                                        {(isLoading || processingFilter) && (
                                            <div className="text-center">
                                                <svg className="animate-spin h-8 w-8 text-gray-700 dark:text-slate-300 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                <p className="text-base text-gray-600 dark:text-slate-400 mt-2">
                                                    {isLoading ? "Editing with AI..." : `Applying ${processingFilter} filter...`}
                                                </p>
                                            </div>
                                        )}
                                        {error && <p className="font-vt323 text-red-500 p-4 text-center text-xl">{error}</p>}
                                        {resultUrl && <img src={resultUrl} alt="Edited result" className="w-full h-full object-contain"/>}
                                        {!isLoading && !processingFilter && !error && !resultUrl && <p className="text-lg text-gray-500 dark:text-slate-400 text-center">Your edited image will appear here.</p>}
                                    </div>
                                    <div className="flex flex-col sm:flex-row gap-2 mt-auto">
                                        <motion.button
                                            {...motionButtonProps}
                                            onClick={handleDiscard}
                                            disabled={!resultUrl || isLoading || !!processingFilter}
                                            className={`${secondaryButtonClasses} w-full`}
                                        >
                                            DISCARD
                                        </motion.button>
                                        <motion.button
                                            {...motionButtonProps}
                                            onClick={handleSaveAndClose}
                                            disabled={!resultUrl || isLoading || !!processingFilter}
                                            className={`${primaryButtonClasses} w-full`}
                                        >
                                            APPLY & SAVE
                                        </motion.button>
                                    </div>
                                </motion.div>
                            </motion.div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default EditModal;