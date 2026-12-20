import { Timestamp } from 'firebase/firestore';

export type ProductCategory = 'fashion' | 'gaming' | 'accessories';
export type ProductCondition = 'New' | 'Limited Run' | 'Pre-Order';
export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export type ServiceRequestType = 'repair' | 'hire' | 'jailbreak' | 'games';
export type ServiceRequestStatus = 'new' | 'in_progress' | 'ready' | 'completed' | 'cancelled';
export type PaymentMethod = 'cod' | 'whatsapp_transfer';
export type CurrencyCode = 'KES' | 'USD' | 'EUR' | 'GBP' | 'NGN' | 'ZAR';

export const ALLOWED_CATEGORIES: ProductCategory[] = ['fashion', 'gaming', 'accessories'];
export const ALLOWED_CONDITIONS: ProductCondition[] = ['New', 'Limited Run', 'Pre-Order'];
export const ALLOWED_CURRENCIES: CurrencyCode[] = ['KES', 'USD', 'EUR', 'GBP', 'NGN', 'ZAR'];
export const ALLOWED_ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
];
export const ALLOWED_SERVICE_STATUSES: ServiceRequestStatus[] = [
  'new',
  'in_progress',
  'ready',
  'completed',
  'cancelled',
];

export const FIELD_LIMITS = {
  titleMin: 2,
  titleMax: 120,
  subcategoryMax: 60,
  descriptionMin: 5,
  descriptionMax: 1200,
  priceMax: 10000000,
  stockMax: 100000,
  variantsMax: 10,
  variantItemMax: 40,
  imageUrlMax: 1000,
  imageDataUrlMax: 420000,
  skuMax: 40,
  customerNameMin: 2,
  customerNameMax: 100,
  phoneMin: 5,
  phoneMax: 30,
  addressMin: 5,
  addressMax: 250,
  cityMin: 2,
  cityMax: 80,
  notesMax: 500,
  orderItemsMax: 20,
  storeNameMax: 60,
  taglineMax: 160,
  whatsappNumberMax: 20,
  whatsappGreetingMax: 300,
} as const;

export const SKU_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const ADMIN_EMAIL = 'charlynyapala@gmail.com';

export interface Product {
  id: string;
  title: string;
  category: ProductCategory;
  subcategory: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  condition: ProductCondition;
  variants: string[];
  imageUrl: string;
  backImageUrl?: string | null;
  videoUrl?: string | null;
  sku: string;
  featured: boolean;
  active: boolean;
  ownerUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProductInput {
  title: string;
  category: ProductCategory;
  subcategory: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  condition: ProductCondition;
  variants: string[];
  imageUrl: string;
  backImageUrl?: string | null;
  videoUrl?: string | null;
  sku: string;
  featured: boolean;
  active: boolean;
}

export interface CartItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  variant: string;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerUid: string;
  buyerEmail: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  notes: string;
  paymentMethod: PaymentMethod;
  currency: CurrencyCode;
  subtotal: number;
  shippingFee: number;
  total: number;
  items: CartItem[];
  status: OrderStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ServiceRequest {
  id: string;
  requestNumber: string;
  requesterUid: string;
  serviceType: ServiceRequestType;
  consoleModel: string;
  issueCategory: string;
  description: string;
  customerName: string;
  phone: string;
  preferredDate: string;
  status: ServiceRequestStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ServiceRequestInput {
  serviceType: ServiceRequestType;
  consoleModel: string;
  issueCategory: string;
  description: string;
  customerName: string;
  phone: string;
  preferredDate: string;
}

export interface CheckoutFormInput {
  customerName: string;
  phone: string;
  address: string;
  city: string;
  notes: string;
  paymentMethod: PaymentMethod;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  currency: CurrencyCode;
  whatsappNumber: string;
  whatsappNumberSecondary: string;
  whatsappGreeting: string;
  shippingFee: number;
  freeShippingThreshold: number;
  ownerUid?: string;
  updatedAt?: Timestamp | null;
}

export interface AdminRecord {
  uid: string;
  label: string;
}

export type AppView = 'home' | 'fashion' | 'gaming' | 'orders' | 'admin';
