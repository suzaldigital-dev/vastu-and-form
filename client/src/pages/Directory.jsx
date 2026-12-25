import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import DesignerCard from '../components/DesignerCard';
import EmptyState from '../components/EmptyState';
import Reveal from '../components/Reveal';
import { usePageMeta } from '../lib/usePageMeta';
import { useApp } from '../context/AppContext';
import {
  BUDGET_FILTERS,
  CITIES,
  EASE_EDITORIAL,
  EXPERIENCE_FILTERS,
  MEDIATOR_WHATSAPP_URL,
  SORT_OPTIONS,
  STYLES,
} from '../lib/constants';
import { getRatingSummary } from '../lib/format';

const DEFAULTS = {
  q: '',
  city: 'all',
  style: 'all',
  budget: 'any',
  exp: 'any',
  sort: 'rating',
};

function pickOption(value, options, fallback) {
  return options.some((option) => option.id === value) ? value : fallback;
}

export default function Directory() {
  usePageMeta(
    'The Directory — Vastu & Form',
    'Browse curated architecture and interior design studios across India by city, style, budget and experience.',
  );
  const { db } = useApp();
  const { designers, reviews } = db;
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') || DEFAULTS.q;
  const city = CITIES.includes(searchParams.get('city')) ? searchParams.get('city') : DEFAULTS.city;
  const style = STYLES.includes(searchParams.get('style')) ? searchParams.get('style') : DEFAULTS.style;
  const budgetId = pickOption(searchParams.get('budget'), BUDGET_FILTERS, DEFAULTS.budget);
  const experienceId = pickOption(searchParams.get('exp'), EXPERIENCE_FILTERS, DEFAULTS.exp);
  const sort = pickOption(searchParams.get('sort'), SORT_OPTIONS, DEFAULTS.sort);

  function setParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (!value || value === DEFAULTS[key]) next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  }

  function clearFilters() {
    const next = new URLSearchParams();
    if (sort !== DEFAULTS.sort) next.set('sort', sort);
    setSearchParams(next, { replace: true });
  }

  const activeFilterCount = [
    query.trim() !== '',
    city !== DEFAULTS.city,
    style !== DEFAULTS.style,
    budgetId !== DEFAULTS.budget,
    experienceId !== DEFAULTS.exp,
  ].filter(Boolean).length;

  const ratingMap = useMemo(() => {
    const map = new Map();
    designers.forEach((designer) => map.set(designer.id, getRatingSummary(reviews, designer.id)));
    return map;
  }, [designers, reviews]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const budget = BUDGET_FILTERS.find((item) => item.id === budgetId) || BUDGET_FILTERS[0];
    const experience = EXPERIENCE_FILTERS.find((item) => item.id === experienceId) || EXPERIENCE_FILTERS[0];

    const list = designers.filter((designer) => designer.listed !== false).filter((designer) => {
      if (needle) {
        const haystack = [
          designer.name,
          designer.studio,
          designer.city,
          designer.expertise,
          designer.tagline,
          designer.specializations.join(' '),
          designer.styles.join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      if (city !== 'all' && designer.city !== city) return false;
      if (style !== 'all' && !designer.styles.includes(style)) return false;
      if (budget.max !== null && designer.budgetMin > budget.max) return false;
      if (budget.min > 0 && designer.budgetMax < budget.min) return false;
      if (designer.experience < experience.min) return false;
      return true;
    });

    const summary = (designer) => ratingMap.get(designer.id) || { average: 0, count: 0 };

    return [...list].sort((a, b) => {
      const ratingA = summary(a);
      const ratingB = summary(b);
      switch (sort) {
        case 'popularity':
          return b.popularity - a.popularity || ratingB.average - ratingA.average;
        case 'experience':
          return b.experience - a.experience;
        case 'budget-low':
          return a.budgetMin - b.budgetMin || a.budgetMax - b.budgetMax;
        case 'rating':
        default:
          return (
            ratingB.average - ratingA.average ||
            ratingB.count - ratingA.count ||
            b.popularity - a.popularity
          );
      }
    });
  }, [designers, query, city, style, budgetId, experienceId, sort, ratingMap]);

  const selectedBudget = BUDGET_FILTERS.find((item) => item.id === budgetId);
  const selectedExperience = EXPERIENCE_FILTERS.find((item) => item.id === experienceId);

  const activeChips = [
    query.trim() && { key: 'q', label: `“${query.trim()}”` },
    city !== 'all' && { key: 'city', label: city },
    budgetId !== 'any' && { key: 'budget', label: selectedBudget?.label },
    experienceId !== 'any' && { key: 'exp', label: selectedExperience?.label },
  ].filter(Boolean);

  return (
    <>
      <section className="border-b border-line bg-stone pb-10 pt-10 sm:pb-12 sm:pt-14 lg:pt-16">
        <div className="shell">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <Reveal className="lg:col-span-8">
              <p className="eyebrow flex items-center gap-4 text-clay">
                <span className="h-px w-9 bg-clay" aria-hidden="true" />
                The Directory · Issue 04
              </p>
              <h1 className="display-section mt-6 max-w-4xl text-[clamp(3.1rem,6.6vw,6.6rem)] text-ink">
                Find the hand behind <span className="font-light italic text-clay">the space.</span>
              </h1>
            </Reveal>
            <Reveal delay={0.1} className="lg:col-span-4 lg:pb-2">
              <p className="max-w-sm font-sans text-[13.5px] leading-[1.85] text-ink-muted lg:ml-auto">
                Six independent practices across India — each with real projects, stated credentials and a point of
                view you can read before you write.
              </p>
              <div className="mt-5 flex items-center gap-4 border-t border-line pt-4 font-sans text-[10px] uppercase tracking-editorial text-ink-muted lg:justify-end">
                <span className="font-display text-[26px] font-semibold normal-case tracking-normal text-ink">
                  {String(designers.length).padStart(2, '0')}
                </span>
                Studios listed
                <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                <span className="font-display text-[26px] font-semibold normal-case tracking-normal text-ink">
                  06
                </span>
                Cities
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Filter shelf */}
      <section className="border-b border-line bg-stone-50" aria-label="Search and filter studios">
        <div className="shell py-6 sm:py-7">
          <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
            <div className="lg:col-span-5">
              <label htmlFor="directory-search" className="field-label">
                Search by studio, designer or specialization
              </label>
              <div className="relative">
                <Search
                  size={17}
                  strokeWidth={1.5}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="directory-search"
                  type="search"
                  value={query}
                  onChange={(event) => setParam('q', event.target.value)}
                  placeholder="Try “heritage”, “Mumbai” or “workplace”…"
                  className="field py-4 pl-11 pr-11"
                  autoComplete="off"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setParam('q', '')}
                    aria-label="Clear search"
                    className="absolute right-3.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-ink-muted transition-colors hover:text-ink"
                  >
                    <X size={16} strokeWidth={1.6} />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
              <div>
                <label htmlFor="filter-city" className="field-label">
                  Location
                </label>
                <select
                  id="filter-city"
                  className="field py-4"
                  value={city}
                  onChange={(event) => setParam('city', event.target.value)}
                >
                  <option value="all">All cities</option>
                  {CITIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="filter-budget" className="field-label">
                  Budget (₹ Lakhs)
                </label>
                <select
                  id="filter-budget"
                  className="field py-4"
                  value={budgetId}
                  onChange={(event) => setParam('budget', event.target.value)}
                >
                  {BUDGET_FILTERS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="filter-experience" className="field-label">
                  Experience
                </label>
                <select
                  id="filter-experience"
                  className="field py-4"
                  value={experienceId}
                  onChange={(event) => setParam('exp', event.target.value)}
                >
                  {EXPERIENCE_FILTERS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-5 border-t border-line pt-5 xl:flex-row xl:items-center xl:justify-between xl:gap-8">
            <div
              className="no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1 py-0.5"
              role="tablist"
              aria-label="Filter by design style"
            >
              {['all', ...STYLES].map((item) => {
                const selected = style === item;
                return (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setParam('style', item)}
                    className={`relative shrink-0 overflow-hidden border px-4 py-2.5 font-sans text-[10px] font-semibold uppercase tracking-[0.13em] transition-colors duration-300 ${
                      selected ? 'border-ink text-stone-50' : 'border-line bg-stone-50 text-ink-muted hover:border-ink hover:text-ink'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="directory-style-active"
                        className="absolute inset-0 bg-ink"
                        transition={{ duration: 0.5, ease: EASE_EDITORIAL }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{item === 'all' ? 'All styles' : item}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-x-1 gap-y-2 xl:justify-end">
              <span className="mr-2 inline-flex items-center gap-1.5 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">
                <SlidersHorizontal size={12} strokeWidth={1.6} aria-hidden="true" />
                Sort
              </span>
              {SORT_OPTIONS.map((option) => {
                const selected = sort === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setParam('sort', option.id)}
                    aria-pressed={selected}
                    className={`relative px-2.5 py-1.5 font-sans text-[10.5px] font-medium transition-colors duration-300 ${
                      selected ? 'text-ink' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {option.label}
                    {selected && (
                      <motion.span
                        layoutId="directory-sort-active"
                        className="absolute inset-x-2 -bottom-0.5 h-[2px] bg-clay"
                        transition={{ duration: 0.5, ease: EASE_EDITORIAL }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="bg-stone pb-20 pt-10 sm:pb-24 sm:pt-12">
        <div className="shell">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2" aria-live="polite">
              <p className="font-sans text-[12px] text-ink-muted">
                Showing <span className="font-semibold text-ink">{String(filtered.length).padStart(2, '0')}</span> of{' '}
                {String(designers.length).padStart(2, '0')} studios
              </p>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setParam(chip.key, DEFAULTS[chip.key])}
                  className="inline-flex items-center gap-1.5 border border-line bg-stone-50 px-2.5 py-1.5 font-sans text-[10px] text-ink-soft transition-colors hover:border-clay hover:text-clay-deep"
                  aria-label={`Remove filter ${chip.label}`}
                >
                  {chip.label}
                  <X size={11} strokeWidth={2} aria-hidden="true" />
                </button>
              ))}
              {style !== 'all' && (
                <button
                  type="button"
                  onClick={() => setParam('style', 'all')}
                  className="inline-flex items-center gap-1.5 border border-line bg-stone-50 px-2.5 py-1.5 font-sans text-[10px] text-ink-soft transition-colors hover:border-clay hover:text-clay-deep"
                  aria-label="Remove style filter"
                >
                  Style: {style}
                  <X size={11} strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="editorial-link font-sans text-[10px] font-semibold uppercase tracking-editorial text-clay-deep"
              >
                Clear all filters
                <X size={12} strokeWidth={1.8} aria-hidden="true" />
              </button>
            )}
          </div>

          {filtered.length > 0 ? (
            <motion.div layout className="mt-10 grid gap-x-7 gap-y-14 md:grid-cols-2 xl:grid-cols-3 xl:gap-x-8 xl:gap-y-16">
              <AnimatePresence mode="popLayout">
                {filtered.map((designer, index) => (
                  <DesignerCard
                    key={designer.id}
                    designer={designer}
                    reviews={reviews}
                    index={index}
                    aspect="aspect-[4/5]"
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          ) : (
            <div className="mt-10">
              <EmptyState
                icon={SearchX}
                title="No studio matches this brief — yet."
                description="Try widening the budget, removing a style or clearing the search. New practices are added with each quarterly issue."
                actionLabel="Clear all filters"
                onAction={clearFilters}
              />
            </div>
          )}

          <Reveal className="mt-16 flex flex-col items-start justify-between gap-6 border border-line bg-stone-50 px-6 py-7 sm:px-8 lg:flex-row lg:items-center">
            <div>
              <p className="eyebrow text-clay">For mediators</p>
              <h2 className="mt-3 max-w-2xl font-display text-[30px] font-medium leading-[1.08] tracking-[-0.02em] text-ink sm:text-[36px]">
                Do you sell or design spaces people remember? Join as a mediator and list them here.
              </h2>
              <p className="mt-3 max-w-xl font-sans text-[12.5px] leading-relaxed text-ink-muted">
                Every new account starts as a client. Mediator access is approved by hand over WhatsApp — our team
                then upgrades your account so you can publish properties and reply to briefs.
              </p>
            </div>
            <a
              href={MEDIATOR_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary shrink-0"
            >
              <span className="relative z-10">Connect on WhatsApp</span>
              <ArrowUpRight size={15} className="relative z-10" aria-hidden="true" />
            </a>
          </Reveal>
        </div>
      </section>
    </>
  );
}
