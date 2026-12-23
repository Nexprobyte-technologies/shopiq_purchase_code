import { Globe, Lock, MapPin, Phone } from 'lucide-react';
import { DEFAULT_LOGO_CONTENT, COMPANY_INFO, LIVE_DEMO_URL, type LogoContent } from '../types/shopiq.ts';
import { ShopiQLogo } from './ShopiQLogo.tsx';

interface FooterProps {
  onOpenAdmin: () => void;
  logo?: LogoContent;
}

export function Footer({ onOpenAdmin, logo = DEFAULT_LOGO_CONTENT }: FooterProps) {
  return (
    <footer className="bg-[#070A2E] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_0.8fr_1.1fr]">
          <div>
            <ShopiQLogo variant="light" size="md" showTagline content={logo} />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">
              Smart GST &amp; Non-GST billing software paired with thermal printers and
              barcode scanners. Powered by {COMPANY_INFO.poweredBy}.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-white">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>
                <a href="#features" className="transition-colors hover:text-white">
                  Features
                </a>
              </li>
              <li>
                <a href="#pricing" className="transition-colors hover:text-white">
                  Pricing Plans
                </a>
              </li>
              <li>
                <a href="#hardware" className="transition-colors hover:text-white">
                  Hardware Showcase
                </a>
              </li>
              <li>
                <a href="#businesses" className="transition-colors hover:text-white">
                  Business Types
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-white">Support</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>
                <a href="#faq" className="transition-colors hover:text-white">
                  Frequently Asked Questions
                </a>
              </li>
              <li>
                <a
                  href={LIVE_DEMO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  Request Free Demo
                </a>
              </li>
              <li>
                <a
                  href={COMPANY_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  WhatsApp Enquiry
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Admin Portal</span>
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-white">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-white/75">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#00C6FF]" />
                <a
                  href={`tel:+91${COMPANY_INFO.phoneRaw}`}
                  className="tabular-nums hover:text-white"
                >
                  {COMPANY_INFO.phoneDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 shrink-0 text-[#00C6FF]" />
                <a
                  href={COMPANY_INFO.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  {COMPANY_INFO.website}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6FF]" />
                <span className="leading-snug">
                  {COMPANY_INFO.addressLines.join(' ')}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/12 pt-6 text-xs text-white/55 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {COMPANY_INFO.name}. All rights reserved.
          </p>
          <p>Powered by {COMPANY_INFO.poweredBy}</p>
        </div>
      </div>
    </footer>
  );
}
