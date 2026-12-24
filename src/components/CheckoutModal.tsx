import {
  CheckCircle2,
  CreditCard,
  Loader2,
  MessageCircle,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  buildWhatsAppLink,
  formatINR,
  PAY_NOW_URL,
  type PricingPlan,
} from '../types/shopiq.ts';

interface CheckoutModalProps {
  plan: PricingPlan;
  onClose: () => void;
  onOpenCustomerLogin: () => void;
}

export function CheckoutModal({ plan, onClose, onOpenCustomerLogin }: CheckoutModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<{
    mode: 'whatsapp' | 'pay';
    enquiryId: string;
    orderId?: string;
    whatsappUrl: string;
  } | null>(null);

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

  const validateDetails = (): string | null => {
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return null;
    }
    if (digits.length < 10 || digits.length > 15) {
      setError('Please enter a valid 10-digit phone or WhatsApp number.');
      return null;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return null;
    }
    return digits;
  };

  const buildWhatsAppOrderUrl = (digits: string, enquiryId: string, orderId: string) => {
    const waLines = [
      `Hello ShopiQ Team, I would like to buy the ${plan.name} plan.`,
      `Plan: ${plan.name} — ${formatINR(plan.offerPrice)}`,
      `Name: ${name.trim()}`,
      `Phone: ${digits}`,
      email.trim() ? `Email: ${email.trim()}` : '',
      businessName.trim() ? `Business: ${businessName.trim()}` : '',
      city.trim() ? `City: ${city.trim()}` : '',
      notes.trim() ? `Notes: ${notes.trim()}` : '',
      enquiryId ? `Reference ID: ${enquiryId}` : '',
      orderId ? `Order ID: ${orderId}` : '',
    ].filter(Boolean);
    return buildWhatsAppLink(waLines.join('\n'));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const digits = validateDetails();
    if (!digits) return;

    setSubmitting(true);
    const whatsappWindow = window.open('', '_blank');

    try {
      const message = [
        `New Buy Now request for the ${plan.name} plan (${formatINR(plan.offerPrice)} offer price).`,
        notes.trim() ? `Notes: ${notes.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' ');

      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'plan',
          name: name.trim(),
          phone: digits,
          email: email.trim(),
          businessName: businessName.trim(),
          businessType: '',
          city: city.trim(),
          selectedPlan: plan.name,
          selectedHardware: '',
          gstMode: 'Both',
          message,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        enquiryId?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Could not submit your request. Please try again.');
      }

      const enquiryId = data.enquiryId || '';
      const whatsappUrl = buildWhatsAppOrderUrl(digits, enquiryId, '');

      setSuccess({ mode: 'whatsapp', enquiryId, whatsappUrl });

      if (whatsappWindow) {
        whatsappWindow.location.href = whatsappUrl;
      } else {
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      if (whatsappWindow) {
        whatsappWindow.close();
      }
      setError(err instanceof Error ? err.message : 'Unable to send your request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayNow = async () => {
    const digits = validateDetails();
    if (!digits) return;

    setSubmitting(true);
    const payWindow = window.open('', '_blank');

    try {
      const response = await fetch('/api/payments/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: plan.id,
          customer: {
            name: name.trim(),
            phone: digits,
            email: email.trim(),
            businessName: businessName.trim(),
            city: city.trim(),
          },
          notes: notes.trim(),
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        enquiryId?: string;
        orderId?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Could not create your payment request. Please try again.');
      }

      const enquiryId = data.enquiryId || '';
      const orderId = data.orderId || '';
      const whatsappUrl = buildWhatsAppOrderUrl(digits, enquiryId, orderId);

      setSuccess({ mode: 'pay', enquiryId, orderId, whatsappUrl });

      if (payWindow) {
        payWindow.location.href = PAY_NOW_URL;
      } else {
        window.open(PAY_NOW_URL, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      if (payWindow) {
        payWindow.close();
      }
      setError(err instanceof Error ? err.message : 'Unable to create your payment request.');
    } finally {
      setSubmitting(false);
    }
  };

  const savings = Math.max(0, plan.originalPrice - plan.offerPrice);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A2E]/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Buy ${plan.name} plan`}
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
          aria-label="Close request form"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 disabled:opacity-50"
        >
          <X className="h-4 w-4" />
        </button>

        {success ? (
          <div className="px-6 py-12 text-center sm:px-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle2 className="h-9 w-9 text-emerald-600" />
            </div>
            <h3 className="mt-5 font-display text-2xl font-bold text-[#070A2E]">
              {success.mode === 'pay' ? 'Payment Request Created!' : 'Request Sent!'}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#070A2E]/70">
              {success.mode === 'pay' ? (
                <>
                  Thank you for choosing the <strong>{plan.name}</strong> bundle. Your details
                  have been sent to the admin panel&apos;s <strong>Enquiries</strong> and{' '}
                  <strong>Payment Requests</strong>. Complete your payment on Razorpay — after
                  verification, the admin will create your login username and password.
                </>
              ) : (
                <>
                  Thank you for choosing the <strong>{plan.name}</strong> bundle. Your details
                  have been sent to the admin panel and your WhatsApp chat has been opened.
                  After approval, the admin will create your login username and password.
                </>
              )}
            </p>
            {success.enquiryId && (
              <div className="mx-auto mt-5 max-w-xs rounded-2xl border border-[#070A2E]/10 bg-[#F6F4FF] px-4 py-3 text-left text-xs text-[#070A2E]/75">
                <p>
                  <span className="font-semibold text-[#070A2E]">Reference ID:</span>{' '}
                  {success.enquiryId}
                </p>
                {success.orderId && (
                  <p className="mt-1">
                    <span className="font-semibold text-[#070A2E]">Payment Request ID:</span>{' '}
                    {success.orderId}
                  </p>
                )}
                <p className="mt-1">
                  <span className="font-semibold text-[#070A2E]">Status:</span>{' '}
                  {success.mode === 'pay'
                    ? 'Pending payment verification'
                    : 'Pending admin approval'}
                </p>
              </div>
            )}
            <p className="mt-5 rounded-xl border border-[#0090FF]/20 bg-[#0090FF]/5 px-4 py-3 text-xs leading-relaxed text-[#070A2E]/75">
              Once the admin approves your request, sign in with the username and password
              provided by the admin to access your purchase.
            </p>
            {success.mode === 'pay' && (
              <a
                href={PAY_NOW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition-transform hover:scale-[1.01]"
              >
                <CreditCard className="h-4 w-4" />
                <span>Pay Now on Razorpay</span>
              </a>
            )}
            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
              <a
                href={success.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#25D366]/25 transition-transform hover:scale-[1.01]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Continue on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={onOpenCustomerLogin}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl shopiq-gradient-bg px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#0090FF]/25 transition-transform hover:scale-[1.01]"
              >
                Customer Login
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-3 inline-flex w-full items-center justify-center rounded-xl border border-[#070A2E]/15 px-5 py-3 text-sm font-semibold text-[#070A2E] transition-colors hover:bg-[#F6F4FF]"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            <div className="shopiq-hero-mesh rounded-t-3xl px-6 pb-6 pt-7 text-white sm:px-8">
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#00C6FF]">
                  WhatsApp Order Request
                </p>
              </div>
              <h3 className="mt-1 font-display text-2xl font-bold">
                Buy {plan.name} Bundle
              </h3>
              <p className="mt-1 text-sm text-white/70">{plan.tagline}</p>

              <div className="mt-5 flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-white/15 bg-white/8 px-4 py-3.5">
                <div>
                  <p className="text-xs text-white/65">One-time bundle price</p>
                  <div className="mt-0.5 flex items-baseline gap-2 tabular-nums">
                    <span className="font-display text-3xl font-extrabold">
                      {formatINR(plan.offerPrice)}
                    </span>
                    <span className="text-xs text-white/55 line-through">
                      {formatINR(plan.originalPrice)}
                    </span>
                  </div>
                </div>
                {savings > 0 && (
                  <span className="rounded-full bg-[#00C6FF]/20 px-3 py-1 text-xs font-semibold text-[#00C6FF]">
                    Save {formatINR(savings)}
                  </span>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 px-6 py-6 sm:px-8" noValidate>
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-semibold text-[#070A2E]"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-xs font-semibold text-[#070A2E]"
                  >
                    Phone / WhatsApp <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20 tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="checkout-email"
                  className="block text-xs font-semibold text-[#070A2E]"
                >
                  Email Address
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Optional email"
                  className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="checkout-business"
                    className="block text-xs font-semibold text-[#070A2E]"
                  >
                    Shop / Business Name
                  </label>
                  <input
                    id="checkout-business"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g., Sri Lakshmi Stores"
                    className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-city"
                    className="block text-xs font-semibold text-[#070A2E]"
                  >
                    City / District
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Coimbatore"
                    className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="checkout-notes"
                  className="block text-xs font-semibold text-[#070A2E]"
                >
                  Delivery / Installation Notes
                </label>
                <textarea
                  id="checkout-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional — delivery address or preferred installation time"
                  className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handlePayNow()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition-transform duration-150 hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                <span>Pay Now — {formatINR(plan.offerPrice)}</span>
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl shopiq-gradient-bg px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#0090FF]/25 transition-transform duration-150 hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sending Request...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Send Request &amp; Continue on WhatsApp</span>
                  </>
                )}
              </button>

              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-[#070A2E]/55">
                <span className="inline-flex items-center gap-1">
                  <MessageCircle className="h-3 w-3" /> Opens WhatsApp with your details
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Admin approves &amp; creates your login
                </span>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
