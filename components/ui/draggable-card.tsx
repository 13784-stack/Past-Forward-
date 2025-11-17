/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { cn } from "../../lib/utils";
import React, { useMemo, useRef } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  PanInfo,
  type Variants
} from "framer-motion";
 
export const DraggableCardBody = ({
  className,
  children,
  onClick,
  onDoubleClick,
  onDragStart,
  onDrag,
  background,
}: {
  className?: string;
  children?: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  onDoubleClick?: React.MouseEventHandler<HTMLDivElement>;
  onDragStart?: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
  onDrag?: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
  background?: string;
}) => {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const cardRef = useRef<HTMLDivElement>(null);
 
  const springConfig = {
    stiffness: 100,
    damping: 20,
    mass: 0.5,
  };
 
  // Subtle 3D rotation based on mouse position
  const rotateX = useSpring(
    useTransform(mouseY, [-300, 300], [20, -20]), // Increased from 15 for more tilt
    springConfig,
  );
  const rotateY = useSpring(
    useTransform(mouseX, [-300, 300], [-20, 20]), // Increased from 15 for more tilt
    springConfig,
  );
  
  // Subtle 3D translation based on mouse position for a "lift" effect
  const translateX = useSpring(
    useTransform(mouseX, [-300, 300], [-10, 10]),
    springConfig
  );
  const translateY = useSpring(
    useTransform(mouseY, [-300, 300], [-10, 10]),
    springConfig
  );

  const cardVariants: Variants = useMemo(() => ({
    rest: {
      scale: 1,
      // Add a gentle, randomized drifting/swaying animation for the resting state
      y: [0, -(Math.random() * 6 + 4), 0],
      rotate: [0, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 0],
      boxShadow: "6px 6px 0px rgba(0,0,0,0.5)",
      cursor: "grab",
      transition: {
        y: {
          duration: 8 + Math.random() * 4,
          repeat: Infinity,
          repeatType: "mirror",
          ease: "easeInOut",
        },
        rotate: {
          duration: 10 + Math.random() * 6,
          repeat: Infinity,
          repeatType: "mirror",
          ease: "easeInOut",
        },
      },
    },
    hover: {
      y: -15,
      scale: 1.05,
      rotate: 0,
      boxShadow: "20px 20px 0px rgba(0,0,0,0.3), 0 0 30px rgba(103, 232, 249, 0.7)",
      zIndex: 10,
      transition: { type: 'spring', stiffness: 300, damping: 20 },
    },
    drag: {
      scale: 1.1,
      zIndex: 50,
      rotate: 0, // Stop sway
      rotateX: 0, // Flatten card during drag
      rotateY: 0, // Flatten card during drag
      boxShadow: "15px 15px 25px rgba(0,0,0,0.3)",
      cursor: "grabbing",
    },
  }), []);
 
  const opacity = useSpring(
    useTransform(mouseX, [-300, 0, 300], [0.8, 1, 0.8]),
    springConfig,
  );
 
  const glareOpacity = useSpring(
    useTransform(mouseX, [-300, 0, 300], [0.2, 0, 0.2]),
    springConfig,
  );
 
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { clientX, clientY } = e;
    const { width, height, left, top } =
      cardRef.current?.getBoundingClientRect() ?? {
        width: 0,
        height: 0,
        left: 0,
        top: 0,
      };
    const centerX = left + width / 2;
    const centerY = top + height / 2;
    const deltaX = clientX - centerX;
    const deltaY = clientY - centerY;
    mouseX.set(deltaX);
    mouseY.set(deltaY);
  };
 
  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };
 
  return (
    <motion.div
      ref={cardRef}
      style={{
        rotateX,
        rotateY,
        x: translateX,
        y: translateY,
        opacity,
        willChange: "transform",
        ...(background && { backgroundColor: background }),
      }}
      drag
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      onDragStart={onDragStart}
      onDrag={onDrag}
      variants={cardVariants}
      initial="rest"
      whileHover="hover"
      whileTap={{ scale: 0.98, y: 0, boxShadow: "6px 6px 0px rgba(0,0,0,0.5)" }}
      whileDrag="drag"
      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      className={cn(
        "relative overflow-hidden rounded-md bg-neutral-100 p-6 [transform-style:preserve-3d]",
        className,
      )}
    >
      {children}
      <motion.div
        style={{
          opacity: glareOpacity,
          background: "radial-gradient(circle at center, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 60%)",
          transform: "translate(-50%, -50%)",
          left: useTransform(mouseX, (v) => `${50 + v * 0.1}%`),
          top: useTransform(mouseY, (v) => `${50 + v * 0.1}%`),
          width: "200%",
          height: "200%",
        }}
        className="pointer-events-none absolute inset-0 select-none"
      />
    </motion.div>
  );
};
 
export const DraggableCardContainer = ({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) => {
  return (
    <div className={cn("flex items-center justify-center [perspective:1000px]", className)}>{children}</div>
  );
};