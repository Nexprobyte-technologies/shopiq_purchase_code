import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  CompanyInfo,
  CustomerAccountRecord,
  CustomerRecord,
  EnquiryRecord,
  FaqItem,
  HardwareProduct,
  HeroContent,
  LogoContent,
  NavbarContent,
  PaymentOrderRecord,
  PricingPlan,
} from '../src/types/shopiq.ts';
import {
  COMPANY_INFO,
  DEFAULT_HERO_CONTENT,
  DEFAULT_LOGO_CONTENT,
  DEFAULT_NAVBAR_CONTENT,
} from '../src/types/shopiq.ts';

export interface AdminCredential {
  username: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

export const DEFAULT_ADMIN_USERNAME = 'admin';
export const DEFAULT_ADMIN_PASSWORD = 'Admin@123';

function createDefaultAdminCredential(): AdminCredential {
  const { salt, hash } = hashPassword(DEFAULT_ADMIN_PASSWORD);
  return {
    username: DEFAULT_ADMIN_USERNAME,
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  };
}

export interface ShopiQDatabase {
  version: number;
  adminCredential: AdminCredential | null;
  hero: HeroContent;
  navbar: NavbarContent;
  logo: LogoContent;
  plans: PricingPlan[];
  hardware: HardwareProduct[];
  faqs: FaqItem[];
  customers: CustomerRecord[];
  enquiries: EnquiryRecord[];
  orders: PaymentOrderRecord[];
  accounts: CustomerAccountRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'shopiq-store.json');

function assertInsideDataDir(targetPath: string): void {
  const normalizedBase = DATA_DIR + path.sep;
  if (!targetPath.startsWith(normalizedBase)) {
    throw new Error('Invalid storage path resolution.');
  }
}

export const INITIAL_PLANS: PricingPlan[] = [
  {
    id: 'plan-starter',
    code: 'STARTER',
    name: 'STARTER',
    tagline: 'Essential barcode billing setup for single-counter retail stores.',
    originalPrice: 5300,
    offerPrice: 3599,
    popular: false,
    features: [
      'Billing software',
      'Wired barcode scanner',
      '1-year barcode scanner warranty replacement',
      '1-year free technical support',
    ],
    warrantyLabel: '1-Year Scanner Replacement Warranty',
    supportLabel: '1-Year Free Technical Support',
    ctaLabel: 'Choose Starter',
    sortOrder: 1,
  },
  {
    id: 'plan-growth',
    code: 'GROWTH',
    name: 'GROWTH',
    tagline: 'Complete receipt printing and barcode scanning bundle for growing shops.',
    originalPrice: 8100,
    offerPrice: 5999,
    popular: true,
    features: [
      'Billing software',
      '58mm thermal barcode printer',
      'Wired barcode scanner',
      '1-year printer and scanner warranty replacement',
      '2-year free technical support',
    ],
    warrantyLabel: '1-Year Printer & Scanner Replacement',
    supportLabel: '2-Year Free Technical Support',
    ctaLabel: 'Choose Growth',
    sortOrder: 2,
  },
  {
    id: 'plan-elite',
    code: 'ELITE',
    name: 'ELITE',
    tagline: 'High-speed 2-in-1 label printing and wireless 2D scanning for busy stores.',
    originalPrice: 15000,
    offerPrice: 10999,
    popular: false,
    features: [
      'Premium ShopiQ billing software',
      '2-in-1 barcode label and thermal receipt printer',
      '58mm thermal paper and barcode label support',
      '2D wireless barcode scanner',
      '1-year warranty replacement',
      '3-year free technical support',
    ],
    warrantyLabel: '1-Year Full Hardware Replacement',
    supportLabel: '3-Year Free Technical Support',
    ctaLabel: 'Choose Elite',
    sortOrder: 3,
  },
];

export const INITIAL_HARDWARE: HardwareProduct[] = [
  {
    id: 'hw-wired-scanner',
    name: 'Wired Barcode Scanner',
    category: 'Scanning',
    shortDescription:
      'Plug-and-play ergonomic USB barcode scanner engineered for rapid, error-free checkout queues.',
    specs: [
      'Instant USB plug-and-play connectivity',
      'High-speed 1D linear barcode reading',
      'Comfortable matte grip for all-day shifts',
      'Durable drop-resistant ABS housing',
    ],
    warranty: '1-Year Replacement Warranty',
    compatibility: 'Starter & Growth Plans',
    imageUrl: '/src/assets/images/hardware_wired_scanner_1797830345026.jpg',
    sortOrder: 1,
  },
  {
    id: 'hw-thermal-printer',
    name: '58mm Thermal Barcode Printer',
    category: 'Printing',
    shortDescription:
      'Compact inkless thermal receipt and bill printer built to deliver crisp customer invoices in seconds.',
    specs: [
      'Zero ink or ribbon cost (direct thermal)',
      'Fast 58mm receipt & itemized bill printing',
      'Clean tear bar with simple drop-in roll loading',
      'Supports GST & Non-GST bill layouts',
    ],
    warranty: '1-Year Replacement Warranty',
    compatibility: 'Growth Plan',
    imageUrl: '/src/assets/images/hardware_thermal_printer_1797830345425.jpg',
    sortOrder: 2,
  },
  {
    id: 'hw-2in1-printer',
    name: '2-in-1 Label & Receipt Printer',
    category: 'Dual Printing',
    shortDescription:
      'Versatile desktop printer handling both adhesive product barcode stickers and 58mm thermal bills.',
    specs: [
      'Switches effortlessly between labels & receipts',
      'Prints sharp MRP, SKU & barcode stickers',
      '58mm thermal paper & die-cut label support',
      'Ideal for garments, boutiques & supermarkets',
    ],
    warranty: '1-Year Replacement Warranty',
    compatibility: 'Elite Plan',
    imageUrl: '/src/assets/images/hardware_2in1_printer_1797830344438.jpg',
    sortOrder: 3,
  },
  {
    id: 'hw-wireless-2d-scanner',
    name: '2D Wireless Barcode Scanner',
    category: 'Wireless Scanning',
    shortDescription:
      'Cordless 1D & 2D QR/barcode scanner with charging dock for effortless billing and stock audits.',
    specs: [
      'Reads 1D barcodes, 2D codes & mobile screens',
      'Reliable wireless freedom across counters & racks',
      'Includes matching desktop charging cradle',
      'Long-life battery for peak weekend sales',
    ],
    warranty: '1-Year Replacement Warranty',
    compatibility: 'Elite Plan',
    imageUrl: '/src/assets/images/hardware_wireless_2d_scanner_1797830346558.jpg',
    sortOrder: 4,
  },
  {
    id: 'hw-pos-papers',
    name: 'Thermal Rolls & Barcode Labels',
    category: 'Consumables',
    shortDescription:
      'High-brightness 58mm thermal billing paper rolls and smudge-free adhesive barcode sticker rolls.',
    specs: [
      'Bright white 58mm direct thermal receipt rolls',
      'Strong-adhesive die-cut barcode sticker rolls',
      'Consistent dark print contrast for fast scans',
      'Ready stock replenishment via WhatsApp',
    ],
    warranty: 'Quality Tested Batch Supply',
    compatibility: 'All ShopiQ Printer Bundles',
    imageUrl: '/src/assets/images/hardware_pos_papers_1797830346835.jpg',
    sortOrder: 5,
  },
];

export const INITIAL_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Billing',
    question: 'Does ShopiQ support both GST and Non-GST billing?',
    answer:
      'Yes. ShopiQ supports both GST-compliant invoicing with automatic CGST, SGST, and IGST splits as well as simple Non-GST estimate and retail billing. You can switch or configure tax slabs per product in seconds.',
    sortOrder: 1,
  },
  {
    id: 'faq-2',
    category: 'Hardware',
    question: 'Are the barcode printer and scanner included in the offer price?',
    answer:
      'Yes. Every bundle combines ShopiQ Billing Software with matched hardware: Starter includes a wired barcode scanner, Growth adds a 58mm thermal barcode printer and scanner, and Elite upgrades to a 2-in-1 label and receipt printer with a 2D wireless scanner.',
    sortOrder: 2,
  },
  {
    id: 'faq-3',
    category: 'Warranty',
    question: 'How does the 1-year hardware replacement warranty work?',
    answer:
      'All printers and scanners supplied in ShopiQ bundles come with a 1-year replacement warranty against manufacturing defects. Simply contact Nexprobyte Technologies support on 9514200280 for prompt assistance.',
    sortOrder: 3,
  },
  {
    id: 'faq-4',
    category: 'Setup',
    question: 'Do you provide installation and staff training after purchase?',
    answer:
      'Yes. Our technical team handles complete software installation, printer and scanner setup, invoice customization with your shop name and logo, and hands-on billing walkthrough so your staff can start billing the same day.',
    sortOrder: 4,
  },
  {
    id: 'faq-5',
    category: 'Support',
    question: 'What is covered under the free technical support period?',
    answer:
      'Free technical support lasts 1 year on Starter, 2 years on Growth, and 3 years on Elite. It covers remote troubleshooting, barcode template tuning, GST invoice layout adjustments, and software usage guidance.',
    sortOrder: 5,
  },
  {
    id: 'faq-6',
    category: 'Business Fit',
    question: 'Which types of shops can use ShopiQ Billing Software?',
    answer:
      'ShopiQ is built for supermarkets, grocery and departmental stores, apparel and boutique shops, footwear outlets, mobile and electronics stores, medical pharmacies, stationery shops, bakeries, hardware stores, and wholesale traders.',
    sortOrder: 6,
  },
  {
    id: 'faq-7',
    category: 'Pricing',
    question: 'Are there hidden fees when choosing the limited-period offer?',
    answer:
      'No hidden charges. The displayed offer prices (₹3,599 Starter, ₹5,999 Growth, and ₹10,999 Elite) cover the software, listed hardware bundle, warranty replacement, and free technical support period clearly listed in each plan.',
    sortOrder: 7,
  },
  {
    id: 'faq-8',
    category: 'Demo',
    question: 'Can I request a free live demo before placing my order?',
    answer:
      'Absolutely. Submit the Free Demo Request form on this page or message us directly on WhatsApp at 9514200280. Our Coimbatore team will arrange a live walkthrough tailored to your business workflow and billing volume.',
    sortOrder: 8,
  },
];

