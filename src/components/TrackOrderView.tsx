import { useEffect, useState } from 'react';
import { type User } from 'firebase/auth';
import { MessageCircle, Package, RefreshCw } from 'lucide-react';
import type { Order, OrderStatus, StoreSettings } from '../types/store';
import { buildWhatsAppUrl, formatPrice } from '../lib/catalog';
import { cancelOwnOrder, fetchUserOrders } from '../services/storeService';
import { SafeImage } from './SafeImage';

interface TrackOrderViewProps {
  user: User | null;
  settings: StoreSettings;
  recentOrder?: Order | null;
  onSignIn: () => Promise<User | null>;
  onBrowseCatalog: () => void;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending confirmation',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: 'text-amber-300',
  confirmed: 'text-[#F5F3EE]',
  shipped: 'text-neutral-200',
  delivered: 'text-emerald-300',
  cancelled: 'text-neutral-500',
};

export function TrackOrderView({
  user,
  settings,
  recentOrder,
  onSignIn,
  onBrowseCatalog,
}: TrackOrderViewProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadOrders = async (uid: string) => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchUserOrders(uid);
      setOrders(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.uid) {
      void loadOrders(user.uid);
    } else {
      setOrders([]);
    }
  }, [user?.uid, recentOrder?.id]);

  const handleCancel = async (orderId: string) => {
    if (!user) return;
    setCancellingId(orderId);
    try {
      await cancelOwnOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel this order.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-6 py-12 sm:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/10">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#F5F3EE] tracking-tight">
            Your orders
          </h1>
          <p className="mt-2 text-sm text-neutral-400">
            Track order status, delivery details, and reach us directly on WhatsApp.
          </p>
        </div>

        {user && (
          <button
            type="button"
            onClick={() => void loadOrders(user.uid)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-white/15 text-neutral-200 hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        )}
      </div>

      {!user ? (
        <div className="mt-12 bg-[#060607] border border-white/10 rounded-xl p-10 text-center max-w-lg mx-auto">
          <Package className="w-10 h-10 text-neutral-500 mx-auto mb-4 stroke-[1.5]" />
          <h2 className="text-xl font-semibold text-[#F5F3EE]">Sign in to view your orders</h2>
          <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
            Use the same Google account you ordered with to view private delivery updates and order history.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="w-full sm:w-auto px-6 py-2.5 text-sm font-semibold rounded-lg bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black transition-colors whitespace-nowrap"
            >
              Sign in with Google
            </button>
            <a
              href={buildWhatsAppUrl(
                settings.whatsappNumber,
                'Hello, I would like to check the status of my order.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-[#25D366]/35 text-[#25D366] hover:bg-[#25D366]/10 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Ask on WhatsApp
            </a>
          </div>
        </div>
      ) : loading ? (
        <div className="mt-10 space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 rounded-xl bg-[#060607] border border-white/[0.06] animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-12 bg-[#060607] border border-white/10 rounded-xl p-10 text-center max-w-lg mx-auto">
          <Package className="w-10 h-10 text-neutral-500 mx-auto mb-4 stroke-[1.5]" />
          <h2 className="text-lg font-semibold text-[#F5F3EE]">No orders yet</h2>
          <p className="mt-2 text-sm text-neutral-400">
            When you place an order through checkout, it will appear here automatically.
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="mt-6 px-6 py-2.5 text-sm font-semibold rounded-lg bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black transition-colors"
          >
            Browse catalog
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => (
            <article
              key={order.id}
              className="bg-[#060607] border border-white/10 rounded-xl p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-mono font-semibold text-[#F5F3EE]">{order.orderNumber}</span>
                  <span className="text-neutral-600" aria-hidden="true">
                    ·
                  </span>
                  <span className={`font-medium ${STATUS_COLORS[order.status]}`}>
                    {STATUS_LABELS[order.status]}
                  </span>
                </div>
                <span className="font-mono text-base font-semibold text-[#F5F3EE] tabular-nums">
                  {formatPrice(order.total, order.currency)}
                </span>
              </div>

              <div className="space-y-3">
                {order.items.map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-black shrink-0 border border-white/[0.06]">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#F5F3EE] truncate">{item.title}</p>
                      <p className="text-xs text-neutral-400">
                        {item.variant ? `${item.variant} · ` : ''}Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono text-sm text-neutral-300 tabular-nums shrink-0">
                      {formatPrice(item.price * item.quantity, order.currency)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-neutral-400">
                <span>
                  Deliver to {order.customerName} — {order.address}, {order.city}
                </span>
                <div className="flex items-center gap-3">
                  {order.status === 'pending' && (
                    <button
                      type="button"
                      disabled={cancellingId === order.id}
                      onClick={() => void handleCancel(order.id)}
                      className="text-neutral-400 hover:text-red-300 transition-colors whitespace-nowrap"
                    >
                      {cancellingId === order.id ? 'Cancelling...' : 'Cancel order'}
                    </button>
                  )}
                  <a
                    href={buildWhatsAppUrl(
                      settings.whatsappNumber,
                      `Hello! Checking on my order ${order.orderNumber} (${formatPrice(
                        order.total,
                        order.currency,
                      )}).`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#25D366] hover:underline whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Support on WhatsApp
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
