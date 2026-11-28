import React from 'react';

interface VayuMenuIconProps {
  readonly className?: string;
}

/**
 * Custom animated Vayu (brisk of wind) inline SVG menu trigger:
 * three graceful tapered breeze curves with visible GPU wind gust animation.
 */
export const VayuMenuIcon: React.FC<VayuMenuIconProps> = ({ className = 'w-8 h-7' }) => {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`overflow-visible ${className}`}
      aria-hidden="true"
    >
      <path
        className="vayu-curve vayu-curve-top"
        d="M2.5 6.5C7.2 6.5 11.8 4.4 17.5 4.4C20.2 4.4 22.1 5.6 22.1 7.3C22.1 8.8 20.8 9.8 19.3 9.7"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        className="vayu-curve vayu-curve-mid"
        d="M2.5 12.2C8.8 12.2 14.8 11.4 22.6 11.4C24.5 11.4 25.7 12.5 25.5 14C25.3 15.3 24.1 16.1 22.7 15.9"
        stroke="currentColor"
        strokeWidth="2.15"
        strokeLinecap="round"
      />
      <path
        className="vayu-curve vayu-curve-bot"
        d="M4.2 17.8C8.6 17.8 12.5 19.3 16.9 19.3C18.7 19.3 20.1 18.2 20.1 16.9"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        opacity="0.9"
      />
    </svg>
  );
};
