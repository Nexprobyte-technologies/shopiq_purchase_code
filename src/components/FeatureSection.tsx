import {
  BarChart3,
  Boxes,
  FileCheck2,
  Printer,
  ScanBarcode,
  ShieldCheck,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';

interface FeatureItem {
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
  accent: string;
}

const FEATURES: FeatureItem[] = [
  {
    number: '01',
    title: 'Lightning-Fast Billing',
    description:
      'Generate itemized receipts in seconds using keyboard shortcuts or instant barcode scans to shorten counter queues.',
    icon: Zap,
    accent: 'from-[#00C6FF] to-[#0090FF]',
  },
  {
    number: '02',
    title: 'GST & Non-GST Ready',
    description:
      'Handle tax invoices with automatic CGST/SGST splits or straightforward non-tax retail bills from one unified dashboard.',
    icon: FileCheck2,
    accent: 'from-[#0090FF] to-[#7B2CFF]',
  },
  {
    number: '03',
    title: 'Barcode Label Generation',
    description:
      'Design and print crisp MRP, SKU, and product barcode stickers directly onto adhesive rolls without extra tools.',
    icon: ScanBarcode,
    accent: 'from-[#7B2CFF] to-[#E040FB]',
  },
  {
    number: '04',
    title: 'Thermal Printer Sync',
    description:
      'Pre-tuned layouts for 58mm thermal receipts and 2-in-1 label printers with clean branding and zero ink cost.',
    icon: Printer,
    accent: 'from-[#00C6FF] to-[#7B2CFF]',
  },
  {
    number: '05',
    title: 'Smart Stock Inventory',
    description:
      'Track incoming purchases, live stock counts, low-stock alerts, and fast-moving products across every shelf.',
    icon: Boxes,
    accent: 'from-[#0090FF] to-[#00C6FF]',
  },
  {
    number: '06',
    title: 'Customer & Credit Ledger',
    description:
      'Maintain customer phone records, purchase histories, repeat loyalty details, and pending balance tracking.',
    icon: Users,
    accent: 'from-[#7B2CFF] to-[#0090FF]',
  },
  {
    number: '07',
    title: 'Sales & Profit Reports',
    description:
      'Review daily closing totals, payment mode breakdowns (Cash, UPI, Card), and monthly revenue summaries anytime.',
    icon: BarChart3,
    accent: 'from-[#E040FB] to-[#7B2CFF]',
  },
  {
    number: '08',
    title: 'Data Safety & Support',
    description:
      'Reliable local backups paired with up to 3 years of free technical support from Nexprobyte Technologies.',
    icon: ShieldCheck,
    accent: 'from-[#0090FF] to-[#E040FB]',
  },
];

interface FeatureCardProps {
  feature: FeatureItem;
}

export function FeatureCard({ feature }: FeatureCardProps) {
  const Icon = feature.icon;
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-[#070A2E]/8 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#7B2CFF]/10">
      <div className="flex items-center justify-between">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${feature.accent} text-white shadow-sm`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <span className="font-display text-xs font-semibold text-[#070A2E]/35 tabular-nums">
          {feature.number}
        </span>
      </div>
      <h3 className="mt-5 font-display text-lg font-bold text-[#070A2E]">
        {feature.title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-[#070A2E]/70">
        {feature.description}
      </p>
    </article>
  );
}

export function FeatureSection() {
  return (
    <section id="features" className="bg-[#F6F4FF] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-[#0090FF]">Everything You Need</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#070A2E] sm:text-4xl">
            Eight Core Capabilities for Modern Retail Billing
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#070A2E]/70">
            Designed so any cashier can bill confidently from day one while owners stay
            in full control of stock, taxes, and profits.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <FeatureCard key={feature.number} feature={feature} />
          ))}
        </div>
      </div>
    </section>
  );
}
