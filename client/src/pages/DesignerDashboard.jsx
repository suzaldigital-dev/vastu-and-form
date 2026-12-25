import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  EyeOff,
  Flag,
  Image as ImageIcon,
  IndianRupee,
  Layers,
  Loader2,
  MapPin,
  MessageSquare,
  PencilLine,
  Plus,
  Ruler,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import SmartImage from '../components/SmartImage';
import ImageUploadField from '../components/ImageUploadField';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import StatusTimeline from '../components/StatusTimeline';
import InquiryConversation from '../components/InquiryConversation';
import RatingStars from '../components/RatingStars';
import { useApp } from '../context/AppContext';
import {
  CITIES,
  EASE_EDITORIAL,
  EXPERTISE_OPTIONS,
  PROJECT_CATEGORIES,
  SPECIALIZATION_OPTIONS,
  STATUS_META,
  STYLES,
} from '../lib/constants';
import {
  formatArea,
  formatDate,
  formatDateTime,
  formatLakhs,
  getRatingSummary,
  timeAgo,
} from '../lib/format';
import { isValidImageUrl, validateProjectPayload } from '../lib/validators';

const TABS = [
  { id: 'inquiries', label: 'Client inquiries' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'profile', label: 'Studio profile' },
  { id: 'visits', label: 'Site visits' },
];

