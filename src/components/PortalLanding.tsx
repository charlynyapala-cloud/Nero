import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight, Gamepad2 } from 'lucide-react';
import {
  FASHION_MANNEQUIN_IMAGE,
  FASHION_TURNTABLE_VIDEO,
  GAMING_PS4_IMAGE,
  GAMING_PS5_IMAGE,
  GAMING_XBOX_IMAGE,
} from '../lib/catalog';
import { NeroBrand } from './NeroBrand';

interface PortalLandingProps {
  autoScrollStart?: boolean;
  fashionStartingPrice?: string;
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
        }
      },
      { threshold: 0.14 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

/**
 * Scroll-driven museum showcase that gently auto-scrolls itself from the opening Nero mark
 * past the Fashion & Gaming spotlight scenes until settling smoothly on the 50/50 split screen.
 * Immediately yields if the visitor scrolls or interacts manually.
 */
export function PortalLanding({
  autoScrollStart = false,
  fashionStartingPrice,
  onSelectFashion,
  onSelectGaming,
}: PortalLandingProps) {
  const [spot, setSpot] = useState({ x: 50, y: 38, active: false });
  const fashionBand = useRevealOnScroll<HTMLElement>();
  const gamingBand = useRevealOnScroll<HTMLElement>();
  const splitBand = useRevealOnScroll<HTMLElement>();
  const hasAutoScrolled = useRef(false);

  // Smooth auto-scroll journey to the split screen
  useEffect(() => {
    if (!autoScrollStart || hasAutoScrolled.current) return;
    hasAutoScrolled.current = true;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      document.getElementById('split-portals')?.scrollIntoView({ behavior: 'auto' });
      return;
    }

    let cancelled = false;
    const timers: number[] = [];

    const cancelAutoScroll = () => {
      cancelled = true;
      for (const id of timers) window.clearTimeout(id);
    };

    window.addEventListener('wheel', cancelAutoScroll, { passive: true, once: true });
    window.addEventListener('touchstart', cancelAutoScroll, { passive: true, once: true });
    window.addEventListener('keydown', cancelAutoScroll, { once: true });

    const scrollToId = (id: string) => {
      if (cancelled) return;
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    timers.push(window.setTimeout(() => scrollToId('showcase-fashion'), 900));
    timers.push(window.setTimeout(() => scrollToId('showcase-gaming'), 3200));
    timers.push(window.setTimeout(() => scrollToId('split-portals'), 5500));

    return () => {
      cancelled = true;
      for (const id of timers) window.clearTimeout(id);
      window.removeEventListener('wheel', cancelAutoScroll);
      window.removeEventListener('touchstart', cancelAutoScroll);
      window.removeEventListener('keydown', cancelAutoScroll);
    };
  }, [autoScrollStart]);

  const handlePointerMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpot({ x, y, active: true });
  };

  return (
    <div
      className="relative bg-black text-[#F5F3EE] overflow-hidden"
      onMouseMove={handlePointerMove}
      onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
    >
      {/* Dynamic museum radial spotlight following cursor smoothly across the dark gallery */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-700"
        style={{
          opacity: spot.active ? 1 : 0.65,
          background: `radial-gradient(520px circle at ${spot.x}% ${spot.y}%, rgba(245,243,238,0.095), transparent 65%)`,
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
        className="relative max-w-7xl mx-auto px-6 py-24 sm:py-32 border-t border-white/[0.06]"
      >
        {/* Warm sculptural top light */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/3 w-[600px] h-[600px] rounded-full bg-[radial-gradient(circle,rgba(245,243,238,0.12),transparent_65%)]"
        />

        <div
          className={`relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center transition-all duration-[1100ms] ease-out ${
            fashionBand.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="lg:col-span-4 space-y-6">
            <p className="text-xs font-medium text-neutral-400">
              Nero <span aria-hidden="true">·</span> Fashion
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F5F3EE] leading-[1.04]">
              Tailored silhouette.
              <br />
              Quiet confidence.
            </h2>
            <p className="text-sm text-neutral-400 leading-relaxed max-w-sm">
              Structured outerwear, heavyweight knits, crisp shirting, and modern streetwear crafted with clean lines and lasting detail.
            </p>
            {fashionStartingPrice ? (
              <p className="text-xs font-mono text-[#F5F3EE]/90 tabular-nums">
                Pieces from {fashionStartingPrice}
              </p>
            ) : null}
            <button
              type="button"
              onClick={onSelectFashion}
              className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#F5F3EE] text-black text-xs font-semibold hover:bg-white transition-colors"
            >
              <span>Enter Fashion</span>
              <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>

          <div className="lg:col-span-8 grid grid-cols-12 gap-5 items-stretch">
            {/* Rotating sculptural bone hoodie showcase */}
            <div className="col-span-7 rounded-2xl overflow-hidden bg-black border border-white/[0.1] aspect-[4/5] shadow-[0_30px_90px_rgba(255,255,255,0.06)]">
              <video
                src={FASHION_TURNTABLE_VIDEO}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                className="w-full h-full object-contain pointer-events-none"
              />
            </div>

            {/* Single crisp full-height chrome mannequin plate */}
            <div className="col-span-5 group relative rounded-2xl overflow-hidden bg-[#121213] border border-white/[0.08] aspect-[4/5] lg:aspect-auto">
              <img
                src={FASHION_MANNEQUIN_IMAGE}
                alt="Chrome mannequin in knit sweater and wide pleated trousers"
                className="w-full h-full object-cover opacity-85 grayscale-[15%] group-hover:opacity-100 group-hover:grayscale-0 group-hover:scale-105 transition-all duration-700"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20"
              />
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 3: GAMING — Lower scroll band with dramatic low-key lighting + cobalt rim glow */}
      <section
        id="showcase-gaming"
        ref={gamingBand.ref}
        className="relative max-w-7xl mx-auto px-6 py-24 sm:py-32 border-t border-white/[0.06]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-10 w-[560px] h-[560px] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.16),transparent_68%)]"
        />

        <div
          className={`relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center transition-all duration-[1100ms] ease-out ${
            gamingBand.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="lg:col-span-7 order-2 lg:order-1 grid grid-cols-12 gap-4 items-end">
            <div className="col-span-7 rounded-2xl overflow-hidden bg-black border border-white/[0.1] aspect-[4/3] group">
              <img
                src={GAMING_PS4_IMAGE}
                alt="PS4 Pro console and DualShock 4 under blue studio light"
                className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
              />
            </div>
            <div className="col-span-5 flex flex-col gap-4">
              <div className="rounded-2xl overflow-hidden bg-black border border-white/[0.1] aspect-square group">
                <img
                  src={GAMING_XBOX_IMAGE}
                  alt="Dark Xbox controller with illuminated guide logo"
                  className="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
                />
              </div>
              <div className="rounded-2xl overflow-hidden bg-black border border-white/[0.1] aspect-[4/3] group">
                <img
                  src={GAMING_PS5_IMAGE}
                  alt="PS5 DualSense controller in low-key blue light"
                  className="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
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
              Consoles for sale, 24-hour event hiring, expert repairs (describe your fault directly), jailbreaking, and game installations.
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
          className={`grid grid-cols-1 md:grid-cols-2 min-h-[82vh] transition-all duration-[1100ms] ease-out ${
            splitBand.visible ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.98]'
          }`}
        >
          {/* Left Half: FASHION */}
          <button
            type="button"
            onClick={onSelectFashion}
            className="group relative flex flex-col justify-between p-8 sm:p-12 text-left bg-[#F6F5F1] text-black overflow-hidden transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black"
          >
            <div className="relative z-10 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-neutral-500">
                  Nero Apparel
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
              <video
                src={FASHION_TURNTABLE_VIDEO}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                className="w-full h-full object-contain pointer-events-none transition-transform duration-700 group-hover:scale-105"
              />
            </div>

            <div className="relative z-10 flex items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-neutral-600 max-w-xs">
                Outerwear, heavyweight knitwear, tailored sets &amp; everyday statement pieces.
              </p>
              {fashionStartingPrice ? (
                <span className="text-xs font-mono font-semibold text-black tabular-nums whitespace-nowrap shrink-0">
                  From {fashionStartingPrice}
                </span>
              ) : null}
            </div>
          </button>

          {/* Right Half: GAMING */}
          <button
            type="button"
            onClick={onSelectGaming}
            className="group relative flex flex-col justify-between p-8 sm:p-12 text-left bg-[#050507] text-[#F5F3EE] overflow-hidden border-t md:border-t-0 md:border-l border-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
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
                className="w-full h-full object-cover pointer-events-none transition-transform duration-700 group-hover:scale-105"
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
