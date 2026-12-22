import { Check, MessageCircle, Printer } from 'lucide-react';
import { useState } from 'react';
import { buildWhatsAppLink, type HardwareProduct } from '../types/shopiq.ts';

interface HardwareCardProps {
  item: HardwareProduct;
  onEnquire: (hardwareName: string) => void;
}

export function HardwareCard({ item, onEnquire }: HardwareCardProps) {
  const [imgError, setImgError] = useState(false);
  const waHref = buildWhatsAppLink(
    `Hello ShopiQ Team, I would like details and pricing for: ${item.name}.`
  );

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#070A2E]/8 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#7B2CFF]/10">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F6F4FF]">
        {!imgError ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F6F4FF] via-[#EAE5FF] to-[#DCEEFF] p-6 text-center">
            <Printer className="h-10 w-10 text-[#7B2CFF]" />
            <span className="font-display text-sm font-semibold text-[#070A2E]">
              {item.name}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <p className="text-xs font-medium text-[#0090FF]">
          {item.category} · {item.compatibility}
        </p>
        <h3 className="mt-1.5 font-display text-lg font-bold text-[#070A2E]">
          {item.name}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#070A2E]/70">
          {item.shortDescription}
        </p>

        <ul className="mt-4 flex-1 space-y-2 text-xs text-[#070A2E]/80">
          {item.specs.slice(0, 4).map((spec) => (
            <li key={spec} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7B2CFF]" />
              <span>{spec}</span>
            </li>
          ))}
        </ul>

        <p className="mt-4 border-t border-[#070A2E]/8 pt-3 text-xs font-semibold text-[#070A2E]/70">
          {item.warranty}
        </p>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEnquire(item.name)}
            className="flex-1 rounded-xl bg-[#070A2E] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A0E3A] whitespace-nowrap"
          >
            Enquire Now
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp enquiry for ${item.name}`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#070A2E]/15 text-[#070A2E] transition-colors hover:border-[#0090FF] hover:text-[#0090FF]"
          >
            <MessageCircle className="h-4 w-4" />
          </a>
        </div>
      </div>
    </article>
  );
}

interface HardwareSectionProps {
  items: HardwareProduct[];
  onEnquire: (hardwareName: string) => void;
}

export function HardwareSection({ items, onEnquire }: HardwareSectionProps) {
  return (
    <section id="hardware" className="bg-[#F6F4FF] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-[#0090FF]">POS Hardware Showcase</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#070A2E] sm:text-4xl">
            Reliable Printers, Scanners &amp; Billing Consumables
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#070A2E]/70">
            Every hardware unit is tested with ShopiQ Billing Software before dispatch
            and backed by replacement warranty support.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <HardwareCard key={item.id} item={item} onEnquire={onEnquire} />
          ))}
        </div>
      </div>
    </section>
  );
}
