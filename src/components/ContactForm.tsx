import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  buildWhatsAppLink,
  COMPANY_INFO,
  LIVE_DEMO_URL,
  type EnquiryType,
  type PricingPlan,
} from '../types/shopiq.ts';

interface ContactFormProps {
  plans: PricingPlan[];
  prefilledPlan?: string;
  prefilledHardware?: string;
}

export function ContactForm({
  plans,
  prefilledPlan = '',
  prefilledHardware = '',
}: ContactFormProps) {
  const [formType, setFormType] = useState<EnquiryType>('demo');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('Supermarket / Grocery');
  const [city, setCity] = useState('');
  const [selectedPlan, setSelectedPlan] = useState(prefilledPlan || 'GROWTH');
  const [selectedHardware, setSelectedHardware] = useState(prefilledHardware);
  const [gstMode, setGstMode] = useState<'GST' | 'Non-GST' | 'Both'>('Both');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<{ enquiryId: string; message: string } | null>(null);

  useEffect(() => {
    if (prefilledPlan) {
      setSelectedPlan(prefilledPlan);
      setFormType('plan');
    }
  }, [prefilledPlan]);

  useEffect(() => {
    if (prefilledHardware) {
      setSelectedHardware(prefilledHardware);
      setFormType('hardware');
    }
  }, [prefilledHardware]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(null);

    const digits = phone.replace(/\D/g, '');
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit phone or WhatsApp number.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: formType,
          name: name.trim(),
          phone: digits,
          email: email.trim(),
          businessName: businessName.trim(),
          businessType,
          city: city.trim(),
          selectedPlan,
          selectedHardware: selectedHardware.trim(),
          gstMode,
          message: message.trim(),
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        enquiryId?: string;
        message?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Could not submit request. Please try again.');
      }

      setSuccess({
        enquiryId: data.enquiryId || '',
        message:
          data.message ||
          'Thank you! Our team will reach out shortly to schedule your free demo.',
      });
      setName('');
      setPhone('');
      setEmail('');
      setBusinessName('');
      setCity('');
      setMessage('');
      setSelectedHardware('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDirectHref = buildWhatsAppLink(
    `Hello ShopiQ Team, I would like a free demo of ShopiQ Billing Software (${selectedPlan} plan).`
  );

  return (
    <section id="contact" className="bg-[#F6F4FF] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          {/* 14. Contact Section */}
          <div>
            <p className="text-sm font-semibold text-[#0090FF]">Contact &amp; Free Demo</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#070A2E] sm:text-4xl">
              Book Your Free ShopiQ Live Demo Today
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#070A2E]/70">
              Speak directly with Nexprobyte Technologies for bundle pricing, printer
              compatibility checks, or same-day billing software setup.
            </p>

            <div className="mt-8 space-y-5 rounded-3xl bg-[#070A2E] p-7 text-white shadow-xl">
              <div>
                <p className="font-display text-lg font-bold">{COMPANY_INFO.name}</p>
                <p className="mt-0.5 text-xs text-[#00C6FF]">
                  Powered by {COMPANY_INFO.poweredBy}
                </p>
              </div>

              <div className="space-y-4 border-t border-white/12 pt-5 text-sm">
                <a
                  href={`tel:+91${COMPANY_INFO.phoneRaw}`}
                  className="flex items-start gap-3 text-white/85 transition-colors hover:text-white"
                >
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6FF]" />
                  <div>
                    <p className="font-semibold tabular-nums">{COMPANY_INFO.phoneDisplay}</p>
                    <p className="text-xs text-white/60">Phone &amp; WhatsApp Support</p>
                  </div>
                </a>

                <a
                  href={COMPANY_INFO.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3 text-white/85 transition-colors hover:text-white"
                >
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6FF]" />
                  <div>
                    <p className="font-semibold">{COMPANY_INFO.website}</p>
                    <p className="text-xs text-white/60">Official Company Website</p>
                  </div>
                </a>

                <div className="flex items-start gap-3 text-white/85">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6FF]" />
                  <div>
                    {COMPANY_INFO.addressLines.map((line) => (
                      <p key={line} className="leading-snug">
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <a
                  href={LIVE_DEMO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl shopiq-gradient-bg px-5 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.01]"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Request Free Demo (Open Live App)</span>
                </a>
                <a
                  href={whatsappDirectHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/8 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/15"
                >
                  <MessageCircle className="h-4 w-4 text-[#00C6FF]" />
                  <span>Chat on WhatsApp ({COMPANY_INFO.phoneRaw})</span>
                </a>
              </div>
            </div>
          </div>

          {/* 15. Free Demo Request Form */}
          <div className="rounded-3xl border border-[#070A2E]/10 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#070A2E]/8 pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#070A2E]">
                  Free Demo &amp; Enquiry Form
                </h3>
                <p className="text-xs text-[#070A2E]/60">
                  We usually respond within 30 minutes during business hours.
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-[#F6F4FF] p-1">
                {(['demo', 'contact'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFormType(tab)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      (tab === 'demo' && formType !== 'contact') ||
                      (tab === 'contact' && formType === 'contact')
                        ? 'bg-[#070A2E] text-white shadow-sm'
                        : 'text-[#070A2E]/70 hover:text-[#070A2E]'
                    }`}
                  >
                    {tab === 'demo' ? 'Free Demo' : 'General Enquiry'}
                  </button>
                ))}
              </div>
            </div>

            {success ? (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                <h4 className="mt-3 font-display text-lg font-bold text-[#070A2E]">
                  Enquiry Received
                </h4>
                <p className="mt-1.5 text-sm text-[#070A2E]/75">{success.message}</p>
                {success.enquiryId && (
                  <p className="mt-2 text-xs font-medium text-[#070A2E]/55">
                    Reference ID: {success.enquiryId}
                  </p>
                )}
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <a
                    href={LIVE_DEMO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl shopiq-gradient-bg px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open Live Demo Now</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSuccess(null)}
                    className="rounded-xl bg-[#070A2E] px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    Submit Another Request
                  </button>
                  <a
                    href={whatsappDirectHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#070A2E]/15 bg-white px-5 py-2.5 text-xs font-semibold text-[#070A2E]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Message on WhatsApp</span>
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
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
                      htmlFor="demo-name"
                      className="block text-xs font-semibold text-[#070A2E]"
                    >
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="demo-name"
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
                      htmlFor="demo-phone"
                      className="block text-xs font-semibold text-[#070A2E]"
                    >
                      Phone / WhatsApp Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="demo-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20 tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="demo-business"
                      className="block text-xs font-semibold text-[#070A2E]"
                    >
                      Shop / Business Name
                    </label>
                    <input
                      id="demo-business"
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g., Sri Lakshmi Stores"
                      className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="demo-email"
                      className="block text-xs font-semibold text-[#070A2E]"
                    >
                      Email Address
                    </label>
                    <input
                      id="demo-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Optional email"
                      className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="demo-type"
                      className="block text-xs font-semibold text-[#070A2E]"
                    >
                      Business Category
                    </label>
                    <select
                      id="demo-type"
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                    >
                      <option>Supermarket / Grocery</option>
                      <option>Apparel / Boutique</option>
                      <option>Footwear Showroom</option>
                      <option>Mobile / Electronics</option>
                      <option>Pharmacy / Medical</option>
                      <option>Bakery / Sweet Shop</option>
                      <option>Hardware / Electricals</option>
                      <option>Stationery / Gift Shop</option>
                      <option>Wholesale / Distribution</option>
                      <option>Other Retail Store</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="demo-city"
                      className="block text-xs font-semibold text-[#070A2E]"
                    >
                      City / District
                    </label>
                    <input
                      id="demo-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g., Coimbatore"
                      className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="demo-plan"
                      className="block text-xs font-semibold text-[#070A2E]"
                    >
                      Interested Bundle
                    </label>
                    <select
                      id="demo-plan"
                      value={selectedPlan}
                      onChange={(e) => setSelectedPlan(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name} — ₹{p.offerPrice.toLocaleString('en-IN')}
                        </option>
                      ))}
                      <option value="Custom Hardware Only">Hardware / Consumables Only</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="demo-gst"
                      className="block text-xs font-semibold text-[#070A2E]"
                    >
                      Billing Requirement
                    </label>
                    <select
                      id="demo-gst"
                      value={gstMode}
                      onChange={(e) => setGstMode(e.target.value as 'GST' | 'Non-GST' | 'Both')}
                      className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                    >
                      <option value="Both">Both GST &amp; Non-GST</option>
                      <option value="GST">GST Billing Only</option>
                      <option value="Non-GST">Non-GST Billing Only</option>
                    </select>
                  </div>
                </div>

                {selectedHardware && (
                  <p className="text-xs font-medium text-[#7B2CFF]">
                    Hardware noted: {selectedHardware}
                  </p>
                )}

                <div>
                  <label
                    htmlFor="demo-message"
                    className="block text-xs font-semibold text-[#070A2E]"
                  >
                    Message or Preferred Demo Time
                  </label>
                  <textarea
                    id="demo-message"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share any questions about barcode labels, printers, or number of billing counters."
                    className="mt-1.5 w-full rounded-xl border border-[#070A2E]/15 bg-[#F6F4FF]/40 px-3.5 py-2.5 text-sm text-[#070A2E] placeholder:text-[#070A2E]/40 focus:border-[#0090FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0090FF]/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl shopiq-gradient-bg px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#0090FF]/25 transition-transform duration-150 hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Submitting Request...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Submit Free Demo Request</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
