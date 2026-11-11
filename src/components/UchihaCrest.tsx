import React from 'react';

interface UchihaCrestProps {
  className?: string;
  size?: number;
}

export function UchihaCrest({ className = "w-8 h-8", size }: UchihaCrestProps) {
  const style = size ? { width: size, height: size } : undefined;

  return (
    <svg
      viewBox="0 0 100 115"
      className={className}
      style={style}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Red Top Half / Fan Dome */}
      <path
        d="M 10 50 A 40 40 0 0 1 90 50 Z"
        fill="#DC2626"
        stroke="#000000"
        strokeWidth="4"
      />

      {/* White Bottom Fan Base */}
      <path
        d="M 10 50 A 40 40 0 0 0 90 50 Q 50 65 10 50 Z"
        fill="#FFFFFF"
        stroke="#000000"
        strokeWidth="4"
      />

      {/* Black Handle at the Bottom */}
      <rect
        x="43"
        y="62"
        width="14"
        height="45"
        rx="2"
        fill="#FFFFFF"
        stroke="#000000"
        strokeWidth="4"
      />
    </svg>
  );
}
