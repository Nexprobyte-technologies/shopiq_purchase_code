import crypto from 'node:crypto';
import fs from 'node:fs';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import type {
  AdminAuthStatus,
  AdminDashboardData,
  CustomerAccountPublic,
  CustomerAccountRecord,
  CustomerPortalSession,
  EnquiryStatus,
  EnquiryType,
  FaqItem,
  HardwareProduct,
  PaymentOrderRecord,
  PricingPlan,
} from './src/types/shopiq.ts';
import {
  constantTimeEqualString,
  createId,
  createOrderFromEnquiry,
  getCompanyInfo,
  hashPassword,
  loadDatabase,
  saveDatabase,
  verifyPassword,
} from './server/store.ts';
import {
  createRazorpayOrder,
  fetchOrderFromPostgres,
  getPaymentConfig,
  getPaymentCurrency,
  getPaymentRedirectUrl,
  isPaymentDemoMode,
  persistOrderToPostgres,
  verifyRazorpaySignature,
} from './server/payments.ts';

dotenv.config();

const PORT = Number(process.env.PORT ?? 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_STATUSES: ReadonlySet<EnquiryStatus> = new Set([
  'New',
  'Contacted',
  'Demo Scheduled',
  'Converted',
  'Closed',
]);

const ALLOWED_TYPES: ReadonlySet<EnquiryType> = new Set([
  'demo',
  'contact',
  'plan',
  'hardware',
]);

const ALLOWED_GST_MODES: ReadonlySet<'GST' | 'Non-GST' | 'Both'> = new Set([
  'GST',
  'Non-GST',
  'Both',
]);

// Server-side opaque session token registry held in memory
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const activeSessions = new Map<string, { createdAt: number; expiresAt: number }>();
const activeCustomerSessions = new Map<
  string,
  { accountId: string; createdAt: number; expiresAt: number }
>();

function cleanupExpiredSessions(): void {
  const now = Date.now();
  for (const [token, session] of activeSessions.entries()) {
    if (session.expiresAt <= now) {
      activeSessions.delete(token);
    }
  }
  for (const [token, session] of activeCustomerSessions.entries()) {
    if (session.expiresAt <= now) {
      activeCustomerSessions.delete(token);
    }
  }
}

function issueSessionToken(): string {
  cleanupExpiredSessions();
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  activeSessions.set(token, { createdAt: now, expiresAt: now + SESSION_TTL_MS });
  return token;
}

function issueCustomerSessionToken(accountId: string): string {
  cleanupExpiredSessions();
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  activeCustomerSessions.set(token, {
    accountId,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  return token;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  cleanupExpiredSessions();
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const session = activeSessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    activeSessions.delete(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  next();
}

function getCustomerAccountIdFromRequest(req: Request): string | null {
  cleanupExpiredSessions();
  const token = getBearerToken(req);
  if (!token) {
    return null;
  }
  const session = activeCustomerSessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    activeCustomerSessions.delete(token);
    return null;
  }
  return session.accountId;
}

function requireCustomer(req: Request, res: Response, next: NextFunction): void {
  const accountId = getCustomerAccountIdFromRequest(req);
  if (!accountId) {
    res.status(401).json({ error: 'Customer login required. Please sign in.' });
    return;
  }
  (req as Request & { customerAccountId?: string }).customerAccountId = accountId;
  next();
}

function toPublicAccount(account: CustomerAccountRecord): CustomerAccountPublic {
  return {
    id: account.id,
    customerId: account.customerId,
    orderId: account.orderId,
    username: account.username,
    active: account.active,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  };
}

function findPlanForEnquiry(
  db: ReturnType<typeof loadDatabase>,
  enquiry: { selectedPlan: string }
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

function buildCustomerSession(account: CustomerAccountRecord): CustomerPortalSession {
  const db = loadDatabase();
  const customer = db.customers.find((c) => c.id === account.customerId);
  const order = db.orders.find((o) => o.id === account.orderId) ?? null;
  const enquiry = order ? null : db.enquiries.find((e) => e.id === account.orderId) ?? null;
  const plan = order
    ? db.plans.find((p) => p.id === order.planId) ?? null
    : enquiry
      ? findPlanForEnquiry(db, enquiry)
      : null;
  return {
    account: {
      id: account.id,
      username: account.username,
      name: customer?.name ?? order?.customerName ?? enquiry?.name ?? '',
      phone: customer?.phone ?? order?.phone ?? enquiry?.phone ?? '',
      email: customer?.email ?? order?.email ?? enquiry?.email ?? '',
      businessName: customer?.businessName ?? order?.businessName ?? enquiry?.businessName ?? '',
      city: customer?.city ?? order?.city ?? enquiry?.city ?? '',
    },
    order: order
      ? {
          id: order.id,
          planId: order.planId,
          planName: order.planName,
          amount: order.amount,
          currency: order.currency,
          paymentId: order.razorpayPaymentId,
          approvalStatus: order.approvalStatus,
          purchaseUrl: order.purchaseUrl ?? '',
          createdAt: order.createdAt,
        }
      : enquiry
        ? {
            id: enquiry.id,
            planId: plan?.id ?? '',
            planName: enquiry.selectedPlan || plan?.name || 'ShopiQ Bundle',
            amount: plan ? plan.offerPrice * 100 : 0,
            currency: 'INR',
            paymentId: '',
            approvalStatus: 'approved',
            purchaseUrl: enquiry.purchaseUrl ?? '',
            createdAt: enquiry.createdAt,
          }
        : null,
    plan,
  };
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function cleanMultiline(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().slice(0, maxLen);
}

function isValidImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/images/')) return true;
  if (url.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidHref(href: string): boolean {
  if (!href) return false;
  if (href.startsWith('#') || href.startsWith('/')) return true;
  try {
    const parsed = new URL(href);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function storeImageDataUrl(
  dataUrl: string,
  prefix: string,
  uploadsDir: string
): { imageUrl: string } | { error: string } {
  const match = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/i.exec(dataUrl);
  if (!match) {
    return { error: 'Please choose a PNG, JPG, WEBP, or GIF image file.' };
  }
  const rawExt = match[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
  let buffer: Buffer;
  try {
    buffer = Buffer.from(match[2], 'base64');
  } catch {
    return { error: 'Could not read the selected image.' };
  }
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    return { error: 'Image must be 5 MB or smaller.' };
  }
  try {
    fs.mkdirSync(uploadsDir, { recursive: true });
    const fileName = `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(uploadsDir, fileName), buffer);
    return { imageUrl: `/uploads/${fileName}` };
  } catch {
    return { error: 'Could not save the uploaded image right now.' };
  }
}

function getAuthStatus(): AdminAuthStatus {
  const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
  if (envPasscode.length > 0) {
    return { mode: 'env', configured: true };
  }
  const db = loadDatabase();
  if (db.adminCredential) {
    return { mode: 'claimed', configured: true };
  }
  return { mode: 'unclaimed', configured: false };
}

function buildDashboardData(): AdminDashboardData {
  const db = loadDatabase();
  const enquiries = [...db.enquiries].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const customers = [...db.customers].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  const plans = [...db.plans].sort((a, b) => a.sortOrder - b.sortOrder);
  const hardware = [...db.hardware].sort((a, b) => a.sortOrder - b.sortOrder);
  const faqs = [...db.faqs].sort((a, b) => a.sortOrder - b.sortOrder);
  const orders = [...db.orders].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  const accounts = [...db.accounts]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(toPublicAccount);

  return {
    stats: {
      totalEnquiries: enquiries.length,
      newEnquiries: enquiries.filter((e) => e.status === 'New').length,
      scheduledDemos: enquiries.filter((e) => e.status === 'Demo Scheduled').length,
      converted: enquiries.filter((e) => e.status === 'Converted').length,
      totalCustomers: customers.length,
      totalPlans: plans.length,
      totalHardware: hardware.length,
      totalFaqs: faqs.length,
      pendingOrders: orders.filter((o) => o.status === 'paid' && o.approvalStatus === 'pending')
        .length,
      approvedOrders: orders.filter((o) => o.approvalStatus === 'approved').length,
      customerAccounts: accounts.length,
    },
    enquiries,
    customers,
    plans,
    hardware,
    faqs,
    orders,
    accounts,
    hero: db.hero,
    navbar: db.navbar,
    logo: db.logo,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  const uploadsDir = path.resolve(process.cwd(), 'data', 'uploads');
  app.use('/uploads', express.static(uploadsDir, { fallthrough: true }));

  // Basic security headers compatible with iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public Catalog APIs
  app.get('/api/catalog', (_req, res) => {
    const db = loadDatabase();
    res.json({
      company: getCompanyInfo(),
      hero: db.hero,
      navbar: db.navbar,
      logo: db.logo,
      plans: [...db.plans].sort((a, b) => a.sortOrder - b.sortOrder),
      hardware: [...db.hardware].sort((a, b) => a.sortOrder - b.sortOrder),
      faqs: [...db.faqs].sort((a, b) => a.sortOrder - b.sortOrder),
    });
  });

  app.get('/api/plans', (_req, res) => {
    const db = loadDatabase();
    res.json({ plans: [...db.plans].sort((a, b) => a.sortOrder - b.sortOrder) });
  });

  app.get('/api/hardware', (_req, res) => {
    const db = loadDatabase();
    res.json({ hardware: [...db.hardware].sort((a, b) => a.sortOrder - b.sortOrder) });
  });

  app.get('/api/faqs', (_req, res) => {
    const db = loadDatabase();
    res.json({ faqs: [...db.faqs].sort((a, b) => a.sortOrder - b.sortOrder) });
  });

  // Public Demo & Contact Enquiry Submission
  app.post('/api/enquiries', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = cleanText(body.name, 100);
    const phoneRaw = cleanText(body.phone, 24);
    const phoneDigits = phoneRaw.replace(/\D/g, '');
    const email = cleanText(body.email, 140);
    const businessName = cleanText(body.businessName, 140);
    const businessType = cleanText(body.businessType, 100);
    const city = cleanText(body.city, 100);
    const selectedPlan = cleanText(body.selectedPlan, 60);
    const selectedHardware = cleanText(body.selectedHardware, 120);
    const message = cleanMultiline(body.message, 1200);
    const rawType = cleanText(body.type, 20) as EnquiryType;
    const rawGstMode = cleanText(body.gstMode, 20) as 'GST' | 'Non-GST' | 'Both';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      res.status(400).json({ error: 'Please enter a valid 10-digit phone or WhatsApp number.' });
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const type: EnquiryType = ALLOWED_TYPES.has(rawType) ? rawType : 'demo';
    const gstMode = ALLOWED_GST_MODES.has(rawGstMode) ? rawGstMode : 'Both';
    const now = new Date().toISOString();

    try {
      const db = loadDatabase();
      const normalizedPhone = phoneDigits.slice(-10);

      let customer = db.customers.find(
        (c) => c.phone.replace(/\D/g, '').slice(-10) === normalizedPhone
      );

      if (customer) {
        customer.name = name || customer.name;
        customer.email = email || customer.email;
        customer.businessName = businessName || customer.businessName;
        customer.businessType = businessType || customer.businessType;
        customer.city = city || customer.city;
        customer.updatedAt = now;
      } else {
        customer = {
          id: createId('cust'),
          name,
          phone: phoneDigits,
          email,
          businessName,
          businessType,
          city,
          createdAt: now,
          updatedAt: now,
        };
        db.customers.push(customer);
      }

      const enquiry = {
        id: createId('enq'),
        customerId: customer.id,
        type,
        name,
        phone: phoneDigits,
        email,
        businessName,
        businessType,
        city,
        selectedPlan: selectedPlan || 'GROWTH',
        selectedHardware,
        gstMode,
        purchaseUrl: '',
        message,
        status: 'New' as EnquiryStatus,
        notes: '',
        createdAt: now,
        updatedAt: now,
      };

      db.enquiries.unshift(enquiry);
      saveDatabase(db);

      res.status(201).json({
        success: true,
        enquiryId: enquiry.id,
        message: 'Thank you! Your request has been saved. Our team will contact you shortly.',
      });
    } catch (error) {
      console.error('Failed to save enquiry:', error);
      res.status(500).json({ error: 'Unable to submit your request right now. Please try again.' });
    }
  });

  // Public Pay Now Request: records the enquiry and a payment request for admin
  app.post('/api/payments/request', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const customer = (body.customer ?? {}) as Record<string, unknown>;
    const planIdRaw = cleanText(body.planId, 60);
    const name = cleanText(customer.name, 100);
    const phoneRaw = cleanText(customer.phone, 24);
    const phoneDigits = phoneRaw.replace(/\D/g, '');
    const email = cleanText(customer.email, 140);
    const businessName = cleanText(customer.businessName, 140);
    const city = cleanText(customer.city, 100);
    const notes = cleanMultiline(body.notes ?? customer.notes, 600);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      res.status(400).json({ error: 'Please enter a valid 10-digit phone or WhatsApp number.' });
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    try {
      const db = loadDatabase();
      const plan = db.plans.find(
        (p) =>
          p.id === planIdRaw ||
          p.code.toLowerCase() === planIdRaw.toLowerCase() ||
          p.name.toLowerCase() === planIdRaw.toLowerCase()
      );
      if (!plan) {
        res.status(404).json({ error: 'Selected plan was not found.' });
        return;
      }

      const now = new Date().toISOString();
      const normalizedPhone = phoneDigits.slice(-10);
      let customerRecord = db.customers.find(
        (c) => c.phone.replace(/\D/g, '').slice(-10) === normalizedPhone
      );
      if (customerRecord) {
        customerRecord.name = name || customerRecord.name;
        customerRecord.email = email || customerRecord.email;
        customerRecord.businessName = businessName || customerRecord.businessName;
        customerRecord.city = city || customerRecord.city;
        customerRecord.updatedAt = now;
      } else {
        customerRecord = {
          id: createId('cust'),
          name,
          phone: phoneDigits,
          email,
          businessName,
          businessType: '',
          city,
          createdAt: now,
          updatedAt: now,
        };
        db.customers.push(customerRecord);
      }

      const enquiry = {
        id: createId('enq'),
        customerId: customerRecord.id,
        type: 'plan' as EnquiryType,
        name,
        phone: phoneDigits,
        email,
        businessName,
        businessType: '',
        city,
        selectedPlan: plan.name,
        selectedHardware: '',
        gstMode: 'Both' as const,
        purchaseUrl: '',
        message: `Pay Now request for the ${plan.name} plan (₹${plan.offerPrice} offer price).${notes ? ` Notes: ${notes}` : ''}`,
        status: 'New' as EnquiryStatus,
        notes: '',
        createdAt: now,
        updatedAt: now,
      };
      db.enquiries.unshift(enquiry);

      const order: PaymentOrderRecord = {
        id: createId('ord'),
        planId: plan.id,
        planName: plan.name,
        amount: Math.round(plan.offerPrice * 100),
        currency: getPaymentCurrency(),
        status: 'paid',
        approvalStatus: 'pending',
        approvedAt: '',
        loginUsername: '',
        purchaseUrl: '',
        razorpayOrderId: '',
        razorpayPaymentId: '',
        customerName: name,
        phone: phoneDigits,
        email,
        businessName,
        city,
        notes: `Pay Now clicked for ${plan.name} (₹${plan.offerPrice}). Payment via Razorpay link — verify receipt before confirming.${notes ? ` Notes: ${notes}` : ''}`,
        createdAt: now,
        updatedAt: now,
      };
      db.orders.unshift(order);

      saveDatabase(db);
      await persistOrderToPostgres(order);

      res.status(201).json({
        success: true,
        enquiryId: enquiry.id,
        orderId: order.id,
      });
    } catch (error) {
      console.error('Failed to create Pay Now request:', error);
      res.status(500).json({ error: 'Unable to start your request right now. Please try again.' });
    }
  });

  // Payment Gateway (Razorpay) Routes
  app.get('/api/payments/config', (_req, res) => {
    res.json(getPaymentConfig());
  });

  app.post('/api/payments/create-order', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const customer = (body.customer ?? {}) as Record<string, unknown>;
    const planId = cleanText(body.planId, 60);
    const name = cleanText(customer.name, 100);
    const phoneDigits = cleanText(customer.phone, 24).replace(/\D/g, '');
    const email = cleanText(customer.email, 140);
    const businessName = cleanText(customer.businessName, 140);
    const city = cleanText(customer.city, 100);
    const notes = cleanMultiline(customer.notes, 600);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      res.status(400).json({ error: 'Please enter a valid 10-digit phone or WhatsApp number.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    try {
      const db = loadDatabase();
      const plan = db.plans.find((p) => p.id === planId) ?? db.plans.find((p) => p.code === planId);
      if (!plan) {
        res.status(404).json({ error: 'Selected plan was not found.' });
        return;
      }

      const config = getPaymentConfig();
      if (!config.configured && !config.demoMode) {
        res.status(503).json({
          error:
            'Payment gateway is not configured yet. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to the server environment.',
        });
        return;
      }

      const orderId = createId('ord');
      const amount = Math.round(plan.offerPrice * 100);
      let razorpayOrderId = '';
      let demo = false;

      if (config.configured) {
        const rpOrder = await createRazorpayOrder({
          amount,
          receipt: orderId,
          notes: {
            plan: plan.name,
            customerName: name,
            phone: phoneDigits,
            businessName: businessName || '-',
          },
        });
        razorpayOrderId = rpOrder.id;
      } else {
        demo = true;
      }

      const now = new Date().toISOString();
      const order: PaymentOrderRecord = {
        id: orderId,
        planId: plan.id,
        planName: plan.name,
        amount,
        currency: getPaymentCurrency(),
        status: 'created',
        approvalStatus: 'pending',
        approvedAt: '',
        loginUsername: '',
        purchaseUrl: '',
        razorpayOrderId,
        razorpayPaymentId: '',
        customerName: name,
        phone: phoneDigits,
        email,
        businessName,
        city,
        notes,
        createdAt: now,
        updatedAt: now,
      };

      db.orders.unshift(order);
      saveDatabase(db);
      await persistOrderToPostgres(order);

      res.status(201).json({
        orderId: order.id,
        razorpayOrderId: order.razorpayOrderId,
        amount: order.amount,
        currency: order.currency,
        keyId: config.keyId,
        demo,
        planName: plan.name,
        redirectUrl: getPaymentRedirectUrl(),
      });
    } catch (error) {
      console.error('Failed to create payment order:', error);
      res.status(502).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to start payment right now. Please try again.',
      });
    }
  });

  app.post('/api/payments/verify', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const orderId = cleanText(body.orderId, 80);

    if (!orderId) {
      res.status(400).json({ error: 'Order reference is missing.' });
      return;
    }

    try {
      const db = loadDatabase();
      let order = db.orders.find((o) => o.id === orderId) ?? null;
      if (!order) {
        order = await fetchOrderFromPostgres(orderId);
        if (order) {
          db.orders.unshift(order);
        }
      }
      if (!order) {
        res.status(404).json({ error: 'Payment order not found.' });
        return;
      }

      if (order.status === 'paid') {
        res.json({
          success: true,
          orderId: order.id,
          paymentId: order.razorpayPaymentId || 'demo',
          redirectUrl: getPaymentRedirectUrl(),
          message: 'Payment already verified.',
        });
        return;
      }

      let paymentId = '';
      if (isPaymentDemoMode() && !order.razorpayOrderId) {
        paymentId = createId('demopay');
      } else {
        const razorpayOrderId = cleanText(body.razorpay_order_id, 100);
        const razorpayPaymentId = cleanText(body.razorpay_payment_id, 120);
        const signature = cleanText(body.razorpay_signature, 256);

        if (!razorpayOrderId || !razorpayPaymentId || !signature) {
          res.status(400).json({ error: 'Incomplete payment verification details.' });
          return;
        }
        if (order.razorpayOrderId && razorpayOrderId !== order.razorpayOrderId) {
          res.status(400).json({ error: 'Payment order mismatch.' });
          return;
        }
        if (!verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, signature)) {
          res.status(400).json({ error: 'Payment signature verification failed.' });
          return;
        }
        paymentId = razorpayPaymentId;
      }

      const now = new Date().toISOString();
      order.status = 'paid';
      order.approvalStatus = 'pending';
      order.razorpayPaymentId = paymentId;
      order.updatedAt = now;

      const normalizedPhone = order.phone.replace(/\D/g, '').slice(-10);
      let customer = db.customers.find(
        (c) => c.phone.replace(/\D/g, '').slice(-10) === normalizedPhone
      );
      if (customer) {
        customer.name = order.customerName || customer.name;
        customer.email = order.email || customer.email;
        customer.businessName = order.businessName || customer.businessName;
        customer.city = order.city || customer.city;
        customer.updatedAt = now;
      } else {
        customer = {
          id: createId('cust'),
          name: order.customerName,
          phone: order.phone,
          email: order.email,
          businessName: order.businessName,
          businessType: '',
          city: order.city,
          createdAt: now,
          updatedAt: now,
        };
        db.customers.push(customer);
      }

      db.enquiries.unshift({
        id: createId('enq'),
        customerId: customer.id,
        type: 'plan',
        name: order.customerName,
        phone: order.phone,
        email: order.email,
        businessName: order.businessName,
        businessType: '',
        city: order.city,
        selectedPlan: order.planName,
        selectedHardware: '',
        gstMode: 'Both',
        purchaseUrl: '',
        message: `Payment received for order ${order.id} (${paymentId}). Awaiting admin confirmation. ${order.notes}`.trim(),
        status: 'New',
        notes: `Payment ${paymentId} received for ₹${(order.amount / 100).toFixed(0)}. Confirm in Payment Requests and create customer login.`,
        createdAt: now,
        updatedAt: now,
      });

      saveDatabase(db);
      await persistOrderToPostgres(order);

      res.json({
        success: true,
        orderId: order.id,
        paymentId,
        redirectUrl: getPaymentRedirectUrl(),
        message:
          'Payment received! Your order is awaiting admin confirmation. Login details will be shared after approval.',
      });
    } catch (error) {
      console.error('Failed to verify payment:', error);
      res.status(500).json({ error: 'Unable to verify payment right now. Please try again.' });
    }
  });

  // Admin Auth Routes
  app.get('/api/admin/auth-status', (_req, res) => {
    res.json(getAuthStatus());
  });

  app.post('/api/admin/claim', (req, res) => {
    const status = getAuthStatus();
    if (status.mode !== 'unclaimed') {
      res.status(409).json({ error: 'Admin password is already configured.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    if (confirmPassword !== password) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    try {
      const db = loadDatabase();
      if (db.adminCredential) {
        res.status(409).json({ error: 'Admin password is already configured.' });
        return;
      }
      const { salt, hash } = hashPassword(password);
      db.adminCredential = {
        username: 'admin',
        salt,
        hash,
        claimedAt: new Date().toISOString(),
      };
      saveDatabase(db);

      const token = issueSessionToken();
      res.status(201).json({ token, mode: 'claimed' });
    } catch (error) {
      console.error('Failed to claim admin credential:', error);
      res.status(500).json({ error: 'Could not save admin credentials.' });
    }
  });

  app.post('/api/admin/login', (req, res) => {
    const username = (typeof req.body?.username === 'string' ? req.body.username : '')
      .trim()
      .toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password) {
      res.status(400).json({ error: 'Please enter the admin username and password.' });
      return;
    }

    const status = getAuthStatus();
    if (status.mode === 'unclaimed') {
      res.status(400).json({ error: 'Admin password has not been set up yet.' });
      return;
    }

    if (status.mode === 'env') {
      const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
      if (username !== 'admin' || !constantTimeEqualString(password, envPasscode)) {
        res.status(401).json({ error: 'Incorrect admin username or password.' });
        return;
      }
      const token = issueSessionToken();
      res.json({ token, mode: 'env' });
      return;
    }

    const db = loadDatabase();
    const storedUsername = (db.adminCredential?.username || 'admin').toLowerCase();
    if (
      !db.adminCredential ||
      username !== storedUsername ||
      !verifyPassword(password, db.adminCredential)
    ) {
      res.status(401).json({ error: 'Incorrect admin username or password.' });
      return;
    }
    const token = issueSessionToken();
    res.json({ token, mode: 'claimed' });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) {
      activeSessions.delete(token);
    }
    res.json({ success: true });
  });

  // Protected Admin Dashboard & Management Routes
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    res.json(buildDashboardData());
  });

  app.patch('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 60);
    const body = (req.body ?? {}) as Record<string, unknown>;

    try {
      const db = loadDatabase();
      const enquiry = db.enquiries.find((e) => e.id === id);
      if (!enquiry) {
        res.status(404).json({ error: 'Enquiry not found.' });
        return;
      }

      if (typeof body.name === 'string') {
        const name = cleanText(body.name, 100);
        if (name.length < 2) {
          res.status(400).json({ error: 'Please enter a valid full name.' });
          return;
        }
        enquiry.name = name;
      }
      if (typeof body.phone === 'string') {
        const phone = cleanText(body.phone, 24).replace(/\D/g, '');
        if (phone.length < 10 || phone.length > 15) {
          res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
          return;
        }
        enquiry.phone = phone;
      }
      if (typeof body.email === 'string') {
        const email = cleanText(body.email, 140);
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          res.status(400).json({ error: 'Please enter a valid email address.' });
          return;
        }
        enquiry.email = email;
      }
      if (typeof body.businessName === 'string') {
        enquiry.businessName = cleanText(body.businessName, 140);
      }
      if (typeof body.businessType === 'string') {
        enquiry.businessType = cleanText(body.businessType, 100);
      }
      if (typeof body.city === 'string') {
        enquiry.city = cleanText(body.city, 100);
      }
      if (typeof body.selectedPlan === 'string') {
        enquiry.selectedPlan = cleanText(body.selectedPlan, 60) || 'GROWTH';
      }
      if (typeof body.selectedHardware === 'string') {
        enquiry.selectedHardware = cleanText(body.selectedHardware, 120);
      }
      if (typeof body.gstMode === 'string') {
        const gstMode = cleanText(body.gstMode, 20) as 'GST' | 'Non-GST' | 'Both';
        if (!ALLOWED_GST_MODES.has(gstMode)) {
          res.status(400).json({ error: 'Invalid GST mode value.' });
          return;
        }
        enquiry.gstMode = gstMode;
      }
      if (typeof body.purchaseUrl === 'string') {
        const purchaseUrl = cleanText(body.purchaseUrl, 300);
        if (purchaseUrl) {
          try {
            const parsedUrl = new URL(purchaseUrl);
            if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
              throw new Error('Invalid protocol');
            }
          } catch {
            res.status(400).json({
              error: 'Purchase website link must be a valid http:// or https:// URL.',
            });
            return;
          }
        }
        enquiry.purchaseUrl = purchaseUrl;
      }
      if (typeof body.message === 'string') {
        enquiry.message = cleanMultiline(body.message, 1200);
      }
      if (typeof body.status === 'string') {
        const rawStatus = cleanText(body.status, 40) as EnquiryStatus;
        if (rawStatus) {
          if (!ALLOWED_STATUSES.has(rawStatus)) {
            res.status(400).json({ error: 'Invalid status value.' });
            return;
          }
          enquiry.status = rawStatus;
        }
      }
      if (typeof body.notes === 'string') {
        enquiry.notes = cleanMultiline(body.notes, 1000);
      }

      enquiry.updatedAt = new Date().toISOString();
      saveDatabase(db);
      res.json({ enquiry });
    } catch (error) {
      console.error('Failed to update enquiry:', error);
      res.status(500).json({ error: 'Failed to update enquiry.' });
    }
  });

  app.patch('/api/admin/enquiries/:id/approve', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 60);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const username = cleanText(body.username, 40).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const purchaseUrl = cleanText(body.purchaseUrl, 300);

    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      res.status(400).json({
        error:
          'Username must be 3-32 characters using letters, numbers, dots, underscores, or hyphens.',
      });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }
    if (purchaseUrl) {
      try {
        const parsedUrl = new URL(purchaseUrl);
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          throw new Error('Invalid protocol');
        }
      } catch {
        res.status(400).json({
          error: 'Purchase website link must be a valid http:// or https:// URL.',
        });
        return;
      }
    }

    try {
      const db = loadDatabase();
      const enquiry = db.enquiries.find((e) => e.id === id);
      if (!enquiry) {
        res.status(404).json({ error: 'Enquiry not found.' });
        return;
      }
      if (db.accounts.some((a) => a.orderId === enquiry.id)) {
        res.status(409).json({ error: 'A customer login already exists for this request.' });
        return;
      }
      if (db.accounts.some((a) => a.username === username)) {
        res.status(409).json({ error: 'That username is already taken. Choose another.' });
        return;
      }

      const now = new Date().toISOString();
      const enquiryPhone = enquiry.phone.replace(/\D/g, '').slice(-10);
      let customer =
        db.customers.find((c) => c.id === enquiry.customerId) ??
        db.customers.find((c) => c.phone.replace(/\D/g, '').slice(-10) === enquiryPhone);
      if (!customer) {
        customer = {
          id: createId('cust'),
          name: enquiry.name,
          phone: enquiry.phone,
          email: enquiry.email,
          businessName: enquiry.businessName,
          businessType: enquiry.businessType,
          city: enquiry.city,
          createdAt: now,
          updatedAt: now,
        };
        db.customers.push(customer);
      }

      const { salt, hash } = hashPassword(password);
      const account: CustomerAccountRecord = {
        id: createId('acct'),
        customerId: customer.id,
        orderId: enquiry.id,
        username,
        salt,
        hash,
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      db.accounts.push(account);

      enquiry.purchaseUrl = purchaseUrl;
      enquiry.status = 'Converted';
      enquiry.notes = `${enquiry.notes ? `${enquiry.notes} ` : ''}Approved. Customer login "${username}" created.`.trim();
      enquiry.updatedAt = now;

      db.orders = db.orders.filter((o) => o.id !== enquiry.id);
      const order = createOrderFromEnquiry(db, enquiry, username, purchaseUrl);
      db.orders.unshift(order);

      saveDatabase(db);
      res.json({ enquiry, account: toPublicAccount(account), order });
    } catch (error) {
      console.error('Failed to approve enquiry:', error);
      res.status(500).json({ error: 'Could not approve request and create login.' });
    }
  });

  app.delete('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 60);
    try {
      const db = loadDatabase();
      const index = db.enquiries.findIndex((e) => e.id === id);
      if (index === -1) {
        res.status(404).json({ error: 'Enquiry not found.' });
        return;
      }
      db.enquiries.splice(index, 1);
      db.accounts = db.accounts.filter((a) => a.orderId !== id);
      db.orders = db.orders.filter((o) => o.id !== id);
      saveDatabase(db);
      res.json({ success: true });
    } catch (error) {
      console.error('Failed to delete enquiry:', error);
      res.status(500).json({ error: 'Failed to delete enquiry.' });
    }
  });

  app.put('/api/admin/plans/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 60);
    const body = (req.body ?? {}) as Record<string, unknown>;
    try {
      const db = loadDatabase();
      const plan = db.plans.find((p) => p.id === id);
      if (!plan) {
        res.status(404).json({ error: 'Pricing plan not found.' });
        return;
      }

      const name = cleanText(body.name, 60);
      const tagline = cleanText(body.tagline, 200);
      const originalPrice = Number(body.originalPrice);
      const offerPrice = Number(body.offerPrice);
      const warrantyLabel = cleanText(body.warrantyLabel, 100);
      const supportLabel = cleanText(body.supportLabel, 100);
      const ctaLabel = cleanText(body.ctaLabel, 60);
      const features = Array.isArray(body.features)
        ? body.features.map((f) => cleanText(f, 160)).filter(Boolean).slice(0, 12)
        : plan.features;

      if (!name || Number.isNaN(originalPrice) || Number.isNaN(offerPrice) || offerPrice <= 0) {
        res.status(400).json({ error: 'Please provide valid plan name and prices.' });
        return;
      }

      plan.name = name;
      plan.code = name.toUpperCase().slice(0, 24);
      plan.tagline = tagline || plan.tagline;
      plan.originalPrice = Math.round(originalPrice);
      plan.offerPrice = Math.round(offerPrice);
      plan.warrantyLabel = warrantyLabel || plan.warrantyLabel;
      plan.supportLabel = supportLabel || plan.supportLabel;
      plan.ctaLabel = ctaLabel || plan.ctaLabel;
      plan.features = features.length > 0 ? features : plan.features;
      if (typeof body.popular === 'boolean') {
        if (body.popular) {
          db.plans.forEach((p) => {
            p.popular = p.id === plan.id;
          });
        } else {
          plan.popular = false;
        }
      }

      saveDatabase(db);
      res.json({ plan, plans: db.plans });
    } catch (error) {
      console.error('Failed to update plan:', error);
      res.status(500).json({ error: 'Failed to update pricing plan.' });
    }
  });

  app.put('/api/admin/hardware/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 60);
    const body = (req.body ?? {}) as Record<string, unknown>;
    try {
      const db = loadDatabase();
      const item = db.hardware.find((h) => h.id === id);
      if (!item) {
        res.status(404).json({ error: 'Hardware product not found.' });
        return;
      }

      const name = cleanText(body.name, 100);
      const category = cleanText(body.category, 60);
      const shortDescription = cleanText(body.shortDescription, 280);
      const warranty = cleanText(body.warranty, 100);
      const compatibility = cleanText(body.compatibility, 100);
      const imageUrl = cleanText(body.imageUrl, 300);
      const specs = Array.isArray(body.specs)
        ? body.specs.map((s) => cleanText(s, 140)).filter(Boolean).slice(0, 8)
        : item.specs;

      if (!name || !shortDescription) {
        res.status(400).json({ error: 'Please provide product name and description.' });
        return;
      }
      if (imageUrl && !isValidImageUrl(imageUrl)) {
        res.status(400).json({ error: 'Invalid image URL protocol.' });
        return;
      }

      item.name = name;
      item.category = category || item.category;
      item.shortDescription = shortDescription;
      item.warranty = warranty || item.warranty;
      item.compatibility = compatibility || item.compatibility;
      item.imageUrl = imageUrl || item.imageUrl;
      item.specs = specs.length > 0 ? specs : item.specs;

      saveDatabase(db);
      res.json({ item });
    } catch (error) {
      console.error('Failed to update hardware:', error);
      res.status(500).json({ error: 'Failed to update hardware product.' });
    }
  });

  app.post('/api/admin/hardware', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = cleanText(body.name, 100);
    const category = cleanText(body.category, 60) || 'Accessory';
    const shortDescription = cleanText(body.shortDescription, 280);
    const warranty = cleanText(body.warranty, 100) || '1-Year Replacement Warranty';
    const compatibility = cleanText(body.compatibility, 100) || 'All ShopiQ Bundles';
    const imageUrl = cleanText(body.imageUrl, 300);
    const specs = Array.isArray(body.specs)
      ? body.specs.map((s) => cleanText(s, 140)).filter(Boolean).slice(0, 8)
      : [];

    if (!name || !shortDescription) {
      res.status(400).json({ error: 'Please provide product name and description.' });
      return;
    }
    if (imageUrl && !isValidImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Invalid image URL protocol.' });
      return;
    }

    try {
      const db = loadDatabase();
      const newItem: HardwareProduct = {
        id: createId('hw'),
        name,
        category,
        shortDescription,
        specs,
        warranty,
        compatibility,
        imageUrl: imageUrl || '/src/assets/images/hardware_pos_papers_1797830346835.jpg',
        sortOrder: db.hardware.length + 1,
      };
      db.hardware.push(newItem);
      saveDatabase(db);
      res.status(201).json({ item: newItem });
    } catch (error) {
      console.error('Failed to add hardware:', error);
      res.status(500).json({ error: 'Failed to create hardware product.' });
    }
  });

  app.delete('/api/admin/hardware/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 60);
    try {
      const db = loadDatabase();
      const index = db.hardware.findIndex((h) => h.id === id);
      if (index === -1) {
        res.status(404).json({ error: 'Hardware product not found.' });
        return;
      }
      db.hardware.splice(index, 1);
      saveDatabase(db);
      res.json({ success: true });
    } catch (error) {
      console.error('Failed to delete hardware:', error);
      res.status(500).json({ error: 'Failed to delete hardware product.' });
    }
  });

  app.post('/api/admin/faqs', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const question = cleanText(body.question, 220);
    const answer = cleanMultiline(body.answer, 1200);
    const category = cleanText(body.category, 60) || 'General';

    if (!question || !answer) {
      res.status(400).json({ error: 'Please enter both question and answer.' });
      return;
    }

    try {
      const db = loadDatabase();
      const newFaq: FaqItem = {
        id: createId('faq'),
        question,
        answer,
        category,
        sortOrder: db.faqs.length + 1,
      };
      db.faqs.push(newFaq);
      saveDatabase(db);
      res.status(201).json({ faq: newFaq });
    } catch (error) {
      console.error('Failed to add FAQ:', error);
      res.status(500).json({ error: 'Failed to add FAQ item.' });
    }
  });

  app.put('/api/admin/faqs/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 60);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const question = cleanText(body.question, 220);
    const answer = cleanMultiline(body.answer, 1200);
    const category = cleanText(body.category, 60);

    if (!question || !answer) {
      res.status(400).json({ error: 'Please enter both question and answer.' });
      return;
    }

    try {
      const db = loadDatabase();
      const faq = db.faqs.find((f) => f.id === id);
      if (!faq) {
        res.status(404).json({ error: 'FAQ item not found.' });
        return;
      }
      faq.question = question;
      faq.answer = answer;
      faq.category = category || faq.category;
      saveDatabase(db);
      res.json({ faq });
    } catch (error) {
      console.error('Failed to update FAQ:', error);
      res.status(500).json({ error: 'Failed to update FAQ item.' });
    }
  });

  app.delete('/api/admin/faqs/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 60);
    try {
      const db = loadDatabase();
      const index = db.faqs.findIndex((f) => f.id === id);
      if (index === -1) {
        res.status(404).json({ error: 'FAQ item not found.' });
        return;
      }
      db.faqs.splice(index, 1);
      saveDatabase(db);
      res.json({ success: true });
    } catch (error) {
      console.error('Failed to delete FAQ:', error);
      res.status(500).json({ error: 'Failed to delete FAQ item.' });
    }
  });

  // Admin Navbar & Logo Branding Management
  app.put('/api/admin/branding', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const logoBody = (body.logo ?? {}) as Record<string, unknown>;
    const navBody = (body.navbar ?? {}) as Record<string, unknown>;

    const brandLead = cleanText(logoBody.brandLead, 20);
    const brandHighlight = cleanText(logoBody.brandHighlight, 20);
    const tagline = cleanText(logoBody.tagline, 60);
    const imageUrl = cleanText(logoBody.imageUrl, 400);

    if (!brandLead) {
      res.status(400).json({ error: 'Please enter the logo brand name.' });
      return;
    }
    if (imageUrl && !isValidImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Logo image must be a valid image path or URL.' });
      return;
    }

    const offerBarText = cleanText(navBody.offerBarText, 160);
    const offerBarPrice = cleanText(navBody.offerBarPrice, 30);
    const offerBarLinkLabel = cleanText(navBody.offerBarLinkLabel, 40);
    const offerBarLinkHref = cleanText(navBody.offerBarLinkHref, 200);
    const contactLabel = cleanText(navBody.contactLabel, 40);
    const customerLoginLabel = cleanText(navBody.customerLoginLabel, 40);
    const demoButtonLabel = cleanText(navBody.demoButtonLabel, 40);

    if (offerBarLinkHref && !isValidHref(offerBarLinkHref)) {
      res.status(400).json({
        error: 'Offer bar link must start with # or / or be a valid http(s) URL.',
      });
      return;
    }

    const rawLinks = Array.isArray(navBody.navLinks) ? navBody.navLinks : [];
    const navLinks = rawLinks
      .map((entry) => {
        const item = (entry ?? {}) as Record<string, unknown>;
        return {
          label: cleanText(item.label, 30),
          href: cleanText(item.href, 200),
        };
      })
      .filter((link) => link.label.length > 0 && link.href.length > 0)
      .slice(0, 8);

    if (navLinks.length === 0) {
      res.status(400).json({ error: 'Please add at least one navigation link.' });
      return;
    }
    if (navLinks.some((link) => !isValidHref(link.href))) {
      res.status(400).json({
        error: 'Every navigation link must start with # or / or be a valid http(s) URL.',
      });
      return;
    }

    try {
      const db = loadDatabase();
      db.logo = {
        brandLead,
        brandHighlight: brandHighlight || 'iQ',
        tagline,
        imageUrl,
      };
      db.navbar = {
        offerBarText: offerBarText || db.navbar.offerBarText,
        offerBarPrice: offerBarPrice || db.navbar.offerBarPrice,
        offerBarLinkLabel: offerBarLinkLabel || db.navbar.offerBarLinkLabel,
        offerBarLinkHref: offerBarLinkHref || db.navbar.offerBarLinkHref,
        navLinks,
        contactLabel: contactLabel || 'Contact',
        customerLoginLabel: customerLoginLabel || 'Customer Login',
        demoButtonLabel: demoButtonLabel || 'Request Free Demo',
      };
      saveDatabase(db);
      res.json({ logo: db.logo, navbar: db.navbar });
    } catch (error) {
      console.error('Failed to update branding:', error);
      res.status(500).json({ error: 'Could not save navbar and logo changes.' });
    }
  });

  app.post('/api/admin/logo/image', requireAdmin, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const result = storeImageDataUrl(dataUrl, 'logo', uploadsDir);
    if ('error' in result) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ imageUrl: result.imageUrl });
  });

  // Admin Hero Section Content Management
  app.put('/api/admin/hero', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const eyebrow = cleanText(body.eyebrow, 160);
    const titleLead = cleanText(body.titleLead, 80);
    const titleHighlight = cleanText(body.titleHighlight, 80);
    const titleTail = cleanText(body.titleTail, 80);
    const subtitle = cleanMultiline(body.subtitle, 900);
    const primaryCtaLabel = cleanText(body.primaryCtaLabel, 60);
    const primaryCtaUrl = cleanText(body.primaryCtaUrl, 300);
    const imageUrl = cleanText(body.imageUrl, 400);
    const bullets = Array.isArray(body.bullets)
      ? body.bullets
          .map((b) => cleanText(b, 120))
          .filter(Boolean)
          .slice(0, 6)
      : [];

    if (!eyebrow || !titleLead || !titleHighlight || !subtitle) {
      res.status(400).json({
        error: 'Please provide the hero eyebrow, title headline, and subtitle.',
      });
      return;
    }
    if (primaryCtaUrl) {
      try {
        const parsedUrl = new URL(primaryCtaUrl);
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          throw new Error('Invalid protocol');
        }
      } catch {
        res.status(400).json({
          error: 'Primary button link must be a valid http:// or https:// URL.',
        });
        return;
      }
    }
    if (!imageUrl || !isValidImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Please provide a valid hero image path or URL.' });
      return;
    }

    try {
      const db = loadDatabase();
      db.hero = {
        eyebrow,
        titleLead,
        titleHighlight,
        titleTail,
        subtitle,
        primaryCtaLabel: primaryCtaLabel || 'Request Free Demo',
        primaryCtaUrl: primaryCtaUrl || db.hero.primaryCtaUrl,
        bullets: bullets.length > 0 ? bullets : db.hero.bullets,
        imageUrl,
      };
      saveDatabase(db);
      res.json({ hero: db.hero });
    } catch (error) {
      console.error('Failed to update hero section:', error);
      res.status(500).json({ error: 'Could not save hero section changes.' });
    }
  });

  app.post('/api/admin/hero/image', requireAdmin, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const result = storeImageDataUrl(dataUrl, 'hero', uploadsDir);
    if ('error' in result) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ imageUrl: result.imageUrl });
  });

  // Admin Payment Request Approval & Customer Login Management
  app.patch('/api/admin/orders/:id/confirm', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 80);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const username = cleanText(body.username, 40).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const purchaseUrl = cleanText(body.purchaseUrl, 300);

    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      res.status(400).json({
        error:
          'Username must be 3-32 characters using letters, numbers, dots, underscores, or hyphens.',
      });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }
    if (purchaseUrl) {
      try {
        const parsedUrl = new URL(purchaseUrl);
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          throw new Error('Invalid protocol');
        }
      } catch {
        res.status(400).json({
          error: 'Purchase website link must be a valid http:// or https:// URL.',
        });
        return;
      }
    }

    try {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === id);
      if (!order) {
        res.status(404).json({ error: 'Payment request not found.' });
        return;
      }
      if (order.status !== 'paid') {
        res.status(400).json({ error: 'This order has not been paid yet.' });
        return;
      }
      if (order.approvalStatus === 'approved') {
        res.status(409).json({ error: 'This order is already confirmed.' });
        return;
      }
      if (db.accounts.some((a) => a.username === username)) {
        res.status(409).json({ error: 'That username is already taken. Choose another.' });
        return;
      }

      const now = new Date().toISOString();
      const normalizedPhone = order.phone.replace(/\D/g, '').slice(-10);
      let customer = db.customers.find(
        (c) => c.name === order.customerName && c.phone.replace(/\D/g, '').slice(-10) === normalizedPhone
      );
      if (!customer) {
        customer =
          db.customers.find(
            (c) => c.phone.replace(/\D/g, '').slice(-10) === normalizedPhone
          ) ??
          (() => {
            const created = {
              id: createId('cust'),
              name: order.customerName,
              phone: order.phone,
              email: order.email,
              businessName: order.businessName,
              businessType: '',
              city: order.city,
              createdAt: now,
              updatedAt: now,
            };
            db.customers.push(created);
            return created;
          })();
      }

      const { salt, hash } = hashPassword(password);
      const account: CustomerAccountRecord = {
        id: createId('acct'),
        customerId: customer.id,
        orderId: order.id,
        username,
        salt,
        hash,
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      db.accounts.push(account);

      order.approvalStatus = 'approved';
      order.approvedAt = now;
      order.loginUsername = username;
      order.purchaseUrl = purchaseUrl;
      order.updatedAt = now;

      const relatedEnquiry = db.enquiries.find(
        (e) => e.type === 'plan' && e.message.includes(order.id)
      );
      if (relatedEnquiry) {
        relatedEnquiry.status = 'Converted';
        relatedEnquiry.notes = `${relatedEnquiry.notes ? `${relatedEnquiry.notes} ` : ''}Confirmed. Customer login "${username}" created.`.trim();
        relatedEnquiry.updatedAt = now;
      }

      saveDatabase(db);
      res.json({ order, account: toPublicAccount(account) });
    } catch (error) {
      console.error('Failed to confirm order:', error);
      res.status(500).json({ error: 'Could not confirm payment request.' });
    }
  });

  app.patch('/api/admin/orders/:id/link', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 80);
    const purchaseUrl = cleanText(req.body?.purchaseUrl, 300);
    if (purchaseUrl) {
      try {
        const parsedUrl = new URL(purchaseUrl);
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          throw new Error('Invalid protocol');
        }
      } catch {
        res.status(400).json({
          error: 'Purchase website link must be a valid http:// or https:// URL.',
        });
        return;
      }
    }
    try {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === id);
      if (!order) {
        res.status(404).json({ error: 'Payment request not found.' });
        return;
      }
      if (order.approvalStatus !== 'approved') {
        res.status(400).json({ error: 'Confirm this payment before setting the link.' });
        return;
      }
      order.purchaseUrl = purchaseUrl;
      order.updatedAt = new Date().toISOString();
      saveDatabase(db);
      res.json({ order });
    } catch (error) {
      console.error('Failed to update purchase link:', error);
      res.status(500).json({ error: 'Could not update purchase website link.' });
    }
  });

  app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 80);
    try {
      const db = loadDatabase();
      const index = db.orders.findIndex((o) => o.id === id);
      if (index === -1) {
        res.status(404).json({ error: 'Payment request not found.' });
        return;
      }
      db.orders.splice(index, 1);
      db.accounts = db.accounts.filter((a) => a.orderId !== id);
      db.enquiries = db.enquiries.filter(
        (e) => !(e.type === 'plan' && e.message.includes(id))
      );
      saveDatabase(db);
      res.json({ success: true });
    } catch (error) {
      console.error('Failed to delete order:', error);
      res.status(500).json({ error: 'Could not delete payment request.' });
    }
  });

  app.patch('/api/admin/orders/:id/reject', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 80);
    try {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === id);
      if (!order) {
        res.status(404).json({ error: 'Payment request not found.' });
        return;
      }
      const now = new Date().toISOString();
      order.approvalStatus = 'rejected';
      order.updatedAt = now;

      const relatedEnquiry =
        db.enquiries.find((e) => e.id === order.id) ??
        db.enquiries.find((e) => e.type === 'plan' && e.message.includes(order.id));
      if (relatedEnquiry) {
        relatedEnquiry.status = 'Closed';
        relatedEnquiry.updatedAt = now;
      }

      saveDatabase(db);
      res.json({ order });
    } catch (error) {
      console.error('Failed to reject order:', error);
      res.status(500).json({ error: 'Could not reject payment request.' });
    }
  });

  app.patch('/api/admin/customers/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 80);
    const body = (req.body ?? {}) as Record<string, unknown>;
    try {
      const db = loadDatabase();
      const customer = db.customers.find((c) => c.id === id);
      if (!customer) {
        res.status(404).json({ error: 'Customer not found.' });
        return;
      }
      if (typeof body.name === 'string') {
        const name = cleanText(body.name, 100);
        if (name.length < 2) {
          res.status(400).json({ error: 'Please enter a valid full name.' });
          return;
        }
        customer.name = name;
      }
      if (typeof body.phone === 'string') {
        const phone = cleanText(body.phone, 24).replace(/\D/g, '');
        if (phone.length < 10 || phone.length > 15) {
          res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
          return;
        }
        customer.phone = phone;
      }
      if (typeof body.email === 'string') {
        const email = cleanText(body.email, 140);
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          res.status(400).json({ error: 'Please enter a valid email address.' });
          return;
        }
        customer.email = email;
      }
      if (typeof body.businessName === 'string') {
        customer.businessName = cleanText(body.businessName, 140);
      }
      if (typeof body.businessType === 'string') {
        customer.businessType = cleanText(body.businessType, 100);
      }
      if (typeof body.city === 'string') {
        customer.city = cleanText(body.city, 100);
      }
      customer.updatedAt = new Date().toISOString();
      saveDatabase(db);
      res.json({ customer });
    } catch (error) {
      console.error('Failed to update customer:', error);
      res.status(500).json({ error: 'Could not update customer.' });
    }
  });

  app.delete('/api/admin/customers/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 80);
    try {
      const db = loadDatabase();
      const index = db.customers.findIndex((c) => c.id === id);
      if (index === -1) {
        res.status(404).json({ error: 'Customer not found.' });
        return;
      }
      db.customers.splice(index, 1);
      saveDatabase(db);
      res.json({ success: true });
    } catch (error) {
      console.error('Failed to delete customer:', error);
      res.status(500).json({ error: 'Could not delete customer.' });
    }
  });

  app.patch('/api/admin/accounts/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 80);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';

    if (body.password !== undefined && (password.length < 6 || password.length > 128)) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    try {
      const db = loadDatabase();
      const account = db.accounts.find((a) => a.id === id);
      if (!account) {
        res.status(404).json({ error: 'Customer login not found.' });
        return;
      }
      if (password) {
        const { salt, hash } = hashPassword(password);
        account.salt = salt;
        account.hash = hash;
      }
      if (typeof body.active === 'boolean') {
        account.active = body.active;
      }
      account.updatedAt = new Date().toISOString();
      saveDatabase(db);
      res.json({ account: toPublicAccount(account) });
    } catch (error) {
      console.error('Failed to update customer login:', error);
      res.status(500).json({ error: 'Could not update customer login.' });
    }
  });

  // Customer Portal Auth Routes
  app.post('/api/customer/login', (req, res) => {
    const username = cleanText(req.body?.username, 40).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password) {
      res.status(400).json({ error: 'Please enter your username and password.' });
      return;
    }

    try {
      const db = loadDatabase();
      const account = db.accounts.find((a) => a.username === username);
      if (!account || !verifyPassword(password, account)) {
        res.status(401).json({ error: 'Incorrect username or password.' });
        return;
      }
      if (!account.active) {
        res.status(403).json({ error: 'This login has been disabled. Please contact support.' });
        return;
      }
      const order = db.orders.find((o) => o.id === account.orderId);
      if (order) {
        if (order.approvalStatus !== 'approved') {
          res.status(403).json({
            error: 'Your purchase is not confirmed by admin yet. Please try again later.',
          });
          return;
        }
      } else {
        const approvedEnquiry = db.enquiries.find(
          (e) => e.id === account.orderId && e.status === 'Converted'
        );
        if (!approvedEnquiry) {
          res.status(403).json({
            error: 'Your purchase is not confirmed by admin yet. Please try again later.',
          });
          return;
        }
      }
      const token = issueCustomerSessionToken(account.id);
      res.json({ token, session: buildCustomerSession(account) });
    } catch (error) {
      console.error('Customer login failed:', error);
      res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
    }
  });

  app.get('/api/customer/me', requireCustomer, (req, res) => {
    const accountId = (req as Request & { customerAccountId?: string }).customerAccountId;
    const db = loadDatabase();
    const account = db.accounts.find((a) => a.id === accountId);
    if (!account || !account.active) {
      res.status(401).json({ error: 'Customer session is no longer valid.' });
      return;
    }
    res.json({ session: buildCustomerSession(account) });
  });

  app.post('/api/customer/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) {
      activeCustomerSessions.delete(token);
    }
    res.json({ success: true });
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShopiQ server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Fatal server startup error:', error);
  process.exit(1);
});
