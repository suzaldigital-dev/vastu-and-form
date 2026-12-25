import { motion } from 'framer-motion';

export default function LoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-stone px-6" aria-busy="true">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-5xl"
      >
        <p className="font-display text-[44px] font-semibold leading-none sm:text-[58px]">
          Vastu <span className="font-light italic text-clay">&amp;</span> Form
        </p>
        <p className="mt-3 font-sans text-[9px] font-semibold uppercase tracking-wide2 text-ink-muted">
          Architecture &amp; Interiors of India
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="border border-line bg-stone-50 p-4">
              <div className="h-3 w-2/3 bg-stone-300" />
              <div className="mt-4 h-24 w-full bg-stone-200" />
            </div>
          ))}
        </div>
        <div className="mx-auto mt-8 h-px w-44 overflow-hidden bg-line">
          <motion.div
            className="h-full w-1/2 bg-clay"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
        <p className="mt-4 font-sans text-[10px] uppercase tracking-editorial text-ink-muted">Opening the issue</p>
      </motion.div>
    </div>
  );
}
