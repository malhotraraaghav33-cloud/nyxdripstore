/**
 * Inner-page announcement header displayed ONLY on secondary pages (never on the homepage).
 *
 * Keeps both genuine shipping announcements permanently visible in Row 1 and places the
 * seamless infinite horizontal marquee ribbon directly underneath in Row 2 so the animated
 * ribbon never covers or replaces shipping information.
 */
const MARQUEE_ITEMS = [
  'FREE SHIPPING ABOVE ₹999',
  'PAN INDIA DELIVERY',
  'NYXDRIPSTORE',
  'SHOP THE COLLECTION',
];

function MarqueeTrack({ hidden = false }: { hidden?: boolean }) {
  return (
    <div
      aria-hidden={hidden}
      className="flex shrink-0 items-center whitespace-nowrap"
    >
      {MARQUEE_ITEMS.map((text, idx) => (
        <span key={`${hidden ? 'b' : 'a'}-${idx}`} className="inline-flex items-center">
          <span className="px-5 text-[10px] font-medium tracking-[0.26em] text-[#D8DDE6] uppercase sm:px-7 sm:text-[10.5px]">
            {text}
          </span>
          <span
            aria-hidden="true"
            className="h-1 w-1 shrink-0 rotate-45 bg-[#9EA5B0]/70"
          />
        </span>
      ))}
    </div>
  );
}

export function InnerAnnouncementBar() {
  return (
    <div
      role="region"
      aria-label="Store shipping announcements"
      className="relative z-30 w-full overflow-hidden border-b border-[#B8C4DA]/16 bg-[#080A10]"
    >
      {/* Row 1: Always-visible genuine shipping information (never covered by marquee) */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-[#B8C4DA]/14 bg-gradient-to-r from-[#0F172A] via-[#13111C] to-[#26111B] px-4 py-2 text-center">
        <span className="text-[10px] font-medium tracking-[0.22em] text-[#F2F4F8] uppercase sm:text-[11px]">
          Free Shipping Above ₹999
        </span>
        <span
          aria-hidden="true"
          className="hidden h-1 w-1 rounded-full bg-[#92B0E4]/80 sm:inline-block"
        />
        <span className="text-[10px] font-medium tracking-[0.22em] text-[#E4E9F4] uppercase sm:text-[11px]">
          Pan India Delivery
        </span>
      </div>

      {/* Row 2: Seamless infinite horizontal chrome marquee ribbon */}
      <div className="nyx-marquee-wrap relative w-full overflow-hidden py-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#080A10] to-transparent sm:w-16"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#080A10] to-transparent sm:w-16"
        />
        <div className="nyx-marquee-track flex w-max items-center">
          <MarqueeTrack />
          <MarqueeTrack hidden />
          <MarqueeTrack hidden />
          <MarqueeTrack hidden />
        </div>
      </div>
    </div>
  );
}
