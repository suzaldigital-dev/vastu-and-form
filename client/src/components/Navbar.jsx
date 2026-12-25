import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, LogOut, Menu, Search, X } from 'lucide-react';
import Logo from './Logo';
import { useApp } from '../context/AppContext';
import { ROLE_HOME, ROLE_LABELS } from '../lib/constants';
import { initials } from '../lib/format';

const navLinks = [
  { label: 'Studios', to: '/designers' },
  { label: 'The Standard', to: '/#standard' },
  { label: 'Design Styles', to: '/#styles' },
  { label: 'How It Works', to: '/#process' },
];

function dashboardLabel(role) {
  if (role === 'admin') return 'Command panel';
  if (role === 'mediator') return 'Mediator desk';
  return 'My dashboard';
}

export default function Navbar() {
  const { user, logout, unreadInquiryIds } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';
  const solid = scrolled || !isHome;

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 24);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKey(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    const query = searchQuery.trim();
    setMenuOpen(false);
    navigate(query ? `/designers?q=${encodeURIComponent(query)}` : '/designers');
  }

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate('/');
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[70]">
        {/* Editorial issue strip */}
        <div className="hidden h-7 items-center justify-between bg-ink px-6 text-stone-100 md:flex lg:px-12 xl:px-16">
          <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-stone-50/70">
            Issue 04 — The Indian Home Edit
          </p>
          <p className="hidden font-sans text-[8.5px] font-medium uppercase tracking-editorial text-stone-50/55 lg:block">
            Delhi NCR · Mumbai · Bengaluru · Jaipur · Chandigarh · Pune
          </p>
          <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-stone-50/70">
            Est. 2026
          </p>
        </div>

        <div
          className={`border-b bg-stone-50/92 backdrop-blur-md transition-colors duration-500 ${
            solid ? 'border-line' : 'border-transparent'
          }`}
        >
          <div className="shell flex h-16 items-center justify-between gap-6 md:h-[68px]">
            <Logo onClick={() => setMenuOpen(false)} />

            <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
              <Link
                to="/"
                className="editorial-link font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft transition-colors hover:text-ink"
                data-active={location.pathname === '/'}
              >
                Home
              </Link>
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/designers'}
                  className="editorial-link font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft transition-colors hover:text-ink"
                  data-active={location.pathname === '/designers' && link.to === '/designers'}
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              <form
                onSubmit={handleSearchSubmit}
                className="hidden h-9 w-40 items-center gap-2 border border-line bg-stone px-3 md:flex"
                role="search"
              >
                <Search size={13} strokeWidth={1.6} className="shrink-0 text-ink-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search studios"
                  aria-label="Search studios"
                  className="w-full bg-transparent text-[11px] text-ink outline-none placeholder:text-ink-muted"
                />
              </form>
              {user ? (
                <div className="hidden items-center gap-3 lg:flex">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center border border-line bg-stone font-display text-base font-semibold text-clay-deep">
                      {initials(user.name)}
                    </span>
                    <span className="hidden flex-col leading-none xl:flex">
                      <span className="max-w-[150px] truncate font-display text-[19px] font-semibold text-ink">
                        {user.name}
                      </span>
                      <span className="mt-1 font-sans text-[8px] font-semibold uppercase tracking-editorial text-clay">
                        {ROLE_LABELS[user.role]} · Member
                      </span>
                    </span>
                  </div>
                  <Link to={ROLE_HOME[user.role]} className="btn btn-outline btn-sm">
                    <span className="relative z-10">{dashboardLabel(user.role)}</span>
                    <ArrowUpRight size={14} className="relative z-10" aria-hidden="true" />
                  </Link>
                  {unreadInquiryIds.size > 0 && (
                    <span
                      className="hidden h-[38px] min-w-[38px] items-center justify-center border border-line bg-stone px-1 font-sans text-[10px] font-semibold text-clay"
                      title={`${unreadInquiryIds.size} unread ${unreadInquiryIds.size === 1 ? 'inquiry' : 'inquiries'}`}
                      aria-label={`${unreadInquiryIds.size} unread inquiries`}
                    >
                      {unreadInquiryIds.size}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    title="Sign out"
                    className="flex h-[38px] w-[38px] items-center justify-center border border-line text-ink-soft transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-stone-50"
                  >
                    <LogOut size={15} strokeWidth={1.6} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="hidden items-center gap-6 lg:flex">
                  <Link
                    to="/auth"
                    className="editorial-link font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft transition-colors hover:text-ink"
                  >
                    Sign in
                  </Link>
                  <Link to="/designers" className="btn btn-primary btn-sm">
                    <span className="relative z-10">Find a studio</span>
                    <ArrowUpRight size={14} className="relative z-10" aria-hidden="true" />
                  </Link>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                className="flex h-10 w-10 items-center justify-center border border-line text-ink transition-colors hover:border-ink lg:hidden"
              >
                <Menu size={19} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-[80] cursor-default bg-ink/65 backdrop-blur-[2px] lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            />
            <motion.aside
              className="fixed inset-y-0 right-0 z-[90] flex w-[88%] max-w-sm flex-col overflow-y-auto border-l border-line bg-stone-50 lg:hidden"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Mobile navigation"
            >
              <div className="flex items-center justify-between border-b border-line px-6 py-5">
                <Logo compact onClick={() => setMenuOpen(false)} />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="flex h-10 w-10 items-center justify-center border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-stone-50"
                >
                  <X size={18} strokeWidth={1.5} />
                </button>
              </div>

              <nav aria-label="Mobile" className="flex flex-col px-6 pt-3">
                <Link
                  to="/"
                  className="border-b border-line py-4 font-display text-[36px] leading-none text-ink transition-colors hover:text-clay"
                >
                  Home
                </Link>
                {navLinks.map((link, index) => (
                  <motion.div
                    key={link.to}
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.08 + index * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Link
                      to={link.to}
                      className="flex items-baseline justify-between border-b border-line py-4 font-display text-[36px] leading-none text-ink transition-colors hover:text-clay"
                    >
                      {link.label}
                      <span className="font-sans text-[10px] tracking-editorial text-stone-400">
                        0{index + 1}
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </nav>

              <div className="mt-auto border-t border-line px-6 py-7">
                {user ? (
                  <div>
                    <p className="eyebrow text-clay">{ROLE_LABELS[user.role]} · Signed in</p>
                    <p className="mt-2 font-display text-[28px] leading-none text-ink">{user.name}</p>
                    <p className="mt-1.5 break-all font-sans text-xs text-ink-muted">{user.email}</p>
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <Link to={ROLE_HOME[user.role]} className="btn btn-primary btn-sm">
                        <span className="relative z-10">{dashboardLabel(user.role)}</span>
                      </Link>
                      <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm">
                        <LogOut size={14} className="relative z-10" aria-hidden="true" />
                        <span className="relative z-10">Sign out</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Link to="/designers" className="btn btn-primary w-full">
                      <span className="relative z-10">Find a studio</span>
                      <ArrowUpRight size={14} className="relative z-10" aria-hidden="true" />
                    </Link>
                    <Link to="/auth" className="btn btn-outline w-full">
                      <span className="relative z-10">Sign in or create account</span>
                    </Link>
                  </div>
                )}
                <p className="mt-6 font-sans text-[10px] uppercase tracking-editorial text-stone-400">
                  Vastu &amp; Form · Issue 04
                </p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
