import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Gamepad2 } from 'lucide-react';
import {
  FASHION_CRAFT_VIDEO,
  FASHION_TURNTABLE_VIDEO,
  GAMING_PS4_IMAGE,
  GAMING_PS5_IMAGE,
  GAMING_XBOX_IMAGE,
} from '../lib/catalog';
import { NeroAstroWordmark, NeroBrand } from './NeroBrand';

interface PortalLandingProps {
  autoScrollStart?: boolean;
  onSelectFashion: () => void;
  onSelectGaming: () => void;
}

function useRevealOnScroll<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

/**
 * Viewport-aware looping video: only attaches & plays when near the viewport,
 * and pauses when scrolled off-screen so mobile WebViews (like Instagram) never
 * decode 3 hardware video streams simultaneously.
 */
function LazyLoopVideo({
  src,
  className = '',
}: {
  src: string;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const isNear = entries.some((entry) => entry.isIntersecting);
        if (isNear) {
          setActivated(true);
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { rootMargin: '220px 0px', threshold: 0.01 },
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (activated && ref.current) {
      ref.current.play().catch(() => {});
    }
  }, [activated]);

  return (
    <video
      ref={ref}
      src={activated ? src : undefined}
      loop
      muted
      playsInline
      preload={activated ? 'metadata' : 'none'}
      className={className}
    />
  );
}

function smoothScrollToY(targetY: number, durationMs: number): Promise<void> {
  return new Promise((resolve) => {
    const startY = window.scrollY;
    const distance = targetY - startY;
    if (Math.abs(distance) < 2) {
      window.scrollTo(0, targetY);
      resolve();
      return;
    }
    const startTime = performance.now();
    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      window.scrollTo(0, startY + distance * easeInOutCubic(progress));
      if (progress < 1) {
        window.requestAnimationFrame(tick);
      } else {
        resolve();
      }
    };
    window.requestAnimationFrame(tick);
  });
}

function getElementScrollTop(id: string): number {
  const el = document.getElementById(id);
  if (!el) return window.scrollY;
  const headerOffset = 64;
  return Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerOffset);
}

/**
 * Museum showcase landing page optimized for smooth mobile & Instagram WebView scrolling.
 * Runs a cinematic auto-scroll tour on all devices while locking touch/pointer interaction
 * until the split portals come into view, then immediately restores full user control.
 */
