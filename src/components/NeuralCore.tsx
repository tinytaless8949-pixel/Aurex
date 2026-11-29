import React from 'react';
import type { LuxuryThemeId, NeuralCoreState } from '../types';

interface NeuralCoreProps {
  state: NeuralCoreState;
  size?: 'sm' | 'md' | 'lg';
  themeId?: LuxuryThemeId;
  onClick?: () => void;
  ariaLabel?: string;
}

const SIZE_MAP = {
  sm: 'w-14 h-14',
  md: 'w-24 h-24',
  lg: 'w-44 h-44 sm:w-52 sm:h-52',
};

const THEME_COLORS: Record<
  LuxuryThemeId,
  { primary: string; secondary: string; radial: string }
> = {
  'midnight-electric': {
    primary: '#38BDF8',
    secondary: '#2563EB',
    radial: 'rgba(37, 99, 235, 0.34)',
  },
  'icy-platinum': {
    primary: '#E2E8F0',
    secondary: '#38BDF8',
    radial: 'rgba(56, 189, 248, 0.30)',
  },
  'royal-violet': {
    primary: '#A78BFA',
    secondary: '#38BDF8',
    radial: 'rgba(124, 58, 237, 0.34)',
  },
};

export const NeuralCore: React.FC<NeuralCoreProps> = ({
  state,
  size = 'lg',
  themeId = 'midnight-electric',
  onClick,
  ariaLabel = 'AUREX Neural Core',
}) => {
  const palette = THEME_COLORS[themeId];
  const isError = state === 'error';
  const accentPrimary = isError ? '#F87171' : palette.primary;
  const accentSecondary = isError ? '#DC2626' : palette.secondary;
  const innerRadial = isError ? 'rgba(220, 38, 38, 0.32)' : palette.radial;

  const outerOrbitClass =
    state === 'thinking'
      ? 'animate-aurex-orbit-fast'
      : state === 'listening' || state === 'speaking'
      ? 'animate-aurex-orbit'
      : 'animate-aurex-orbit';

  const ContainerTag = onClick ? 'button' : 'div';

  return (
    <ContainerTag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-label={ariaLabel}
      className={`relative ${SIZE_MAP[size]} rounded-full overflow-hidden [clip-path:circle(50%_at_50%_50%)] select-none flex items-center justify-center bg-[#050814] border border-slate-500/40 focus-visible:outline-2 focus-visible:outline-sky-400 transition-transform duration-150 active:scale-[0.97] cursor-pointer`}
    >
      {/* Strictly internal radial ambient field — zero spill outside circle */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${innerRadial} 0%, rgba(10,16,36,0.92) 62%, #050814 100%)`,
        }}
      />

      {/* Metallic brushed outer bezel */}
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`aurex-silver-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F1F5F9" stopOpacity="0.85" />
            <stop offset="35%" stopColor="#64748B" stopOpacity="0.55" />
            <stop offset="68%" stopColor="#CBD5E1" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#334155" stopOpacity="0.7" />
          </linearGradient>
          <linearGradient id={`aurex-emblem-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accentPrimary} />
            <stop offset="100%" stopColor={accentSecondary} />
          </linearGradient>
        </defs>

        {/* Outer metallic ring */}
        <circle
          cx="100"
          cy="100"
          r="94"
          fill="none"
          stroke={`url(#aurex-silver-${size})`}
          strokeWidth="6"
        />
        <circle
          cx="100"
          cy="100"
          r="85"
          fill="none"
          stroke="#1E293B"
          strokeWidth="2"
        />
      </svg>

      {/* Rotating silver orbital arc 1 */}
      <svg
        viewBox="0 0 200 200"
        className={`absolute inset-0 w-full h-full pointer-events-none ${outerOrbitClass}`}
        aria-hidden="true"
      >
        <circle
          cx="100"
          cy="100"
          r="76"
          fill="none"
          stroke={accentPrimary}
          strokeOpacity="0.6"
          strokeWidth="2.5"
          strokeDasharray="110 70 40 70"
          strokeLinecap="round"
        />
      </svg>

      {/* Counter-rotating inner orbital arc 2 */}
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-0 w-full h-full pointer-events-none animate-aurex-orbit-reverse"
        aria-hidden="true"
      >
        <circle
          cx="100"
          cy="100"
          r="64"
          fill="none"
          stroke="#CBD5E1"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeDasharray="55 45 25 65"
          strokeLinecap="round"
        />
      </svg>

      {/* Central Geometric AUREX "A" Emblem */}
      <div
        className={`relative z-10 flex flex-col items-center justify-center ${
          state === 'listening' || state === 'speaking' ? 'animate-aurex-inner-pulse' : ''
        }`}
      >
        <svg
          viewBox="0 0 100 100"
          className={size === 'sm' ? 'w-7 h-7' : size === 'md' ? 'w-11 h-11' : 'w-20 h-20'}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`aurex-a-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={accentPrimary} />
              <stop offset="100%" stopColor={accentSecondary} />
            </linearGradient>
          </defs>
          {/* Faceted Luxury A Emblem */}
          <path
            d="M50 12 L84 82 L68 82 L60 64 L40 64 L32 82 L16 82 Z M50 34 L43 53 L57 53 Z"
            fill={`url(#aurex-a-${size})`}
          />
          <path
            d="M50 12 L60 64 L50 53 Z"
            fill="#E0F2FE"
            fillOpacity="0.35"
          />
        </svg>

        {/* Internal Waveform for Listening / Speaking states on md & lg */}
        {size === 'lg' && (state === 'listening' || state === 'speaking') && (
          <div className="flex items-center gap-1 mt-1.5 h-4" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
              <span
                key={idx}
                className="w-1 h-4 rounded-full animate-aurex-wave"
                style={{
                  backgroundColor: accentPrimary,
                  animationDelay: `${idx * 95}ms`,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </ContainerTag>
  );
};
