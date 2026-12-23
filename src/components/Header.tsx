import { ExternalLink, Menu, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DEFAULT_LOGO_CONTENT,
  DEFAULT_NAVBAR_CONTENT,
  LIVE_DEMO_URL,
  type LogoContent,
  type NavbarContent,
} from '../types/shopiq.ts';
import { ShopiQLogo } from './ShopiQLogo.tsx';

interface HeaderProps {
  onOpenDemo: (planName?: string) => void;
  onOpenAdmin: () => void;
  onOpenCustomerLogin: () => void;
  navbar?: NavbarContent;
  logo?: LogoContent;
}

export function Header({
  onOpenDemo,
  onOpenAdmin,
  onOpenCustomerLogin,
  navbar = DEFAULT_NAVBAR_CONTENT,
  logo = DEFAULT_LOGO_CONTENT,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navLinks = navbar.navLinks.filter((link) => link.label && link.href);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <div className="sticky top-0 z-40">
      {/* 1. Limited-Period Offer Bar */}
      <div className="shopiq-gradient-bg text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-4 py-1.5 text-center text-xs font-medium sm:text-[13px]">
          <span className="truncate">
            {navbar.offerBarText}{' '}
            <strong className="font-bold tabular-nums">{navbar.offerBarPrice}</strong>
          </span>
          <a
            href={navbar.offerBarLinkHref || '#pricing'}
            className="hidden shrink-0 whitespace-nowrap font-semibold underline underline-offset-2 transition-opacity hover:opacity-85 sm:inline"
          >
            {navbar.offerBarLinkLabel}
          </a>
        </div>
      </div>

      {/* 2. Sticky Responsive Navigation */}
      <header
        className={`transition-colors duration-200 ${
          scrolled
            ? 'border-b border-white/10 bg-[#070A2E]/95 shadow-lg shadow-[#070A2E]/20 backdrop-blur-md'
            : 'bg-[#070A2E]'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6FF] rounded-lg"
            aria-label={`${logo.brandLead}${logo.brandHighlight} Home`}
          >
            <ShopiQLogo variant="light" size="md" content={logo} />
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-7 lg:flex"
          >
            {navLinks.map((link) => (
              <a
                key={`${link.href}-${link.label}`}
                href={link.href}
                className="shrink-0 whitespace-nowrap text-sm font-medium text-white/80 transition-colors hover:text-white focus-visible:outline-none focus-visible:underline"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenCustomerLogin}
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/20 px-4 py-2.5 text-sm font-semibold text-white/90 transition-colors hover:bg-white/10 sm:inline-flex"
            >
              <UserRound className="h-4 w-4" />
              <span>{navbar.customerLoginLabel}</span>
            </button>

            <a
              href={LIVE_DEMO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden shrink-0 whitespace-nowrap rounded-lg shopiq-gradient-bg px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#0090FF]/25 transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6FF] lg:inline-flex items-center gap-1.5"
            >
              <span>{navbar.demoButtonLabel}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-white transition-colors hover:bg-white/10 lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileOpen && (
          <div
            id="mobile-nav-drawer"
            className="border-t border-white/10 bg-[#0A0E3A] px-4 py-4 shadow-xl lg:hidden"
          >
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <a
                  key={`${link.href}-${link.label}`}
                  href={link.href}
                  onClick={handleLinkClick}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="#contact"
                onClick={handleLinkClick}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white"
              >
                {navbar.contactLabel}
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenCustomerLogin();
                }}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white"
              >
                <UserRound className="h-4 w-4" />
                <span>{navbar.customerLoginLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAdmin();
                }}
                className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                Admin Login
              </button>
              <a
                href={LIVE_DEMO_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  setMobileOpen(false);
                }}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg shopiq-gradient-bg px-4 py-3 text-center text-sm font-semibold text-white"
              >
                <span>{navbar.demoButtonLabel}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </nav>
          </div>
        )}
      </header>
    </div>
  );
}
