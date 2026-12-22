import { Check, MessageCircle } from 'lucide-react';
import { buildWhatsAppLink, formatINR, type PricingPlan } from '../types/shopiq.ts';

interface PricingCardProps {
  plan: PricingPlan;
  onBuyPlan: (plan: PricingPlan) => void;
}

export function PricingCard({ plan, onBuyPlan }: PricingCardProps) {
  const savings = Math.max(0, plan.originalPrice - plan.offerPrice);
  const waHref = buildWhatsAppLink(
    `Hello ShopiQ Team, I am interested in the ${plan.name} plan (${formatINR(
      plan.offerPrice
    )} offer price). Please share order and installation details.`
  );

  return (
    <article
      className={`relative flex h-full flex-col rounded-3xl p-7 sm:p-8 transition-transform duration-200 hover:-translate-y-1 ${
        plan.popular
          ? 'bg-[#070A2E] text-white shadow-2xl shadow-[#7B2CFF]/25 ring-2 ring-[#00C6FF]'
          : 'border border-[#070A2E]/10 bg-white text-[#070A2E] shadow-sm hover:shadow-xl hover:shadow-[#070A2E]/8'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3
          className={`font-display text-xl font-extrabold tracking-tight ${
            plan.popular ? 'text-white' : 'text-[#070A2E]'
          }`}
        >
          {plan.name}
        </h3>
        {plan.popular && (
          <span className="shrink-0 whitespace-nowrap rounded-full shopiq-gradient-bg px-3 py-1 text-xs font-bold text-white">
            Most Popular
          </span>
        )}
      </div>

      <p
        className={`mt-2 text-sm leading-relaxed ${
          plan.popular ? 'text-white/75' : 'text-[#070A2E]/68'
        }`}
      >
        {plan.tagline}
      </p>

      <div
        className={`mt-6 border-y py-5 ${
          plan.popular ? 'border-white/12' : 'border-[#070A2E]/10'
        }`}
      >
        <div className="flex items-baseline gap-2.5 tabular-nums">
          <span
            className={`text-sm font-medium line-through ${
              plan.popular ? 'text-white/50' : 'text-[#070A2E]/45'
            }`}
          >
            {formatINR(plan.originalPrice)}
          </span>
          <span
            className={`text-xs font-semibold ${
              plan.popular ? 'text-[#00C6FF]' : 'text-[#7B2CFF]'
            }`}
          >
            Save {formatINR(savings)}
          </span>
        </div>
        <div className="mt-1 flex items-baseline gap-2 tabular-nums">
          <span
            className={`font-display text-4xl font-extrabold tracking-tight ${
              plan.popular ? 'text-white' : 'text-[#070A2E]'
            }`}
          >
            {formatINR(plan.offerPrice)}
          </span>
          <span
            className={`text-xs font-medium ${
              plan.popular ? 'text-white/65' : 'text-[#070A2E]/55'
            }`}
          >
            offer price
          </span>
        </div>
      </div>

      <ul className="mt-6 flex-1 space-y-3 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5">
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                plan.popular
                  ? 'bg-[#00C6FF]/20 text-[#00C6FF]'
                  : 'bg-[#7B2CFF]/10 text-[#7B2CFF]'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
            </span>
            <span className={plan.popular ? 'text-white/90' : 'text-[#070A2E]/85'}>
              {feature}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-8 space-y-2.5">
        <button
          type="button"
          onClick={() => onBuyPlan(plan)}
          className={`w-full rounded-xl px-5 py-3 text-sm font-semibold transition-transform duration-150 hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6FF] ${
            plan.popular
              ? 'shopiq-gradient-bg text-white shadow-lg shadow-[#0090FF]/25'
              : 'bg-[#070A2E] text-white hover:bg-[#0A0E3A]'
          }`}
        >
          Buy Now — {formatINR(plan.offerPrice)}
        </button>

        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex w-full items-center justify-center gap-2 rounded-xl border px-5 py-2.5 text-xs font-semibold transition-colors ${
            plan.popular
              ? 'border-white/20 text-white/85 hover:bg-white/10'
              : 'border-[#070A2E]/15 text-[#070A2E]/80 hover:bg-[#F6F4FF]'
          }`}
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>Order on WhatsApp</span>
        </a>
      </div>
    </article>
  );
}

interface PricingSectionProps {
  plans: PricingPlan[];
  onBuyPlan: (plan: PricingPlan) => void;
}

export function PricingSection({ plans, onBuyPlan }: PricingSectionProps) {
  return (
    <section id="pricing" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-[#7B2CFF]">Limited-Period Pricing</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#070A2E] sm:text-4xl">
            Complete Software &amp; Hardware Bundles
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#070A2E]/70">
            Transparent one-time bundle pricing with matched hardware, warranty
            replacement, and free technical support.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 items-stretch gap-7 lg:grid-cols-3">
          {plans.map((plan) => (
            <PricingCard key={plan.id} plan={plan} onBuyPlan={onBuyPlan} />
          ))}
        </div>
      </div>
    </section>
  );
}
