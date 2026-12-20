import { useEffect, useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { CurrencyCode, Product, StoreSettings } from '../types/store';
import {
  buildProductInquiryMessage,
  buildWhatsAppUrl,
  formatPrice,
} from '../lib/catalog';
import { SafeImage } from './SafeImage';
import { Product360Viewer } from './Product360Viewer';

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

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] ?? '');
      setQuantity(1);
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
  const isFashion = product.category === 'fashion';
  const inquiry = buildProductInquiryMessage(product, selectedVariant, currency);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl grid grid-cols-1 md:grid-cols-2 border ${
          isFashion
            ? 'bg-[#F8F7F4] text-black border-black/10'
            : 'bg-[#060607] text-[#F5F3EE] border-white/10'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className={`absolute top-4 right-4 z-10 inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors ${
            isFashion
              ? 'bg-white/90 border-black/15 text-black hover:bg-black hover:text-white'
              : 'bg-black/80 border-white/15 text-neutral-300 hover:text-white'
          }`}
        >
          <X className="w-4 h-4" />
        </button>

        <div className={isFashion ? 'p-4 sm:p-6 bg-[#ECEAE4] flex items-center' : 'bg-black aspect-[4/3] md:aspect-auto md:min-h-[440px]'}>
          {isFashion ? (
            <Product360Viewer
              title={product.title}
              imageUrl={product.imageUrl}
              backImageUrl={product.backImageUrl}
              videoUrl={product.videoUrl}
              category={product.category}
              aspectClass="aspect-[4/4]"
              surface="light"
            />
          ) : (
            <SafeImage
              src={product.imageUrl}
              alt={product.title}
              category={product.category}
              className="h-full w-full object-cover"
            />
          )}
        </div>

        <div className="p-6 sm:p-8 flex flex-col gap-5">
          <div className={`flex flex-wrap items-center gap-2 text-xs ${isFashion ? 'text-neutral-500' : 'text-neutral-400'}`}>
            <span className={`font-semibold ${isFashion ? 'text-black' : 'text-[#F5F3EE]'}`}>Nero</span>
            <span aria-hidden="true">·</span>
            <span>{isFashion ? 'Fashion' : product.category === 'gaming' ? 'Gaming' : 'Accessories'}</span>
            <span aria-hidden="true">·</span>
            <span>{product.subcategory}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{product.sku}</span>
          </div>

          <div>
            <h2 id="pdp-title" className="text-2xl font-semibold leading-tight">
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
              <span className={`text-xs font-medium ${isFashion ? 'text-neutral-600' : 'text-neutral-400'}`}>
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
                      className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                        isFashion
                          ? active
                            ? 'bg-black border-black text-white'
                            : 'bg-white border-black/15 text-neutral-800 hover:border-black'
                          : active
                          ? 'bg-[#F5F3EE] border-[#F5F3EE] text-black'
                          : 'bg-white/[0.03] border-white/15 text-neutral-300 hover:border-white/35'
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
                className={`inline-flex items-center rounded-lg border ${
                  isFashion ? 'bg-white border-black/15' : 'bg-black border-white/15'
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
                className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
                  isFashion
                    ? 'bg-black hover:bg-neutral-800 text-white'
                    : 'bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black'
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
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/35 transition-colors whitespace-nowrap"
                style={{ color: isFashion ? '#107c39' : '#25D366' }}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Line 1
              </a>
              <a
                href={buildWhatsAppUrl(settings.whatsappNumberSecondary, inquiry)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/35 transition-colors whitespace-nowrap"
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
