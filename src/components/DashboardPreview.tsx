import { BarChart3, Box, ExternalLink, FileText, Plus, Receipt, ScanBarcode, Settings, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatINR, LIVE_DEMO_URL } from '../types/shopiq.ts';
import { ShopiQLogo } from './ShopiQLogo.tsx';

interface DemoLineItem {
  id: string;
  name: string;
  sku: string;
  qty: number;
  price: number;
  gstRate: number;
}

const CATALOG_QUICK_ITEMS: DemoLineItem[] = [
  { id: 'item-1', name: 'Cotton Casual Shirt (L)', sku: '8901425101', qty: 1, price: 850, gstRate: 12 },
  { id: 'item-2', name: 'Basmati Rice Pack (5kg)', sku: '8901425204', qty: 2, price: 420, gstRate: 5 },
  { id: 'item-3', name: 'Wireless Earbuds Pro', sku: '8901425309', qty: 1, price: 1290, gstRate: 18 },
];

const EXTRA_SCAN_ITEMS: DemoLineItem[] = [
  { id: 'item-4', name: 'Pure Honey Jar (500g)', sku: '8901425412', qty: 1, price: 320, gstRate: 5 },
  { id: 'item-5', name: 'Stainless Flask (1L)', sku: '8901425518', qty: 1, price: 540, gstRate: 12 },
];

const SALES_BARS = [
  { day: 'Mon', amount: 14200, pct: 56 },
  { day: 'Tue', amount: 18600, pct: 74 },
  { day: 'Wed', amount: 16400, pct: 65 },
  { day: 'Thu', amount: 22100, pct: 88 },
  { day: 'Fri', amount: 19800, pct: 78 },
  { day: 'Sat', amount: 25400, pct: 100 },
];

