import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  IndianRupee,
  Loader2,
  MapPin,
  PenLine,
  Ruler,
  Send,
  ShieldCheck,
} from 'lucide-react';
import SmartImage from '../components/SmartImage';
import Reveal from '../components/Reveal';
import { useApp } from '../context/AppContext';
import {
  CITIES,
  EASE_EDITORIAL,
  PROJECT_TYPES,
  TIMELINES,
} from '../lib/constants';
import { formatBudgetRange } from '../lib/format';
import { validateBriefPayload } from '../lib/validators';

const STEPS = [
  {
    icon: PenLine,
    title: 'One proper brief',
    body: 'Tell the studio about the site, the area, your budget in lakhs and when you would like to begin.',
  },
  {
    icon: Send,
    title: 'A direct line, not a lead',
    body: 'Your brief goes only to the studio you chose. No brokers, no bidding, no reselling of your details.',
  },
  {
    icon: CheckCircle2,
    title: 'Every reply on one thread',
    body: 'Follow the conversation, status changes and next steps from your client dashboard.',
  },
];

function StudioPicker({ designers, onPick, pickedId }) {
  return (
    <div>
      <p className="eyebrow text-clay">Step 01 · Choose a studio</p>
      <h2 className="mt-4 font-display text-[38px] font-semibold leading-[0.98] tracking-[-0.025em] text-ink sm:text-[46px]">
        Who would you like to <span className="font-light italic text-clay">write to?</span>
      </h2>
      <p className="mt-3 max-w-xl font-sans text-[13.5px] leading-[1.8] text-ink-muted">
        A brief goes to one studio at a time. Pick the practice whose work you have actually looked at — you can
        send another brief to a different studio whenever you like.
      </p>

      {designers.length === 0 && (
        <div className="mt-8 border border-dashed border-stone-300 bg-stone-50 px-5 py-8 sm:px-7">
          <p className="font-display text-[28px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">
            No studios are listed yet.
          </p>
          <p className="mt-3 max-w-lg font-sans text-[13px] leading-[1.8] text-ink-muted">
            Studios and mediators are onboarded by hand. As soon as the first practice is verified, it will appear
            here and you can send a brief straight from this page.
          </p>
          <Link to="/designers" className="btn btn-outline btn-sm mt-6">
            <span className="relative z-10">Back to the directory</span>
            <ArrowUpRight size={14} className="relative z-10" aria-hidden="true" />
          </Link>
        </div>
      )}

      <div className={`mt-8 grid gap-px border border-line bg-line ${designers.length === 0 ? 'hidden' : ''}`}>
        {designers.map((designer, index) => {
          const selected = pickedId === designer.id;
          return (
            <button
              key={designer.id}
              type="button"
              onClick={() => onPick(designer.id)}
              aria-pressed={selected}
              className={`group flex items-center gap-4 px-4 py-4 text-left transition-colors duration-300 sm:gap-6 sm:px-6 ${
                selected ? 'bg-ink text-stone-50' : 'bg-stone-50 hover:bg-stone'
              }`}
            >
              <span className="relative hidden h-16 w-24 shrink-0 overflow-hidden bg-stone-200 sm:block">
                <SmartImage src={designer.coverImage} alt="" className="h-full w-full object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block font-sans text-[9px] font-semibold uppercase tracking-editorial ${
                    selected ? 'text-clay-light' : 'text-clay'
                  }`}
                >
                  {designer.city} · {designer.expertise}
                </span>
                <span className="mt-1.5 block truncate font-display text-[26px] font-semibold leading-none tracking-[-0.02em]">
                  {designer.studio}
                </span>
                <span
                  className={`mt-1.5 block truncate font-sans text-[11.5px] ${
                    selected ? 'text-stone-50/60' : 'text-ink-muted'
                  }`}
                >
                  {designer.name} · Projects from {formatBudgetRange(designer.budgetMin, designer.budgetMax)}
                </span>
              </span>
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center border transition-colors duration-300 ${
                  selected
                    ? 'border-clay bg-clay text-stone-50'
                    : 'border-line text-ink transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-stone-50'
                }`}
              >
                <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Inquiry() {
  const { db, user, addInquiry, notify } = useApp();
  const { designers } = db;
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const designerId = searchParams.get('designer') || '';
  const selectedDesigner = designers.find((item) => item.id === designerId) || null;

  const [form, setForm] = useState({
    projectType: '',
    city: user?.city || '',
    area: '',
    budget: '',
    timeline: '',
    requirements: '',
    clientName: user?.name || '',
    clientEmail: user?.email || '',
    clientPhone: user?.phone || '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // Keep contact fields in step with the signed-in account if it changes.
  useEffect(() => {
    setForm((previous) => ({
      ...previous,
      clientName: previous.clientName || user?.name || '',
      clientEmail: previous.clientEmail || user?.email || '',
      clientPhone: previous.clientPhone || user?.phone || '',
      city: previous.city || user?.city || '',
    }));
  }, [user?.id, user?.name, user?.email, user?.phone, user?.city]);

  const suggestedBudget = useMemo(() => {
    if (!selectedDesigner) return '';
    return `${selectedDesigner.budgetMin}–${selectedDesigner.budgetMax} L is the studio's usual range.`;
  }, [selectedDesigner]);

  function pickStudio(id) {
    const next = new URLSearchParams(searchParams);
    next.set('designer', id);
    setSearchParams(next);
    setErrors({});
    setFormError('');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function changeStudio() {
    const next = new URLSearchParams(searchParams);
    next.delete('designer');
    setSearchParams(next);
    setErrors({});
    setFormError('');
  }

  function updateField(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
    setFormError('');
    if (errors[field]) {
      setErrors((previous) => ({ ...previous, [field]: '' }));
    }
  }

  function validateField(field) {
    const payload = { ...form, designerId };
    const all = validateBriefPayload(payload);
    return all[field] || '';
  }

  function handleBlur(field) {
    const message = validateField(field);
    setErrors((previous) => ({ ...previous, [field]: message }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    if (!selectedDesigner) {
      setFormError('Choose a studio before sending your brief.');
      return;
    }
    const payload = { ...form, designerId: selectedDesigner.id };
    const nextErrors = validateBriefPayload(payload);
    setErrors(nextErrors);
    const firstInvalid = Object.keys(nextErrors).find((field) => nextErrors[field]);
    if (firstInvalid) {
      document.getElementById(`brief-${firstInvalid}`)?.focus();
      return;
    }

    setBusy(true);
    try {
      const inquiry = await addInquiry(payload);
      notify(`Your brief has been sent to ${selectedDesigner.studio}.`);
      navigate(`/client-dashboard?inquiry=${encodeURIComponent(inquiry.id)}`);
    } catch (error) {
      if (error.fields) setErrors(error.fields);
      setFormError(error.message || 'The brief could not be sent. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="border-b border-line bg-stone pb-10 pt-9 sm:pb-12 sm:pt-12">
        <div className="shell">
          <Link
            to="/designers"
            className="editorial-link font-sans text-[10px] font-semibold uppercase tracking-editorial text-ink-muted"
          >
            <ArrowLeft size={13} strokeWidth={1.6} aria-hidden="true" />
            Back to the directory
          </Link>
          <div className="mt-7 grid gap-8 lg:grid-cols-12 lg:items-end">
            <Reveal className="lg:col-span-8">
              <p className="eyebrow flex items-center gap-4 text-clay">
                <span className="h-px w-9 bg-clay" aria-hidden="true" />
                Project brief
              </p>
              <h1 className="display-section mt-6 max-w-4xl text-[clamp(3rem,6.4vw,6.4rem)] text-ink">
                Tell the studio what you <span className="font-light italic text-clay">have in mind.</span>
              </h1>
            </Reveal>
            <Reveal delay={0.1} className="lg:col-span-4 lg:pb-2">
              <p className="max-w-sm font-sans text-[13.5px] leading-[1.85] text-ink-muted lg:ml-auto">
                A good brief is specific about the site, the budget and the life the space needs to hold. It takes
                about four minutes and goes straight to the practice.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="bg-stone pb-20 pt-10 sm:pb-24 sm:pt-14">
        <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Form / picker */}
          <div className="min-w-0 lg:col-span-7 xl:col-span-8">
            {!selectedDesigner ? (
              <StudioPicker designers={designers} onPick={pickStudio} pickedId={designerId} />
            ) : (
              <motion.div
                key={selectedDesigner.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="eyebrow text-clay">Step 02 · Write your brief</p>
                    <h2 className="mt-4 font-display text-[38px] font-semibold leading-[0.98] tracking-[-0.025em] text-ink sm:text-[46px]">
                      A brief for <span className="font-light italic text-clay">{selectedDesigner.studio}</span>
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={changeStudio}
                    className="editorial-link mt-2 font-sans text-[10px] font-semibold uppercase tracking-editorial text-ink-muted"
                  >
                    Change studio
                  </button>
                </div>

                <form onSubmit={handleSubmit} noValidate className="mt-8">
                  {/* Project */}
                  <fieldset className="border border-line bg-stone-50">
                    <legend className="sr-only">The project</legend>
                    <div className="flex items-center gap-3 border-b border-line px-5 py-4 sm:px-7">
                      <span className="flex h-9 w-9 items-center justify-center border border-line text-clay">
                        <Building2 size={16} strokeWidth={1.5} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-display text-[23px] font-semibold leading-none text-ink">
                          The project
                        </p>
                        <p className="mt-1 font-sans text-[10.5px] text-ink-muted">
                          What are we designing, where and at what scale?
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-x-6 gap-y-5 p-5 sm:grid-cols-2 sm:p-7">
                      <div className="sm:col-span-2">
                        <label htmlFor="brief-projectType" className="field-label">
                          Project type
                        </label>
                        <select
                          id="brief-projectType"
                          className="field"
                          value={form.projectType}
                          onChange={(event) => updateField('projectType', event.target.value)}
                          onBlur={() => handleBlur('projectType')}
                          aria-invalid={Boolean(errors.projectType)}
                          aria-describedby={errors.projectType ? 'brief-projectType-error' : undefined}
                        >
                          <option value="">Select a project type</option>
                          {PROJECT_TYPES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                        {errors.projectType && (
                          <p id="brief-projectType-error" className="field-error" role="alert">
                            {errors.projectType}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="brief-city" className="field-label">
                          Project city / locality
                        </label>
                        <input
                          id="brief-city"
                          type="text"
                          list="brief-city-options"
                          className="field"
                          placeholder="e.g. Bandra West, Mumbai"
                          maxLength={60}
                          autoComplete="off"
                          value={form.city}
                          onChange={(event) => updateField('city', event.target.value)}
                          onBlur={() => handleBlur('city')}
                          aria-invalid={Boolean(errors.city)}
                          aria-describedby={errors.city ? 'brief-city-error' : undefined}
                        />
                        <datalist id="brief-city-options">
                          {CITIES.map((city) => (
                            <option key={city} value={city} />
                          ))}
                        </datalist>
                        {errors.city && (
                          <p id="brief-city-error" className="field-error" role="alert">
                            {errors.city}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="brief-area" className="field-label">
                          Approximate area (sq.ft.)
                        </label>
                        <input
                          id="brief-area"
                          type="number"
                          inputMode="numeric"
                          min="100"
                          max="1000000"
                          step="1"
                          className="field"
                          placeholder="e.g. 1800"
                          value={form.area}
                          onChange={(event) => updateField('area', event.target.value)}
                          onBlur={() => handleBlur('area')}
                          aria-invalid={Boolean(errors.area)}
                          aria-describedby={errors.area ? 'brief-area-error' : 'brief-area-hint'}
                        />
                        {errors.area ? (
                          <p id="brief-area-error" className="field-error" role="alert">
                            {errors.area}
                          </p>
                        ) : (
                          <p id="brief-area-hint" className="field-hint">
                            Carpet area or built-up area — just say which in the brief.
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="brief-budget" className="field-label">
                          Budget (₹ Lakhs)
                        </label>
                        <div className="relative">
                          <IndianRupee
                            size={15}
                            strokeWidth={1.6}
                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
                            aria-hidden="true"
                          />
                          <input
                            id="brief-budget"
                            type="number"
                            inputMode="decimal"
                            min="1"
                            max="5000"
                            step="0.5"
                            className="field pl-10"
                            placeholder="e.g. 45"
                            value={form.budget}
                            onChange={(event) => updateField('budget', event.target.value)}
                            onBlur={() => handleBlur('budget')}
                            aria-invalid={Boolean(errors.budget)}
                            aria-describedby={errors.budget ? 'brief-budget-error' : 'brief-budget-hint'}
                          />
                        </div>
                        {errors.budget ? (
                          <p id="brief-budget-error" className="field-error" role="alert">
                            {errors.budget}
                          </p>
                        ) : (
                          <p id="brief-budget-hint" className="field-hint">
                            {suggestedBudget || 'Design and execution budget, in lakhs.'}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="brief-timeline" className="field-label">
                          When would you like to start?
                        </label>
                        <select
                          id="brief-timeline"
                          className="field"
                          value={form.timeline}
                          onChange={(event) => updateField('timeline', event.target.value)}
                          onBlur={() => handleBlur('timeline')}
                          aria-invalid={Boolean(errors.timeline)}
                          aria-describedby={errors.timeline ? 'brief-timeline-error' : undefined}
                        >
                          <option value="">Select a timeline</option>
                          {TIMELINES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                        {errors.timeline && (
                          <p id="brief-timeline-error" className="field-error" role="alert">
                            {errors.timeline}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="brief-requirements" className="field-label">
                          Your brief
                        </label>
                        <textarea
                          id="brief-requirements"
                          rows={7}
                          maxLength={1200}
                          className="field"
                          placeholder="Describe the site, who lives or works there, the rooms and rituals that matter, the materials you love (or want to avoid), and anything the studio should know before replying."
                          value={form.requirements}
                          onChange={(event) => updateField('requirements', event.target.value)}
                          onBlur={() => handleBlur('requirements')}
                          aria-invalid={Boolean(errors.requirements)}
                          aria-describedby={errors.requirements ? 'brief-requirements-error' : 'brief-requirements-hint'}
                        />
                        <div className="mt-2 flex items-start justify-between gap-4">
                          {errors.requirements ? (
                            <p id="brief-requirements-error" className="field-error !mt-0" role="alert">
                              {errors.requirements}
                            </p>
                          ) : (
                            <p id="brief-requirements-hint" className="field-hint !mt-0">
                              Minimum 30 characters. Plain text only — HTML is stripped.
                            </p>
                          )}
                          <span className="shrink-0 font-sans text-[10.5px] text-ink-muted">
                            {form.requirements.length}/1200
                          </span>
                        </div>
                      </div>
                    </div>
                  </fieldset>

                  {/* Contact */}
                  <fieldset className="mt-6 border border-line bg-stone-50">
                    <legend className="sr-only">Your contact details</legend>
                    <div className="flex items-center gap-3 border-b border-line px-5 py-4 sm:px-7">
                      <span className="flex h-9 w-9 items-center justify-center border border-line text-clay">
                        <Ruler size={16} strokeWidth={1.5} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-display text-[23px] font-semibold leading-none text-ink">
                          How the studio reaches you
                        </p>
                        <p className="mt-1 font-sans text-[10.5px] text-ink-muted">
                          Shared only with {selectedDesigner.studio} for this brief.
                        </p>
                      </div>
                    </div>
                    <div className="grid gap-x-6 gap-y-5 p-5 sm:grid-cols-2 sm:p-7">
                      <div className="sm:col-span-2">
                        <label htmlFor="brief-clientName" className="field-label">
                          Full name
                        </label>
                        <input
                          id="brief-clientName"
                          type="text"
                          autoComplete="name"
                          className="field"
                          maxLength={60}
                          value={form.clientName}
                          onChange={(event) => updateField('clientName', event.target.value)}
                          onBlur={() => handleBlur('clientName')}
                          aria-invalid={Boolean(errors.clientName)}
                          aria-describedby={errors.clientName ? 'brief-clientName-error' : undefined}
                        />
                        {errors.clientName && (
                          <p id="brief-clientName-error" className="field-error" role="alert">
                            {errors.clientName}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="brief-clientEmail" className="field-label">
                          Email address
                        </label>
                        <input
                          id="brief-clientEmail"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          className="field"
                          maxLength={120}
                          value={form.clientEmail}
                          onChange={(event) => updateField('clientEmail', event.target.value)}
                          onBlur={() => handleBlur('clientEmail')}
                          aria-invalid={Boolean(errors.clientEmail)}
                          aria-describedby={errors.clientEmail ? 'brief-clientEmail-error' : undefined}
                        />
                        {errors.clientEmail && (
                          <p id="brief-clientEmail-error" className="field-error" role="alert">
                            {errors.clientEmail}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="brief-clientPhone" className="field-label">
                          Mobile number
                        </label>
                        <input
                          id="brief-clientPhone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          className="field"
                          maxLength={18}
                          placeholder="+91 98XXX XXXXX"
                          value={form.clientPhone}
                          onChange={(event) => updateField('clientPhone', event.target.value)}
                          onBlur={() => handleBlur('clientPhone')}
                          aria-invalid={Boolean(errors.clientPhone)}
                          aria-describedby={errors.clientPhone ? 'brief-clientPhone-error' : undefined}
                        />
                        {errors.clientPhone && (
                          <p id="brief-clientPhone-error" className="field-error" role="alert">
                            {errors.clientPhone}
                          </p>
                        )}
                      </div>
                    </div>
                  </fieldset>

                  {formError && (
                    <div
                      className="mt-5 flex items-start gap-3 border border-clay/30 bg-clay-wash px-4 py-3.5"
                      role="alert"
                    >
                      <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-clay" aria-hidden="true" />
                      <p className="font-sans text-[12.5px] leading-relaxed text-clay-deep">{formError}</p>
                    </div>
                  )}

                  <div className="mt-6 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-start gap-2 font-sans text-[11px] leading-relaxed text-ink-muted">
                      <ShieldCheck size={14} strokeWidth={1.6} className="mt-0.5 shrink-0 text-clay" aria-hidden="true" />
                      Sending a brief does not commit you to anything. The studio will reply on the same thread.
                    </p>
                    <button type="submit" disabled={busy} className="btn btn-primary shrink-0">
                      <span className="relative z-10">{busy ? 'Sending your brief…' : 'Send project brief'}</span>
                      {busy ? (
                        <Loader2 size={15} className="relative z-10 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send size={14} className="relative z-10" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </div>

          {/* Sidebar */}
          <aside className="min-w-0 lg:col-span-5 xl:col-span-4">
            <div className="lg:sticky lg:top-32">
              {selectedDesigner ? (
                <div className="border border-line bg-stone-50">
                  <div className="relative aspect-[16/10] overflow-hidden bg-stone-200">
                    <SmartImage
                      src={selectedDesigner.coverImage}
                      alt={`Signature work by ${selectedDesigner.studio}`}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
                    <span className="absolute left-4 top-4 border border-stone-50/25 bg-ink/45 px-3 py-2 font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-stone-50 backdrop-blur-sm">
                      Your studio
                    </span>
                    <div className="absolute inset-x-4 bottom-4">
                      <p className="font-sans text-[9px] font-semibold uppercase tracking-editorial text-clay-light">
                        {selectedDesigner.city} · {selectedDesigner.expertise}
                      </p>
                      <p className="mt-1.5 font-display text-[32px] font-medium leading-none text-stone-50">
                        {selectedDesigner.studio}
                      </p>
                    </div>
                  </div>
                  <div className="p-5">
                    <p className="flex items-center gap-2 font-sans text-[12px] text-ink-soft">
                      <MapPin size={13} strokeWidth={1.6} className="text-clay" aria-hidden="true" />
                      {selectedDesigner.city}
                      <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                      {selectedDesigner.experience} years in practice
                    </p>
                    <p className="mt-2 font-sans text-[12px] text-ink-soft">
                      Led by {selectedDesigner.name}
                    </p>
                    <p className="mt-4 border-t border-line pt-4 font-sans text-[12px] leading-relaxed text-ink-muted">
                      Usual project range{' '}
                      <span className="font-medium text-ink">
                        {formatBudgetRange(selectedDesigner.budgetMin, selectedDesigner.budgetMax)}
                      </span>
                      . A budget outside that range is still worth discussing — say so in your brief.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {selectedDesigner.styles.map((style) => (
                        <span key={style} className="chip">
                          {style}
                        </span>
                      ))}
                    </div>
                    <Link
                      to={`/designers/${selectedDesigner.id}`}
                      className="editorial-link mt-5 font-sans text-[10px] font-semibold uppercase tracking-editorial text-ink"
                    >
                      Revisit the portfolio
                      <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="border border-line bg-stone-50 p-6">
                  <p className="eyebrow text-clay">Before you write</p>
                  <p className="mt-4 font-display text-[30px] font-light leading-[1.12] text-ink">
                    The best briefs read like a short letter, not a tender document.
                  </p>
                  <p className="mt-4 font-sans text-[12.5px] leading-[1.8] text-ink-muted">
                    Pick a studio on the left to begin. If you are not sure who fits, browse the directory by city,
                    style or budget first.
                  </p>
                  <Link
                    to="/designers"
                    className="editorial-link mt-5 font-sans text-[10px] font-semibold uppercase tracking-editorial text-ink"
                  >
                    Browse the directory
                    <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                  </Link>
                </div>
              )}

              <div className="mt-6 space-y-5 border border-line bg-stone-50 p-6">
                <p className="eyebrow text-ink-muted">How a brief works</p>
                {STEPS.map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.title} className="flex gap-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-line text-clay">
                        <Icon size={15} strokeWidth={1.5} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-sans text-[12px] font-semibold text-ink">
                          <span className="mr-2 font-display text-[15px] italic text-clay">0{index + 1}</span>
                          {step.title}
                        </p>
                        <p className="mt-1.5 font-sans text-[11.5px] leading-relaxed text-ink-muted">{step.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
