import { ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react';
import { buildWhatsAppLink, type HeroContent } from '../types/shopiq.ts';

interface HeroSectionProps {
  hero: HeroContent;
  onOpenDemo: (planName?: string) => void;
}

export function HeroSection({ hero, onOpenDemo }: HeroSectionProps) {
  const whatsappHref = buildWhatsAppLink(
    'Hello ShopiQ Team, I would like to know more about ShopiQ Billing Software and hardware bundles.'
  );

  return (
    <section
      id="top"
      className="shopiq-hero-mesh relative overflow-hidden pt-12 pb-20 text-white lg:pt-16 lg:pb-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.05fr_1.1fr] lg:gap-10">
          {/* Left Copy Column */}
          <div>
            <p className="mb-4 text-sm font-medium text-[#00C6FF]">{hero.eyebrow}</p>

            <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              {hero.titleLead}{' '}
              <span className="shopiq-gradient-text">{hero.titleHighlight}</span>
              {hero.titleTail ? <> {hero.titleTail}</> : null}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/78 sm:text-lg">
              {hero.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={hero.primaryCtaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl shopiq-gradient-bg px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#0090FF]/30 transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6FF] whitespace-nowrap"
              >
                <span>{hero.primaryCtaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </a>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/8 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6FF] whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 text-[#00C6FF]" />
                <span>WhatsApp Enquiry</span>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-white/75">
              {hero.bullets.map((bullet) => (
                <span key={bullet} className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00C6FF]" />
                  <span>{bullet}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Right Hero Dashboard Showcase Image */}
          <div className="relative w-full">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-[#00C6FF]/25 via-[#0090FF]/15 to-[#E040FB]/25 blur-2xl"
            />
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-1.5 shadow-2xl shadow-[#070A2E]/50 backdrop-blur">
              <img
                src={hero.imageUrl}
                alt="ShopiQ billing dashboard with sales overview, GST summary, invoices and inventory on laptop and tablet"
                className="block h-[280px] w-full rounded-xl object-cover sm:h-[360px] lg:h-[440px]"
                width={2000}
                height={1125}
                loading="eager"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
