import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import type {
  PaymentConfigResponse,
  PaymentOrderRecord,
} from '../src/types/shopiq.ts';

const require = createRequire(import.meta.url);

const DEFAULT_REDIRECT_URL = 'https://permium-billing-software.vercel.app/';

export function getRazorpayKeyId(): string {
  return (process.env.RAZORPAY_KEY_ID ?? '').trim();
}

export function getRazorpayKeySecret(): string {
  return (process.env.RAZORPAY_KEY_SECRET ?? '').trim();
}

export function hasRazorpayKeys(): boolean {
  return getRazorpayKeyId().length > 0 && getRazorpayKeySecret().length > 0;
}

export function getPaymentRedirectUrl(): string {
  const configured = (process.env.PAYMENT_SUCCESS_REDIRECT_URL ?? '').trim();
  if (!configured) {
    return DEFAULT_REDIRECT_URL;
  }
  try {
    const parsed = new URL(configured);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // fall through to default
  }
  return DEFAULT_REDIRECT_URL;
}

export function getPaymentCurrency(): string {
  return (process.env.RAZORPAY_CURRENCY ?? 'INR').trim().toUpperCase() || 'INR';
}

export function isPaymentDemoMode(): boolean {
  if (hasRazorpayKeys()) {
    return false;
  }
  if ((process.env.PAYMENT_DEMO_MODE ?? '').trim().toLowerCase() === 'true') {
    return true;
  }
  return process.env.NODE_ENV !== 'production';
}

export function getPaymentConfig(): PaymentConfigResponse {
  return {
    configured: hasRazorpayKeys(),
    demoMode: isPaymentDemoMode(),
    keyId: getRazorpayKeyId(),
    currency: getPaymentCurrency(),
    redirectUrl: getPaymentRedirectUrl(),
  };
}

