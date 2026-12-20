import { Plus } from 'lucide-react';
import type { CurrencyCode, Product } from '../types/store';
import { formatPrice } from '../lib/catalog';
import { SafeImage } from './SafeImage';
import { Product360Viewer } from './Product360Viewer';

interface ProductCardProps {
  product: Product;
  currency: CurrencyCode;
  surface?: 'dark' | 'light';
  onSelect: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCard({
  product,
  currency,
  surface = 'dark',
  onSelect,
  onQuickAdd,
}: ProductCardProps) {
  const outOfStock = product.stock <= 0;
  const isLight = surface === 'light';
  const isFashion = product.category === 'fashion';

  return (
    <article
      className={`group flex flex-col rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 ${
        isLight
          ? 'bg-white border border-black/10 hover:border-black/25'
          : 'bg-[#060607] border border-white/[0.08] hover:border-white/25'
      }`}
    >
      {isFashion ? (
        <div onClick={() => onSelect(product)} className="w-full cursor-pointer">
          <Product360Viewer
            title={product.title}
            imageUrl={product.imageUrl}
            backImageUrl={product.backImageUrl}
            videoUrl={product.videoUrl}
            category={product.category}
            aspectClass="aspect-[4/3]"
            surface={isLight ? 'light' : 'dark'}
            compact
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="relative aspect-[4/3] w-full overflow-hidden bg-black text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F3EE]"
          aria-label={`View details for ${product.title}`}
        >
          <SafeImage
            src={product.imageUrl}
            alt={product.title}
            category={product.category}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>
      )}

      <div className="flex flex-1 flex-col p-5 gap-3">
        <div
          className={`flex items-center justify-between gap-2 text-xs ${
            isLight ? 'text-neutral-500' : 'text-neutral-400'
          }`}
        >
          <span className="truncate font-medium">
            <span className={isLight ? 'text-neutral-900 font-semibold' : 'text-[#F5F3EE] font-semibold'}>
              Nero
            </span>{' '}
            <span aria-hidden="true">·</span> {product.subcategory}
          </span>
          <span className="shrink-0 whitespace-nowrap opacity-80">
            {outOfStock ? 'Sold out' : `${product.condition}`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-left focus-visible:outline-none rounded space-y-1.5"
        >
          <h3
            className={`text-base font-semibold leading-snug line-clamp-2 transition-colors ${
              isLight
                ? 'text-neutral-900 group-hover:text-black'
                : 'text-[#F5F3EE] group-hover:text-white'
            }`}
          >
            {product.title}
          </h3>
          {product.description ? (
            <p
              className={`text-xs leading-relaxed line-clamp-2 ${
                isLight ? 'text-neutral-600' : 'text-neutral-400'
              }`}
            >
              {product.description}
            </p>
          ) : null}
        </button>

        {product.variants.length > 0 && (
          <p
            className={`text-[11px] leading-snug ${
              isLight ? 'text-neutral-500' : 'text-neutral-400'
            }`}
          >
            <span className="font-medium">
              {isFashion ? 'Sizes:' : 'Options:'}
            </span>{' '}
            {product.variants.join(' · ')}
            {!outOfStock && product.stock > 0 ? (
              <>
                {' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="tabular-nums">{product.stock} left</span>
              </>
            ) : null}
          </p>
        )}

        <div
          className={`mt-auto pt-3 border-t flex items-center justify-between gap-3 ${
            isLight ? 'border-black/[0.08]' : 'border-white/[0.06]'
          }`}
        >
          <div className="flex flex-col">
            <div className="flex items-baseline gap-2">
              <span
                className={`font-mono text-base font-semibold tabular-nums ${
                  isLight ? 'text-black' : 'text-[#F5F3EE]'
                }`}
              >
                {formatPrice(product.price, currency)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price ? (
                <span className="font-mono text-xs text-neutral-500 line-through tabular-nums">
                  {formatPrice(product.compareAtPrice, currency)}
                </span>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onQuickAdd(product)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
              isLight
                ? 'bg-black text-white hover:bg-neutral-800'
                : 'bg-white/[0.08] text-[#F5F3EE] hover:bg-[#F5F3EE] hover:text-black'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            {outOfStock ? 'Sold out' : 'Add to cart'}
          </button>
        </div>
      </div>
    </article>
  );
}
