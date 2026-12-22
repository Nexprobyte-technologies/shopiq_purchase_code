import {
  Baby,
  BookOpen,
  Briefcase,
  CakeSlice,
  Footprints,
  Gift,
  HeartPulse,
  Laptop,
  PaintBucket,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Store,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

interface BusinessTypeItem {
  name: string;
  detail: string;
  icon: LucideIcon;
}

const BUSINESS_TYPES: BusinessTypeItem[] = [
  { name: 'Supermarkets & Grocery', detail: 'Fast barcode queues & MRP billing', icon: ShoppingBasket },
  { name: 'Apparel & Boutiques', detail: 'Size, color & tag label printing', icon: Shirt },
  { name: 'Footwear Showrooms', detail: 'Box barcode stickers & quick returns', icon: Footprints },
  { name: 'Mobile & Accessories', detail: 'IMEI/SKU billing & warranty tracking', icon: Smartphone },
  { name: 'Electronics & Appliances', detail: 'GST tax splits & itemized invoices', icon: Laptop },
  { name: 'Pharmacies & Medicals', detail: 'Clear receipts & stock reorder alerts', icon: HeartPulse },
  { name: 'Bakeries & Confectionery', detail: 'Rapid counter cash memo printing', icon: CakeSlice },
  { name: 'Departmental Stores', detail: 'Multi-category inventory overview', icon: Store },
  { name: 'Stationery & Bookshops', detail: 'Bulk SKU lookup & seasonal discounts', icon: BookOpen },
  { name: 'Gift & Fancy Stores', detail: 'Custom sticker barcodes for small items', icon: Gift },
  { name: 'Cosmetics & Beauty', detail: 'Brand-wise stock & daily profit view', icon: Sparkles },
  { name: 'Kids & Toy Shops', detail: 'Festival offers & repeat buyer history', icon: Baby },
  { name: 'Hardware & Electricals', detail: 'Non-GST estimates & GST tax invoices', icon: Wrench },
  { name: 'Paints & Building Supply', detail: 'Wholesale rates & credit ledger', icon: PaintBucket },
  { name: 'Wholesale & Distributors', detail: 'Bulk billing & monthly GST summaries', icon: Briefcase },
];

export function BusinessTypesSection() {
  return (
    <section id="businesses" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-[#7B2CFF]">Supported Business Types</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#070A2E] sm:text-4xl">
            Built for Everyday Indian Retail &amp; Wholesale Counters
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#070A2E]/70">
            Whether you run a neighborhood grocery store or a growing apparel outlet,
            ShopiQ adapts smoothly to your products and bill format.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {BUSINESS_TYPES.map((type) => {
            const Icon = type.icon;
            return (
              <div
                key={type.name}
                className="flex flex-col rounded-2xl border border-[#070A2E]/8 bg-[#F6F4FF]/70 p-4 transition-colors duration-200 hover:border-[#7B2CFF]/30 hover:bg-white hover:shadow-md"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#7B2CFF] shadow-sm">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-display text-sm font-bold text-[#070A2E]">
                  {type.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#070A2E]/65">
                  {type.detail}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
