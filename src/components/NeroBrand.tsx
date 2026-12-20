import { useId } from 'react';

interface NeroLogoProps {
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  showFullTitle?: boolean;
  className?: string;
}

/**
 * Minimalist soaring swift silhouette inspired by the attached bird logo mark.
 */
export function NeroBirdMark({
  className = 'w-6 h-6',
  color = 'currentColor',
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8 31.5C12.5 29.8 15.8 25.5 21 26.8C24.4 27.6 26.2 31.5 29.5 32.8C36 35.2 46 27 65 8C57 25 48.5 38 47.5 46.5C46.5 55 59 64 111 86C74 75 43.5 64 29 53C21 47 17.5 40.5 14.5 36.2C12 33 10.5 32.2 8 31.5Z"
        fill={color}
      />
    </svg>
  );
}

/**
 * Precision-crafted geometric lowercase "nero" wordmark inspired by the attached Astro logo.
 * Uniform stroke weight, crisp rounded "e" using an exact masked ring + open counter,
 * and tight optical kerning with "o" nestled neatly under the shoulder of "r".
 */
export function NeroAstroWordmark({
  className = 'h-7 w-auto',
  color = 'currentColor',
}: {
  className?: string;
  color?: string;
}) {
  const rawId = useId();
  const maskId = `nero-e-mask-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <svg
      viewBox="0 0 248 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="nero"
      role="img"
    >
      <defs>
        <mask id={maskId}>
          <rect x="84" y="10" width="66" height="66" fill="black" />
          {/* Outer circle of "e" (R=28, centered at 117,42 -> y: 14..70) */}
          <circle cx="117" cy="42" r="28" fill="white" />
          {/* Inner counter hole (r=14.2 -> clean 13.8 uniform wall) */}
          <circle cx="117" cy="42" r="14.2" fill="black" />
          {/* Lower-right open aperture below the crossbar */}
          <rect x="120" y="46.5" width="28" height="10" fill="black" />
          {/* Crisp horizontal crossbar */}
          <rect x="94" y="36" width="51" height="11" fill="white" />
        </mask>
      </defs>

      {/* Orbital dot echoing the Astro dot mark */}
      <circle cx="10.5" cy="60.5" r="9.5" fill={color} />

      {/* Geometric lowercase "n" (x: 27..81, y: 14..70) */}
      <path
        d="M34 70V41A20 20 0 0 1 74 41V70"
        stroke={color}
        strokeWidth="14"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />

      {/* Sculpted geometric lowercase "e" (x: 89..145, y: 14..70) */}
      <rect x="89" y="14" width="56" height="56" fill={color} mask={`url(#${maskId})`} />

      {/* Geometric lowercase "r" (x: 154..190, y: 14..70) */}
      <path
        d="M161 70V41A20 20 0 0 1 181 21H189"
        stroke={color}
        strokeWidth="14"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />

      {/* Tightly kerned geometric lowercase "o" nestled beside "r" (x: 185..241, y: 14..70) */}
      <circle
        cx="213"
        cy="42"
        r="21"
        stroke={color}
        strokeWidth="14"
      />
    </svg>
  );
}

export function NeroBrand({
  tone = 'light',
  size = 'sm',
  showTagline = false,
  showFullTitle = false,
  className = '',
}: NeroLogoProps) {
  const color = tone === 'light' ? '#F5F3EE' : '#0A0A0A';
  const muted = tone === 'light' ? 'text-neutral-400' : 'text-neutral-600';

  const dims =
    size === 'xl'
      ? { bird: 'w-14 h-12 sm:w-20 sm:h-16', word: 'h-12 sm:h-16 md:h-20' }
      : size === 'lg'
      ? { bird: 'w-10 h-8', word: 'h-9 sm:h-11' }
      : size === 'md'
      ? { bird: 'w-8 h-7', word: 'h-7' }
      : { bird: 'w-6 h-5', word: 'h-5' };

  return (
    <span className={`inline-flex flex-col items-center gap-1.5 ${className}`}>
      <span className="inline-flex items-center gap-2.5">
        <NeroBirdMark className={dims.bird} color={color} />
        <NeroAstroWordmark className={dims.word} color={color} />
      </span>
      {showFullTitle && (
        <span
          className={`text-xs sm:text-sm font-medium tracking-[0.14em] uppercase ${
            tone === 'light' ? 'text-[#F5F3EE]/85' : 'text-neutral-900'
          }`}
        >
          <span className="lowercase">nero</span> fashion and gaming company
        </span>
      )}
      {showTagline && (
        <span className={`text-[10px] sm:text-[11px] tracking-[0.18em] lowercase ${muted}`}>
          value in every detail
        </span>
      )}
    </span>
  );
}
