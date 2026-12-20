import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  ALLOWED_CATEGORIES,
  ALLOWED_CONDITIONS,
  ALLOWED_CURRENCIES,
  FIELD_LIMITS,
  SKU_PATTERN,
  type AdminRecord,
  type CartItem,
  type CheckoutFormInput,
  type CurrencyCode,
  type Order,
  type OrderStatus,
  type Product,
  type ProductInput,
  type ServiceRequest,
  type ServiceRequestInput,
  type ServiceRequestStatus,
  type StoreSettings,
} from '../types/store';
import { cleanWhatsappNumber, DEFAULT_STORE_SETTINGS } from '../lib/catalog';
import { isValidImageDataUrl } from '../lib/imageCompressor';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';

const VALID_MEDIA_URL = (url: string | null | undefined): string => {
  const trimmed = (url ?? '').trim().slice(0, FIELD_LIMITS.imageUrlMax);
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    /^\/src\/assets\/images\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(trimmed) ||
    /^\/assets\/aistudio\/[a-zA-Z0-9_.-]+\.(mp4|webm|jpg|jpeg|png|webp)$/.test(trimmed)
  ) {
    return trimmed;
  }
  return '';
};

const VALID_PRODUCT_IMAGE_URL = (url: string | null | undefined): string => {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:')) {
    return isValidImageDataUrl(trimmed) ? trimmed : '';
  }
  return VALID_MEDIA_URL(trimmed);
};

function sanitizeSku(raw: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '-')
    .slice(0, FIELD_LIMITS.skuMax);
  if (!cleaned || !SKU_PATTERN.test(cleaned)) {
    return `NR-${Date.now().toString(36).toUpperCase()}`;
  }
  return cleaned;
}

export function sanitizeProductInput(input: ProductInput): ProductInput {
  const title = input.title.trim().slice(0, FIELD_LIMITS.titleMax);
  const subcategory = (input.subcategory.trim() || 'General').slice(0, FIELD_LIMITS.subcategoryMax);
  const description = input.description.trim().slice(0, FIELD_LIMITS.descriptionMax);
  const price = Math.max(0, Math.min(FIELD_LIMITS.priceMax, Number(input.price) || 0));
  const compareRaw =
    input.compareAtPrice === undefined ||
    input.compareAtPrice === null ||
    Number.isNaN(Number(input.compareAtPrice))
      ? null
      : Math.max(0, Math.min(FIELD_LIMITS.priceMax, Number(input.compareAtPrice)));
  const stock = Math.max(0, Math.min(FIELD_LIMITS.stockMax, Math.floor(Number(input.stock) || 0)));
  const category = ALLOWED_CATEGORIES.includes(input.category) ? input.category : 'fashion';
  const condition = ALLOWED_CONDITIONS.includes(input.condition) ? input.condition : 'New';
  const variants = input.variants
    .map((v) => v.trim().slice(0, FIELD_LIMITS.variantItemMax))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.variantsMax);
  const backImageUrl = VALID_PRODUCT_IMAGE_URL(input.backImageUrl);
  const videoUrl = VALID_MEDIA_URL(input.videoUrl);

  return {
    title,
    category,
    subcategory,
    description,
    price,
    compareAtPrice: compareRaw,
    stock,
    condition,
    variants,
    imageUrl: VALID_PRODUCT_IMAGE_URL(input.imageUrl),
    backImageUrl: backImageUrl || null,
    videoUrl: videoUrl || null,
    sku: sanitizeSku(input.sku),
    featured: Boolean(input.featured),
    active: Boolean(input.active),
  };
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function generateCode(prefix: string): string {
  const num = Math.floor(10000 + Math.random() * 89999);
  return `${prefix}-${num}`;
}