function createDefaultDatabase(): ShopiQDatabase {
  return {
    version: 1,
    adminCredential: createDefaultAdminCredential(),
    hero: DEFAULT_HERO_CONTENT,
    navbar: DEFAULT_NAVBAR_CONTENT,
    logo: DEFAULT_LOGO_CONTENT,
    plans: INITIAL_PLANS,
    hardware: INITIAL_HARDWARE,
    faqs: INITIAL_FAQS,
    customers: [],
    enquiries: [],
    orders: [],
    accounts: [],
  };
}

function findPlanForEnquiry(
  db: ShopiQDatabase,
  enquiry: EnquiryRecord
): PricingPlan | null {
  const wanted = enquiry.selectedPlan.trim().toLowerCase();
  if (!wanted) return null;
  return (
    db.plans.find(
      (p) =>
        p.name.trim().toLowerCase() === wanted ||
        p.code.trim().toLowerCase() === wanted ||
        p.id.trim().toLowerCase() === wanted
    ) ?? null
  );
}

export function createOrderFromEnquiry(
  db: ShopiQDatabase,
  enquiry: EnquiryRecord,
  username: string,
  purchaseUrl: string
): PaymentOrderRecord {
  const plan = findPlanForEnquiry(db, enquiry);
  const now = new Date().toISOString();
  return {
    id: enquiry.id,
    planId: plan?.id ?? '',
    planName: enquiry.selectedPlan || plan?.name || 'ShopiQ Bundle',
    amount: plan ? Math.round(plan.offerPrice * 100) : 0,
    currency: 'INR',
    status: 'paid',
    approvalStatus: 'approved',
    approvedAt: now,
    loginUsername: username,
    purchaseUrl,
    razorpayOrderId: '',
    razorpayPaymentId: '',
    customerName: enquiry.name,
    phone: enquiry.phone,
    email: enquiry.email,
    businessName: enquiry.businessName,
    city: enquiry.city,
    notes: `Approved from enquiry ${enquiry.id}. Customer login "${username}" created.`,
    createdAt: enquiry.createdAt || now,
    updatedAt: now,
  };
}

