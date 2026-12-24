import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function EmptyState({ icon: Icon, title, description, actionLabel, actionTo, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-stone-300 px-6 py-14 text-center">
      {Icon && (
        <span className="mb-5 flex h-12 w-12 items-center justify-center border border-line text-clay">
          <Icon size={20} strokeWidth={1.4} aria-hidden="true" />
        </span>
      )}
      <h3 className="font-display text-[28px] leading-tight text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">{description}</p>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn btn-outline btn-sm mt-6">
          <span className="relative z-10">{actionLabel}</span>
          <ArrowUpRight size={14} className="relative z-10" />
        </Link>
      )}
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn btn-outline btn-sm mt-6">
          <span className="relative z-10">{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
