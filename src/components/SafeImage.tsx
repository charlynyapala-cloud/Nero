import { useEffect, useState } from 'react';
import { Gamepad2, Package, Shirt } from 'lucide-react';
import type { ProductCategory } from '../types/store';

interface SafeImageProps {
  src: string;
  alt: string;
  category?: ProductCategory;
  className?: string;
}

export function SafeImage({ src, alt, category, className = '' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    const Icon = category === 'fashion' ? Shirt : category === 'gaming' ? Gamepad2 : Package;
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#121212] via-[#070708] to-black text-neutral-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Icon className="w-8 h-8 stroke-[1.5]" />
        <span className="text-xs text-neutral-500 max-w-[80%] text-center truncate px-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