function syncApprovedEnquiriesToOrders(db: ShopiQDatabase): boolean {
  let changed = false;
  for (const account of db.accounts) {
    if (db.orders.some((o) => o.id === account.orderId)) {
      continue;
    }
    const enquiry = db.enquiries.find((e) => e.id === account.orderId);
    if (!enquiry || enquiry.status !== 'Converted') {
      continue;
    }
    db.orders.unshift(
      createOrderFromEnquiry(db, enquiry, account.username, enquiry.purchaseUrl || '')
    );
    changed = true;
  }
  return changed;
}

let cachedDb: ShopiQDatabase | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDatabase(): ShopiQDatabase {
  if (cachedDb) {
    return cachedDb;
  }

  try {
    ensureDataDir();
    assertInsideDataDir(DB_FILE);

    if (!fs.existsSync(DB_FILE)) {
      const fresh = createDefaultDatabase();
      saveDatabase(fresh);
      return fresh;
    }

    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ShopiQDatabase>;

    const db: ShopiQDatabase = {
      version: 1,
      adminCredential: parsed.adminCredential
        ? {
            username: parsed.adminCredential.username || DEFAULT_ADMIN_USERNAME,
            salt: parsed.adminCredential.salt,
            hash: parsed.adminCredential.hash,
            claimedAt: parsed.adminCredential.claimedAt || new Date().toISOString(),
          }
        : createDefaultAdminCredential(),
      hero: {
        ...DEFAULT_HERO_CONTENT,
        ...(parsed.hero ?? {}),
        bullets:
          Array.isArray(parsed.hero?.bullets) && parsed.hero.bullets.length > 0
            ? parsed.hero.bullets
            : DEFAULT_HERO_CONTENT.bullets,
      },
      navbar: {
        ...DEFAULT_NAVBAR_CONTENT,
        ...(parsed.navbar ?? {}),
        navLinks:
          Array.isArray(parsed.navbar?.navLinks) && parsed.navbar.navLinks.length > 0
            ? parsed.navbar.navLinks
            : DEFAULT_NAVBAR_CONTENT.navLinks,
      },
      logo: {
        ...DEFAULT_LOGO_CONTENT,
        ...(parsed.logo ?? {}),
      },
      plans:
        Array.isArray(parsed.plans) && parsed.plans.length > 0
          ? parsed.plans
          : INITIAL_PLANS,
      hardware:
        Array.isArray(parsed.hardware) && parsed.hardware.length > 0
          ? parsed.hardware
          : INITIAL_HARDWARE,
      faqs:
        Array.isArray(parsed.faqs) && parsed.faqs.length > 0
          ? parsed.faqs
          : INITIAL_FAQS,
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      enquiries: Array.isArray(parsed.enquiries)
        ? parsed.enquiries.map((enq) => ({ ...enq, purchaseUrl: enq.purchaseUrl ?? '' }))
        : [],
      orders: Array.isArray(parsed.orders)
        ? parsed.orders.map((order) => ({
            ...order,
            approvalStatus: order.approvalStatus ?? 'pending',
            approvedAt: order.approvedAt ?? '',
            loginUsername: order.loginUsername ?? '',
            purchaseUrl: order.purchaseUrl ?? '',
          }))
        : [],
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
    };

    if (syncApprovedEnquiriesToOrders(db)) {
      saveDatabase(db);
    } else {
      cachedDb = db;
    }
    return db;
  } catch (error) {
    console.error('Failed to read store file, initializing clean default store:', error);
    const fresh = createDefaultDatabase();
    cachedDb = fresh;
    return fresh;
  }
}

export function saveDatabase(db: ShopiQDatabase): void {
  ensureDataDir();
  assertInsideDataDir(DB_FILE);
  const tempFile = path.resolve(DATA_DIR, `.shopiq-store-${process.pid}-${Date.now()}.tmp`);
  assertInsideDataDir(tempFile);
  fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
  cachedDb = db;
}

export function getCompanyInfo(): CompanyInfo {
  return COMPANY_INFO;
}

export function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

export function verifyPassword(
  password: string,
  credential: { salt: string; hash: string }
): boolean {
  const derived = crypto.scryptSync(password, credential.salt, 64);
  const stored = Buffer.from(credential.hash, 'hex');
  if (derived.length !== stored.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, stored);
}

export function constantTimeEqualString(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

export function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
