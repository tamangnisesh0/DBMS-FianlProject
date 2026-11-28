import React from 'react';
import { motion } from 'framer-motion';

/**
 * Minimal interlocking rectangular geometric emblem matching the editorial reference.
 */
export function OceanMark({ size = 28 }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.65)}
      viewBox="0 0 36 22"
      fill="none"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="19" height="12" stroke="currentColor" strokeWidth="1.5" />
      <rect x="16" y="9" width="19" height="12" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Delicate horizontal SVG wave squiggle used beneath active nav links and "Read more".
 */
export function WaveUnderline({ width = 46, className = '' }) {
  return (
    <svg
      width={width}
      height="6"
      viewBox="0 0 46 6"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M1 3.5C3.5 1 6 1 8.5 3.5C11 6 13.5 6 16 3.5C18.5 1 21 1 23.5 3.5C26 6 28.5 6 31 3.5C33.5 1 36 1 38.5 3.5C41 6 43.5 6 45 3.5"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Vertical SVG wave scroll indicator positioned at bottom-left of the hero.
 */
export function VerticalWaveCue() {
  return (
    <svg width="8" height="36" viewBox="0 0 8 36" fill="none" aria-hidden="true">
      <path
        d="M4 1C1.5 3.5 1.5 6 4 8.5C6.5 11 6.5 13.5 4 16C1.5 18.5 1.5 21 4 23.5C6.5 26 6.5 28.5 4 31C2.2 32.8 2.2 34 4 35"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Subtle viewport reveal animation using Framer Motion.
 * Respects reduced-motion automatically via <MotionConfig reducedMotion="user">.
 */
export function EditorialReveal({
  children,
  delay = 0,
  y = 22,
  className = '',
  style,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth cinematic page transition wrapper.
 */
export function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