export async function fetchProducts(includeInactive = false): Promise<Product[]> {
  const path = 'products';
  try {
    const q = includeInactive
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('active', '==', true), limit(100));
    const snap = await getDocs(q);
    const items: Product[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        title: String(d.title ?? ''),
        category: d.category,
        subcategory: String(d.subcategory ?? ''),
        description: String(d.description ?? ''),
        price: Number(d.price ?? 0),
        compareAtPrice: d.compareAtPrice ?? null,
        stock: Number(d.stock ?? 0),
        condition: d.condition,
        variants: Array.isArray(d.variants) ? d.variants.map(String) : [],
        imageUrl: String(d.imageUrl ?? ''),
        backImageUrl: d.backImageUrl ? String(d.backImageUrl) : null,
        videoUrl: d.videoUrl ? String(d.videoUrl) : null,
        sku: String(d.sku ?? ''),
        featured: Boolean(d.featured),
        active: Boolean(d.active),
        ownerUid: String(d.ownerUid ?? ''),
        createdAt: d.createdAt ?? null,
        updatedAt: d.updatedAt ?? null,
      };
    });
    return items.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      const aMs = a.createdAt?.toMillis?.() ?? 0;
      const bMs = b.createdAt?.toMillis?.() ?? 0;
      return bMs - aMs;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createProduct(input: ProductInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in as an authorized nero admin first.');
  const rawImage = input.imageUrl.trim();
  const rawBack = (input.backImageUrl ?? '').trim();
  if (rawImage.includes('image_31aa5883.png')) {
    throw new Error('Please upload your original product photo instead of the chrome mannequin placeholder.');
  }
  const data = sanitizeProductInput(input);
  if (rawImage && !data.imageUrl) {
    throw new Error('Cover photo upload is invalid or too large. Please choose a JPG, PNG, or WebP photo.');
  }
  if (rawBack && !data.backImageUrl) {
    throw new Error('Back photo upload is invalid or too large. Please choose a JPG, PNG, or WebP photo.');
  }
  if (data.title.length < FIELD_LIMITS.titleMin) {
    throw new Error('Product title must be at least 2 characters.');
  }
  if (data.description.length < FIELD_LIMITS.descriptionMin) {
    throw new Error('Please add a short product description.');
  }

  const productId = generateId('prod');
  const path = `products/${productId}`;
  try {
    await setDoc(doc(db, 'products', productId), {
      ...data,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return productId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(
  productId: string,
  input: ProductInput,
  options?: { updateImage?: boolean; updateBackImage?: boolean },
): Promise<void> {
  const data = sanitizeProductInput(input);
  const updatePayload: Record<string, unknown> = {
    title: data.title,
    category: data.category,
    subcategory: data.subcategory,
    description: data.description,
    price: data.price,
    compareAtPrice: data.compareAtPrice ?? null,
    stock: data.stock,
    condition: data.condition,
    variants: data.variants,
    videoUrl: data.videoUrl ?? null,
    sku: data.sku,
    featured: data.featured,
    active: data.active,
    updatedAt: serverTimestamp(),
  };

  if (options?.updateImage) {
    const rawImage = input.imageUrl.trim();
    if (rawImage.includes('image_31aa5883.png')) {
      throw new Error('Please upload your original product photo instead of the chrome mannequin placeholder.');
    }
    if (rawImage && !data.imageUrl) {
      throw new Error('Cover photo upload is invalid or too large. Please choose a JPG, PNG, or WebP photo.');
    }
    updatePayload.imageUrl = data.imageUrl;
  }

  if (options?.updateBackImage) {
    const rawBack = (input.backImageUrl ?? '').trim();
    if (rawBack && !data.backImageUrl) {
      throw new Error('Back photo upload is invalid or too large. Please choose a JPG, PNG, or WebP photo.');
    }
    updatePayload.backImageUrl = data.backImageUrl ?? null;
  }

  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const path = 'storeSettings/main';
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'main'));
    if (!snap.exists()) {
      return { ...DEFAULT_STORE_SETTINGS };
    }
    const d = snap.data();
    const currency: CurrencyCode = ALLOWED_CURRENCIES.includes(d.currency) ? d.currency : 'KES';
    return {
      storeName: String(d.storeName ?? DEFAULT_STORE_SETTINGS.storeName),
      tagline: String(d.tagline ?? DEFAULT_STORE_SETTINGS.tagline),
      currency,
      whatsappNumber: cleanWhatsappNumber(
        String(d.whatsappNumber ?? DEFAULT_STORE_SETTINGS.whatsappNumber),
      ),
      whatsappNumberSecondary: cleanWhatsappNumber(
        String(d.whatsappNumberSecondary ?? DEFAULT_STORE_SETTINGS.whatsappNumberSecondary),
      ),
      whatsappGreeting: String(d.whatsappGreeting ?? DEFAULT_STORE_SETTINGS.whatsappGreeting),
      shippingFee: Math.max(0, Number(d.shippingFee ?? DEFAULT_STORE_SETTINGS.shippingFee)),
      freeShippingThreshold: Math.max(
        0,
        Number(d.freeShippingThreshold ?? DEFAULT_STORE_SETTINGS.freeShippingThreshold),
      ),
      ownerUid: String(d.ownerUid ?? ''),
      updatedAt: d.updatedAt ?? null,
    };
  } catch {
    return { ...DEFAULT_STORE_SETTINGS };
  }
}

export async function saveStoreSettings(
  settings: Omit<StoreSettings, 'ownerUid' | 'updatedAt'>,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in as an authorized nero admin first.');
  const path = 'storeSettings/main';
  const payload = {
    storeName: (settings.storeName.trim() || 'nero').slice(0, FIELD_LIMITS.storeNameMax),
    tagline: (settings.tagline.trim() || DEFAULT_STORE_SETTINGS.tagline).slice(
      0,
      FIELD_LIMITS.taglineMax,
    ),
    currency: ALLOWED_CURRENCIES.includes(settings.currency) ? settings.currency : 'KES',
    whatsappNumber: cleanWhatsappNumber(settings.whatsappNumber),
    whatsappNumberSecondary: cleanWhatsappNumber(settings.whatsappNumberSecondary),
    whatsappGreeting: (settings.whatsappGreeting.trim() || DEFAULT_STORE_SETTINGS.whatsappGreeting).slice(
      0,
      FIELD_LIMITS.whatsappGreetingMax,
    ),
    shippingFee: Math.max(0, Math.min(1000000, Number(settings.shippingFee) || 0)),
    freeShippingThreshold: Math.max(0, Math.min(100000000, Number(settings.freeShippingThreshold) || 0)),
    ownerUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'storeSettings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function placeOrder(
  items: CartItem[],
  form: CheckoutFormInput,
  settings: StoreSettings,
): Promise<Order> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Please sign in with Google to save your order.');
  }
  const cleanItems: CartItem[] = items.slice(0, FIELD_LIMITS.orderItemsMax).map((item) => ({
    productId: item.productId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || 'item',
    title: item.title.trim().slice(0, FIELD_LIMITS.titleMax),
    price: Math.max(0, Math.min(FIELD_LIMITS.priceMax, Number(item.price) || 0)),
    quantity: Math.max(1, Math.min(1000, Math.floor(Number(item.quantity) || 1))),
    variant: item.variant.trim().slice(0, FIELD_LIMITS.variantItemMax),
    imageUrl: item.imageUrl.startsWith('data:') ? '' : VALID_MEDIA_URL(item.imageUrl),
  }));

  if (cleanItems.length === 0) throw new Error('Your cart is empty.');

  const customerName = form.customerName.trim().slice(0, FIELD_LIMITS.customerNameMax);
  const phone = form.phone.trim().slice(0, FIELD_LIMITS.phoneMax);
  const address = form.address.trim().slice(0, FIELD_LIMITS.addressMax);
  const city = form.city.trim().slice(0, FIELD_LIMITS.cityMax);
  const notes = form.notes.trim().slice(0, FIELD_LIMITS.notesMax);

  if (customerName.length < FIELD_LIMITS.customerNameMin) throw new Error('Please enter your full name.');
  if (phone.length < FIELD_LIMITS.phoneMin) throw new Error('Please enter a valid phone number.');
  if (address.length < FIELD_LIMITS.addressMin || city.length < FIELD_LIMITS.cityMin) {
    throw new Error('Please provide your delivery address and city.');
  }

  const subtotal = Number(cleanItems.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2));
  const shippingFee =
    settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const total = Number((subtotal + shippingFee).toFixed(2));

  const orderId = generateId('ord');
  const orderNumber = generateCode('NR');
  const payload = {
    orderNumber,
    buyerUid: user.uid,
    buyerEmail: (user.email ?? '').slice(0, 120),
    customerName,
    phone,
    address,
    city,
    notes,
    paymentMethod: form.paymentMethod,
    currency: settings.currency,
    subtotal,
    shippingFee,
    total,
    items: cleanItems,
    status: 'pending' as OrderStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', orderId), payload);
    return { id: orderId, ...payload, createdAt: null, updatedAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function createServiceRequest(input: ServiceRequestInput): Promise<ServiceRequest> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Please sign in with Google to submit your service request.');
  }

  const consoleModel = input.consoleModel.trim().slice(0, 80);
  const issueCategory = input.issueCategory.trim().slice(0, 80);
  const description = input.description.trim().slice(0, 1000);
  const customerName = input.customerName.trim().slice(0, 100);
  const phone = input.phone.trim().slice(0, 30);
  const preferredDate = input.preferredDate.trim().slice(0, 40);

  if (description.length < 5) {
    throw new Error('Please describe your issue or request in a bit more detail.');
  }
  if (customerName.length < 2 || phone.length < 5) {
    throw new Error('Please enter your name and phone number.');
  }

  const requestId = generateId('srv');
  const requestNumber = generateCode('SRV');
  const payload = {
    requestNumber,
    requesterUid: user.uid,
    serviceType: input.serviceType,
    consoleModel: consoleModel || 'Console',
    issueCategory: issueCategory || 'General',
    description,
    customerName,
    phone,
    preferredDate,
    status: 'new' as ServiceRequestStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'serviceRequests', requestId), payload);
    return { id: requestId, ...payload, createdAt: null, updatedAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `serviceRequests/${requestId}`);
  }
}

