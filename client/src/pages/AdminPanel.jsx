import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flag,
  FolderOpen,
  IndianRupee,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Percent,
  Phone,
  RotateCcw,
  Ruler,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import SmartImage from '../components/SmartImage';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import RatingStars from '../components/RatingStars';
import { useApp } from '../context/AppContext';
import { CITIES, EASE_EDITORIAL, INQUIRY_STATUSES, ROLE_LABELS, STATUS_META } from '../lib/constants';
import {
  formatArea,
  formatDate,
  formatDateTime,
  formatLakhs,
  getRatingSummary,
  initials,
  timeAgo,
} from '../lib/format';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'Users' },
  { id: 'portfolios', label: 'Portfolios' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'reports', label: 'Reports' },
  { id: 'activity', label: 'Activity log' },
];

const ROLE_BADGE = {
  client: 'border-[#D9D2C6] bg-[#EFECE6] text-ink-soft',
  mediator: 'border-[#E4D2BF] bg-[#F6EDE3] text-[#8A4B12]',
  admin: 'border-ink bg-ink text-stone-50',
};

const PROJECT_STATUS_META = {
  published: {
    label: 'Published',
    badge: 'border-[#C9D5CC] bg-[#E9EFEA] text-forest',
    icon: BadgeCheck,
  },
  flagged: {
    label: 'Flagged',
    badge: 'border-[#E4D2BF] bg-[#F6EDE3] text-[#8A4B12]',
    icon: Flag,
  },
  hidden: {
    label: 'Hidden',
    badge: 'border-line bg-stone text-ink-muted',
    icon: EyeOff,
  },
};

const REPORT_STATUS_META = {
  open: { label: 'Open', badge: 'border-[#E4D2BF] bg-[#F6EDE3] text-[#8A4B12]' },
  resolved: { label: 'Resolved', badge: 'border-[#C9D5CC] bg-[#E9EFEA] text-forest' },
  dismissed: { label: 'Dismissed', badge: 'border-line bg-stone text-ink-muted' },
};

function KpiCard({ index, label, value, note, icon: Icon, accent = false }) {
  return (
    <div className={`relative overflow-hidden border p-5 sm:p-6 ${accent ? 'border-ink bg-ink text-stone-50' : 'border-line bg-stone-50'}`}>
      <span
        className={`pointer-events-none absolute -right-3 -top-5 select-none font-display text-[104px] font-semibold leading-none tracking-[-0.06em] ${
          accent ? 'text-stone-50/[0.05]' : 'text-ink/[0.035]'
        }`}
        aria-hidden="true"
      >
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className="relative flex items-center justify-between gap-3">
        <p className={`font-sans text-[8.5px] font-semibold uppercase tracking-editorial ${accent ? 'text-clay-light' : 'text-clay'}`}>
          {label}
        </p>
        <Icon size={15} strokeWidth={1.5} className={accent ? 'text-clay-light' : 'text-clay'} aria-hidden="true" />
      </div>
      <p className="relative mt-4 font-display text-[52px] font-semibold leading-none tracking-[-0.04em] sm:text-[58px]">
        {value}
      </p>
      <p className={`relative mt-3 font-sans text-[11px] leading-relaxed ${accent ? 'text-stone-50/60' : 'text-ink-muted'}`}>
        {note}
      </p>
    </div>
  );
}

