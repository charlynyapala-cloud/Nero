import { useEffect, useState } from 'react';
import { MessageCircle, Minus, Play, Plus, ShoppingBag, X } from 'lucide-react';
import type { CurrencyCode, Product, StoreSettings } from '../types/store';
import {
  buildProductInquiryMessage,
  buildWhatsAppUrl,
  formatPrice,
  getProductCoverImage,
} from '../lib/catalog';
import { SafeImage } from './SafeImage';

interface ProductDetailModalProps {
  product: Product | null;
  currency: CurrencyCode;
  settings: StoreSettings;
  onClose: () => void;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  currency,
  settings,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeSide, setActiveSide] = useState<'front' | 'back' | 'video'>('front');

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] ?? '');
      setQuantity(1);
      setActiveSide('front');
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;
  const isFashion = product.category === 'fashion' || product.category === 'accessories';
  const coverImageUrl = getProductCoverImage(product);
  const hasBack = Boolean(
    product.backImageUrl &&
      product.backImageUrl.trim() &&
      product.backImageUrl.trim() !== coverImageUrl,
  );
  const hasVideo = Boolean(
    product.videoUrl &&
      (product.videoUrl.startsWith('blob:') ||
        /\.(mp4|webm|mov)(\?.*)?$/i.test(product.videoUrl)),
  );
  const shownImage =
    activeSide === 'back' && hasBack && product.backImageUrl
      ? product.backImageUrl
      : coverImageUrl;
  const inquiry = buildProductInquiryMessage(product, selectedVariant, currency);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-4xl max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 border ${
          isFashion
            ? 'bg-[#EAE9E4] text-[#0D0D0E] border-black/15 rounded-none'
            : 'bg-[#060607] text-[#F5F3EE] border-white/10 rounded-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className={`absolute top-4 right-4 z-10 inline-flex items-center justify-center w-9 h-9 border transition-colors ${
            isFashion
              ? 'bg-white border-black/15 text-black hover:bg-black hover:text-white rounded-none'
              : 'bg-black/80 border-white/15 text-neutral-300 hover:text-white rounded-full'
          }`}
        >
          <X className="w-4 h-4" />
        </button>

        <div
          className={`flex flex-col justify-between p-5 sm:p-6 ${
            isFashion ? 'bg-white border-b md:border-b-0 md:border-r border-black/10' : 'bg-black'
          }`}
        >
          <div className="aspect-[4/4] w-full flex items-center justify-center overflow-hidden">
            {activeSide === 'video' && hasVideo ? (
              <video
                src={product.videoUrl ?? undefined}
                controls
                playsInline
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <SafeImage
                src={shownImage}
                alt={activeSide === 'back' ? `${product.title} back` : product.title}
                category={product.category}
                tone={isFashion ? 'light' : 'dark'}
                className="h-full w-full object-contain"
              />
            )}
          </div>

          {(hasBack || hasVideo) && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSide('front')}
                className={`px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                  activeSide === 'front'
                    ? isFashion
                      ? 'bg-[#0D0D0E] border-[#0D0D0E] text-white'
                      : 'bg-[#F5F3EE] border-[#F5F3EE] text-black'
                    : isFashion
                    ? 'bg-white border-black/20 text-neutral-700 hover:border-black'
                    : 'bg-black border-white/15 text-neutral-300 hover:border-white/40'
                }`}
              >
                Front
              </button>
              {hasBack && (
                <button
                  type="button"
                  onClick={() => setActiveSide('back')}
                  className={`px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                    activeSide === 'back'
                      ? isFashion
                        ? 'bg-[#0D0D0E] border-[#0D0D0E] text-white'
                        : 'bg-[#F5F3EE] border-[#F5F3EE] text-black'
                      : isFashion
                      ? 'bg-white border-black/20 text-neutral-700 hover:border-black'
                      : 'bg-black border-white/15 text-neutral-300 hover:border-white/40'
                  }`}
                >
                  Back
                </button>
              )}
              {hasVideo && (
                <button
                  type="button"
                  onClick={() => setActiveSide('video')}
                  className={`inline-flex items-center gap-1 px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                    activeSide === 'video'
                      ? isFashion
                        ? 'bg-[#0D0D0E] border-[#0D0D0E] text-white'
                        : 'bg-[#F5F3EE] border-[#F5F3EE] text-black'
                      : isFashion
                      ? 'bg-white border-black/20 text-neutral-700 hover:border-black'
                      : 'bg-black border-white/15 text-neutral-300 hover:border-white/40'
                  }`}
                >
                  <Play className="w-3 h-3" />
                  Video
                </button>
              )}
            </div>
          )}
        </div>

        <div className="p-6 sm:p-8 flex flex-col gap-5">
          <div
            className={`flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider ${
              isFashion ? 'text-neutral-600' : 'text-neutral-400'
            }`}
          >
            <span>{isFashion ? 'Fashion' : 'Gaming'}</span>
            <span aria-hidden="true">·</span>
            <span>{product.subcategory}</span>
            <span aria-hidden="true">·</span>
            <span>{product.sku}</span>
          </div>

          <div>
            <h2 id="pdp-title" className="text-2xl font-bold leading-tight">
              {product.title}
            </h2>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="font-mono text-2xl font-semibold tabular-nums">
                {formatPrice(product.price, currency)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price ? (
                <span className="font-mono text-sm text-neutral-500 line-through tabular-nums">
                  {formatPrice(product.compareAtPrice, currency)}
                </span>
              ) : null}
            </div>
            <p className={`mt-1.5 text-xs ${isFashion ? 'text-neutral-600' : 'text-neutral-400'}`}>
              {outOfStock ? 'Currently out of stock' : `${product.stock} in stock · ${product.condition}`}
            </p>
          </div>

          <p className={`text-sm leading-relaxed ${isFashion ? 'text-neutral-700' : 'text-neutral-300'}`}>
            {product.description}
          </p>

          {product.variants.length > 0 && (
            <div className="flex flex-col gap-2">
              <span
                className={`text-[11px] font-mono uppercase tracking-wider ${
                  isFashion ? 'text-neutral-600' : 'text-neutral-400'
                }`}
              >
                Select option
              </span>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const active = variant === selectedVariant;
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        isFashion
                          ? active
                            ? 'bg-[#0D0D0E] border-[#0D0D0E] text-white rounded-none'
                            : 'bg-white border-black/20 text-neutral-800 hover:border-black rounded-none'
                          : active
                          ? 'bg-[#F5F3EE] border-[#F5F3EE] text-black rounded-lg'
                          : 'bg-white/[0.03] border-white/15 text-neutral-300 hover:border-white/35 rounded-lg'
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div
            className={`mt-auto pt-4 border-t flex flex-col gap-3 ${
              isFashion ? 'border-black/10' : 'border-white/10'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`inline-flex items-center border ${
                  isFashion ? 'bg-white border-black/20 rounded-none' : 'bg-black border-white/15 rounded-lg'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2.5 opacity-80 hover:opacity-100"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-9 text-center font-mono text-sm tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="p-2.5 opacity-80 hover:opacity-100"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onAddToCart(product, selectedVariant, quantity);
                  onClose();
                }}
                className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
                  isFashion
                    ? 'bg-[#0D0D0E] hover:bg-neutral-800 text-white rounded-none'
                    : 'bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black rounded-lg'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                {outOfStock ? 'Out of stock' : 'Add to cart'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href={buildWhatsAppUrl(settings.whatsappNumber, inquiry)}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/35 transition-colors whitespace-nowrap ${
                  isFashion ? 'rounded-none' : 'rounded-lg'
                }`}
                style={{ color: isFashion ? '#107c39' : '#25D366' }}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Line 1
              </a>
              <a
                href={buildWhatsAppUrl(settings.whatsappNumberSecondary, inquiry)}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/35 transition-colors whitespace-nowrap ${
                  isFashion ? 'rounded-none' : 'rounded-lg'
                }`}
                style={{ color: isFashion ? '#107c39' : '#25D366' }}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Line 2
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
