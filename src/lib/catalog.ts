import type {
  CartItem,
  CurrencyCode,
  Order,
  Product,
  ServiceRequest,
  StoreSettings,
} from '../types/store';

export const FASHION_TURNTABLE_VIDEO =
  '/assets/aistudio/WhatsApp_Video_2026-12-19_at_6.44.16_PM_2df391cb.mp4';
export const FASHION_CRAFT_VIDEO =
  '/assets/aistudio/WhatsApp_Video_2026-12-23_at_5.48.59_PM_2f89fdf7.mp4';
export const FASHION_MANNEQUIN_IMAGE = '/assets/aistudio/image_31aa5883.png';
export const GAMING_XBOX_IMAGE = '/assets/aistudio/image_f7be836e.png';
export const GAMING_PS5_IMAGE = '/assets/aistudio/image_5f0cfb1f.png';
export const GAMING_PS4_IMAGE = '/assets/aistudio/image_416c5221.png';
export const GAMING_HERO_IMAGE = GAMING_PS4_IMAGE;

export const WHATSAPP_LINE_PRIMARY = '254112018302'; // 0112018302
export const WHATSAPP_LINE_SECONDARY = '254135064255'; // 0135064255

export function getProductCoverImage(
  product: Pick<Product, 'id' | 'imageUrl'> & { backImageUrl?: string | null },
): string {
  const clean = (raw?: string | null): string => {
    const url = (raw ?? '').trim();
    if (!url || url.includes('image_31aa5883.png') || url.startsWith('blob:')) {
      return '';
    }
    return url;
  };
  return clean(product.imageUrl) || clean(product.backImageUrl);
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'nero',
  tagline: 'value in every detail',
  currency: 'KES',
  whatsappNumber: WHATSAPP_LINE_PRIMARY,
  whatsappNumberSecondary: WHATSAPP_LINE_SECONDARY,
  whatsappGreeting: 'Hello nero Fashion & Gaming! I would like to inquire about an item or service.',
  shippingFee: 350,
  freeShippingThreshold: 15000,
};

export const CONSOLE_HIRE_PACKAGES = [
  {
    id: 'ps4-slim-daytime',
    title: 'PS4 Slim — Daytime',
    rate: 400,
    unit: 'Daytime Hire',
    sessionOption: 'Daytime Hire — KSh 400 (12 games of choice)',
    details: 'PS4 Slim console only · Includes 12 games of your choice installed and ready to play.',
  },
  {
    id: 'ps4-slim-nighttime',
    title: 'PS4 Slim — Night Time',
    rate: 300,
    unit: 'Night Time Hire',
    sessionOption: 'Night Time Hire — KSh 300 (12 games of choice)',
    details: 'PS4 Slim console only · Includes 12 games of your choice installed and ready to play.',
  },
];

export const CONSOLE_HIRE_SESSIONS = [
  'Daytime Hire — KSh 400 (12 games of choice)',
  'Night Time Hire — KSh 300 (12 games of choice)',
];

export const PS4_JAILBREAK_PRICE = 3000;

export const JAILBREAK_OPTIONS = [
  'PS4 Jailbreak — KSh 3,000',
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
  'PlayStation 4 Slim (PS4 Slim)',
  'PlayStation 5 (PS5)',
  'PlayStation 4 Pro / Fat',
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
    `Hello nero! I'm interested in *${product.title}*`,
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
      ? `NEW nero ORDER: ${customer.orderNumber}`
      : 'New Order — nero Fashion & Gaming',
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
    `nero GAMING REQUEST (${req.requestNumber})`,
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
    `Update on your nero order ${order.orderNumber} (${order.status.toUpperCase()}).`,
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
