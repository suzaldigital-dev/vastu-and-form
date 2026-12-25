import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Toaster from './components/Toaster';
import LoadingScreen from './components/LoadingScreen';
import { useApp } from './context/AppContext';
import { EASE_EDITORIAL } from './lib/constants';
import Home from './pages/Home';
import Auth from './pages/Auth';
import Directory from './pages/Directory';
import DesignerProfile from './pages/DesignerProfile';
import Inquiry from './pages/Inquiry';
import ClientDashboard from './pages/ClientDashboard';
import DesignerDashboard from './pages/DesignerDashboard';
import AdminPanel from './pages/AdminPanel';
import NotFound from './pages/NotFound';

function PageTransition({ children }) {
  return (
    <motion.main
      id="main-content"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
    >
      {children}
    </motion.main>
  );
}

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const timer = setTimeout(() => {
        const element = document.getElementById(id);
        if (element) {
          const top = element.getBoundingClientRect().top + window.scrollY - 96;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      }, 140);
      return () => clearTimeout(timer);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    return undefined;
  }, [pathname, hash]);

  return null;
}

function AnimatedRoutes() {
  const location = useLocation();

  // Each page fades and rises in on mount. We intentionally avoid an exit-phase
  // AnimatePresence here: auth redirects can unmount the outgoing page mid-render,
  // which can leave a "wait" transition stranded on an invisible page.
  return (
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <PageTransition>
              <Home />
            </PageTransition>
          }
        />
        <Route
          path="/auth"
          element={
            <PageTransition>
              <Auth />
            </PageTransition>
          }
        />
        <Route
          path="/designers"
          element={
            <PageTransition>
              <Directory />
            </PageTransition>
          }
        />
        <Route
          path="/designers/:designerId"
          element={
            <PageTransition>
              <DesignerProfile />
            </PageTransition>
          }
        />
        <Route
          path="/inquiry"
          element={
            <ProtectedRoute roles={['client']}>
              <PageTransition>
                <Inquiry />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/client-dashboard"
          element={
            <ProtectedRoute roles={['client']}>
              <PageTransition>
                <ClientDashboard />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/designer-dashboard"
          element={
            <ProtectedRoute roles={['mediator']}>
              <PageTransition>
                <DesignerDashboard />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <PageTransition>
                <AdminPanel />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="*"
          element={
            <PageTransition>
              <NotFound />
            </PageTransition>
          }
        />
      </Routes>
  );
}

export default function App() {
  const { ready, db, syncError, retrySync } = useApp();

  if (!ready || !db) return <LoadingScreen />;

  return (
    <div className="flex min-h-screen flex-col bg-stone">
      {syncError && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b border-clay/40 bg-clay-wash px-4 py-3 font-sans text-[12px] leading-relaxed text-clay-deep"
          role="alert"
        >
          <span>Portal data could not be refreshed. Showing the last snapshot.</span>
          <button type="button" onClick={retrySync} className="border border-clay/40 bg-stone px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-editorial">
            Retry sync
          </button>
        </div>
      )}
      <a
        href="#main-content"
        className="sr-only z-[10001] bg-ink px-4 py-3 font-sans text-xs uppercase tracking-editorial text-stone-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <ScrollManager />
      <Navbar />
      <div aria-hidden="true" className="h-16 shrink-0 md:h-24" />
      <div className="flex flex-1 flex-col">
        <AnimatedRoutes />
      </div>
      <Footer />
      <Toaster />
    </div>
  );
}