function PanelHeading({ eyebrow, title, description, children }) {
  return (
    <div className="flex flex-col justify-between gap-5 border-b border-line pb-6 lg:flex-row lg:items-end">
      <div>
        <p className="eyebrow text-clay">{eyebrow}</p>
        <h2 className="mt-2.5 font-display text-[36px] font-semibold leading-none tracking-[-0.025em] text-ink sm:text-[40px]">
          {title}
        </h2>
        {description && (
          <p className="mt-3 max-w-2xl font-sans text-[13px] leading-relaxed text-ink-muted">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}

function csvEscape(value) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(filename, rows, columns) {
  const lines = [columns.join(',')];
  for (const row of rows) {
    lines.push(columns.map((column) => csvEscape(row[column] ?? '')).join(','));
  }
  const blob = new Blob([`${lines.join('\n')}\n`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function SiteVisitChart({ visits = [] }) {
  const days = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    const key = date.toISOString().slice(0, 10);
    days.push({
      key,
      label: new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' }).format(date),
      count: visits.filter((visit) => (visit.createdAt || '').slice(0, 10) === key).length,
    });
  }
  const max = Math.max(1, ...days.map((day) => day.count));
  const recent = days.slice(-7);
  const recentTotal = recent.reduce((sum, day) => sum + day.count, 0);
  const uniqueVisitors = new Set(
    visits.map((visit) => visit.visitorId).filter(Boolean),
  ).size;
  const pathCounts = new Map();
  visits.forEach((visit) => {
    if (!visit.path) return;
    pathCounts.set(visit.path, (pathCounts.get(visit.path) || 0) + 1);
  });
  const topPaths = [...pathCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  return (
    <div className="border border-line bg-stone-50 p-5 sm:p-7">
      <p className="eyebrow text-clay">Analytics</p>
      <h3 className="mt-2.5 font-display text-[28px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">
        Page visits
      </h3>
      <p className="mt-2 max-w-md font-sans text-[12px] leading-relaxed text-ink-muted">
        {visits.length} tracked visits total · {uniqueVisitors} unique visitors · {recentTotal} in the last 7 days.
      </p>
      {topPaths.length > 0 && (
        <p className="mt-2 max-w-md font-sans text-[12px] leading-relaxed text-ink-muted">
          Top routes: {topPaths.map(([path, count]) => `${path} (${count})`).join(', ')}.
        </p>
      )}
      <div className="mt-6 flex h-40 items-end gap-1">
        {days.map((day) => (
          <div key={day.key} className="flex flex-1 flex-col items-center gap-1" title={`${day.label}: ${day.count} visits`}>
            <div className="flex h-28 w-full items-end">
              <div
                className="w-full bg-ink"
                style={{ height: `${Math.max(2, (day.count / max) * 100)}%` }}
              />
            </div>
            <span className="font-sans text-[8px] text-ink-muted">{day.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReportResolutionModal({ action, onClose, onSubmit }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const report = action?.report;
  const resolution = action?.resolution;

  useEffect(() => {
    if (action) {
      setNote('');
      setError('');
      setBusy(false);
    }
  }, [action]);

  if (!report || !resolution) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (note.trim().length < 5) {
      setError('Add a short note explaining the outcome (at least 5 characters).');
      return;
    }
    if (note.trim().length > 300) {
      setError('Keep the note under 300 characters.');
      return;
    }
    setBusy(true);
    try {
      await onSubmit(report.id, resolution, note);
      onClose();
    } catch (submitError) {
      setError(submitError.message || 'The report could not be updated.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={Boolean(action)} onClose={onClose} labelledBy="report-resolution-title" size="max-w-lg">
      <div className="p-7 sm:p-9">
        <p className="eyebrow text-clay">Moderation desk</p>
        <h2 id="report-resolution-title" className="mt-3 pr-10 font-display text-[36px] leading-[1.0] tracking-[-0.02em] text-ink">
          {resolution === 'resolved' ? 'Resolve this report' : 'Dismiss this report'}
        </h2>
        <p className="mt-3 font-sans text-[13px] leading-relaxed text-ink-muted">
          {resolution === 'resolved'
            ? 'Use this when the report is valid and you have taken or recommended action. The note is stored in the audit log.'
            : 'Use this when the report does not need action. The note is stored in the audit log.'}
        </p>

        <div className="mt-5 border border-line bg-stone px-4 py-4">
          <p className="font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">Reported item</p>
          <p className="mt-1.5 font-display text-[24px] font-semibold leading-tight text-ink">{report.targetLabel}</p>
          <p className="mt-1.5 font-sans text-[11.5px] text-ink-muted">
            {report.reason} · reported by {report.reporterName}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6">
          <label htmlFor="resolution-note" className="field-label">
            Resolution note
          </label>
          <textarea
            id="resolution-note"
            rows={4}
            maxLength={300}
            className="field"
            placeholder={
              resolution === 'resolved'
                ? 'e.g. Verified with the studio; project year corrected and portfolio re-published.'
                : 'e.g. Studio supplied the original site photographs; no policy breach found.'
            }
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              if (error) setError('');
            }}
            aria-invalid={Boolean(error)}
          />
          <div className="mt-2 flex items-start justify-between gap-4">
            <p className="field-hint !mt-0">Minimum 5 characters. Stored permanently on the report.</p>
            <span className="shrink-0 font-sans text-[10.5px] text-ink-muted">{note.length}/300</span>
          </div>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="btn btn-outline btn-sm">
              <span className="relative z-10">Cancel</span>
            </button>
            <button type="submit" disabled={busy} className={`btn btn-sm ${resolution === 'resolved' ? 'btn-primary' : 'btn-clay'}`}>
              <span className="relative z-10">
                {busy ? 'Saving…' : resolution === 'resolved' ? 'Mark resolved' : 'Dismiss report'}
              </span>
              {busy ? (
                <Loader2 size={14} className="relative z-10 animate-spin" aria-hidden="true" />
              ) : resolution === 'resolved' ? (
                <CheckCircle2 size={14} className="relative z-10" aria-hidden="true" />
              ) : (
                <Ban size={14} className="relative z-10" aria-hidden="true" />
              )}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

export default function AdminPanel() {
  const {
    db,
    user,
    adminSetUserStatus,
    adminUpgradeToMediator,
    adminDeleteUser,
    adminSetProjectStatus,
    adminSetListingFeatured,
    adminSetListingListed,
    adminDemoteMediator,
    adminSetReviewStatus,
    adminDeleteReview,
    adminResolveReport,
    notify,
  } = useApp();
  const {
    users,
    designers,
    projects,
    inquiries,
    reviews,
    reports,
    activityLogs,
    siteVisits = [],
  } = db;

  const [tab, setTab] = useState('overview');
  const [userQuery, setUserQuery] = useState('');
  const [userRole, setUserRole] = useState('all');
  const [projectQuery, setProjectQuery] = useState('');
  const [projectStatus, setProjectStatus] = useState('all');
  const [reportFilter, setReportFilter] = useState('all');
  const [reviewFilter, setReviewFilter] = useState('all');
  const [activityQuery, setActivityQuery] = useState('');
  const [userAction, setUserAction] = useState(null);
  const [reportAction, setReportAction] = useState(null);

  const designerById = useMemo(() => new Map(designers.map((designer) => [designer.id, designer])), [designers]);
  const userById = useMemo(() => new Map(users.map((account) => [account.id, account])), [users]);
  const projectById = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects]);
  const reviewById = useMemo(() => new Map(reviews.map((review) => [review.id, review])), [reviews]);

  const openReports = useMemo(() => reports.filter((report) => report.status === 'open'), [reports]);

  const filteredActivityLogs = useMemo(() => {
    const needle = activityQuery.trim().toLowerCase();
    if (!needle) return activityLogs;
    return activityLogs.filter((log) =>
      [log.action, log.actorName, log.targetType, log.targetLabel].join(' ').toLowerCase().includes(needle),
    );
  }, [activityLogs, activityQuery]);

  // ---------- KPI calculations (all derived from live state) ----------
  const clientUsers = useMemo(() => users.filter((account) => account.role === 'client'), [users]);
  const activeClients = useMemo(() => clientUsers.filter((account) => account.status === 'active'), [clientUsers]);
  const registeredDesigners = useMemo(() => users.filter((account) => account.role === 'mediator').length, [users]);
  const publishedProjects = useMemo(() => projects.filter((project) => project.status === 'published').length, [projects]);
  const flaggedProjects = useMemo(() => projects.filter((project) => project.status === 'flagged').length, [projects]);
  const hiddenProjects = useMemo(() => projects.filter((project) => project.status === 'hidden').length, [projects]);

  const engagedClients = useMemo(() => {
    const engaged = new Set();
    inquiries.forEach((inquiry) => engaged.add(inquiry.clientId));
    reviews.forEach((review) => engaged.add(review.clientId));
    clientUsers.forEach((account) => {
      if ((account.savedDesigners || []).length > 0) engaged.add(account.id);
    });
    return activeClients.filter((account) => engaged.has(account.id)).length;
  }, [inquiries, reviews, clientUsers, activeClients]);

  const engagementRate = activeClients.length ? Math.round((engagedClients / activeClients.length) * 100) : 0;

  const convertedInquiries = useMemo(
    () =>
      inquiries.filter(
        (inquiry) =>
          inquiry.status === 'Accepted' ||
          (inquiry.timelineHistory || []).some((entry) => entry.status === 'Accepted'),
      ),
    [inquiries],
  );
  const conversionRate = inquiries.length ? Math.round((convertedInquiries.length / inquiries.length) * 100) : 0;

  const pipeline = useMemo(
    () =>
      INQUIRY_STATUSES.map((status) => ({
        status,
        count: inquiries.filter((inquiry) => inquiry.status === status).length,
      })),
    [inquiries],
  );

  const cityDistribution = useMemo(() => {
    const max = Math.max(1, ...CITIES.map((city) => designers.filter((item) => item.city === city).length));
    return CITIES.map((city) => {
      const count = designers.filter((item) => item.city === city).length;
      const projectsInCity = projects.filter(
        (project) => designerById.get(project.designerId)?.city === city && project.status === 'published',
      ).length;
      return { city, count, projectsInCity, percent: Math.round((count / max) * 100) };
    });
  }, [designers, projects, designerById]);

  const averageRating = useMemo(() => {
    const all = designers.map((designer) => getRatingSummary(reviews, designer.id)).filter((item) => item.count > 0);
    if (all.length === 0) return '—';
    const totalCount = all.reduce((sum, item) => sum + item.count, 0);
    const weighted = all.reduce((sum, item) => sum + item.average * item.count, 0);
    return (weighted / totalCount).toFixed(1);
  }, [designers, reviews]);

  const suspendedUsers = useMemo(() => users.filter((account) => account.status === 'suspended').length, [users]);

  // ---------- Users ----------
  const filteredUsers = useMemo(() => {
    const needle = userQuery.trim().toLowerCase();
    return users
      .filter((account) => {
        if (userRole !== 'all' && account.role !== userRole) return false;
        if (!needle) return true;
        return [account.name, account.email, account.city, account.phone]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [users, userQuery, userRole]);

  function askUserAction(type, target) {
    setUserAction({ type, user: target });
  }

  async function handleConfirmUserAction() {
    if (!userAction) return;
    const { type, user: target } = userAction;
    try {
      if (type === 'delete') {
        await adminDeleteUser(target.id);
        notify(`${target.name}'s account and related records have been deleted.`);
      } else if (type === 'upgrade') {
        await adminUpgradeToMediator(target.id);
        notify(
          `${target.name} is now a mediator. Their desk updates live — ask them to complete their studio profile.`,
        );
      } else {
        const nextStatus = type === 'suspend' ? 'suspended' : 'active';
        await adminSetUserStatus(target.id, nextStatus);
        notify(
          nextStatus === 'suspended'
            ? `${target.name}'s account has been suspended.`
            : `${target.name}'s account has been reactivated.`,
        );
      }
    } catch (error) {
      notify(error.message || 'The action could not be completed.', 'error');
    }
    setUserAction(null);
  }

  const userActionCopy = useMemo(() => {
    if (!userAction) return null;
    const target = userAction.user;
    if (userAction.type === 'delete') {
      return {
        title: 'Delete this account?',
        description: `This permanently removes ${target.name} (${target.email}). For a mediator this also deletes their studio profile, projects, reviews and inquiries; for a client it removes their inquiries and reviews. This cannot be undone.`,
        confirmLabel: 'Delete permanently',
        tone: 'danger',
      };
    }
    if (userAction.type === 'upgrade') {
      return {
        title: 'Upgrade this client to a mediator?',
        description: `${target.name} (${target.email}) will get a public studio profile and a mediator desk where they can publish properties and reply to client briefs. Their client account and history stay intact. Confirm only after the WhatsApp request has been verified.`,
        confirmLabel: 'Upgrade to mediator',
        tone: 'primary',
      };
    }
    if (userAction.type === 'suspend') {
      return {
        title: 'Suspend this account?',
        description: `${target.name} (${target.email}) will be signed out and blocked from signing in until reactivated. Their profile and records stay intact.`,
        confirmLabel: 'Suspend account',
        tone: 'danger',
      };
    }
    return {
      title: 'Reactivate this account?',
      description: `${target.name} (${target.email}) will be able to sign in again with their existing credentials.`,
      confirmLabel: 'Reactivate account',
      tone: 'primary',
    };
  }, [userAction]);

  // ---------- Portfolios ----------
  const filteredProjects = useMemo(() => {
    const needle = projectQuery.trim().toLowerCase();
    return projects
      .filter((project) => {
        if (projectStatus !== 'all' && project.status !== projectStatus) return false;
        if (!needle) return true;
        const studio = designerById.get(project.designerId)?.studio || '';
        return [project.title, project.location, project.style, project.category, studio]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [projects, designerById, projectQuery, projectStatus]);

  async function handleProjectStatus(project, nextStatus) {
    if (project.status === nextStatus) return;
    try {
      await adminSetProjectStatus(project.id, nextStatus);
      const labels = {
        published: 'published',
        flagged: 'flagged for review',
        hidden: 'hidden from public view',
      };
      notify(`“${project.title}” is now ${labels[nextStatus]}.`);
    } catch (error) {
      notify(error.message || 'The portfolio status could not be changed.', 'error');
    }
  }

  async function handleListingFeature(listingId, designer, featured) {
    try {
      await adminSetListingFeatured(listingId, featured);
      notify(featured ? `“${designer.studio}” is featured.` : `“${designer.studio}” is no longer featured.`);
    } catch (error) {
      notify(error.message || 'The studio feature state could not be updated.', 'error');
    }
  }

  async function handleListingListed(listingId, designer, listed) {
    try {
      await adminSetListingListed(listingId, listed);
      notify(listed ? `“${designer.studio}” is listed.` : `“${designer.studio}” is hidden from public viewing.`);
    } catch (error) {
      notify(error.message || 'The studio visibility could not be updated.', 'error');
    }
  }

  async function handleDemote(user) {
    try {
      await adminDemoteMediator(user.id);
      notify(`${user.name} is now a client account and their studio is unlisted.`);
    } catch (error) {
      notify(error.message || 'The account could not be demoted.', 'error');
    }
  }

  // ---------- Reports ----------
  const filteredReports = useMemo(
    () => (reportFilter === 'all' ? reports : reports.filter((report) => report.status === reportFilter)),
    [reports, reportFilter],
  );

  const reportCounts = useMemo(
    () => ({
      all: reports.length,
      open: reports.filter((report) => report.status === 'open').length,
      resolved: reports.filter((report) => report.status === 'resolved').length,
      dismissed: reports.filter((report) => report.status === 'dismissed').length,
    }),
    [reports],
  );

  const filteredReviews = useMemo(
    () => (reviewFilter === 'all' ? reviews : reviews.filter((review) => review.status === reviewFilter)),
    [reviews, reviewFilter],
  );

  async function handleReviewStatus(review, status) {
    try {
      await adminSetReviewStatus(review.id, status);
      const labels = { pending: 'Pending moderation', published: 'Published', hidden: 'Hidden' };
      notify(`“${review.title}” is now ${labels[status]}.`);
    } catch (error) {
      notify(error.message || 'The review status could not be updated.', 'error');
    }
  }

  async function handleDeleteReview(review) {
    try {
      await adminDeleteReview(review.id);
      notify(`The review “${review.title}” has been deleted.`);
    } catch (error) {
      notify(error.message || 'The review could not be deleted.', 'error');
    }
  }

  async function handleResolveReport(reportId, resolution, note) {
    await adminResolveReport(reportId, resolution, note);
    notify(resolution === 'resolved' ? 'Report marked as resolved.' : 'Report dismissed.');
  }

  function reportTargetLink(report) {
    if (report.targetType === 'designer') {
      return designerById.has(report.targetId) ? `/designers/${report.targetId}` : null;
    }
    if (report.targetType === 'project') {
      const project = projectById.get(report.targetId);
      return project ? `/designers/${project.designerId}#portfolio` : null;
    }
    if (report.targetType === 'review') {
      const review = reviewById.get(report.targetId);
      return review ? `/designers/${review.designerId}#reviews` : null;
    }
    return null;
  }

  function exportUsersCsv() {
    const columns = ['id', 'name', 'email', 'role', 'status', 'city'];
    const rows = users.map((account) => ({
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
      status: account.status,
      city: account.city || '',
    }));
    downloadCsv('vastu-users.csv', rows, columns);
  }

  return (
    <>
      {/* Header */}
      <section className="border-b border-line bg-stone pb-10 pt-9 sm:pb-12 sm:pt-12">
        <div className="shell">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="eyebrow flex items-center gap-4 text-clay">
                <span className="h-px w-9 bg-clay" aria-hidden="true" />
                Admin command panel
              </p>
              <h1 className="display-section mt-6 text-[clamp(3rem,6vw,5.8rem)] text-ink">
                The <span className="font-light italic text-clay">moderation desk.</span>
              </h1>
              <p className="mt-5 max-w-2xl font-sans text-[14px] leading-[1.85] text-ink-muted">
                Platform health, account management, portfolio moderation and the audit trail — in one place. Every
                action here is recorded in the activity log.
              </p>
            </div>
            <div className="lg:col-span-4 lg:pb-2">
              <div className="border border-line bg-stone-50 p-4 lg:ml-auto lg:max-w-xs">
                <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-ink-muted">
                  Signed in as
                </p>
                <p className="mt-1.5 font-display text-[22px] font-semibold leading-none text-ink">{user.name}</p>
                <p className="mt-1.5 break-all font-sans text-[11px] text-ink-muted">{user.email}</p>
                <span className="badge mt-3 border-ink bg-ink text-stone-50">
                  <ShieldAlert size={12} strokeWidth={1.7} aria-hidden="true" />
                  Administrator
                </span>
                <button
                  type="button"
                  onClick={exportUsersCsv}
                  className="btn btn-outline btn-sm mt-4"
                >
                  <span className="relative z-10">Export users CSV</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KPI strip */}
      <section className="border-b border-line bg-stone-50">
        <div className="shell py-8 sm:py-10">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow text-ink-muted">Portal KPIs · live from Supabase</p>
            <p className="font-sans text-[10.5px] text-ink-muted">
              {formatDateTime(new Date().toISOString())}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <KpiCard
              index={0}
              label="Registered mediators"
              value={String(registeredDesigners).padStart(2, '0')}
              note={`${designers.length} studio profiles listed across ${CITIES.length} cities`}
              icon={Ruler}
            />
            <KpiCard
              index={1}
              label="Portfolios uploaded"
              value={String(projects.length).padStart(2, '0')}
              note={`${publishedProjects} published · ${flaggedProjects} flagged · ${hiddenProjects} hidden`}
              icon={FolderOpen}
            />
            <KpiCard
              index={2}
              label="Client inquiries"
              value={String(inquiries.length).padStart(2, '0')}
              note={`${pipeline[0]?.count || 0} pending · ${pipeline[1]?.count || 0} responded · ${pipeline[2]?.count || 0} accepted`}
              icon={MessageSquare}
            />
            <KpiCard
              index={3}
              label="Engagement rate"
              value={`${engagementRate}%`}
              note={`${engagedClients} of ${activeClients.length} active clients have sent a brief, saved a studio or reviewed one`}
              icon={TrendingUp}
            />
            <KpiCard
              index={4}
              label="Inquiry → project conversion"
              value={`${conversionRate}%`}
              note={`${convertedInquiries.length} of ${inquiries.length} inquiries reached “Accepted”`}
              icon={Percent}
              accent
            />
          </div>
        </div>
      </section>

      {/* Tabs + content */}
      <section className="bg-stone pb-20 pt-8 sm:pb-24 sm:pt-10">
        <div className="shell">
          <div className="no-scrollbar -mx-1 flex items-center gap-x-7 overflow-x-auto border-b border-line px-1" role="tablist" aria-label="Admin sections">
            {TABS.map((item) => {
              const selected = tab === item.id;
              const badge =
                item.id === 'users'
                  ? users.length
                  : item.id === 'portfolios'
                    ? projects.length
                    : item.id === 'reports'
                      ? openReports.length
                      : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`admin-tab-${item.id}`}
                  aria-selected={selected}
                  aria-controls="admin-tab-panel"
                  onClick={() => setTab(item.id)}
                  className={`relative flex shrink-0 items-baseline gap-2 pb-4 font-sans text-[11px] font-semibold uppercase tracking-editorial transition-colors duration-300 ${
                    selected ? 'text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                  {badge !== null && (
                    <span
                      className={`font-display text-[17px] italic tracking-normal ${
                        item.id === 'reports' && badge > 0 ? 'text-clay' : selected ? 'text-clay' : 'text-stone-400'
                      }`}
                    >
                      {String(badge).padStart(2, '0')}
                    </span>
                  )}
                  {selected && (
                    <motion.span
                      layoutId="admin-tab-indicator"
                      className="absolute inset-x-0 -bottom-px h-[2px] bg-clay"
                      transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div id="admin-tab-panel" role="tabpanel" aria-labelledby={`admin-tab-${tab}`} className="mt-9">
              {/* ================= OVERVIEW ================= */}
              {tab === 'overview' && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                  className="grid gap-6 lg:grid-cols-12"
                >
                  {/* Pipeline */}
                  <div className="border border-line bg-stone-50 p-5 sm:p-7 lg:col-span-7">
                    <PanelHeading
                      eyebrow="Inquiry pipeline"
                      title="Where briefs stand"
                      description="The full client inquiry funnel, from first brief to accepted project and archive."
                    />
                    <div className="mt-7 space-y-5">
                      {pipeline.map((entry) => {
                        const meta = STATUS_META[entry.status];
                        const percent = inquiries.length ? Math.round((entry.count / inquiries.length) * 100) : 0;
                        return (
                          <div key={entry.status}>
                            <div className="flex items-baseline justify-between gap-4">
                              <span className="inline-flex items-center gap-2 font-sans text-[11px] font-semibold uppercase tracking-editorial text-ink">
                                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                                {entry.status}
                              </span>
                              <span className="font-sans text-[11.5px] text-ink-muted">
                                <span className="font-display text-[22px] font-semibold text-ink">{entry.count}</span>{' '}
                                briefs · {percent}%
                              </span>
                            </div>
                            <div className="mt-2.5 h-1.5 overflow-hidden bg-stone-200">
                              <motion.div
                                className="h-full origin-left bg-clay"
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: percent / 100 }}
                                transition={{ duration: 0.9, ease: EASE_EDITORIAL }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-8 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
                      {[
                        { label: 'Converted briefs', value: `${convertedInquiries.length}`, note: 'Reached Accepted' },
                        { label: 'Average rating', value: averageRating, note: `${reviews.length} published reviews` },
                        { label: 'Suspended accounts', value: String(suspendedUsers), note: `${users.length} total accounts` },
                        { label: 'Site visits', value: String(siteVisits.length), note: 'Recent tracked page visits' },
                      ].map((item) => (
                        <div key={item.label} className="bg-stone-50 px-4 py-4">
                          <p className="font-sans text-[8.5px] font-semibold uppercase tracking-editorial text-ink-muted">
                            {item.label}
                          </p>
                          <p className="mt-2 font-display text-[30px] font-semibold leading-none text-ink">{item.value}</p>
                          <p className="mt-1.5 font-sans text-[10px] text-ink-muted">{item.note}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* City distribution */}
                  <div className="border border-line bg-stone-50 p-5 sm:p-7 lg:col-span-5">
                    <PanelHeading
                      eyebrow="Directory footprint"
                      title="Studios by city"
                      description="Registered practices and published projects in each city."
                    />
                    <ul className="mt-7 space-y-5">
                      {cityDistribution.map((row) => (
                        <li key={row.city}>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="inline-flex items-center gap-2 font-sans text-[12px] font-medium text-ink">
                              <MapPin size={12} strokeWidth={1.6} className="text-clay" aria-hidden="true" />
                              {row.city}
                            </span>
                            <span className="font-sans text-[10.5px] text-ink-muted">
                              <span className="font-semibold text-ink">{row.count}</span>{' '}
                              {row.count === 1 ? 'studio' : 'studios'} · {row.projectsInCity} projects
                            </span>
                          </div>
                          <div className="mt-2 h-[3px] overflow-hidden bg-stone-200">
                            <motion.div
                              className="h-full origin-left bg-ink"
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: row.percent / 100 }}
                              transition={{ duration: 0.9, ease: EASE_EDITORIAL }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Page visits */}
                  <div className="lg:col-span-7">
                    <SiteVisitChart visits={siteVisits} />
                  </div>

                  {/* Open reports */}
                  <div className="border border-line bg-stone-50 p-5 sm:p-7 lg:col-span-7">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
                      <div>
                        <p className="eyebrow text-clay">Moderation queue</p>
                        <h3 className="mt-2 font-display text-[30px] font-semibold leading-none tracking-[-0.02em] text-ink">
                          {openReports.length} open {openReports.length === 1 ? 'report' : 'reports'}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setReportFilter('open');
                          setTab('reports');
                        }}
                        className="editorial-link font-sans text-[10px] font-semibold uppercase tracking-editorial text-ink"
                      >
                        Open the queue
                        <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                      </button>
                    </div>
                    {openReports.length === 0 ? (
                      <div className="mt-6 flex items-center gap-4 border border-dashed border-stone-300 px-5 py-6">
                        <CheckCircle2 size={22} strokeWidth={1.4} className="shrink-0 text-forest" aria-hidden="true" />
                        <p className="font-sans text-[12.5px] leading-relaxed text-ink-muted">
                          The moderation queue is clear. New reports from clients appear here immediately.
                        </p>
                      </div>
                    ) : (
                      <ul className="mt-2 divide-y divide-line">
                        {openReports.slice(0, 4).map((report) => (
                          <li key={report.id} className="py-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="font-display text-[22px] font-semibold leading-tight text-ink">
                                  {report.targetLabel}
                                </p>
                                <p className="mt-1 font-sans text-[11px] text-ink-muted">
                                  {report.reason} · {report.reporterName} · {timeAgo(report.createdAt)}
                                </p>
                              </div>
                              <div className="flex shrink-0 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setReportAction({ report, resolution: 'resolved' })}
                                  className="border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink transition-colors hover:border-ink hover:bg-ink hover:text-stone-50"
                                >
                                  Resolve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setReportAction({ report, resolution: 'dismissed' })}
                                  className="border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted transition-colors hover:border-clay hover:text-clay-deep"
                                >
                                  Dismiss
                                </button>
                              </div>
                            </div>
                            <p className="mt-2 font-sans text-[12px] leading-relaxed text-ink-muted">{report.details}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Recent activity */}
                  <div className="border border-line bg-ink p-5 text-stone-50 sm:p-7 lg:col-span-5">
                    <div className="flex items-start justify-between gap-4 border-b border-stone-50/12 pb-5">
                      <div>
                        <p className="eyebrow text-clay-light">Audit trail</p>
                        <h3 className="mt-2 font-display text-[30px] font-semibold leading-none tracking-[-0.02em]">Recent activity</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('activity')}
                        className="editorial-link font-sans text-[10px] font-semibold uppercase tracking-editorial text-stone-50"
                      >
                        View all
                        <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                      </button>
                    </div>
                    <ul className="mt-2 divide-y divide-stone-50/10">
                      {activityLogs.slice(0, 6).map((log) => (
                        <li key={log.id} className="py-3.5">
                          <p className="font-sans text-[12px] leading-relaxed text-stone-50/85">{log.action}</p>
                          <p className="mt-1 font-sans text-[10px] text-stone-50/40">
                            {log.actorName} · {log.targetLabel} · {timeAgo(log.createdAt)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              )}

              {/* ================= USERS ================= */}
              {tab === 'users' && (
                <motion.div
                  key="users"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                >
                  <PanelHeading
                    eyebrow="Account management"
                    title="Registered users"
                    description="Clients, mediators and administrators. Every new signup starts as a client; upgrade verified WhatsApp requests to mediator here. Suspending an account signs the person out and blocks new sign-ins; deleting an account cascades their records."
                  >
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search size={15} strokeWidth={1.5} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                        <input
                          type="search"
                          value={userQuery}
                          onChange={(event) => setUserQuery(event.target.value)}
                          placeholder="Search name, email, city…"
                          aria-label="Search users"
                          className="field w-full py-3 pl-10 pr-4 sm:w-72"
                        />
                      </div>
                      <select
                        aria-label="Filter users by role"
                        value={userRole}
                        onChange={(event) => setUserRole(event.target.value)}
                        className="field w-auto py-3"
                      >
                        <option value="all">All roles</option>
                        <option value="client">Clients</option>
                        <option value="mediator">Mediators</option>
                        <option value="admin">Admins</option>
                      </select>
                    </div>
                  </PanelHeading>

                  <p className="mt-4 font-sans text-[11.5px] text-ink-muted" aria-live="polite">
                    Showing <span className="font-semibold text-ink">{filteredUsers.length}</span> of {users.length} accounts
                  </p>

                  {filteredUsers.length === 0 ? (
                    <div className="mt-6">
                      <EmptyState
                        icon={Users}
                        title="No accounts match that search."
                        description="Try a different name, email or role filter."
                        actionLabel="Clear filters"
                        onAction={() => {
                          setUserQuery('');
                          setUserRole('all');
                        }}
                      />
                    </div>
                  ) : (
                    <div className="mt-4 overflow-x-auto border border-line bg-stone-50">
                      <table className="table-editorial w-full min-w-[960px]">
                        <thead>
                          <tr>
                            <th scope="col">Account</th>
                            <th scope="col">Role</th>
                            <th scope="col">City</th>
                            <th scope="col">Password</th>
                            <th scope="col">Status</th>
                            <th scope="col">Joined</th>
                            <th scope="col" className="text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredUsers.map((account) => {
                            const isSelf = account.id === user.id;
                            const studio = account.designerId ? designerById.get(account.designerId) : null;
                            return (
                              <tr key={account.id}>
                                <td>
                                  <div className="flex items-center gap-3">
                                    <span
                                      className={`flex h-10 w-10 shrink-0 items-center justify-center border font-display text-[14px] font-semibold ${
                                        account.role === 'admin'
                                          ? 'border-ink bg-ink text-stone-50'
                                          : 'border-line bg-stone text-clay-deep'
                                      }`}
                                      aria-hidden="true"
                                    >
                                      {initials(account.name)}
                                    </span>
                                    <div className="min-w-0">
                                      <p className="font-sans text-[12.5px] font-semibold text-ink">
                                        {account.name}
                                        {isSelf && (
                                          <span className="ml-2 border border-line px-1.5 py-0.5 font-sans text-[8px] font-semibold uppercase tracking-editorial text-ink-muted">
                                            You
                                          </span>
                                        )}
                                      </p>
                                      <p className="mt-0.5 break-all font-sans text-[11px] text-ink-muted">{account.email}</p>
                                      {studio && (
                                        <p className="mt-0.5 font-sans text-[10.5px] text-clay-deep">{studio.studio}</p>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  <span className={`badge ${ROLE_BADGE[account.role] || ROLE_BADGE.client}`}>
                                    {ROLE_LABELS[account.role] || account.role}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap">{account.city || '—'}</td>
                                <td>
                                  {account.password ? (
                                    <code className="whitespace-nowrap border border-line bg-stone px-2 py-1 font-mono text-[11px] text-ink">
                                      {account.password}
                                    </code>
                                  ) : (
                                    <span className="font-sans text-[10.5px] italic text-ink-muted">Set on next sign-in</span>
                                  )}
                                </td>
                                <td>
                                  <span
                                    className={`badge ${
                                      account.status === 'active'
                                        ? 'border-[#C9D5CC] bg-[#E9EFEA] text-forest'
                                        : 'border-clay/30 bg-clay-wash text-clay-deep'
                                    }`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        account.status === 'active' ? 'bg-forest' : 'bg-clay'
                                      }`}
                                      aria-hidden="true"
                                    />
                                    {account.status === 'active' ? 'Active' : 'Suspended'}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap">{formatDate(account.createdAt)}</td>
                                <td>
                                  <div className="flex items-center justify-end gap-2">
                                    {isSelf ? (
                                      <span className="font-sans text-[10.5px] italic text-ink-muted">Manage from another admin</span>
                                    ) : (
                                      <>
                                        {account.role === 'mediator' && account.status === 'active' && (
                                            <button
                                              type="button"
                                              onClick={() => handleDemote(account)}
                                              className="inline-flex items-center gap-1.5 border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted transition-colors hover:border-clay hover:text-clay-deep"
                                            >
                                              Demote
                                            </button>
                                          )}
                                        {account.role === 'client' && account.status === 'active' && (
                                          <button
                                            type="button"
                                            onClick={() => askUserAction('upgrade', account)}
                                            className="inline-flex items-center gap-1.5 border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink transition-colors hover:border-ink hover:bg-ink hover:text-stone-50"
                                          >
                                            <UserPlus size={12} strokeWidth={1.6} aria-hidden="true" />
                                            Upgrade
                                          </button>
                                        )}
                                        {account.status === 'active' ? (
                                          <button
                                            type="button"
                                            onClick={() => askUserAction('suspend', account)}
                                            className="inline-flex items-center gap-1.5 border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted transition-colors hover:border-clay hover:bg-clay-wash hover:text-clay-deep"
                                          >
                                            <Ban size={12} strokeWidth={1.6} aria-hidden="true" />
                                            Suspend
                                          </button>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => askUserAction('activate', account)}
                                            className="inline-flex items-center gap-1.5 border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-forest transition-colors hover:border-forest hover:bg-[#E9EFEA]"
                                          >
                                            <RotateCcw size={12} strokeWidth={1.6} aria-hidden="true" />
                                            Reactivate
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => askUserAction('delete', account)}
                                          aria-label={`Delete ${account.name}`}
                                          title="Delete account"
                                          className="inline-flex h-[30px] w-[30px] items-center justify-center border border-line text-ink-muted transition-colors hover:border-clay hover:bg-clay-wash hover:text-clay-deep"
                                        >
                                          <Trash2 size={13} strokeWidth={1.6} aria-hidden="true" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </motion.div>
              )}

              {/* ================= PORTFOLIOS ================= */}
              {tab === 'portfolios' && (
                <motion.div
                  key="portfolios"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                >
                  <PanelHeading
                    eyebrow="Portfolio moderation"
                    title="Uploaded projects"
                    description="Flag a project to pull it from public view pending review, hide it permanently, or publish it back to the directory. Flagged and hidden projects stay visible to their studio in the portfolio manager."
                  >
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search size={15} strokeWidth={1.5} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                        <input
                          type="search"
                          value={projectQuery}
                          onChange={(event) => setProjectQuery(event.target.value)}
                          placeholder="Search project, studio, city…"
                          aria-label="Search projects"
                          className="field w-full py-3 pl-10 pr-4 sm:w-72"
                        />
                      </div>
                      <select
                        aria-label="Filter projects by status"
                        value={projectStatus}
                        onChange={(event) => setProjectStatus(event.target.value)}
                        className="field w-auto py-3"
                      >
                        <option value="all">All statuses</option>
                        <option value="published">Published</option>
                        <option value="flagged">Flagged</option>
                        <option value="hidden">Hidden</option>
                      </select>
                    </div>
                  </PanelHeading>

                  <p className="mt-4 font-sans text-[11.5px] text-ink-muted" aria-live="polite">
                    Showing <span className="font-semibold text-ink">{filteredProjects.length}</span> of {projects.length} projects
                  </p>

                  {filteredProjects.length === 0 ? (
                    <div className="mt-6">
                      <EmptyState
                        icon={FolderOpen}
                        title="No projects match that search."
                        description="Try a different title, studio or status filter."
                        actionLabel="Clear filters"
                        onAction={() => {
                          setProjectQuery('');
                          setProjectStatus('all');
                        }}
                      />
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {filteredProjects.map((project) => {
                        const studio = designerById.get(project.designerId);
                        const meta = PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.published;
                        const StatusIcon = meta.icon;
                        return (
                          <article
                            key={project.id}
                            className="grid gap-0 border border-line bg-stone-50 sm:grid-cols-[190px_1fr] lg:grid-cols-[230px_1fr]"
                          >
                            <div className="relative aspect-[16/10] overflow-hidden bg-stone-200 sm:aspect-auto sm:h-full sm:min-h-[180px]">
                              <SmartImage
                                src={project.image}
                                alt={`${project.title} — cover`}
                                className="absolute inset-0 h-full w-full object-cover"
                              />
                            </div>
                            <div className="flex flex-col p-5 sm:p-6">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-clay">
                                    {studio?.studio || 'Unknown studio'} · {studio?.city || '—'}
                                  </p>
                                  <h3 className="mt-1.5 font-display text-[28px] font-semibold leading-[1.0] tracking-[-0.02em] text-ink">
                                    {project.title}
                                  </h3>
                                  <p className="mt-1.5 font-sans text-[11.5px] text-ink-muted">
                                    {project.category} · {project.style} · {project.location} ·{' '}
                                    {formatArea(project.area)} · {project.year}
                                  </p>
                                </div>
                                <span className={`badge shrink-0 ${meta.badge}`}>
                                  <StatusIcon size={12} strokeWidth={1.7} aria-hidden="true" />
                                  {meta.label}
                                </span>
                              </div>

                              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                                <p className="font-sans text-[10.5px] leading-relaxed text-ink-muted">
                                  {project.status === 'published'
                                    ? 'Visible on the public profile and directory.'
                                    : project.status === 'flagged'
                                      ? 'Hidden from the public pending moderation.'
                                      : 'Hidden from public view.'}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {[
                                    { id: 'published', label: 'Publish', icon: Eye },
                                    { id: 'flagged', label: 'Flag', icon: Flag },
                                    { id: 'hidden', label: 'Hide', icon: EyeOff },
                                  ].map((option) => {
                                    const OptionIcon = option.icon;
                                    const active = project.status === option.id;
                                    return (
                                      <button
                                        key={option.id}
                                        type="button"
                                        onClick={() => handleProjectStatus(project, option.id)}
                                        aria-pressed={active}
                                        disabled={active}
                                        className={`inline-flex items-center gap-1.5 border px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial transition-colors duration-300 ${
                                          active
                                            ? 'cursor-default border-ink bg-ink text-stone-50'
                                            : 'border-line bg-stone-50 text-ink-muted hover:border-ink hover:text-ink'
                                        }`}
                                      >
                                        <OptionIcon size={12} strokeWidth={1.6} aria-hidden="true" />
                                        {option.label}
                                      </button>
                                    );
                                  })}
                                  {studio && (
                                    <Link
                                      to={`/designers/${studio.id}#portfolio`}
                                      className="inline-flex items-center gap-1.5 border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink transition-colors hover:border-ink"
                                    >
                                      View
                                      <ArrowUpRight size={12} strokeWidth={1.6} aria-hidden="true" />
                                    </Link>
                                  )}
                                </div>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {/* Studio visibility and feature controls (portfolios tab only) */}
              {tab === 'portfolios' && (
                <div className="mt-8 border border-line bg-stone-50 p-5 sm:p-7">
                  <PanelHeading
                    eyebrow="Studio controls"
                    title="Featured studios"
                    description="Feature practices for the Home section, and list or unlist them from public viewing."
                  />
                  <div className="mt-6 space-y-3">
                    {designers.map((designer) => (
                      <div key={designer.id} className="flex flex-wrap items-center justify-between gap-3 border border-line px-4 py-3">
                        <div className="min-w-0">
                          <p className="font-sans text-[13px] font-semibold text-ink">{designer.studio}</p>
                          <p className="font-sans text-[10.5px] text-ink-muted">
                            {designer.city || '—'} · {designer.listed ? 'Listed' : 'Unlisted'}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleListingFeature(designer.id, designer, !designer.featured)}
                            className="border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink transition-colors hover:border-ink hover:bg-ink hover:text-stone-50"
                          >
                            {designer.featured ? 'Unfeature' : 'Feature'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleListingListed(designer.id, designer, !designer.listed)}
                            className="border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted transition-colors hover:border-clay hover:text-clay-deep"
                          >
                            {designer.listed ? 'Unlist' : 'List'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= REVIEWS ================= */}
              {tab === 'reviews' && (
                <motion.div
                  key="reviews"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                >
                  <PanelHeading
                    eyebrow="Review moderation"
                    title="Client reviews"
                    description="New reviews start as pending. Publish them to the guest book, or hide and remove them."
                  >
                    <div className="flex shrink-0 flex-wrap gap-1.5" role="group" aria-label="Filter reviews">
                      {[
                        { id: 'all', label: 'All' },
                        { id: 'pending', label: 'Pending' },
                        { id: 'published', label: 'Published' },
                        { id: 'hidden', label: 'Hidden' },
                      ].map((item) => {
                        const active = reviewFilter === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setReviewFilter(item.id)}
                            aria-pressed={active}
                            className={`border px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial transition-colors duration-300 ${
                              active ? 'border-ink bg-ink text-stone-50' : 'border-line bg-stone-50 text-ink-muted hover:border-ink hover:text-ink'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </PanelHeading>
                  <p className="mt-4 font-sans text-[11.5px] text-ink-muted" aria-live="polite">
                    Showing <span className="font-semibold text-ink">{filteredReviews.length}</span> of {reviews.length} reviews
                  </p>
                  {filteredReviews.length === 0 ? (
                    <div className="mt-6 border border-dashed border-stone-300 px-5 py-8 text-center">
                      <p className="font-display text-[24px] leading-tight text-ink">No reviews in this view.</p>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {filteredReviews.map((review) => {
                        const studio = designerById.get(review.designerId);
                        return (
                          <article key={review.id} className="border border-line bg-stone-50 p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-clay">
                                  {studio?.studio || 'Studio'}
                                </p>
                                <h3 className="mt-1 font-display text-[26px] font-semibold leading-tight text-ink">
                                  {review.title}
                                </h3>
                                <p className="mt-1 font-sans text-[11px] text-ink-muted">
                                  {review.clientName} · {review.rating}/5
                                </p>
                              </div>
                              <span className={`badge ${review.status === 'published' ? 'border-[#C9D5CC] bg-[#E9EFEA] text-forest' : review.status === 'pending' ? 'border-[#E4D2BF] bg-[#F6EDE3] text-[#8A4B12]' : 'border-line bg-stone text-ink-muted'}`}>
                                {review.status === 'published' ? 'Published' : review.status === 'pending' ? 'Pending' : 'Hidden'}
                              </span>
                            </div>
                            <p className="mt-3 font-sans text-[12.5px] leading-relaxed text-ink-muted">{review.body}</p>
                            <div className="mt-4 flex flex-wrap gap-2">
                              {review.status !== 'published' && (
                                <button type="button" onClick={() => handleReviewStatus(review, 'published')} className="border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink transition-colors hover:border-ink hover:bg-ink hover:text-stone-50">
                                  Publish
                                </button>
                              )}
                              {review.status !== 'hidden' && (
                                <button type="button" onClick={() => handleReviewStatus(review, 'hidden')} className="border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted transition-colors hover:border-clay hover:text-clay-deep">
                                  Hide
                                </button>
                              )}
                              <button type="button" onClick={() => handleDeleteReview(review)} className="border border-line px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted transition-colors hover:border-clay hover:text-clay-deep">
                                Delete
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {/* ================= REPORTS ================= */}
              {tab === 'reports' && (
                <motion.div
                  key="reports"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                >
                  <PanelHeading
                    eyebrow="Moderation desk"
                    title="Reported content"
                    description="Reports submitted by signed-in clients about studios, projects and reviews. Resolve or dismiss each with a short note; every outcome is recorded in the audit trail."
                  >
                    <div className="flex shrink-0 flex-wrap gap-1.5" role="group" aria-label="Filter reports">
                      {[
                        { id: 'all', label: 'All' },
                        { id: 'open', label: 'Open' },
                        { id: 'resolved', label: 'Resolved' },
                        { id: 'dismissed', label: 'Dismissed' },
                      ].map((item) => {
                        const active = reportFilter === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setReportFilter(item.id)}
                            aria-pressed={active}
                            className={`border px-3.5 py-2 font-sans text-[9.5px] font-semibold uppercase tracking-[0.13em] transition-colors duration-300 ${
                              active
                                ? 'border-ink bg-ink text-stone-50'
                                : 'border-line bg-stone-50 text-ink-muted hover:border-ink hover:text-ink'
                            }`}
                          >
                            {item.label} <span className="ml-1 opacity-60">{reportCounts[item.id]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </PanelHeading>

                  {filteredReports.length === 0 ? (
                    <div className="mt-6">
                      <EmptyState
                        icon={ShieldAlert}
                        title="Nothing in this queue."
                        description="Reports appear here when clients flag a studio, project or review from the public pages."
                        actionLabel="Show all reports"
                        onAction={() => setReportFilter('all')}
                      />
                    </div>
                  ) : (
                    <div className="mt-6 space-y-4">
                      {[...filteredReports]
                        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                        .map((report) => {
                          const meta = REPORT_STATUS_META[report.status] || REPORT_STATUS_META.open;
                          const link = reportTargetLink(report);
                          return (
                            <article key={report.id} className="border border-line bg-stone-50 p-5 sm:p-6">
                              <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-3">
                                    <span className={`badge ${meta.badge}`}>
                                      {report.status === 'open' && <AlertTriangle size={12} strokeWidth={1.7} aria-hidden="true" />}
                                      {report.status === 'resolved' && <CheckCircle2 size={12} strokeWidth={1.7} aria-hidden="true" />}
                                      {report.status === 'dismissed' && <Ban size={12} strokeWidth={1.7} aria-hidden="true" />}
                                      {meta.label}
                                    </span>
                                    <span className="font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-clay">
                                      {report.targetType}
                                    </span>
                                    <span className="font-sans text-[10.5px] text-ink-muted">
                                      Reported {formatDate(report.createdAt)} · {timeAgo(report.createdAt)}
                                    </span>
                                  </div>
                                  <h3 className="mt-3 font-display text-[28px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">
                                    {report.targetLabel}
                                  </h3>
                                  <p className="mt-1.5 font-sans text-[11.5px] text-ink-muted">
                                    Reason: <span className="font-medium text-ink-soft">{report.reason}</span> · Reported by{' '}
                                    {report.reporterName}
                                  </p>
                                </div>
                                {link && (
                                  <Link to={link} className="btn btn-outline btn-sm shrink-0">
                                    <span className="relative z-10">View item</span>
                                    <ArrowUpRight size={13} className="relative z-10" aria-hidden="true" />
                                  </Link>
                                )}
                              </div>

                              <p className="mt-4 border-l-2 border-clay/50 bg-stone px-4 py-3.5 font-sans text-[13px] leading-[1.85] text-ink-soft">
                                {report.details}
                              </p>

                              {report.status === 'open' ? (
                                <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                                  <button
                                    type="button"
                                    onClick={() => setReportAction({ report, resolution: 'dismissed' })}
                                    className="inline-flex items-center gap-2 border border-line px-4 py-2.5 font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-ink-muted transition-colors hover:border-ink hover:text-ink"
                                  >
                                    <Ban size={13} strokeWidth={1.6} aria-hidden="true" />
                                    Dismiss
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setReportAction({ report, resolution: 'resolved' })}
                                    className="inline-flex items-center gap-2 border border-ink bg-ink px-4 py-2.5 font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-stone-50 transition-colors hover:border-clay hover:bg-clay"
                                  >
                                    <CheckCircle2 size={13} strokeWidth={1.6} aria-hidden="true" />
                                    Resolve
                                  </button>
                                </div>
                              ) : (
                                <div className="mt-5 border-t border-line pt-4">
                                  <p className="font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">
                                    Outcome
                                  </p>
                                  <p className="mt-1.5 font-sans text-[12.5px] leading-relaxed text-ink-soft">
                                    {report.resolutionNote || 'No note recorded.'}
                                  </p>
                                  <p className="mt-1.5 font-sans text-[10.5px] text-ink-muted">
                                    {report.resolvedBy || 'Administrator'} · {report.resolvedAt ? formatDateTime(report.resolvedAt) : '—'}
                                  </p>
                                </div>
                              )}
                            </article>
                          );
                        })}
                    </div>
                  )}
                </motion.div>
              )}

              {/* ================= ACTIVITY ================= */}
              {tab === 'activity' && (
                <motion.div
                  key="activity"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                >
                  <PanelHeading
                    eyebrow="Audit trail"
                    title="Activity log"
                    description="An append-only record of account, portfolio, inquiry and moderation events, newest first."
                  >
                    <div className="relative">
                      <Search size={15} strokeWidth={1.5} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                      <input
                        type="search"
                        value={activityQuery}
                        onChange={(event) => setActivityQuery(event.target.value)}
                        placeholder="Search activity…"
                        aria-label="Search activity log"
                        className="field w-full py-3 pl-10 pr-4 sm:w-64"
                      />
                    </div>
                  </PanelHeading>
                  <div className="mt-6 border border-line bg-stone-50">
                    <ol className="divide-y divide-line">
                      {filteredActivityLogs.slice(0, 60).map((log, index) => (
                        <li key={log.id} className="flex gap-4 px-5 py-4 sm:gap-6 sm:px-7">
                          <span className="w-7 shrink-0 pt-0.5 text-right font-display text-[17px] italic leading-none text-clay">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="mt-1 hidden h-7 w-7 shrink-0 items-center justify-center border border-line text-ink-muted sm:flex">
                            <Activity size={13} strokeWidth={1.5} aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-sans text-[13px] leading-relaxed text-ink-soft">{log.action}</p>
                            <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-sans text-[10.5px] text-ink-muted">
                              <span className="font-medium text-ink">{log.actorName}</span>
                              <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                              <span className="uppercase tracking-[0.12em]">{log.targetType}</span>
                              <span className="h-1 w-1 rotate-45 bg-clay" aria-hidden="true" />
                              <span>{log.targetLabel}</span>
                              <span className="hidden sm:inline">·</span>
                              <span className="inline-flex items-center gap-1.5">
                                <Clock size={11} strokeWidth={1.6} aria-hidden="true" />
                                {formatDateTime(log.createdAt)}
                              </span>
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <p className="mt-4 font-sans text-[11px] text-ink-muted">
                    Showing the latest {Math.min(filteredActivityLogs.length, 60)} of {filteredActivityLogs.length} recorded events.
                  </p>
                </motion.div>
              )}
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(userAction)}
        title={userActionCopy?.title || ''}
        description={userActionCopy?.description || ''}
        confirmLabel={userActionCopy?.confirmLabel}
        cancelLabel="Cancel"
        tone={userActionCopy?.tone}
        onConfirm={handleConfirmUserAction}
        onClose={() => setUserAction(null)}
      />

      <ReportResolutionModal
        action={reportAction}
        onClose={() => setReportAction(null)}
        onSubmit={handleResolveReport}
      />
    </>
  );
}