export function DashboardPreview() {
  const [billMode, setBillMode] = useState<'GST' | 'Non-GST'>('GST');
  const [activeTab, setActiveTab] = useState<'billing' | 'reports'>('billing');
  const [items, setItems] = useState<DemoLineItem[]>(CATALOG_QUICK_ITEMS);
  const [extraIndex, setExtraIndex] = useState(0);

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.qty * item.price, 0);
    const gstAmount =
      billMode === 'GST'
        ? items.reduce((sum, item) => sum + (item.qty * item.price * item.gstRate) / 100, 0)
        : 0;
    return {
      subtotal,
      cgst: gstAmount / 2,
      sgst: gstAmount / 2,
      total: subtotal + gstAmount,
    };
  }, [items, billMode]);

  const handleSimulateScan = () => {
    const nextItem = EXTRA_SCAN_ITEMS[extraIndex % EXTRA_SCAN_ITEMS.length];
    setItems((prev) => {
      const existing = prev.find((i) => i.id === nextItem.id);
      if (existing) {
        return prev.map((i) => (i.id === nextItem.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, nextItem];
    });
    setExtraIndex((prev) => prev + 1);
    setActiveTab('billing');
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl shadow-black/45">
      {/* Window Chrome */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-[#F6F4FF] px-4 py-2.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
        </div>
        <span className="truncate text-xs font-medium text-[#070A2E]/65">
          ShopiQ Billing Console · Invoice #SQ-2026-1042
        </span>
        <div className="flex items-center gap-1 rounded-lg bg-[#070A2E]/5 p-0.5">
          <button
            type="button"
            onClick={() => setBillMode('GST')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
              billMode === 'GST'
                ? 'bg-[#070A2E] text-white shadow-sm'
                : 'text-[#070A2E]/65 hover:text-[#070A2E]'
            }`}
          >
            GST
          </button>
          <button
            type="button"
            onClick={() => setBillMode('Non-GST')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
              billMode === 'Non-GST'
                ? 'bg-[#070A2E] text-white shadow-sm'
                : 'text-[#070A2E]/65 hover:text-[#070A2E]'
            }`}
          >
            Non-GST
          </button>
        </div>
      </div>

      {/* App Shell */}
      <div className="grid grid-cols-1 sm:grid-cols-[164px_1fr]">
        {/* Deep Navy Sidebar */}
        <aside className="hidden bg-[#070A2E] p-4 text-white sm:flex sm:flex-col sm:justify-between">
          <div>
            <div className="mb-6">
              <ShopiQLogo variant="light" size="sm" />
            </div>
            <div className="space-y-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setActiveTab('billing')}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors ${
                  activeTab === 'billing'
                    ? 'shopiq-gradient-bg text-white shadow-sm'
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Receipt className="h-3.5 w-3.5 shrink-0" />
                <span>Quick Bill</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors ${
                  activeTab === 'reports'
                    ? 'shopiq-gradient-bg text-white shadow-sm'
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5 shrink-0" />
                <span>Sales Report</span>
              </button>
              <div className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-white/55">
                <Box className="h-3.5 w-3.5 shrink-0" />
                <span>Inventory</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-white/55">
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>Customers</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-white/55">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span>GST Summary</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-white/55">
                <Settings className="h-3.5 w-3.5 shrink-0" />
                <span>Printers</span>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-white/10 pt-3 text-[11px] text-white/60">
            <p className="font-semibold text-white/85">Mode: {billMode}</p>
            <p className="mt-0.5">58mm Thermal Ready</p>
            <a
              href={LIVE_DEMO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex items-center gap-1 font-semibold text-[#00C6FF] transition-opacity hover:opacity-85"
            >
              <span>Open Full Demo</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="p-4 sm:p-5">
          {activeTab === 'billing' ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-[#070A2E]">
                    Interactive {billMode} Bill Preview
                  </h3>
                  <p className="text-[11px] text-[#070A2E]/60">
                    Scan items to test live tax and invoice totals
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSimulateScan}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0090FF]/25 bg-[#F6F4FF] px-3 py-1.5 text-xs font-semibold text-[#0090FF] transition-colors hover:bg-[#0090FF] hover:text-white whitespace-nowrap"
                >
                  <ScanBarcode className="h-3.5 w-3.5" />
                  <span>Scan Item</span>
                  <Plus className="h-3 w-3" />
                </button>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[360px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-semibold text-[#070A2E]/55">
                      <th className="py-2 pr-2">Item</th>
                      <th className="py-2 px-2 text-center">Qty</th>
                      <th className="py-2 px-2 text-right">Rate</th>
                      {billMode === 'GST' && <th className="py-2 px-2 text-right">GST</th>}
                      <th className="py-2 pl-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {items.slice(0, 5).map((item) => {
                      const base = item.qty * item.price;
                      const lineTotal =
                        billMode === 'GST' ? base + (base * item.gstRate) / 100 : base;
                      return (
                        <tr key={item.id} className="text-[#070A2E]">
                          <td className="py-2.5 pr-2">
                            <p className="font-semibold leading-tight">{item.name}</p>
                            <p className="text-[10px] text-[#070A2E]/50">{item.sku}</p>
                          </td>
                          <td className="py-2.5 px-2 text-center font-medium">{item.qty}</td>
                          <td className="py-2.5 px-2 text-right text-[#070A2E]/80">
                            {formatINR(item.price)}
                          </td>
                          {billMode === 'GST' && (
                            <td className="py-2.5 px-2 text-right text-[#7B2CFF] font-medium">
                              {item.gstRate}%
                            </td>
                          )}
                          <td className="py-2.5 pl-2 text-right font-semibold">
                            {formatINR(Math.round(lineTotal))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Totals Footer */}
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-3.5 sm:grid-cols-2 sm:items-end">
                <div className="space-y-1 text-xs text-[#070A2E]/70 tabular-nums">
                  <div className="flex justify-between sm:max-w-[180px]">
                    <span>Subtotal</span>
                    <span className="font-medium text-[#070A2E]">
                      {formatINR(Math.round(totals.subtotal))}
                    </span>
                  </div>
                  {billMode === 'GST' ? (
                    <>
                      <div className="flex justify-between sm:max-w-[180px]">
                        <span>CGST</span>
                        <span>{formatINR(Math.round(totals.cgst))}</span>
                      </div>
                      <div className="flex justify-between sm:max-w-[180px]">
                        <span>SGST</span>
                        <span>{formatINR(Math.round(totals.sgst))}</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-[11px] text-[#070A2E]/55">
                      Direct retail estimate bill (no tax split)
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-xl bg-[#070A2E] px-4 py-3 text-white">
                  <span className="text-xs font-medium text-white/75">Grand Total</span>
                  <span className="font-display text-xl font-bold tabular-nums">
                    {formatINR(Math.round(totals.total))}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#070A2E]">Weekly Sales Snapshot</h3>
                  <p className="text-[11px] text-[#070A2E]/60">
                    Sample daily revenue overview
                  </p>
                </div>
                <span className="font-display text-sm font-bold text-[#7B2CFF] tabular-nums">
                  ₹1,16,500
                </span>
              </div>
              <div className="mt-6 flex h-44 items-end justify-between gap-3 px-1">
                {SALES_BARS.map((bar) => (
                  <div key={bar.day} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[10px] font-semibold text-[#070A2E]/65 tabular-nums">
                      ₹{(bar.amount / 1000).toFixed(1)}k
                    </span>
                    <div
                      className="w-full max-w-[40px] rounded-t-lg shopiq-gradient-bg transition-all duration-300"
                      style={{ height: `${Math.round(bar.pct * 1.1)}px` }}
                    />
                    <span className="text-[11px] font-medium text-[#070A2E]/60">{bar.day}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
