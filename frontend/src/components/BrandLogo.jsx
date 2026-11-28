import React from 'react';

/**
 * Custom minimal geometric bathymetric mark for OCEAN WATCH.
 * Stratified ocean horizon + mid-water contour + hadal trench line.
 */
export function OceanWatchMark({ size = 28, light = false }) {
  const strokeMain = light ? '#F1F7FA' : '#071A24';
  const strokeMid = light ? '#38E4F7' : '#0E7C98';
  const accentFill = light ? '#38E4F7' : '#0B4F6C';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="ow-logo-mark"
    >
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="4"
        stroke={strokeMain}
        strokeWidth="1.5"
      />
      {/* Surface swell */}
      <path
        d="M5.5 11.5C8.5 9.8 11.8 9.8 14.8 11.5C17.8 13.2 21.1 13.2 26.5 11.2"
        stroke={strokeMain}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      {/* Mid-water pelagic contour */}
      <path
        d="M5.5 17.4C9.2 15.8 12.8 16.2 16.2 17.8C19.6 19.3 22.8 19.1 26.5 17.4"
        stroke={strokeMid}
        strokeWidth="1.55"
        strokeLinecap="round"
      />
      {/* Hadal trench contour */}
      <path
        d="M5.5 23.2H12.2L16 26.2L19.8 23.2H26.5"
        stroke={strokeMain}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="7.2" r="1.75" fill={accentFill} />
    </svg>
  );
}

export default OceanWatchMark;