interface RazorpayOrderResponse {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

export async function createRazorpayOrder(input: {
  amount: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<RazorpayOrderResponse> {
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      amount: input.amount,
      currency: getPaymentCurrency(),
      receipt: input.receipt,
      notes: input.notes,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<RazorpayOrderResponse> & {
    error?: { description?: string };
  };

  if (!response.ok || !data.id) {
    const description = data.error?.description || 'Razorpay order creation failed.';
    throw new Error(description);
  }

  return {
    id: data.id,
    amount: data.amount ?? input.amount,
    currency: data.currency ?? getPaymentCurrency(),
    status: data.status ?? 'created',
  };
}

export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string
): boolean {
  const secret = getRazorpayKeySecret();
  if (!secret || !razorpayOrderId || !razorpayPaymentId || !signature) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const signatureBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== signatureBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, signatureBuf);
}

// ---------------------------------------------------------------------------
// Optional PostgreSQL persistence (enabled when DATABASE_URL is configured).
// Falls back silently to the JSON store when pg / DATABASE_URL is unavailable.
// ---------------------------------------------------------------------------

interface PgPoolLike {
  query(text: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}

let pgPool: PgPoolLike | null = null;
let pgInitPromise: Promise<PgPoolLike | null> | null = null;
let pgDisabled = false;

function isPostgresConfigured(): boolean {
  return (process.env.DATABASE_URL ?? '').trim().length > 0;
}

async function getPgPool(): Promise<PgPoolLike | null> {
  if (pgDisabled || !isPostgresConfigured()) {
    return null;
  }
  if (pgPool) {
    return pgPool;
  }
  if (!pgInitPromise) {
    pgInitPromise = (async () => {
      try {
        const pg = require('pg') as {
          Pool?: new (options: { connectionString: string; ssl?: unknown }) => PgPoolLike;
        };
        if (!pg.Pool) {
          throw new Error('pg Pool export not found.');
        }
        const connectionString = (process.env.DATABASE_URL ?? '').trim();
        const useSsl =
          (process.env.DATABASE_SSL ?? '').trim().toLowerCase() === 'true' ||
          /neon\.tech|supabase\.co|render\.com/i.test(connectionString);
        const pool = new pg.Pool({
          connectionString,
          ssl: useSsl ? { rejectUnauthorized: false } : undefined,
        });
        await pool.query(`
          CREATE TABLE IF NOT EXISTS shopiq_orders (
            id TEXT PRIMARY KEY,
            plan_id TEXT NOT NULL,
            plan_name TEXT NOT NULL,
            amount INTEGER NOT NULL,
            currency TEXT NOT NULL,
            status TEXT NOT NULL,
            razorpay_order_id TEXT NOT NULL DEFAULT '',
            razorpay_payment_id TEXT NOT NULL DEFAULT '',
            customer_name TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT NOT NULL DEFAULT '',
            business_name TEXT NOT NULL DEFAULT '',
            city TEXT NOT NULL DEFAULT '',
            notes TEXT NOT NULL DEFAULT '',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );
        `);
        pgPool = pool;
        return pool;
      } catch (error) {
        console.warn(
          'PostgreSQL persistence unavailable; using JSON order store instead:',
          error instanceof Error ? error.message : error
        );
        pgDisabled = true;
        return null;
      }
    })();
  }
  return pgInitPromise;
}

export async function persistOrderToPostgres(order: PaymentOrderRecord): Promise<void> {
  const pool = await getPgPool();
  if (!pool) {
    return;
  }
  try {
    await pool.query(
      `INSERT INTO shopiq_orders (
        id, plan_id, plan_name, amount, currency, status,
        razorpay_order_id, razorpay_payment_id, customer_name, phone,
        email, business_name, city, notes, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
      ON CONFLICT (id) DO UPDATE SET
        status = EXCLUDED.status,
        razorpay_order_id = EXCLUDED.razorpay_order_id,
        razorpay_payment_id = EXCLUDED.razorpay_payment_id,
        updated_at = EXCLUDED.updated_at`,
      [
        order.id,
        order.planId,
        order.planName,
        order.amount,
        order.currency,
        order.status,
        order.razorpayOrderId,
        order.razorpayPaymentId,
        order.customerName,
        order.phone,
        order.email,
        order.businessName,
        order.city,
        order.notes,
        order.createdAt,
        order.updatedAt,
      ]
    );
  } catch (error) {
    console.warn(
      'Failed to persist order to PostgreSQL:',
      error instanceof Error ? error.message : error
    );
  }
}

export async function fetchOrderFromPostgres(
  orderId: string
): Promise<PaymentOrderRecord | null> {
  const pool = await getPgPool();
  if (!pool) {
    return null;
  }
  try {
    const result = await pool.query('SELECT * FROM shopiq_orders WHERE id = $1 LIMIT 1', [
      orderId,
    ]);
    const row = result.rows[0];
    if (!row) {
      return null;
    }
    return {
      id: String(row.id),
      planId: String(row.plan_id),
      planName: String(row.plan_name),
      amount: Number(row.amount),
      currency: String(row.currency),
      status: String(row.status) as PaymentOrderRecord['status'],
      approvalStatus: 'pending',
      approvedAt: '',
      loginUsername: '',
      purchaseUrl: '',
      razorpayOrderId: String(row.razorpay_order_id ?? ''),
      razorpayPaymentId: String(row.razorpay_payment_id ?? ''),
      customerName: String(row.customer_name),
      phone: String(row.phone),
      email: String(row.email ?? ''),
      businessName: String(row.business_name ?? ''),
      city: String(row.city ?? ''),
      notes: String(row.notes ?? ''),
      createdAt: row.created_at ? new Date(String(row.created_at)).toISOString() : new Date().toISOString(),
      updatedAt: row.updated_at ? new Date(String(row.updated_at)).toISOString() : new Date().toISOString(),
    };
  } catch (error) {
    console.warn(
      'Failed to fetch order from PostgreSQL:',
      error instanceof Error ? error.message : error
    );
    return null;
  }
}
