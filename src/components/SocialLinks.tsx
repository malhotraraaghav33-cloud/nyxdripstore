interface SocialLinksProps {
  /** Show platform labels & handles alongside the highlighted icon tiles (used on Contact page). */
  showLabels?: boolean;
  className?: string;
}

const OFFICIAL_INSTAGRAM_URL = 'https://www.instagram.com/nyxdrip.store';
const OFFICIAL_WHATSAPP_URL = 'https://wa.me/919354129232';

function InstagramGlyph() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-[22px] w-[22px] transition-transform duration-300 group-hover:scale-105"
    >
      <rect
        x="2.75"
        y="2.75"
        width="18.5"
        height="18.5"
        rx="5.25"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle cx="12" cy="12" r="4.1" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="17.3" cy="6.7" r="1.2" fill="currentColor" />
    </svg>
  );
}

function WhatsAppGlyph() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-[22px] w-[22px] transition-transform duration-300 group-hover:scale-105"
    >
      <path
        d="M12 2.9a9.05 9.05 0 0 0-7.79 13.66L3 21.1l4.68-1.22A9.05 9.05 0 1 0 12 2.9Z"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.05 8.55c.17-.36.35-.37.55-.38h.44c.16 0 .37.06.56.34.2.3.71 1.72.77 1.85.06.12.1.27.02.43-.08.16-.12.26-.24.4-.12.14-.25.31-.36.42-.12.12-.24.25-.1.49.14.24.61 1.01 1.32 1.63.91.81 1.68 1.06 1.92 1.18.24.12.38.1.52-.06.14-.16.6-.7.76-.94.16-.24.32-.2.54-.12.22.08 1.4.66 1.64.78.24.12.4.18.46.28.06.1.06.58-.14 1.14-.2.56-1.18 1.08-1.64 1.14-.42.06-.95.09-1.53-.1-.35-.11-.81-.26-1.4-.52-2.46-1.06-4.07-3.54-4.19-3.71-.12-.17-1-1.33-1-2.54 0-1.21.63-1.8.86-2.05Z"
        fill="currentColor"
      />
    </svg>
  );
}

const SOCIAL_ITEMS = [
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@nyxdrip.store',
    href: OFFICIAL_INSTAGRAM_URL,
    ariaLabel: 'Follow NYXDRIP on Instagram (opens in a new tab)',
    title: 'Instagram — @nyxdrip.store',
    Glyph: InstagramGlyph,
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    handle: '+91 93541 29232',
    href: OFFICIAL_WHATSAPP_URL,
    ariaLabel: 'Chat with NYXDRIP on WhatsApp at +91 93541 29232 (opens in a new tab)',
    title: 'WhatsApp — +91 93541 29232',
    Glyph: WhatsAppGlyph,
  },
] as const;

export function SocialLinks({ showLabels = false, className = '' }: SocialLinksProps) {
  if (showLabels) {
    return (
      <div className={`flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-3.5 ${className}`}>
        {SOCIAL_ITEMS.map(({ id, label, handle, href, ariaLabel, title, Glyph }) => (
          <a
            key={id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={ariaLabel}
            title={title}
            className="group inline-flex min-h-[54px] items-center gap-3.5 rounded-xl border border-[#DCE2EC]/25 bg-[#161920]/85 px-3 py-2 pr-4 text-[#F2F5FA] transition-[border-color,background-color,transform] duration-300 ease-out hover:-translate-y-0.5 hover:border-[#F0F4FA]/55 hover:bg-[#1E222B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8EBF0]"
          >
            <span className="nyx-social-tile flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#F5F7FB]">
              <Glyph />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-sans text-[11px] font-semibold tracking-[0.2em] text-[#F5F7FB] uppercase">
                {label}
              </span>
              <span className="mt-0.5 text-xs tracking-[0.02em] text-[#B8C0CE] transition-colors duration-300 group-hover:text-[#E8ECF4]">
                {handle}
              </span>
            </span>
          </a>
        ))}
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-3 ${className}`}
      role="group"
      aria-label="Official NYXDRIP social links"
    >
      {SOCIAL_ITEMS.map(({ id, href, ariaLabel, title, Glyph }) => (
        <a
          key={id}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={ariaLabel}
          title={title}
          className="nyx-social-tile group flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl text-[#F5F7FB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8EBF0] sm:h-12 sm:w-12"
        >
          <Glyph />
        </a>
      ))}
    </div>
  );
}
