import type {
  CartItem,
  CurrencyCode,
  Order,
  Product,
  ProductInput,
  ServiceRequest,
  StoreSettings,
} from '../types/store';

export const FASHION_TURNTABLE_VIDEO =
  '/assets/aistudio/WhatsApp_Video_2026-12-19_at_6.44.16_PM_2df391cb.mp4';
export const BONE_HOODIE_FRONT_IMAGE = '/assets/aistudio/bone_hoodie_front.jpg';
export const BONE_HOODIE_BACK_IMAGE = '/assets/aistudio/bone_hoodie_back.jpg';
export const FASHION_MANNEQUIN_IMAGE = '/assets/aistudio/image_31aa5883.png';
export const GAMING_XBOX_IMAGE = '/assets/aistudio/image_f7be836e.png';
export const GAMING_PS5_IMAGE = '/assets/aistudio/image_5f0cfb1f.png';
export const GAMING_PS4_IMAGE = '/assets/aistudio/image_416c5221.png';
export const GAMING_HERO_IMAGE = GAMING_PS4_IMAGE;

export const WHATSAPP_LINE_PRIMARY = '254112018302'; // 0112018302
export const WHATSAPP_LINE_SECONDARY = '254135064255'; // 0135064255

export const STUDIO_IMAGE_PRESETS = [
  { label: 'Bone Hoodie Front', url: BONE_HOODIE_FRONT_IMAGE },
  { label: 'Bone Hoodie Back', url: BONE_HOODIE_BACK_IMAGE },
  { label: 'Chrome Mannequin Look', url: FASHION_MANNEQUIN_IMAGE },
  { label: 'Obsidian Shell Jacket', url: '/src/assets/images/product_techwear_jacket_1797694088610.jpg' },
  { label: 'Runner Sneakers', url: '/src/assets/images/product_cyber_sneakers_1797694089349.jpg' },
  { label: 'PS4 Pro Console', url: GAMING_PS4_IMAGE },
  { label: 'PS5 DualSense', url: GAMING_PS5_IMAGE },
  { label: 'Xbox Controller', url: GAMING_XBOX_IMAGE },
  { label: 'Gaming Headset', url: '/src/assets/images/product_gaming_headset_1797694089404.jpg' },
  { label: 'Mechanical Keyboard', url: '/src/assets/images/product_mech_keyboard_1797694091629.jpg' },
  { label: 'Pro Controller', url: '/src/assets/images/product_pro_controller_1797694091499.jpg' },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'nero',
  tagline: 'value in every detail',
  currency: 'KES',
  whatsappNumber: WHATSAPP_LINE_PRIMARY,
  whatsappNumberSecondary: WHATSAPP_LINE_SECONDARY,
  whatsappGreeting: 'Hello Nero Fashion & Gaming! I would like to inquire about an item or service.',
  shippingFee: 350,
  freeShippingThreshold: 15000,
};

