import { Star } from 'lucide-react';
import { cn } from '../lib/format';

export default function RatingStars({ value = 0, size = 14, className = '', label }) {
  const safeValue = Math.max(0, Math.min(5, Number(value) || 0));
  const percent = (safeValue / 5) * 100;

  return (
    <span
      className={cn('relative inline-flex w-max shrink-0 items-center leading-none', className)}
      role="img"
      aria-label={label || `Rated ${safeValue.toFixed(1)} out of 5`}
    >
      <span className="flex items-center gap-[2px] text-stone-300">
        {[0, 1, 2, 3, 4].map((index) => (
          <Star key={index} size={size} strokeWidth={1.4} aria-hidden="true" />
        ))}
      </span>
      <span
        className="absolute inset-y-0 left-0 flex items-center gap-[2px] overflow-hidden text-clay"
        style={{ width: `${percent}%` }}
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4].map((index) => (
          <Star key={index} size={size} strokeWidth={0} fill="currentColor" className="shrink-0" />
        ))}
      </span>
    </span>
  );
}

export function StarPicker({ value, onChange, error }) {
  return (
    <div>
      <div className="flex items-center gap-2" role="radiogroup" aria-label="Star rating">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
            onClick={() => onChange(star)}
            className={cn(
              'flex h-10 w-10 items-center justify-center border transition-all duration-300 ease-editorial',
              star <= value
                ? 'border-clay bg-clay text-stone-50'
                : 'border-line bg-stone-50 text-stone-400 hover:border-clay hover:text-clay',
            )}
          >
            <Star size={17} strokeWidth={1.4} fill={star <= value ? 'currentColor' : 'none'} />
          </button>
        ))}
        <span className="ml-2 font-sans text-[11px] uppercase tracking-[0.14em] text-ink-muted">
          {value ? `${value} / 5` : 'Select a rating'}
        </span>
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
