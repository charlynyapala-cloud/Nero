import { useEffect, useState, type KeyboardEvent } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { CurrencyCode, Product } from '../types/store';
import { formatPrice } from '../lib/catalog';
import { NeroAstroWordmark, NeroBirdMark } from './NeroBrand';
import { SafeImage } from './SafeImage';

interface FashionShowcaseProps {
  products: Product[];
  currency: CurrencyCode;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
  onSelectProduct: (product: Product) => void;
}

interface BackdropMood {
  bg: string;
  glow: string;
  floor: string;
}

const BACKDROP_MOODS: BackdropMood[] = [
  {
    bg: 'radial-gradient(circle at 52% 44%, #7d8084 0%, #595b5f 48%, #3c3e41 100%)',
    glow: 'radial-gradient(circle, rgba(255,255,255,0.22) 0%, transparent 66%)',
    floor: 'rgba(15, 16, 18, 0.48)',
  },
  {
    bg: 'radial-gradient(circle at 52% 44%, #c25b14 0%, #8f3a07 48%, #572004 100%)',
    glow: 'radial-gradient(circle, rgba(255,204,150,0.24) 0%, transparent 66%)',
    floor: 'rgba(28, 10, 2, 0.52)',
  },
  {
    bg: 'radial-gradient(circle at 52% 44%, #2f3136 0%, #17181b 52%, #0a0a0c 100%)',
    glow: 'radial-gradient(circle, rgba(245,243,238,0.16) 0%, transparent 66%)',
    floor: 'rgba(0, 0, 0, 0.65)',
  },
  {
    bg: 'radial-gradient(circle at 52% 44%, #a82032 0%, #741220 48%, #3f0811 100%)',
    glow: 'radial-gradient(circle, rgba(255,180,190,0.2) 0%, transparent 66%)',
    floor: 'rgba(26, 3, 7, 0.55)',
  },
];

function getGarmentCaption(product: Product): string {
  const sub = product.subcategory.toLowerCase();
  if (sub.includes('outer')) return 'Structured warmth, clean silhouette.';
  if (sub.includes('set') || sub.includes('editorial')) return 'Balanced drape, quiet confidence.';
  if (sub.includes('foot') || sub.includes('sneak')) return 'Sculpted cushioning, everyday poise.';
  return 'Value in every detail.';
}

function isPlayableVideo(url?: string | null): boolean {
  if (!url) return false;
  return url.startsWith('blob:') || /\.(mp4|webm|mov)(\?.*)?$/i.test(url);
}

/**
 * Full-bleed apparel detail showcase inspired by moody editorial color-shifting sliders.
 * Displays Nero branding, full garment description, live prices, interactive circular size
 * selectors, crisp centerpiece media (no static image spinning), and a next-piece preview.
 */
