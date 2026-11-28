import React, { useEffect, useState } from 'react';
import { formatNumber } from '../utils/format';

/**
 * Lightweight zero-dependency animated counter using requestAnimationFrame.
 * Respects prefers-reduced-motion and renders exact formatted values immediately if disabled.
 */
export function AnimatedNumber({ value, decimals = 0, duration = 720, suffix = '' }) {
  const numValue = Number(value);
  const valid = value !== null && value !== undefined && !Number.isNaN(numValue);
  const [display, setDisplay] = useState(valid ? numValue : 0);

  useEffect(() => {
    if (!valid) return undefined;

    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplay(numValue);
      return undefined;
    }

    let rafId = 0;
    const startVal = numValue * 0.65;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startVal + (numValue - startVal) * eased);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplay(numValue);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [numValue, valid, duration]);

  if (!valid) return '—';
  return `${formatNumber(display, decimals)}${suffix}`;
}

export default AnimatedNumber;
