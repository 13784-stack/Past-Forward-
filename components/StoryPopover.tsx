/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PixelRegenerateIcon } from './PixelatedIcons';

export interface StoryState {
    status: 'idle' | 'loading' | 'done' | 'error';
    content: string;
}

interface StoryPopoverProps {
    isOpen: boolean;
    onClose: () => void;
    onRegenerate: () => void;
    storyState: StoryState;
}

// Custom hook for the typing animation effect
const useTypingEffect = (text: string, speed = 30) => {
    const [displayedText, setDisplayedText] = useState('');

    useEffect(() => {
        setDisplayedText(''); // Reset on text change
        if (text) {
            let i = 0;
            const intervalId = setInterval(() => {
                if (i < text.length) {
                    setDisplayedText(prev => prev + text.charAt(i));
                    i++;
                } else {
                    clearInterval(intervalId);
                }
            }, speed);
            return () => clearInterval(intervalId);
        }
    }, [text, speed]);

    return displayedText;
};

const StoryPopover: React.FC<StoryPopoverProps> = ({ isOpen, onClose, onRegenerate, storyState }) => {
    const { status, content } = storyState;
    const typedContent = useTypingEffect(content);
    
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute top-0 left-0 w-full h-full bg-gray-900/80 dark:bg-stone-900/80 backdrop-blur-sm z-30 p-4 flex flex-col items-center justify-center"
                >
                    <div className="w-full h-full border-2 border-cyan-500 dark:border-cyan-400 p-4 relative flex flex-col justify-between">
                        <div className="flex-grow overflow-y-auto text-cyan-400 dark:text-cyan-300 text-lg md:text-xl pr-2">
                            {status === 'loading' && (
                                <div className="flex items-center justify-center h-full">
                                    <p>GENERATING STORY...<span className="blinking-cursor">_</span></p>
                                </div>
                            )}
                            {status === 'error' && (
                                <div className="text-red-500 font-vt323">
                                    <p className="font-bold">// STORY_ERROR</p>
                                    <p>{content}</p>
                                </div>
                            )}
                            {status === 'done' && (
                                <p className="font-vt323">
                                    {typedContent}
                                    {typedContent.length === content.length && <span className="blinking-cursor">_</span>}
                                </p>
                            )}
                        </div>
                        <div className="flex-shrink-0 flex items-center justify-between pt-2">
                            <motion.button
                                whileHover={{ scale: 1.1, y: -2 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={onRegenerate}
                                className="font-press-start text-xs text-white bg-cyan-700 border-2 border-black rounded-none px-3 py-1 shadow-[2px_2px_0_#000] hover:bg-cyan-600"
                                aria-label="Regenerate story"
                            >
                                <PixelRegenerateIcon className="w-4 h-4" />
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.1, y: -2 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={onClose}
                                className="font-press-start text-xs text-white bg-gray-600 border-2 border-black rounded-none px-3 py-1 shadow-[2px_2px_0_#000] hover:bg-red-600"
                                aria-label="Close story"
                            >
                                CLOSE
                            </motion.button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default StoryPopover;