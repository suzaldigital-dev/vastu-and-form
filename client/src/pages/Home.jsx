import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Compass,
  PenLine,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import SmartImage from '../components/SmartImage';
import Reveal, { RevealLine } from '../components/Reveal';
import { usePageMeta } from '../lib/usePageMeta';
import DesignerCard from '../components/DesignerCard';
import RatingStars from '../components/RatingStars';
import { useApp } from '../context/AppContext';
import {
  BUDGET_FILTERS,
  CITIES,
  EASE_EDITORIAL,
  MEDIATOR_WHATSAPP_URL,
  ROLE_HOME,
  STYLES,
  STYLE_GUIDE,
} from '../lib/constants';
import { formatArea, formatBudgetRange, initials } from '../lib/format';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80';
const STANDARD_IMAGE =
  'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80';
const STANDARD_IMAGE_SMALL =
  'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=80';
const CTA_IMAGE =
  'https://images.unsplash.com/photo-1600210491892-03d54c0aaf87?auto=format&fit=crop&w=1600&q=80';

const tickerItems = [
  'Delhi NCR',
  'Mumbai',
  'Bengaluru',
  'Jaipur',
  'Chandigarh',
  'Pune',
  'COA registered studios',
  'IIID members',
  'Verified credentials',
  'Portfolios, not mood boards',
  'Direct conversations',
];

const principles = [
  {
    number: '01',
    title: 'Verified credentials',
    body: 'Every studio lists its COA registration and IIID membership. Pending credentials are shown as pending — never dressed up as a badge.',
  },
  {
    number: '02',
    title: 'Portfolios, not mood boards',
    body: 'Projects are complete case studies with area, year, style, location and a real material palette, so you can compare like with like.',
  },
  {
    number: '03',
    title: 'A direct line to the studio',
    body: 'No lead brokers and no bidding wars. Your brief goes straight to the practice, and every reply stays on one tracked thread.',
  },
];

const processSteps = [
  {
    number: '01',
    icon: Compass,
    title: 'Find your people',
    body: 'Filter by city, style, budget and experience. Open the portfolios, read the material notes and shortlist the studios whose work genuinely speaks to you.',
    detail: 'Directory · Search · Saved studios',
  },
  {
    number: '02',
    icon: PenLine,
    title: 'Write a proper brief',
    body: 'Tell the studio about the site, the area, your budget in lakhs and when you want to begin. One brief, one thread, zero lead brokers.',
    detail: 'Project type · Area · Budget · Timeline',
  },
  {
    number: '03',
    icon: Sparkles,
    title: 'Talk, compare, decide',
    body: 'Follow every reply in your dashboard. Track each inquiry from pending to accepted, compare timelines and close the loop when you are ready.',
    detail: 'Status timeline · Replies · Reviews',
  },
];

const quoteSlides = [
  {
    quote: 'Meera and her team read our family rituals before drawing a single line. The apartment feels calmer and somehow larger than its plan.',
    name: 'Aarav Khanna',
    project: 'The Chowpatty Apartment',
    studio: 'Studio Aangan, Mumbai',
  },
  {
    quote: 'Arjun spent six months on the plan before we broke ground, and it shows. Every room has a relationship with the water court.',
    name: 'Sana Qureshi',
    project: 'The Lutyens Courtyard House',
    studio: 'Rathore & Associates, Delhi NCR',
  },
  {
    quote: 'Light is the real material here. Ananya planned the entire house around a lightwell and it has changed how we live.',
    name: 'Devika Nair',
    project: 'The Lightwell Home',
    studio: 'Ananya Iyer Studio, Bengaluru',
  },
];