const PROJECT_STATUS_META = {
  published: {
    label: 'Published',
    badge: 'border-[#C9D5CC] bg-[#E9EFEA] text-forest',
    note: 'Live on your public profile.',
  },
  flagged: {
    label: 'Flagged for review',
    badge: 'border-[#E4D2BF] bg-[#F6EDE3] text-[#8A4B12]',
    note: 'Hidden from the public while the moderation desk reviews it.',
  },
  hidden: {
    label: 'Hidden',
    badge: 'border-line bg-stone text-ink-muted',
    note: 'Removed from public view by the moderation desk.',
  },
};

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.Pending;
  return (
    <span className={`badge ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function StatCell({ label, value, note, icon: Icon }) {
  return (
    <div className="px-5 py-5 sm:px-7">
      <div className="flex items-center justify-between gap-3">
        <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-ink-muted">{label}</p>
        {Icon && <Icon size={14} strokeWidth={1.5} className="text-clay" aria-hidden="true" />}
      </div>
      <p className="mt-2.5 font-display text-[38px] font-semibold leading-none tracking-[-0.03em] text-ink">
        {value}
      </p>
      {note && <p className="mt-2 font-sans text-[10.5px] leading-snug text-ink-muted">{note}</p>}
    </div>
  );
}

const emptyProjectForm = () => ({
  title: '',
  category: PROJECT_CATEGORIES[0],
  style: STYLES[0],
  location: '',
  area: '',
  year: String(new Date().getFullYear()),
  description: '',
  image: '',
  materials: '',
  gallery: '',
});

function projectFormFrom(project) {
  return {
    title: project.title || '',
    category: project.category || PROJECT_CATEGORIES[0],
    style: project.style || STYLES[0],
    location: project.location || '',
    area: String(project.area ?? ''),
    year: String(project.year ?? new Date().getFullYear()),
    description: project.description || '',
    image: project.image || '',
    materials: (project.materials || []).join(', '),
    gallery: (project.gallery || []).join('\n'),
  };
}

function ProjectFormModal({ open, onClose, onSubmit, initialProject }) {
  const [form, setForm] = useState(emptyProjectForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const isEdit = Boolean(initialProject);

  useEffect(() => {
    if (open) {
      setForm(initialProject ? projectFormFrom(initialProject) : emptyProjectForm());
      setErrors({});
      setFormError('');
      setBusy(false);
    }
  }, [open, initialProject]);

  function update(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
    setFormError('');
    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const materials = form.materials
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const galleryLines = form.gallery
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = {
      title: form.title.trim(),
      category: form.category,
      style: form.style,
      location: form.location.trim(),
      area: form.area,
      year: form.year,
      description: form.description.trim(),
      image: form.image.trim(),
      materials,
      gallery: galleryLines,
    };

    const nextErrors = validateProjectPayload(payload);
    if (materials.length > 8) nextErrors.materials = 'List no more than 8 materials, separated by commas.';
    if (galleryLines.some((line) => !isValidImageUrl(line))) {
      nextErrors.gallery = 'Every gallery line must be a valid https:// image URL.';
    }
    if (galleryLines.length > 4) nextErrors.gallery = 'Add up to four gallery images.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError('Please correct the highlighted fields before publishing.');
      return;
    }

    setBusy(true);
    try {
      if (isEdit) {
        await onSubmit(initialProject.id, payload);
      } else {
        await onSubmit(payload);
      }
      onClose();
    } catch (error) {
      if (error.fields) setErrors(error.fields);
      setFormError(error.message || (isEdit ? 'The project could not be updated.' : 'The project could not be published.'));
    } finally {
      setBusy(false);
    }
  }

  const previewOk = isValidImageUrl(form.image);

  return (
    <Modal open={open} onClose={onClose} labelledBy={isEdit ? 'edit-project-title' : 'add-project-title'} size="max-w-3xl">
      <div className="p-6 pt-8 sm:p-9 sm:pr-16">
        <p className="eyebrow text-clay">Portfolio manager</p>
        <h2 id={isEdit ? 'edit-project-title' : 'add-project-title'} className="mt-3 font-display text-[38px] font-semibold leading-none tracking-[-0.025em] text-ink sm:text-[44px]">
          {isEdit ? 'Edit this project in your ' : 'Add a project to your '}<span className="font-light italic text-clay">portfolio.</span>
        </h2>
        <p className="mt-3 max-w-2xl font-sans text-[13px] leading-relaxed text-ink-muted">
          Published projects appear on your public profile immediately. Write the case file the way you would want
          a future client to read it — area, year, style and the materials that actually went into the room.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="border-t border-line p-6 sm:p-9">
        <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="project-title" className="field-label">
              Project title
            </label>
            <input
              id="project-title"
              type="text"
              className="field"
              maxLength={80}
              placeholder="e.g. The Neem Courtyard House"
              value={form.title}
              onChange={(event) => update('title', event.target.value)}
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title && <p className="field-error" role="alert">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="project-category" className="field-label">
              Category
            </label>
            <select
              id="project-category"
              className="field"
              value={form.category}
              onChange={(event) => update('category', event.target.value)}
              aria-invalid={Boolean(errors.category)}
            >
              {PROJECT_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.category && <p className="field-error" role="alert">{errors.category}</p>}
          </div>

          <div>
            <label htmlFor="project-style" className="field-label">
              Design style
            </label>
            <select
              id="project-style"
              className="field"
              value={form.style}
              onChange={(event) => update('style', event.target.value)}
              aria-invalid={Boolean(errors.style)}
            >
              {STYLES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.style && <p className="field-error" role="alert">{errors.style}</p>}
          </div>

          <div>
            <label htmlFor="project-location" className="field-label">
              Location
            </label>
            <input
              id="project-location"
              type="text"
              className="field"
              maxLength={80}
              placeholder="e.g. Alibaug, Maharashtra"
              value={form.location}
              onChange={(event) => update('location', event.target.value)}
              aria-invalid={Boolean(errors.location)}
            />
            {errors.location && <p className="field-error" role="alert">{errors.location}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="project-area" className="field-label">
                Area (sq.ft.)
              </label>
              <input
                id="project-area"
                type="number"
                inputMode="numeric"
                min="100"
                className="field"
                placeholder="e.g. 3200"
                value={form.area}
                onChange={(event) => update('area', event.target.value)}
                aria-invalid={Boolean(errors.area)}
              />
            </div>
            <div>
              <label htmlFor="project-year" className="field-label">
                Year completed
              </label>
              <input
                id="project-year"
                type="number"
                inputMode="numeric"
                min="1980"
                className="field"
                placeholder="2025"
                value={form.year}
                onChange={(event) => update('year', event.target.value)}
                aria-invalid={Boolean(errors.year)}
              />
            </div>
          </div>
          {errors.area && <p className="field-error sm:col-span-2 sm:-mt-3" role="alert">{errors.area}</p>}
          {errors.year && <p className="field-error sm:col-span-2 sm:-mt-3" role="alert">{errors.year}</p>}

          <div className="sm:col-span-2">
            <label htmlFor="project-description" className="field-label">
              The case file
            </label>
            <textarea
              id="project-description"
              rows={5}
              className="field"
              maxLength={1200}
              placeholder="What was the brief? What did the site demand? How did the plan, light and materials answer it? End with how the space is lived in today."
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              aria-invalid={Boolean(errors.description)}
            />
            <div className="mt-2 flex items-start justify-between gap-4">
              {errors.description ? (
                <p className="field-error !mt-0" role="alert">{errors.description}</p>
              ) : (
                <p className="field-hint !mt-0">60–1,200 characters. Plain text only.</p>
              )}
              <span className="shrink-0 font-sans text-[10.5px] text-ink-muted">{form.description.length}/1200</span>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="project-image" className="field-label">
              Cover image URL (https)
            </label>
            <input
              id="project-image"
              type="url"
              inputMode="url"
              className="field"
              maxLength={600}
              placeholder="https://images.unsplash.com/photo-…"
              value={form.image}
              onChange={(event) => update('image', event.target.value)}
              aria-invalid={Boolean(errors.image)}
            />
            {errors.image ? (
              <p className="field-error" role="alert">{errors.image}</p>
            ) : (
              <p className="field-hint">Only secure https:// image addresses are accepted. Unsplash links work well.</p>
            )}
            <ImageUploadField
              value={form.image}
              onChange={(value) => update('image', value)}
              label="Upload a cover image"
              hint="The file is stored in the media bucket and the returned secure URL is used here."
            />
            {previewOk && (
              <div className="mt-3 h-36 w-full max-w-sm overflow-hidden border border-line bg-stone-200">
                <SmartImage src={form.image} alt="Cover preview" className="h-full w-full object-cover" />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="project-materials" className="field-label">
              Material palette
            </label>
            <input
              id="project-materials"
              type="text"
              className="field"
              placeholder="Lime plaster, Reclaimed teak, Brass"
              value={form.materials}
              onChange={(event) => update('materials', event.target.value)}
              aria-invalid={Boolean(errors.materials)}
            />
            {errors.materials ? (
              <p className="field-error" role="alert">{errors.materials}</p>
            ) : (
              <p className="field-hint">Separate up to eight materials with commas.</p>
            )}
          </div>

          <div>
            <label htmlFor="project-gallery" className="field-label">
              Gallery image URLs (optional)
            </label>
            <textarea
              id="project-gallery"
              rows={3}
              className="field"
              placeholder={'One https:// image URL per line\nUp to four images'}
              value={form.gallery}
              onChange={(event) => update('gallery', event.target.value)}
              aria-invalid={Boolean(errors.gallery)}
            />
            {errors.gallery && <p className="field-error" role="alert">{errors.gallery}</p>}
          </div>
        </div>

        {formError && (
          <div className="mt-5 flex items-start gap-3 border border-clay/30 bg-clay-wash px-4 py-3.5" role="alert">
            <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-clay" aria-hidden="true" />
            <p className="font-sans text-[12.5px] leading-relaxed text-clay-deep">{formError}</p>
          </div>
        )}

        <div className="mt-7 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn btn-outline btn-sm">
            <span className="relative z-10">Cancel</span>
          </button>
          <button type="submit" disabled={busy} className="btn btn-primary btn-sm">
            <span className="relative z-10">{busy ? 'Publishing…' : 'Publish project'}</span>
            {busy ? (
              <Loader2 size={14} className="relative z-10 animate-spin" aria-hidden="true" />
            ) : (
              <Plus size={14} className="relative z-10" aria-hidden="true" />
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function profileToForm(profile) {
  return {
    name: profile.name || '',
    studio: profile.studio || '',
    monogram: profile.monogram || '',
    tagline: profile.tagline || '',
    expertise: profile.expertise || EXPERTISE_OPTIONS[0],
    specializations: profile.specializations || [],
    bio: profile.bio || '',
    city: profile.city || CITIES[0],
    state: profile.state || '',
    experience: String(profile.experience ?? ''),
    budgetMin: String(profile.budgetMin ?? ''),
    budgetMax: String(profile.budgetMax ?? ''),
    styles: profile.styles || [],
    coverImage: profile.coverImage || '',
    founded: String(profile.founded ?? ''),
    teamSize: String(profile.teamSize ?? ''),
    coaReg: profile.coaReg || '',
    iiidId: profile.iiidId || '',
    phone: profile.phone || '',
    awards: (profile.awards || []).join('\n'),
    services: (profile.services || []).join('\n'),
  };
}

function ProfileForm({ profile, onSave }) {
  const [form, setForm] = useState(() => profileToForm(profile));
  const [error, setError] = useState('');
  const [savedAt, setSavedAt] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(profileToForm(profile));
    setError('');
    setSavedAt(null);
    // Reset only when switching studio profile; typing must not be overwritten by db updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id]);

  function update(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
    setError('');
    setSavedAt(null);
  }

  function toggleList(field, value) {
    setForm((previous) => {
      const current = previous[field];
      return {
        ...previous,
        [field]: current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
      };
    });
    setError('');
    setSavedAt(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSave({
        ...form,
        specializations: form.specializations,
        styles: form.styles,
        awards: form.awards
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
        services: form.services
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
      });
      setSavedAt(new Date().toISOString());
    } catch (saveError) {
      setError(saveError.message || 'The profile could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  function handleReset() {
    setForm(profileToForm(profile));
    setError('');
    setSavedAt(null);
  }

  const previewOk = isValidImageUrl(form.coverImage);

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow text-clay">Public profile</p>
          <h2 className="mt-2.5 font-display text-[36px] font-semibold leading-none tracking-[-0.025em] text-ink">
            Edit your <span className="font-light italic text-clay">studio profile.</span>
          </h2>
          <p className="mt-3 max-w-2xl font-sans text-[13px] leading-relaxed text-ink-muted">
            Everything here appears on your public directory listing. Changes go live the moment you save.
          </p>
        </div>
        <Link to={`/designers/${profile.id}`} className="btn btn-outline btn-sm shrink-0">
          <span className="relative z-10">View public profile</span>
          <ArrowUpRight size={13} className="relative z-10" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <fieldset className="border border-line bg-stone-50 p-5 sm:p-7">
            <legend className="sr-only">Identity</legend>
            <p className="eyebrow text-ink-muted">01 · Identity</p>
            <div className="mt-5 grid gap-x-5 gap-y-5 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-studio" className="field-label">Studio / practice name</label>
                <input
                  id="profile-studio"
                  type="text"
                  className="field"
                  maxLength={80}
                  value={form.studio}
                  onChange={(event) => update('studio', event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="profile-name" className="field-label">Principal designer</label>
                <input
                  id="profile-name"
                  type="text"
                  className="field"
                  maxLength={60}
                  value={form.name}
                  onChange={(event) => update('name', event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="profile-monogram" className="field-label">Monogram (1–2 letters)</label>
                <input
                  id="profile-monogram"
                  type="text"
                  className="field uppercase"
                  maxLength={2}
                  value={form.monogram}
                  onChange={(event) => update('monogram', event.target.value.toUpperCase())}
                />
              </div>
              <div>
                <label htmlFor="profile-expertise" className="field-label">Primary expertise</label>
                <select
                  id="profile-expertise"
                  className="field"
                  value={form.expertise}
                  onChange={(event) => update('expertise', event.target.value)}
                >
                  {EXPERTISE_OPTIONS.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="profile-tagline" className="field-label">Tagline</label>
                <input
                  id="profile-tagline"
                  type="text"
                  className="field"
                  maxLength={140}
                  placeholder="One sentence that captures how your studio thinks."
                  value={form.tagline}
                  onChange={(event) => update('tagline', event.target.value)}
                />
                <p className="field-hint">At least 10 characters. Shown under your studio name across the portal.</p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="profile-bio" className="field-label">Studio story</label>
                <textarea
                  id="profile-bio"
                  rows={6}
                  className="field"
                  maxLength={1500}
                  placeholder="How did the practice begin? Where did you train? What kind of work do you take on, and how do you work with clients and karigars?"
                  value={form.bio}
                  onChange={(event) => update('bio', event.target.value)}
                />
                <div className="mt-2 flex items-start justify-between gap-4">
                  <p className="field-hint !mt-0">60–1,500 characters. Plain text only.</p>
                  <span className="shrink-0 font-sans text-[10.5px] text-ink-muted">{form.bio.length}/1500</span>
                </div>
              </div>
            </div>
          </fieldset>

          <fieldset className="border border-line bg-stone-50 p-5 sm:p-7">
            <legend className="sr-only">Practice details</legend>
            <p className="eyebrow text-ink-muted">02 · Practice &amp; credentials</p>
            <div className="mt-5 grid gap-x-5 gap-y-5 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-city" className="field-label">Base city</label>
                <select
                  id="profile-city"
                  className="field"
                  value={form.city}
                  onChange={(event) => update('city', event.target.value)}
                >
                  {CITIES.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="profile-state" className="field-label">State</label>
                <input
                  id="profile-state"
                  type="text"
                  className="field"
                  maxLength={40}
                  placeholder="e.g. Maharashtra"
                  value={form.state}
                  onChange={(event) => update('state', event.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4 sm:col-span-2">
                <div>
                  <label htmlFor="profile-founded" className="field-label">Founded</label>
                  <input
                    id="profile-founded"
                    type="number"
                    inputMode="numeric"
                    className="field"
                    value={form.founded}
                    onChange={(event) => update('founded', event.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="profile-team" className="field-label">Team size</label>
                  <input
                    id="profile-team"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    className="field"
                    value={form.teamSize}
                    onChange={(event) => update('teamSize', event.target.value)}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="profile-experience" className="field-label">Years in practice</label>
                <input
                  id="profile-experience"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="60"
                  className="field"
                  value={form.experience}
                  onChange={(event) => update('experience', event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="profile-phone" className="field-label">Studio phone</label>
                <input
                  id="profile-phone"
                  type="tel"
                  inputMode="tel"
                  className="field"
                  maxLength={18}
                  placeholder="+91 98XXX XXXXX"
                  value={form.phone}
                  onChange={(event) => update('phone', event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="profile-coa" className="field-label">COA registration</label>
                <input
                  id="profile-coa"
                  type="text"
                  className="field"
                  maxLength={40}
                  placeholder="COA/YYYY/… — or “Verification pending”"
                  value={form.coaReg}
                  onChange={(event) => update('coaReg', event.target.value)}
                />
                <p className="field-hint">Shown as a verified badge only when a registration number is on file.</p>
              </div>
              <div>
                <label htmlFor="profile-iiid" className="field-label">IIID membership</label>
                <input
                  id="profile-iiid"
                  type="text"
                  className="field"
                  maxLength={40}
                  placeholder="IIID-XX-0000 — or “Not provided”"
                  value={form.iiidId}
                  onChange={(event) => update('iiidId', event.target.value)}
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="border border-line bg-stone-50 p-5 sm:p-7">
            <legend className="sr-only">Work and positioning</legend>
            <p className="eyebrow text-ink-muted">03 · Work &amp; positioning</p>

            <div className="mt-5">
              <p className="field-label">Specialisations <span className="normal-case tracking-normal">(choose up to six)</span></p>
              <div className="flex flex-wrap gap-2">
                {SPECIALIZATION_OPTIONS.map((item) => {
                  const active = form.specializations.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleList('specializations', item)}
                      aria-pressed={active}
                      className={`border px-3 py-2 font-sans text-[10px] font-medium uppercase tracking-[0.12em] transition-colors duration-300 ${
                        active
                          ? 'border-ink bg-ink text-stone-50'
                          : 'border-line bg-stone-50 text-ink-muted hover:border-ink hover:text-ink'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <p className="field-label">Design styles <span className="normal-case tracking-normal">(choose up to six)</span></p>
              <div className="flex flex-wrap gap-2">
                {STYLES.map((item) => {
                  const active = form.styles.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleList('styles', item)}
                      aria-pressed={active}
                      className={`border px-3 py-2 font-sans text-[10px] font-medium uppercase tracking-[0.12em] transition-colors duration-300 ${
                        active
                          ? 'border-clay bg-clay text-stone-50'
                          : 'border-line bg-stone-50 text-ink-muted hover:border-clay hover:text-clay-deep'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 grid gap-x-5 gap-y-5 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-budgetMin" className="field-label">Typical budget from (₹ Lakhs)</label>
                <input
                  id="profile-budgetMin"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  className="field"
                  value={form.budgetMin}
                  onChange={(event) => update('budgetMin', event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="profile-budgetMax" className="field-label">Typical budget up to (₹ Lakhs)</label>
                <input
                  id="profile-budgetMax"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  className="field"
                  value={form.budgetMax}
                  onChange={(event) => update('budgetMax', event.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="profile-services" className="field-label">Services offered</label>
                <textarea
                  id="profile-services"
                  rows={4}
                  className="field"
                  placeholder={'One service per line\nFull-home interiors\nAdaptive reuse'}
                  value={form.services}
                  onChange={(event) => update('services', event.target.value)}
                />
                <p className="field-hint">One service per line, up to eight.</p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="profile-awards" className="field-label">Recognition &amp; awards</label>
                <textarea
                  id="profile-awards"
                  rows={4}
                  className="field"
                  placeholder={'One award or publication per line\nIIID Anchor Award — Residential Interiors, 2025'}
                  value={form.awards}
                  onChange={(event) => update('awards', event.target.value)}
                />
                <p className="field-hint">One per line, up to six. Leave blank if none are listed yet.</p>
              </div>
            </div>
          </fieldset>
        </div>

        {/* Cover image column */}
        <div className="lg:col-span-4">
          <div className="border border-line bg-stone-50 p-5 sm:p-6 lg:sticky lg:top-32">
            <p className="eyebrow text-ink-muted">Cover photograph</p>
            <div className="mt-4 aspect-[4/5] w-full overflow-hidden border border-line bg-stone-200">
              {previewOk ? (
                <SmartImage src={form.coverImage} alt="Studio cover preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                  <ImageIcon size={24} strokeWidth={1.3} className="text-clay" aria-hidden="true" />
                  <p className="mt-3 font-display text-[22px] leading-tight text-ink">Add a secure image URL</p>
                  <p className="mt-1.5 font-sans text-[11.5px] leading-relaxed text-ink-muted">
                    Use an https:// photograph of your strongest built work.
                  </p>
                </div>
              )}
            </div>
            <label htmlFor="profile-cover" className="field-label mt-5">
              Cover image URL (https)
            </label>
            <input
              id="profile-cover"
              type="url"
              inputMode="url"
              className="field"
              maxLength={600}
              placeholder="https://images.unsplash.com/photo-…"
              value={form.coverImage}
              onChange={(event) => update('coverImage', event.target.value)}
            />
            <p className="field-hint">
              This image leads your directory card and public profile. Only https:// URLs are accepted.
            </p>
            <ImageUploadField
              value={form.coverImage}
              onChange={(value) => update('coverImage', value)}
              label="Upload a cover image"
              hint="The file is stored in the media bucket and the returned secure URL is used here."
            />

            <div className="mt-6 border-t border-line pt-5">
              {error && (
                <p className="mb-4 border border-clay/30 bg-clay-wash px-4 py-3 font-sans text-[12px] leading-relaxed text-clay-deep" role="alert">
                  {error}
                </p>
              )}
              {savedAt && !error && (
                <p className="mb-4 flex items-start gap-2 border border-forest/25 bg-[#E9EFEA] px-4 py-3 font-sans text-[12px] leading-relaxed text-forest" role="status">
                  <CheckCircle2 size={14} strokeWidth={1.7} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Profile saved at {formatDateTime(savedAt)}. Your public page has been updated.
                </p>
              )}
              <div className="flex flex-col gap-2.5">
                <button type="submit" disabled={busy} className="btn btn-primary w-full">
                  <span className="relative z-10">{busy ? 'Saving…' : 'Save profile'}</span>
                  {busy ? (
                    <Loader2 size={15} className="relative z-10 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save size={15} className="relative z-10" aria-hidden="true" />
                  )}
                </button>
                <button type="button" onClick={handleReset} disabled={busy} className="btn btn-outline btn-sm w-full">
                  <span className="relative z-10">Discard changes</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

export default function DesignerDashboard() {
  const {
    db,
    user,
    designerProfile,
    sendInquiryMessage,
    updateInquiryStatus,
    updateDesignerProfile,
    addProject,
    updateProject,
    deleteProject,
    updateConsultationStatus,
    markInquiryRead,
    notify,
  } = useApp();
  const { inquiries: allInquiries, projects: allProjects, reviews: allReviews, consultations: allConsultations } = db;
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState('inquiries');
  const [statusFilter, setStatusFilter] = useState('All');
  const [closeTarget, setCloseTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  const profile = designerProfile;
  const profileId = profile?.id;

  const myProjects = useMemo(
    () =>
      allProjects
        .filter((project) => project.designerId === profileId)
        .sort(
          (a, b) =>
            Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
        ),
    [allProjects, profileId],
  );

  const myInquiries = useMemo(
    () =>
      allInquiries
        .filter((inquiry) => inquiry.designerId === profileId)
        .sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime()),
    [allInquiries, profileId],
  );

  const myConsultations = useMemo(
    () =>
      allConsultations
        .filter((consultation) => consultation.designerId === profileId)
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()),
    [allConsultations, profileId],
  );

  const rating = useMemo(() => getRatingSummary(allReviews, profileId), [allReviews, profileId]);

  const counts = useMemo(() => {
    const map = { All: myInquiries.length };
    Object.keys(STATUS_META).forEach((status) => {
      map[status] = myInquiries.filter((inquiry) => inquiry.status === status).length;
    });
    return map;
  }, [myInquiries]);

  const filteredInquiries = useMemo(
    () => (statusFilter === 'All' ? myInquiries : myInquiries.filter((inquiry) => inquiry.status === statusFilter)),
    [myInquiries, statusFilter],
  );

  const requestedId = searchParams.get('inquiry');
  const requestedExists = requestedId && myInquiries.some((inquiry) => inquiry.id === requestedId);
  const activeId = requestedExists ? requestedId : myInquiries[0]?.id || null;
  const activeInquiry = myInquiries.find((inquiry) => inquiry.id === activeId) || null;

  useEffect(() => {
    if (activeInquiry) void markInquiryRead(activeInquiry.id);
  }, [activeInquiry?.id, markInquiryRead]);

  useEffect(() => {
    if (requestedId) setTab('inquiries');
  }, [requestedId]);

  if (!profile) {
    return (
      <section className="bg-stone px-5 py-24">
        <div className="mx-auto max-w-xl text-center">
          <h1 className="font-display text-[42px] leading-none">Studio profile unavailable</h1>
          <p className="mt-4 text-sm text-ink-muted">The studio linked to this account could not be found.</p>
        </div>
      </section>
    );
  }

  const publishedCount = myProjects.filter((project) => project.status === 'published').length;
  const openInquiries = myInquiries.filter((inquiry) => inquiry.status !== 'Closed').length;
  const acceptedCount = myInquiries.filter(
    (inquiry) =>
      inquiry.status === 'Accepted' ||
      (inquiry.timelineHistory || []).some((entry) => entry.status === 'Accepted'),
  ).length;

  function selectInquiry(id) {
    const next = new URLSearchParams(searchParams);
    next.set('inquiry', id);
    setSearchParams(next, { replace: true });
  }

  async function handleSendMessage(inquiryId, body) {
    try {
      const result = await sendInquiryMessage(inquiryId, body);
      if (result?.status && result.status !== activeInquiry?.status) {
        notify('Reply sent. The inquiry is now marked as Responded.');
      } else {
        notify('Reply sent to the client.');
      }
      return true;
    } catch (error) {
      notify(error.message || 'The reply could not be sent.', 'error');
      return false;
    }
  }

  async function handleStatusChange(inquiry, nextStatus, note) {
    try {
      await updateInquiryStatus(inquiry.id, nextStatus, note);
      const messages = {
        Responded: 'Inquiry marked as Responded.',
        Accepted: 'Inquiry accepted. The client can see that you would like to take this project forward.',
        Closed: 'Inquiry closed and archived.',
      };
      notify(messages[nextStatus] || 'Inquiry updated.');
    } catch (error) {
      notify(error.message || 'The status could not be changed.', 'error');
    }
  }

  async function handleConfirmClose() {
    if (!closeTarget) return;
    await handleStatusChange(closeTarget, 'Closed', 'Closed by the studio.');
    setCloseTarget(null);
  }

  async function handleAddProject(payload) {
    await addProject(profile.id, payload);
    notify(`"${payload.title}" is now published on your portfolio.`);
  }

  async function handleEditProject(projectId, payload) {
    if (!projectId) return;
    await updateProject(projectId, payload);
    notify(`"${payload.title}" has been updated on your portfolio.`);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteProject(deleteTarget.id);
      notify(`"${deleteTarget.title}" has been removed from your portfolio.`);
    } catch (error) {
      notify(error.message || 'The project could not be removed.', 'error');
    }
    setDeleteTarget(null);
  }

  async function handleSaveProfile(payload) {
    await updateDesignerProfile(profile.id, payload);
    notify('Studio profile saved. Your public page has been updated.');
  }

  return (
    <>
      <section className="border-b border-line bg-stone pb-10 pt-9 sm:pb-12 sm:pt-12">
        <div className="shell">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="eyebrow flex items-center gap-4 text-clay">
                <span className="h-px w-9 bg-clay" aria-hidden="true" />
                Studio desk · {profile.city}
              </p>
              <h1 className="display-section mt-6 text-[clamp(3rem,6vw,5.8rem)] text-ink">
                {profile.studio}
              </h1>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="inline-flex items-center gap-2">
                  <RatingStars value={rating.average} size={14} />
                  <span className="font-sans text-[12px] font-semibold text-ink">
                    {rating.count ? rating.average.toFixed(1) : 'New'}
                  </span>
                  <span className="font-sans text-[12px] text-ink-muted">
                    ({rating.count} {rating.count === 1 ? 'review' : 'reviews'})
                  </span>
                </span>
                <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                <span className="font-sans text-[12px] text-ink-muted">Signed in as {user.name}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end lg:pb-2">
              <Link to={`/designers/${profile.id}`} className="btn btn-outline btn-sm">
                <span className="relative z-10">View public profile</span>
                <ArrowUpRight size={14} className="relative z-10" aria-hidden="true" />
              </Link>
              <button type="button" onClick={() => setAddOpen(true)} className="btn btn-primary btn-sm">
                <span className="relative z-10">Add project</span>
                <Plus size={14} className="relative z-10" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-stone-50">
        <div className="shell">
          <div className="grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
            <div className="border-b border-line lg:border-b-0">
              <StatCell
                label="Published projects"
                value={String(publishedCount).padStart(2, '0')}
                note={`${myProjects.length} in your portfolio manager`}
                icon={Building2}
              />
            </div>
            <div className="border-b border-l border-line lg:border-b-0 lg:border-l-0">
              <StatCell
                label="Open inquiries"
                value={String(openInquiries).padStart(2, '0')}
                note={`${counts.Pending || 0} awaiting your first reply`}
                icon={MessageSquare}
              />
            </div>
            <div className="border-line">
              <StatCell
                label="Accepted for discussion"
                value={String(acceptedCount).padStart(2, '0')}
                note="Briefs taken forward by the studio"
                icon={CheckCircle2}
              />
            </div>
            <div className="border-l border-line lg:border-l-0">
              <StatCell
                label="Client rating"
                value={rating.count ? rating.average.toFixed(1) : '—'}
                note={`From ${rating.count} published ${rating.count === 1 ? 'review' : 'reviews'}`}
                icon={Star}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-stone pb-20 pt-8 sm:pb-24 sm:pt-10">
        <div className="shell">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-line" role="tablist" aria-label="Designer dashboard sections">
            {TABS.map((item) => {
              const selected = tab === item.id;
              const count = item.id === 'inquiries' ? myInquiries.length : item.id === 'portfolio' ? myProjects.length : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`designer-tab-${item.id}`}
                  aria-selected={selected}
                  aria-controls="designer-tab-panel"
                  onClick={() => setTab(item.id)}
                  className={`relative flex items-baseline gap-2 pb-4 font-sans text-[11px] font-semibold uppercase tracking-editorial transition-colors duration-300 ${
                    selected ? 'text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                  {count !== null && (
                    <span className={`font-display text-[17px] italic tracking-normal ${selected ? 'text-clay' : 'text-stone-400'}`}>
                      {String(count).padStart(2, '0')}
                    </span>
                  )}
                  {selected && (
                    <motion.span
                      layoutId="designer-tab-indicator"
                      className="absolute inset-x-0 -bottom-px h-[2px] bg-clay"
                      transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div id="designer-tab-panel" role="tabpanel" aria-labelledby={`designer-tab-${tab}`} className="mt-8">
              {tab === 'inquiries' && (
                <motion.div
                  key="inquiries"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                >
                  {myInquiries.length === 0 ? (
                    <EmptyState
                      icon={MessageSquare}
                      title="No client briefs yet."
                      description="When a client sends you a brief from your public profile, it lands here with the full context. Replies and status changes stay on one thread."
                      actionLabel="View your public profile"
                      actionTo={`/designers/${profile.id}`}
                    />
                  ) : (
                    <>
                      <div className="no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter inquiries by status">
                        {['All', 'Pending', 'Responded', 'Accepted', 'Closed'].map((status) => {
                          const selected = statusFilter === status;
                          return (
                            <button
                              key={status}
                              type="button"
                              onClick={() => setStatusFilter(status)}
                              aria-pressed={selected}
                              className={`relative shrink-0 overflow-hidden border px-3.5 py-2 font-sans text-[9.5px] font-semibold uppercase tracking-[0.13em] transition-colors duration-300 ${
                                selected
                                  ? 'border-ink text-stone-50'
                                  : 'border-line bg-stone-50 text-ink-muted hover:border-ink hover:text-ink'
                              }`}
                            >
                              {selected && (
                                <motion.span
                                  layoutId="designer-status-filter"
                                  className="absolute inset-0 bg-ink"
                                  transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
                                  aria-hidden="true"
                                />
                              )}
                              <span className="relative z-10">
                                {status === 'All' ? 'All inquiries' : status}
                                <span className="ml-1.5 opacity-60">{counts[status] ?? 0}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-6 grid gap-8 lg:grid-cols-12">
                        {/* Inquiry list */}
                        <div className="lg:col-span-5 xl:col-span-4">
                          {filteredInquiries.length === 0 ? (
                            <div className="border border-dashed border-stone-300 px-5 py-10 text-center">
                              <p className="font-display text-[24px] leading-tight text-ink">
                                No {statusFilter.toLowerCase()} inquiries.
                              </p>
                              <button
                                type="button"
                                onClick={() => setStatusFilter('All')}
                                className="editorial-link mt-4 font-sans text-[10px] font-semibold uppercase tracking-editorial text-clay-deep"
                              >
                                Show all inquiries
                              </button>
                            </div>
                          ) : (
                            <ul className="space-y-2.5">
                              {filteredInquiries.map((inquiry, index) => {
                                const selected = inquiry.id === activeId;
                                const meta = STATUS_META[inquiry.status] || STATUS_META.Pending;
                                return (
                                  <motion.li
                                    key={inquiry.id}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.45, delay: Math.min(index * 0.04, 0.2), ease: EASE_EDITORIAL }}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => selectInquiry(inquiry.id)}
                                      aria-pressed={selected}
                                      className={`group w-full border px-4 py-4 text-left transition-all duration-300 sm:px-5 ${
                                        selected ? 'border-ink bg-ink text-stone-50' : 'border-line bg-stone-50 hover:border-ink'
                                      }`}
                                    >
                                      <div className="flex items-start justify-between gap-3">
                                        <span className="min-w-0">
                                          <span
                                            className={`flex items-center gap-2 font-sans text-[8.5px] font-semibold uppercase tracking-editorial ${
                                              selected ? 'text-clay-light' : 'text-ink-muted'
                                            }`}
                                          >
                                            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                                            {inquiry.status}
                                            <span className="opacity-50">·</span>
                                            {timeAgo(inquiry.updatedAt || inquiry.createdAt)}
                                          </span>
                                          <span className="mt-1.5 block truncate font-display text-[25px] font-semibold leading-none tracking-[-0.02em]">
                                            {inquiry.clientName}
                                          </span>
                                          <span
                                            className={`mt-2 block truncate font-sans text-[11.5px] ${
                                              selected ? 'text-stone-50/65' : 'text-ink-muted'
                                            }`}
                                          >
                                            {inquiry.projectType}
                                          </span>
                                        </span>
                                        <span
                                          className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center border transition-colors ${
                                            selected
                                              ? 'border-clay bg-clay text-stone-50'
                                              : 'border-line text-ink-muted group-hover:border-ink group-hover:text-ink'
                                          }`}
                                        >
                                          <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                                        </span>
                                      </div>
                                      <div
                                        className={`mt-3.5 flex items-center justify-between gap-3 border-t pt-3 font-sans text-[10px] ${
                                          selected ? 'border-stone-50/12 text-stone-50/55' : 'border-line text-ink-muted'
                                        }`}
                                      >
                                        <span>{inquiry.city}</span>
                                        <span className="inline-flex items-center gap-1.5">
                                          <IndianRupee size={10} strokeWidth={1.7} aria-hidden="true" />
                                          {formatLakhs(inquiry.budget)}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5">
                                          <MessageSquare size={10} strokeWidth={1.6} aria-hidden="true" />
                                          {inquiry.messages.length}
                                        </span>
                                      </div>
                                    </button>
                                  </motion.li>
                                );
                              })}
                            </ul>
                          )}
                        </div>

                        {/* Inquiry detail */}
                        <div className="min-w-0 lg:col-span-7 xl:col-span-8">
                          {activeInquiry ? (
                            <div className="border border-line bg-stone-50">
                              <div className="border-b border-line bg-ink p-5 text-stone-50 sm:p-7">
                                <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-3">
                                      <StatusBadge status={activeInquiry.status} />
                                      <span className="font-sans text-[9.5px] uppercase tracking-editorial text-stone-50/55">
                                        Received {formatDate(activeInquiry.createdAt)}
                                      </span>
                                    </div>
                                    <h2 className="mt-4 font-display text-[36px] font-medium leading-[0.98] tracking-[-0.025em] sm:text-[42px]">
                                      {activeInquiry.clientName}
                                    </h2>
                                    <p className="mt-2 font-sans text-[12px] text-stone-50/65">
                                      {activeInquiry.clientEmail} · {activeInquiry.clientPhone}
                                    </p>
                                  </div>

                                  {/* Status actions */}
                                  <div className="flex shrink-0 flex-wrap gap-2">
                                    {activeInquiry.status === 'Pending' && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleStatusChange(
                                            activeInquiry,
                                            'Responded',
                                            'Studio acknowledged the brief and will follow up.',
                                          )
                                        }
                                        className="inline-flex items-center gap-2 border border-stone-50/30 px-4 py-2.5 font-sans text-[9.5px] font-semibold uppercase tracking-[0.15em] text-stone-50 transition-colors duration-300 hover:border-stone-50 hover:bg-stone-50 hover:text-ink"
                                      >
                                        <MessageSquare size={13} strokeWidth={1.6} aria-hidden="true" />
                                        Mark responded
                                      </button>
                                    )}
                                    {(activeInquiry.status === 'Pending' || activeInquiry.status === 'Responded') && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleStatusChange(
                                            activeInquiry,
                                            'Accepted',
                                            'Studio accepted the inquiry and would like to take the project forward.',
                                          )
                                        }
                                        className="inline-flex items-center gap-2 border border-clay bg-clay px-4 py-2.5 font-sans text-[9.5px] font-semibold uppercase tracking-[0.15em] text-stone-50 transition-colors duration-300 hover:border-stone-50 hover:bg-stone-50 hover:text-ink"
                                      >
                                        <CheckCircle2 size={13} strokeWidth={1.6} aria-hidden="true" />
                                        Accept project
                                      </button>
                                    )}
                                    {activeInquiry.status !== 'Closed' && (
                                      <button
                                        type="button"
                                        onClick={() => setCloseTarget(activeInquiry)}
                                        className="inline-flex items-center gap-2 border border-stone-50/25 px-4 py-2.5 font-sans text-[9.5px] font-semibold uppercase tracking-[0.15em] text-stone-50/75 transition-colors duration-300 hover:border-clay-light hover:text-clay-light"
                                      >
                                        <X size={13} strokeWidth={1.6} aria-hidden="true" />
                                        Close
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="p-5 sm:p-7">
                                <StatusTimeline status={activeInquiry.status} />
                                <p className="mt-4 text-center font-sans text-[11.5px] leading-relaxed text-ink-muted">
                                  {STATUS_META[activeInquiry.status]?.description}
                                  {activeInquiry.status === 'Pending' &&
                                    ' Sending a reply below will automatically move it to Responded.'}
                                </p>

                                <dl className="mt-7 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
                                  {[
                                    { label: 'Project type', value: activeInquiry.projectType, icon: Building2 },
                                    { label: 'Location', value: activeInquiry.city, icon: MapPin },
                                    { label: 'Area', value: formatArea(activeInquiry.area), icon: Layers },
                                    { label: 'Budget', value: formatLakhs(activeInquiry.budget), icon: IndianRupee },
                                  ].map((fact) => {
                                    const Icon = fact.icon;
                                    return (
                                      <div key={fact.label} className="bg-stone-50 px-4 py-3.5">
                                        <dt className="flex items-center gap-1.5 font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-ink-muted">
                                          <Icon size={11} strokeWidth={1.6} aria-hidden="true" />
                                          {fact.label}
                                        </dt>
                                        <dd className="mt-1.5 break-words font-sans text-[12px] font-medium leading-snug text-ink">
                                          {fact.value}
                                        </dd>
                                      </div>
                                    );
                                  })}
                                </dl>

                                <p className="mt-5 inline-flex items-center gap-2 font-sans text-[11.5px] text-ink-muted">
                                  <CalendarClock size={13} strokeWidth={1.5} className="text-clay" aria-hidden="true" />
                                  Client hopes to begin: <span className="font-medium text-ink-soft">{activeInquiry.timeline}</span>
                                </p>

                                <div className="mt-6 border-l-2 border-clay/50 bg-stone px-4 py-4 sm:px-5">
                                  <p className="font-sans text-[9px] font-semibold uppercase tracking-editorial text-clay">
                                    The brief
                                  </p>
                                  <p className="mt-2 whitespace-pre-line font-sans text-[13px] leading-[1.85] text-ink-soft">
                                    {activeInquiry.requirements}
                                  </p>
                                </div>

                                <div className="mt-8 border-t border-line pt-7">
                                  <div className="mb-5 flex items-center justify-between gap-4">
                                    <h3 className="font-display text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink">
                                      The conversation
                                    </h3>
                                    <span className="font-sans text-[10px] uppercase tracking-editorial text-ink-muted">
                                      {activeInquiry.messages.length}{' '}
                                      {activeInquiry.messages.length === 1 ? 'message' : 'messages'}
                                    </span>
                                  </div>
                                  <InquiryConversation
                                    key={activeInquiry.id}
                                    inquiry={activeInquiry}
                                    viewerRole="designer"
                                    onSendMessage={(body) => handleSendMessage(activeInquiry.id, body)}
                                  />
                                </div>

                                {(activeInquiry.timelineHistory || []).length > 0 && (
                                  <div className="mt-8 border-t border-line pt-6">
                                    <h3 className="eyebrow text-ink-muted">Status history</h3>
                                    <ol className="mt-4 space-y-3.5">
                                      {[...activeInquiry.timelineHistory]
                                        .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
                                        .map((entry, index) => (
                                          <li key={`${entry.status}-${entry.at}-${index}`} className="flex gap-3.5">
                                            <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center border border-line bg-stone-50">
                                              <span
                                                className={`h-1.5 w-1.5 rounded-full ${
                                                  STATUS_META[entry.status]?.dot || 'bg-stone-400'
                                                }`}
                                                aria-hidden="true"
                                              />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                              <p className="font-sans text-[12px] text-ink-soft">
                                                <span className="font-semibold text-ink">{entry.status}</span>
                                                {' — '}
                                                {entry.note}
                                              </p>
                                              <p className="mt-1 font-sans text-[10px] text-ink-muted">
                                                {entry.by} · {formatDateTime(entry.at)}
                                              </p>
                                            </div>
                                          </li>
                                        ))}
                                    </ol>
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex h-full min-h-[320px] items-center justify-center border border-dashed border-stone-300 px-6 text-center">
                              <div>
                                <Clock size={22} strokeWidth={1.4} className="mx-auto text-clay" aria-hidden="true" />
                                <p className="mt-4 font-display text-[28px] leading-tight text-ink">
                                  Select an inquiry to read the brief.
                                </p>
                                <p className="mt-2 font-sans text-[12.5px] text-ink-muted">
                                  Reply, accept or close it from here.
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {tab === 'portfolio' && (
                <motion.div
                  key="portfolio"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
                    <div>
                      <p className="eyebrow text-clay">Portfolio manager</p>
                      <h2 className="mt-2.5 font-display text-[36px] font-semibold leading-none tracking-[-0.025em] text-ink">
                        {myProjects.length} {myProjects.length === 1 ? 'project' : 'projects'} in your{' '}
                        <span className="font-light italic text-clay">portfolio.</span>
                      </h2>
                      <p className="mt-3 max-w-2xl font-sans text-[13px] leading-relaxed text-ink-muted">
                        Published projects appear on your public profile. Flagged or hidden projects stay here so
                        you can see what the moderation desk has acted on.
                      </p>
                    </div>
                    <button type="button" onClick={() => setAddOpen(true)} className="btn btn-primary btn-sm shrink-0">
                      <span className="relative z-10">Add project</span>
                      <Plus size={14} className="relative z-10" aria-hidden="true" />
                    </button>
                  </div>

                  {myProjects.length === 0 ? (
                    <div className="mt-8">
                      <EmptyState
                        icon={Building2}
                        title="Your portfolio is waiting for its first case file."
                        description="Add a completed project with its area, year, style, location, material palette and a secure cover image. It goes live on your public profile immediately."
                        actionLabel="Add your first project"
                        onAction={() => setAddOpen(true)}
                      />
                    </div>
                  ) : (
                    <div className="mt-8 space-y-4">
                      {myProjects.map((project, index) => {
                        const meta = PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.published;
                        return (
                          <motion.article
                            key={project.id}
                            layout
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.45, delay: Math.min(index * 0.04, 0.2), ease: EASE_EDITORIAL }}
                            className="grid gap-0 border border-line bg-stone-50 sm:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]"
                          >
                            <div className="relative aspect-[16/10] overflow-hidden bg-stone-200 sm:aspect-auto sm:h-full sm:min-h-[210px]">
                              <SmartImage
                                src={project.image}
                                alt={`${project.title} — cover`}
                                className="absolute inset-0 h-full w-full object-cover"
                              />
                              {project.featured && (
                                <span className="absolute left-0 top-0 bg-clay px-3 py-2 font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-stone-50">
                                  Featured
                                </span>
                              )}
                            </div>
                            <div className="flex flex-col p-5 sm:p-6">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">
                                    <span>{project.category}</span>
                                    <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                                    <span>{project.style}</span>
                                    <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                                    <span>{project.year}</span>
                                  </div>
                                  <h3 className="mt-2 font-display text-[30px] font-semibold leading-[1.0] tracking-[-0.02em] text-ink">
                                    {project.title}
                                  </h3>
                                  <p className="mt-1.5 font-sans text-[11.5px] text-ink-muted">
                                    {project.location} · {formatArea(project.area)}
                                  </p>
                                </div>
                                <span className={`badge shrink-0 ${meta.badge}`}>
                                  {project.status === 'published' && <BadgeCheck size={12} strokeWidth={1.7} aria-hidden="true" />}
                                  {project.status === 'flagged' && <Flag size={12} strokeWidth={1.7} aria-hidden="true" />}
                                  {project.status === 'hidden' && <EyeOff size={12} strokeWidth={1.7} aria-hidden="true" />}
                                  {meta.label}
                                </span>
                              </div>

                              <p className="mt-3 line-clamp-2 font-sans text-[12.5px] leading-relaxed text-ink-muted">
                                {project.description}
                              </p>

                              <div className="mt-3.5 flex flex-wrap gap-1.5">
                                {(project.materials || []).slice(0, 5).map((material) => (
                                  <span key={material} className="chip !px-2.5 !py-1 !text-[9px]">
                                    {material}
                                  </span>
                                ))}
                              </div>

                              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 sm:mt-5">
                                <p className="font-sans text-[10.5px] leading-relaxed text-ink-muted">
                                  {meta.note}
                                </p>
                                <div className="flex shrink-0 items-center gap-2">
                                  <Link
                                    to={`/designers/${profile.id}#portfolio`}
                                    className="inline-flex items-center gap-1.5 border border-line px-3 py-2 font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-ink transition-colors hover:border-ink"
                                  >
                                    View on profile
                                    <ArrowUpRight size={12} strokeWidth={1.6} aria-hidden="true" />
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => setEditTarget(project)}
                                    className="inline-flex items-center gap-1.5 border border-line px-3 py-2 font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-ink transition-colors hover:border-ink hover:bg-ink hover:text-stone-50"
                                  >
                                    <PencilLine size={12} strokeWidth={1.6} aria-hidden="true" />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(project)}
                                    className="inline-flex items-center gap-1.5 border border-line px-3 py-2 font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-ink-muted transition-colors hover:border-clay hover:bg-clay-wash hover:text-clay-deep"
                                  >
                                    <Trash2 size={12} strokeWidth={1.6} aria-hidden="true" />
                                    Remove
                                  </button>
                                </div>
                              </div>
                            </div>
                          </motion.article>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {tab === 'visits' && (
                <motion.div
                  key="visits"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                >
                  <div className="border border-line bg-stone-50 p-5 sm:p-7">
                    <p className="eyebrow text-clay">Site visits</p>
                    <h2 className="mt-2.5 font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">
                      Client visit requests
                    </h2>
                    <p className="mt-3 max-w-2xl font-sans text-[13px] leading-relaxed text-ink-muted">
                      Confirm a scheduled visit, complete it, or decline a request that no longer fits the practice.
                    </p>
                  </div>
                  {myConsultations.length === 0 ? (
                    <div className="mt-6 border border-dashed border-stone-300 px-5 py-8 text-center">
                      <p className="font-display text-[24px] leading-tight text-ink">No site visit requests yet.</p>
                    </div>
                  ) : (
                    <div className="mt-6 space-y-3">
                      {myConsultations.map((consultation) => (
                        <article key={consultation.id} className="border border-line bg-stone-50 p-5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-sans text-[10px] font-semibold uppercase tracking-editorial text-ink-muted">
                                {consultation.clientName} · {consultation.preferredDate}
                              </p>
                              <h3 className="mt-1 font-display text-[24px] font-semibold leading-tight text-ink">{consultation.preferredSlot}</h3>
                              <p className="mt-1 font-sans text-[11px] text-ink-muted">{consultation.mode}</p>
                            </div>
                            <span className={`badge ${consultation.status === 'Confirmed' || consultation.status === 'Completed' ? 'border-[#C9D5CC] bg-[#E9EFEA] text-forest' : consultation.status === 'Requested' ? 'border-[#E4D2BF] bg-[#F6EDE3] text-[#8A4B12]' : 'border-line bg-stone text-ink-muted'}`}>
                              {consultation.status}
                            </span>
                          </div>
                          {consultation.notes && <p className="mt-3 font-sans text-[12.5px] leading-relaxed text-ink-muted">{consultation.notes}</p>}
                          {(consultation.status === 'Requested' || consultation.status === 'Confirmed') && (
                            <div className="mt-4 flex flex-wrap gap-2">
                              {consultation.status === 'Requested' && (
                                <>
                                  <button type="button" onClick={() => updateConsultationStatus(consultation.id, 'Confirmed')} className="border border-forest/30 bg-[#E9EFEA] px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-forest">Confirm</button>
                                  <button type="button" onClick={() => updateConsultationStatus(consultation.id, 'Declined')} className="border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">Decline</button>
                                </>
                              )}
                              {consultation.status === 'Confirmed' && (
                                <>
                                  <button type="button" onClick={() => updateConsultationStatus(consultation.id, 'Completed')} className="border border-forest/30 bg-[#E9EFEA] px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-forest">Complete</button>
                                  <button type="button" onClick={() => updateConsultationStatus(consultation.id, 'Cancelled')} className="border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">Cancel</button>
                                </>
                              )}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {tab === 'profile' && (
                <motion.div
                  key="profile"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                >
                  <ProfileForm profile={profile} onSave={handleSaveProfile} />
                </motion.div>
              )}
          </div>
        </div>
      </section>

      <ProjectFormModal open={addOpen} onClose={() => setAddOpen(false)} onSubmit={handleAddProject} />
      <ProjectFormModal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} onSubmit={handleEditProject} initialProject={editTarget} />

      <ConfirmDialog
        open={Boolean(closeTarget)}
        title="Close this inquiry?"
        description={
          closeTarget
            ? `The thread with ${closeTarget.clientName} will be archived. The full history remains visible to both sides, but neither can reply after closing.`
            : ''
        }
        confirmLabel="Close inquiry"
        cancelLabel="Keep it open"
        onConfirm={handleConfirmClose}
        onClose={() => setCloseTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this project?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” will be permanently removed from your portfolio and from your public profile. This cannot be undone.`
            : ''
        }
        confirmLabel="Remove project"
        cancelLabel="Keep project"
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
