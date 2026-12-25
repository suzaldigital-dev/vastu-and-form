import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Mail } from 'lucide-react';
import Logo from './Logo';
import { useApp } from '../context/AppContext';
import { BRAND, ROLE_HOME } from '../lib/constants';
import { isValidEmail } from '../lib/validators';

const exploreLinks = [
  { label: 'The Directory', to: '/designers' },
  { label: 'The Vastu & Form Standard', to: '/#standard' },
  { label: 'Design Styles', to: '/#styles' },
  { label: 'Featured Studios', to: '/#studios' },
];

const deskLinks = [
  { label: 'Client Dashboard', to: ROLE_HOME.client },
  { label: 'Mediator Dashboard', to: ROLE_HOME.mediator },
  { label: 'Admin Command Panel', to: ROLE_HOME.admin },
  { label: 'Start a Project Brief', to: '/designers' },
];

export default function Footer() {
  const { user, notify, subscribeNewsletter } = useApp();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  async function handleSubscribe(event) {
    event.preventDefault();
    setError('');
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    const result = await subscribeNewsletter(email);
    if (!result.ok) {
      setError(result.error || 'The subscription could not be saved.');
      return;
    }
    setSubscribed(true);
    setEmail('');
    notify('You are on the list for The Quarterly Dispatch.');
  }

  return (
    <footer className="relative overflow-hidden bg-ink text-stone-100">
      <div className="shell pt-16 sm:pt-20">
        <div className="grid gap-12 border-b border-stone-50/10 pb-14 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <Logo light onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
            <p className="mt-6 max-w-sm font-display text-[28px] font-light leading-[1.15] text-stone-50/85 sm:text-[32px]">
              A considered directory for the people who shape how India lives, works and gathers.
            </p>
            <a
              href={`mailto:${BRAND.email}`}
              className="editorial-link mt-7 inline-flex items-center gap-2 font-sans text-[12px] tracking-[0.08em] text-stone-50/75 transition-colors hover:text-stone-50"
            >
              <Mail size={14} strokeWidth={1.5} aria-hidden="true" />
              {BRAND.email}
            </a>
          </div>

          <div className="lg:col-span-2">
            <p className="font-sans text-[9px] font-semibold uppercase tracking-wide2 text-stone-50/40">Explore</p>
            <ul className="mt-5 space-y-3.5">
              {exploreLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="font-sans text-[13px] text-stone-50/70 transition-colors duration-300 hover:text-stone-50"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="font-sans text-[9px] font-semibold uppercase tracking-wide2 text-stone-50/40">Your Desk</p>
            <ul className="mt-5 space-y-3.5">
              {deskLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="font-sans text-[13px] text-stone-50/70 transition-colors duration-300 hover:text-stone-50"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4">
            <p className="font-sans text-[9px] font-semibold uppercase tracking-wide2 text-stone-50/40">
              The Quarterly Dispatch
            </p>
            <h3 className="mt-4 font-display text-[30px] font-light leading-[1.1] text-stone-50">
              Four letters a year. New studios, open houses and honest material notes.
            </h3>
            {subscribed ? (
              <p className="mt-5 border border-stone-50/15 bg-stone-50/[0.04] px-4 py-3.5 font-sans text-[13px] leading-relaxed text-stone-50/80">
                You are on the list. The next dispatch leaves with the monsoon issue.
              </p>
            ) : (
              <form onSubmit={handleSubscribe} noValidate className="mt-5">
                <div className="flex border-b border-stone-50/30 pb-2 focus-within:border-stone-50">
                  <label htmlFor="footer-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="footer-email"
                    type="email"
                    autoComplete="email"
                    placeholder="Your email address"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (error) setError('');
                    }}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'footer-email-error' : undefined}
                    className="min-w-0 flex-1 bg-transparent py-2 font-sans text-sm text-stone-50 outline-none placeholder:text-stone-50/35"
                  />
                  <button
                    type="submit"
                    aria-label="Subscribe to The Quarterly Dispatch"
                    className="flex items-center gap-2 px-2 py-2 font-sans text-[10px] font-semibold uppercase tracking-editorial text-stone-50 transition-colors hover:text-clay-light"
                  >
                    Join
                    <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" />
                  </button>
                </div>
                {error && (
                  <p id="footer-email-error" className="mt-2 font-sans text-[11px] text-clay-light" role="alert">
                    {error}
                  </p>
                )}
              </form>
            )}
            <p className="mt-3 font-sans text-[10px] leading-relaxed text-stone-50/35">
              No spam, no daily mail. Unsubscribe from any issue.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 py-6 font-sans text-[10.5px] leading-relaxed text-stone-50/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Vastu &amp; Form. A Unified Mentor internship project.</p>
          <p className="max-w-xl sm:text-right">
            Accounts, listings and inquiries sync securely through Supabase in real time. Photography via Unsplash. No real commissions are processed here.
          </p>
        </div>
      </div>

      <Link
        to="/designers"
        className="group relative mx-5 mb-6 flex items-center justify-between border border-stone-50/12 px-5 py-5 transition-colors duration-500 hover:border-clay-light sm:mx-8 lg:mx-12 xl:mx-16"
      >
        <span className="font-display text-[26px] font-light leading-none text-stone-50 sm:text-[34px]">
          Ready to find the hand behind your space?
        </span>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-stone-50/25 text-stone-50 transition-colors duration-500 group-hover:border-clay-light group-hover:bg-clay group-hover:text-stone-50">
          <ArrowUpRight size={19} strokeWidth={1.4} aria-hidden="true" />
        </span>
      </Link>

      <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden">
        <p className="translate-y-[22%] whitespace-nowrap text-center font-display text-[19.5vw] font-semibold leading-[0.78] tracking-[-0.055em] text-stone-50/[0.045]">
          VASTU &amp; FORM
        </p>
      </div>
    </footer>
  );
}