export const STARTER_PRODUCTS: ProductInput[] = [
  {
    title: 'Nero Bone Sculptural Zip Hoodie',
    category: 'fashion',
    subcategory: 'Outerwear',
    description:
      'Heavyweight structured cotton-blend zip hoodie with ribbed chest relief panel, contrast stitched sleeves, and oversized sculptural drape.',
    price: 6800,
    compareAtPrice: 8500,
    stock: 14,
    condition: 'Limited Run',
    variants: ['S', 'M', 'L', 'XL'],
    imageUrl: BONE_HOODIE_FRONT_IMAGE,
    backImageUrl: BONE_HOODIE_BACK_IMAGE,
    videoUrl: FASHION_TURNTABLE_VIDEO,
    sku: 'NR-FSH-001',
    featured: true,
    active: true,
  },
  {
    title: 'Graphite Knit & Wide Pleat Set',
    category: 'fashion',
    subcategory: 'Editorial Sets',
    description:
      'Sculptural charcoal graphic knit layered over crisp poplin shirt with fluid wide-leg pleated trousers and tailored drape.',
    price: 11500,
    compareAtPrice: 13800,
    stock: 8,
    condition: 'Limited Run',
    variants: ['M', 'L', 'XL'],
    imageUrl: FASHION_MANNEQUIN_IMAGE,
    backImageUrl: null,
    videoUrl: null,
    sku: 'NR-FSH-002',
    featured: true,
    active: true,
  },
  {
    title: 'Obsidian Techwear Shell Jacket',
    category: 'fashion',
    subcategory: 'Outerwear',
    description:
      'Matte water-repellent three-layer shell jacket with articulated sleeves, concealed storm zippers, and structured collar.',
    price: 9200,
    compareAtPrice: 11500,
    stock: 12,
    condition: 'New',
    variants: ['S', 'M', 'L', 'XL'],
    imageUrl: '/src/assets/images/product_techwear_jacket_1797694088610.jpg',
    backImageUrl: null,
    videoUrl: null,
    sku: 'NR-FSH-003',
    featured: true,
    active: true,
  },
  {
    title: 'Aether Knit Carbon Runners',
    category: 'fashion',
    subcategory: 'Footwear',
    description:
      'Sculptural low-top sneakers with breathable chalk-white knit panels, matte graphite overlays, and high-rebound geometric sole.',
    price: 7500,
    compareAtPrice: 9500,
    stock: 20,
    condition: 'Limited Run',
    variants: ['40', '41', '42', '43', '44'],
    imageUrl: '/src/assets/images/product_cyber_sneakers_1797694089349.jpg',
    backImageUrl: null,
    videoUrl: null,
    sku: 'NR-FSH-004',
    featured: true,
    active: true,
  },
  {
    title: 'PS4 Pro 1TB (Jailbreak Ready)',
    category: 'gaming',
    subcategory: 'Consoles',
    description:
      'Clean tested PlayStation 4 Pro 1TB with fresh thermal paste, DualShock 4 controller, and optional jailbreak plus pre-loaded popular game titles.',
    price: 34000,
    compareAtPrice: 39000,
    stock: 8,
    condition: 'Limited Run',
    variants: ['Standard', 'Jailbreak + 10 Games'],
    imageUrl: GAMING_PS4_IMAGE,
    backImageUrl: null,
    videoUrl: null,
    sku: 'NR-CON-001',
    featured: true,
    active: true,
  },
  {
    title: 'PS5 DualSense Wireless Controller',
    category: 'gaming',
    subcategory: 'Games & Gear',
    description:
      'Original Sony DualSense wireless controller with adaptive triggers, haptic feedback, and illuminated touchpad accents. Tested and warranty-backed.',
    price: 8900,
    compareAtPrice: 10500,
    stock: 14,
    condition: 'New',
    variants: ['Midnight / Ice', 'Standard White'],
    imageUrl: GAMING_PS5_IMAGE,
    backImageUrl: null,
    videoUrl: null,
    sku: 'NR-GAM-001',
    featured: true,
    active: true,
  },
  {
    title: 'Xbox Series Wireless Controller (Carbon)',
    category: 'gaming',
    subcategory: 'Games & Gear',
    description:
      'Matte black Xbox wireless controller with textured grips, hybrid D-pad, and crisp luminous Xbox guide button. Works on Xbox & PC.',
    price: 7800,
    compareAtPrice: 9200,
    stock: 12,
    condition: 'New',
    variants: ['Carbon Black', 'With Play & Charge'],
    imageUrl: GAMING_XBOX_IMAGE,
    backImageUrl: null,
    videoUrl: null,
    sku: 'NR-GAM-002',
    featured: true,
    active: true,
  },
  {
    title: 'Titanium Wireless Gaming Headset',
    category: 'gaming',
    subcategory: 'Gear',
    description:
      'Low-latency 2.4GHz and Bluetooth wireless gaming headset with brushed titanium frame, memory foam ear cushions, and 50-hour battery.',
    price: 11500,
    compareAtPrice: 14000,
    stock: 15,
    condition: 'New',
    variants: ['Obsidian', 'Gunmetal'],
    imageUrl: '/src/assets/images/product_gaming_headset_1797694089404.jpg',
    backImageUrl: null,
    videoUrl: null,
    sku: 'NR-GAM-003',
    featured: false,
    active: true,
  },
  {
    title: 'Carbon 65% Mechanical Keyboard',
    category: 'gaming',
    subcategory: 'Gear',
    description:
      'Compact aluminum-frame 65% mechanical keyboard with matte charcoal keycaps, coiled aviator cable, and responsive tactile switches.',
    price: 9500,
    compareAtPrice: 11800,
    stock: 9,
    condition: 'New',
    variants: ['Tactile', 'Linear'],
    imageUrl: '/src/assets/images/product_mech_keyboard_1797694091629.jpg',
    backImageUrl: null,
    videoUrl: null,
    sku: 'NR-GAM-004',
    featured: false,
    active: true,
  },
  {
    title: 'Pro Paddle Wireless Controller',
    category: 'gaming',
    subcategory: 'Gear',
    description:
      'Performance wireless controller with textured grips, blue thumbstick accent rings, and remappable brushed metal rear paddles.',
    price: 13500,
    compareAtPrice: 16000,
    stock: 7,
    condition: 'Limited Run',
    variants: ['Stealth Black'],
    imageUrl: '/src/assets/images/product_pro_controller_1797694091499.jpg',
    backImageUrl: null,
    videoUrl: null,
    sku: 'NR-GAM-005',
    featured: false,
    active: true,
  },
];

