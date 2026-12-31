import { ArrowRight, Check, ChevronDown, Mail, MapPin, User } from 'lucide-react';
import { useState } from 'react';
import { OFFICIAL_CONTACT } from '../data/contact';
import type { AccessoryCategoryId, AccountTab, PolicyTab } from '../types/store';
import { Footer } from './Footer';
import { SocialLinks } from './SocialLinks';
import { TiltCard3D } from './TiltCard3D';

interface SharedNavProps {
  onGoHome: () => void;
  onGoCatalogue: (category?: AccessoryCategoryId) => void;
  onGoCart: () => void;
  onGoAccount: (tab?: AccountTab) => void;
  onGoAbout: () => void;
  onGoContact: () => void;
  onGoPolicies: (tab?: PolicyTab) => void;
}

export function AboutPage(nav: SharedNavProps) {
  return (
    <main className="nyx-inner-chamber min-h-[100svh] pt-16 text-[#ECEEF4] lg:pt-[72px]">
      <section className="relative overflow-hidden border-b border-[#B8C4DA]/14 py-20 lg:py-28">
        {/* Subtle floating 3D metallic prism accents */}
        <div
          aria-hidden="true"
          className="nyx-float-prism pointer-events-none absolute top-16 right-[9%] hidden h-28 w-28 border border-[#D4DCF0]/20 bg-gradient-to-br from-[#6B94D6]/10 via-transparent to-[#7A2842]/18 lg:block"
        />
        <div
          aria-hidden="true"
          className="nyx-float-prism-alt pointer-events-none absolute bottom-20 left-[6%] hidden h-20 w-20 border border-[#C6D2E8]/16 bg-gradient-to-tr from-[#6E2036]/16 via-transparent to-[#5D87CE]/12 lg:block"
        />

        <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between border-b border-[#B8C4DA]/18 pb-4 font-mono-archive text-[10px] tracking-[0.26em] text-[#A2ACC0] uppercase">
            <span>00 · Brand Manifesto</span>
            <span>About NYXDRIP</span>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end lg:gap-10">
            <div className="lg:col-span-8">
              <h1 className="font-display text-[clamp(2.65rem,8.4vw,6.8rem)] leading-[0.92] font-normal tracking-[-0.015em] [text-wrap:balance]">
                <span className="nyx-chrome-heading block uppercase">Built For</span>
                <span className="font-editorial-italic nyx-chrome-heading block pl-[clamp(0.5rem,5vw,4.5rem)] tracking-[0.01em]">
                  The Unfiltered
                </span>
                <span className="block uppercase text-[#8A7C8E]">Silhouette.</span>
              </h1>
            </div>

            <div className="lg:col-span-4 lg:pb-2">
              <p className="max-w-xl text-[15px] leading-[1.82] text-[#D8DFEC]">
                NYXDRIP pairs dark streetwear styling with statement accessories inside a refined
                metallic storefront.
              </p>
              <p className="mt-4 max-w-xl text-sm leading-[1.8] text-[#9BA4B8]">
                Browse the collection by category, inspect product details, and manage orders and
                preferences from one streamlined interface.
              </p>
              <button
                type="button"
                onClick={() => nav.onGoCatalogue('all')}
                className="nyx-chrome-cta mt-8 inline-flex min-h-[46px] cursor-pointer items-center gap-2.5 px-7 text-xs font-medium tracking-[0.18em] uppercase"
              >
                <span>Explore Catalogue</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-6 border-t border-[#B8C4DA]/16 pt-10 sm:grid-cols-3">
            {[
              {
                index: '01',
                title: 'Form',
                body: 'Clean silhouettes framed around proportion and contrast.',
                tone: 'ice' as const,
              },
              {
                index: '02',
                title: 'Presence',
                body: 'Accessories positioned as focal points of every look.',
                tone: 'wine' as const,
              },
              {
                index: '03',
                title: 'Atmosphere',
                body: 'Obsidian, wine shadow, and brushed silver across every category.',
                tone: 'chrome' as const,
              },
            ].map((item) => (
              <TiltCard3D key={item.index} maxTilt={6} glareTone={item.tone}>
                <div className="nyx-glass-panel h-full p-6">
                  <p className="font-mono-archive text-[10px] tracking-[0.22em] text-[#90A2C4]">
                    {item.index}
                  </p>
                  <h2 className="font-display mt-2.5 text-xl tracking-[0.12em] text-[#F4F6FA] uppercase">
                    {item.title}
                  </h2>
                  <p className="mt-2.5 text-xs leading-[1.8] text-[#A2ACC0]">{item.body}</p>
                </div>
              </TiltCard3D>
            ))}
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 border-t border-[#B8C4DA]/16 pt-8 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="font-mono-archive text-[10px] tracking-[0.22em] text-[#8F99AC] uppercase">
                Brand
              </p>
              <p className="mt-1.5 font-medium tracking-[0.06em] text-[#F4F6FA]">
                {OFFICIAL_CONTACT.brand}
              </p>
            </div>
            <div>
              <p className="font-mono-archive text-[10px] tracking-[0.22em] text-[#8F99AC] uppercase">
                Owner
              </p>
              <p className="mt-1.5 text-[#D8DFEC]">{OFFICIAL_CONTACT.owner}</p>
            </div>
            <div>
              <p className="font-mono-archive text-[10px] tracking-[0.22em] text-[#8F99AC] uppercase">
                Email
              </p>
              <a
                href={OFFICIAL_CONTACT.emailHref}
                className="mt-1.5 inline-block break-all text-[#F4F6FA] underline decoration-[#8EB0E8]/45 underline-offset-4 transition-colors hover:decoration-[#FFFFFF]"
              >
                {OFFICIAL_CONTACT.email}
              </a>
            </div>
            <div>
              <p className="font-mono-archive text-[10px] tracking-[0.22em] text-[#8F99AC] uppercase">
                Business Address
              </p>
              <address className="mt-1.5 not-italic leading-[1.65] text-[#D8DFEC]">
                {OFFICIAL_CONTACT.addressLine1}
                <br />
                {OFFICIAL_CONTACT.addressLine2}
              </address>
            </div>
          </div>
        </div>
      </section>

      <Footer {...nav} />
    </main>
  );
}

const FAQS = [
  {
    q: 'How can I reach NYXDRIP for order questions?',
    a: `Email us directly at ${OFFICIAL_CONTACT.email} or message us through our official Instagram or WhatsApp links in the Contact section.`,
  },
  {
    q: 'How should I care for my accessories?',
    a: 'Store pieces dry and wipe gently with a soft cloth after wear. Refer to individual product care notes or contact support for specific questions.',
  },
  {
    q: 'Do you offer shipping across India?',
    a: 'Yes — Pan India delivery is available with a fixed delivery charge of ₹99 per product.',
  },
];

export function ContactPage(nav: SharedNavProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Order Inquiry');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please enter your name, email address, and message.');
      return;
    }
    setError('');
    setSent(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <main className="nyx-inner-chamber relative min-h-[100svh] overflow-x-clip pt-16 text-[#ECEEF4] lg:pt-[72px]">
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 pt-12 pb-24 sm:px-8 lg:px-12 lg:pt-16">
        <div className="mb-12 border-b border-[#B8C4DA]/16 pb-7">
          <p className="text-[11px] tracking-[0.26em] text-[#98A8C8] uppercase">Client Services</p>
          <h1 className="font-display nyx-chrome-heading mt-2 text-3xl font-normal tracking-[0.06em] sm:text-4xl">
            Contact Us
          </h1>
          <p className="mt-3 max-w-xl text-sm text-[#A2ACC0]">
            Reach {OFFICIAL_CONTACT.brand} regarding orders, collections, or care questions. You can
            also write to us directly at{' '}
            <a
              href={OFFICIAL_CONTACT.emailHref}
              className="text-[#F4F6FA] underline decoration-[#8EB0E8]/45 underline-offset-4 hover:text-[#FFFFFF]"
            >
              {OFFICIAL_CONTACT.email}
            </a>
            .
          </p>
        </div>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {sent ? (
              <div className="nyx-glass-panel p-8 sm:p-10">
                <div className="mb-5 flex h-11 w-11 items-center justify-center border border-[#D4DCEF]/60 bg-[#2A1B27]/80 text-[#F4F6FA]">
                  <Check size={20} strokeWidth={1.6} />
                </div>
                <h2 className="font-display text-2xl text-[#F4F6FA]">Inquiry Received</h2>
                <p className="mt-3 text-sm leading-relaxed text-[#A2ACC0]">
                  Thank you for writing to {OFFICIAL_CONTACT.brand}. For immediate assistance, email{' '}
                  <a
                    href={OFFICIAL_CONTACT.emailHref}
                    className="text-[#F4F6FA] underline underline-offset-4"
                  >
                    {OFFICIAL_CONTACT.email}
                  </a>{' '}
                  or reach us on WhatsApp or Instagram.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-6 min-h-[42px] cursor-pointer border border-[#B8C4DA]/28 px-6 text-xs tracking-[0.16em] text-[#ECEEF4] uppercase transition-colors hover:border-[#F4F6FA]"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="nyx-glass-panel space-y-5 p-6 sm:p-9">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                      Full Name *
                    </span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="min-h-[44px] w-full border border-[#B8C4DA]/18 bg-[#07080C]/90 px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#7E879A]/60 transition-colors focus:border-[#8BAEE6] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                      Email Address *
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="min-h-[44px] w-full border border-[#B8C4DA]/18 bg-[#07080C]/90 px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#7E879A]/60 transition-colors focus:border-[#8BAEE6] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                    Topic
                  </span>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="min-h-[44px] w-full cursor-pointer border border-[#B8C4DA]/18 bg-[#07080C]/90 px-3.5 text-sm text-[#F4F6FA] transition-colors focus:border-[#8BAEE6] focus:outline-none"
                  >
                    <option value="Order Inquiry">Order Inquiry</option>
                    <option value="Product & Order Support">Product &amp; Order Support</option>
                    <option value="Releases & Restocks">Releases &amp; Restocks</option>
                    <option value="Press & Styling Requests">Press &amp; Styling Requests</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                    Message *
                  </span>
                  <textarea
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your question or order note..."
                    className="w-full border border-[#B8C4DA]/18 bg-[#07080C]/90 p-3.5 text-sm text-[#F4F6FA] placeholder:text-[#7E879A]/60 transition-colors focus:border-[#8BAEE6] focus:outline-none"
                  />
                </label>

                {error && (
                  <p
                    role="alert"
                    className="border border-[#8C304A]/70 bg-[#4A1525]/35 px-4 py-3 text-xs text-[#F4F6FA]"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="nyx-chrome-cta inline-flex min-h-[46px] cursor-pointer items-center justify-center px-8 text-xs font-medium tracking-[0.18em] uppercase"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>

          <aside className="space-y-8 lg:col-span-5">
            <TiltCard3D maxTilt={4} glareTone="wine">
              <div className="nyx-glass-panel space-y-5 p-6 text-sm sm:p-8">
                <div className="border-b border-[#B8C4DA]/14 pb-4">
                  <p className="font-mono-archive text-[10px] tracking-[0.24em] text-[#98A8C8] uppercase">
                    Official Details
                  </p>
                  <p className="font-display nyx-chrome-heading mt-1.5 text-2xl tracking-[0.06em] uppercase">
                    {OFFICIAL_CONTACT.brand}
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <Mail size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[#8EB0E8]" />
                  <div className="min-w-0">
                    <p className="text-[11px] tracking-[0.16em] text-[#8F99AC] uppercase">Email</p>
                    <a
                      href={OFFICIAL_CONTACT.emailHref}
                      className="mt-0.5 inline-block break-all text-[#F4F6FA] underline decoration-[#8EB0E8]/45 underline-offset-4 transition-colors hover:decoration-[#FFFFFF]"
                    >
                      {OFFICIAL_CONTACT.email}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[#B86880]" />
                  <div>
                    <p className="text-[11px] tracking-[0.16em] text-[#8F99AC] uppercase">
                      Business Address
                    </p>
                    <address className="mt-0.5 not-italic leading-[1.65] text-[#F4F6FA]">
                      {OFFICIAL_CONTACT.addressLine1}
                      <br />
                      {OFFICIAL_CONTACT.addressLine2}
                    </address>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <User size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[#B8C4DA]" />
                  <div>
                    <p className="text-[11px] tracking-[0.16em] text-[#8F99AC] uppercase">Owner</p>
                    <p className="mt-0.5 text-[#D8DFEC]">{OFFICIAL_CONTACT.owner}</p>
                  </div>
                </div>
                <div className="border-t border-[#B8C4DA]/14 pt-5">
                  <p className="mb-3 text-[11px] tracking-[0.18em] text-[#AEB8CC] uppercase">
                    Connect Directly
                  </p>
                  <SocialLinks showLabels />
                </div>
              </div>
            </TiltCard3D>

            <div className="border-t border-[#B8C4DA]/14 pt-6">
              <h2 className="font-display mb-4 text-lg tracking-[0.08em] text-[#F4F6FA]">
                Frequently Asked Questions
              </h2>
              <div className="divide-y divide-[#B8C4DA]/14 border-y border-[#B8C4DA]/14">
                {FAQS.map((faq, idx) => {
                  const expanded = openFaq === idx;
                  return (
                    <div key={faq.q}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(expanded ? null : idx)}
                        className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-4 py-3 text-left text-sm text-[#ECEEF4] hover:text-[#FFFFFF]"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          size={15}
                          className={`shrink-0 text-[#8EB0E8] transition-transform duration-200 ${
                            expanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {expanded && (
                        <p className="pb-4 text-xs leading-relaxed text-[#A2ACC0]">{faq.a}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>

      <Footer {...nav} />
    </main>
  );
}

const POLICY_COPY: Record<
  PolicyTab,
  { title: string; updated: string; sections: { heading: string; text: string }[] }
> = {
  shipping: {
    title: 'Shipping & Delivery',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: 'Delivery Charges',
        text: 'A fixed delivery charge of ₹99 applies per product quantity with Pan India delivery. Product subtotal, total delivery charges, and final payable amount are shown clearly in your bag and at checkout.',
      },
      {
        heading: 'Order Tracking',
        text: 'Placed orders appear under Account → Orders & Tracking with status updates.',
      },
      {
        heading: 'Packaging & Care',
        text: 'Orders are packed securely to help protect items during transit.',
      },
    ],
  },
  returns: {
    title: 'Returns & Exchanges',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: 'Exchange Window',
        text: `For exchange or return inquiries on unworn pieces in original packaging, contact ${OFFICIAL_CONTACT.email}.`,
      },
      {
        heading: 'Condition Guidelines',
        text: 'Returned items must be unworn, unaltered, and returned in their original packaging.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: 'Information & Contact',
        text: `For any privacy questions regarding ${OFFICIAL_CONTACT.brand}, contact ${OFFICIAL_CONTACT.email} or write to ${OFFICIAL_CONTACT.addressSingleLine}`,
      },
      {
        heading: 'Shopping Bag Preferences',
        text: 'Cart line items are saved in browser localStorage so your selected pieces remain intact across page reloads.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: 'Storefront Terms',
        text: `${OFFICIAL_CONTACT.brand} is operated by ${OFFICIAL_CONTACT.owner}, ${OFFICIAL_CONTACT.addressSingleLine}`,
      },
      {
        heading: 'Contact & Inquiries',
        text: `All customer service inquiries can be directed to ${OFFICIAL_CONTACT.email}.`,
      },
    ],
  },
};

export function PoliciesPage({
  activeTab,
  onTabChange,
  ...nav
}: SharedNavProps & { activeTab: PolicyTab; onTabChange: (tab: PolicyTab) => void }) {
  const doc = POLICY_COPY[activeTab];
  const tabs: { id: PolicyTab; label: string }[] = [
    { id: 'shipping', label: 'Shipping' },
    { id: 'returns', label: 'Returns' },
    { id: 'privacy', label: 'Privacy' },
    { id: 'terms', label: 'Terms' },
  ];

  return (
    <main className="nyx-inner-chamber min-h-[100svh] pt-16 text-[#ECEEF4] lg:pt-[72px]">
      <div className="mx-auto max-w-4xl px-5 pt-12 pb-24 sm:px-8 lg:pt-16">
        <p className="text-[11px] tracking-[0.26em] text-[#98A8C8] uppercase">House Policies</p>
        <h1 className="font-display nyx-chrome-heading mt-2 text-3xl font-normal tracking-[0.06em] sm:text-4xl">
          {doc.title}
        </h1>
        <p className="mt-2 text-xs text-[#8F99AC]">{doc.updated}</p>

        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#B8C4DA]/16 pb-4">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`min-h-[38px] cursor-pointer whitespace-nowrap border px-4 text-xs tracking-[0.14em] uppercase transition-colors ${
                  active
                    ? 'nyx-accent-active text-[#F4F6FA]'
                    : 'border-[#B8C4DA]/18 text-[#9BA4B8] hover:border-[#D4DCEF]/50 hover:text-[#F4F6FA]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-10 space-y-6">
          {doc.sections.map((section) => (
            <section key={section.heading} className="nyx-glass-panel p-6 sm:p-7">
              <h2 className="font-display text-lg tracking-[0.05em] text-[#F4F6FA]">
                {section.heading}
              </h2>
              <p className="mt-3 max-w-[68ch] text-sm leading-[1.8] text-[#A2ACC0]">
                {section.text}
              </p>
            </section>
          ))}
        </div>
      </div>

      <Footer {...nav} />
    </main>
  );
}
