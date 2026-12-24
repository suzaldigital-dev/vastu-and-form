import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { INQUIRY_STATUSES, STATUS_META } from '../lib/constants';
import { cn } from '../lib/format';

export default function StatusTimeline({ status }) {
  const currentOrder = STATUS_META[status]?.order ?? 0;
  const progress = (currentOrder / (INQUIRY_STATUSES.length - 1)) * 100;

  return (
    <div className="w-full" role="group" aria-label={`Inquiry progress. Current status: ${status}`}>
      <div className="relative mx-[12.5%] h-px bg-line">
        <motion.div
          className="absolute inset-y-0 left-0 bg-clay"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <ol className="relative -mt-[7px] grid grid-cols-4">
        {INQUIRY_STATUSES.map((item, index) => {
          const done = index < currentOrder;
          const current = index === currentOrder;
          return (
            <li key={item} className="flex flex-col items-center text-center">
              <span
                className={cn(
                  'relative z-10 flex h-[13px] w-[13px] items-center justify-center rounded-full border bg-stone-50 transition-colors',
                  done && 'border-clay bg-clay',
                  current && 'border-clay',
                  !done && !current && 'border-stone-300',
                )}
                aria-hidden="true"
              >
                {done && <Check size={8} strokeWidth={3} className="text-stone-50" />}
                {current && <span className="h-[5px] w-[5px] rounded-full bg-clay" />}
              </span>
              <span
                className={cn(
                  'mt-2.5 font-sans text-[9px] font-semibold uppercase tracking-[0.12em] sm:text-[9.5px]',
                  current ? 'text-ink' : done ? 'text-clay-deep' : 'text-stone-400',
                )}
              >
                {item}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
