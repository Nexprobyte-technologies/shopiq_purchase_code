import { useId } from 'react';
import { DEFAULT_LOGO_CONTENT, type LogoContent } from '../types/shopiq.ts';

interface ShopiQLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  content?: LogoContent;
}

export function ShopiQLogo({
  variant = 'light',
  size = 'md',
  showTagline = false,
  content,
}: ShopiQLogoProps) {
  const logo = content ?? DEFAULT_LOGO_CONTENT;
  const gradId = useId();
  const dimensions =
    size === 'lg'
      ? { icon: 42, title: 'text-2xl', sub: 'text-xs' }
      : size === 'sm'
        ? { icon: 30, title: 'text-lg', sub: 'text-[10px]' }
        : { icon: 36, title: 'text-xl', sub: 'text-[11px]' };

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      {logo.imageUrl ? (
        <img
          src={logo.imageUrl}
          alt={`${logo.brandLead}${logo.brandHighlight}`}
          style={{ height: dimensions.icon }}
          className="w-auto max-w-[160px] shrink-0 object-contain"
        />
      ) : (
        <svg
          width={dimensions.icon}
          height={dimensions.icon}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#00C6FF" />
              <stop offset="35%" stopColor="#0090FF" />
              <stop offset="72%" stopColor="#7B2CFF" />
              <stop offset="100%" stopColor="#E040FB" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${gradId})`} />
          <path
            d="M15 16.5C15 14.567 16.567 13 18.5 13H29.5C31.433 13 33 14.567 33 16.5V35L28.5 32.2L24 35L19.5 32.2L15 35V16.5Z"
            fill="#FFFFFF"
            fillOpacity="0.96"
          />
          <rect x="19" y="18.5" width="10" height="2.4" rx="1.2" fill="#070A2E" />
          <rect x="19" y="23" width="6.5" height="2.4" rx="1.2" fill="#0090FF" />
          <circle cx="29" cy="24.2" r="2.1" fill="#7B2CFF" />
          <rect x="19" y="27.5" width="10" height="1.8" rx="0.9" fill="#070A2E" fillOpacity="0.45" />
        </svg>
      )}
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight ${dimensions.title} ${
            variant === 'light' ? 'text-white' : 'text-[#070A2E]'
          }`}
        >
          {logo.brandLead}
          <span className="shopiq-gradient-text">{logo.brandHighlight}</span>
        </span>
        {showTagline && logo.tagline && (
          <span
            className={`mt-1 font-medium tracking-wide ${dimensions.sub} ${
              variant === 'light' ? 'text-white/70' : 'text-[#070A2E]/65'
            }`}
          >
            {logo.tagline}
          </span>
        )}
      </span>
    </span>
  );
}