function Ticker() {
  return (
    <div className="overflow-hidden border-b border-line bg-stone-50 py-4">
      <div className="mask-fade-x">
        <div className="ticker-track" aria-hidden="true">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {tickerItems.map((item, index) => (
                <span key={`${copy}-${item}`} className="flex items-center">
                  <span
                    className={`px-6 font-display text-[19px] italic tracking-[-0.01em] sm:px-8 sm:text-[22px] ${
                      index % 2 === 0 ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {item}
                  </span>
                  <span className="h-1 w-1 rotate-45 bg-clay" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="sr-only">
        Studios across Delhi NCR, Mumbai, Bengaluru, Jaipur, Chandigarh and Pune. All listed practices hold COA
        registration or IIID membership.
      </p>
    </div>
  );
}

function HeroSearch() {
  const navigate = useNavigate();
  const [style, setStyle] = useState('');
  const [city, setCity] = useState('');
  const [budget, setBudget] = useState('any');

  function handleSubmit(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (style) params.set('style', style);
    if (city) params.set('city', city);
    if (budget && budget !== 'any') params.set('budget', budget);
    const query = params.toString();
    navigate(`/designers${query ? `?${query}` : ''}`);
  }

  const cells = [
    {
      id: 'hero-style',
      label: 'Design style',
      value: style,
      onChange: setStyle,
      options: [{ value: '', label: 'Any style' }, ...STYLES.map((item) => ({ value: item, label: item }))],
    },
    {
      id: 'hero-city',
      label: 'City',
      value: city,
      onChange: setCity,
      options: [{ value: '', label: 'Any city' }, ...CITIES.map((item) => ({ value: item, label: item }))],
    },
    {
      id: 'hero-budget',
      label: 'Budget',
      value: budget,
      onChange: setBudget,
      options: BUDGET_FILTERS.map((item) => ({ value: item.id, label: item.label })),
    },
  ];

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay: 0.75, ease: EASE_EDITORIAL }}
      className="mt-9 border border-line bg-stone-50 p-2 shadow-soft sm:mt-11"
      role="search"
      aria-label="Find a studio"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto]">
        {cells.map((cell, index) => (
          <div
            key={cell.id}
            className={`relative px-4 py-3 sm:py-3.5 ${
              index > 0 ? 'border-t border-line sm:border-l sm:border-t-0' : ''
            } ${index === 2 ? 'sm:border-l-0 sm:border-t lg:border-l lg:border-t-0' : ''}`}
          >
            <label
              htmlFor={cell.id}
              className="block font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-clay"
            >
              {cell.label}
            </label>
            <div className="relative mt-1.5">
              <select
                id={cell.id}
                value={cell.value}
                onChange={(event) => cell.onChange(event.target.value)}
                className="w-full cursor-pointer appearance-none bg-transparent pr-7 font-sans text-[13px] font-medium text-ink outline-none"
              >
                {cell.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={13}
                strokeWidth={1.6}
                className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
            </div>
          </div>
        ))}
        <button
          type="submit"
          className="group flex items-center justify-center gap-2.5 border-t border-line bg-ink px-7 py-4 font-sans text-[10.5px] font-semibold uppercase tracking-[0.18em] text-stone-50 transition-colors duration-500 hover:bg-clay sm:col-span-3 sm:border-l lg:col-span-1 lg:border-l-0 lg:border-t-0"
        >
          <Search
            size={15}
            strokeWidth={1.7}
            className="transition-transform duration-500 ease-editorial group-hover:scale-110"
            aria-hidden="true"
          />
          Find studios
        </button>
      </div>
    </motion.form>
  );
}

function Hero({ designers, projects, reviews, inquiries }) {
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '9%']);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.13]);
  const featuredDesigner = designers[0] || null;
  const featuredProject = featuredDesigner
    ? projects.find(
        (project) => project.designerId === featuredDesigner.id && project.status === 'published',
      ) || null
    : null;
  const ratedReviews = reviews.filter((review) => review.status === 'published' && Number(review.rating) > 0);
  const averageRating = ratedReviews.length
    ? (
        ratedReviews.reduce((sum, review) => sum + Number(review.rating), 0) / ratedReviews.length
      ).toFixed(1)
    : null;
  const coverTitle = featuredProject?.title || 'The Vastu & Form directory';

  return (
    <section ref={heroRef} className="relative overflow-hidden border-b border-line bg-stone">
      <div className="relative mx-auto flex w-full max-w-shell flex-col lg:min-h-[calc(100vh-96px)] lg:flex-row">
        {/* Editorial copy + search */}
        <div className="relative z-10 flex w-full flex-col justify-center px-5 pb-10 pt-10 sm:px-8 sm:pb-14 sm:pt-14 lg:w-[57%] lg:pb-20 lg:pl-12 lg:pr-14 lg:pt-16 xl:pl-16 xl:pr-20">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE_EDITORIAL }}
            className="flex items-center gap-4"
          >
            <span className="h-px w-10 bg-clay" aria-hidden="true" />
            <p className="eyebrow text-clay">Issue 04 / 2026 · The Indian Home Edit</p>
          </motion.div>

          <h1 className="display-hero mt-7 text-[clamp(3.7rem,8.2vw,8.2rem)] text-ink sm:mt-8">
            {['Space,', 'composed'].map((line, index) => (
              <span key={line} className="block overflow-hidden pb-[0.04em]">
                <motion.span
                  className="block"
                  initial={{ y: '108%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 1.05, delay: 0.12 + index * 0.1, ease: EASE_EDITORIAL }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
            <span className="block overflow-hidden pb-[0.08em]">
              <motion.span
                className="block"
                initial={{ y: '108%' }}
                animate={{ y: 0 }}
                transition={{ duration: 1.05, delay: 0.32, ease: EASE_EDITORIAL }}
              >
                with <span className="font-light italic text-clay">intent.</span>
              </motion.span>
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.55, ease: EASE_EDITORIAL }}
            className="mt-7 max-w-xl font-sans text-[15px] leading-[1.85] text-ink-muted sm:text-base"
          >
            A considered directory of India&rsquo;s independent architects and interior designers. Read the
            portfolios, compare credentials and start a proper conversation — without the lead brokers.
          </motion.p>

          <HeroSearch />

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.95, ease: EASE_EDITORIAL }}
            className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4"
          >
            {ratedReviews.length > 0 && averageRating ? (
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2.5" aria-hidden="true">
                  {designers.slice(0, 4).map((designer, index) => (
                    <span
                      key={designer.id}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-stone font-display text-[12px] font-semibold ${
                        index % 2 === 0 ? 'bg-ink text-stone-50' : 'bg-clay text-stone-50'
                      }`}
                    >
                      {initials(designer.name)}
                    </span>
                  ))}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <RatingStars value={Number(averageRating)} size={12} />
                    <span className="font-sans text-[11px] font-semibold text-ink">{averageRating} average</span>
                  </div>
                  <p className="mt-1 font-sans text-[10.5px] text-ink-muted">
                    From {ratedReviews.length} verified client {ratedReviews.length === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-stone bg-clay font-display text-[12px] font-semibold text-stone-50"
                  aria-hidden="true"
                >
                  VF
                </span>
                <div>
                  <p className="font-sans text-[11px] font-semibold text-ink">Curated by hand</p>
                  <p className="mt-1 font-sans text-[10.5px] text-ink-muted">
                    Every studio is verified before it is listed
                  </p>
                </div>
              </div>
            )}
            <div className="hidden h-9 w-px bg-line sm:block" aria-hidden="true" />
            <dl className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <div>
                <dt className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-ink-muted">
                  Studios
                </dt>
                <dd className="mt-1 font-display text-[24px] font-semibold leading-none text-ink">
                  {String(designers.length).padStart(2, '0')}
                </dd>
              </div>
              <div>
                <dt className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-ink-muted">
                  Projects
                </dt>
                <dd className="mt-1 font-display text-[24px] font-semibold leading-none text-ink">
                  {String(projects.length).padStart(2, '0')}
                </dd>
              </div>
              <div>
                <dt className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-ink-muted">
                  Briefs
                </dt>
                <dd className="mt-1 font-display text-[24px] font-semibold leading-none text-ink">
                  {String(inquiries.length).padStart(2, '0')}
                </dd>
              </div>
            </dl>
          </motion.div>
        </div>

        {/* Full-bleed cover image on desktop */}
        <div className="relative hidden overflow-hidden bg-stone-300 lg:block lg:w-[43%]">
          <motion.div className="absolute inset-0" style={{ y: imageY, scale: imageScale }}>
            <SmartImage
              src={HERO_IMAGE}
              alt="A contemporary Indian residence at dusk, glowing through floor-to-ceiling glazing around a mature tree"
              className="h-full w-full object-cover"
              eager
            />
          </motion.div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-ink/25" />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-stone/30 to-transparent" />

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, delay: 0.65, ease: EASE_EDITORIAL }}
            className="absolute left-6 top-6 border border-stone-50/25 bg-ink/45 px-4 py-2.5 backdrop-blur-md xl:left-8 xl:top-8"
          >
            <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-stone-50/70">
              On the cover
            </p>
            <p className="mt-1 font-display text-[19px] font-medium leading-none text-stone-50">
              {coverTitle}
            </p>
          </motion.div>

          <p className="absolute right-5 top-1/2 -translate-y-1/2 rotate-180 font-sans text-[8.5px] font-semibold uppercase tracking-wide2 text-stone-50/65 [writing-mode:vertical-rl] xl:right-7">
            The Indian Home Edit — Vol. 04
          </p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.85, ease: EASE_EDITORIAL }}
            className="absolute inset-x-6 bottom-6 border border-stone-50/20 bg-ink/70 p-5 text-stone-50 backdrop-blur-md xl:inset-x-8 xl:bottom-8 xl:p-6"
          >
            {featuredDesigner ? (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-clay-light">
                      Featured studio · {featuredDesigner.city}
                    </p>
                    <p className="mt-2 font-display text-[30px] font-medium leading-none xl:text-[34px]">
                      {featuredDesigner.studio}
                    </p>
                    <p className="mt-2.5 max-w-sm font-sans text-[12px] leading-relaxed text-stone-50/65">
                      {featuredDesigner.tagline}
                    </p>
                  </div>
                  <Link
                    to={`/designers/${featuredDesigner.id}`}
                    aria-label={`View ${featuredDesigner.studio} portfolio`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center border border-stone-50/30 text-stone-50 transition-colors duration-500 hover:border-clay hover:bg-clay"
                  >
                    <ArrowUpRight size={18} strokeWidth={1.4} aria-hidden="true" />
                  </Link>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-stone-50/15 pt-4 font-sans text-[10.5px] text-stone-50/65">
                  <span>{featuredProject ? formatArea(featuredProject.area) : 'Portfolio on profile'}</span>
                  <span className="h-1 w-1 rotate-45 bg-clay-light" aria-hidden="true" />
                  <span>{featuredProject?.location || featuredDesigner.city}</span>
                  <span className="h-1 w-1 rotate-45 bg-clay-light" aria-hidden="true" />
                  <span>{featuredProject?.style || featuredDesigner.styles?.[0] || 'Architecture & Interiors'}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-clay-light">
                      The directory
                    </p>
                    <p className="mt-2 font-display text-[30px] font-medium leading-none xl:text-[34px]">
                      The first studios are being onboarded.
                    </p>
                    <p className="mt-2.5 max-w-sm font-sans text-[12px] leading-relaxed text-stone-50/65">
                      Every practice is verified by hand before it is listed. Create a client account to send the
                      first briefs, or apply as a mediator to list properties.
                    </p>
                  </div>
                  <a
                    href={MEDIATOR_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Apply to become a mediator on WhatsApp"
                    className="flex h-11 w-11 shrink-0 items-center justify-center border border-stone-50/30 text-stone-50 transition-colors duration-500 hover:border-clay hover:bg-clay"
                  >
                    <ArrowUpRight size={18} strokeWidth={1.4} aria-hidden="true" />
                  </a>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-stone-50/15 pt-4 font-sans text-[10.5px] text-stone-50/65">
                  <span>Six cities</span>
                  <span className="h-1 w-1 rotate-45 bg-clay-light" aria-hidden="true" />
                  <span>Verified credentials</span>
                  <span className="h-1 w-1 rotate-45 bg-clay-light" aria-hidden="true" />
                  <span>Direct conversations</span>
                </div>
              </>
            )}
          </motion.div>
        </div>
      </div>

      {/* Mobile cover image */}
      <div className="relative h-[64vh] min-h-[430px] overflow-hidden bg-stone-300 lg:hidden">
        <SmartImage
          src={HERO_IMAGE}
          alt="A contemporary Indian residence at dusk, glowing through floor-to-ceiling glazing around a mature tree"
          className="h-full w-full object-cover"
          eager
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-ink/20" />
        <div className="absolute inset-x-5 bottom-5 border border-stone-50/20 bg-ink/70 p-5 text-stone-50 backdrop-blur-md">
          <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-clay-light">
            {featuredDesigner ? `On the cover · ${featuredDesigner.city}` : 'On the cover'}
          </p>
          <p className="mt-2 font-display text-[30px] font-medium leading-none">{coverTitle}</p>
          <div className="mt-4 flex items-center justify-between gap-4 border-t border-stone-50/15 pt-4">
            {featuredDesigner ? (
              <>
                <p className="font-sans text-[11px] text-stone-50/65">By {featuredDesigner.studio}</p>
                <Link
                  to={`/designers/${featuredDesigner.id}`}
                  className="inline-flex items-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-editorial text-stone-50"
                >
                  View portfolio
                  <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                <p className="font-sans text-[11px] text-stone-50/65">Studios are onboarded by hand</p>
                <Link
                  to="/auth?mode=register"
                  className="inline-flex items-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-editorial text-stone-50"
                >
                  Create an account
                  <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function StandardSection() {
  return (
    <section id="standard" className="scroll-mt-28 border-b border-line bg-stone py-20 sm:py-24 lg:py-32">
      <div className="shell">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5 lg:pr-10">
            <Reveal>
              <p className="eyebrow flex items-center gap-4 text-clay">
                <span className="font-display text-[22px] font-normal italic leading-none tracking-normal">01</span>
                <span className="h-px w-8 bg-clay/50" aria-hidden="true" />
                The Vastu &amp; Form Standard
              </p>
              <h2 className="display-section mt-7 text-[clamp(2.9rem,5.1vw,5.1rem)] text-ink">
                We publish studios, <span className="font-light italic text-clay">not advertisements.</span>
              </h2>
              <p className="body-copy mt-7 max-w-md">
                Most platforms sell your inquiry to the highest bidder. We built the opposite: a small, edited
                directory where every practice is accountable for its credentials and every project is a real,
                walkable space.
              </p>
              <Link to="/designers" className="editorial-link mt-8 font-sans text-[11px] font-semibold uppercase tracking-editorial text-ink">
                Explore the directory
                <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
              </Link>
            </Reveal>

            <Reveal delay={0.14} className="mt-12 hidden lg:block">
              <div className="flex items-start gap-4 border-t border-line pt-6">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-line text-clay">
                  <ShieldCheck size={19} strokeWidth={1.4} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-[22px] font-semibold leading-tight text-ink">
                    Credentials checked, never invented
                  </p>
                  <p className="mt-1.5 max-w-sm font-sans text-[12.5px] leading-relaxed text-ink-muted">
                    A studio is only marked &ldquo;COA Registered&rdquo; when a registration number is on file.
                    New practices show as pending until verified.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            <Reveal delay={0.08} y={36}>
              <div className="relative mx-auto max-w-[560px] pb-16 pl-0 pr-10 sm:pb-20 sm:pr-20 lg:ml-auto lg:mr-0">
                <div className="image-zoom relative aspect-[4/5] w-[86%] bg-stone-200 sm:w-[82%]">
                  <SmartImage
                    src={STANDARD_IMAGE}
                    alt="Warm living room with lime plaster walls, a curved sofa and layered Indian textiles"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-0 top-0 bg-stone-50 px-3 py-2 font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-ink">
                    Plate 01 — Living, Studio Aangan
                  </span>
                </div>
                <div className="image-zoom absolute bottom-0 right-0 aspect-[4/5] w-[44%] border-[7px] border-stone bg-stone-200 sm:w-[42%] sm:border-[10px]">
                  <SmartImage
                    src={STANDARD_IMAGE_SMALL}
                    alt="Quiet bedroom corner with a woven cane headboard and soft morning light"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="absolute bottom-[18%] left-0 z-10 hidden w-[132px] border border-line bg-stone-50 p-4 sm:block">
                  <p className="font-display text-[42px] font-light italic leading-none text-clay">6</p>
                  <p className="mt-2 font-sans text-[9px] font-semibold uppercase leading-relaxed tracking-editorial text-ink">
                    Cities, one exacting standard
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>

        <div className="mt-16 grid gap-px border-t border-line pt-0 sm:mt-20 md:grid-cols-3">
          {principles.map((principle, index) => (
            <Reveal
              key={principle.number}
              delay={index * 0.1}
              className={`py-8 md:px-8 md:py-10 ${
                index === 0 ? 'md:pl-0' : 'border-t border-line md:border-l md:border-t-0'
              } ${index === 2 ? 'md:pr-0' : ''}`}
            >
              <span className="font-display text-[18px] font-normal italic text-clay">{principle.number}</span>
              <h3 className="mt-4 font-display text-[30px] font-semibold leading-none tracking-[-0.02em] text-ink">
                {principle.title}
              </h3>
              <p className="mt-4 max-w-sm font-sans text-[13.5px] leading-[1.8] text-ink-muted">{principle.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturedStudios({ designers, projects, reviews }) {
  const listed = designers.filter((designer) => designer.listed !== false);
  const featured = [...listed]
    .sort(
      (a, b) =>
        Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
    )
    .slice(0, 3);

  if (featured.length === 0) {
    return (
      <section id="studios" className="scroll-mt-28 border-b border-line bg-stone-50 py-20 sm:py-24 lg:py-32">
        <div className="shell">
          <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-end">
            <Reveal>
              <p className="eyebrow flex items-center gap-4 text-clay">
                <span className="font-display text-[22px] font-normal italic leading-none tracking-normal">02</span>
                <span className="h-px w-8 bg-clay/50" aria-hidden="true" />
                Featured studios
              </p>
              <h2 className="display-section mt-7 max-w-2xl text-[clamp(2.9rem,5.4vw,5.4rem)] text-ink">
                The first studios are <span className="font-light italic text-clay">being onboarded.</span>
              </h2>
            </Reveal>
          </div>

          <RevealLine className="mt-10" />

          <Reveal delay={0.08} className="mt-12 grid gap-px border border-line bg-line lg:grid-cols-12">
            <div className="bg-stone-50 p-6 sm:p-9 lg:col-span-7">
              <p className="font-display text-[clamp(1.9rem,3vw,2.6rem)] font-medium leading-[1.08] tracking-[-0.02em] text-ink">
                We publish a small, edited directory — every practice is verified before its first project goes
                live.
              </p>
              <p className="mt-5 max-w-xl font-sans text-[13.5px] leading-[1.85] text-ink-muted">
                Studios and mediators are onboarded by hand. Create a client account to start saving studios and
                sending briefs the moment they are listed, or apply on WhatsApp to list properties of your own.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/auth?mode=register" className="btn btn-primary">
                  <span className="relative z-10">Create a client account</span>
                  <ArrowUpRight size={15} className="relative z-10" aria-hidden="true" />
                </Link>
                <Link to="/designers" className="btn btn-outline">
                  <span className="relative z-10">Open the directory</span>
                </Link>
              </div>
            </div>
            <div className="flex flex-col justify-between bg-ink p-6 text-stone-50 sm:p-9 lg:col-span-5">
              <div>
                <p className="eyebrow text-clay-light">For mediators</p>
                <p className="mt-4 font-display text-[30px] font-medium leading-[1.05] tracking-[-0.02em]">
                  Sell properties on Vastu &amp; Form.
                </p>
                <p className="mt-4 font-sans text-[13px] leading-[1.8] text-stone-50/65">
                  Mediator requests are reviewed personally on WhatsApp. Once approved, your account is upgraded and
                  your studio page is ready for its first portfolio.
                </p>
              </div>
              <a
                href={MEDIATOR_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-light mt-8 self-start"
              >
                <span className="relative z-10">Connect on WhatsApp</span>
                <ArrowUpRight size={15} className="relative z-10" aria-hidden="true" />
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    );
  }

  return (
    <section id="studios" className="scroll-mt-28 border-b border-line bg-stone-50 py-20 sm:py-24 lg:py-32">
      <div className="shell">
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-end">
          <Reveal>
            <p className="eyebrow flex items-center gap-4 text-clay">
              <span className="font-display text-[22px] font-normal italic leading-none tracking-normal">02</span>
              <span className="h-px w-8 bg-clay/50" aria-hidden="true" />
              Featured studios
            </p>
            <h2 className="display-section mt-7 max-w-2xl text-[clamp(2.9rem,5.4vw,5.4rem)] text-ink">
              Practices worth <span className="font-light italic text-clay">knowing.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="shrink-0 sm:pb-2">
            <Link to="/designers" className="editorial-link font-sans text-[11px] font-semibold uppercase tracking-editorial text-ink">
              View all {designers.length} studios
              <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </Reveal>
        </div>

        <RevealLine className="mt-10" />

        <div className="mt-12 grid gap-x-7 gap-y-16 lg:grid-cols-12 lg:gap-x-8">
          <Reveal className="lg:col-span-7">
            <DesignerCard designer={featured[0]} reviews={reviews} index={0} aspect="aspect-[4/5] sm:aspect-[5/5.3]" />
          </Reveal>
          {featured[1] && (
            <Reveal delay={0.14} className="lg:col-span-4 lg:col-start-9 lg:mt-36">
              <DesignerCard designer={featured[1]} reviews={reviews} index={1} aspect="aspect-[4/5]" />
            </Reveal>
          )}
          {featured[2] && (
            <Reveal className="lg:col-span-5 lg:col-start-2 lg:-mt-8">
              <DesignerCard designer={featured[2]} reviews={reviews} index={2} aspect="aspect-[4/3]" />
            </Reveal>
          )}
          <Reveal delay={0.12} className="flex lg:col-span-3 lg:col-start-8 lg:mt-24">
            <div className="flex w-full flex-col justify-between border-l border-line pl-7 lg:pl-8">
              <div>
                <p className="kicker-number">{String(projects.length).padStart(2, '0')}</p>
                <p className="mt-3 font-display text-[30px] font-semibold leading-[1.02] tracking-[-0.02em] text-ink">
                  Real projects, documented properly.
                </p>
                <p className="mt-4 font-sans text-[13px] leading-[1.8] text-ink-muted">
                  Every case study lists its area, year, style, location and material palette. No stock mood
                  boards, no &ldquo;concept images&rdquo; passed off as built work.
                </p>
              </div>
              <Link
                to="/designers"
                className="group mt-8 inline-flex items-center justify-between border-t border-line pt-5 font-sans text-[10px] font-semibold uppercase tracking-editorial text-ink"
              >
                Browse the full directory
                <span className="flex h-9 w-9 items-center justify-center border border-line transition-colors duration-500 group-hover:border-clay group-hover:bg-clay group-hover:text-stone-50">
                  <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                </span>
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function StyleExplorer() {
  const [active, setActive] = useState('Modern Indian');
  const activeStyle = STYLE_GUIDE[active];
  const styleList = useMemo(() => STYLES.map((style) => STYLE_GUIDE[style]), []);

  return (
    <section id="styles" className="relative scroll-mt-24 overflow-hidden bg-ink py-20 text-stone-50 sm:py-24 lg:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-8 select-none font-display text-[30vw] font-semibold leading-none tracking-[-0.06em] text-stone-50/[0.025]"
      >
        STYLE
      </div>
      <div className="shell relative">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <Reveal className="lg:col-span-8">
            <p className="eyebrow flex items-center gap-4 text-clay-light">
              <span className="font-display text-[22px] font-normal italic leading-none tracking-normal">03</span>
              <span className="h-px w-8 bg-clay-light/50" aria-hidden="true" />
              The style explorer
            </p>
            <h2 className="display-section mt-7 text-[clamp(2.9rem,5.4vw,5.4rem)] text-stone-50">
              Six ways of building <span className="font-light italic text-clay-light">in India.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:pb-2">
            <p className="max-w-sm font-sans text-[13.5px] leading-[1.85] text-stone-50/60">
              Most studios work across several languages. Start with the one that sounds like home, then see who
              speaks it fluently.
            </p>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4" role="tablist" aria-label="Design styles">
            {styleList.map((style) => {
              const selected = active === style.title;
              return (
                <button
                  key={style.title}
                  type="button"
                  role="tab"
                  id={`style-tab-${style.title}`}
                  aria-selected={selected}
                  aria-controls="style-panel"
                  onClick={() => setActive(style.title)}
                  onMouseEnter={() => setActive(style.title)}
                  className="group relative flex w-full items-baseline gap-4 border-b border-stone-50/10 px-4 py-4 text-left first:border-t sm:py-5"
                >
                  {selected && (
                    <motion.span
                      layoutId="style-active-panel"
                      className="absolute inset-0 border border-stone-50/15 bg-stone-50/[0.055]"
                      transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`relative font-sans text-[9.5px] font-semibold tracking-editorial transition-colors duration-300 ${
                      selected ? 'text-clay-light' : 'text-stone-50/35'
                    }`}
                  >
                    {style.number}
                  </span>
                  <span
                    className={`relative font-display text-[31px] font-medium leading-none tracking-[-0.02em] transition-all duration-500 ease-editorial sm:text-[36px] ${
                      selected ? 'translate-x-1 text-stone-50' : 'text-stone-50/45 group-hover:translate-x-1 group-hover:text-stone-50/80'
                    }`}
                  >
                    {style.title}
                  </span>
                  <ArrowUpRight
                    size={17}
                    strokeWidth={1.4}
                    className={`relative ml-auto self-center transition-all duration-500 ${
                      selected ? 'translate-x-0 text-clay-light opacity-100' : '-translate-x-2 text-stone-50/40 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
            <div className="mt-7 flex items-center justify-between font-sans text-[10px] uppercase tracking-editorial text-stone-50/40">
              <span>Hover or select a style</span>
              <span className="font-display text-[18px] italic tracking-normal text-clay-light">
                {activeStyle.number} / 06
              </span>
            </div>
          </div>

          <div
            id="style-panel"
            role="tabpanel"
            aria-labelledby={`style-tab-${active}`}
            className="relative lg:col-span-8"
          >
            <div className="relative aspect-[4/5] overflow-hidden bg-stone-800 sm:aspect-[16/11] lg:aspect-[16/12]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 1.045 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8, ease: EASE_EDITORIAL }}
                >
                  <SmartImage
                    src={activeStyle.image}
                    alt={`${activeStyle.title} interior and architectural style — ${activeStyle.blurb}`}
                    className="h-full w-full object-cover"
                  />
                </motion.div>
              </AnimatePresence>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/15 to-ink/10" />

              <div className="absolute left-5 top-5 flex items-center gap-3 sm:left-7 sm:top-7">
                <span className="border border-stone-50/25 bg-ink/45 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-stone-50 backdrop-blur-md">
                  Style {activeStyle.number}
                </span>
                <span className="hidden border border-stone-50/25 bg-ink/45 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-stone-50 backdrop-blur-md sm:inline-block">
                  {activeStyle.notes[0]}
                </span>
              </div>

              <div className="absolute inset-x-5 bottom-5 sm:inset-x-7 sm:bottom-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
                  >
                    <p className="font-sans text-[9px] font-semibold uppercase tracking-wide2 text-clay-light">
                      {activeStyle.number} — {activeStyle.title}
                    </p>
                    <div className="mt-3 flex flex-col justify-between gap-5 md:flex-row md:items-end">
                      <div className="max-w-xl">
                        <h3 className="font-display text-[42px] font-medium leading-[0.95] tracking-[-0.025em] text-stone-50 sm:text-[52px]">
                          {activeStyle.title}
                        </h3>
                        <p className="mt-3 font-sans text-[13px] leading-relaxed text-stone-50/75 sm:text-sm">
                          {activeStyle.blurb}
                        </p>
                      </div>
                      <Link
                        to={`/designers?style=${encodeURIComponent(activeStyle.title)}`}
                        className="btn btn-light btn-sm shrink-0 self-start md:self-auto"
                      >
                        <span className="relative z-10">Studios in {activeStyle.title}</span>
                        <ArrowUpRight size={14} className="relative z-10" aria-hidden="true" />
                      </Link>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {activeStyle.notes.map((note) => (
                        <span
                          key={note}
                          className="border border-stone-50/20 bg-ink/30 px-2.5 py-1 font-sans text-[9px] font-medium uppercase tracking-[0.12em] text-stone-50/70 backdrop-blur-sm"
                        >
                          {note}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProcessSection() {
  return (
    <section id="process" className="scroll-mt-28 border-b border-line bg-stone py-20 sm:py-24 lg:py-32">
      <div className="shell">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <Reveal className="lg:col-span-7">
            <p className="eyebrow flex items-center gap-4 text-clay">
              <span className="font-display text-[22px] font-normal italic leading-none tracking-normal">04</span>
              <span className="h-px w-8 bg-clay/50" aria-hidden="true" />
              How it works
            </p>
            <h2 className="display-section mt-7 text-[clamp(2.9rem,5.2vw,5.2rem)] text-ink">
              From a first look to a <span className="font-light italic text-clay">first meeting.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-5 lg:pb-2">
            <p className="max-w-md font-sans text-[13.5px] leading-[1.85] text-ink-muted lg:ml-auto">
              No payment gateway, no tender process and no algorithm deciding who deserves your home. Just three
              deliberate steps between you and the right studio.
            </p>
          </Reveal>
        </div>

        <div className="mt-14 grid border-t border-line md:grid-cols-3">
          {processSteps.map((step, index) => {
            const Icon = step.icon;
            return (
              <Reveal
                key={step.number}
                delay={index * 0.1}
                className={`relative flex flex-col py-9 md:px-8 md:py-10 ${
                  index === 0 ? 'md:pl-0' : 'border-t border-line md:border-l md:border-t-0'
                } ${index === 2 ? 'md:pr-0' : ''}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="font-display text-[72px] font-light italic leading-[0.8] tracking-[-0.05em] text-clay/85">
                    {step.number}
                  </span>
                  <span className="flex h-11 w-11 items-center justify-center border border-line text-ink">
                    <Icon size={18} strokeWidth={1.4} aria-hidden="true" />
                  </span>
                </div>
                <h3 className="mt-7 font-display text-[32px] font-semibold leading-none tracking-[-0.02em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-4 max-w-sm font-sans text-[13.5px] leading-[1.85] text-ink-muted">{step.body}</p>
                <p className="mt-7 border-t border-dashed border-stone-300 pt-4 font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-ink-muted">
                  {step.detail}
                </p>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.08} className="mt-10 flex flex-col items-start justify-between gap-5 border border-line bg-stone-50 px-6 py-6 sm:flex-row sm:items-center sm:px-8">
          <p className="max-w-2xl font-display text-[26px] font-medium leading-[1.15] text-ink sm:text-[30px]">
            Not sure where to begin? Browse the work first — the right studio usually makes itself obvious.
          </p>
          <Link to="/designers" className="btn btn-primary shrink-0">
            <span className="relative z-10">Browse studios</span>
            <ArrowUpRight size={15} className="relative z-10" aria-hidden="true" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

function GuestBook() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const slide = quoteSlides[index];

  function move(step) {
    setDirection(step);
    setIndex((current) => (current + step + quoteSlides.length) % quoteSlides.length);
  }

  return (
    <section className="overflow-hidden border-b border-line bg-stone-50 py-20 sm:py-24 lg:py-28">
      <div className="shell grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <Reveal>
            <p className="eyebrow text-clay">From the guest book</p>
            <p className="mt-5 max-w-[220px] font-sans text-[13px] leading-[1.8] text-ink-muted">
              Notes from clients who have walked through the finished rooms.
            </p>
            <div className="mt-8 flex items-center gap-2">
              <button
                type="button"
                onClick={() => move(-1)}
                aria-label="Previous client quote"
                className="flex h-11 w-11 items-center justify-center border border-line text-ink transition-colors duration-500 hover:border-ink hover:bg-ink hover:text-stone-50"
              >
                <ArrowLeft size={16} strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => move(1)}
                aria-label="Next client quote"
                className="flex h-11 w-11 items-center justify-center border border-line text-ink transition-colors duration-500 hover:border-ink hover:bg-ink hover:text-stone-50"
              >
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>
              <span className="ml-3 font-display text-[19px] italic text-ink-muted">
                0{index + 1} <span className="text-stone-400">/ 0{quoteSlides.length}</span>
              </span>
            </div>
          </Reveal>
        </div>
        <div className="relative lg:col-span-9">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 right-0 select-none font-display text-[15rem] leading-none text-clay/10 sm:-top-16 sm:text-[20rem]"
          >
            &rdquo;
          </span>
          <div className="relative min-h-[330px] sm:min-h-[300px] lg:min-h-[280px]">
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.figure
                key={index}
                custom={direction}
                initial={{ opacity: 0, x: direction * 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -22 }}
                transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
              >
                <blockquote className="max-w-5xl font-display text-[clamp(2.1rem,4.4vw,4.4rem)] font-medium leading-[1.03] tracking-[-0.025em] text-ink">
                  &ldquo;{slide.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-5">
                  <RatingStars value={5} size={14} />
                  <span className="font-sans text-[12px] font-semibold text-ink">{slide.name}</span>
                  <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                  <span className="font-sans text-[12px] text-ink-muted">{slide.project}</span>
                  <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                  <span className="font-sans text-[12px] italic text-ink-muted">{slide.studio}</span>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function ClosingCTA() {
  const { user } = useApp();
  const briefTarget = user?.role === 'client' ? '/inquiry' : '/designers';

  return (
    <section className="relative overflow-hidden bg-ink">
      <SmartImage
        src={CTA_IMAGE}
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-45"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/35" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/25" />
      <div className="shell relative py-24 text-stone-50 sm:py-28 lg:py-36">
        <div className="max-w-4xl">
          <Reveal>
            <p className="eyebrow flex items-center gap-4 text-clay-light">
              <span className="h-px w-10 bg-clay-light" aria-hidden="true" />
              The next issue could be yours
            </p>
            <h2 className="display-section mt-7 text-[clamp(3rem,6.6vw,6.6rem)] text-stone-50">
              Have a space in mind?
              <span className="block font-light italic text-clay-light">Let&rsquo;s give it a point of view.</span>
            </h2>
            <p className="mt-7 max-w-xl font-sans text-[14.5px] leading-[1.85] text-stone-50/70">
              Write a proper brief, send it to a studio you have actually looked at, and keep every reply in one
              place. It takes about four minutes.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link to={briefTarget} className="btn btn-light">
                <span className="relative z-10">{user?.role === 'client' ? 'Start a project brief' : 'Find your studio'}</span>
                <ArrowUpRight size={15} className="relative z-10" aria-hidden="true" />
              </Link>
              {user?.role === 'mediator' ? (
                <Link to={ROLE_HOME.mediator} className="btn btn-outline-light">
                  <span className="relative z-10">Open your mediator desk</span>
                </Link>
              ) : (
                <a
                  href={MEDIATOR_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-light"
                >
                  <span className="relative z-10">Become a mediator</span>
                </a>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  usePageMeta(
    'Vastu & Form — Architecture & Interiors of India',
    "Vastu & Form is an editorial directory and client-connect portal for India's most considered architects and interior designers.",
  );
  const { db } = useApp();
  const { designers, projects, reviews, inquiries } = db;

  return (
    <>
      <Hero designers={designers} projects={projects} reviews={reviews} inquiries={inquiries} />
      <Ticker />
      <StandardSection />
      <FeaturedStudios designers={designers} projects={projects} reviews={reviews} />
      <StyleExplorer />
      <ProcessSection />
      {reviews.length > 0 && <GuestBook />}
      <ClosingCTA />
    </>
  );
}