function mapOrderDoc(id: string, d: Record<string, unknown>): Order {
  return {
    id,
    orderNumber: String(d.orderNumber ?? ''),
    buyerUid: String(d.buyerUid ?? ''),
    buyerEmail: String(d.buyerEmail ?? ''),
    customerName: String(d.customerName ?? ''),
    phone: String(d.phone ?? ''),
    address: String(d.address ?? ''),
    city: String(d.city ?? ''),
    notes: String(d.notes ?? ''),
    paymentMethod: d.paymentMethod === 'whatsapp_transfer' ? 'whatsapp_transfer' : 'cod',
    currency: ALLOWED_CURRENCIES.includes(d.currency as CurrencyCode) ? (d.currency as CurrencyCode) : 'KES',
    subtotal: Number(d.subtotal ?? 0),
    shippingFee: Number(d.shippingFee ?? 0),
    total: Number(d.total ?? 0),
    items: Array.isArray(d.items) ? (d.items as CartItem[]) : [],
    status: (d.status as OrderStatus) ?? 'pending',
    createdAt: (d.createdAt as Order['createdAt']) ?? null,
    updatedAt: (d.updatedAt as Order['updatedAt']) ?? null,
  };
}

function mapServiceRequestDoc(id: string, d: Record<string, unknown>): ServiceRequest {
  return {
    id,
    requestNumber: String(d.requestNumber ?? ''),
    requesterUid: String(d.requesterUid ?? ''),
    serviceType: (d.serviceType as ServiceRequest['serviceType']) ?? 'repair',
    consoleModel: String(d.consoleModel ?? ''),
    issueCategory: String(d.issueCategory ?? ''),
    description: String(d.description ?? ''),
    customerName: String(d.customerName ?? ''),
    phone: String(d.phone ?? ''),
    preferredDate: String(d.preferredDate ?? ''),
    status: (d.status as ServiceRequestStatus) ?? 'new',
    createdAt: (d.createdAt as ServiceRequest['createdAt']) ?? null,
    updatedAt: (d.updatedAt as ServiceRequest['updatedAt']) ?? null,
  };
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('buyerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapOrderDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserServiceRequests(uid: string): Promise<ServiceRequest[]> {
  const path = 'serviceRequests';
  try {
    const q = query(collection(db, path), where('requesterUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapServiceRequestDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAdminOrders(
  onData: (orders: Order[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const q = query(collection(db, 'orders'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const orders = snap.docs
        .map((d) => mapOrderDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(orders);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'orders');
    },
  );
}

export function subscribeAdminServiceRequests(
  onData: (reqs: ServiceRequest[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const q = query(collection(db, 'serviceRequests'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const reqs = snap.docs
        .map((d) => mapServiceRequestDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(reqs);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'serviceRequests');
    },
  );
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), { status, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelOwnOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), { status: 'cancelled', updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateServiceRequestStatus(
  requestId: string,
  status: ServiceRequestStatus,
): Promise<void> {
  const path = `serviceRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'serviceRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkIsAdminRecord(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchPartnerAdmins(): Promise<AdminRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(10)));
    return snap.docs.map((d) => ({
      uid: d.id,
      label: String(d.data().label ?? 'Partner Admin'),
    }));
  } catch {
    return [];
  }
}

export async function addPartnerAdmin(uid: string, label: string): Promise<void> {
  const cleanUid = uid.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanUid) throw new Error('Enter a valid Firebase User ID.');
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      label: (label.trim() || 'Co-Admin').slice(0, 80),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${cleanUid}`);
  }
}

export async function removePartnerAdmin(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
  }
}