export function FashionShowcase({
  products,
  currency,
  onAddToCart,
  onSelectProduct,
}: FashionShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');
  const [transitionKey, setTransitionKey] = useState(0);

  const safeIndex = products.length > 0 ? activeIndex % products.length : 0;
  const product = products[safeIndex];
  const nextIndex = products.length > 1 ? (safeIndex + 1) % products.length : safeIndex;
  const nextProduct = products[nextIndex];

  useEffect(() => {
    if (!product) return;
    setSelectedSize(product.variants[0] ?? '');
    setActiveSide('front');
  }, [product]);

  if (!product) return null;

  const mood = BACKDROP_MOODS[safeIndex % BACKDROP_MOODS.length];
  const hasVideo = isPlayableVideo(product.videoUrl);
  const hasDistinctBack = Boolean(
    product.backImageUrl &&
      product.backImageUrl.trim() &&
      product.backImageUrl.trim() !== product.imageUrl.trim(),
  );
  const outOfStock = product.stock <= 0;
  const shownImage =
    activeSide === 'back' && hasDistinctBack && product.backImageUrl
      ? product.backImageUrl
      : product.imageUrl;

  const goTo = (index: number) => {
    if (products.length <= 1) return;
    const wrapped = (index + products.length) % products.length;
    setActiveIndex(wrapped);
    setTransitionKey((k) => k + 1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(safeIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(safeIndex + 1);
    }
  };

  const caption = getGarmentCaption(product);

  return (
    <section
      aria-label="Featured Nero clothing showcase"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="relative w-full overflow-hidden text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60 bg-[#17181b]"
    >
      {/* Smooth cross-fading mood gradient layers (compositor-only opacity transitions) */}
      {BACKDROP_MOODS.map((layer, idx) => (
        <div
          key={idx}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out ${
            idx === safeIndex % BACKDROP_MOODS.length ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ backgroundImage: layer.bg }}
        />
      ))}

      {/* Ambient radial studio highlight behind the garment */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full opacity-90"
        style={{ background: mood.glow }}
      />

      {/* Subtle top-to-bottom contrast wash for guaranteed AA text contrast across moods */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-black/25"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-10 pb-20 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-20 min-h-[560px] lg:min-h-[640px] flex flex-col justify-between">
        {/* Top editorial row: clean brand signature + slide counter */}
        <div className="flex items-center justify-between gap-4 pb-6 lg:pb-0">
          <div className="inline-flex items-center gap-2.5 text-white/95">
            <NeroBirdMark className="w-5 h-4" color="#FFFFFF" />
            <NeroAstroWordmark className="h-4 w-auto" color="#FFFFFF" />
            <span className="text-white/45 text-xs" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-medium text-white/85 whitespace-nowrap">
              {product.subcategory}
            </span>
          </div>

          <span className="text-xs font-mono text-white/75 tabular-nums whitespace-nowrap">
            {String(safeIndex + 1).padStart(2, '0')} / {String(products.length).padStart(2, '0')}
          </span>
        </div>

        {/* Main 3-column showcase layout mirroring the reference video */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center my-auto py-4">
          {/* LEFT: Arrows, Brand/Title, Detail Copy, Stock & Primary CTA */}
          <div
            key={`left-${transitionKey}`}
            className="lg:col-span-4 flex flex-col items-start gap-5 order-2 lg:order-1 showcase-enter"
          >
            {products.length > 1 && (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => goTo(safeIndex - 1)}
                  aria-label="Previous clothing piece"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/35 bg-white/10 text-white hover:bg-white hover:text-black transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(safeIndex + 1)}
                  aria-label="Next clothing piece"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/35 bg-white/10 text-white hover:bg-white hover:text-black transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="space-y-3">
              <p className="text-xs font-medium text-white/80">
                Nero <span aria-hidden="true">·</span> {product.condition}
                {!outOfStock ? (
                  <>
                    {' '}
                    <span aria-hidden="true">·</span>{' '}
                    <span className="tabular-nums">{product.stock} in stock</span>
                  </>
                ) : (
                  <>
                    {' '}
                    <span aria-hidden="true">·</span> Sold out
                  </>
                )}
              </p>

              <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-white leading-[1.06]">
                {product.title}
              </h2>

              <p className="text-sm leading-relaxed text-white/85 max-w-sm">
                {product.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onAddToCart(product, selectedSize, 1)}
                className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-white text-black text-xs font-semibold hover:bg-[#F5F3EE] transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <span>{outOfStock ? 'Sold out' : 'Get the look'}</span>
                {!outOfStock && (
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectProduct(product)}
                className="text-xs font-semibold text-white/90 underline underline-offset-4 hover:text-white transition-colors whitespace-nowrap py-2"
              >
                View full details
              </button>
            </div>
          </div>

          {/* CENTER: Large crisp garment visual with soft floor shadow & short detail caption */}
          <div
            key={`center-${transitionKey}`}
            className="lg:col-span-5 flex flex-col items-center justify-center order-1 lg:order-2 showcase-enter"
          >
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="group relative w-full max-w-[380px] aspect-[4/5] rounded-2xl overflow-hidden bg-black/25 shadow-[0_28px_70px_rgba(0,0,0,0.42)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label={`Inspect ${product.title} details`}
            >
              {hasVideo ? (
                <video
                  src={product.videoUrl ?? undefined}
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  className="w-full h-full object-contain bg-black pointer-events-none"
                />
              ) : (
                <SafeImage
                  src={shownImage}
                  alt={activeSide === 'back' ? `${product.title} back view` : product.title}
                  category={product.category}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              )}
            </button>

            {/* Soft elliptical floor shadow */}
            <div
              aria-hidden="true"
              className="w-52 h-5 -mt-2 rounded-full blur-md pointer-events-none"
              style={{ background: mood.floor }}
            />

            {!hasVideo && hasDistinctBack && (
              <div className="mt-2 flex items-center gap-2">
                {(['front', 'back'] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => setActiveSide(side)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors capitalize ${
                      activeSide === side
                        ? 'bg-white text-black'
                        : 'bg-black/30 text-white/85 border border-white/25 hover:bg-white/15'
                    }`}
                  >
                    {side}
                  </button>
                ))}
              </div>
            )}

            <p className="mt-4 text-center text-sm font-medium text-white/90 tracking-tight">
              {caption}
            </p>
          </div>

          {/* RIGHT: Prominent Price, Struck-Through Price, Circular Size Selector & Next-Piece Preview */}
          <div
            key={`right-${transitionKey}`}
            className="lg:col-span-3 flex flex-col items-start lg:items-end justify-between gap-8 order-3 showcase-enter lg:self-stretch lg:py-4"
          >
            <div className="flex flex-col items-start lg:items-end gap-5 w-full">
              <div className="lg:text-right">
                <p className="text-xs font-medium text-white/75 mb-1">Nero price</p>
                <div className="flex flex-col items-start lg:items-end">
                  <span className="font-mono text-3xl sm:text-4xl font-semibold text-white tabular-nums leading-none">
                    {formatPrice(product.price, currency)}
                  </span>
                  {product.compareAtPrice && product.compareAtPrice > product.price ? (
                    <span className="mt-1.5 font-mono text-base text-white/60 line-through tabular-nums">
                      {formatPrice(product.compareAtPrice, currency)}
                    </span>
                  ) : null}
                </div>
              </div>

              {product.variants.length > 0 && (
                <div className="flex flex-col items-start lg:items-end gap-2.5 w-full">
                  <span className="text-xs font-medium text-white/85">Choose your size</span>
                  <div className="flex flex-wrap lg:justify-end gap-2">
                    {product.variants.map((size) => {
                      const active = size === selectedSize;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          aria-pressed={active}
                          className={`min-w-[44px] h-11 px-3 rounded-full text-xs font-semibold tabular-nums transition-all ${
                            active
                              ? 'bg-white text-black shadow-lg scale-105'
                              : 'bg-white/10 text-white border border-white/30 hover:bg-white/20 hover:border-white/60'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="text-xs font-mono text-white/65 tabular-nums lg:text-right">
                Code: {product.sku}
              </p>
            </div>

            {/* Mini preview of next garment matching bottom-right corner of reference video */}
            {products.length > 1 && nextProduct && (
              <button
                type="button"
                onClick={() => goTo(nextIndex)}
                className="group flex items-center lg:flex-col lg:items-end gap-3 text-left lg:text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-xl"
                aria-label={`View next piece: ${nextProduct.title}`}
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-black/35 border border-white/25 shadow-lg transition-transform duration-300 group-hover:scale-105">
                  <SafeImage
                    src={nextProduct.imageUrl}
                    alt={nextProduct.title}
                    category={nextProduct.category}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-0.5 max-w-[160px]">
                  <p className="text-[11px] font-medium text-white/70">Next piece</p>
                  <p className="text-xs font-semibold text-white truncate">
                    {nextProduct.title}
                  </p>
                  <p className="text-xs font-mono text-white/80 tabular-nums">
                    {formatPrice(nextProduct.price, currency)}
                  </p>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
