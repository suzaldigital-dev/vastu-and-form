import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../lib/format';

export default function Modal({
  open,
  onClose,
  children,
  labelledBy,
  size = 'max-w-2xl',
  closeLabel = 'Close dialog',
  panelClassName = '',
  hideClose = false,
  dark = false,
}) {
  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose?.();
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[9000] flex items-end justify-center p-0 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            className="absolute inset-0 h-full w-full cursor-default bg-ink/80 backdrop-blur-[3px]"
            tabIndex={-1}
          />
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.99 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative z-10 max-h-[92vh] w-full overflow-y-auto border shadow-editorial',
              dark ? 'border-stone-50/15 bg-ink text-stone-50' : 'border-line bg-stone-50 text-ink',
              size,
              panelClassName,
            )}
          >
            {!hideClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label={closeLabel}
                className={cn(
                  'absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center border transition-colors duration-300',
                  dark
                    ? 'border-stone-50/20 bg-ink/70 text-stone-50 hover:border-stone-50 hover:bg-stone-50 hover:text-ink'
                    : 'border-line bg-stone-50/95 text-ink hover:border-ink hover:bg-ink hover:text-stone-50',
                )}
              >
                <X size={17} strokeWidth={1.5} />
              </button>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
