/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';

interface HowItWorksModalProps {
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

const HowItWorksModal: React.FC<HowItWorksModalProps> = ({ isOpen, onClose }) => {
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
                className="font-press-start text-2xl md:text-3xl text-center mb-6 text-cyan-600 dark:text-cyan-400 text-shadow-retro"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0, transition: { delay: 0.2 } }}
            >
                HOW IT WORKS
            </motion.h2>
            
            <motion.div 
                className="font-vt323 text-gray-800 dark:text-slate-300 text-lg md:text-xl space-y-4"
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
            >
                <motion.p variants={staggerItem}><span className="text-cyan-600 dark:text-cyan-400">&gt; STEP 1: YOUR PHOTO</span><br/>
                Start by either using your webcam to snap a new photo or uploading an existing one from your device. A clear, well-lit photo of a person works best!</motion.p>
                
                <motion.p variants={staggerItem}><span className="text-cyan-600 dark:text-cyan-400">&gt; STEP 2: AI MAGIC</span><br/>
                Once you click 'GENERATE', your photo is sent to Google's powerful Gemini AI model. We use a series of highly detailed, creative prompts to guide the AI.</motion.p>
                
                <motion.p variants={staggerItem}><span className="text-cyan-600 dark:text-cyan-400">&gt; STEP 3: TIME TRAVEL</span><br/>
                The Gemini model reimagines your photo based on our prompts, generating new images that capture the unique aesthetic of different decades—from the grainy films of the '70s to the early digital look of the '00s.</motion.p>

                <motion.p variants={staggerItem}><span className="text-cyan-600 dark:text-cyan-400">&gt; STEP 4: YOUR POLAROIDS</span><br/>
                The results appear as a collection of retro Polaroid cards. You can regenerate any you don't like, download your favorites, create a collage album, or even make a video montage!</motion.p>
                
                <motion.div variants={staggerItem}>
                    <h3 className="font-press-start text-cyan-600 dark:text-cyan-400 text-lg md:text-xl mb-2 mt-6 text-shadow-retro">// USAGE TIPS</h3>
                    <div className="space-y-2 text-base md:text-lg text-gray-700 dark:text-slate-400">
                        <p><strong className="text-black dark:text-white">Shake it:</strong> On desktop, click and drag a polaroid quickly to regenerate it.</p>
                        <p><strong className="text-black dark:text-white">Zoom In:</strong> Double-click any generated image to view it full-screen.</p>
                        <p><strong className="text-black dark:text-white">Get Creative:</strong> Use the 'Edit' button on a polaroid to apply filters or modify it with your own AI prompts.</p>
                    </div>
                </motion.div>

                <motion.p variants={staggerItem} className="border-t-2 border-gray-200 dark:border-slate-700 mt-6 pt-4 text-gray-500 dark:text-slate-400 text-base md:text-lg">
                    This application is a demonstration of the creative capabilities of the Gemini API for multimodal generation, built with React and Framer Motion.
                </motion.p>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default HowItWorksModal;