/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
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

const TECH_STACK = ['TypeScript', 'React', 'Gemini API', 'Tailwind CSS', 'Framer Motion'];

const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 bg-gray-900/95 dark:bg-stone-900/95 z-[100] flex flex-col items-center justify-center p-4"
          onClick={onClose}
          aria-modal="true"
          role="dialog"
        >
          <motion.div
            className="w-full max-w-3xl bg-white dark:bg-slate-900 border-4 border-cyan-500 dark:border-cyan-400 shadow-[8px_8px_0px_#000000] p-6 relative max-h-[90vh] overflow-y-auto"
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
            
            <motion.h2 
                className="font-press-start text-xl sm:text-2xl md:text-3xl text-center mb-6 text-cyan-600 dark:text-cyan-400 text-shadow-retro"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0, transition: { delay: 0.2 } }}
            >
                ABOUT
            </motion.h2>
            
            <motion.div 
                className="font-vt323 text-gray-800 dark:text-slate-300 text-base sm:text-lg md:text-xl space-y-6"
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
            >
                <motion.div variants={staggerItem}>
                    <h3 className="text-cyan-600 dark:text-cyan-400 font-press-start text-lg md:text-xl mb-2 text-shadow-retro">// THE APP</h3>
                    <p>
                        <span className="text-cyan-600 dark:text-cyan-400">Past Forward</span> is an AI-powered time machine for your photos. It uses Google's Gemini model to creatively reimagine your pictures, generating unique, polaroid-style images that capture the essence of different decades.
                    </p>
                </motion.div>

                <motion.div variants={staggerItem}>
                    <h3 className="text-cyan-600 dark:text-cyan-400 font-press-start text-lg md:text-xl mb-2 text-shadow-retro">// THE CREATOR</h3>
                    <p>
                        This application was developed by <span className="text-black dark:text-white">Arnav Nath Pal</span>, a 13-year-old developer currently in the 8th grade.
                    </p>
                    <ul className="list-none mt-2 space-y-1 text-gray-600 dark:text-slate-400 text-sm sm:text-base md:text-lg">
                        <li><span className="text-cyan-600 dark:text-cyan-400">&gt;</span> Born: 25th February 2012 in Jodhpur, Rajasthan</li>
                        <li><span className="text-cyan-600 dark:text-cyan-400">&gt;</span> Resides: Lucknow, Uttar Pradesh</li>
                    </ul>
                </motion.div>
                
                <motion.div variants={staggerItem}>
                    <h3 className="text-cyan-600 dark:text-cyan-400 font-press-start text-lg md:text-xl mb-2 text-shadow-retro">// THE TECH STACK</h3>
                    <div className="flex flex-wrap gap-2">
                        {TECH_STACK.map(tech => (
                            <div key={tech} className="bg-cyan-100 dark:bg-slate-800 text-cyan-800 dark:text-cyan-300 text-sm sm:text-base md:text-lg px-3 py-1 border-2 border-black dark:border-slate-600 font-press-start">
                                {tech}
                            </div>
                        ))}
                    </div>
                </motion.div>

                <motion.p variants={staggerItem} className="border-t-2 border-gray-200 dark:border-slate-700 mt-6 pt-4 text-gray-500 dark:text-slate-400 text-sm sm:text-base md:text-lg">
                    This project is a testament to the creative possibilities unlocked by modern AI and the passion of young developers exploring the frontiers of technology.
                </motion.p>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AboutModal;