export function PortalLanding({
  autoScrollStart = false,
  onSelectFashion,
  onSelectGaming,
}: PortalLandingProps) {
  const spotRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const pointerPosRef = useRef({ x: 0, y: 0 });
  const fashionBand = useRevealOnScroll<HTMLElement>();
  const gamingBand = useRevealOnScroll<HTMLElement>();
  const splitBand = useRevealOnScroll<HTMLElement>();
  const hasAutoScrolled = useRef(false);
  const [scrollLocked, setScrollLocked] = useState(false);

  // Smooth rAF auto-scroll journey on mobile & desktop; blocks touch/wheel/click until finished
  useEffect(() => {
    if (!autoScrollStart || hasAutoScrolled.current) return;
    hasAutoScrolled.current = true;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      window.scrollTo(0, getElementScrollTop('split-portals'));
      return;
    }

    let cancelled = false;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const blockEvent = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const blockKeys = (e: KeyboardEvent) => {
      const navKeys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
      if (navKeys.includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    setScrollLocked(true);
    window.addEventListener('touchstart', blockEvent, { passive: false, capture: true });
    window.addEventListener('touchmove', blockEvent, { passive: false, capture: true });
    window.addEventListener('wheel', blockEvent, { passive: false, capture: true });
    window.addEventListener('keydown', blockKeys, { capture: true });

    const unlock = () => {
      window.removeEventListener('touchstart', blockEvent, { capture: true });
      window.removeEventListener('touchmove', blockEvent, { capture: true });
      window.removeEventListener('wheel', blockEvent, { capture: true });
      window.removeEventListener('keydown', blockKeys, { capture: true });
      if (!cancelled) setScrollLocked(false);
    };

    // Safety fail-safe so touches are guaranteed to re-enable even if a mobile browser pauses timers
    const safetyTimer = window.setTimeout(unlock, 9500);
    timers.push(safetyTimer);

    const runTour = async () => {
      try {
        await wait(800);
        if (cancelled) return;
        await smoothScrollToY(getElementScrollTop('showcase-fashion'), 900);

        await wait(2000);
        if (cancelled) return;
        await smoothScrollToY(getElementScrollTop('showcase-gaming'), 900);

        await wait(1900);
        if (cancelled) return;
        await smoothScrollToY(getElementScrollTop('split-portals'), 950);
      } finally {
        window.clearTimeout(safetyTimer);
        unlock();
      }
    };

    void runTour();

    return () => {
      cancelled = true;
      for (const id of timers) window.clearTimeout(id);
      unlock();
    };
  }, [autoScrollStart]);

  // GPU-composited desktop cursor spotlight (zero React re-renders, disabled on mobile touch)
  useEffect(() => {
    const canHover =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    if (!canHover) return;

    const onMove = (e: PointerEvent) => {
      pointerPosRef.current.x = e.clientX;
      pointerPosRef.current.y = e.clientY;
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        if (!spotRef.current) return;
        const { x, y } = pointerPosRef.current;
        spotRef.current.style.transform = `translate3d(${x - 260}px, ${y - 260}px, 0)`;
        spotRef.current.style.opacity = '1';
      });
    };

    const onLeave = () => {
      if (spotRef.current) spotRef.current.style.opacity = '0.5';
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className="relative bg-black text-[#F5F3EE] overflow-hidden">
      {/* Transparent shield blocking touches, taps, and clicks until auto-scroll completes */}
      {scrollLocked && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[90] touch-none select-none bg-transparent"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        />
      )}

      {/* Desktop-only GPU-composited museum spotlight (no full-screen repaint on mobile WebViews) */}
      <div
        ref={spotRef}
        aria-hidden="true"
        className="hidden md:block pointer-events-none fixed top-0 left-0 z-10 w-[520px] h-[520px] rounded-full opacity-50 transition-opacity duration-500 will-change-transform"
        style={{
          transform: 'translate3d(calc(50vw - 260px), calc(35vh - 260px), 0)',
          background: 'radial-gradient(circle, rgba(245,243,238,0.095), transparent 65%)',
        }}
      />

      {/* STAGE 1: Opening quiet obsidian lockup */}
      <section className="relative min-h-[78vh] flex flex-col items-center justify-center px-6 py-20 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,rgba(245,243,238,0.08),transparent_68%)]"
        />

        <div className="relative z-20 flex flex-col items-center">
          <NeroBrand tone="light" size="xl" showFullTitle showTagline />
        </div>
      </section>

      {/* STAGE 2: FASHION — Top scroll band with moody gallery spotlight */}
      <section
        id="showcase-fashion"
        ref={fashionBand.ref}
        className="relative max-w-7xl mx-auto px-6 py-20 sm:py-32 border-t border-white/[0.06]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/3 w-[600px] h-[600px] rounded-full bg-[radial-gradient(circle,rgba(245,243,238,0.10),transparent_65%)]"
        />

        <div
          className={`relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center transition-[opacity,transform] duration-700 ease-out ${
            fashionBand.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
          }`}
        >
          <div className="lg:col-span-4 space-y-6">
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-neutral-400">
              01 · Fashion
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F5F3EE] leading-[1.04]">
              Beyond
              <br />
              the ordinary
            </h2>
            <p className="text-sm text-neutral-400 leading-relaxed max-w-sm">
              We believe fashion is more than appearance. It is identity, intention and the freedom to express who you are without explanation.
            </p>
            <button
              type="button"
              onClick={onSelectFashion}
              className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#F5F3EE] text-black text-xs font-semibold tracking-[0.1em] uppercase hover:bg-white transition-colors"
            >
              <span>Enter Fashion</span>
              <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>

          <div className="lg:col-span-8 grid grid-cols-12 gap-5 items-stretch">
            {/* Rotating sculptural bone hoodie showcase */}
            <div className="col-span-7 rounded-2xl overflow-hidden bg-black border border-white/[0.1] aspect-[4/5] shadow-[0_24px_70px_rgba(255,255,255,0.05)]">
              <LazyLoopVideo
                src={FASHION_TURNTABLE_VIDEO}
                className="w-full h-full object-contain pointer-events-none"
              />
            </div>

            {/* Clean fashion craft showcase video */}
            <div className="col-span-5 group relative rounded-2xl overflow-hidden bg-[#121213] border border-white/[0.08] aspect-[4/5] lg:aspect-auto">
              <LazyLoopVideo
                src={FASHION_CRAFT_VIDEO}
                className="w-full h-full object-cover pointer-events-none transition-transform duration-700 md:group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15"
              />
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 3: GAMING — Lower scroll band with dramatic low-key lighting + cobalt rim glow */}
      <section
        id="showcase-gaming"
        ref={gamingBand.ref}
        className="relative max-w-7xl mx-auto px-6 py-20 sm:py-32 border-t border-white/[0.06]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-10 w-[560px] h-[560px] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.14),transparent_68%)]"
        />

        <div
          className={`relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center transition-[opacity,transform] duration-700 ease-out ${
            gamingBand.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
          }`}
        >
          <div className="lg:col-span-7 order-2 lg:order-1 grid grid-cols-12 gap-4 items-end">
            <div className="col-span-7 rounded-2xl overflow-hidden bg-black border border-white/[0.1] aspect-[4/3] group">
              <img
                src={GAMING_PS4_IMAGE}
                alt="PS4 Pro console and DualShock 4 under blue studio light"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover opacity-90 group-hover:opacity-100 md:group-hover:scale-105 transition-all duration-700"
              />
            </div>
            <div className="col-span-5 flex flex-col gap-4">
              <div className="rounded-2xl overflow-hidden bg-black border border-white/[0.1] aspect-square group">
                <img
                  src={GAMING_XBOX_IMAGE}
                  alt="Dark Xbox controller with illuminated guide logo"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover opacity-85 group-hover:opacity-100 md:group-hover:scale-105 transition-all duration-700"
                />
              </div>
              <div className="rounded-2xl overflow-hidden bg-black border border-white/[0.1] aspect-[4/3] group">
                <img
                  src={GAMING_PS5_IMAGE}
                  alt="PS5 DualSense controller in low-key blue light"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover opacity-85 group-hover:opacity-100 md:group-hover:scale-105 transition-all duration-700"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 space-y-6">
            <p className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.22em] text-blue-300/80">
              <Gamepad2 className="w-3.5 h-3.5" />
              02 · Gaming
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F5F3EE] leading-[1.04]">
              Built in shadow.
              <br />
              Ready to play.
            </h2>
            <p className="text-sm text-neutral-400 leading-relaxed max-w-md">
              Gaming without limits. Discover consoles, explore accessories and experience premium gaming through flexible hiring services.
              <br />
              <span className="inline-block mt-2 text-neutral-300">
                Own the experience. Rent the moment
              </span>
            </p>
            <button
              type="button"
              onClick={onSelectGaming}
              className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full border border-white/25 text-[#F5F3EE] text-xs font-semibold tracking-[0.1em] uppercase hover:bg-[#F5F3EE] hover:text-black transition-colors"
            >
              <span>Enter Gaming</span>
              <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </section>

      {/* STAGE 4: SCREEN SPLIT INTO TWO — Fashion (Gallery White) | Gaming (Obsidian Dark) */}
      <section
        id="split-portals"
        ref={splitBand.ref}
        className="relative w-full border-t border-white/10"
      >
        <div
          className={`grid grid-cols-1 md:grid-cols-2 min-h-[82vh] transition-[opacity,transform] duration-700 ease-out ${
            splitBand.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          {/* Left Half: FASHION */}
          <button
            type="button"
            onClick={onSelectFashion}
            className="group relative flex flex-col justify-between p-8 sm:p-12 pb-20 sm:pb-20 text-left bg-[#F6F5F1] text-black overflow-hidden transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black"
          >
            <div className="relative z-10 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-neutral-500 flex items-center gap-1.5">
                  <NeroAstroWordmark className="h-2.5 w-auto" color="#737373" />
                  <span>Apparel</span>
                </p>
                <h2 className="mt-2 font-display text-5xl sm:text-6xl font-bold tracking-tight text-black leading-none">
                  Fashion
                </h2>
              </div>
              <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-black text-[#F5F3EE] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12 shrink-0">
                <ArrowUpRight className="w-5 h-5" />
              </span>
            </div>

            <div className="relative my-8 mx-auto w-full max-w-[360px] aspect-[4/4] rounded-2xl overflow-hidden bg-black shadow-2xl shadow-black/25">
              <LazyLoopVideo
                src={FASHION_TURNTABLE_VIDEO}
                className="w-full h-full object-contain pointer-events-none transition-transform duration-700 md:group-hover:scale-105"
              />
            </div>

            <p className="relative z-10 text-xs sm:text-sm text-neutral-600 max-w-xs">
              Outerwear, heavyweight knitwear, tailored sets &amp; everyday statement pieces.
            </p>
          </button>

          {/* Right Half: GAMING */}
          <button
            type="button"
            onClick={onSelectGaming}
            className="group relative flex flex-col justify-between p-8 sm:p-12 pb-20 sm:pb-20 text-left bg-[#050507] text-[#F5F3EE] overflow-hidden border-t md:border-t-0 md:border-l border-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-40 group-hover:opacity-80 transition-opacity duration-700 bg-[radial-gradient(circle_at_60%_55%,rgba(59,130,246,0.22),transparent_65%)]"
            />

            <div className="relative z-10 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-neutral-400">
                  Consoles · Hire · Repairs · Jailbreak
                </p>
                <h2 className="mt-2 font-display text-5xl sm:text-6xl font-bold tracking-tight text-[#F5F3EE] leading-none">
                  Gaming
                </h2>
              </div>
              <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#F5F3EE] text-black transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12 shrink-0">
                <ArrowUpRight className="w-5 h-5" />
              </span>
            </div>

            <div className="relative my-8 mx-auto w-full max-w-[360px] aspect-[4/4] rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl shadow-blue-950/30">
              <img
                src={GAMING_XBOX_IMAGE}
                alt="Dark glowing Xbox controller"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover pointer-events-none transition-transform duration-700 md:group-hover:scale-105"
              />
            </div>

            <p className="relative z-10 text-xs sm:text-sm text-neutral-400 max-w-xs">
              Buy consoles, book repairs, hire setups for events, or request jailbreaking &amp; games.
            </p>
          </button>
        </div>
      </section>
    </div>
  );
}
