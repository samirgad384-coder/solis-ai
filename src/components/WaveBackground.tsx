export function WaveBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0">
      <div className="absolute inset-0 bg-[hsl(var(--background))]" />

      {/* Clean ribbon-only wave, no radial rings */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.18] transition-opacity duration-700 pointer-events-none">
        <svg
          className="w-[200vw] h-[100vh] absolute left-0"
          preserveAspectRatio="none"
          viewBox="0 0 2880 800"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="solis-wave-main" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#C07A56" stopOpacity="0" />
              <stop offset="30%" stopColor="#E0A37A" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#C07A56" stopOpacity="1" />
              <stop offset="70%" stopColor="#E0A37A" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#C07A56" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="solis-wave-soft" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#9B6044" stopOpacity="0" />
              <stop offset="35%" stopColor="#C98A63" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#9B6044" stopOpacity="1" />
              <stop offset="65%" stopColor="#C98A63" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#9B6044" stopOpacity="0" />
            </linearGradient>

            <filter id="solis-wave-blur" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="24" />
            </filter>
          </defs>

          <g className="animate-flow-linear-medium">
            <path
              fill="none"
              stroke="url(#solis-wave-soft)"
              strokeWidth="52"
              filter="url(#solis-wave-blur)"
              opacity="0.42"
            >
              <animate
                attributeName="d"
                dur="22s"
                repeatCount="indefinite"
                values="
                  M0,400 C360,250 1080,550 1440,400 C1800,250 2520,550 2880,400;
                  M0,400 C480,550 960,250 1440,400 C1920,550 2400,250 2880,400;
                  M0,400 C360,250 1080,550 1440,400 C1800,250 2520,550 2880,400
                "
              />
            </path>
          </g>

          <g className="animate-flow-linear-fast">
            <path fill="none" stroke="url(#solis-wave-main)" strokeWidth="3" opacity="0.8">
              <animate
                attributeName="d"
                dur="16s"
                repeatCount="indefinite"
                values="
                  M0,400 C480,300 960,500 1440,400 C1920,300 2400,500 2880,400;
                  M0,400 C360,500 1080,300 1440,400 C1800,500 2520,300 2880,400;
                  M0,400 C480,300 960,500 1440,400 C1920,300 2400,500 2880,400
                "
              />
            </path>
          </g>
        </svg>
      </div>
    </div>
  );
}
