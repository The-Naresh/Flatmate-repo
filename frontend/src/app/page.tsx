'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Plus, Search } from 'lucide-react';

const androidApkUrl =
  'https://expo.dev/accounts/nareshcs-team/projects/nestmate/builds/81e593a9-678b-43b5-899f-a5f442008ebe';

const FEATURED_LISTINGS = [
  {
    tag: 'PRIVATE ROOM · INDIRANAGAR',
    price: 18500,
    title: 'Private Room + Study Desk',
    description:
      'Quiet WFH schedule, 18 min metro commute to MG Road. Shared 3BHK with two working designers.',
    image: '/images/landing/image_2.png',
    alt: 'Sunlit private bedroom with oak study desk in Indiranagar',
    badges: [
      { label: 'Identity Checked', primary: true },
      { label: 'Property Evidence Approved', primary: false },
    ],
  },
  {
    tag: 'BALCONY SUITE · KORAMANGALA',
    price: 21000,
    title: 'Minimalist Balcony Suite',
    description:
      'Early-riser household, pet-friendly building, 15 min cycle to HSR. Attached bath and wardrobe.',
    image: '/images/landing/image_3.png',
    alt: 'Minimalist sunlit bedroom with private balcony in Koramangala',
    badges: [
      { label: 'Identity Checked', primary: true },
      { label: 'Listing Review', primary: false },
    ],
  },
  {
    tag: 'SHARED FLAT · HSR LAYOUT',
    price: 15800,
    title: '2-Flatmate Shared Residence',
    description:
      'Shared cooking, clean-kitchen agreement, 20 min bus to Bellandur. Automated utility split included.',
    image: '/images/landing/image_4.png',
    alt: 'Modern shared kitchen and dining counter in HSR Layout',
    badges: [
      { label: 'Identity Checked', primary: true },
      { label: 'Property Evidence Approved', primary: false },
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    code: '01 / MATCH',
    title: 'Lifestyle & commute fit',
    description:
      'Set your sleep schedule, WFH hours, cleanliness habits, guest policy, and target commute radius before shortlisting.',
  },
  {
    code: '02 / VERIFY',
    title: 'Modular status checks',
    description:
      'Inspect distinct verification states—Identity Checked, Property Evidence Approved, and Listing Review—before booking a tour.',
  },
  {
    code: '03 / SETTLE',
    title: 'Split-rent & utility ledger',
    description:
      'Manage monthly rent auto-debits, Wi-Fi, electricity, and house-help shares in one shared, auditable household ledger.',
  },
];

const VERIFICATION_ROWS = [
  {
    badge: 'Identity Checked',
    checked: 'Gov ID & live selfie match',
    scope: 'Account holder only',
  },
  {
    badge: 'Property Evidence Approved',
    checked: 'Lease/deed & video walkthrough',
    scope: 'Unit & host authority',
  },
  {
    badge: 'Listing Review',
    checked: 'Rent, deposit & house rules',
    scope: 'Price & terms accuracy',
  },
];

const FAQS = [
  {
    question: "What do Spacemate's verification badges actually mean?",
    answer:
      'Each badge documents a specific, modular check—Identity Checked (government ID match), Property Evidence Approved (lease or ownership walkthrough), and Listing Review (rent and rules). They provide transparent evidence, not a blanket guarantee of safety.',
    defaultOpen: true,
  },
  {
    question: 'How does lifestyle and commute-based matching work?',
    answer:
      'You set your sleep window, work-from-home days, kitchen habits, pet/smoking preferences, and workplace or campus location. Spacemate ranks rooms and flatmates by both habit alignment and realistic transit time.',
  },
  {
    question: 'How does split-rent and utility bill management work?',
    answer:
      "Once you move in, your household shares one itemized ledger for monthly rent, Wi-Fi, electricity, and house-help. Each flatmate's share is calculated automatically and can be settled via scheduled auto-debit or UPI.",
  },
  {
    question: 'Are there any brokerages or hidden fees in the MVP?',
    answer:
      'No brokerage fees. Rent, security deposit terms, and any optional agreement add-ons are displayed upfront on every listing before you request a tour.',
  },
];

export default function HomePage() {
  const [shortlistCount, setShortlistCount] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleShortlist = (name: string, rent: number) => {
    setShortlistCount((prev) => prev + 1);
    setToastMessage(`Shortlisted ${name} (₹${rent.toLocaleString('en-IN')}/mo)`);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2600);
  };

  const handleWaitlistSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!waitlistEmail.trim()) return;
    setWaitlistSubmitted(true);
    setWaitlistEmail('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased selection:bg-primary-container selection:text-on-primary-container">
      {/* Announcement Bar */}
      <div className="bg-primary text-on-primary px-5 sm:px-page-margin py-2.5 text-center border-b border-primary">
        <p className="font-label text-label-sm uppercase tracking-widest">
          Verified Co-Living &amp; Flatmate Matching · Modular Identity &amp; Property Checks · Split-Rent &amp; Utility Ledger
        </p>
      </div>

      {/* Sticky Site Header */}
      <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-5 sm:px-page-margin h-20 flex items-center justify-between gap-8">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <span className="w-3 h-3 bg-primary inline-block" aria-hidden="true" />
            <span className="font-display text-headline-md tracking-tight text-on-surface">
              spacemate
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
            <Link
              href="/"
              aria-current="page"
              className="font-label text-label-md uppercase tracking-wider text-primary border-b border-primary pb-1"
            >
              Home
            </Link>
            <Link
              href="/find?tab=room"
              className="font-label text-label-md uppercase tracking-wider text-on-surface-variant hover:text-primary transition-colors duration-state-change pb-1"
            >
              Rooms &amp; Services
            </Link>
            <a
              href="#verification"
              className="font-label text-label-md uppercase tracking-wider text-on-surface-variant hover:text-primary transition-colors duration-state-change pb-1"
            >
              Verification
            </a>
            <a
              href="#insights"
              className="font-label text-label-md uppercase tracking-wider text-on-surface-variant hover:text-primary transition-colors duration-state-change pb-1"
            >
              Insights
            </a>
            <a
              href="#faqs"
              className="font-label text-label-md uppercase tracking-wider text-on-surface-variant hover:text-primary transition-colors duration-state-change pb-1"
            >
              FAQs
            </a>
            <a
              href="#contact"
              className="font-label text-label-md uppercase tracking-wider text-on-surface-variant hover:text-primary transition-colors duration-state-change pb-1"
            >
              Contact
            </a>
            <Link
              href="/login"
              className="font-label text-label-md uppercase tracking-wider text-on-surface-variant hover:text-primary transition-colors duration-state-change pb-1"
            >
              Login
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/find?tab=room"
              aria-label="Search rooms and flatmates"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary transition-colors duration-state-change"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/find?tab=room"
              className="inline-flex items-center justify-center bg-primary text-on-primary px-5 py-2.5 rounded-none border border-primary font-label text-label-md uppercase tracking-wider hover:bg-secondary hover:border-secondary transition-colors duration-state-change"
            >
              Shortlist (<span className="tabular-nums">{shortlistCount}</span>)
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Band */}
        <section className="relative border-b border-outline-variant bg-surface-container">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 px-5 sm:px-page-margin py-14 lg:py-24 flex flex-col justify-between gap-10">
              <div className="flex flex-col gap-6">
                <span className="font-label text-label-md uppercase tracking-widest text-tertiary">
                  WWW.SPACEMATE.CV · VERIFIED CO-LIVING PLATFORM
                </span>
                <h1 className="font-display text-[42px] leading-[46px] sm:text-display-lg text-on-surface text-balance">
                  Find compatible flatmates and verified shared homes.
                </h1>
                <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                  Lifestyle- and commute-based roommate matching, modular identity and property evidence checks, and automated split-rent &amp; utility ledgers—built for calm urban living.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/find?tab=room"
                  className="inline-flex items-center justify-center bg-primary text-on-primary px-7 py-3.5 rounded-none border border-primary font-label text-label-lg uppercase tracking-wider hover:bg-secondary hover:border-secondary transition-colors duration-state-change"
                >
                  Explore Rooms &amp; Services
                </Link>
                <a
                  href="#verification"
                  className="inline-flex items-center justify-center bg-surface-container-lowest text-primary px-7 py-3.5 rounded-none border border-primary font-label text-label-lg uppercase tracking-wider hover:bg-primary-container hover:text-on-primary-container transition-colors duration-state-change"
                >
                  How Verification Works
                </a>
              </div>

              <div className="pt-6 border-t border-outline-variant grid grid-cols-3 gap-6">
                <div>
                  <p className="font-label text-label-lg text-on-surface tabular-nums">3-Tier</p>
                  <p className="font-body text-body-sm text-on-surface-variant">Modular check states</p>
                </div>
                <div>
                  <p className="font-label text-label-lg text-on-surface tabular-nums">15–30m</p>
                  <p className="font-body text-body-sm text-on-surface-variant">Commute-radius match</p>
                </div>
                <div>
                  <p className="font-label text-label-lg text-on-surface tabular-nums">100%</p>
                  <p className="font-body text-body-sm text-on-surface-variant">Itemized rent &amp; bills</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative min-h-[420px] lg:min-h-[600px] border-t lg:border-t-0 lg:border-l border-outline-variant overflow-hidden">
              <img
                src="/images/landing/image_1.png"
                alt="Sunlit contemporary co-living apartment living room with warm oak furniture and indoor plants"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-6 left-6 right-6 bg-surface-container-lowest/95 border border-outline-variant p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-label text-label-sm uppercase text-secondary">
                    Compatibility &amp; Commute Preview
                  </p>
                  <p className="font-title text-title-md text-on-surface">
                    Indiranagar 3BHK · Quiet WFH &amp; Early Risers
                  </p>
                </div>
                <span className="font-label text-label-lg text-primary tabular-nums shrink-0">
                  ₹18,500/mo
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Curated Residences Band */}
        <section className="py-section lg:py-section-lg max-w-7xl mx-auto px-5 sm:px-page-margin">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 border-b border-outline-variant pb-6">
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-md uppercase tracking-widest text-secondary">
                CURATED RESIDENCES
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface">
                Verified spaces matched to how you live
              </h2>
            </div>
            <Link
              href="/find?tab=room"
              className="font-label text-label-md uppercase tracking-wider text-primary border-b border-primary pb-1 hover:text-tertiary hover:border-tertiary transition-colors duration-state-change self-start md:self-auto"
            >
              View All Rooms &amp; Services →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
            {FEATURED_LISTINGS.map((listing) => (
              <article
                key={listing.title}
                className="bg-surface-container-lowest border border-outline-variant p-1.5 rounded-none flex flex-col h-full"
              >
                <div className="border border-outline-variant p-5 flex flex-col justify-between gap-5 h-full">
                  <div className="flex flex-col gap-4">
                    <div className="aspect-[4/3] bg-surface-container overflow-hidden">
                      <img
                        src={listing.image}
                        alt={listing.alt}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <header className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm uppercase text-secondary">
                          {listing.tag}
                        </span>
                        <span className="font-label text-label-lg text-on-surface tabular-nums">
                          ₹{listing.price.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <h3 className="font-headline text-headline-md text-on-surface">
                        {listing.title}
                      </h3>
                      <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                        {listing.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {listing.badges.map((badge) => (
                          <span
                            key={badge.label}
                            className={
                              badge.primary
                                ? 'font-label text-label-sm bg-primary-container text-on-primary-container px-2 py-0.5'
                                : 'font-label text-label-sm bg-surface-container text-on-surface px-2 py-0.5 border border-outline-variant'
                            }
                          >
                            {badge.label}
                          </span>
                        ))}
                      </div>
                    </header>
                  </div>
                  <footer className="pt-4 border-t border-outline-variant flex items-center justify-between gap-3">
                    <Link
                      href="/find?tab=room"
                      className="font-label text-label-md uppercase text-primary border-b border-primary pb-0.5 hover:text-tertiary hover:border-tertiary transition-colors duration-state-change"
                    >
                      Inspect Checks
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleShortlist(listing.title, listing.price)}
                      className="bg-primary text-on-primary px-5 py-2.5 rounded-none font-label text-label-md uppercase tracking-wider hover:bg-secondary transition-colors duration-state-change cursor-pointer"
                    >
                      Shortlist
                    </button>
                  </footer>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Core Workflow Band */}
        <section id="workflow" className="bg-surface-container border-y border-outline-variant py-section lg:py-section-lg">
          <div className="max-w-7xl mx-auto px-5 sm:px-page-margin">
            <div className="max-w-2xl mb-12 flex flex-col gap-3">
              <span className="font-label text-label-md uppercase tracking-widest text-tertiary">
                CORE WORKFLOW
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface text-balance">
                Three calm steps from profile to move-in.
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Built to replace unverified social groups, broker guesswork, and manual bill-splitting spreadsheets.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-outline-variant pt-10">
              {WORKFLOW_STEPS.map((step) => (
                <div key={step.code} className="flex flex-col gap-3">
                  <span className="font-label text-label-lg text-tertiary tabular-nums">
                    {step.code}
                  </span>
                  <h3 className="font-headline text-headline-md text-on-surface">{step.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant text-pretty">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Verification & Ledger Band */}
        <section id="verification" className="py-section lg:py-section-lg max-w-7xl mx-auto px-5 sm:px-page-margin">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 flex flex-col gap-5">
              <span className="font-label text-label-md uppercase tracking-widest text-secondary">
                VERIFICATION &amp; LEDGER
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface text-balance">
                Clear status labels, never blanket guarantees.
              </h2>
              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                Spacemate surfaces each verification step independently so renters and hosts see exactly what was checked—without implying an absolute safety guarantee. Every verified home also includes a transparent monthly split-rent and utility ledger.
              </p>
              <div className="pt-2">
                <Link
                  href="/register"
                  className="font-label text-label-md uppercase tracking-wider text-primary border-b border-primary pb-1 hover:text-tertiary hover:border-tertiary transition-colors duration-state-change"
                >
                  Read Our Trust Architecture →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="bg-surface-container-lowest border border-outline-variant">
                <div className="grid grid-cols-3 border-b border-outline-variant bg-surface-container-low px-6 py-4 gap-3">
                  <span className="font-label text-label-sm uppercase text-on-surface-variant">
                    Modular Badge
                  </span>
                  <span className="font-label text-label-sm uppercase text-primary">
                    What Was Checked
                  </span>
                  <span className="font-label text-label-sm uppercase text-on-surface-variant">
                    Scope
                  </span>
                </div>
                <div className="divide-y divide-outline-variant">
                  {VERIFICATION_ROWS.map((row) => (
                    <div key={row.badge} className="grid grid-cols-3 px-6 py-4 items-center gap-3">
                      <span className="font-title text-title-md text-on-surface">{row.badge}</span>
                      <span className="font-body text-body-sm text-primary">{row.checked}</span>
                      <span className="font-body text-body-sm text-on-surface-variant">
                        {row.scope}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-surface-container-lowest border border-outline-variant px-6 py-5 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-outline-variant pb-3 gap-2">
                  <span className="font-label text-label-sm uppercase text-secondary">
                    SAMPLE MONTHLY SPLIT-RENT LEDGER (1/3 SHARE)
                  </span>
                  <span className="font-label text-label-sm text-success uppercase shrink-0">
                    Auto-Debit Ready
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
                  <div>
                    <p className="font-body text-body-sm text-on-surface-variant">Base Rent</p>
                    <p className="font-label text-label-lg text-on-surface tabular-nums">₹18,500</p>
                  </div>
                  <div>
                    <p className="font-body text-body-sm text-on-surface-variant">Fiber Wi-Fi</p>
                    <p className="font-label text-label-lg text-on-surface tabular-nums">₹450</p>
                  </div>
                  <div>
                    <p className="font-body text-body-sm text-on-surface-variant">Electricity</p>
                    <p className="font-label text-label-lg text-on-surface tabular-nums">₹1,120</p>
                  </div>
                  <div>
                    <p className="font-body text-body-sm text-on-surface-variant">Monthly Total</p>
                    <p className="font-label text-label-lg text-primary tabular-nums">₹20,070</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Preview */}
        <section id="faqs" className="bg-surface-container-low border-t border-outline-variant py-section lg:py-section-lg">
          <div className="max-w-4xl mx-auto px-5 sm:px-page-margin">
            <div className="flex flex-col gap-2 mb-10">
              <span className="font-label text-label-md uppercase tracking-widest text-secondary">
                FREQUENTLY ASKED QUESTIONS
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface">
                Clear answers before you tour or match
              </h2>
            </div>

            <div className="border-t border-outline-variant divide-y divide-outline-variant bg-surface-container-lowest border-x border-b px-6">
              {FAQS.map((faq) => (
                <details
                  key={faq.question}
                  name="home-faq"
                  className="group py-5"
                  open={faq.defaultOpen}
                >
                  <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-title text-title-md text-on-surface hover:text-primary [&::-webkit-details-marker]:hidden">
                    <span>{faq.question}</span>
                    <Plus
                      className="h-4 w-4 shrink-0 text-primary transition-transform duration-state-change group-open:rotate-45"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="pt-3 pr-8">
                    <p className="font-body text-body-md text-on-surface-variant text-pretty">
                      {faq.answer}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Early Access / Updates Band */}
        <section id="insights" className="bg-primary text-on-primary py-16 border-t border-primary">
          <div className="max-w-7xl mx-auto px-5 sm:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 flex flex-col gap-2">
              <span className="font-label text-label-sm uppercase tracking-widest text-primary-container">
                EARLY ACCESS &amp; CITY ROLLOUT
              </span>
              <h2 className="font-headline text-headline-lg text-on-primary">
                Join the MVP waitlist for verified homes.
              </h2>
            </div>
            <form onSubmit={handleWaitlistSubmit} className="lg:col-span-6 flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={waitlistEmail}
                onChange={(e) => setWaitlistEmail(e.target.value)}
                placeholder="you@domain.com"
                aria-label="Email address for early access updates"
                className="flex-1 bg-surface-container-lowest text-on-surface border border-outline-variant rounded-none px-4 py-3 font-body text-body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary-container"
              />
              <button
                type="submit"
                className="bg-tertiary text-on-tertiary px-6 py-3 rounded-none font-label text-label-lg uppercase tracking-wider hover:bg-secondary transition-colors duration-state-change cursor-pointer shrink-0"
              >
                Join Waitlist
              </button>
            </form>
            {waitlistSubmitted && (
              <p className="lg:col-span-12 font-body text-body-sm text-primary-container" role="status">
                You are on the early-access list. We will notify you as new verified homes open.
              </p>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="contact" className="bg-surface border-t border-outline-variant py-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-page-margin">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-outline-variant">
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 bg-primary inline-block" aria-hidden="true" />
                <span className="font-display text-headline-md text-on-surface">spacemate</span>
              </div>
              <p className="font-body text-body-sm text-on-surface-variant max-w-sm text-pretty">
                Verified co-living, lifestyle &amp; commute flatmate matching, and transparent split-rent ledgers. www.spacemate.cv
              </p>
              <p className="font-label text-label-sm text-on-surface-variant">
                care@spacemate.cv · Bengaluru, India
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <span className="font-label text-label-sm uppercase text-on-surface">Platform</span>
              <Link href="/" className="font-body text-body-sm text-on-surface-variant hover:text-primary">
                Home
              </Link>
              <Link href="/find?tab=room" className="font-body text-body-sm text-on-surface-variant hover:text-primary">
                Rooms &amp; Services
              </Link>
              <Link href="/find?tab=flatmate" className="font-body text-body-sm text-on-surface-variant hover:text-primary">
                Find Flatmates
              </Link>
              <a href="#faqs" className="font-body text-body-sm text-on-surface-variant hover:text-primary">
                FAQs
              </a>
            </div>

            <div className="flex flex-col gap-3">
              <span className="font-label text-label-sm uppercase text-on-surface">Account</span>
              <Link href="/login" className="font-body text-body-sm text-on-surface-variant hover:text-primary">
                Login
              </Link>
              <Link href="/register" className="font-body text-body-sm text-on-surface-variant hover:text-primary">
                Get Started
              </Link>
              <Link href="/dashboard" className="font-body text-body-sm text-on-surface-variant hover:text-primary">
                Dashboard
              </Link>
              <a
                href={androidApkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-body-sm text-on-surface-variant hover:text-primary"
              >
                Android App (APK)
              </a>
            </div>

            <div className="flex flex-col gap-3">
              <span className="font-label text-label-sm uppercase text-on-surface">Support &amp; Legal</span>
              <a href="#contact" className="font-body text-body-sm text-on-surface-variant hover:text-primary">
                Contact Us
              </a>
              <a href="#verification" className="font-body text-body-sm text-on-surface-variant hover:text-primary">
                Verification Policy
              </a>
              <a href="#workflow" className="font-body text-body-sm text-on-surface-variant hover:text-primary">
                How It Works
              </a>
              <a href="#insights" className="font-body text-body-sm text-on-surface-variant hover:text-primary">
                Early Access
              </a>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="font-label text-label-sm text-on-surface-variant">
              © 2027 Spacemate Co-Living. All rights reserved.
            </p>
            <p className="font-label text-label-sm text-on-surface-variant">
              MVP · www.spacemate.cv
            </p>
          </div>
        </div>
      </footer>

      {/* Shortlist Toast */}
      {toastMessage && (
        <div
          className="fixed bottom-6 right-6 z-50 bg-primary text-on-primary px-5 py-3.5 border border-primary font-label text-label-md"
          role="status"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
