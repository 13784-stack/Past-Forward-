/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { getHistory, clearHistory, removeFromHistory, type HistoryItem } from '../lib/historyUtils';
import { playClickSound } from '../lib/audioUtils';
import { PixelTrashIcon } from './PixelatedIcons';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImageClick: (imageUrl: string) => void;
}

const gridContainerVariants: Variants = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
      },
    },
};

const gridItemVariants: Variants = {
    hidden: { opacity: 0, y: 20, scale: 0.9 },
    visible: { opacity: 1, y: 0, scale: 1 },
};

const HistoryModal: React.FC<HistoryModalProps> = ({ isOpen, onClose, onImageClick }) => {
    const [history, setHistory] = useState<HistoryItem[]>([]);

    useEffect(() => {
        if (isOpen) {
            setHistory(getHistory());
        }
    }, [isOpen]);

    const handleClearHistory = () => {
        playClickSound();
        if (window.confirm("Are you sure you want to delete your entire generation history? This cannot be undone.")) {
            clearHistory();
            setHistory([]);
        }
    };

    const handleDeleteItem = (itemId: string) => {
        playClickSound();
        if (window.confirm("Are you sure you want to delete this image from your history?")) {
            removeFromHistory(itemId);
            setHistory(prev => prev.filter(item => item.id !== itemId));
        }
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
                        className="w-full max-w-6xl bg-white dark:bg-slate-900 border-4 border-cyan-500 dark:border-cyan-400 shadow-[8px_8px_0px_#000000] p-4 sm:p-6 relative flex flex-col max-h-[95vh] sm:max-h-[90vh]"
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
                            aria-label="Close modal"
                        >
                            X
                        </motion.button>
                        
                        <motion.div 
                            className="flex flex-col sm:flex-row justify-between items-center mb-6 flex-shrink-0 gap-4"
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0, transition: { delay: 0.2 } }}
                        >
                            <h2 className="font-press-start text-lg sm:text-xl md:text-3xl text-cyan-600 dark:text-cyan-400 text-center sm:text-left text-shadow-retro">GENERATION HISTORY</h2>
                            {history.length > 0 && (
                                <motion.button
                                    whileHover={{ y: -3, scale: 1.05 }}
                                    whileTap={{ y: 0, scale: 1 }}
                                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                                    onClick={handleClearHistory}
                                    className="font-press-start text-xs sm:text-sm text-white bg-red-700 border-2 border-black rounded-none px-4 py-2 shadow-[4px_4px_0_#000] hover:bg-red-600 active:shadow-[3px_3px_0_#000]"
                                >
                                    CLEAR HISTORY
                                </motion.button>
                            )}
                        </motion.div>

                        <div className="flex-grow overflow-y-auto pr-2">
                            {history.length === 0 ? (
                                <div className="flex items-center justify-center h-full text-gray-500 dark:text-slate-400 text-base sm:text-lg p-8 text-center">
                                    <p>&gt; No images generated yet. Your history will appear here.</p>
                                </div>
                            ) : (
                                <motion.div 
                                    className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
                                    variants={gridContainerVariants}
                                    initial="hidden"
                                    animate="visible"
                                >
                                    <AnimatePresence>
                                        {history.map(item => (
                                            <motion.div
                                                key={item.id}
                                                layout
                                                variants={gridItemVariants}
                                                initial="hidden"
                                                animate="visible"
                                                exit={{ opacity: 0, scale: 0.8, transition: { type: 'spring' } }}
                                                className="aspect-square bg-gray-200 dark:bg-slate-800 p-2 border-2 border-gray-300 dark:border-slate-700 group relative"
                                            >
                                                <img 
                                                    src={item.url} 
                                                    alt={item.caption} 
                                                    className="w-full h-full object-cover cursor-pointer" 
                                                    onClick={() => onImageClick(item.url)}
                                                    loading="lazy"
                                                    decoding="async"
                                                />
                                                <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-1 text-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                                    <p className="text-white text-sm truncate">{item.caption}</p>
                                                </div>
                                                <motion.button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDeleteItem(item.id);
                                                    }}
                                                    className="absolute top-1 right-1 bg-red-700/80 text-white p-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-red-600 rounded-none border border-black cursor-pointer"
                                                    aria-label={`Delete ${item.caption}`}
                                                    whileHover={{ scale: 1.2, rotate: -5 }}
                                                    whileTap={{ scale: 0.9 }}
                                                >
                                                    <PixelTrashIcon className="w-5 h-5" />
                                                </motion.button>
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>
                                </motion.div>
                            )}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default HistoryModal;