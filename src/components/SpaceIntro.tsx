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

const FULL_TITLE = 'nero fashion and gaming company';
const TAGLINE = 'value in every detail';

/**
 * Lightweight, snappy deep-space arrival sequence (~2.8s total)
 * tuned for fast cold loads inside mobile/Instagram in-app browsers.
 */
export function SpaceIntro({ onComplete }: SpaceIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [birdVisible, setBirdVisible] = useState(false);
  const [wordReveal, setWordReveal] = useState(false);
  const [textVisible, setTextVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  const finishIntro = useRef(onComplete);
  finishIntro.current = onComplete;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setBirdVisible(true);
      setWordReveal(true);
      setTextVisible(true);
      const t = window.setTimeout(() => finishIntro.current(), 450);
      return () => window.clearTimeout(t);
    }

    const timers: number[] = [];
    timers.push(window.setTimeout(() => setBirdVisible(true), 120));
    timers.push(window.setTimeout(() => setWordReveal(true), 520));
    timers.push(window.setTimeout(() => setTextVisible(true), 1050));
    timers.push(window.setTimeout(() => setExiting(true), 2350));
    timers.push(window.setTimeout(() => finishIntro.current(), 2850));

    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, []);

  // Lightweight 1x DPR starfield (stops immediately on exit)
  useEffect(() => {
    if (exiting) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const STAR_COUNT = isMobile ? 28 : 54;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let rafId = 0;

    const stars: Star[] = Array.from({ length: STAR_COUNT }, () => ({
      x: (Math.random() - 0.5) * width * 1.5,
      y: (Math.random() - 0.5) * height * 1.5,
      z: Math.random() * width || 1,
      pz: width,
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize, { passive: true });

    const startTime = performance.now();

    const draw = (now: number) => {
      const elapsed = now - startTime;
      const speed = Math.max(1.2, 3.6 - (elapsed / 2200) * 2.2);

      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;

      ctx.lineCap = 'round';
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.pz = s.z;
        s.z -= speed;
        if (s.z < 1) {
          s.z = width;
          s.pz = s.z;
          s.x = (Math.random() - 0.5) * width * 1.5;
          s.y = (Math.random() - 0.5) * height * 1.5;
        }

        const sx = (s.x / s.z) * cx + cx;
        const sy = (s.y / s.z) * cy + cy;
        const px = (s.x / s.pz) * cx + cx;
        const py = (s.y / s.pz) * cy + cy;

        const depth = Math.min(1, Math.max(0, 1 - s.z / width));
        ctx.strokeStyle =
          i % 8 === 0
            ? `rgba(186, 214, 255, ${(depth * 0.5).toFixed(2)})`
            : `rgba(245, 243, 238, ${(depth * 0.5).toFixed(2)})`;
        ctx.lineWidth = Math.max(0.7, depth * 1.8);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [exiting]);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-black flex items-center justify-center transition-opacity duration-500 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      onClick={onComplete}
      role="dialog"
      aria-label="nero arrival sequence"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      <div
        aria-hidden="true"
        className={`pointer-events-none absolute w-[360px] h-[360px] rounded-full bg-[radial-gradient(circle,rgba(245,243,238,0.08),transparent_70%)] transition-opacity duration-700 ${
          birdVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <div
          className={`transition-all duration-500 ease-out ${
            birdVisible
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-90 translate-y-2'
          }`}
        >
          <NeroBirdMark className="w-16 h-13 sm:w-20 sm:h-16 md:w-24 md:h-20" color="#F5F3EE" />
        </div>

        <div
          className="mt-4 overflow-hidden"
          style={{
            clipPath: wordReveal ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
            transition: 'clip-path 650ms cubic-bezier(0.25, 0.1, 0.25, 1)',
          }}
        >
          <NeroAstroWordmark className="h-12 sm:h-16 md:h-20 w-auto" color="#F5F3EE" />
        </div>

        <h1
          className={`mt-5 font-display text-xs sm:text-sm md:text-[15px] font-medium tracking-[0.22em] text-[#F5F3EE]/90 transition-opacity duration-500 ${
            textVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {FULL_TITLE}
        </h1>

        <p
          className={`mt-2 text-[10px] sm:text-[11px] tracking-[0.24em] text-neutral-400 transition-opacity duration-500 delay-150 ${
            textVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {TAGLINE}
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
