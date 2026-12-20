import { useEffect, useRef, useState, type FormEvent } from 'react';
import { type User } from 'firebase/auth';
import {
  Bell,
  BellOff,
  Check,
  Edit3,
  MessageCircle,
  PackagePlus,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  ALLOWED_CATEGORIES,
  ALLOWED_CONDITIONS,
  ALLOWED_CURRENCIES,
  ALLOWED_ORDER_STATUSES,
  ALLOWED_SERVICE_STATUSES,
  type AdminRecord,
  type CurrencyCode,
  type Order,
  type OrderStatus,
  type Product,
  type ProductCategory,
  type ProductCondition,
  type ProductInput,
  type ServiceRequest,
  type ServiceRequestStatus,
  type StoreSettings,
} from '../types/store';
import {
  buildOrderBuyerMessage,
  buildServiceRequestMessage,
  buildWhatsAppUrl,
  FASHION_TURNTABLE_VIDEO,
  formatKenyanDisplay,
  formatPrice,
  STUDIO_IMAGE_PRESETS,
} from '../lib/catalog';
import {
  addPartnerAdmin,
  createProduct,
  deleteProduct,
  fetchPartnerAdmins,
  removePartnerAdmin,
  saveStoreSettings,
  seedStarterCatalog,
  subscribeAdminOrders,
  subscribeAdminServiceRequests,
  updateOrderStatus,
  updateProduct,
  updateServiceRequestStatus,
} from '../services/storeService';
import { SafeImage } from './SafeImage';
import { TurntableVideoGenerator } from './TurntableVideoGenerator';
import { saveLocalMediaSlot } from '../lib/localMedia';
import { compressImageToDataUrl } from '../lib/imageCompressor';

interface SellerHubProps {
  user: User | null;
  isAdmin: boolean;
  products: Product[];
  settings: StoreSettings;
  onSignIn: () => Promise<User | null>;
  onSignOut: () => Promise<void>;
  onRefreshCatalog: () => Promise<void>;
  onDefaultsCleared: () => void;
  onDefaultsRestored: () => void;
  onSettingsUpdated: (settings: StoreSettings) => void;
}

const EMPTY_PRODUCT_FORM: ProductInput = {
  title: '',
  category: 'fashion',
  subcategory: '',
  description: '',
  price: 0,
  compareAtPrice: null,
  stock: 10,
  condition: 'New',
  variants: [],
  imageUrl: '',
  backImageUrl: null,
  videoUrl: null,
  sku: '',
  featured: false,
  active: true,
};

function playAlertChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Browser may block audio prior to user gesture
  }
}

