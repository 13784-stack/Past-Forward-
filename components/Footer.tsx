/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { motion } from 'framer-motion';
import { playClickSound } from '../lib/audioUtils';
import ThemeToggle from './ThemeToggle';
import type { Theme } from '../App';

interface FooterProps {
    onHistoryClick: () => void;
    onAboutClick: () => void;
    theme: Theme;
    onToggleTheme: () => void;
}

const Footer: React.FC<FooterProps> = ({ onHistoryClick, onAboutClick, theme, onToggleTheme }) => {
    
    const handleHistoryClick = () => {
        playClickSound();
        onHistoryClick();
    };

    const handleAboutClick = () => {
        playClickSound();
        onAboutClick();
    };

    return (
        <motion.footer 
            className="fixed bottom-0 left-0 right-0 bg-gray-100 dark:bg-slate-900 p-2 sm:p-3 z-50 text-gray-700 dark:text-slate-300 text-[10px] sm:text-xs border-t-4 border-cyan-500 dark:border-cyan-400"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            transition={{ ease: "easeOut", duration: 0.8, delay: 0.5 }}
        >
            <div className="max-w-screen-xl mx-auto flex flex-col sm:flex-row justify-center sm:justify-between items-center gap-2 sm:gap-4 px-2 sm:px-4">
                <div className="text-gray-700 dark:text-slate-300 text-center sm:text-left">
                    <motion.button 
                        onClick={handleAboutClick} 
                        className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors focus:outline-none focus:text-cyan-600 dark:focus:text-cyan-400"
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        <p>&gt; ABOUT THIS APP<span className="blinking-cursor">_</span></p>
                    </motion.button>
                </div>
                <div className="text-gray-600 dark:text-slate-400">
                    <motion.button 
                        onClick={handleHistoryClick} 
                        className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors focus:outline-none focus:text-cyan-600 dark:focus:text-cyan-400"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        <p>[ VIEW HISTORY ]</p>
                    </motion.button>
                </div>
                <div className="flex items-center gap-4">
                    <ThemeToggle theme={theme} onToggle={onToggleTheme} />
                </div>
            </div>
        </motion.footer>
    );
};

export default Footer;