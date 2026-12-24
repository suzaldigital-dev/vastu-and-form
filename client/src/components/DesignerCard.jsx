import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, MapPin } from 'lucide-react';
import SmartImage from './SmartImage';
import RatingStars from './RatingStars';
import { EASE_EDITORIAL } from '../lib/constants';
import { formatBudgetRange, getRatingSummary } from '../lib/format';

export default function DesignerCard({ designer, reviews, index = 0, aspect = 'aspect-[4/3]' }) {
  if (!designer) return null;
  const summary = getRatingSummary(reviews, designer.id);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12, scale: 0.985 }}
      transition={{ duration: 0.6, delay: Math.min(index * 0.055, 0.33), ease: EASE_EDITORIAL }}
      className="group min-w-0"
    >
      <Link to={`/designers/${designer.id}`} className="block focus-visible:outline-offset-4">
        <div className={`image-zoom relative bg-stone-200 ${aspect}`}>
          <SmartImage
            src={designer.coverImage}
            alt={`${designer.studio} — ${designer.tagline}`}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/0 to-ink/10 opacity-80 transition-opacity duration-700 group-hover:opacity-95" />

          <span className="absolute left-0 top-0 border-b border-r border-line bg-stone-50/95 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink">
            No. {String(index + 1).padStart(2, '0')}
          </span>

          {designer.coaReg && !String(designer.coaReg).toLowerCase().includes('pending') && (
            <span className="absolute right-0 top-0 border-b border-l border-stone-50/15 bg-ink/55 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-stone-50 backdrop-blur-sm">
              COA Registered
            </span>
          )}

          <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4 sm:inset-x-5 sm:bottom-5">
            <div className="flex flex-wrap gap-1.5">
              {designer.styles.slice(0, 2).map((style) => (
                <span
                  key={style}
                  className="border border-stone-50/25 bg-ink/35 px-2.5 py-1 font-sans text-[9px] font-medium uppercase tracking-[0.12em] text-stone-50 backdrop-blur-sm"
                >
                  {style}
                </span>
              ))}
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-stone-50/40 bg-stone-50/10 text-stone-50 backdrop-blur-sm transition-all duration-500 ease-editorial group-hover:border-clay group-hover:bg-clay">
              <ArrowUpRight
                size={17}
                strokeWidth={1.5}
                className="transition-transform duration-500 ease-editorial group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>

        <div className="pt-5">
          <p className="flex items-center gap-1.5 font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-clay">
            <MapPin size={11} strokeWidth={1.8} aria-hidden="true" />
            {designer.city}
            <span className="text-stone-400">/</span>
            <span className="text-ink-muted">{designer.expertise}</span>
          </p>
          <div className="mt-2.5 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="font-display text-[30px] font-semibold leading-[0.95] tracking-[-0.02em] text-ink transition-colors duration-300 group-hover:text-clay-deep sm:text-[33px]">
                {designer.studio}
              </h3>
              <p className="mt-1.5 font-sans text-[12px] text-ink-muted">
                {designer.name} · {designer.experience} years in practice
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-4">
            <span className="flex items-center gap-2">
              <RatingStars value={summary.average} size={13} />
              <span className="font-sans text-[11px] font-semibold text-ink">
                {summary.count ? summary.average.toFixed(1) : 'New'}
              </span>
              <span className="font-sans text-[11px] text-ink-muted">
                ({summary.count} {summary.count === 1 ? 'review' : 'reviews'})
              </span>
            </span>
            <span className="hidden h-3 w-px bg-line sm:block" aria-hidden="true" />
            <span className="font-sans text-[11px] text-ink-muted">
              Projects from <span className="font-medium text-ink">{formatBudgetRange(designer.budgetMin, designer.budgetMax)}</span>
            </span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
