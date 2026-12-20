import { useEffect, useMemo, useState, type PointerEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Grid2X2,
  MessageCircle,
  Minus,
  Pause,
  Play,
  Plus,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { CurrencyCode, Product, StoreSettings } from '../types/store';
import {
  buildProductInquiryMessage,
  buildWhatsAppUrl,
  formatPrice,
  getProductCoverImage,
} from '../lib/catalog';
import { SafeImage } from './SafeImage';
import { Product360Viewer } from './Product360Viewer';

interface FashionShowcaseProps {
  products: Product[];
  loading: boolean;
  error: string;
  currency: CurrencyCode;
  settings: StoreSettings;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
  onBackHome: () => void;
}

export function FashionShowcase({
  products,
  loading,
  error,
  currency,
  settings,
  searchQuery,
  onSearchChange,
  onAddToCart,
  onBackHome,
}: FashionShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');
  const [showVideo, setShowVideo] = useState(false);
  const [catalogModalOpen, setCatalogModalOpen] = useState(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const safeIndex = products.length > 0 ? Math.min(activeIndex, products.length - 1) : 0;
  const activeProduct = products[safeIndex] ?? null;

  useEffect(() => {
    if (!activeProduct) return;
    setSelectedVariant(activeProduct.variants[0] ?? '');
    setQuantity(1);
    setActiveSide('front');
    setShowVideo(false);
    setTilt({ rx: 0, ry: 0 });
  }, [activeProduct]);

  useEffect(() => {
    if (products.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (catalogModalOpen) return;
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % products.length);
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + products.length) % products.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [products.length, catalogModalOpen]);

  const thumbPreviewItems = useMemo(() => products.slice(0, 3), [products]);
  const overflowCount = Math.max(0, products.length - 3);

  if (error) {
    return (
      <section className="bg-[#F3F3F1] text-[#111111] min-h-[75vh] flex items-center justify-center px-6">
        <div className="max-w-lg w-full p-6 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-700 text-center">
          {error}
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="bg-[#F3F3F1] text-[#111111] min-h-[78vh] flex items-center justify-center px-6">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-3 space-y-3">
            <div className="h-3 w-24 bg-black/10 rounded animate-pulse" />
            <div className="h-10 w-56 bg-black/10 rounded animate-pulse" />
            <div className="h-12 w-48 bg-black/10 rounded animate-pulse" />
          </div>
          <div className="lg:col-span-6 aspect-[4/3] rounded-2xl bg-black/[0.04] animate-pulse" />
          <div className="lg:col-span-3 space-y-4">
            <div className="h-10 w-full bg-black/10 rounded animate-pulse" />
            <div className="h-10 w-full bg-black/10 rounded animate-pulse" />
            <div className="h-10 w-full bg-black/10 rounded animate-pulse" />
          </div>
        </div>
      </section>
    );
  }

  if (!activeProduct) {
    return (
      <section className="bg-[#F3F3F1] text-[#111111] min-h-[75vh] flex flex-col items-center justify-center px-6 py-16 text-center gap-5">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-neutral-500">Nero Fashion</p>
        <h1 className="font-display text-3xl font-bold text-[#111111]">
          {searchQuery ? 'No matching fashion items found' : 'No fashion pieces listed yet'}
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#111111] text-white"
            >
              Clear search
            </button>
          )}
          <button
            type="button"
            onClick={onBackHome}
            className="px-5 py-2.5 text-xs font-medium uppercase tracking-wider border border-black/20 text-[#111111] hover:bg-black/5"
          >
            Back to portals
          </button>
        </div>
      </section>
    );
  }

  const coverImage = getProductCoverImage(activeProduct);
  const hasBack = Boolean(
    activeProduct.backImageUrl &&
      activeProduct.backImageUrl.trim() &&
      activeProduct.backImageUrl.trim() !== coverImage,
  );
  const shownImage =
    activeSide === 'back' && hasBack && activeProduct.backImageUrl
      ? activeProduct.backImageUrl
      : coverImage;
  const hasVideo = Boolean(
    activeProduct.videoUrl &&
      (activeProduct.videoUrl.startsWith('blob:') ||
        /\.(mp4|webm|mov)(\?.*)?$/i.test(activeProduct.videoUrl)),
  );
  const outOfStock = activeProduct.stock <= 0;
  const sizeOptions =
    activeProduct.variants.length > 0 ? activeProduct.variants : ['One Size'];
  const inquiryMessage = buildProductInquiryMessage(
    activeProduct,
    selectedVariant,
    currency,
  );

  const handleStageMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    setTilt({
      rx: Number((-py * 8).toFixed(2)),
      ry: Number((px * 11).toFixed(2)),
    });
  };

  const handleStageLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const goPrev = () => {
    if (products.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + products.length) % products.length);
  };

  const goNext = () => {
    if (products.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % products.length);
  };

  const progressFraction = products.length > 0 ? ((safeIndex + 1) / products.length) * 100 : 100;

  return (
    <div className="bg-[#F3F3F1] text-[#111111] min-h-[calc(100vh-4rem)] flex flex-col justify-between">
      {/* Main 3-Column Kalli-Style Editorial Stage */}
      <section className="max-w-[1360px] w-full mx-auto px-6 sm:px-10 pt-8 pb-6 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* LEFT COLUMN: Subcategory, Bold Title, Concise Copy & Item Thumbnails */}
          <div className="lg:col-span-3 flex flex-col justify-between gap-6 order-2 lg:order-1">
            <div className="space-y-3">
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-neutral-500">
                {activeProduct.subcategory || 'Collection'} —
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111] leading-[1.06]">
                {activeProduct.title}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed line-clamp-3 max-w-xs">
                {activeProduct.description}
              </p>
            </div>

            {/* Bottom-left thumbnail switcher */}
            <div className="pt-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                {thumbPreviewItems.map((item, idx) => {
                  const thumbSrc = getProductCoverImage(item);
                  const isCurrent = item.id === activeProduct.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View ${item.title}`}
                      className={`w-14 h-14 rounded-lg bg-white p-1.5 overflow-hidden transition-all shrink-0 ${
                        isCurrent
                          ? 'ring-2 ring-[#111111] shadow-sm'
                          : 'border border-black/10 opacity-75 hover:opacity-100 hover:border-black/30'
                      }`}
                    >
                      <SafeImage
                        src={thumbSrc}
                        alt={item.title}
                        category={item.category}
                        tone="light"
                        className="w-full h-full object-contain"
                      />
                    </button>
                  );
                })}

                {overflowCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setCatalogModalOpen(true)}
                    className="w-14 h-14 rounded-lg bg-[#111111] text-white text-xs font-mono font-semibold flex items-center justify-center hover:bg-neutral-800 transition-colors shrink-0"
                    aria-label={`Browse all ${products.length} fashion items`}
                  >
                    +{overflowCount}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* CENTER HERO: Isolated Floating Shoe / Cutout Stage */}
          <div className="lg:col-span-6 order-1 lg:order-2 flex items-center justify-center">
            {showVideo && hasVideo ? (
              <div className="w-full max-w-xl rounded-2xl overflow-hidden bg-black border border-black/10 shadow-sm p-3">
                <Product360Viewer
                  title={activeProduct.title}
                  imageUrl={coverImage}
                  backImageUrl={activeProduct.backImageUrl}
                  videoUrl={activeProduct.videoUrl}
                  category={activeProduct.category}
                  aspectClass="aspect-[4/3]"
                  surface="dark"
                />
              </div>
            ) : (
              <div
                onPointerMove={handleStageMove}
                onPointerLeave={handleStageLeave}
                className="relative w-full aspect-[4/3] max-h-[450px] flex items-center justify-center select-none overflow-visible"
              >
                {shownImage && <div className="shoe-stage-shadow" aria-hidden="true" />}

                <div
                  key={`${activeProduct.id}-${activeSide}-${shownImage}`}
                  className="shoe-glide-in relative z-10 w-full h-full flex items-center justify-center px-4 sm:px-8"
                >
                  <div
                    className="w-full h-full flex items-center justify-center transition-transform duration-300 ease-out"
                    style={{
                      transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                    }}
                  >
                    <div className="shoe-stage-float w-full h-full flex items-center justify-center">
                      <SafeImage
                        src={shownImage}
                        alt={
                          activeSide === 'back'
                            ? `${activeProduct.title} back view`
                            : activeProduct.title
                        }
                        category={activeProduct.category}
                        tone="light"
                        className={`max-h-[340px] sm:max-h-[410px] w-auto max-w-full object-contain ${
                          shownImage
                            ? 'drop-shadow-[0_22px_28px_rgba(0,0,0,0.22)] mix-blend-multiply'
                            : 'w-64 h-64'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Size Circles, Stock, Price, Angle View & Inquiry */}
          <div className="lg:col-span-3 order-3 space-y-5">
            {/* Circular Size / Option Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-neutral-500">
                  Size
                </span>
                <span className="text-[11px] font-mono text-neutral-500">{activeProduct.sku}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {sizeOptions.map((variant) => {
                  const selected = variant === selectedVariant || sizeOptions.length === 1;
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`min-w-[2.5rem] h-10 px-2.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                        selected
                          ? 'bg-[#111111] text-white border border-[#111111] shadow-sm'
                          : 'bg-transparent text-[#111111] border border-black/15 hover:border-black'
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean Specs Rows matching reference */}
            <div className="divide-y divide-black/[0.08] border-t border-b border-black/[0.08]">
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-neutral-500">
                  Stock
                </span>
                <span className="text-xs font-medium text-[#111111]">
                  {outOfStock ? 'Sold out' : `${activeProduct.stock} · ${activeProduct.condition}`}
                </span>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-neutral-500">
                  Price
                </span>
                <div className="flex items-baseline gap-2">
                  {activeProduct.compareAtPrice &&
                    activeProduct.compareAtPrice > activeProduct.price && (
                      <span className="font-mono text-xs text-neutral-400 line-through tabular-nums">
                        {formatPrice(activeProduct.compareAtPrice, currency)}
                      </span>
                    )}
                  <span className="font-display text-lg font-bold text-[#111111] tabular-nums">
                    {formatPrice(activeProduct.price, currency)}
                  </span>
                </div>
              </div>

              {hasBack && (
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-neutral-500">
                    Angle
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowVideo(false);
                        setActiveSide('front');
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                        activeSide === 'front'
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'border-black/15 text-neutral-600 hover:border-black'
                      }`}
                    >
                      Front
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowVideo(false);
                        setActiveSide('back');
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                        activeSide === 'back'
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'border-black/15 text-neutral-600 hover:border-black'
                      }`}
                    >
                      Back
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <a
                href={buildWhatsAppUrl(settings.whatsappNumber, inquiryMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-[#107c39] transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#107c39]" />
                Ask on WhatsApp
              </a>

              <div className="inline-flex items-center border border-black/15 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-1.5 text-neutral-600 hover:text-black"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-7 text-center font-mono text-xs tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, activeProduct.stock), q + 1))
                  }
                  aria-label="Increase quantity"
                  className="p-1.5 text-neutral-600 hover:text-black"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM ACTION BAR: Play Video / Browse All · 01 ─── 0N · ADD TO CART */}
      <div className="max-w-[1360px] w-full mx-auto px-6 sm:px-10 py-6 border-t border-black/[0.06] flex flex-col sm:flex-row items-center justify-between gap-5">
        {/* Bottom-left triggers */}
        <div className="flex items-center gap-5">
          {hasVideo && (
            <button
              type="button"
              onClick={() => setShowVideo((v) => !v)}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#111111] hover:opacity-75 transition-opacity"
            >
              <span className="w-7 h-7 rounded-full border border-black/20 flex items-center justify-center bg-white">
                {showVideo ? (
                  <Pause className="w-3 h-3" />
                ) : (
                  <Play className="w-3 h-3 fill-current ml-0.5" />
                )}
              </span>
              <span>{showVideo ? 'Show Photo' : 'Play Video'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCatalogModalOpen(true)}
            className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 hover:text-[#111111] transition-colors"
          >
            <Grid2X2 className="w-3.5 h-3.5" />
            <span>Browse all ({products.length})</span>
          </button>
        </div>

        {/* Center editorial pagination track */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={goPrev}
            disabled={products.length <= 1}
            aria-label="Previous fashion item"
            className="p-1.5 text-neutral-700 hover:text-black disabled:opacity-30 transition-opacity"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <span className="font-mono text-xs font-semibold tabular-nums text-[#111111]">
            {String(safeIndex + 1).padStart(2, '0')}
          </span>

          <div className="w-24 sm:w-32 h-[1.5px] bg-black/15 relative overflow-hidden rounded-full">
            <div
              className="absolute inset-y-0 left-0 bg-[#111111] transition-all duration-300"
              style={{ width: `${progressFraction}%` }}
            />
          </div>

          <span className="font-mono text-xs text-neutral-400 tabular-nums">
            {String(products.length).padStart(2, '0')}
          </span>

          <button
            type="button"
            onClick={goNext}
            disabled={products.length <= 1}
            aria-label="Next fashion item"
            className="p-1.5 text-neutral-700 hover:text-black disabled:opacity-30 transition-opacity"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right sharp rectangular ADD TO CART CTA */}
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => onAddToCart(activeProduct, selectedVariant, quantity)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-[#111111] hover:bg-neutral-800 text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          {outOfStock ? 'Sold Out' : 'Add to Cart'}
        </button>
      </div>

      {/* Browse All / Search Drawer Overlay */}
      {catalogModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="All fashion pieces"
          onClick={() => setCatalogModalOpen(false)}
        >
          <div
            className="w-full max-w-5xl max-h-[88vh] overflow-y-auto bg-[#F3F3F1] text-[#111111] rounded-2xl border border-black/10 p-6 sm:p-8 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/10">
              <div>
                <h2 className="font-display text-2xl font-bold">All Fashion Pieces</h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Select any item to view it on the showcase stage.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Filter collection..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-black/15 rounded-lg text-[#111111] placeholder-neutral-400 focus:outline-none focus:border-black"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setCatalogModalOpen(false)}
                  aria-label="Close collection browser"
                  className="p-2 rounded-full border border-black/15 bg-white hover:bg-black hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {products.map((item, idx) => {
                const thumb = getProductCoverImage(item);
                const selected = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setCatalogModalOpen(false);
                    }}
                    className={`group text-left bg-white rounded-xl p-4 border transition-all flex flex-col gap-3 ${
                      selected
                        ? 'border-black ring-1 ring-black'
                        : 'border-black/10 hover:border-black/35'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full bg-[#F8F8F6] rounded-lg flex items-center justify-center p-4 overflow-hidden">
                      <SafeImage
                        src={thumb}
                        alt={item.title}
                        category={item.category}
                        tone="light"
                        className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300 mix-blend-multiply"
                      />
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-sm text-[#111111] line-clamp-1">
                        {item.title}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#111111] shrink-0">
                        {formatPrice(item.price, currency)}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
                      {item.subcategory}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
