import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import SmartImage from '../components/SmartImage';
import { useApp } from '../context/AppContext';
import {
  CITIES,
  EASE_EDITORIAL,
  MEDIATOR_WHATSAPP_URL,
  ROLE_HOME,
} from '../lib/constants';
import { safeRedirect } from '../lib/security';
import {
  isValidEmail,
  isValidName,
  isValidPhone,
  passwordStrength,
  validatePassword,
} from '../lib/validators';

const AUTH_IMAGE =
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80';

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  city: '',
  password: '',
  confirm: '',
};

function validateField(field, values, mode) {
  const value = values[field] ?? '';
  if (mode === 'login') {
    if (field === 'email') return isValidEmail(value) ? '' : 'Enter a valid email address.';
    if (field === 'password') return value ? '' : 'Enter your password.';
    return '';
  }
  switch (field) {
    case 'name':
      return isValidName(value) ? '' : 'Enter your full name using letters only (2–60 characters).';
    case 'email':
      return isValidEmail(value) ? '' : 'Enter a valid email address.';
    case 'phone':
      return isValidPhone(value) ? '' : 'Enter a valid 10-digit Indian mobile number.';
    case 'city':
      return CITIES.includes(value) ? '' : 'Choose your city.';
    case 'password':
      return validatePassword(value);
    case 'confirm':
      if (!value) return 'Confirm your password.';
      return value === values.password ? '' : 'Passwords do not match.';
    default:
      return '';
  }
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="field-error" role="alert">
      {message}
    </p>
  );
}

