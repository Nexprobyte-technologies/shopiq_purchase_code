import { CheckCircle2, MessageSquare, PackageCheck, Settings2, Video } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Request a Demo or Call',
    description: 'Submit the free demo form or message us on WhatsApp at 9514200280 with your shop type.',
    icon: MessageSquare,
  },
  {
    step: '02',
    title: 'Watch a Live Walkthrough',
    description: 'See GST/Non-GST billing, barcode scanning, and thermal receipt printing tailored to your store.',
    icon: Video,
  },
  {
    step: '03',
    title: 'Select Your Bundle',
    description: 'Pick Starter (₹3,599), Growth (₹5,999), or Elite (₹10,999) based on your counter volume.',
    icon: CheckCircle2,
  },
  {
    step: '04',
    title: 'Dispatch & Delivery',
    description: 'We test your printer and scanner thoroughly before dispatching your complete ready-to-use kit.',
    icon: PackageCheck,
  },
  {
    step: '05',
    title: 'Setup, Training & Support',
    description: 'Our team installs the software, customizes your invoice format, and supports you for up to 3 years.',
    icon: Settings2,
  },
];

export function OrderingSteps() {
  return (
    <section className="bg-[#F6F4FF] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-[#0090FF]">Simple 5-Step Process</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#070A2E] sm:text-4xl">
            How to Get Started With ShopiQ
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#070A2E]/70">
            Go from enquiry to live barcode billing without technical headaches.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative flex h-full flex-col rounded-2xl border border-[#070A2E]/8 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#070A2E] text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-display text-lg font-extrabold shopiq-gradient-text tabular-nums">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-[#070A2E]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#070A2E]/68">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
