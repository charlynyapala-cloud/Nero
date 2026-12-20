import { useEffect, useState, type FormEvent } from 'react';
import { type User } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem, Order, PaymentMethod, Product, StoreSettings } from '../types/store';
import { buildCartOrderMessage, buildWhatsAppUrl, formatPrice, getProductCoverImage } from '../lib/catalog';
import { placeOrder } from '../services/storeService';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  products?: Product[];
  settings: StoreSettings;
  user: User | null;
  onClose: () => void;
  onUpdateQty: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onClearCart: () => void;
  onSignIn: () => Promise<User | null>;
  onOrderCreated: (order: Order) => void;
  onViewOrders: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  products = [],
  settings,
  user,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSignIn,
  onOrderCreated,
  onViewOrders,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (isOpen && step === 'confirmed' && items.length > 0) {
      setStep('cart');
      setConfirmedOrder(null);
    }
  }, [isOpen, items.length, step]);

  useEffect(() => {
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
  }, [user, customerName]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const freeShippingQualifies =
    settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold;
  const shippingFee = items.length === 0 ? 0 : freeShippingQualifies ? 0 : settings.shippingFee;
  const total = subtotal + shippingFee;
  const amountToFreeShipping = Math.max(0, settings.freeShippingThreshold - subtotal);

  const directWhatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    buildCartOrderMessage(items, settings.currency, shippingFee, {
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      paymentMethod,
      notes: notes.trim(),
    }),
  );

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await onSignIn();
        if (!activeUser) {
          setSubmitting(false);
          return;
        }
      }
      const order = await placeOrder(
        items,
        { customerName, phone, address, city, notes, paymentMethod },
        settings,
      );
      setConfirmedOrder(order);
      onOrderCreated(order);
      onClearCart();
      setStep('confirmed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md h-full bg-[#060607] border-l border-white/10 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="Back to cart"
                className="p-1 text-neutral-400 hover:text-[#F5F3EE] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="text-lg font-semibold text-[#F5F3EE]">
              {step === 'cart'
                ? `Your Cart (${items.reduce((s, i) => s + i.quantity, 0)})`
                : step === 'checkout'
                ? 'Delivery Details'
                : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-[#F5F3EE] hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="py-6 flex flex-col items-center text-center gap-5">
              <div className="w-12 h-12 rounded-full bg-[#25D366]/15 text-[#25D366] flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-mono text-neutral-400">{confirmedOrder.orderNumber}</p>
                <h3 className="mt-1 text-xl font-semibold text-[#F5F3EE]">
                  Order received — preparing shipment
                </h3>
                <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
                  Your order totaling{' '}
                  <span className="font-mono text-[#F5F3EE] tabular-nums">
                    {formatPrice(confirmedOrder.total, confirmedOrder.currency)}
                  </span>{' '}
                  has been saved. Send a quick copy on WhatsApp for fastest dispatch confirmation.
                </p>
              </div>

              <div className="w-full text-left bg-black border border-white/10 rounded-xl p-4 space-y-2 text-xs text-neutral-300">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Recipient</span>
                  <span>{confirmedOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Phone</span>
                  <span className="font-mono">{confirmedOrder.phone}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-neutral-500 shrink-0">Delivery</span>
                  <span className="text-right">
                    {confirmedOrder.address}, {confirmedOrder.city}
                  </span>
                </div>
              </div>

              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsappNumber,
                    buildCartOrderMessage(
                      confirmedOrder.items,
                      confirmedOrder.currency,
                      confirmedOrder.shippingFee,
                      {
                        orderNumber: confirmedOrder.orderNumber,
                        customerName: confirmedOrder.customerName,
                        phone: confirmedOrder.phone,
                        address: confirmedOrder.address,
                        city: confirmedOrder.city,
                        paymentMethod: confirmedOrder.paymentMethod,
                        notes: confirmedOrder.notes,
                      },
                    ),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-3 text-xs font-semibold rounded-lg bg-[#25D366] hover:bg-[#1DA851] text-[#04140A] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Line 1
                </a>
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsappNumberSecondary,
                    buildCartOrderMessage(
                      confirmedOrder.items,
                      confirmedOrder.currency,
                      confirmedOrder.shippingFee,
                      {
                        orderNumber: confirmedOrder.orderNumber,
                        customerName: confirmedOrder.customerName,
                        phone: confirmedOrder.phone,
                        address: confirmedOrder.address,
                        city: confirmedOrder.city,
                        paymentMethod: confirmedOrder.paymentMethod,
                        notes: confirmedOrder.notes,
                      },
                    ),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-3 text-xs font-semibold rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#25D366] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Line 2
                </a>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewOrders();
                }}
                className="w-full px-5 py-2.5 text-sm font-medium rounded-lg border border-white/15 text-[#F5F3EE] hover:bg-white/5 transition-colors"
              >
                Track my orders
              </button>
            </div>
          ) : step === 'checkout' ? (
            <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">Full name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter recipient name"
                  className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] placeholder-neutral-600 focus:outline-none focus:border-[#F5F3EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Phone / WhatsApp number
                </label>
                <input
                  type="tel"
                  required
                  minLength={5}
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+254 700 000 000"
                  className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] placeholder-neutral-600 focus:outline-none focus:border-[#F5F3EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Delivery address
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={250}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, building, or estate"
                  className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] placeholder-neutral-600 focus:outline-none focus:border-[#F5F3EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">City / Area</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City or postal area"
                  className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] placeholder-neutral-600 focus:outline-none focus:border-[#F5F3EE]"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Payment method
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors ${
                      paymentMethod === 'cod'
                        ? 'bg-[#F5F3EE] border-[#F5F3EE] text-black'
                        : 'bg-black border-white/15 text-neutral-400 hover:border-white/30'
                    }`}
                  >
                    Cash on Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('whatsapp_transfer')}
                    className={`px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors ${
                      paymentMethod === 'whatsapp_transfer'
                        ? 'bg-[#F5F3EE] border-[#F5F3EE] text-black'
                        : 'bg-black border-white/15 text-neutral-400 hover:border-white/30'
                    }`}
                  >
                    Transfer via WhatsApp
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Order notes (optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred delivery window or size confirmation"
                  className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] placeholder-neutral-600 focus:outline-none focus:border-[#F5F3EE] resize-none"
                />
              </div>
            </form>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 gap-3">
              <ShoppingBag className="w-10 h-10 text-neutral-600 stroke-[1.5]" />
              <p className="text-base font-medium text-[#F5F3EE]">Your cart is empty</p>
              <p className="text-sm text-neutral-400 max-w-xs">
                Browse fashion drops and gaming gear to add items to your order.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {settings.freeShippingThreshold > 0 && (
                <div className="text-xs text-neutral-400 pb-3 border-b border-white/[0.08]">
                  {freeShippingQualifies
                    ? 'You unlocked free delivery on this order.'
                    : `Add ${formatPrice(amountToFreeShipping, settings.currency)} more for free delivery.`}
                </div>
              )}

              {items.map((item) => {
                const liveProduct = products.find((p) => p.id === item.productId);
                const thumbUrl = liveProduct
                  ? getProductCoverImage(liveProduct)
                  : item.imageUrl.includes('image_31aa5883.png')
                  ? ''
                  : item.imageUrl;
                return (
                <div
                  key={`${item.productId}-${item.variant}`}
                  className="flex gap-4 pb-4 border-b border-white/[0.08] last:border-b-0"
                >
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-black shrink-0 border border-white/[0.06]">
                    <SafeImage
                      src={thumbUrl}
                      alt={item.title}
                      category={liveProduct?.category}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-medium text-[#F5F3EE] leading-snug line-clamp-2">
                        {item.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId, item.variant)}
                        aria-label={`Remove ${item.title}`}
                        className="p-1 text-neutral-500 hover:text-red-400 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {item.variant && (
                      <span className="text-xs text-neutral-400 mt-0.5">{item.variant}</span>
                    )}
                    <div className="mt-auto pt-2 flex items-center justify-between">
                      <div className="inline-flex items-center bg-black border border-white/15 rounded-md">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, item.variant, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-neutral-400 hover:text-[#F5F3EE]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs tabular-nums text-[#F5F3EE]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, item.variant, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-neutral-400 hover:text-[#F5F3EE]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-medium text-[#F5F3EE] tabular-nums">
                        {formatPrice(item.price * item.quantity, settings.currency)}
                      </span>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 && step !== 'confirmed' && (
          <div className="px-6 py-5 border-t border-white/10 bg-black space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-neutral-400">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">
                  {formatPrice(subtotal, settings.currency)}
                </span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Delivery</span>
                <span className="font-mono tabular-nums">
                  {shippingFee === 0 ? 'Free' : formatPrice(shippingFee, settings.currency)}
                </span>
              </div>
              <div className="flex justify-between text-[#F5F3EE] font-semibold pt-2 border-t border-white/10">
                <span>Total</span>
                <span className="font-mono tabular-nums">
                  {formatPrice(total, settings.currency)}
                </span>
              </div>
            </div>

            {step === 'cart' ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full py-3 px-4 text-sm font-semibold rounded-lg bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black transition-colors"
                >
                  Proceed to checkout
                </button>
                <a
                  href={directWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium rounded-lg border border-[#25D366]/35 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#25D366] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Order directly on WhatsApp
                </a>
              </div>
            ) : (
              <div className="space-y-2.5">
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="w-full py-3 px-4 text-sm font-semibold rounded-lg bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black transition-colors disabled:opacity-50"
                >
                  {submitting
                    ? 'Placing order...'
                    : user
                    ? `Place order · ${formatPrice(total, settings.currency)}`
                    : 'Sign in & place order'}
                </button>
                <a
                  href={directWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium rounded-lg border border-[#25D366]/30 text-[#25D366] hover:bg-[#25D366]/10 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Skip sign-in &amp; send via WhatsApp
                </a>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
