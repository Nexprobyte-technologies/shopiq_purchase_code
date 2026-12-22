import { Check, FileSpreadsheet, ReceiptText } from 'lucide-react';

export function GstHighlightsSection() {
  return (
    <section className="relative bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-[#7B2CFF]">Flexible Billing Modes</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#070A2E] sm:text-4xl">
            GST &amp; Non-GST Billing Built Into One Counter
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#070A2E]/70">
            Configure your store once and print compliant tax invoices or clean retail
            estimates whenever needed.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* GST Highlight */}
          <article className="rounded-2xl border border-[#070A2E]/10 bg-[#F6F4FF] p-7 sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#070A2E] text-white">
                <FileSpreadsheet className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-[#070A2E]">
                  GST-Compliant Invoicing
                </h3>
                <p className="mt-1 text-sm text-[#070A2E]/70">
                  Ideal for registered retail stores, distributors, and wholesale counters.
                </p>
              </div>
            </div>

            <ul className="mt-6 space-y-3 text-sm text-[#070A2E]/85">
              {[
                'Automatic CGST, SGST, and IGST tax calculations per line item',
                'HSN/SAC code support with customizable tax slabs (0%, 5%, 12%, 18%, 28%)',
                'Ready-to-share GST summary reports for monthly return filing',
                'Print invoices with shop GSTIN, address, logo, and barcode reference',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0090FF]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>

          {/* Non-GST Highlight */}
          <article className="rounded-2xl border border-[#070A2E]/10 bg-[#070A2E] p-7 text-white sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl shopiq-gradient-bg text-white">
                <ReceiptText className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  Fast Non-GST Retail Billing
                </h3>
                <p className="mt-1 text-sm text-white/75">
                  Perfect for small shops, bakeries, boutiques, and composition-scheme counters.
                </p>
              </div>
            </div>

            <ul className="mt-6 space-y-3 text-sm text-white/85">
              {[
                'Clean estimate and retail cash memo printing in under 2 seconds',
                'Barcode-assisted item lookup with instant quantity and discount edits',
                'Track daily cash, UPI, and card sales totals accurately',
                'Switch smoothly to GST mode as your business registration grows',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6FF]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
