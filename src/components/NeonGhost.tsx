export function NeonGhost({ className = '' }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Background massive glow */}
      <div className="absolute w-32 h-32 bg-[#b5ff2b] rounded-full blur-[60px] opacity-20 animate-pulse"></div>
      
      <svg 
        viewBox="0 0 100 120" 
        className="w-full h-full relative z-10"
        style={{ filter: 'drop-shadow(0 0 20px rgba(181, 255, 43, 0.4))' }}
      >
        <defs>
          <linearGradient id="ghost-body" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d4ff4d" />
            <stop offset="60%" stopColor="#b5ff2b" />
            <stop offset="100%" stopColor="#5c8a00" />
          </linearGradient>
          
          <filter id="noise">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch"/>
            <feColorMatrix type="matrix" values="1 0 0 0 0, 0 1 0 0 0, 0 0 1 0 0, 0 0 0 0.15 0" />
            <feComposite in2="SourceGraphic" in="noise" operator="in" />
            <feBlend in="SourceGraphic" in2="noise" mode="multiply" />
          </filter>

          {/* Optional: Add a subtle inner shadow/glow */}
          <radialGradient id="ghost-glow-inner" cx="50%" cy="30%" r="50%">
            <stop offset="0%" stopColor="#f0ff99" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#b5ff2b" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g className="animate-[float_4s_ease-in-out_infinite]">
          {/* Main Body */}
          <path 
            d="M 15 60 
               C 15 15, 25 5, 50 5 
               C 75 5, 85 15, 85 60 
               V 90 
               C 85 105, 75 110, 65 100 
               C 55 90, 45 90, 35 100 
               C 25 110, 15 105, 15 90 
               Z" 
            fill="url(#ghost-body)" 
          />
          
          {/* Inner Glow Highlight */}
          <path 
            d="M 15 60 C 15 15, 25 5, 50 5 C 75 5, 85 15, 85 60 V 90 C 85 105, 75 110, 65 100 C 55 90, 45 90, 35 100 C 25 110, 15 105, 15 90 Z" 
            fill="url(#ghost-glow-inner)" 
          />

          {/* Noise overlay */}
          <path 
            d="M 15 60 C 15 15, 25 5, 50 5 C 75 5, 85 15, 85 60 V 90 C 85 105, 75 110, 65 100 C 55 90, 45 90, 35 100 C 25 110, 15 105, 15 90 Z" 
            fill="transparent"
            style={{ filter: 'url(#noise)' }}
          />

          {/* Face */}
          <g className="translate-y-1">
            {/* Eyes */}
            <circle cx="38" cy="42" r="4.5" fill="#0A0A0A" />
            <circle cx="62" cy="42" r="4.5" fill="#0A0A0A" />
            
            {/* Cute Smile */}
            <path 
              d="M 46 52 Q 50 58 54 52" 
              fill="none" 
              stroke="#0A0A0A" 
              strokeWidth="3.5" 
              strokeLinecap="round" 
            />
          </g>
        </g>
      </svg>
    </div>
  );
}
