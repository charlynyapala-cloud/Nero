import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  MessageCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  type AppView,
  type CartItem,
  type Order,
  type Product,
  type StoreSettings,
} from './types/store';
import {
  buildWhatsAppUrl,
  DEFAULT_STORE_SETTINGS,
  getProductCoverImage,
  loadStoredCart,
  saveStoredCart,
} from './lib/catalog';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import { checkIsAdminRecord, fetchProducts, fetchStoreSettings } from './services/storeService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NeroAstroWordmark, NeroBrand } from './components/NeroBrand';
import { SpaceIntro } from './components/SpaceIntro';
import { PortalLanding } from './components/PortalLanding';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { GamingServicesSection } from './components/GamingServicesSection';
import { CartDrawer } from './components/CartDrawer';
import { TrackOrderView } from './components/TrackOrderView';
import { WhatsAppButton } from './components/WhatsAppButton';
import { BackgroundMusic } from './components/BackgroundMusic';

const SellerHub = lazy(() =>
  import('./components/SellerHub').then((mod) => ({ default: mod.SellerHub })),
);

type GamingSubFilter = 'all' | 'Consoles' | 'Gear' | 'Games & Gear';

function NeroStoreApp() {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    const hash = window.location.hash.toLowerCase();
    if (hash === '#manage' || hash === '#admin') return false;
    try {
      return window.sessionStorage.getItem('nero_intro_seen') !== '1';
    } catch {
      return true;
    }
  });
  const [view, setView] = useState<AppView>(() => {
    const hash = window.location.hash.toLowerCase();
    return hash === '#manage' || hash === '#admin' ? 'admin' : 'home';
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [fashionSubFilter, setFashionSubFilter] = useState<string>('all');
  const [gamingFilter, setGamingFilter] = useState<GamingSubFilter>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => loadStoredCart());
  const [cartOpen, setCartOpen] = useState(false);
  const [recentOrder, setRecentOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2400);
  }, []);

  useEffect(() => {
    saveStoredCart(cart);
  }, [cart]);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.toLowerCase();
      if (h === '#manage' || h === '#admin') {
        setShowIntro(false);
        setView('admin');
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        const byEmail = nextUser.email?.toLowerCase() === ADMIN_EMAIL;
        const byRecord = byEmail ? true : await checkIsAdminRecord(nextUser.uid);
        setIsAdmin(byRecord);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshCatalog = useCallback(async (includeInactive = false) => {
    setLoadingCatalog(true);
    setCatalogError('');
    try {
      const live = await fetchProducts(includeInactive);
      setProducts(live);
    } catch (err) {
      setProducts([]);
      setCatalogError(
        err instanceof Error ? err.message : 'Unable to load products from the database.',
      );
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void fetchStoreSettings().then(setSettings);
    void refreshCatalog(false);
  }, [refreshCatalog]);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    void refreshCatalog(true);
  }, [authReady, isAdmin, refreshCatalog]);

  const handleSignIn = async (): Promise<User | null> => {
    try {
      return await signInWithGoogle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sign-in cancelled.');
      return null;
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setIsAdmin(false);
    showToast('Signed out.');
  };

  const addToCart = (product: Product, variant = '', quantity = 1) => {
    const chosenVariant = variant || product.variants[0] || '';
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === product.id && item.variant === chosenVariant,
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: Math.min(product.stock || 99, updated[idx].quantity + quantity),
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          title: product.title,
          price: product.price,
          quantity,
          variant: chosenVariant,
          imageUrl: getProductCoverImage(product),
        },
      ];
    });
    showToast(`Added ${product.title} to cart`);
  };

  const updateCartQty = (productId: string, variant: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variant === variant
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeCartItem = (productId: string, variant: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variant === variant)),
    );
  };

  const fashionAllProducts = useMemo(() => {
    return products.filter(
      (p) => p.active && (p.category === 'fashion' || p.category === 'accessories'),
    );
  }, [products]);

  const fashionSubcategories = useMemo(() => {
    const seen = new Set<string>();
    for (const item of fashionAllProducts) {
      const sub = item.subcategory.trim();
      if (sub) seen.add(sub);
    }
    return Array.from(seen).slice(0, 3);
  }, [fashionAllProducts]);

  const fashionProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fashionAllProducts
      .filter((p) =>
        fashionSubFilter === 'all'
          ? true
          : p.subcategory.toLowerCase() === fashionSubFilter.toLowerCase(),
      )
      .filter((p) =>
        !q
          ? true
          : p.title.toLowerCase().includes(q) || p.subcategory.toLowerCase().includes(q),
      );
  }, [fashionAllProducts, fashionSubFilter, searchQuery]);

  const gamingProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => p.active && p.category === 'gaming')
      .filter((p) =>
        gamingFilter === 'all'
          ? true
          : p.subcategory.toLowerCase() === gamingFilter.toLowerCase(),
      )
      .filter((p) =>
        !q
          ? true
          : p.title.toLowerCase().includes(q) || p.subcategory.toLowerCase().includes(q),
      );
  }, [products, searchQuery, gamingFilter]);

  const isFashionView = view === 'fashion';
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const navigate = (next: AppView) => {
    setView(next);
    setSearchQuery('');
    setFashionSubFilter('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        isFashionView ? 'bg-[#EAE9E4] text-[#0D0D0E]' : 'bg-black text-[#F5F3EE]'
      }`}
    >
      {/* Space Warp Arrival Intro */}
      {showIntro && (
        <SpaceIntro
          onComplete={() => {
            try {
              window.sessionStorage.setItem('nero_intro_seen', '1');
            } catch {
              // Ignore storage errors inside restricted WebViews
            }
            setShowIntro(false);
          }}
        />
      )}

      {/* Exact 3-Zone Top Bar — NO public Seller Hub link */}
      <header
        className={`sticky top-0 z-30 md:backdrop-blur-md border-b transition-colors duration-300 ${
          isFashionView
            ? 'bg-[#EAE9E4]/95 border-black/10'
            : 'bg-black/95 md:bg-black/90 border-white/[0.08]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Custom Nero Bird + wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="whitespace-nowrap shrink-0 focus-visible:outline-none rounded"
            aria-label="nero fashion and gaming company home"
          >
            <NeroBrand tone={isFashionView ? 'dark' : 'light'} size="sm" />
          </button>

          {/* Zone 2: Clean single-line public nav */}
          <nav
            aria-label="Primary navigation"
            className={`hidden md:flex items-center gap-7 text-sm font-medium ${
              isFashionView
                ? 'font-mono text-[11px] uppercase tracking-[0.18em] text-neutral-600'
                : 'text-neutral-400'
            }`}
          >
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'fashion', label: 'Fashion' },
                { id: 'gaming', label: 'Gaming' },
                { id: 'orders', label: 'Orders' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  view === item.id
                    ? isFashionView
                      ? 'text-[#0D0D0E] font-semibold'
                      : 'text-[#F5F3EE] font-semibold'
                    : isFashionView
                    ? 'hover:text-[#0D0D0E]'
                    : 'hover:text-[#F5F3EE]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isFashionView
                ? 'bg-[#0D0D0E] hover:bg-neutral-800 text-white rounded-none'
                : 'bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black rounded-lg'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">Cart ({cartCount})</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {view === 'admin' ? (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center bg-black text-neutral-400 text-xs font-mono uppercase tracking-[0.2em]">
                Loading console...
              </div>
            }
          >
            <SellerHub
              user={user}
              isAdmin={isAdmin}
              products={products}
              settings={settings}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onRefreshCatalog={() => refreshCatalog(true)}
              onSettingsUpdated={setSettings}
            />
          </Suspense>
        ) : view === 'orders' ? (
          <TrackOrderView
            user={user}
            settings={settings}
            recentOrder={recentOrder}
            onSignIn={handleSignIn}
            onBrowseCatalog={() => navigate('home')}
          />
        ) : view === 'fashion' ? (
          /* FASHION — Warm stone & obsidian editorial lookbook theme matching reference */
          <div className="bg-[#EAE9E4] text-[#0D0D0E]">
            {/* Top Editorial Hero Banner */}
            <section className="border-b border-black/10">
              <div className="max-w-7xl mx-auto px-6 pt-8 pb-12 sm:py-14 flex flex-col gap-10">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => navigate('home')}
                      className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.18em] text-neutral-600 hover:text-black"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Back to home
                    </button>
                    <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-neutral-700 leading-relaxed pt-2">
                      Trend fade,
                      <br />
                      style stays
                    </p>
                    <div className="w-8 h-[1.5px] bg-[#0D0D0E]" />
                  </div>

                  <div className="text-right hidden sm:block pt-8">
                    <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-neutral-700 leading-relaxed">
                      <span className="lowercase">nero</span>
                      <br />
                      Collection
                      <br />
                      {new Date().getFullYear()}
                    </p>
                    <div className="w-8 h-[1.5px] bg-[#0D0D0E] ml-auto mt-3" />
                  </div>
                </div>

                {/* Oversized Bold Backdrop Wordmark matching logo */}
                <div className="py-2 sm:py-6 text-center overflow-hidden">
                  <h1 className="sr-only">nero</h1>
                  <NeroAstroWordmark
                    className="w-[74vw] max-w-[760px] h-auto mx-auto select-none"
                    color="#0D0D0E"
                  />
                </div>

                {/* Bottom Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="flex flex-wrap items-center gap-5">
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('fashion-collection')
                          ?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="px-7 py-3.5 bg-[#0D0D0E] hover:bg-neutral-800 text-white text-[11px] font-mono uppercase tracking-[0.18em] transition-colors"
                    >
                      Shop now
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFashionSubFilter('all');
                        setSearchQuery('');
                        document
                          .getElementById('fashion-collection')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#0D0D0E] border-b border-[#0D0D0E] pb-1 hover:opacity-70 transition-opacity"
                    >
                      Explore collection
                    </button>
                  </div>

                  <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-neutral-600 tabular-nums">
                    {fashionAllProducts.length} pieces available
                  </span>
                </div>
              </div>
            </section>

            {/* High-Contrast Black Category Strip */}
            <section className="bg-[#0B0B0C] text-[#F5F3EE] border-b border-black/15">
              <div className="max-w-7xl mx-auto px-6 py-8 sm:py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <button
                  type="button"
                  onClick={() => {
                    setFashionSubFilter('all');
                    document
                      .getElementById('fashion-collection')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`text-left p-5 border transition-colors flex flex-col justify-between gap-4 ${
                    fashionSubFilter === 'all'
                      ? 'border-[#F5F3EE] bg-white/[0.06]'
                      : 'border-white/10 hover:border-white/35'
                  }`}
                >
                  <div>
                    <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
                      All Pieces
                    </h2>
                    <p className="mt-1.5 text-xs text-neutral-400 leading-relaxed">
                      Every published item across the live nero wardrobe.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-[#F5F3EE]">
                    View all <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                {fashionSubcategories.map((sub) => {
                  const active = fashionSubFilter.toLowerCase() === sub.toLowerCase();
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => {
                        setFashionSubFilter(sub);
                        document
                          .getElementById('fashion-collection')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={`text-left p-5 border transition-colors flex flex-col justify-between gap-4 ${
                        active
                          ? 'border-[#F5F3EE] bg-white/[0.06]'
                          : 'border-white/10 hover:border-white/35'
                      }`}
                    >
                      <div>
                        <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
                          {sub}
                        </h2>
                        <p className="mt-1.5 text-xs text-neutral-400 leading-relaxed">
                          Curated {sub.toLowerCase()} pieces ready for delivery.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-[#F5F3EE]">
                        Shop {sub} <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Live Fashion Collection Section */}
            <section id="fashion-collection" className="max-w-7xl mx-auto px-6 py-14 sm:py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 mb-8 border-b border-black/10">
                <div>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight uppercase text-[#0D0D0E]">
                    {fashionSubFilter === 'all' ? 'Archive' : fashionSubFilter}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search hoodies, shoes, jackets..."
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-black/20 text-[#0D0D0E] placeholder-neutral-400 focus:outline-none focus:border-black"
                    />
                  </div>
                  <span className="text-xs font-mono uppercase tracking-wider text-neutral-600 tabular-nums">
                    {fashionProducts.length} pieces
                  </span>
                </div>
              </div>

              {catalogError ? (
                <div className="p-6 bg-red-500/10 border border-red-500/30 text-sm text-red-800">
                  {catalogError}
                </div>
              ) : loadingCatalog ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="aspect-[4/5] bg-black/5 animate-pulse" />
                  ))}
                </div>
              ) : fashionProducts.length === 0 ? (
                <div className="p-12 border border-black/15 bg-white text-center text-sm text-neutral-600 space-y-3">
                  <p>No fashion pieces listed yet.</p>
                  {(fashionSubFilter !== 'all' || searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setFashionSubFilter('all');
                        setSearchQuery('');
                      }}
                      className="px-5 py-2.5 bg-[#0D0D0E] text-white text-[11px] font-mono uppercase tracking-wider"
                    >
                      Show all items
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {fashionProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      currency={settings.currency}
                      surface="light"
                      onSelect={setSelectedProduct}
                      onQuickAdd={(p) => addToCart(p)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Bottom 4-Column Service & Trust Strip matching reference */}
            <section className="border-t border-black/10 bg-[#EAE9E4]">
              <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8">
                <div className="flex items-start gap-3">
                  <Truck className="w-5 h-5 text-[#0D0D0E] shrink-0 mt-0.5 stroke-[1.5]" />
                  <div>
                    <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#0D0D0E]">
                      Fast Delivery
                    </p>
                    <p className="mt-1 text-xs text-neutral-600">Quick &amp; safe dispatch</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MessageCircle className="w-5 h-5 text-[#0D0D0E] shrink-0 mt-0.5 stroke-[1.5]" />
                  <div>
                    <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#0D0D0E]">
                      Direct Support
                    </p>
                    <p className="mt-1 text-xs text-neutral-600">Instant WhatsApp assistance</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#0D0D0E] shrink-0 mt-0.5 stroke-[1.5]" />
                  <div>
                    <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#0D0D0E]">
                      Quality Assured
                    </p>
                    <p className="mt-1 text-xs text-neutral-600">Value in every detail</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-[#0D0D0E] shrink-0 mt-0.5 stroke-[1.5]" />
                  <div>
                    <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#0D0D0E]">
                      Secure Checkout
                    </p>
                    <p className="mt-1 text-xs text-neutral-600">Saved to your nero account</p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        ) : view === 'gaming' ? (
          /* GAMING — Dark Void Consoles, Games, Hiring, Repairs & Jailbreaking */
          <div className="bg-black text-[#F5F3EE]">
            <section className="max-w-7xl mx-auto px-6 py-12 sm:py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => navigate('home')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-[#F5F3EE]"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to portals
                  </button>
                  <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F5F3EE] flex flex-wrap items-baseline gap-3">
                    <NeroAstroWordmark className="h-7 sm:h-9 w-auto translate-y-[0.04em]" color="#F5F3EE" />
                    <span>Gaming</span>
                  </h1>
                  <p className="text-sm text-neutral-400 max-w-lg">
                    Consoles for sale, game sales &amp; installs, console hiring, jailbreaking, and fast hardware repairs priced in Kenyan Shillings.
                  </p>
                </div>

                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search PS5, PS4, controllers..."
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#060607] border border-white/15 rounded-lg text-[#F5F3EE] placeholder-neutral-600 focus:outline-none focus:border-[#F5F3EE]"
                  />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div className="inline-flex items-center gap-1 p-1 bg-[#060607] border border-white/10 rounded-lg">
                  {(['all', 'Consoles', 'Gear', 'Games & Gear'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setGamingFilter(tab)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        gamingFilter === tab
                          ? 'bg-[#F5F3EE] text-black'
                          : 'text-neutral-400 hover:text-[#F5F3EE]'
                      }`}
                    >
                      {tab === 'all' ? 'All gaming' : tab}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    document.getElementById('service-form')?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="text-xs font-medium text-[#25D366] hover:underline whitespace-nowrap"
                >
                  Need a repair or console hire? Jump to form →
                </button>
              </div>

              {catalogError ? (
                <div className="mt-8 p-6 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
                  {catalogError}
                </div>
              ) : loadingCatalog ? (
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="aspect-[4/5] rounded-xl bg-[#060607] animate-pulse" />
                  ))}
                </div>
              ) : gamingProducts.length === 0 ? (
                <div className="mt-8 p-12 rounded-xl border border-white/10 bg-[#060607] text-center text-sm text-neutral-400">
                  No gaming items listed yet.
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {gamingProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      currency={settings.currency}
                      surface="dark"
                      onSelect={setSelectedProduct}
                      onQuickAdd={(p) => addToCart(p)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Repairs, Console Hiring, Jailbreaking & Games Section */}
            <GamingServicesSection
              user={user}
              settings={settings}
              onSignIn={handleSignIn}
            />
          </div>
        ) : (
          /* HOME — Auto-scrolling spotlight showcase settling into the 50/50 split screen */
          <PortalLanding
            autoScrollStart={!showIntro}
            onSelectFashion={() => navigate('fashion')}
            onSelectGaming={() => navigate('gaming')}
          />
        )}
      </main>

      {/* Clean Footer with discreet private owner padlock (no public "Seller Hub" text) */}
      <footer
        className={`border-t transition-colors duration-300 ${
          isFashionView
            ? 'border-black/10 bg-[#EAE9E4] text-neutral-600'
            : 'border-white/[0.08] bg-black text-neutral-500'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 pt-8 pb-24 sm:pb-24 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5">
            <span>© {new Date().getFullYear()} nero fashion and gaming company</span>
            <button
              type="button"
              onClick={() => {
                window.location.hash = 'manage';
                setView('admin');
              }}
              aria-label="Private staff access"
              className="opacity-25 hover:opacity-80 transition-opacity p-1"
            >
              <Lock className="w-3 h-3" />
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <a
              href={buildWhatsAppUrl(settings.whatsappNumber, settings.whatsappGreeting)}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline font-medium"
              style={{ color: isFashionView ? '#107c39' : '#25D366' }}
            >
              WhatsApp Line 1
            </a>
            <a
              href={buildWhatsAppUrl(settings.whatsappNumberSecondary, settings.whatsappGreeting)}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline font-medium"
              style={{ color: isFashionView ? '#107c39' : '#25D366' }}
            >
              WhatsApp Line 2
            </a>
          </div>
        </div>
      </footer>

      <ProductDetailModal
        product={selectedProduct}
        currency={settings.currency}
        settings={settings}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={addToCart}
      />

      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        products={products}
        settings={settings}
        user={user}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={() => setCart([])}
        onSignIn={handleSignIn}
        onOrderCreated={(order) => setRecentOrder(order)}
        onViewOrders={() => navigate('orders')}
      />

      <WhatsAppButton
        primaryNumber={settings.whatsappNumber}
        secondaryNumber={settings.whatsappNumberSecondary}
        greeting={settings.whatsappGreeting}
      />

      <BackgroundMusic isLightTheme={isFashionView} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#111113] border border-white/15 text-xs font-medium text-[#F5F3EE] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NeroStoreApp />
    </ErrorBoundary>
  );
}
