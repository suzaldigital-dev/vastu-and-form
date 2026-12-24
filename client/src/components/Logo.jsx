import { Link } from 'react-router-dom';
import { cn } from '../lib/format';

export default function Logo({ light = false, compact = false, onClick }) {
  return (
    <Link
      to="/"
      onClick={onClick}
      aria-label="Vastu & Form — home"
      className="group inline-flex shrink-0 items-center gap-3"
    >
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        className={cn(
          'h-9 w-9 shrink-0 transition-transform duration-700 ease-editorial group-hover:rotate-[-4deg]',
          light ? 'text-stone-50' : 'text-ink',
        )}
      >
        <rect x="1" y="1" width="46" height="46" fill="none" stroke="currentColor" strokeOpacity="0.25" />
        <path d="M10 13 L21.5 36 L33 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M28.5 13 H37 M28.5 13 V36 H37" fill="none" stroke="#C9856C" strokeWidth="2" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display text-[23px] font-semibold leading-none tracking-[-0.01em] transition-colors sm:text-[25px]',
            light ? 'text-stone-50' : 'text-ink',
          )}
        >
          Vastu <span className="font-light italic text-clay-light">&amp;</span> Form
        </span>
        {!compact && (
          <span
            className={cn(
              'mt-1.5 font-sans text-[7.5px] font-semibold uppercase tracking-wide2',
              light ? 'text-stone-50/55' : 'text-ink-muted',
            )}
          >
            Architecture &amp; Interiors of India
          </span>
        )}
      </span>
    </Link>
  );
}
