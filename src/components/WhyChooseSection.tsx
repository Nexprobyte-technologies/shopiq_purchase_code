import { Headphones, Layers, ShieldCheck, Sparkles, Timer, Wallet } from 'lucide-react';

const REASONS = [
  {
    icon: Wallet,
    title: 'Honest Bundle Pricing',
    description:
      'Get billing software plus matched printer and scanner hardware at transparent limited-period offer rates starting at ₹3,599.',
  },
  {
    icon: Timer,
    title: 'Same-Day Store Readiness',
    description:
      'Pre-tested hardware, quick installation, and invoice branding so your team starts scanning and billing right away.',
  },
  {
    icon: ShieldCheck,
    title: '1-Year Hardware Replacement',
    description:
      'Genuine replacement warranty on every barcode scanner and thermal printer supplied in Starter, Growth, and Elite plans.',
  },
  {
    icon: Headphones,
    title: 'Up to 3-Year Free Support',
    description:
      'Direct phone and WhatsApp technical support from Nexprobyte Technologies in Coimbatore whenever you need guidance.',
  },
  {
    icon: Layers,
    title: 'Simple Enough for Every Staff Member',
    description:
      'Clean, clutter-free billing screen reduces training time and minimizes checkout mistakes during peak hours.',
  },
  {
    icon: Sparkles,
    title: 'Scales With Your Business',
    description:
      'Start with a wired scanner on Starter or step straight up to wireless 2D scanning and 2-in-1 label printing on Elite.',
  },
];

export function WhyChooseSection() {
  return (
    <section className="shopiq-hero-mesh py-16 text-white sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.9fr_1.3fr] lg:items-start">
          <div>
            <p className="text-sm font-semibold text-[#00C6FF]">Why Choose ShopiQ</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Dependable Software Backed by a Real Local Team
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/75">
              Powered by Nexprobyte Technologies, ShopiQ combines practical retail
              software with dependable hardware and responsive post-sales support — no
              confusing add-ons or guesswork.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/15 pt-6">
              <div>
                <p className="font-display text-3xl font-extrabold text-white tabular-nums">
                  3
                </p>
                <p className="mt-1 text-xs text-white/70">Complete Hardware Bundles</p>
              </div>
              <div>
                <p className="font-display text-3xl font-extrabold text-[#00C6FF] tabular-nums">
                  1 Year
                </p>
                <p className="mt-1 text-xs text-white/70">Replacement Warranty</p>
              </div>
              <div>
                <p className="font-display text-3xl font-extrabold text-white tabular-nums">
                  3 Years
                </p>
                <p className="mt-1 text-xs text-white/70">Max Free Tech Support</p>
              </div>
              <div>
                <p className="font-display text-3xl font-extrabold text-[#E040FB] tabular-nums">
                  58mm
                </p>
                <p className="mt-1 text-xs text-white/70">Thermal &amp; Label Ready</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {REASONS.map((reason) => {
              const Icon = reason.icon;
              return (
                <div
                  key={reason.title}
                  className="rounded-2xl border border-white/12 bg-white/6 p-6 transition-colors hover:bg-white/10"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl shopiq-gradient-bg text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-white">
                    {reason.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/72">
                    {reason.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
