import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { FaqItem } from '../types/shopiq.ts';

interface FAQAccordionProps {
  faqs: FaqItem[];
}

export function FAQAccordion({ faqs }: FAQAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);

  return (
    <section id="faq" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-sm font-semibold text-[#7B2CFF]">Frequently Asked Questions</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#070A2E] sm:text-4xl">
            Clear Answers Before You Order
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#070A2E]/70">
            Everything store owners ask about pricing, hardware warranty, installation,
            and ongoing technical support.
          </p>
        </div>

        <div className="mt-10 divide-y divide-[#070A2E]/10 rounded-3xl border border-[#070A2E]/10 bg-[#F6F4FF]/55">
          {faqs.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div key={faq.id} className="px-6 py-1 sm:px-8">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left focus-visible:outline-none focus-visible:underline"
                >
                  <span className="font-display text-base font-bold text-[#070A2E] sm:text-[17px]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#7B2CFF] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="pb-5 pr-8 text-sm leading-relaxed text-[#070A2E]/75">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
