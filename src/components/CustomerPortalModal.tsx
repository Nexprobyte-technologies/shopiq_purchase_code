import {
  BadgeCheck,
  Check,
  CreditCard,
  ExternalLink,
  Globe,
  Loader2,
  LogOut,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  buildWhatsAppLink,
  formatINR,
  PAYMENT_SUCCESS_URL,
  type CustomerPortalSession,
} from '../types/shopiq.ts';

interface CustomerPortalModalProps {
  onClose: () => void;
}

export function CustomerPortalModal({ onClose }: CustomerPortalModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [session, setSession] = useState<CustomerPortalSession | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, submitting]);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Please enter your username and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = (await res.json()) as {
        token?: string;
        session?: CustomerPortalSession;
        error?: string;
      };
      if (!res.ok || !data.token || !data.session) {
        throw new Error(data.error || 'Unable to sign in.');
      }
      setToken(data.token);
      setSession(data.session);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/customer/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined);
    }
    setToken(null);
    setSession(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A2E]/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Customer login"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close customer login"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#070A2E]/10 text-[#070A2E] transition-colors hover:bg-[#070A2E]/20 disabled:opacity-50"
        >
          <X className="h-4 w-4" />
        </button>

        {session ? (
          <div className="px-6 py-8 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl shopiq-gradient-bg text-white">
                <BadgeCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
                  Purchase Confirmed
                </p>
                <h3 className="font-display text-xl font-bold text-[#070A2E]">
                  Welcome, {session.account.businessName || session.account.name}
                </h3>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-[#070A2E]/10 bg-[#F6F4FF] p-5">
              <p className="text-xs font-semibold text-[#070A2E]/55">Active Plan</p>
              <h4 className="mt-0.5 font-display text-2xl font-extrabold text-[#070A2E]">
                {session.order?.planName || session.plan?.name || 'ShopiQ Bundle'}
              </h4>
              {session.plan?.tagline && (
                <p className="mt-1 text-sm text-[#070A2E]/70">{session.plan.tagline}</p>
              )}

              {session.plan && session.plan.features.length > 0 && (
                <ul className="mt-4 space-y-2 text-sm text-[#070A2E]/85">
                  {session.plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#7B2CFF]/10 text-[#7B2CFF]">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#070A2E]/10 p-4">
                <p className="text-xs font-medium text-[#070A2E]/55">Login Username</p>
                <p className="mt-1 text-sm font-bold text-[#070A2E]">
                  {session.account.username}
                </p>
              </div>
              <div className="rounded-xl border border-[#070A2E]/10 p-4">
                <p className="text-xs font-medium text-[#070A2E]/55">Amount Paid</p>
                <p className="mt-1 text-sm font-bold text-[#070A2E] tabular-nums">
                  {session.order
                    ? formatINR(Math.round(session.order.amount / 100))
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-[#070A2E]/10 p-4">
                <p className="text-xs font-medium text-[#070A2E]/55">Order ID</p>
                <p className="mt-1 break-all text-xs font-semibold text-[#070A2E]">
                  {session.order?.id || '—'}
                </p>
              </div>
              <div className="rounded-xl border border-[#070A2E]/10 p-4">
                <p className="text-xs font-medium text-[#070A2E]/55">Payment ID</p>
                <p className="mt-1 break-all text-xs font-semibold text-[#070A2E]">
                  {session.order?.paymentId || '—'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Your payment has been verified and approved by admin. Contact support if you
                need help with installation, software setup, or hardware warranty.
              </span>
            </div>

            <a
              href={session.order?.purchaseUrl || PAYMENT_SUCCESS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl shopiq-gradient-bg px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#0090FF]/25 transition-transform hover:scale-[1.01]"
            >
              <Globe className="h-4 w-4" />
              <span>Open Purchase Website</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
              <a
                href={buildWhatsAppLink(
                  `Hello ShopiQ Team, I am ${session.account.name} (username: ${session.account.username}). I need support for my ${session.order?.planName || 'ShopiQ'} bundle.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center rounded-xl border border-[#070A2E]/15 px-5 py-3 text-sm font-semibold text-[#070A2E] transition-colors hover:bg-[#F6F4FF]"
              >
                Contact Support
              </a>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#070A2E]/15 px-5 py-3 text-sm font-semibold text-[#070A2E] transition-colors hover:bg-[#F6F4FF]"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="shopiq-hero-mesh rounded-t-3xl px-6 pb-6 pt-7 text-white sm:px-8">
              <div className="flex items-center gap-2">
                <UserRound className="h-5 w-5 text-[#00C6FF]" />
                <p className="text-xs font-semibold uppercase tracking-wider text-[#00C6FF]">
                  Customer Portal
                </p>
              </div>
              <h3 className="mt-1 font-display text-2xl font-bold">Customer Login</h3>
              <p className="mt-1 text-sm text-white/70">
                Sign in with the username and password created for you by the admin after
                your payment is confirmed.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4 px-6 py-6 sm:px-8" noValidate>
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="customer-username"
                  className="block text-xs font-semibold text-[#070A2E]"
                >
                  Username
                </label>
                <input
                  id="customer-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username provided by admin"
                  className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="customer-password"
                  className="block text-xs font-semibold text-[#070A2E]"
                >
                  Password
                </label>
                <input
                  id="customer-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password provided by admin"
                  className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl shopiq-gradient-bg px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#0090FF]/25 transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <UserRound className="h-4 w-4" />
                    <span>Sign In</span>
                  </>
                )}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#070A2E]/55">
                <CreditCard className="h-3 w-3" /> Login is activated only after admin
                confirms your payment.
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
