import React from 'react';

interface DiyaIconProps {
  className?: string;
}

export const DiyaIcon: React.FC<DiyaIconProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      {/* Soft warm glow behind flame */}
      <span
        className="absolute -top-1 left-2.5 w-4 h-4 rounded-full bg-amber-400/40 blur-md pointer-events-none"
        aria-hidden="true"
      />
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full relative z-10"
        aria-hidden="true"
      >
        {/* Outer Flame */}
        <path
          d="M11.5 5C11.5 5 15.5 10.2 15.5 13.8C15.5 16.2 13.7 18 11.5 18C9.3 18 7.5 16.2 7.5 13.8C7.5 10.2 11.5 5 11.5 5Z"
          fill="#FF9900"
        />
        {/* Inner Flame */}
        <path
          d="M11.5 8.5C11.5 8.5 13.8 11.8 13.8 14.2C13.8 15.6 12.8 16.8 11.5 16.8C10.2 16.8 9.2 15.6 9.2 14.2C9.2 11.8 11.5 8.5 11.5 8.5Z"
          fill="#FFF066"
        />
        {/* Clay Diya Bowl */}
        <path
          d="M3 19.5C3 18.6716 3.67157 18 4.5 18H31.5C32.3284 18 33 18.6716 33 19.5C33 25.8513 26.2843 31 18 31C9.71573 31 3 25.8513 3 19.5Z"
          fill="#9E3B24"
        />
        {/* Diya Rim Highlight */}
        <path
          d="M3.5 19.2C8.5 21.2 27.5 21.2 32.5 19.2"
          stroke="#D96B43"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Decorative Gold Trim */}
        <path
          d="M7 23.5C12 25.2 24 25.2 29 23.5"
          stroke="#F59E0B"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="2 3"
        />
      </svg>
    </span>
  );
};
