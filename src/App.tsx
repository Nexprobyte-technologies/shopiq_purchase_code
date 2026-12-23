import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { BusinessTypesSection } from './components/BusinessTypesSection.tsx';
import { CheckoutModal } from './components/CheckoutModal.tsx';
import { ContactForm } from './components/ContactForm.tsx';
import { CustomerPortalModal } from './components/CustomerPortalModal.tsx';
import { FAQAccordion } from './components/FAQAccordion.tsx';
import { FeatureSection } from './components/FeatureSection.tsx';
import { Footer } from './components/Footer.tsx';
import { GstHighlightsSection } from './components/GstHighlightsSection.tsx';
import { HardwareSection } from './components/HardwareSection.tsx';
import { Header } from './components/Header.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { OrderingSteps } from './components/OrderingSteps.tsx';
import { PricingSection } from './components/PricingSection.tsx';
import { WhatsAppButton } from './components/WhatsAppButton.tsx';
import { WhyChooseSection } from './components/WhyChooseSection.tsx';
import {
  DEFAULT_HERO_CONTENT,
  DEFAULT_LOGO_CONTENT,
  DEFAULT_NAVBAR_CONTENT,
  type CatalogResponse,
  type FaqItem,
  type HardwareProduct,
  type HeroContent,
  type LogoContent,
  type NavbarContent,
  type PricingPlan,
} from './types/shopiq.ts';

function isAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = window.location.pathname.replace(/\/+$/, '');
  return pathname === '/admin' || window.location.hash === '#admin';
}

export default function App() {
  const [view, setView] = useState<'storefront' | 'admin'>(() =>
    isAdminLocation() ? 'admin' : 'storefront'
  );
  const [hero, setHero] = useState<HeroContent>(DEFAULT_HERO_CONTENT);
  const [navbar, setNavbar] = useState<NavbarContent>(DEFAULT_NAVBAR_CONTENT);
  const [logo, setLogo] = useState<LogoContent>(DEFAULT_LOGO_CONTENT);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [hardware, setHardware] = useState<HardwareProduct[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [prefilledPlan, setPrefilledPlan] = useState('');
  const [prefilledHardware, setPrefilledHardware] = useState('');
  const [checkoutPlan, setCheckoutPlan] = useState<PricingPlan | null>(null);
  const [customerLoginOpen, setCustomerLoginOpen] = useState(false);

  const fetchCatalog = useCallback(async () => {
    try {
      setLoadError('');
      const res = await fetch('/api/catalog');
      if (!res.ok) {
        throw new Error('Could not load ShopiQ catalog.');
      }
      const data = (await res.json()) as CatalogResponse;
      if (data.hero) {
        setHero(data.hero);
      }
      if (data.navbar) {
        setNavbar(data.navbar);
      }
      if (data.logo) {
        setLogo(data.logo);
      }
      setPlans(data.plans);
      setHardware(data.hardware);
      setFaqs(data.faqs);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to connect to ShopiQ server.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  useEffect(() => {
    const syncLocation = () => {
      setView(isAdminLocation() ? 'admin' : 'storefront');
    };
    window.addEventListener('hashchange', syncLocation);
    window.addEventListener('popstate', syncLocation);
    return () => {
      window.removeEventListener('hashchange', syncLocation);
      window.removeEventListener('popstate', syncLocation);
    };
  }, []);

  const scrollToContact = () => {
    const target = document.getElementById('contact');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenDemo = (planName?: string) => {
    if (planName) {
      setPrefilledPlan(planName);
    }
    setPrefilledHardware('');
    if (view !== 'storefront') {
      setView('storefront');
      window.setTimeout(scrollToContact, 120);
      return;
    }
    scrollToContact();
  };

  const handleHardwareEnquiry = (hardwareName: string) => {
    setPrefilledHardware(hardwareName);
    scrollToContact();
  };

  const handleOpenAdmin = () => {
    setView('admin');
    window.history.pushState(null, '', '/admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleBackToStorefront = () => {
    setView('storefront');
    window.history.pushState(null, '', '/');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (view === 'admin') {
    return (
      <AdminDashboard
        onBack={handleBackToStorefront}
        onCatalogUpdated={fetchCatalog}
        logo={logo}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F4FF] text-[#070A2E]">
      <Header
        onOpenDemo={handleOpenDemo}
        onOpenAdmin={handleOpenAdmin}
        onOpenCustomerLogin={() => setCustomerLoginOpen(true)}
        navbar={navbar}
        logo={logo}
      />

      <main>
        <HeroSection hero={hero} onOpenDemo={handleOpenDemo} />

        {loadError && (
          <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void fetchCatalog()}
                className="rounded-lg bg-red-700 px-3 py-1 text-xs font-semibold text-white"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        <GstHighlightsSection />
        <FeatureSection />

        {loading && plans.length === 0 ? (
          <section id="pricing" className="bg-white py-20 text-center text-sm text-[#070A2E]/60">
            Loading ShopiQ pricing plans...
          </section>
        ) : (
          <PricingSection plans={plans} onBuyPlan={(plan) => setCheckoutPlan(plan)} />
        )}

        {loading && hardware.length === 0 ? (
          <section id="hardware" className="bg-[#F6F4FF] py-20 text-center text-sm text-[#070A2E]/60">
            Loading hardware showcase...
          </section>
        ) : (
          <HardwareSection items={hardware} onEnquire={handleHardwareEnquiry} />
        )}

        <BusinessTypesSection />
        <WhyChooseSection />
        <OrderingSteps />

        {!loading && faqs.length > 0 && <FAQAccordion faqs={faqs} />}

        <ContactForm
          plans={plans}
          prefilledPlan={prefilledPlan}
          prefilledHardware={prefilledHardware}
        />
      </main>

      <Footer onOpenAdmin={handleOpenAdmin} logo={logo} />
      <WhatsAppButton />
      {checkoutPlan && (
        <CheckoutModal
          plan={checkoutPlan}
          onClose={() => setCheckoutPlan(null)}
          onOpenCustomerLogin={() => {
            setCheckoutPlan(null);
            setCustomerLoginOpen(true);
          }}
        />
      )}
      {customerLoginOpen && (
        <CustomerPortalModal onClose={() => setCustomerLoginOpen(false)} />
      )}
    </div>
  );
}
