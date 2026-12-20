import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowLeft, Lock, Search, ShoppingBag } from 'lucide-react';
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
  DEMO_PREVIEW_PRODUCTS,
  formatPrice,
  loadStoredCart,
  saveStoredCart,
} from './lib/catalog';
import { loadAllLocalMedia } from './lib/localMedia';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import { checkIsAdminRecord, fetchProducts, fetchStoreSettings } from './services/storeService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NeroBrand } from './components/NeroBrand';
import { SpaceIntro } from './components/SpaceIntro';
import { PortalLanding } from './components/PortalLanding';
import { FashionShowcase } from './components/FashionShowcase';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { GamingServicesSection } from './components/GamingServicesSection';
import { CartDrawer } from './components/CartDrawer';
import { TrackOrderView } from './components/TrackOrderView';
import { SellerHub } from './components/SellerHub';
import { WhatsAppButton } from './components/WhatsAppButton';

type GamingSubFilter = 'all' | 'Consoles' | 'Gear' | 'Games & Gear';

function NeroStoreApp() {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    const hash = window.location.hash.toLowerCase();
    return hash !== '#manage' && hash !== '#admin';
  });
  const [view, setView] = useState<AppView>(() => {
    const hash = window.location.hash.toLowerCase();
    return hash === '#manage' || hash === '#admin' ? 'admin' : 'home';
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [products, setProducts] = useState<Product[]>(DEMO_PREVIEW_PRODUCTS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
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
    try {
      const [live, localMedia] = await Promise.all([
        fetchProducts(includeInactive),
        loadAllLocalMedia(),
      ]);
      const defaultsCleared =
        typeof window !== 'undefined' &&
        window.localStorage.getItem('nero_catalog_emptied_v1') === 'true';
      const base = live.length > 0 ? live : defaultsCleared ? [] : DEMO_PREVIEW_PRODUCTS;
      const merged = base.map((item) => {
        const key = item.sku.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '-');
        const override = localMedia[key];
        if (!override) return item;
        return {
          ...item,
          imageUrl: item.imageUrl || override.frontUrl || '',
          backImageUrl: item.backImageUrl || override.backUrl || null,
          videoUrl: item.videoUrl || override.videoUrl || null,
        };
      });
      setProducts(merged);
    } catch {
      setProducts(DEMO_PREVIEW_PRODUCTS);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void fetchStoreSettings().then(setSettings);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void refreshCatalog(isAdmin);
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
          imageUrl: product.imageUrl,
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

  const allFashionProducts = useMemo(
    () =>
      products.filter(
        (p) => p.active && (p.category === 'fashion' || p.category === 'accessories'),
      ),
    [products],
  );

  const fashionProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allFashionProducts.filter((p) =>
      !q
        ? true
        : p.title.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
    );
  }, [allFashionProducts, searchQuery]);

  const fashionStartingPrice = useMemo(() => {
    if (allFashionProducts.length === 0) return undefined;
    const min = Math.min(...allFashionProducts.map((p) => p.price));
    return formatPrice(min, settings.currency);
  }, [allFashionProducts, settings.currency]);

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        isFashionView ? 'bg-[#F6F5F1] text-black' : 'bg-black text-[#F5F3EE]'
      }`}
    >
      {/* Space Warp Arrival Intro */}
      {showIntro && <SpaceIntro onComplete={() => setShowIntro(false)} />}

      {/* Exact 3-Zone Top Bar — NO public Seller Hub link */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-md border-b transition-colors duration-300 ${
          isFashionView
            ? 'bg-[#F6F5F1]/90 border-black/[0.08]'
            : 'bg-black/90 border-white/[0.08]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Custom Nero Bird + Astro-style wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="whitespace-nowrap shrink-0 focus-visible:outline-none rounded"
            aria-label="Nero fashion and gaming company home"
          >
            <NeroBrand tone={isFashionView ? 'dark' : 'light'} size="sm" />
          </button>

          {/* Zone 2: Clean single-line public nav */}
          <nav
            aria-label="Primary navigation"
            className={`hidden md:flex items-center gap-7 text-sm font-medium ${
              isFashionView ? 'text-neutral-600' : 'text-neutral-400'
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
                      ? 'text-black font-semibold'
                      : 'text-[#F5F3EE] font-semibold'
                    : isFashionView
                    ? 'hover:text-black'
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
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              isFashionView
                ? 'bg-black hover:bg-neutral-800 text-white'
                : 'bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">Cart ({cartCount})</span>
          </button>
        </div>
      </header>

      <main className="flex-1">
        {view === 'admin' ? (
          <SellerHub
            user={user}
            isAdmin={isAdmin}
            products={products}
            settings={settings}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onRefreshCatalog={() => refreshCatalog(true)}
            onDefaultsCleared={() => {
              try {
                window.localStorage.setItem('nero_catalog_emptied_v1', 'true');
              } catch {
                // Ignore storage errors
              }
            }}
            onDefaultsRestored={() => {
              try {
                window.localStorage.removeItem('nero_catalog_emptied_v1');
              } catch {
                // Ignore storage errors
              }
            }}
            onSettingsUpdated={setSettings}
          />
        ) : view === 'orders' ? (
          <TrackOrderView
            user={user}
            settings={settings}
            recentOrder={recentOrder}
            onSignIn={handleSignIn}
            onBrowseCatalog={() => navigate('home')}
          />
        ) : view === 'fashion' ? (
          /* FASHION — Interactive moody detail showcase slider + full brand/detail/price collection grid */
          <div className="bg-[#F6F5F1] text-black">
            {!loadingCatalog && allFashionProducts.length > 0 && (
              <FashionShowcase
                products={allFashionProducts}
                currency={settings.currency}
                onAddToCart={addToCart}
                onSelectProduct={setSelectedProduct}
              />
            )}

            <section className="border-b border-black/[0.08]">
              <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-3 max-w-xl">
                  <button
                    type="button"
                    onClick={() => navigate('home')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-black"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to home
                  </button>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-black leading-[1.08]">
                    Nero Fashion
                  </h1>
                  <p className="text-sm text-neutral-600 leading-relaxed">
                    Structured outerwear, heavyweight hoodies, knitwear, and everyday statement pieces with full sizing, garment details, and transparent pricing.
                  </p>
                </div>

                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search hoodies, jackets, sneakers..."
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-black/15 rounded-lg text-black placeholder-neutral-400 focus:outline-none focus:border-black"
                  />
                </div>
              </div>
            </section>

            <section className="max-w-7xl mx-auto px-6 py-14 sm:py-16">
              <div className="flex items-center justify-between mb-8">
                <h2 className="font-display text-2xl font-semibold text-black">Collection</h2>
                <span className="text-xs font-mono text-neutral-500 tabular-nums">
                  {fashionProducts.length} pieces
                </span>
              </div>

              {loadingCatalog ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="aspect-[4/5] rounded-xl bg-black/5 animate-pulse" />
                  ))}
                </div>
              ) : fashionProducts.length === 0 ? (
                <p className="py-12 text-center text-sm text-neutral-600">
                  No clothing pieces match your search.
                </p>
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
                  <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F5F3EE]">
                    Nero Gaming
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

              {loadingCatalog ? (
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="aspect-[4/5] rounded-xl bg-[#060607] animate-pulse" />
                  ))}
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
            fashionStartingPrice={fashionStartingPrice}
            onSelectFashion={() => navigate('fashion')}
            onSelectGaming={() => navigate('gaming')}
          />
        )}
      </main>

      {/* Clean Footer with discreet private owner padlock (no public "Seller Hub" text) */}
      <footer
        className={`border-t transition-colors duration-300 ${
          isFashionView
            ? 'border-black/[0.08] bg-[#F6F5F1] text-neutral-600'
            : 'border-white/[0.08] bg-black text-neutral-500'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 pt-8 pb-20 sm:pb-16 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:pr-44">
          <div className="flex items-center gap-2.5">
            <span>© {new Date().getFullYear()} Nero fashion and gaming company</span>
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