export const DEMO_PREVIEW_PRODUCTS: Product[] = STARTER_PRODUCTS.map((item, idx) => ({
  ...item,
  id: `preview-${idx + 1}`,
  ownerUid: 'preview',
}));

export const CONSOLE_HIRE_PACKAGES = [
  {
    id: 'ps5-day',
    title: 'PlayStation 5 Setup',
    rate: 2500,
    unit: 'per 24 hrs',
    details: 'PS5 console, 2 DualSense controllers, FIFA / FC25, Mortal Kombat, GTA V.',
  },
  {
    id: 'ps4-day',
    title: 'PlayStation 4 Pro Setup',
    rate: 1500,
    unit: 'per 24 hrs',
    details: 'PS4 Pro 1TB, 2 controllers, pre-installed multiplayer & sports titles.',
  },
  {
    id: 'xbox-day',
    title: 'Xbox Series X Event Kit',
    rate: 2200,
    unit: 'per 24 hrs',
    details: 'Xbox Series X, 2 controllers, Game Pass ready for tournaments & parties.',
  },
];

export const REPAIR_ISSUES = [
  'HDMI Port Replacement',
  'Overheating / Fan & Thermal Paste',
  'Controller Stick Drift / Buttons',
  'Power Supply / Won’t Turn On',
  'Disk Drive / Reading Error',
  'Software / Firmware / Jailbreak',
  'Game Installation & Storage Upgrade',
  'Other Issue',
];

export const CONSOLE_MODELS = [
  'PlayStation 5 (PS5)',
  'PlayStation 4 Pro / Slim / Fat',
  'Xbox Series X / S',
  'Xbox One',
  'Nintendo Switch',
  'Gaming Controller',
  'Gaming PC / Laptop',
];

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  KES: 'KSh ',
  USD: '$',
  EUR: '€',
  GBP: '£',
  NGN: '₦',
  ZAR: 'R ',
};

export function formatPrice(amount: number, currency: CurrencyCode = 'KES'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const isWhole = currency === 'KES' || currency === 'NGN';
  const formatted = safe.toLocaleString('en-KE', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  });
  return `${CURRENCY_SYMBOLS[currency] ?? 'KSh '}${formatted}`;
}

export function cleanWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    return `254${digits.slice(1)}`;
  }
  return digits.slice(0, 20);
}

