import React from 'react';

export type SolisMood = 'idle' | 'thinking' | 'speaking' | 'sad';

interface SolisAvatarProps {
  mood?: SolisMood;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const SolisAvatar: React.FC<SolisAvatarProps> = ({ 
  mood = 'idle', 
  className = '', 
  size = 'md' 
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-16 h-16',
    lg: 'w-28 h-28'
  };

  return (
    <div className={`relative flex items-center justify-center ${sizeClasses[size]} ${className}`}>
      {/* Background Glow */}
      <div className={`absolute inset-0 rounded-full blur-xl transition-all duration-700
        ${mood === 'thinking' ? 'bg-[#D97A53]/40 scale-125 animate-pulse' : 'bg-[#FFD3B5]/20 scale-100'}
        ${mood === 'sad' ? 'bg-gray-400/20' : ''}
      `} />

      <svg viewBox="0 0 100 120" className={`relative z-10 w-full h-full drop-shadow-sm avatar-float`}>
        <defs>
          {/* Grain Texture Filter */}
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="matrix" values="1 0 0 0 0, 0 1 0 0 0, 0 0 1 0 0, 0 0 0 0.15 0" />
            <feComposite operator="in" in2="SourceGraphic" result="monoNoise" />
            <feBlend in="SourceGraphic" in2="monoNoise" mode="multiply" />
          </filter>

          {/* Pale Orange Body Gradient */}
          <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFCBA4" /> {/* Light Peach */}
            <stop offset="100%" stopColor="#D97A53" /> {/* Muted Terracotta/Orange */}
          </linearGradient>

          {/* Inner Shadow for 3D Blob Effect */}
          <linearGradient id="shadowGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="60%" stopColor="transparent" />
            <stop offset="100%" stopColor="rgba(80, 40, 20, 0.3)" />
          </linearGradient>
        </defs>

        {/* Blob Body */}
        <g filter="url(#grain)">
          {/* Main Shape */}
          <path d="M 20 90 
                   C 20 30, 25 15, 50 15 
                   C 75 15, 80 30, 80 90 
                   C 75 105, 65 85, 50 95 
                   C 35 105, 25 105, 20 90 Z" 
                fill="url(#bodyGrad)" />
          {/* Shadow Overlay */}
          <path d="M 20 90 
                   C 20 30, 25 15, 50 15 
                   C 75 15, 80 30, 80 90 
                   C 75 105, 65 85, 50 95 
                   C 35 105, 25 105, 20 90 Z" 
                fill="url(#shadowGrad)" />
        </g>

        {/* Face Container */}
        <g className={`transition-transform duration-500 ease-in-out
          ${mood === 'thinking' ? '-translate-y-2 translate-x-2' : ''}
          ${mood === 'sad' ? 'translate-y-2' : ''}
        `}>
          {/* Eyes */}
          <circle cx="40" cy="52" r="4.5" fill="#3A2618" className={`eye transition-all duration-300 ${mood === 'sad' ? 'opacity-70' : ''}`} />
          <circle cx="60" cy="52" r="4.5" fill="#3A2618" className={`eye transition-all duration-300 ${mood === 'sad' ? 'opacity-70' : ''}`} />

          {/* Expressions */}
          
          {/* 1. Idle Smile */}
          <path d="M 45 62 Q 50 68 55 62" fill="none" stroke="#3A2618" strokeWidth="3.5" strokeLinecap="round"
                className={`transition-opacity duration-300 ${mood === 'idle' ? 'opacity-100' : 'opacity-0'}`} />

          {/* 2. Thinking (Hmm - small mouth) */}
          <path d="M 47 62 Q 50 60 53 62" fill="none" stroke="#3A2618" strokeWidth="3" strokeLinecap="round"
                className={`transition-opacity duration-300 ${mood === 'thinking' ? 'opacity-100' : 'opacity-0'}`} />

          {/* 3. Speaking (Open mouth) */}
          <ellipse cx="50" cy="63" rx="4" ry="5" fill="#3A2618"
                className={`transition-opacity duration-300 ${mood === 'speaking' ? 'opacity-100 animate-talk' : 'opacity-0'}`} />

          {/* 4. Sad (Frown) */}
          <path d="M 45 66 Q 50 60 55 66" fill="none" stroke="#3A2618" strokeWidth="3.5" strokeLinecap="round"
                className={`transition-opacity duration-300 ${mood === 'sad' ? 'opacity-100' : 'opacity-0'}`} />
        </g>
      </svg>
    </div>
  );
};
