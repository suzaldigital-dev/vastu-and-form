import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

const accents = {
  success: 'border-l-forest text-forest',
  error: 'border-l-clay text-clay-deep',
  info: 'border-l-ink text-ink',
};

export default function Toaster() {
  const { toast, dismissToast } = useApp();
  const Icon = toast ? icons[toast.tone] || Info : Info;

  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-5 z-[10000] flex justify-center sm:inset-x-auto sm:bottom-7 sm:right-7 sm:justify-end"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-auto flex w-full max-w-md items-start gap-3 border border-line border-l-2 bg-stone-50 px-4 py-3.5 shadow-soft ${accents[toast.tone] || accents.info}`}
            role="status"
          >
            <Icon size={17} strokeWidth={1.7} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p className="flex-1 font-sans text-[13px] leading-relaxed text-ink-soft">{toast.message}</p>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="mt-0.5 text-ink-muted transition-colors hover:text-ink"
            >
              <X size={15} strokeWidth={1.6} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
