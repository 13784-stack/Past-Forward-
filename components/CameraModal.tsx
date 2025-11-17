/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playCaptureSound, playClickSound } from '../lib/audioUtils';

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (imageDataUrl: string) => void;
}

const CameraModal: React.FC<CameraModalProps> = ({ isOpen, onClose, onCapture }) => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let localStream: MediaStream | null = null;
    
    const startCamera = async () => {
        setError(null);
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
            
            if (!videoRef.current) {
                mediaStream.getTracks().forEach(track => track.stop());
                return;
            }

            localStream = mediaStream;
            setStream(mediaStream);
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }
        } catch (err: any) {
            console.error("Error accessing camera:", err);
            if (!videoRef.current) return;

            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                if (err.message && err.message.toLowerCase().includes('system')) {
                    setError("Camera permission denied at the system level. Please check your operating system's privacy settings (e.g., System Preferences on macOS, or Privacy settings on Windows) and grant camera access to your browser.");
                } else {
                    setError("Camera permission denied. Please allow camera access in your browser's site settings for this page.");
                }
            } 
            else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
                setError("No camera found on your device. Please ensure a camera is connected and enabled.");
            } 
            else {
                setError("Could not access the camera. It might be in use by another app, or a hardware error occurred.");
            }
        }
    };
    
    startCamera();

    return () => {
        if (localStream) {
            localStream.getTracks().forEach(track => track.stop());
        }
        setStream(null);
    };
}, [isOpen]);

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      playCaptureSound();
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const context = canvas.getContext('2d');
      if (context) {
        context.translate(video.videoWidth, 0);
        context.scale(-1, 1);
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
        onCapture(dataUrl);
      }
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
          className="fixed inset-0 bg-gray-900/95 dark:bg-stone-900/95 z-[100] flex flex-col items-center justify-center p-4"
          aria-modal="true"
          role="dialog"
        >
          <motion.div 
            className="w-full max-w-3xl aspect-video bg-gray-800 dark:bg-neutral-900 border-4 border-cyan-500 dark:border-cyan-400 relative flex items-center justify-center"
            initial={{ scale: 0.8, y: -50, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.8, y: 50, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 25 }}
          >
            {error ? (
              <div className="text-center text-gray-200 dark:text-slate-300 p-4 max-w-md">
                <p className="font-press-start text-base sm:text-lg md:text-xl mb-2 text-red-500">CAMERA ERROR</p>
                <p className="font-vt323 text-base sm:text-lg md:text-xl">{error}</p>
              </div>
            ) : (
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted
                className="w-full h-full object-cover transform scale-x-[-1]" // Mirror preview for user
              />
            )}
            {!stream && !error && (
              <div className="absolute inset-0 flex items-center justify-center text-gray-100 dark:text-slate-200">
                <svg className="animate-spin h-8 w-8 text-gray-100 dark:text-slate-200" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="ml-3 text-base sm:text-lg md:text-xl">INITIATING WEBCAM...</span>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </motion.div>

          <motion.div 
            className="flex items-center justify-center w-full max-w-3xl mt-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.2 } }}
            exit={{ opacity: 0, y: 20 }}
          >
            <motion.button 
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                playClickSound();
                onClose();
              }}
              className="absolute top-4 right-4 text-cyan-500 dark:text-cyan-400 text-3xl sm:text-4xl md:text-5xl hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors z-[110]"
              aria-label="Close camera"
            >
              X
            </motion.button>
            {stream && (
              <motion.button 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleCapture}
                className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-red-600 border-4 border-black shadow-[6px_6px_0px_#000] active:shadow-none active:translate-x-1 active:translate-y-1 transition-all focus:outline-none flex items-center justify-center"
                aria-label="Capture photo"
              >
              </motion.button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CameraModal;