import { motion } from 'framer-motion';
import { EASE_EDITORIAL } from '../lib/constants';

export default function Reveal({
  children,
  className = '',
  delay = 0,
  y = 28,
  duration = 0.9,
  once = true,
  amount = 0.18,
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount }}
      transition={{ duration, delay, ease: EASE_EDITORIAL }}
    >
      {children}
    </motion.div>
  );
}

export function RevealLine({ className = '', delay = 0, color = 'bg-line' }) {
  return (
    <motion.div
      className={`h-px w-full origin-left ${color} ${className}`}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 1.1, delay, ease: EASE_EDITORIAL }}
    />
  );
}