export default function Auth() {
  const { user, login, register } = useApp();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');
  const safeTarget = safeRedirect(redirectParam);
  const reason = searchParams.get('reason');

  const [mode, setMode] = useState(searchParams.get('mode') === 'register' ? 'register' : 'login');
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  if (user) {
    return <Navigate to={safeTarget || ROLE_HOME[user.role] || '/'} replace />;
  }

  const isRegister = mode === 'register';
  const strength = passwordStrength(form.password);

  function switchMode(nextMode) {
    setMode(nextMode);
    setErrors({});
    setFormError('');
  }

  function updateField(field, value) {
    const nextValues = { ...form, [field]: value };
    setForm(nextValues);
    setFormError('');

    if (errors[field]) {
      const nextErrors = { ...errors, [field]: validateField(field, nextValues, mode) };
      if (field === 'password' && nextValues.confirm) {
        nextErrors.confirm = validateField('confirm', nextValues, mode);
      }
      setErrors(nextErrors);
    }
  }

  function handleBlur(field) {
    if (!isRegister && field !== 'email' && field !== 'password') return;
    const message = validateField(field, form, mode);
    setErrors((previous) => ({ ...previous, [field]: message }));
  }

  function validateAll() {
    if (!isRegister) {
      return {
        email: validateField('email', form, mode),
        password: validateField('password', form, mode),
      };
    }
    const fields = ['name', 'email', 'phone', 'city', 'password', 'confirm'];
    return fields.reduce((accumulator, field) => {
      accumulator[field] = validateField(field, form, mode);
      return accumulator;
    }, {});
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const nextErrors = validateAll();
    const firstInvalid = Object.keys(nextErrors).find((field) => nextErrors[field]);
    setErrors(nextErrors);
    if (firstInvalid) {
      document.getElementById(`auth-${firstInvalid}`)?.focus();
      return;
    }

    setBusy('form');
    try {
      const result = isRegister
        ? await register({
            name: form.name,
            email: form.email,
            phone: form.phone,
            city: form.city,
            password: form.password,
          })
        : await login({
            email: form.email,
            password: form.password,
          });
      if (!result.ok) setFormError(result.error || 'Something went wrong. Please try again.');
    } catch (error) {
      setFormError(error.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="grid min-h-[calc(100vh-96px)] bg-stone lg:grid-cols-12">
      {/* Architectural photo panel */}
      <div className="relative hidden overflow-hidden bg-ink lg:col-span-5 lg:block">
        <SmartImage
          src={AUTH_IMAGE}
          alt="A softly lit contemporary Indian living room with warm timber, textured plaster and layered seating"
          className="absolute inset-0 h-full w-full object-cover"
          eager
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-ink/25" />
        <div className="absolute inset-y-0 left-0 w-px bg-stone-50/10" />

        <div className="relative flex h-full min-h-[640px] flex-col justify-between p-10 text-stone-50 xl:p-14">
          <div className="flex items-center justify-between">
            <p className="border border-stone-50/25 bg-ink/30 px-3 py-2 font-sans text-[8.5px] font-semibold uppercase tracking-wide2 text-stone-50 backdrop-blur-md">
              Client access
            </p>
            <span className="font-display text-[22px] italic text-stone-50/70">Issue 04</span>
          </div>

          <div className="max-w-md">
            <p className="font-sans text-[9px] font-semibold uppercase tracking-wide2 text-clay-light">
              Vastu &amp; Form — The directory
            </p>
            <p className="mt-6 font-display text-[clamp(2.8rem,4.2vw,4.4rem)] font-medium leading-[0.98] tracking-[-0.03em]">
              The best rooms begin with a <span className="font-light italic text-clay-light">proper conversation.</span>
            </p>
            <p className="mt-6 font-sans text-[13px] leading-[1.85] text-stone-50/65">
              One account keeps your saved studios, project briefs, studio replies and reviews together — from the
              first shortlist to the day the keys change hands.
            </p>
            <div className="mt-8 flex items-center gap-5 border-t border-stone-50/15 pt-5 font-sans text-[10px] uppercase tracking-editorial text-stone-50/50">
              <span>Six cities</span>
              <span className="h-1 w-1 rotate-45 bg-clay-light" aria-hidden="true" />
              <span>Verified credentials</span>
              <span className="h-1 w-1 rotate-45 bg-clay-light" aria-hidden="true" />
              <span>Direct replies</span>
            </div>
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-col justify-center bg-stone lg:col-span-7">
        <div className="mx-auto w-full max-w-[640px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20 xl:px-14">
          <div className="flex items-center gap-4">
            <span className="h-px w-9 bg-clay" aria-hidden="true" />
            <p className="eyebrow text-clay">{isRegister ? 'Create your account' : 'Welcome back'}</p>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <h1 className="display-section text-[clamp(3rem,5vw,4.7rem)] text-ink">
              {isRegister ? (
                <>
                  Create your <span className="font-light italic text-clay">account.</span>
                </>
              ) : (
                <>
                  Sign in to your <span className="font-light italic text-clay">desk.</span>
                </>
              )}
            </h1>
          </div>
          <p className="mt-4 max-w-lg font-sans text-[14px] leading-[1.8] text-ink-muted">
            {isRegister
              ? 'Every new account starts as a client account. Send project briefs, save studios and track every reply in one place.'
              : 'Enter your details to reach your dashboard, saved studios and project conversations.'}
          </p>

          {reason === 'auth' && !isRegister && (
            <div className="mt-6 flex items-start gap-3 border border-line border-l-2 border-l-clay bg-stone-50 px-4 py-3.5">
              <AlertCircle size={16} strokeWidth={1.6} className="mt-0.5 shrink-0 text-clay" aria-hidden="true" />
              <p className="font-sans text-[12.5px] leading-relaxed text-ink-soft">
                Please sign in to continue
                {safeTarget ? (
                  <>
                    {' '}
                    to <span className="font-medium text-ink">{safeTarget}</span>.
                  </>
                ) : (
                  '.'
                )}{' '}
                Your account role decides which areas you can open.
              </p>
            </div>
          )}

          {/* Mode switch */}
          <div className="mt-8 flex items-center gap-8 border-b border-line" role="tablist" aria-label="Authentication mode">
            {[
              { id: 'login', label: 'Sign in' },
              { id: 'register', label: 'Create account' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={mode === item.id}
                onClick={() => switchMode(item.id)}
                className={`relative pb-3 font-sans text-[11px] font-semibold uppercase tracking-editorial transition-colors duration-300 ${
                  mode === item.id ? 'text-ink' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
                {mode === item.id && (
                  <motion.span
                    layoutId="auth-mode-indicator"
                    className="absolute inset-x-0 -bottom-px h-[2px] bg-clay"
                    transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
                  />
                )}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-7">
            <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
              <AnimatePresence initial={false}>
                {isRegister && (
                  <motion.div
                    key="name-field"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
                    className="overflow-hidden sm:col-span-1"
                  >
                    <label htmlFor="auth-name" className="field-label">
                      Full name
                    </label>
                    <input
                      id="auth-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      className="field"
                      placeholder="e.g. Ananya Sharma"
                      value={form.name}
                      onChange={(event) => updateField('name', event.target.value)}
                      onBlur={() => handleBlur('name')}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'auth-name-error' : undefined}
                    />
                    <FieldError id="auth-name-error" message={errors.name} />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className={isRegister ? 'sm:col-span-1' : 'sm:col-span-2'}>
                <label htmlFor="auth-email" className="field-label">
                  Email address
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  className="field"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(event) => updateField('email', event.target.value)}
                  onBlur={() => handleBlur('email')}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'auth-email-error' : undefined}
                />
                <FieldError id="auth-email-error" message={errors.email} />
              </div>

              <AnimatePresence initial={false}>
                {isRegister && (
                  <motion.div
                    key="register-extra"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
                    className="overflow-hidden sm:col-span-2"
                  >
                    <div className="grid gap-x-5 gap-y-5 pt-0 sm:grid-cols-2">
                      <div>
                        <label htmlFor="auth-phone" className="field-label">
                          Mobile number
                        </label>
                        <input
                          id="auth-phone"
                          name="phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          className="field"
                          placeholder="+91 98XXX XXXXX"
                          value={form.phone}
                          onChange={(event) => updateField('phone', event.target.value)}
                          onBlur={() => handleBlur('phone')}
                          aria-invalid={Boolean(errors.phone)}
                          aria-describedby={errors.phone ? 'auth-phone-error' : undefined}
                        />
                        <FieldError id="auth-phone-error" message={errors.phone} />
                      </div>
                      <div>
                        <label htmlFor="auth-city" className="field-label">
                          Base city
                        </label>
                        <select
                          id="auth-city"
                          name="city"
                          className="field"
                          value={form.city}
                          onChange={(event) => updateField('city', event.target.value)}
                          onBlur={() => handleBlur('city')}
                          aria-invalid={Boolean(errors.city)}
                          aria-describedby={errors.city ? 'auth-city-error' : undefined}
                        >
                          <option value="">Select your city</option>
                          {CITIES.map((city) => (
                            <option key={city} value={city}>
                              {city}
                            </option>
                          ))}
                        </select>
                        <FieldError id="auth-city-error" message={errors.city} />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className={isRegister ? 'sm:col-span-1' : 'sm:col-span-2'}>
                <label htmlFor="auth-password" className="field-label">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    className="field pr-12"
                    placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'}
                    value={form.password}
                    onChange={(event) => updateField('password', event.target.value)}
                    onBlur={() => handleBlur('password')}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'auth-password-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-ink-muted transition-colors hover:text-ink"
                  >
                    {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                  </button>
                </div>
                <FieldError id="auth-password-error" message={errors.password} />
              </div>

              {isRegister && (
                <div className="sm:col-span-1">
                  <label htmlFor="auth-confirm" className="field-label">
                    Confirm password
                  </label>
                  <input
                    id="auth-confirm"
                    name="confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="field"
                    placeholder="Repeat your password"
                    value={form.confirm}
                    onChange={(event) => updateField('confirm', event.target.value)}
                    onBlur={() => handleBlur('confirm')}
                    aria-invalid={Boolean(errors.confirm)}
                    aria-describedby={errors.confirm ? 'auth-confirm-error' : undefined}
                  />
                  <FieldError id="auth-confirm-error" message={errors.confirm} />
                </div>
              )}
            </div>

            {isRegister && (
              <div className="mt-5 border border-line bg-stone-50 p-4">
                <div className="flex items-center justify-between gap-4">
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-editorial text-ink-muted">
                    Password strength
                  </p>
                  <span
                    className={`font-sans text-[10px] font-semibold uppercase tracking-editorial ${
                      strength.score >= 4 ? 'text-forest' : strength.score >= 3 ? 'text-clay' : 'text-clay-deep'
                    }`}
                  >
                    {strength.label}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((bar) => (
                    <motion.span
                      key={bar}
                      className="h-1 origin-left"
                      initial={false}
                      animate={{
                        backgroundColor:
                          bar <= strength.score
                            ? strength.score >= 4
                              ? '#33413A'
                              : strength.score === 3
                                ? '#C9856C'
                                : '#A65E46'
                            : '#E5E0D8',
                      }}
                      transition={{ duration: 0.35 }}
                    />
                  ))}
                </div>
                <ul className="mt-3.5 grid gap-x-5 gap-y-1.5 sm:grid-cols-2">
                  {strength.checks.map((check) => (
                    <li
                      key={check.label}
                      className={`flex items-center gap-2 font-sans text-[11px] ${
                        check.pass ? 'text-forest' : 'text-ink-muted'
                      }`}
                    >
                      <span
                        className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
                          check.pass ? 'border-forest bg-forest text-stone-50' : 'border-stone-300'
                        }`}
                        aria-hidden="true"
                      >
                        {check.pass && <Check size={9} strokeWidth={3} />}
                      </span>
                      {check.label}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {formError && (
              <div
                className="mt-5 flex items-start gap-3 border border-clay/30 bg-clay-wash px-4 py-3.5"
                role="alert"
              >
                <AlertCircle size={16} strokeWidth={1.6} className="mt-0.5 shrink-0 text-clay-deep" aria-hidden="true" />
                <p className="font-sans text-[12.5px] leading-relaxed text-clay-deep">{formError}</p>
              </div>
            )}

            <button type="submit" disabled={Boolean(busy)} className="btn btn-primary mt-6 w-full">
              <span className="relative z-10">
                {busy === 'form'
                  ? isRegister
                    ? 'Creating your account…'
                    : 'Signing you in…'
                  : isRegister
                    ? 'Create my client account'
                    : 'Sign in'}
              </span>
              {busy === 'form' ? (
                <Loader2 size={15} className="relative z-10 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowUpRight size={15} className="relative z-10" aria-hidden="true" />
              )}
            </button>

            <p className="mt-3.5 flex items-start gap-2 font-sans text-[11px] leading-relaxed text-ink-muted">
              <ShieldCheck size={13} strokeWidth={1.6} className="mt-0.5 shrink-0 text-clay" aria-hidden="true" />
              Passwords are handled securely by Supabase Auth and never stored in this app. Accounts, listings and
              inquiries sync across your devices in real time.
            </p>
          </form>

          {/* Mediator WhatsApp CTA */}
          <div className="mt-8 border border-line bg-stone-50 p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center border border-forest/25 bg-[#E9EFEA] text-forest"
                  aria-hidden="true"
                >
                  <MessageCircle size={18} strokeWidth={1.6} />
                </span>
                <div>
                  <p className="font-display text-[24px] font-medium leading-[1.08] tracking-[-0.015em] text-ink">
                    Wanna sign in as a Mediator and sell properties?
                  </p>
                  <p className="mt-1.5 max-w-md font-sans text-[11.5px] leading-relaxed text-ink-muted">
                    Create a client account above, then message us on WhatsApp. Our team reviews every request by
                    hand and upgrades your account to a mediator so you can list properties and reply to clients.
                  </p>
                </div>
              </div>
              <a
                href={MEDIATOR_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm shrink-0 self-start sm:self-auto"
              >
                <span className="relative z-10">Connect on WhatsApp</span>
                <MessageCircle size={14} strokeWidth={1.6} className="relative z-10" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
