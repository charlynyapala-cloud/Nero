import { useEffect, useRef, useState } from 'react';
import { NeroAstroWordmark, NeroBirdMark } from './NeroBrand';

interface SpaceIntroProps {
  onComplete: () => void;
}

interface Star {
  x: number;
  y: number;
  z: number;
  pz: number;
}

const FULL_TITLE = 'Nero fashion and gaming company';
const TAGLINE = 'value in every detail';

/**
 * Calm, unhurried deep-space arrival sequence:
 * 1. Sparse, slow drifting starfield.
 * 2. Bird emblem materializes alone first.
 * 3. "nero" Astro-style wordmark wipes in slowly from left to right.
 * 4. "Nero fashion and gaming company" types out slowly character-by-character.
 * 5. Small "value in every detail" types out softly last.
 */
export function SpaceIntro({ onComplete }: SpaceIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [birdVisible, setBirdVisible] = useState(false);
  const [wordReveal, setWordReveal] = useState(false);
  const [typedTitle, setTypedTitle] = useState('');
  const [typedTagline, setTypedTagline] = useState('');
  const [activeCaret, setActiveCaret] = useState<'none' | 'title' | 'tagline'>('none');
  const [exiting, setExiting] = useState(false);

  // Slow sequential choreography
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setBirdVisible(true);
      setWordReveal(true);
      setTypedTitle(FULL_TITLE);
      setTypedTagline(TAGLINE);
      const t = window.setTimeout(onComplete, 900);
      return () => window.clearTimeout(t);
    }

    const timers: number[] = [];

    // Stage 1: Bird logo appears slowly on its own
    timers.push(window.setTimeout(() => setBirdVisible(true), 350));

    // Stage 2: "nero" wordmark slowly draws/reveals left-to-right
    timers.push(window.setTimeout(() => setWordReveal(true), 1750));

    // Stage 3: Full company name types slowly letter-by-letter
    const titleStart = 3250;
    const titleStep = 62;
    timers.push(window.setTimeout(() => setActiveCaret('title'), titleStart));
    for (let i = 1; i <= FULL_TITLE.length; i++) {
      timers.push(
        window.setTimeout(() => {
          setTypedTitle(FULL_TITLE.slice(0, i));
        }, titleStart + i * titleStep),
      );
    }

    // Stage 4: Small tagline types softly
    const taglineStart = titleStart + FULL_TITLE.length * titleStep + 420;
    const taglineStep = 55;
    timers.push(window.setTimeout(() => setActiveCaret('tagline'), taglineStart));
    for (let i = 1; i <= TAGLINE.length; i++) {
      timers.push(
        window.setTimeout(() => {
          setTypedTagline(TAGLINE.slice(0, i));
        }, taglineStart + i * taglineStep),
      );
    }

    // Stage 5: Gentle dwell, then dissolve into the spotlight landing showcase
    const holdEnd = taglineStart + TAGLINE.length * taglineStep + 1100;
    timers.push(
      window.setTimeout(() => {
        setActiveCaret('none');
        setExiting(true);
      }, holdEnd),
    );
    timers.push(window.setTimeout(onComplete, holdEnd + 850));

    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, [onComplete]);

  // Sparse, calm spaceship starfield
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let rafId = 0;

    // Deliberately fewer stars for an airy, calm space arrival
    const STAR_COUNT = 72;
    const stars: Star[] = Array.from({ length: STAR_COUNT }, () => ({
      x: (Math.random() - 0.5) * width * 1.6,
      y: (Math.random() - 0.5) * height * 1.6,
      z: Math.random() * width,
      pz: width,
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const startTime = performance.now();

    const draw = (now: number) => {
      const elapsed = now - startTime;
      // Gentle slow drift decelerating smoothly into orbit
      const speed = Math.max(0.75, 2.8 - (elapsed / 4200) * 1.9);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.pz = s.z;
        s.z -= speed;
        if (s.z < 1) {
          s.z = width;
          s.pz = s.z;
          s.x = (Math.random() - 0.5) * width * 1.6;
          s.y = (Math.random() - 0.5) * height * 1.6;
        }

        const sx = (s.x / s.z) * cx + cx;
        const sy = (s.y / s.z) * cy + cy;
        const px = (s.x / s.pz) * cx + cx;
        const py = (s.y / s.pz) * cy + cy;

        const depth = Math.min(1, Math.max(0, 1 - s.z / width));
        const radius = Math.max(0.55, depth * 1.75);

        ctx.strokeStyle =
          i % 9 === 0
            ? `rgba(186, 214, 255, ${depth * 0.55})`
            : `rgba(245, 243, 238, ${depth * 0.55})`;
        ctx.lineWidth = radius;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-black flex items-center justify-center transition-opacity duration-700 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      onClick={onComplete}
      role="dialog"
      aria-label="Nero arrival sequence"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Subtle ambient spotlight behind the emblem */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute w-[420px] h-[420px] rounded-full bg-[radial-gradient(circle,rgba(245,243,238,0.08),transparent_70%)] transition-opacity duration-[1600ms] ${
          birdVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div className="relative z-10 flex flex-col items-center text-center px-6">
        {/* Stage 1: Bird emblem rises slowly first */}
        <div
          className={`transition-all duration-[1400ms] ease-out ${
            birdVisible
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-90 translate-y-3'
          }`}
        >
          <NeroBirdMark className="w-16 h-13 sm:w-20 sm:h-16 md:w-24 md:h-20" color="#F5F3EE" />
        </div>

        {/* Stage 2: "nero" wordmark slowly wipes/types left to right */}
        <div
          className="mt-4 overflow-hidden"
          style={{
            clipPath: wordReveal ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
            transition: 'clip-path 1450ms cubic-bezier(0.25, 0.1, 0.25, 1)',
          }}
        >
          <NeroAstroWordmark className="h-12 sm:h-16 md:h-20 w-auto" color="#F5F3EE" />
        </div>

        {/* Stage 3: Full title typed slowly */}
        <h1 className="mt-5 min-h-[1.5rem] font-display text-xs sm:text-sm md:text-[15px] font-medium tracking-[0.22em] uppercase text-[#F5F3EE]/90">
          {typedTitle}
          {activeCaret === 'title' && (
            <span className="inline-block w-[1.5px] h-3.5 bg-[#F5F3EE] ml-1 align-middle typing-caret" />
          )}
        </h1>

        {/* Stage 4: Small tagline typed softly last */}
        <p className="mt-2 min-h-[1.1rem] text-[10px] sm:text-[11px] tracking-[0.24em] text-neutral-400">
          {typedTagline}
          {activeCaret === 'tagline' && (
            <span className="inline-block w-[1px] h-3 bg-neutral-300 ml-1 align-middle typing-caret" />
          )}
        </p>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onComplete();
        }}
        className="absolute bottom-6 right-6 z-20 px-4 py-2 text-[11px] tracking-[0.16em] uppercase text-neutral-400 hover:text-[#F5F3EE] border border-white/15 rounded-full transition-colors"
      >
        Enter
      </button>
    </div>
  );
}
