export type EnquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Demo Scheduled'
  | 'Converted'
  | 'Closed';

export type EnquiryType = 'demo' | 'contact' | 'plan' | 'hardware';

export interface PricingPlan {
  id: string;
  code: string;
  name: string;
  tagline: string;
  originalPrice: number;
  offerPrice: number;
  popular: boolean;
  features: string[];
  warrantyLabel: string;
  supportLabel: string;
  ctaLabel: string;
  sortOrder: number;
}

export interface HardwareProduct {
  id: string;
  name: string;
  category: string;
  shortDescription: string;
  specs: string[];
  warranty: string;
  compatibility: string;
  imageUrl: string;
  sortOrder: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
}

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  businessName: string;
  businessType: string;
  city: string;
  createdAt: string;
  updatedAt: string;
}

export interface EnquiryRecord {
  id: string;
  customerId: string;
  type: EnquiryType;
  name: string;
  phone: string;
  email: string;
  businessName: string;
  businessType: string;
  city: string;
  selectedPlan: string;
  selectedHardware: string;
  gstMode: 'GST' | 'Non-GST' | 'Both';
  purchaseUrl: string;
  message: string;
  status: EnquiryStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type PaymentOrderStatus = 'created' | 'paid' | 'failed';

export type OrderApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentOrderRecord {
  id: string;
  planId: string;
  planName: string;
  amount: number;
  currency: string;
  status: PaymentOrderStatus;
  approvalStatus: OrderApprovalStatus;
  approvedAt: string;
  loginUsername: string;
  purchaseUrl: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  customerName: string;
  phone: string;
  email: string;
  businessName: string;
  city: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAccountRecord {
  id: string;
  customerId: string;
  orderId: string;
  username: string;
  salt: string;
  hash: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAccountPublic {
  id: string;
  customerId: string;
  orderId: string;
  username: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerPortalSession {
  account: {
    id: string;
    username: string;
    name: string;
    phone: string;
    email: string;
    businessName: string;
    city: string;
  };
  order: {
    id: string;
    planId: string;
    planName: string;
    amount: number;
    currency: string;
    paymentId: string;
    approvalStatus: OrderApprovalStatus;
    purchaseUrl: string;
    createdAt: string;
  } | null;
  plan: PricingPlan | null;
}

export interface PaymentConfigResponse {
  configured: boolean;
  demoMode: boolean;
  keyId: string;
  currency: string;
  redirectUrl: string;
}

export interface CreateOrderResponse {
  orderId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
  demo: boolean;
  planName: string;
  redirectUrl: string;
}

export interface VerifyPaymentResponse {
  success: boolean;
  orderId: string;
  paymentId: string;
  redirectUrl: string;
  message: string;
}

export interface CompanyInfo {
  name: string;
  poweredBy: string;
  phoneDisplay: string;
  phoneRaw: string;
  whatsappUrl: string;
  website: string;
  websiteUrl: string;
  addressLines: string[];
  cityState: string;
  supportHours: string;
}

export interface HeroContent {
  eyebrow: string;
  titleLead: string;
  titleHighlight: string;
  titleTail: string;
  subtitle: string;
  primaryCtaLabel: string;
  primaryCtaUrl: string;
  bullets: string[];
  imageUrl: string;
}

export interface LogoContent {
  brandLead: string;
  brandHighlight: string;
  tagline: string;
  imageUrl: string;
}

export interface NavbarLink {
  label: string;
  href: string;
}

export interface NavbarContent {
  offerBarText: string;
  offerBarPrice: string;
  offerBarLinkLabel: string;
  offerBarLinkHref: string;
  navLinks: NavbarLink[];
  contactLabel: string;
  customerLoginLabel: string;
  demoButtonLabel: string;
}

export interface CatalogResponse {
  company: CompanyInfo;
  hero: HeroContent;
  navbar: NavbarContent;
  logo: LogoContent;
  plans: PricingPlan[];
  hardware: HardwareProduct[];
  faqs: FaqItem[];
}

export interface AdminAuthStatus {
  mode: 'env' | 'claimed' | 'unclaimed';
  configured: boolean;
}

export interface AdminDashboardData {
  stats: {
    totalEnquiries: number;
    newEnquiries: number;
    scheduledDemos: number;
    converted: number;
    totalCustomers: number;
    totalPlans: number;
    totalHardware: number;
    totalFaqs: number;
    pendingOrders: number;
    approvedOrders: number;
    customerAccounts: number;
  };
  enquiries: EnquiryRecord[];
  customers: CustomerRecord[];
  plans: PricingPlan[];
  hardware: HardwareProduct[];
  faqs: FaqItem[];
  orders: PaymentOrderRecord[];
  accounts: CustomerAccountPublic[];
  hero: HeroContent;
  navbar: NavbarContent;
  logo: LogoContent;
}

export const LIVE_DEMO_URL = 'https://beamish-mandazi-8a32a0.netlify.app/';

export const PAYMENT_SUCCESS_URL = 'https://permium-billing-software.vercel.app/';

export const PAY_NOW_URL = 'https://razorpay.me/@sivaranganbalakrishnan';

export const DEFAULT_HERO_CONTENT: HeroContent = {
  eyebrow: 'GST & Non-GST POS Software · By Nexprobyte Technologies',
  titleLead: 'Smart Billing.',
  titleHighlight: 'Smarter Business.',
  titleTail: 'Faster Growth.',
  subtitle:
    'All-in-one billing software paired with thermal barcode printers and scanners. Built for Indian retail stores, supermarkets, boutiques, and growing businesses that need fast, accurate checkout every day.',
  primaryCtaLabel: 'Request Free Demo',
  primaryCtaUrl: LIVE_DEMO_URL,
  bullets: [
    'Bundles from ₹3,599',
    '1-Year Replacement Warranty',
    'Up to 3-Year Free Support',
  ],
  imageUrl: '/src/assets/images/shopiq_hero_dashboard.jpg',
};

export const DEFAULT_LOGO_CONTENT: LogoContent = {
  brandLead: 'Shop',
  brandHighlight: 'iQ',
  tagline: 'Billing Software',
  imageUrl: '',
};

export const DEFAULT_NAVBAR_CONTENT: NavbarContent = {
  offerBarText:
    'Limited-Period Offer: Complete Billing Software + Hardware Bundles starting at',
  offerBarPrice: '₹3,599',
  offerBarLinkLabel: 'View Plans',
  offerBarLinkHref: '#pricing',
  navLinks: [
    { label: 'Features', href: '#features' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'Hardware', href: '#hardware' },
    { label: 'Businesses', href: '#businesses' },
    { label: 'FAQ', href: '#faq' },
  ],
  contactLabel: 'Contact',
  customerLoginLabel: 'Customer Login',
  demoButtonLabel: 'Request Free Demo',
};

export const COMPANY_INFO: CompanyInfo = {
  name: 'SHOPIQ BILLING SOFTWARE',
  poweredBy: 'Nexprobyte Technologies',
  phoneDisplay: '+91 95142 00280',
  phoneRaw: '9514200280',
  whatsappUrl: 'https://wa.me/919514200280',
  website: 'www.nexprobyte.com',
  websiteUrl: 'https://www.nexprobyte.com',
  addressLines: [
    '1st Floor, Ninjammal Complex,',
    'Manikarampalayam,',
    'Coimbatore – 641005,',
    'Tamil Nadu, India.',
  ],
  cityState: 'Coimbatore, Tamil Nadu',
  supportHours: 'Mon – Sat · 9:30 AM to 7:30 PM IST',
};

export function buildWhatsAppLink(message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/91${COMPANY_INFO.phoneRaw}?text=${encoded}`;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