export function SellerHub({
  user,
  isAdmin,
  products,
  settings,
  onSignIn,
  onSignOut,
  onRefreshCatalog,
  onDefaultsCleared,
  onDefaultsRestored,
  onSettingsUpdated,
}: SellerHubProps) {
  const [tab, setTab] = useState<'products' | 'orders' | 'services' | 'settings' | 'access'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [partnerAdmins, setPartnerAdmins] = useState<AdminRecord[]>([]);
  const [alertBanner, setAlertBanner] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [notifEnabled, setNotifEnabled] = useState<boolean>(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted',
  );

  const initialOrdersLoaded = useRef(false);
  const initialRequestsLoaded = useRef(false);
  const knownOrderIds = useRef<Set<string>>(new Set());
  const knownRequestIds = useRef<Set<string>>(new Set());

  // Product editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductInput>(EMPTY_PRODUCT_FORM);
  const [variantsText, setVariantsText] = useState('S, M, L, XL');
  const [savingProduct, setSavingProduct] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [compressingFront, setCompressingFront] = useState(false);
  const [compressingBack, setCompressingBack] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);

  // Settings & partner admin state
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [partnerUid, setPartnerUid] = useState('');
  const [partnerLabel, setPartnerLabel] = useState('');

  const isPrimaryOwner = user?.email?.toLowerCase() === ADMIN_EMAIL && Boolean(user?.emailVerified);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3500);
  };

  const triggerInstantAlert = (title: string, body: string) => {
    setAlertBanner(`${title}: ${body}`);
    playAlertChime();
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(title, { body });
      } catch {
        // Ignore notification errors in restricted frames
      }
    }
  };

  // Real-time Firestore alerts for incoming orders & repair/hire requests
  useEffect(() => {
    if (!isAdmin) return;
    const unsubOrders = subscribeAdminOrders(
      (list) => {
        if (initialOrdersLoaded.current) {
          for (const order of list) {
            if (!knownOrderIds.current.has(order.id)) {
              triggerInstantAlert(
                'New Nero order received',
                `${order.orderNumber} from ${order.customerName} (${formatPrice(order.total, order.currency)})`,
              );
            }
          }
        }
        knownOrderIds.current = new Set(list.map((o) => o.id));
        initialOrdersLoaded.current = true;
        setOrders(list);
      },
      (err) => setError(err instanceof Error ? err.message : 'Unable to sync orders.'),
    );

    const unsubReqs = subscribeAdminServiceRequests(
      (list) => {
        if (initialRequestsLoaded.current) {
          for (const req of list) {
            if (!knownRequestIds.current.has(req.id)) {
              triggerInstantAlert(
                'New gaming service request',
                `${req.requestNumber}: ${req.serviceType} for ${req.consoleModel}`,
              );
            }
          }
        }
        knownRequestIds.current = new Set(list.map((r) => r.id));
        initialRequestsLoaded.current = true;
        setRequests(list);
      },
      (err) => setError(err instanceof Error ? err.message : 'Unable to sync requests.'),
    );

    return () => {
      unsubOrders();
      unsubReqs();
    };
  }, [isAdmin]);

  useEffect(() => {
    if (isPrimaryOwner) {
      void fetchPartnerAdmins().then(setPartnerAdmins);
    }
  }, [isPrimaryOwner]);

  const enableBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') {
      showNotice('Your browser does not support desktop alerts. Audio chime stays active.');
      return;
    }
    const res = await Notification.requestPermission();
    setNotifEnabled(res === 'granted');
    if (res === 'granted') {
      playAlertChime();
      showNotice('Instant order alerts enabled.');
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_PRODUCT_FORM,
      sku: `NR-${Math.floor(100 + Math.random() * 899)}`,
    });
    setVariantsText('S, M, L, XL');
    setCompressingFront(false);
    setCompressingBack(false);
    setVideoFile(null);
    setEditorOpen(true);
    setError('');
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setForm({
      title: product.title,
      category: product.category,
      subcategory: product.subcategory,
      description: product.description,
      price: product.price,
      compareAtPrice: product.compareAtPrice ?? null,
      stock: product.stock,
      condition: product.condition,
      variants: product.variants,
      imageUrl: product.imageUrl,
      backImageUrl: product.backImageUrl ?? null,
      videoUrl: product.videoUrl ?? null,
      sku: product.sku,
      featured: product.featured,
      active: product.active,
    });
    setVariantsText(product.variants.join(', '));
    setCompressingFront(false);
    setCompressingBack(false);
    setVideoFile(null);
    setEditorOpen(true);
    setError('');
  };

  const handlePhotoUpload = async (file: File | null, slot: 'front' | 'back') => {
    if (!file) return;
    setError('');
    if (slot === 'front') setCompressingFront(true);
    else setCompressingBack(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      if (slot === 'front') {
        setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
        showNotice('Front photo ready — it will appear on every phone and device once saved.');
      } else {
        setForm((prev) => ({ ...prev, backImageUrl: dataUrl }));
        showNotice('Back photo ready — it will appear on every phone and device once saved.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process photo.');
    } finally {
      if (slot === 'front') setCompressingFront(false);
      else setCompressingBack(false);
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (compressingFront || compressingBack) {
      setError('Please wait a moment for your photo to finish preparing.');
      return;
    }
    if (!form.imageUrl.trim()) {
      setError('Please upload a front photo from your phone or paste an image link before publishing.');
      return;
    }
    setSavingProduct(true);
    setError('');
    try {
      const payload: ProductInput = {
        ...form,
        variants: variantsText
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean)
          .slice(0, 10),
      };
      if (editingId && editingId.startsWith('preview-')) {
        // Save edited default starter item as a real Firestore product (and seed siblings so prices stay editable)
        const editedIndex = Number(editingId.replace('preview-', '')) - 1;
        await seedStarterCatalog();
        const seededSku = products[editedIndex]?.sku ?? payload.sku;
        const seededId = `starter_${seededSku.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
        await updateProduct(seededId, payload);
        onDefaultsRestored();
        showNotice('Default post saved to your live store with your changes.');
      } else if (editingId) {
        await updateProduct(editingId, payload);
        showNotice('Product updated across all devices.');
      } else {
        await createProduct(payload);
        onDefaultsRestored();
        showNotice('Product published — now visible on every phone and device.');
      }
      const mediaKey = payload.sku
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '-');
      if (mediaKey && videoFile) {
        await saveLocalMediaSlot(mediaKey, 'video', videoFile);
      }
      setVideoFile(null);
      setEditorOpen(false);
      await onRefreshCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDelete = async (productId: string) => {
    setDeletingId(productId);
    setError('');
    try {
      if (productId.startsWith('preview-')) {
        // Promote remaining starter defaults into real Firestore docs so the deleted post stays gone for everyone
        const target = products.find((p) => p.id === productId);
        await seedStarterCatalog();
        if (target) {
          const targetId = `starter_${target.sku.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
          await deleteProduct(targetId);
        }
        onDefaultsRestored();
        await onRefreshCatalog();
        showNotice('Default post removed.');
      } else {
        const remainingLive = products.filter(
          (p) => !p.id.startsWith('preview-') && p.id !== productId,
        );
        await deleteProduct(productId);
        if (remainingLive.length === 0) {
          onDefaultsCleared();
        }
        await onRefreshCatalog();
        showNotice('Product removed.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove product.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    setError('');
    try {
      const count = await seedStarterCatalog();
      onDefaultsRestored();
      await onRefreshCatalog();
      showNotice(`Saved ${count} starter products to your live store — edit or delete any item.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load starter catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const handleClearAllDefaults = async () => {
    setSeeding(true);
    setError('');
    try {
      const liveItems = products.filter((p) => !p.id.startsWith('preview-'));
      for (const item of liveItems) {
        await deleteProduct(item.id);
      }
      onDefaultsCleared();
      await onRefreshCatalog();
      showNotice('All starter posts cleared. You can now post your own products.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to clear defaults.');
    } finally {
      setSeeding(false);
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await updateOrderStatus(orderId, status);
      showNotice('Order status updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order status.');
    }
  };

  const handleRequestStatus = async (requestId: string, status: ServiceRequestStatus) => {
    try {
      await updateServiceRequestStatus(requestId, status);
      showNotice('Service request updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update request status.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveStoreSettings({
        storeName: settingsForm.storeName,
        tagline: settingsForm.tagline,
        currency: settingsForm.currency,
        whatsappNumber: settingsForm.whatsappNumber,
        whatsappNumberSecondary: settingsForm.whatsappNumberSecondary,
        whatsappGreeting: settingsForm.whatsappGreeting,
        shippingFee: settingsForm.shippingFee,
        freeShippingThreshold: settingsForm.freeShippingThreshold,
      });
      onSettingsUpdated(settingsForm);
      showNotice('Settings saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddPartner = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await addPartnerAdmin(partnerUid, partnerLabel);
      setPartnerUid('');
      setPartnerLabel('');
      setPartnerAdmins(await fetchPartnerAdmins());
      showNotice('Partner admin added.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add partner.');
    }
  };

  if (!user) {
    return (
      <section className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-[#060607] border border-white/10 rounded-xl p-10">
          <ShieldCheck className="w-10 h-10 text-[#F5F3EE] mx-auto mb-4 stroke-[1.5]" />
          <h1 className="text-2xl font-semibold text-[#F5F3EE]">Nero Staff Access</h1>
          <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
            Private portal reserved for the two authorized Nero operators.
          </p>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="mt-6 w-full px-6 py-3 text-sm font-semibold rounded-lg bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black transition-colors"
          >
            Sign in with Google
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-[#060607] border border-white/10 rounded-xl p-10 space-y-4">
          <h1 className="text-2xl font-semibold text-[#F5F3EE]">Access denied</h1>
          <p className="text-sm text-neutral-400 leading-relaxed">
            Signed in as <span className="text-[#F5F3EE]">{user.email}</span>. Only the two authorized Nero operators can open this panel.
          </p>
          <div className="bg-black border border-white/10 rounded-lg p-3 text-left">
            <p className="text-[11px] text-neutral-500 mb-1">Share this ID with the primary owner to request co-admin access:</p>
            <p className="font-mono text-xs text-[#F5F3EE] break-all select-all">{user.uid}</p>
          </div>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="px-5 py-2.5 text-sm font-medium rounded-lg border border-white/15 text-neutral-200 hover:bg-white/5"
          >
            Switch account
          </button>
        </div>
      </section>
    );
  }

  const liveProducts = products.filter((p) => !p.id.startsWith('preview-'));
  const showingDefaults = products.length > 0 && liveProducts.length === 0;
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const newRequests = requests.filter((r) => r.status === 'new').length;
  const revenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 sm:py-14 space-y-8">
      {alertBanner && (
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 rounded-xl bg-[#25D366]/15 border border-[#25D366]/45 text-sm text-[#25D366]">
          <span className="font-medium">{alertBanner}</span>
          <button
            type="button"
            onClick={() => setAlertBanner('')}
            aria-label="Dismiss alert"
            className="p-1 hover:opacity-75"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <h1 className="text-3xl font-semibold text-[#F5F3EE] tracking-tight">Nero Console</h1>
          <p className="mt-1.5 text-sm text-neutral-400">
            Cross-device photo sync active — manage fashion listings, consoles, live orders &amp; repairs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void enableBrowserNotifications()}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium rounded-lg border border-white/15 text-neutral-200 hover:bg-white/5 whitespace-nowrap"
          >
            {notifEnabled ? <Bell className="w-3.5 h-3.5 text-[#25D366]" /> : <BellOff className="w-3.5 h-3.5" />}
            {notifEnabled ? 'Alerts active' : 'Enable live alerts'}
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Post item
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="px-4 py-2.5 text-xs font-medium rounded-lg border border-white/15 text-neutral-300 hover:bg-white/5 whitespace-nowrap"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#060607] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-neutral-400">Published items</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F3EE] tabular-nums">
            {liveProducts.length}
          </p>
        </div>
        <div className="bg-[#060607] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-neutral-400">Pending orders</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F3EE] tabular-nums">
            {pendingOrders}
          </p>
        </div>
        <div className="bg-[#060607] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-neutral-400">New repairs / hires</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F3EE] tabular-nums">
            {newRequests}
          </p>
        </div>
        <div className="bg-[#060607] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-neutral-400">Total revenue</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F3EE] tabular-nums">
            {formatPrice(revenue, settings.currency)}
          </p>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#060607] border border-white/10 rounded-lg">
        {(
          [
            { id: 'orders', label: `Orders (${orders.length})` },
            { id: 'services', label: `Repairs & Hire (${requests.length})` },
            { id: 'products', label: `Catalog (${products.length})` },
            { id: 'settings', label: 'Settings' },
            ...(isPrimaryOwner ? [{ id: 'access' as const, label: 'Co-Admin' }] : []),
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === item.id ? 'bg-[#F5F3EE] text-black' : 'text-neutral-400 hover:text-[#F5F3EE]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Live Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#060607] border border-white/10 rounded-xl p-10 text-center text-sm text-neutral-400">
              Listening live for new orders. You will hear an instant alert when a client checks out.
            </div>
          ) : (
            orders.map((order) => (
              <article
                key={order.id}
                className="bg-[#060607] border border-white/10 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
                  <div>
                    <span className="font-mono text-sm font-semibold text-[#F5F3EE]">
                      {order.orderNumber}
                    </span>
                    <span className="mx-2 text-neutral-600">·</span>
                    <span className="text-sm text-neutral-300">{order.customerName}</span>
                    <span className="mx-2 text-neutral-600">·</span>
                    <span className="font-mono text-xs text-neutral-400">{order.phone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <select
                      value={order.status}
                      onChange={(e) =>
                        void handleOrderStatus(order.id, e.target.value as OrderStatus)
                      }
                      className="px-3 py-1.5 text-xs bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
                    >
                      {ALLOWED_ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.charAt(0).toUpperCase() + st.slice(1)}
                        </option>
                      ))}
                    </select>
                    <span className="font-mono text-sm font-semibold text-[#F5F3EE] tabular-nums">
                      {formatPrice(order.total, order.currency)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-neutral-400">
                  <div>
                    <p className="text-neutral-200 mb-1">
                      {order.items
                        .map((it) => `${it.title}${it.variant ? ` (${it.variant})` : ''} ×${it.quantity}`)
                        .join(', ')}
                    </p>
                    <p>
                      {order.address}, {order.city} ·{' '}
                      {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'M-Pesa / WhatsApp'}
                    </p>
                  </div>
                  <div className="flex md:justify-end items-center">
                    <a
                      href={buildWhatsAppUrl(order.phone, buildOrderBuyerMessage(order))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#25D366]/10 border border-[#25D366]/30 text-[#25D366] hover:bg-[#25D366]/20 whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Message buyer
                    </a>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Repairs, Hiring, Jailbreaks & Games Tab */}
      {tab === 'services' && (
        <div className="space-y-4">
          {requests.length === 0 ? (
            <div className="bg-[#060607] border border-white/10 rounded-xl p-10 text-center text-sm text-neutral-400">
              No gaming repair, hire, jailbreak, or game requests yet.
            </div>
          ) : (
            requests.map((req) => (
              <article
                key={req.id}
                className="bg-[#060607] border border-white/10 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2 text-sm">
                    <Wrench className="w-4 h-4 text-neutral-400" />
                    <span className="font-mono font-semibold text-[#F5F3EE]">{req.requestNumber}</span>
                    <span className="text-neutral-600">·</span>
                    <span className="capitalize text-neutral-200">{req.serviceType}</span>
                    <span className="text-neutral-600">·</span>
                    <span className="text-neutral-400">{req.consoleModel}</span>
                  </div>
                  <select
                    value={req.status}
                    onChange={(e) =>
                      void handleRequestStatus(req.id, e.target.value as ServiceRequestStatus)
                    }
                    className="px-3 py-1.5 text-xs bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
                  >
                    {ALLOWED_SERVICE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-sm text-neutral-200 leading-relaxed">{req.description}</p>
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-400 pt-1">
                  <span>
                    {req.customerName} · <span className="font-mono">{req.phone}</span> ·{' '}
                    {req.issueCategory}
                    {req.preferredDate ? ` · ${req.preferredDate}` : ''}
                  </span>
                  <a
                    href={buildWhatsAppUrl(req.phone, buildServiceRequestMessage(req))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25D366]/10 border border-[#25D366]/30 text-[#25D366]"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Reply on WhatsApp
                  </a>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Products / Consoles Catalog Tab */}
      {tab === 'products' && (
        <div className="space-y-4">
          {showingDefaults ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
              <span>
                Showing starter default posts. Click <strong>Edit</strong> or <strong>Delete</strong> on any item below to customize or remove it permanently.
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedCatalog()}
                  className="px-3 py-1.5 rounded-lg bg-[#F5F3EE] text-black font-semibold whitespace-nowrap disabled:opacity-50"
                >
                  {seeding ? 'Uploading...' : 'Save all samples'}
                </button>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleClearAllDefaults()}
                  className="px-3 py-1.5 rounded-lg border border-red-400/40 text-red-300 hover:bg-red-500/10 font-medium whitespace-nowrap disabled:opacity-50"
                >
                  Delete all defaults
                </button>
              </div>
            </div>
          ) : products.length > 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#060607] border border-white/10 text-xs text-neutral-300">
              <span>
                Need the latest Nero sample photos &amp; hoodie video in your live catalog?
              </span>
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedCatalog()}
                className="px-3.5 py-1.5 rounded-lg border border-white/20 text-[#F5F3EE] hover:bg-white/10 font-medium whitespace-nowrap disabled:opacity-50 shrink-0"
              >
                {seeding ? 'Uploading...' : 'Upload sample items'}
              </button>
            </div>
          ) : null}

          {products.length === 0 ? (
            <div className="bg-[#060607] border border-white/10 rounded-xl p-10 text-center space-y-4">
              <PackagePlus className="w-10 h-10 text-neutral-500 mx-auto stroke-[1.5]" />
              <div>
                <h2 className="text-lg font-semibold text-[#F5F3EE]">No products published yet</h2>
                <p className="mt-1 text-sm text-neutral-400">
                  Post your own fashion items or gaming consoles, or restore the starter catalog.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#F5F3EE] text-black"
                >
                  Post item
                </button>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedCatalog()}
                  className="px-5 py-2.5 text-sm font-medium rounded-lg border border-white/15 text-[#F5F3EE] hover:bg-white/5"
                >
                  {seeding ? 'Loading...' : 'Load starter catalog'}
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto bg-[#060607] border border-white/10 rounded-xl">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-neutral-400">
                    <th className="py-3.5 px-5 font-medium">Item</th>
                    <th className="py-3.5 px-4 font-medium">Dept</th>
                    <th className="py-3.5 px-4 font-medium">Price</th>
                    <th className="py-3.5 px-4 font-medium">Stock</th>
                    <th className="py-3.5 px-5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-9 rounded overflow-hidden bg-black shrink-0 border border-white/[0.06]">
                            <SafeImage
                              src={product.imageUrl}
                              alt={product.title}
                              category={product.category}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[#F5F3EE] truncate max-w-[240px]">
                              {product.title}
                            </p>
                            <p className="text-xs font-mono text-neutral-500">
                              {product.sku}
                              {product.id.startsWith('preview-') ? ' · Default' : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-300 capitalize">
                        {product.category} / {product.subcategory}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#F5F3EE] tabular-nums">
                        {formatPrice(product.price, settings.currency)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-neutral-300 tabular-nums">
                        {product.stock}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            aria-label={`Edit ${product.title}`}
                            className="p-2 rounded-lg text-neutral-400 hover:text-[#F5F3EE] hover:bg-white/10"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === product.id}
                            onClick={() => void handleDelete(product.id)}
                            aria-label={`Delete ${product.title}`}
                            className="p-2 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Store Settings Tab */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl bg-[#060607] border border-white/10 rounded-xl p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-neutral-300 mb-1.5">Store name</label>
              <input
                type="text"
                required
                value={settingsForm.storeName}
                onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-300 mb-1.5">Currency</label>
              <select
                value={settingsForm.currency}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, currency: e.target.value as CurrencyCode })
                }
                className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
              >
                {ALLOWED_CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-neutral-300 mb-1.5">
                WhatsApp Line 1 ({formatKenyanDisplay(settingsForm.whatsappNumber)})
              </label>
              <input
                type="text"
                value={settingsForm.whatsappNumber}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value.replace(/\D/g, '') })
                }
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-300 mb-1.5">
                WhatsApp Line 2 ({formatKenyanDisplay(settingsForm.whatsappNumberSecondary)})
              </label>
              <input
                type="text"
                value={settingsForm.whatsappNumberSecondary}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    whatsappNumberSecondary: e.target.value.replace(/\D/g, ''),
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-neutral-300 mb-1.5">
                Delivery fee ({settingsForm.currency})
              </label>
              <input
                type="number"
                min={0}
                value={settingsForm.shippingFee}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, shippingFee: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-300 mb-1.5">
                Free delivery threshold
              </label>
              <input
                type="number"
                min={0}
                value={settingsForm.freeShippingThreshold}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    freeShippingThreshold: Number(e.target.value),
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black disabled:opacity-50"
          >
            {savingSettings ? 'Saving...' : 'Save settings'}
          </button>
        </form>
      )}

      {/* Partner Co-Admin Access Tab (Owner Only) */}
      {tab === 'access' && isPrimaryOwner && (
        <div className="max-w-xl bg-[#060607] border border-white/10 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-[#F5F3EE]">Partner Admin Access</h2>
            <p className="mt-1 text-xs text-neutral-400 leading-relaxed">
              Grant your business partner full access to post items and receive instant order alerts. Ask him to sign in at <span className="font-mono text-[#F5F3EE]">#manage</span> and send you the ID displayed.
            </p>
          </div>

          <form onSubmit={handleAddPartner} className="space-y-3">
            <input
              type="text"
              required
              value={partnerUid}
              onChange={(e) => setPartnerUid(e.target.value)}
              placeholder="Partner Firebase User ID"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
            />
            <input
              type="text"
              value={partnerLabel}
              onChange={(e) => setPartnerLabel(e.target.value)}
              placeholder="Name (e.g. Co-Owner)"
              className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#F5F3EE] text-black"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Authorize partner
            </button>
          </form>

          <div className="space-y-2 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between text-xs py-2">
              <span className="text-[#F5F3EE]">{ADMIN_EMAIL}</span>
              <span className="text-neutral-500">Primary Owner</span>
            </div>
            {partnerAdmins.map((admin) => (
              <div
                key={admin.uid}
                className="flex items-center justify-between text-xs py-2 border-t border-white/[0.06]"
              >
                <div className="min-w-0">
                  <p className="text-[#F5F3EE]">{admin.label}</p>
                  <p className="font-mono text-neutral-500 truncate max-w-[260px]">{admin.uid}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await removePartnerAdmin(admin.uid);
                    setPartnerAdmins(await fetchPartnerAdmins());
                    showNotice('Partner access removed.');
                  }}
                  className="text-neutral-400 hover:text-red-400"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Product / Console Editor Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#060607] border border-white/10 rounded-xl p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <h2 className="text-xl font-semibold text-[#F5F3EE]">
                {editingId ? 'Edit listing' : 'Post fashion item or console'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 text-neutral-400 hover:text-[#F5F3EE]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              {error && (
                <div role="alert" className="px-4 py-3 rounded-lg bg-red-500/15 border border-red-500/40 text-xs text-red-200 leading-relaxed">
                  {error}
                </div>
              )}
              {notice && (
                <div className="px-4 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/35 text-xs text-emerald-300">
                  {notice}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">Title</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. PS5 Slim 1TB or Bone Hoodie"
                    className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">SKU</label>
                  <input
                    type="text"
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">Department</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ProductCategory })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] capitalize"
                  >
                    {ALLOWED_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">Type</label>
                  <input
                    type="text"
                    required
                    value={form.subcategory}
                    onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                    placeholder="Outerwear, Consoles, Games..."
                    className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">Status</label>
                  <select
                    value={form.condition}
                    onChange={(e) =>
                      setForm({ ...form, condition: e.target.value as ProductCondition })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
                  >
                    {ALLOWED_CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">
                    Price ({settings.currency})
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">Old price</label>
                  <input
                    type="number"
                    min={0}
                    value={form.compareAtPrice ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        compareAtPrice: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">Stock</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-300 mb-1.5">
                  Sizes / Options (comma-separated)
                </label>
                <input
                  type="text"
                  value={variantsText}
                  onChange={(e) => setVariantsText(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <label className="block text-xs text-neutral-300">
                    Front photo (syncs to every phone &amp; customer)
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#F5F3EE] text-black hover:bg-[#E6E2D8] cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{compressingFront ? 'Preparing...' : 'Upload photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={compressingFront}
                      className="hidden"
                      onChange={(e) => {
                        void handlePhotoUpload(e.target.files?.[0] ?? null, 'front');
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {form.imageUrl ? (
                  <div className="flex items-center gap-3 p-2.5 rounded-lg bg-black border border-white/15">
                    <div className="w-16 h-16 rounded-md overflow-hidden bg-neutral-900 shrink-0 border border-white/10">
                      <SafeImage
                        src={form.imageUrl}
                        alt={form.title || 'Selected front photo'}
                        category={form.category}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="font-medium text-[#F5F3EE]">
                        {form.imageUrl.startsWith('data:image/')
                          ? 'Uploaded photo ready for all devices'
                          : 'Selected photo URL'}
                      </p>
                      <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
                        {form.imageUrl.startsWith('data:image/')
                          ? 'Saved directly to your live store database'
                          : form.imageUrl}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, imageUrl: '' })}
                      className="px-2.5 py-1 text-[11px] text-neutral-400 hover:text-red-400"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-amber-300/90">
                    Tap <strong>Upload photo</strong> above to add your real product photo, or paste a link below.
                  </p>
                )}

                <input
                  type="text"
                  value={form.imageUrl.startsWith('data:') ? '' : form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder={
                    form.imageUrl.startsWith('data:')
                      ? 'Uploaded photo attached (paste URL here to replace)'
                      : 'Or paste an https:// image link'
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] placeholder-neutral-500"
                />
                <div className="flex flex-wrap gap-1.5">
                  {STUDIO_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setForm({ ...form, imageUrl: preset.url })}
                      className={`px-2.5 py-1 text-[11px] rounded border ${
                        form.imageUrl === preset.url
                          ? 'bg-[#F5F3EE] border-[#F5F3EE] text-black'
                          : 'border-white/15 text-neutral-400'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {form.category === 'fashion' && (
                <div className="space-y-4 pt-2 border-t border-white/10">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <label className="block text-xs text-neutral-300">
                        Back photo (optional — syncs to every phone)
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded border border-white/20 text-[#F5F3EE] hover:bg-white/10 cursor-pointer whitespace-nowrap">
                        <Upload className="w-3 h-3" />
                        <span>{compressingBack ? 'Preparing...' : 'Upload back'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={compressingBack}
                          className="hidden"
                          onChange={(e) => {
                            void handlePhotoUpload(e.target.files?.[0] ?? null, 'back');
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    {form.backImageUrl ? (
                      <div className="flex items-center gap-3 p-2 rounded-lg bg-black border border-white/15">
                        <div className="w-12 h-12 rounded overflow-hidden bg-neutral-900 shrink-0">
                          <SafeImage
                            src={form.backImageUrl}
                            alt="Selected back photo"
                            category={form.category}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="text-[11px] text-neutral-300 flex-1">
                          {form.backImageUrl.startsWith('data:image/')
                            ? 'Back photo ready for all devices'
                            : 'Back photo URL attached'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, backImageUrl: null })}
                          className="text-[11px] text-neutral-400 hover:text-red-400 px-2"
                        >
                          Remove
                        </button>
                      </div>
                    ) : null}
                    <input
                      type="text"
                      value={
                        form.backImageUrl && !form.backImageUrl.startsWith('data:')
                          ? form.backImageUrl
                          : ''
                      }
                      onChange={(e) =>
                        setForm({ ...form, backImageUrl: e.target.value.trim() || null })
                      }
                      placeholder={
                        form.backImageUrl?.startsWith('data:')
                          ? 'Uploaded back photo attached (paste URL here to replace)'
                          : 'Paste back photo URL or upload above'
                      }
                      className="w-full px-3.5 py-2 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] placeholder-neutral-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs text-neutral-300">
                        Video (.mp4/.webm — optional)
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded border border-white/20 text-[#F5F3EE] hover:bg-white/10 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>{videoFile ? videoFile.name.slice(0, 18) : 'Upload video'}</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          className="hidden"
                          onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
                        />
                      </label>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={form.videoUrl ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, videoUrl: e.target.value.trim() || null })
                        }
                        placeholder="Paste video link or leave blank"
                        className="flex-1 px-3.5 py-2 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE]"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, videoUrl: FASHION_TURNTABLE_VIDEO })}
                        className="px-3 py-2 text-xs rounded-lg border border-white/15 text-neutral-300 hover:text-white whitespace-nowrap"
                      >
                        Sample video
                      </button>
                    </div>
                    <p className="mt-1.5 text-[10px] text-neutral-500">
                      Uploaded photos automatically sync across every phone. Videos need a public web link to play on other visitors’ phones.
                    </p>
                  </div>

                  <TurntableVideoGenerator
                    initialFrontUrl={form.imageUrl}
                    initialBackUrl={form.backImageUrl ?? ''}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs text-neutral-300 mb-1.5">Description</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 text-sm text-neutral-300">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    className="accent-[#F5F3EE]"
                  />
                  Visible in store
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="accent-[#F5F3EE]"
                  />
                  Featured
                </label>
              </div>

              {error && (
                <div role="alert" className="px-4 py-3 rounded-lg bg-red-500/15 border border-red-500/40 text-xs text-red-200 leading-relaxed">
                  {error}
                </div>
              )}

              <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2.5 text-sm rounded-lg border border-white/15 text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct || compressingFront || compressingBack}
                  className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-[#F5F3EE] text-black disabled:opacity-50"
                >
                  {compressingFront || compressingBack
                    ? 'Preparing photo...'
                    : savingProduct
                    ? 'Saving...'
                    : editingId
                    ? 'Save changes'
                    : 'Publish item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
