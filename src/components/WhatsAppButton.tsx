import { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { buildWhatsAppUrl } from '../lib/catalog';

interface WhatsAppButtonProps {
  primaryNumber: string;
  secondaryNumber: string;
  greeting: string;
}

/**
 * Floating WhatsApp action button placed bottom-left so host badges
 * (like Netlify's bottom-right "Powered by Netlify" pill) never overlap it.
 * Shows clean labels without exposing raw phone numbers.
 */
export function WhatsAppButton({
  primaryNumber,
  secondaryNumber,
  greeting,
}: WhatsAppButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 left-4 z-40 flex flex-col items-start gap-2">
      {open && (
        <div className="w-52 rounded-xl bg-[#0B0B0D] border border-white/15 shadow-2xl p-3 space-y-2">
          <div className="flex items-center justify-between px-1 pb-1 border-b border-white/[0.08]">
            <span className="text-xs font-medium text-[#F5F3EE]">Chat on WhatsApp</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp menu"
              className="text-neutral-500 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <a
            href={buildWhatsAppUrl(primaryNumber, greeting)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/25 text-[#25D366] text-xs font-semibold transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp Line 1</span>
          </a>
          <a
            href={buildWhatsAppUrl(secondaryNumber, greeting)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/25 text-[#25D366] text-xs font-semibold transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp Line 2</span>
          </a>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Chat with nero on WhatsApp"
        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1DA851] text-[#05180B] text-xs font-semibold shadow-lg shadow-black/50 transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap"
      >
        <MessageCircle className="w-4 h-4 fill-current" />
        <span className="hidden sm:inline">WhatsApp</span>
      </button>
    </div>
  );
}
