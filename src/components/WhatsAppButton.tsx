import { MessageCircle } from 'lucide-react';
import { buildWhatsAppLink } from '../types/shopiq.ts';

export function WhatsAppButton() {
  const href = buildWhatsAppLink(
    'Hello ShopiQ Billing Software team, I have an enquiry about pricing and demo.'
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with ShopiQ Billing Software on WhatsApp"
      className="fixed right-5 bottom-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-[#070A2E]/25 transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#070A2E]"
    >
      <MessageCircle className="h-5 w-5 fill-white/15" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
