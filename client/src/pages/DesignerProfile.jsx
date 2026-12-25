import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  Building2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Layers,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  Users,
  CalendarClock,
} from 'lucide-react';
import SmartImage from '../components/SmartImage';
import Modal from '../components/Modal';
import RatingStars, { StarPicker } from '../components/RatingStars';
import ReportModal from '../components/ReportModal';
import DesignerCard from '../components/DesignerCard';
import Reveal from '../components/Reveal';
import EmptyState from '../components/EmptyState';
import { useApp } from '../context/AppContext';
import { EASE_EDITORIAL, CONSULTATION_MODES, CONSULTATION_SLOTS } from '../lib/constants';
import { usePageMeta } from '../lib/usePageMeta';
import {
  formatArea,
  formatBudgetRange,
  formatDate,
  getRatingSummary,
  initials,
  truncate,
} from '../lib/format';

function ProjectLightbox({ project, projects, onClose, onSelectProject, onReport }) {
  const [imageIndex, setImageIndex] = useState(0);
  const images = project ? [project.image, ...(project.gallery || [])].filter(Boolean) : [];
  const projectIndex = project ? projects.findIndex((item) => item.id === project.id) : -1;
  const previousProject = projectIndex > 0 ? projects[projectIndex - 1] : null;
  const nextProject = projectIndex >= 0 && projectIndex < projects.length - 1 ? projects[projectIndex + 1] : null;

  useEffect(() => {
    setImageIndex(0);
  }, [project?.id]);

  if (!project) return null;
  const safeIndex = Math.min(imageIndex, Math.max(images.length - 1, 0));

  function stepImage(direction) {
    if (images.length < 2) return;
    setImageIndex((safeIndex + direction + images.length) % images.length);
  }

  return (
    <Modal open={Boolean(project)} onClose={onClose} labelledBy="project-lightbox-title" size="max-w-6xl" panelClassName="overflow-x-hidden">
      <div className="grid lg:grid-cols-12">
        {/* Gallery */}
        <div className="relative bg-ink lg:col-span-7">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-900 lg:aspect-auto lg:h-[420px] xl:h-[470px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${project.id}-${safeIndex}`}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
              >
                <SmartImage
                  src={images[safeIndex]}
                  alt={`${project.title} — view ${safeIndex + 1} of ${images.length}`}
                  className="h-full w-full object-cover"
                />
              </motion.div>
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-ink/20" />
            <span className="absolute left-5 top-5 border border-stone-50/25 bg-ink/50 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-stone-50 backdrop-blur-sm">
              {project.style} · {project.year}
            </span>
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepImage(-1)}
                  aria-label="Previous image"
                  className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-stone-50/30 bg-ink/45 text-stone-50 backdrop-blur-sm transition-colors hover:border-clay hover:bg-clay"
                >
                  <ChevronLeft size={18} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => stepImage(1)}
                  aria-label="Next image"
                  className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-stone-50/30 bg-ink/45 text-stone-50 backdrop-blur-sm transition-colors hover:border-clay hover:bg-clay"
                >
                  <ChevronRight size={18} strokeWidth={1.5} />
                </button>
              </>
            )}
            {images.length > 0 && (
              <span className="absolute bottom-4 right-5 font-sans text-[10px] font-semibold uppercase tracking-editorial text-stone-50/80">
                {String(safeIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto px-4 py-4 sm:px-5">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setImageIndex(index)}
                  aria-label={`Show image ${index + 1} of ${images.length}`}
                  aria-current={index === safeIndex}
                  className={`relative h-16 w-24 shrink-0 overflow-hidden border transition-all duration-300 ${
                    index === safeIndex ? 'border-clay-light opacity-100' : 'border-stone-50/15 opacity-55 hover:opacity-90'
                  }`}
                >
                  <SmartImage src={image} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Case file */}
        <div className="relative lg:col-span-5">
          <div className="p-6 pt-8 sm:p-8 sm:pr-16 lg:p-9 lg:pr-12">
            <p className="eyebrow text-clay">
              Case file {String(projectIndex + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
            </p>
            <h2
              id="project-lightbox-title"
              className="mt-4 font-display text-[38px] font-semibold leading-[0.97] tracking-[-0.025em] text-ink sm:text-[44px]"
            >
              {project.title}
            </h2>

            <dl className="mt-7 grid grid-cols-2 border-l border-t border-line">
              {[
                { label: 'Location', value: project.location, icon: MapPin },
                { label: 'Area', value: formatArea(project.area), icon: Layers },
                { label: 'Style', value: project.style, icon: Building2 },
                { label: 'Completed', value: String(project.year), icon: Clock },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="border-b border-r border-line px-4 py-3.5">
                    <dt className="flex items-center gap-1.5 font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-ink-muted">
                      <Icon size={11} strokeWidth={1.6} aria-hidden="true" />
                      {item.label}
                    </dt>
                    <dd className="mt-1.5 font-sans text-[12px] font-medium leading-snug text-ink">{item.value}</dd>
                  </div>
                );
              })}
            </dl>

            <p className="mt-6 font-sans text-[13.5px] leading-[1.85] text-ink-muted">{project.description}</p>

            <div className="mt-6">
              <p className="font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">
                Material palette
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {(project.materials || []).map((material) => (
                  <span key={material} className="chip">
                    {material}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <div className="flex items-center gap-2">
                {previousProject && (
                  <button
                    type="button"
                    onClick={() => onSelectProject(previousProject.id)}
                    className="inline-flex items-center gap-1.5 border border-line px-3 py-2 font-sans text-[10px] font-semibold uppercase tracking-editorial text-ink transition-colors hover:border-ink"
                  >
                    <ArrowLeft size={13} strokeWidth={1.6} aria-hidden="true" />
                    Previous
                  </button>
                )}
                {nextProject && (
                  <button
                    type="button"
                    onClick={() => onSelectProject(nextProject.id)}
                    className="inline-flex items-center gap-1.5 border border-line px-3 py-2 font-sans text-[10px] font-semibold uppercase tracking-editorial text-ink transition-colors hover:border-ink"
                  >
                    Next
                    <ArrowRight size={13} strokeWidth={1.6} aria-hidden="true" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => onReport({ type: 'project', id: project.id, label: project.title })}
                className="inline-flex items-center gap-1.5 font-sans text-[10px] text-ink-muted transition-colors hover:text-clay-deep"
              >
                <Flag size={12} strokeWidth={1.6} aria-hidden="true" />
                Report project
              </button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function ReviewForm({ designer, projects, reviews, user, onSubmit }) {
  const existing = user
    ? reviews.find((review) => review.designerId === designer.id && review.clientId === user.id)
    : null;
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (existing) {
      setRating(existing.rating);
      setTitle(existing.title);
      setProjectTitle(existing.projectTitle || '');
      setBody(existing.body);
    } else {
      setRating(0);
      setTitle('');
      setProjectTitle(projects[0]?.title || '');
      setBody('');
    }
    setErrors({});
    setFormError('');
    // Only reset when the form switches designer or signed-in client.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id, designer.id, user?.id]);

  function validate() {
    const next = {};
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) next.rating = 'Choose a star rating.';
    if (title.trim().length < 4 || title.trim().length > 80) next.title = 'Title must be 4–80 characters.';
    if (!projectTitle.trim()) next.projectTitle = 'Select the project this review relates to.';
    if (body.trim().length < 20) next.body = 'Share at least 20 characters so the review is useful to others.';
    if (body.trim().length > 1200) next.body = 'Keep the review under 1,200 characters.';
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setBusy(true);
    try {
      const result = await onSubmit({
        designerId: designer.id,
        rating,
        title,
        body,
        projectTitle,
      });
      if (result?.updated) {
        setErrors({});
      }
    } catch (error) {
      setFormError(error.message || 'The review could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  const projectOptions = [...new Set([...projects.map((item) => item.title), existing?.projectTitle].filter(Boolean))];

  return (
    <form onSubmit={handleSubmit} noValidate className="border border-line bg-stone-50 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-clay">{existing ? 'Update your review' : 'Write a review'}</p>
          <h3 className="mt-3 font-display text-[32px] font-semibold leading-none tracking-[-0.02em] text-ink">
            {existing ? 'Edit your notes' : `How was ${designer.studio}?`}
          </h3>
        </div>
        {existing && (
          <span className="badge border-line bg-stone text-ink-muted">
            <BadgeCheck size={12} strokeWidth={1.6} aria-hidden="true" />
            {existing.status === 'published' ? 'Your review is live' : 'Pending moderation'}
          </span>
        )}
      </div>
      <p className="mt-2.5 font-sans text-[12px] leading-relaxed text-ink-muted">
        One review per client per studio. New and edited reviews are checked by the moderation desk before they
        appear in the guest book. Plain text only.
      </p>

      <div className="mt-6 space-y-5">
        <div>
          <span className="field-label">Your rating</span>
          <StarPicker
            value={rating}
            onChange={(value) => setRating(value)}
            error={errors.rating}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="review-title" className="field-label">
              Headline
            </label>
            <input
              id="review-title"
              type="text"
              className="field"
              maxLength={80}
              placeholder="Sum up your experience in a line"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (errors.title) setErrors((previous) => ({ ...previous, title: '' }));
              }}
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title && <p className="field-error">{errors.title}</p>}
          </div>
          <div>
            <label htmlFor="review-project" className="field-label">
              Project
            </label>
            <select
              id="review-project"
              className="field"
              value={projectTitle}
              onChange={(event) => {
                setProjectTitle(event.target.value);
                if (errors.projectTitle) setErrors((previous) => ({ ...previous, projectTitle: '' }));
              }}
              aria-invalid={Boolean(errors.projectTitle)}
            >
              <option value="">Select a project</option>
              {projectOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              <option value="General collaboration">General collaboration</option>
            </select>
            {errors.projectTitle && <p className="field-error">{errors.projectTitle}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="review-body" className="field-label">
            Your review
          </label>
          <textarea
            id="review-body"
            rows={5}
            className="field"
            maxLength={1200}
            placeholder="What was the brief? How did the studio handle design, timelines, site supervision and costs? What should another client know?"
            value={body}
            onChange={(event) => {
              setBody(event.target.value);
              if (errors.body) setErrors((previous) => ({ ...previous, body: '' }));
            }}
            aria-invalid={Boolean(errors.body)}
          />
          <div className="mt-2 flex items-center justify-between gap-4">
            {errors.body ? <p className="field-error !mt-0">{errors.body}</p> : <span />}
            <p className="field-hint !mt-0 shrink-0">{body.length}/1200</p>
          </div>
        </div>
      </div>

      {formError && (
        <p className="mt-4 border border-clay/30 bg-clay-wash px-4 py-3 font-sans text-[12px] leading-relaxed text-clay-deep" role="alert">
          {formError}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="font-sans text-[10.5px] leading-relaxed text-ink-muted">
          Submitted for moderation under your account name, {user.name}.
        </p>
        <button type="submit" disabled={busy} className="btn btn-primary btn-sm">
          <span className="relative z-10">{existing ? 'Update review' : 'Publish review'}</span>
          <Send size={13} className="relative z-10" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

export default function DesignerProfile() {
  const { designerId } = useParams();
  const navigate = useNavigate();
  const {
    db,
    user,
    toggleSaved,
    submitReview,
    addConsultation,
    notify,
  } = useApp();
  const { designers, projects, reviews: allReviews } = db;

  const [activeProjectId, setActiveProjectId] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().slice(0, 10));
  const [bookingSlot, setBookingSlot] = useState(CONSULTATION_SLOTS[0]);
  const [bookingMode, setBookingMode] = useState(CONSULTATION_MODES[0]);
  const [bookingNotes, setBookingNotes] = useState('');

  const designer = designers.find((item) => item.id === designerId);

  usePageMeta(
    designer ? `${designer.studio} — Vastu & Form` : 'Studio — Vastu & Form',
    designer
      ? `${designer.studio} in ${designer.city}: ${designer.tagline || String(designer.bio || '').slice(0, 150)}`
      : 'Studio profile on Vastu & Form.',
  );

  const designerProjects = useMemo(() => {
    if (!designer) return [];
    return projects
      .filter((project) => project.designerId === designer.id && project.status === 'published')
      .sort((a, b) => Number(b.featured) - Number(a.featured) || b.year - a.year);
  }, [projects, designer]);

  const publishedReviews = useMemo(() => {
    if (!designer) return [];
    return allReviews
      .filter((review) => review.designerId === designer.id && review.status === 'published')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [allReviews, designer]);

  const summary = designer ? getRatingSummary(allReviews, designer.id) : { average: 0, count: 0, distribution: [] };
  const similar = useMemo(() => {
    if (!designer) return [];
    return designers
      .filter((item) => item.id !== designer.id)
      .map((item) => ({
        designer: item,
        shared: item.styles.filter((style) => designer.styles.includes(style)).length,
        sameCity: item.city === designer.city ? 1 : 0,
      }))
      .sort((a, b) => b.sameCity - a.sameCity || b.shared - a.shared)
      .slice(0, 3)
      .map((item) => item.designer);
  }, [designers, designer]);

  const profileCompleteness = useMemo(() => {
    if (!designer) return 0;
    const checks = [
      Boolean(designer.name),
      Boolean(designer.tagline),
      Boolean(designer.bio),
      Boolean(designer.city),
      designer.styles.length > 0,
      Boolean(designer.coverImage),
      designer.specializations.length > 0,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [designer]);

  if (!designer) {
    return (
      <section className="bg-stone px-5 py-24 sm:py-32">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-clay">Studio not found</p>
          <h1 className="display-section mt-5 text-[clamp(2.8rem,5vw,4.8rem)]">
            This practice is no longer <span className="italic text-clay">listed.</span>
          </h1>
          <p className="body-copy mx-auto mt-5 max-w-lg">
            The studio may have been removed from the directory by its owner or by the moderation desk. Browse the
            current issue to find another practice.
          </p>
          <Link to="/designers" className="btn btn-primary mt-8">
            <span className="relative z-10">Back to the directory</span>
            <ArrowUpRight size={15} className="relative z-10" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  const activeProject = designerProjects.find((project) => project.id === activeProjectId) || null;
  const saved = user?.role === 'client' && (user.savedDesigners || []).includes(designer.id);
  const canSendBrief = !user || user.role === 'client';
  const coaVerified = designer.coaReg && !String(designer.coaReg).toLowerCase().includes('pending');
  const iiidVerified = designer.iiidId && !String(designer.iiidId).toLowerCase().includes('not provided');
  const alreadyReviewed = user?.role === 'client' && allReviews.some(
    (review) => review.designerId === designer.id && review.clientId === user.id,
  );

  async function handleSave() {
    if (!user) {
      notify('Sign in as a client to save studios to your list.', 'info');
      navigate(`/auth?redirect=${encodeURIComponent(`/designers/${designer.id}`)}`);
      return;
    }
    if (user.role !== 'client') {
      notify('Saved studios are available on client accounts.', 'info');
      return;
    }
    try {
      const result = await toggleSaved(designer.id);
      if (result?.ok === false && result.error) notify(result.error, 'error');
    } catch (error) {
      notify(error.message || 'Your saved list could not be updated.', 'error');
    }
  }

  async function handleReviewSubmit(payload) {
    const result = await submitReview(payload);
    notify(
      result.updated
        ? 'Your review has been updated and sent for moderation.'
        : 'Your review has been submitted for moderation.',
    );
    return result;
  }

  async function handleShareProfile() {
    const url = `${window.location.origin}/designers/${designer.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: designer.studio, text: `Visit ${designer.studio} on Vastu & Form.`, url });
      } else {
        await navigator.clipboard.writeText(url);
        notify('Profile link copied to clipboard.');
      }
    } catch (shareError) {
      if (shareError && shareError.name !== 'AbortError') notify('The profile could not be shared.');
    }
  }

  async function handleBookingSubmit(event) {
    event.preventDefault();
    try {
      await addConsultation({
        designerId: designer.id,
        preferredDate: bookingDate,
        preferredSlot: bookingSlot,
        mode: bookingMode,
        notes: bookingNotes,
      });
      notify(`Your site visit request for ${designer.studio} has been sent.`);
      setBookingOpen(false);
    } catch (error) {
      notify(error.message || 'The visit request could not be sent.', 'error');
    }
  }

  function openReport(target) {
    setActiveProjectId(null);
    setReportTarget(target);
    setReportOpen(true);
  }

  const studioFacts = [
    { label: 'Founded', value: String(designer.founded) },
    { label: 'Team', value: `${designer.teamSize} ${designer.teamSize === 1 ? 'person' : 'people'}` },
    { label: 'Lead', value: designer.name },
    { label: 'Headquarters', value: `${designer.city}${designer.state ? `, ${designer.state}` : ''}` },
    { label: 'COA registration', value: designer.coaReg },
    { label: 'IIID membership', value: designer.iiidId },
  ];

  return (
    <>
      {/* Studio hero */}
      <section className="border-b border-line bg-stone">
        <div className="shell pb-0 pt-7 sm:pt-9">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-sans text-[10px] uppercase tracking-editorial text-ink-muted">
            <Link to="/designers" className="transition-colors hover:text-clay">
              Directory
            </Link>
            <span className="text-stone-400">/</span>
            <span className="text-ink">{designer.studio}</span>
          </nav>

          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-8">
            <div className="flex flex-col justify-between pb-10 lg:col-span-7 lg:pb-12 lg:pr-6">
              <div>
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
                  className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-2 text-clay"
                >
                  <MapPin size={12} strokeWidth={1.8} aria-hidden="true" />
                  {designer.city}
                  <span className="text-stone-400">/</span>
                  {designer.expertise}
                  <span className="text-stone-400">/</span>
                  Est. {designer.founded}
                </motion.p>
                <motion.h1
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.08, ease: EASE_EDITORIAL }}
                  className="display-hero mt-6 text-[clamp(3.3rem,6.6vw,6.8rem)] text-ink"
                >
                  {designer.studio}
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.18, ease: EASE_EDITORIAL }}
                  className="mt-6 max-w-2xl font-display text-[24px] font-light italic leading-[1.25] text-ink-soft sm:text-[30px]"
                >
                  &ldquo;{designer.tagline}&rdquo;
                </motion.p>

                <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-5">
                  <span className="flex items-center gap-2">
                    <RatingStars value={summary.average} size={15} />
                    <span className="font-sans text-[12px] font-semibold text-ink">
                      {summary.count ? summary.average.toFixed(1) : 'New'}
                    </span>
                  </span>
                  <span className="font-sans text-[12px] text-ink-muted">
                    {summary.count} {summary.count === 1 ? 'client review' : 'client reviews'}
                  </span>
                  <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                  <span className="font-sans text-[12px] text-ink-muted">
                    {designer.experience} years in practice
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {coaVerified ? (
                    <span className="badge border-forest/25 bg-[#E9EFEA] text-forest">
                      <ShieldCheck size={13} strokeWidth={1.7} aria-hidden="true" />
                      COA Registered · {designer.coaReg}
                    </span>
                  ) : (
                    <span className="badge border-line bg-stone-50 text-ink-muted">
                      <Clock size={13} strokeWidth={1.7} aria-hidden="true" />
                      COA verification pending
                    </span>
                  )}
                  {iiidVerified ? (
                    <span className="badge border-line bg-stone-50 text-ink-soft">
                      <BadgeCheck size={13} strokeWidth={1.7} aria-hidden="true" />
                      IIID Member · {designer.iiidId}
                    </span>
                  ) : (
                    <span className="badge border-line bg-stone-50 text-ink-muted">
                      IIID membership not provided
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                {canSendBrief ? (
                  <Link to={`/inquiry?designer=${designer.id}`} className="btn btn-primary">
                    <span className="relative z-10">Start a project brief</span>
                    <ArrowUpRight size={15} className="relative z-10" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="border border-line bg-stone-50 px-4 py-3 font-sans text-[11px] text-ink-muted">
                    Only client accounts can send project briefs.
                  </span>
                )}
                {(!user || user.role === 'client') && (
                  <button
                    type="button"
                    onClick={() => setBookingOpen(true)}
                    className="btn btn-outline"
                  >
                    <span className="relative z-10">Book a site visit</span>
                    <CalendarClock size={15} className="relative z-10" aria-hidden="true" />
                  </button>
                )}
                {(!user || user.role === 'client') && (
                  <button
                    type="button"
                    onClick={handleSave}
                    aria-pressed={saved}
                    className={`btn ${saved ? 'btn-outline border-clay text-clay-deep' : 'btn-outline'}`}
                  >
                    {saved ? (
                      <BookmarkCheck size={15} className="relative z-10" aria-hidden="true" />
                    ) : (
                      <Bookmark size={15} className="relative z-10" aria-hidden="true" />
                    )}
                    <span className="relative z-10">{saved ? 'Saved to your list' : 'Save studio'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleShareProfile}
                  className="btn btn-outline"
                >
                  <span className="relative z-10">Share profile</span>
                </button>
              </div>
              <div className="mt-5 flex max-w-xs items-center gap-3" aria-label={`Profile ${profileCompleteness}% complete`}>
                <div className="h-1 flex-1 bg-line">
                  <div className="h-full bg-clay" style={{ width: `${profileCompleteness}%` }} />
                </div>
                <span className="font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">
                  Profile {profileCompleteness}% complete
                </span>
              </div>
            </div>

            <div className="relative lg:col-span-5">
              <motion.div
                initial={{ opacity: 0, scale: 0.98, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.12, ease: EASE_EDITORIAL }}
                className="image-zoom relative aspect-[4/5] max-h-[660px] w-full bg-stone-200 lg:ml-auto"
              >
                <SmartImage
                  src={designer.coverImage}
                  alt={`Signature interior by ${designer.studio}`}
                  className="h-full w-full object-cover"
                  eager
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-ink/10" />
                <span className="absolute right-5 top-5 border border-stone-50/25 bg-ink/45 px-3 py-2 font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-stone-50 backdrop-blur-sm">
                  Studio profile · {String(designers.findIndex((item) => item.id === designer.id) + 1).padStart(2, '0')} / {String(designers.length).padStart(2, '0')}
                </span>
                <div className="absolute bottom-5 left-5 flex items-end gap-4">
                  <span className="flex h-[72px] w-[72px] items-center justify-center border border-stone-50/30 bg-clay font-display text-[34px] font-semibold leading-none text-stone-50">
                    {designer.monogram || initials(designer.studio)}
                  </span>
                  <div className="pb-1">
                    <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-stone-50/65">
                      Led by
                    </p>
                    <p className="mt-1 font-display text-[24px] font-medium leading-none text-stone-50">
                      {designer.name}
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        <div className="border-t border-line bg-stone-50">
          <div className="shell grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x">
            {[
              { label: 'Years in practice', value: String(designer.experience).padStart(2, '0') },
              { label: 'Featured projects', value: String(designerProjects.length).padStart(2, '0') },
              {
                label: 'Client rating',
                value: summary.count ? `${summary.average.toFixed(1)} / 5` : 'New',
              },
              { label: 'Projects from', value: formatBudgetRange(designer.budgetMin, designer.budgetMax) },
            ].map((stat, index) => (
              <div
                key={stat.label}
                className={`py-5 sm:px-6 ${index < 2 ? 'border-b border-line sm:border-b-0' : ''} ${
                  index === 0 ? 'sm:pl-0' : ''
                } ${index % 2 === 1 ? 'border-l border-line pl-5 sm:border-l-0 sm:pl-6' : ''} ${
                  index === 3 ? 'sm:pr-0' : ''
                }`}
              >
                <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-ink-muted">
                  {stat.label}
                </p>
                <p className="mt-2 font-display text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Portfolio */}
      <section id="portfolio" className="border-b border-line bg-stone py-20 sm:py-24">
        <div className="shell">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <Reveal>
              <p className="eyebrow flex items-center gap-4 text-clay">
                <span className="font-display text-[22px] font-normal italic leading-none tracking-normal">01</span>
                <span className="h-px w-8 bg-clay/50" aria-hidden="true" />
                Selected work
              </p>
              <h2 className="display-section mt-6 text-[clamp(2.8rem,4.8vw,4.8rem)] text-ink">
                The <span className="font-light italic text-clay">portfolio.</span>
              </h2>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="max-w-xs font-sans text-[12px] leading-relaxed text-ink-muted sm:text-right">
                {designerProjects.length
                  ? 'Open any project to read the full case file — brief, area, year and material palette.'
                  : 'The studio is preparing its first case files for publication.'}
              </p>
            </Reveal>
          </div>

          {designerProjects.length > 0 ? (
            <div className="mt-12 columns-1 gap-7 md:columns-2 xl:gap-9">
              {designerProjects.map((project, index) => {
                const aspect = ['aspect-[4/5]', 'aspect-[4/3]', 'aspect-[3/4]', 'aspect-[5/4]'][index % 4];
                return (
                  <Reveal
                    key={project.id}
                    delay={Math.min(index * 0.07, 0.25)}
                    className="mb-12 break-inside-avoid xl:mb-16"
                  >
                    <article className="group">
                      <button
                        type="button"
                        onClick={() => setActiveProjectId(project.id)}
                        className="block w-full text-left focus-visible:outline-offset-4"
                        aria-label={`Open case file for ${project.title}`}
                      >
                        <div className={`image-zoom relative bg-stone-200 ${aspect}`}>
                          <SmartImage
                            src={project.image}
                            alt={`${project.title} — ${project.style} ${project.category.toLowerCase()} in ${project.location}`}
                            className="h-full w-full object-cover"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/65 via-ink/0 to-ink/5 opacity-80 transition-opacity duration-700 group-hover:opacity-100" />
                          <span className="absolute left-0 top-0 border-b border-r border-line bg-stone-50/95 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink">
                            {String(index + 1).padStart(2, '0')} · {project.category}
                          </span>
                          {project.featured && (
                            <span className="absolute right-0 top-0 border-b border-l border-stone-50/15 bg-clay/90 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-stone-50">
                              Featured
                            </span>
                          )}
                          <span className="absolute inset-x-5 bottom-5 flex items-center justify-between gap-4">
                            <span className="font-sans text-[10px] font-semibold uppercase tracking-editorial text-stone-50">
                              Open case file
                            </span>
                            <span className="flex h-10 w-10 items-center justify-center border border-stone-50/40 bg-stone-50/10 text-stone-50 backdrop-blur-sm transition-all duration-500 group-hover:border-clay group-hover:bg-clay">
                              <ArrowUpRight size={17} strokeWidth={1.5} aria-hidden="true" />
                            </span>
                          </span>
                        </div>

                        <div className="pt-5">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-ink-muted">
                            <span>{project.location}</span>
                            <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                            <span>{project.style}</span>
                            <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                            <span>{formatArea(project.area)}</span>
                            <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                            <span>{project.year}</span>
                          </div>
                          <h3 className="mt-2.5 font-display text-[34px] font-semibold leading-[0.98] tracking-[-0.025em] text-ink transition-colors duration-300 group-hover:text-clay-deep sm:text-[38px]">
                            {project.title}
                          </h3>
                          <p className="mt-3 max-w-xl font-sans text-[13.5px] leading-[1.8] text-ink-muted">
                            {truncate(project.description, 170)}
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {(project.materials || []).slice(0, 4).map((material) => (
                              <span key={material} className="chip">
                                {material}
                              </span>
                            ))}
                          </div>
                        </div>
                      </button>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            <div className="mt-10">
              <EmptyState
                icon={Building2}
                title="The first case files are being prepared."
                description={`${designer.studio} has not published a project yet. Save the studio or send a brief to see early work directly.`}
                actionLabel={canSendBrief ? 'Start a project brief' : undefined}
                actionTo={canSendBrief ? `/inquiry?designer=${designer.id}` : undefined}
              />
            </div>
          )}
        </div>
      </section>

      {/* Studio story */}
      <section id="studio" className="border-b border-line bg-stone-50 py-20 sm:py-24">
        <div className="shell grid gap-12 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-4">
            <div className="lg:sticky lg:top-32">
              <p className="eyebrow flex items-center gap-4 text-clay">
                <span className="font-display text-[22px] font-normal italic leading-none tracking-normal">02</span>
                <span className="h-px w-8 bg-clay/50" aria-hidden="true" />
                The studio
              </p>
              <h2 className="display-section mt-6 text-[clamp(2.7rem,4.4vw,4.4rem)] text-ink">
                Behind the <span className="font-light italic text-clay">drawings.</span>
              </h2>
              <p className="mt-6 max-w-sm font-sans text-[13.5px] leading-[1.85] text-ink-muted">
                A small practice with a long memory — {designer.name} and a team of {designer.teamSize} work from{' '}
                {designer.city} on projects across India.
              </p>
              <button
                type="button"
                onClick={() =>
                  openReport({
                    type: 'designer',
                    id: designer.id,
                    label: `${designer.name} — ${designer.studio}`,
                  })
                }
                className="mt-8 inline-flex items-center gap-2 font-sans text-[10px] lowercase tracking-wide text-ink-muted transition-colors hover:text-clay-deep"
              >
                <Flag size={12} strokeWidth={1.6} aria-hidden="true" />
                Report this profile
              </button>
            </div>
          </Reveal>

          <div className="lg:col-span-7 lg:col-start-6">
            <Reveal>
              <p className="font-display text-[26px] font-light leading-[1.3] tracking-[-0.01em] text-ink sm:text-[32px]">
                {designer.tagline}
              </p>
              <p className="mt-6 font-sans text-[14px] leading-[1.95] text-ink-muted">{designer.bio}</p>
            </Reveal>

            <Reveal delay={0.08} className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-2">
              {studioFacts.map((fact) => (
                <div key={fact.label} className="bg-stone-50 px-5 py-4">
                  <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-ink-muted">
                    {fact.label}
                  </p>
                  <p className="mt-1.5 break-words font-sans text-[13px] font-medium leading-snug text-ink">
                    {fact.value || '—'}
                  </p>
                </div>
              ))}
            </Reveal>

            <Reveal delay={0.1} className="mt-8 grid gap-8 sm:grid-cols-2">
              <div>
                <p className="eyebrow text-ink-muted">Specialisations</p>
                <ul className="mt-4 space-y-2.5">
                  {(designer.specializations || []).map((item) => (
                    <li key={item} className="flex items-start gap-2.5 font-sans text-[13px] leading-snug text-ink-soft">
                      <span className="mt-[7px] h-1 w-1 shrink-0 rotate-45 bg-clay" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="eyebrow mt-7 text-ink-muted">Working styles</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(designer.styles || []).map((item) => (
                    <Link key={item} to={`/designers?style=${encodeURIComponent(item)}`} className="chip transition-colors hover:border-clay hover:text-clay-deep">
                      {item}
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <p className="eyebrow text-ink-muted">Services</p>
                <ul className="mt-4 space-y-2.5">
                  {(designer.services || []).map((item) => (
                    <li key={item} className="flex items-start gap-2.5 font-sans text-[13px] leading-snug text-ink-soft">
                      <span className="mt-[7px] h-1 w-1 shrink-0 rotate-45 bg-clay" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="eyebrow mt-7 flex items-center gap-2 text-ink-muted">
                  <Award size={12} strokeWidth={1.6} aria-hidden="true" />
                  Recognition
                </p>
                {(designer.awards || []).length > 0 ? (
                  <ul className="mt-4 space-y-3">
                    {designer.awards.map((award, index) => (
                      <li key={award} className="border-l border-line pl-3 font-sans text-[12.5px] leading-relaxed text-ink-soft">
                        <span className="mr-2 font-display text-[15px] italic text-clay">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        {award}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 font-sans text-[12.5px] leading-relaxed text-ink-muted">
                    Awards and publications have not been listed yet.
                  </p>
                )}
              </div>
            </Reveal>

            <Reveal delay={0.12} className="mt-8 flex flex-wrap gap-x-8 gap-y-3 border-t border-line pt-6">
              <span className="inline-flex items-center gap-2 font-sans text-[12px] text-ink-soft">
                <Users size={14} strokeWidth={1.5} className="text-clay" aria-hidden="true" />
                {designer.teamSize}-person studio
              </span>
              <span className="inline-flex items-center gap-2 font-sans text-[12px] text-ink-soft">
                <Phone size={14} strokeWidth={1.5} className="text-clay" aria-hidden="true" />
                {designer.phone}
              </span>
              <span className="inline-flex items-center gap-2 font-sans text-[12px] text-ink-soft">
                <Mail size={14} strokeWidth={1.5} className="text-clay" aria-hidden="true" />
                {designer.email}
              </span>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section id="reviews" className="border-b border-line bg-stone py-20 sm:py-24">
        <div className="shell">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
            <Reveal className="lg:col-span-4">
              <p className="eyebrow flex items-center gap-4 text-clay">
                <span className="font-display text-[22px] font-normal italic leading-none tracking-normal">03</span>
                <span className="h-px w-8 bg-clay/50" aria-hidden="true" />
                Client notes
              </p>
              <h2 className="display-section mt-6 text-[clamp(2.7rem,4.4vw,4.4rem)] text-ink">
                From the <span className="font-light italic text-clay">guest book.</span>
              </h2>

              <div className="mt-8 border border-line bg-stone-50 p-6">
                <div className="flex items-end gap-4">
                  <p className="font-display text-[72px] font-light leading-[0.8] tracking-[-0.04em] text-ink">
                    {summary.count ? summary.average.toFixed(1) : '—'}
                  </p>
                  <div className="pb-1.5">
                    <RatingStars value={summary.average} size={17} />
                    <p className="mt-2 font-sans text-[11px] text-ink-muted">
                      Based on {summary.count} published {summary.count === 1 ? 'review' : 'reviews'}
                    </p>
                  </div>
                </div>
                <div className="mt-6 space-y-2.5">
                  {summary.distribution.map((bucket) => {
                    const percent = summary.count ? (bucket.count / summary.count) * 100 : 0;
                    return (
                      <div key={bucket.star} className="flex items-center gap-3">
                        <span className="w-9 shrink-0 font-sans text-[10px] font-medium text-ink-muted">
                          {bucket.star} star
                        </span>
                        <div className="h-1 flex-1 overflow-hidden bg-line">
                          <motion.div
                            className="h-full bg-clay"
                            initial={{ width: 0 }}
                            whileInView={{ width: `${percent}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.9, ease: EASE_EDITORIAL }}
                          />
                        </div>
                        <span className="w-5 shrink-0 text-right font-sans text-[10px] text-ink-muted">
                          {bucket.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="mt-5 font-sans text-[11.5px] leading-relaxed text-ink-muted">
                Reviews are written by registered clients, checked by the moderation desk and published under their
                account name. One review per studio, editable at any time.
              </p>
            </Reveal>

            <div className="lg:col-span-7 lg:col-start-6">
              {user?.role === 'client' ? (
                <Reveal>
                  <ReviewForm
                    designer={designer}
                    projects={designerProjects}
                    reviews={allReviews}
                    user={user}
                    onSubmit={handleReviewSubmit}
                  />
                </Reveal>
              ) : (
                <Reveal className="border border-line bg-stone-50 p-6 sm:p-7">
                  <p className="eyebrow text-clay">Add your note</p>
                  <h3 className="mt-3 font-display text-[32px] font-semibold leading-none tracking-[-0.02em] text-ink">
                    Worked with {designer.studio}?
                  </h3>
                  <p className="mt-3 max-w-xl font-sans text-[13px] leading-[1.8] text-ink-muted">
                    {user
                      ? 'Reviews can only be submitted from a client account. Sign in with a client account to add your experience.'
                      : 'Sign in with a client account to rate this studio and share what other clients should know. It takes a minute and helps everyone brief better.'}
                  </p>
                  {!user && (
                    <Link
                      to={`/auth?redirect=${encodeURIComponent(`/designers/${designer.id}`)}`}
                      className="btn btn-primary btn-sm mt-5"
                    >
                      <span className="relative z-10">Sign in as a client</span>
                      <ArrowUpRight size={14} className="relative z-10" aria-hidden="true" />
                    </Link>
                  )}
                </Reveal>
              )}

              <div className="mt-10 space-y-8">
                {publishedReviews.length > 0 ? (
                  publishedReviews.map((review, index) => (
                    <Reveal key={review.id} delay={Math.min(index * 0.05, 0.2)}>
                      <article className="border-b border-line pb-8">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-line bg-stone-50 font-display text-[15px] font-semibold text-clay-deep">
                              {initials(review.clientName)}
                            </span>
                            <div>
                              <p className="font-sans text-[12.5px] font-semibold text-ink">{review.clientName}</p>
                              <p className="mt-1 font-sans text-[10px] uppercase tracking-editorial text-ink-muted">
                                Registered client · {formatDate(review.createdAt)}
                              </p>
                            </div>
                          </div>
                          <RatingStars value={review.rating} size={14} />
                        </div>
                        <h3 className="mt-5 font-display text-[28px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">
                          {review.title}
                        </h3>
                        <p className="mt-3 font-sans text-[13.5px] leading-[1.9] text-ink-muted">{review.body}</p>
                        {review.projectTitle && (
                          <p className="mt-4 inline-flex items-center gap-2 border border-line bg-stone-50 px-3 py-1.5 font-sans text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                            <Building2 size={12} strokeWidth={1.6} aria-hidden="true" />
                            {review.projectTitle}
                          </p>
                        )}
                      </article>
                    </Reveal>
                  ))
                ) : (
                  <EmptyState
                    icon={Bookmark}
                    title="No client notes yet."
                    description={`Be the first client to review ${designer.studio}. Your honest account will help the next person brief with confidence.`}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Similar studios */}
      {similar.length > 0 && (
        <section className="bg-stone-50 py-20 sm:py-24">
          <div className="shell">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <Reveal>
                <p className="eyebrow text-clay">Keep looking</p>
                <h2 className="display-section mt-5 text-[clamp(2.6rem,4.4vw,4.4rem)] text-ink">
                  More practices to <span className="font-light italic text-clay">consider.</span>
                </h2>
              </Reveal>
              <Reveal delay={0.08}>
                <Link to="/designers" className="editorial-link font-sans text-[11px] font-semibold uppercase tracking-editorial text-ink">
                  View all studios
                  <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
                </Link>
              </Reveal>
            </div>
            <div className="mt-11 grid gap-x-7 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
              {similar.map((item, index) => (
                <DesignerCard key={item.id} designer={item} reviews={allReviews} index={index} aspect="aspect-[4/5]" />
              ))}
            </div>
          </div>
        </section>
      )}

      <ProjectLightbox
        project={activeProject}
        projects={designerProjects}
        onClose={() => setActiveProjectId(null)}
        onSelectProject={(id) => setActiveProjectId(id)}
        onReport={openReport}
      />
      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        target={reportTarget}
      />
      <Modal open={bookingOpen} onClose={() => setBookingOpen(false)} labelledBy="booking-title" size="max-w-lg">
        <div className="p-6 pt-8 sm:p-8">
          <p className="eyebrow text-clay">Site visit request</p>
          <h2 id="booking-title" className="mt-3 font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">
            Visit <span className="font-light italic text-clay">{designer.studio}</span>
          </h2>
          <p className="mt-3 max-w-md font-sans text-[13px] leading-relaxed text-ink-muted">
            Clients can request a personal visit or video call with the practice. The mediator can confirm or decline from the desk.
          </p>
          <form onSubmit={handleBookingSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label htmlFor="booking-date" className="field-label">Preferred date</label>
              <input
                id="booking-date"
                type="date"
                className="field"
                min={new Date().toISOString().slice(0, 10)}
                value={bookingDate}
                onChange={(event) => setBookingDate(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="booking-slot" className="field-label">Preferred slot</label>
              <select id="booking-slot" className="field" value={bookingSlot} onChange={(event) => setBookingSlot(event.target.value)}>
                {CONSULTATION_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="booking-mode" className="field-label">Mode</label>
              <select id="booking-mode" className="field" value={bookingMode} onChange={(event) => setBookingMode(event.target.value)}>
                {CONSULTATION_MODES.map((mode) => (
                  <option key={mode} value={mode}>{mode}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="booking-notes" className="field-label">Notes</label>
              <textarea
                id="booking-notes"
                rows={4}
                className="field"
                maxLength={600}
                placeholder="Which part of the practice interests you? How many people will attend?"
                value={bookingNotes}
                onChange={(event) => setBookingNotes(event.target.value)}
              />
              <p className="mt-2 font-sans text-[10.5px] text-ink-muted">5–600 characters.</p>
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setBookingOpen(false)} className="btn btn-outline btn-sm">Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm">Send request</button>
            </div>
          </form>
        </div>
      </Modal>
    </>
  );
}