export function formatKenyanDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('254') && digits.length === 12) {
    const local = `0${digits.slice(3)}`;
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  if (digits.length === 10 && digits.startsWith('0')) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return raw;
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = cleanWhatsappNumber(phoneNumber);
  const encoded = encodeURIComponent(message.trim());
  if (!digits) return `https://wa.me/?text=${encoded}`;
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function buildProductInquiryMessage(
  product: Pick<Product, 'title' | 'price' | 'sku'>,
  variant: string,
  currency: CurrencyCode,
): string {
  return [
    `Hello Nero! I'm interested in *${product.title}*`,
    variant ? `(Option: ${variant})` : '',
    `priced at ${formatPrice(product.price, currency)}`,
    `[SKU: ${product.sku}].`,
    'Is it available for delivery?',
  ]
    .filter(Boolean)
    .join(' ');
}

export function buildCartOrderMessage(
  items: CartItem[],
  currency: CurrencyCode,
  shippingFee: number,
  customer?: {
    orderNumber?: string;
    customerName?: string;
    phone?: string;
    address?: string;
    city?: string;
    paymentMethod?: string;
    notes?: string;
  },
): string {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const total = subtotal + shippingFee;
  const lines = [
    customer?.orderNumber
      ? `NEW NERO ORDER: ${customer.orderNumber}`
      : 'New Order — Nero Fashion & Gaming',
    '',
    ...items.map(
      (item, i) =>
        `${i + 1}. ${item.title}${item.variant ? ` (${item.variant})` : ''} x${item.quantity} — ${formatPrice(
          item.price * item.quantity,
          currency,
        )}`,
    ),
    '',
    `Subtotal: ${formatPrice(subtotal, currency)}`,
    `Delivery: ${shippingFee === 0 ? 'Free' : formatPrice(shippingFee, currency)}`,
    `Total: ${formatPrice(total, currency)}`,
  ];

  if (customer?.customerName) lines.push('', `Name: ${customer.customerName}`);
  if (customer?.phone) lines.push(`Phone: ${customer.phone}`);
  if (customer?.address || customer?.city) {
    lines.push(`Delivery: ${[customer.address, customer.city].filter(Boolean).join(', ')}`);
  }
  if (customer?.paymentMethod) {
    lines.push(
      `Payment: ${customer.paymentMethod === 'cod' ? 'Cash on Delivery' : 'M-Pesa / Transfer via WhatsApp'}`,
    );
  }
  if (customer?.notes) lines.push(`Notes: ${customer.notes}`);
  return lines.join('\n');
}

export function buildServiceRequestMessage(req: Pick<
  ServiceRequest,
  'requestNumber' | 'serviceType' | 'consoleModel' | 'issueCategory' | 'description' | 'customerName' | 'phone' | 'preferredDate'
>): string {
  const typeLabel =
    req.serviceType === 'repair'
      ? 'Console Repair'
      : req.serviceType === 'hire'
      ? 'Console Hire'
      : req.serviceType === 'jailbreak'
      ? 'Jailbreak Service'
      : 'Game Sales / Install';
  return [
    `NERO GAMING REQUEST (${req.requestNumber})`,
    `Service: ${typeLabel}`,
    `Console: ${req.consoleModel}`,
    `Category: ${req.issueCategory}`,
    `Details: ${req.description}`,
    req.preferredDate ? `Preferred Date: ${req.preferredDate}` : '',
    `Customer: ${req.customerName} (${req.phone})`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildOrderBuyerMessage(order: Order): string {
  return [
    `Hello ${order.customerName},`,
    `Update on your Nero order ${order.orderNumber} (${order.status.toUpperCase()}).`,
    `Total: ${formatPrice(order.total, order.currency)}.`,
    'Reply here if you have any delivery questions.',
  ].join(' ');
}

const CART_STORAGE_KEY = 'nero_cart_v1';

export function loadStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CartItem =>
          item &&
          typeof item.productId === 'string' &&
          typeof item.title === 'string' &&
          typeof item.price === 'number' &&
          typeof item.quantity === 'number' &&
          item.quantity > 0,
      )
      .slice(0, 20);
  } catch {
    return [];
  }
}

export function saveStoredCart(items: CartItem[]): void {
  try {
    const compact = items.slice(0, 20).map((item) => ({
      ...item,
      imageUrl: item.imageUrl.startsWith('data:') ? '' : item.imageUrl,
    }));
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota issues
  }
}
