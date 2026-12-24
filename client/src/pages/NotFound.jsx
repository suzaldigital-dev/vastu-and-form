import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Compass, PenLine } from 'lucide-react';
import SmartImage from '../components/SmartImage';
import { useApp } from '../context/AppContext';
import { ROLE_HOME } from '../lib/constants';

const IMAGE =
  'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=80';

export default function NotFound() {
  const { user } = useApp();

  return (
    <section className="bg-stone">
      <div className="shell grid min-h-[calc(100vh-96px)] items-stretch gap-0 lg:grid-cols-12">
        <div className="flex flex-col justify-center py-14 lg:col-span-7 lg:pr-14">
          <p className="eyebrow flex items-center gap-4 text-clay">
            <span className="h-px w-9 bg-clay" aria-hidden="true" />
            Error 404 · Page not in this issue
          </p>
          <p className="mt-7 font-display text-[clamp(6.5rem,16vw,12rem)] font-medium leading-[0.78] tracking-[-0.05em] text-ink">
            4<span className="font-light italic text-clay">0</span>4
          </p>
          <h1 className="display-section mt-8 max-w-2xl text-[clamp(2.4rem,4.6vw,4.4rem)] text-ink">
            This page has been <span className="font-light italic text-clay">redrawn.</span>
          </h1>
          <p className="mt-5 max-w-lg font-sans text-[14px] leading-[1.85] text-ink-muted">
            The address you followed does not exist — it may have been moved, renamed or removed from the directory.
            The current issue is still open.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/" className="btn btn-primary">
              <span className="relative z-10">Back to the cover</span>
              <ArrowLeft size={15} className="relative z-10" aria-hidden="true" />
            </Link>
            <Link to="/designers" className="btn btn-outline">
              <span className="relative z-10">Browse studios</span>
              <Compass size={15} className="relative z-10" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 border-t border-line pt-6">
            {user ? (
              <Link
                to={ROLE_HOME[user.role] || '/'}
                className="editorial-link font-sans text-[10.5px] font-semibold uppercase tracking-editorial text-ink"
              >
                Open your dashboard
                <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
              </Link>
            ) : (
              <Link
                to="/auth"
                className="editorial-link font-sans text-[10.5px] font-semibold uppercase tracking-editorial text-ink"
              >
                Sign in to your desk
                <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
              </Link>
            )}
            <Link
              to="/inquiry"
              className="editorial-link font-sans text-[10.5px] font-semibold uppercase tracking-editorial text-ink"
            >
              <PenLine size={13} strokeWidth={1.6} aria-hidden="true" />
              Start a project brief
            </Link>
          </div>
        </div>

        <div className="relative hidden overflow-hidden bg-ink lg:col-span-5 lg:block">
          <SmartImage
            src={IMAGE}
            alt="A quiet architectural corridor with repetitive concrete fins and long shadows"
            className="absolute inset-0 h-full w-full object-cover opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-ink/20" />
          <div className="absolute inset-x-8 bottom-10 text-stone-50">
            <p className="font-sans text-[9px] font-semibold uppercase tracking-wide2 text-clay-light">
              Vastu &amp; Form — Issue 04
            </p>
            <p className="mt-3 max-w-xs font-display text-[28px] font-light leading-[1.12]">
              Good architecture begins with a clear plan. So does finding your way back.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
