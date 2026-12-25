import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bookmark,
  BookOpenText,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  IndianRupee,
  Layers,
  MapPin,
  MessageSquare,
  PenLine,
  Ruler,
  Star,
  XCircle,
} from 'lucide-react';
import SmartImage from '../components/SmartImage';
import DesignerCard from '../components/DesignerCard';
import EmptyState from '../components/EmptyState';
import StatusTimeline from '../components/StatusTimeline';
import InquiryConversation from '../components/InquiryConversation';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';
import RatingStars from '../components/RatingStars';
import { useApp } from '../context/AppContext';
import { EASE_EDITORIAL, INQUIRY_STATUSES, STATUS_META } from '../lib/constants';
import {
  formatArea,
  formatDate,
  formatDateTime,
  formatLakhs,
  formatBudgetRange,
  timeAgo,
} from '../lib/format';

const TABS = [
  { id: 'inquiries', label: 'Project briefs' },
  { id: 'saved', label: 'Saved studios' },
  { id: 'reviews', label: 'My reviews' },
];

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

export default function ClientDashboard() {
  const {
    db,
    user,
    sendInquiryMessage,
    updateInquiryStatus,
    markInquiryRead,
    notify,
  } = useApp();
  const { designers, inquiries: allInquiries, reviews: allReviews } = db;
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState('inquiries');
  const [statusFilter, setStatusFilter] = useState('All');
  const [closeTarget, setCloseTarget] = useState(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareIds, setCompareIds] = useState([]);
  const detailRef = useRef(null);

  const designerById = useMemo(() => new Map(designers.map((designer) => [designer.id, designer])), [designers]);

  const myInquiries = useMemo(
    () =>
      allInquiries
        .filter((inquiry) => inquiry.clientId === user.id)
        .sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime()),
    [allInquiries, user.id],
  );

  const myReviews = useMemo(
    () =>
      allReviews
        .filter((review) => review.clientId === user.id)
        .sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime()),
    [allReviews, user.id],
  );

  const savedDesigners = useMemo(
    () => (user.savedDesigners || []).map((id) => designerById.get(id)).filter(Boolean),
    [user.savedDesigners, designerById],
  );
  const compareDesigners = compareIds.map((id) => savedDesigners.find((designer) => designer.id === id)).filter(Boolean);

  const requestedId = searchParams.get('inquiry');
  const requestedExists = requestedId && myInquiries.some((inquiry) => inquiry.id === requestedId);
  const activeId = requestedExists ? requestedId : myInquiries[0]?.id || null;
  const activeInquiry = myInquiries.find((inquiry) => inquiry.id === activeId) || null;
  const activeDesigner = activeInquiry ? designerById.get(activeInquiry.designerId) : null;

  useEffect(() => {
    if (activeInquiry) void markInquiryRead(activeInquiry.id);
  }, [activeInquiry?.id, markInquiryRead]);

  // A deep link with ?inquiry=… always opens the briefs tab.
  useEffect(() => {
    if (requestedId) setTab('inquiries');
  }, [requestedId]);

  const counts = useMemo(() => {
    const map = { All: myInquiries.length };
    INQUIRY_STATUSES.forEach((status) => {
      map[status] = myInquiries.filter((inquiry) => inquiry.status === status).length;
    });
    return map;
  }, [myInquiries]);

  const filteredInquiries = useMemo(
    () => (statusFilter === 'All' ? myInquiries : myInquiries.filter((inquiry) => inquiry.status === statusFilter)),
    [myInquiries, statusFilter],
  );

  const openBriefs = myInquiries.filter((inquiry) => inquiry.status !== 'Closed').length;
  const activeConversations = myInquiries.filter(
    (inquiry) => inquiry.status === 'Responded' || inquiry.status === 'Accepted',
  ).length;
  const acceptedProjects = myInquiries.filter(
    (inquiry) =>
      inquiry.status === 'Accepted' ||
      (inquiry.timelineHistory || []).some((entry) => entry.status === 'Accepted'),
  ).length;

  function selectInquiry(id) {
    const next = new URLSearchParams(searchParams);
    next.set('inquiry', id);
    setSearchParams(next, { replace: true });
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.setTimeout(() => {
        detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }

  async function handleSendMessage(inquiryId, body) {
    try {
      await sendInquiryMessage(inquiryId, body);
      notify('Your reply has been sent to the studio.');
      return true;
    } catch (error) {
      notify(error.message || 'The reply could not be sent.', 'error');
      return false;
    }
  }

  async function handleCloseInquiry() {
    if (!closeTarget) return;
    try {
      await updateInquiryStatus(closeTarget.id, 'Closed', 'Closed by the client.');
      notify('The inquiry has been archived to your records.');
      setCloseTarget(null);
    } catch (error) {
      notify(error.message || 'The inquiry could not be closed.', 'error');
      setCloseTarget(null);
    }
  }

  function switchTab(nextTab) {
    setTab(nextTab);
  }

  return (
    <>
      <section className="border-b border-line bg-stone pb-10 pt-9 sm:pb-12 sm:pt-12">
        <div className="shell">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="eyebrow flex items-center gap-4 text-clay">
                <span className="h-px w-9 bg-clay" aria-hidden="true" />
                Client desk
              </p>
              <h1 className="display-section mt-6 text-[clamp(3rem,6vw,5.8rem)] text-ink">
                Good to see you,{' '}
                <span className="font-light italic text-clay">{user.name.split(' ')[0]}.</span>
              </h1>
              <p className="mt-5 max-w-2xl font-sans text-[14px] leading-[1.85] text-ink-muted">
                Your briefs, studio replies, saved practices and reviews live here. Every reply stays on the same
                thread, from first note to handover.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end lg:pb-2">
              <Link to="/designers" className="btn btn-outline btn-sm">
                <span className="relative z-10">Browse studios</span>
                <ArrowUpRight size={14} className="relative z-10" aria-hidden="true" />
              </Link>
              <Link to="/inquiry" className="btn btn-primary btn-sm">
                <span className="relative z-10">New project brief</span>
                <PenLine size={14} className="relative z-10" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-stone-50">
        <div className="shell">
          <div className="grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
            <div className="border-b border-line lg:border-b-0">
              <StatCell
                label="Open briefs"
                value={String(openBriefs).padStart(2, '0')}
                note={`${myInquiries.length} sent in total`}
                icon={PenLine}
              />
            </div>
            <div className="border-b border-l border-line lg:border-b-0 lg:border-l-0">
              <StatCell
                label="In conversation"
                value={String(activeConversations).padStart(2, '0')}
                note="Studios that have replied"
                icon={MessageSquare}
              />
            </div>
            <div className="border-line">
              <StatCell
                label="Accepted for discussion"
                value={String(acceptedProjects).padStart(2, '0')}
                note="Briefs taken forward by a studio"
                icon={CheckCircle2}
              />
            </div>
            <div className="border-l border-line lg:border-l-0">
              <StatCell
                label="Saved studios"
                value={String(savedDesigners.length).padStart(2, '0')}
                note={`${myReviews.length} ${myReviews.length === 1 ? 'review' : 'reviews'} written`}
                icon={Bookmark}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-stone pb-20 pt-8 sm:pb-24 sm:pt-10">
        <div className="shell">
          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-line" role="tablist" aria-label="Client dashboard sections">
            {TABS.map((item) => {
              const selected = tab === item.id;
              const count =
                item.id === 'inquiries'
                  ? myInquiries.length
                  : item.id === 'saved'
                    ? savedDesigners.length
                    : myReviews.length;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`client-tab-${item.id}`}
                  aria-selected={selected}
                  aria-controls="client-tab-panel"
                  onClick={() => switchTab(item.id)}
                  className={`relative flex items-baseline gap-2 pb-4 font-sans text-[11px] font-semibold uppercase tracking-editorial transition-colors duration-300 ${
                    selected ? 'text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                  <span
                    className={`font-display text-[17px] italic tracking-normal ${
                      selected ? 'text-clay' : 'text-stone-400'
                    }`}
                  >
                    {String(count).padStart(2, '0')}
                  </span>
                  {selected && (
                    <motion.span
                      layoutId="client-tab-indicator"
                      className="absolute inset-x-0 -bottom-px h-[2px] bg-clay"
                      transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div id="client-tab-panel" role="tabpanel" aria-labelledby={`client-tab-${tab}`} className="mt-8">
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
                      icon={PenLine}
                      title="No project briefs yet."
                      description="When you find a studio whose work speaks to you, send a proper brief. It will appear here with every reply, status change and next step."
                      actionLabel="Find a studio"
                      actionTo="/designers"
                    />
                  ) : (
                    <>
                      {/* Status filter */}
                      <div className="no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter briefs by status">
                        {['All', ...INQUIRY_STATUSES].map((status) => {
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
                                  layoutId="client-status-filter"
                                  className="absolute inset-0 bg-ink"
                                  transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
                                  aria-hidden="true"
                                />
                              )}
                              <span className="relative z-10">
                                {status === 'All' ? 'All briefs' : status}
                                <span className="ml-1.5 opacity-60">{counts[status] ?? 0}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-6 grid gap-8 lg:grid-cols-12">
                        {/* Brief list */}
                        <div className="lg:col-span-5 xl:col-span-4">
                          {filteredInquiries.length === 0 ? (
                            <div className="border border-dashed border-stone-300 px-5 py-10 text-center">
                              <p className="font-display text-[24px] leading-tight text-ink">
                                No {statusFilter.toLowerCase()} briefs.
                              </p>
                              <button
                                type="button"
                                onClick={() => setStatusFilter('All')}
                                className="editorial-link mt-4 font-sans text-[10px] font-semibold uppercase tracking-editorial text-clay-deep"
                              >
                                Show all briefs
                              </button>
                            </div>
                          ) : (
                            <ul className="space-y-2.5">
                              {filteredInquiries.map((inquiry, index) => {
                                const designer = designerById.get(inquiry.designerId);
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
                                        selected
                                          ? 'border-ink bg-ink text-stone-50'
                                          : 'border-line bg-stone-50 hover:border-ink'
                                      }`}
                                    >
                                      <div className="flex items-start gap-3.5">
                                        <span className="relative hidden h-14 w-16 shrink-0 overflow-hidden bg-stone-200 sm:block">
                                          {designer && (
                                            <SmartImage
                                              src={designer.coverImage}
                                              alt=""
                                              className="h-full w-full object-cover"
                                            />
                                          )}
                                        </span>
                                        <span className="min-w-0 flex-1">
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
                                            {designer?.studio || 'Studio'}
                                          </span>
                                          <span
                                            className={`mt-2 block truncate font-sans text-[11.5px] ${
                                              selected ? 'text-stone-50/65' : 'text-ink-muted'
                                            }`}
                                          >
                                            {inquiry.projectType} · {formatLakhs(inquiry.budget)}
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
                                        <span className="inline-flex items-center gap-1.5">
                                          <MessageSquare size={11} strokeWidth={1.6} aria-hidden="true" />
                                          {inquiry.messages.length}{' '}
                                          {inquiry.messages.length === 1 ? 'message' : 'messages'}
                                        </span>
                                        <span>{formatDate(inquiry.createdAt)}</span>
                                      </div>
                                    </button>
                                  </motion.li>
                                );
                              })}
                            </ul>
                          )}
                        </div>

                        {/* Active brief */}
                        <div ref={detailRef} className="scroll-mt-32 lg:col-span-7 xl:col-span-8">
                          {activeInquiry && activeDesigner ? (
                            <div className="border border-line bg-stone-50">
                              {/* Header */}
                              <div className="relative overflow-hidden border-b border-line bg-ink text-stone-50">
                                <SmartImage
                                  src={activeDesigner.coverImage}
                                  alt=""
                                  className="absolute inset-0 h-full w-full object-cover opacity-25"
                                />
                                <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/90 to-ink/55" />
                                <div className="relative flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-3">
                                      <StatusBadge status={activeInquiry.status} />
                                      <span className="font-sans text-[9.5px] uppercase tracking-editorial text-stone-50/55">
                                        Brief sent {formatDate(activeInquiry.createdAt)}
                                      </span>
                                    </div>
                                    <h2 className="mt-4 font-display text-[36px] font-medium leading-[0.98] tracking-[-0.025em] sm:text-[42px]">
                                      {activeDesigner.studio}
                                    </h2>
                                    <p className="mt-2 font-sans text-[12px] text-stone-50/65">
                                      {activeDesigner.name} · {activeDesigner.city}
                                    </p>
                                  </div>
                                  <div className="flex shrink-0 flex-wrap gap-2">
                                    <Link
                                      to={`/designers/${activeDesigner.id}`}
                                      className="btn btn-outline-light btn-sm"
                                    >
                                      <span className="relative z-10">View studio</span>
                                      <ArrowUpRight size={13} className="relative z-10" aria-hidden="true" />
                                    </Link>
                                    {activeInquiry.status !== 'Closed' && (
                                      <button
                                        type="button"
                                        onClick={() => setCloseTarget(activeInquiry)}
                                        className="inline-flex items-center gap-2 border border-stone-50/25 px-4 py-2.5 font-sans text-[9.5px] font-semibold uppercase tracking-[0.15em] text-stone-50/80 transition-colors duration-300 hover:border-clay-light hover:text-clay-light"
                                      >
                                        <XCircle size={13} strokeWidth={1.6} aria-hidden="true" />
                                        Close inquiry
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="p-5 sm:p-7">
                                {/* Status timeline */}
                                <StatusTimeline status={activeInquiry.status} />
                                <p className="mt-4 text-center font-sans text-[11.5px] leading-relaxed text-ink-muted">
                                  {STATUS_META[activeInquiry.status]?.description}
                                </p>

                                {/* Brief facts */}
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

                                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 font-sans text-[11.5px] text-ink-muted">
                                  <span className="inline-flex items-center gap-1.5">
                                    <CalendarClock size={13} strokeWidth={1.5} className="text-clay" aria-hidden="true" />
                                    Start: <span className="font-medium text-ink-soft">{activeInquiry.timeline}</span>
                                  </span>
                                  <span className="inline-flex items-center gap-1.5">
                                    <Ruler size={13} strokeWidth={1.5} className="text-clay" aria-hidden="true" />
                                    Contact: <span className="font-medium text-ink-soft">{activeInquiry.clientPhone}</span>
                                  </span>
                                </div>

                                <div className="mt-6 border-l-2 border-clay/50 bg-stone px-4 py-4 sm:px-5">
                                  <p className="font-sans text-[9px] font-semibold uppercase tracking-editorial text-clay">
                                    The brief
                                  </p>
                                  <p className="mt-2 whitespace-pre-line font-sans text-[13px] leading-[1.85] text-ink-soft">
                                    {activeInquiry.requirements}
                                  </p>
                                </div>

                                {/* Conversation */}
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
                                    viewerRole="client"
                                    onSendMessage={(body) => handleSendMessage(activeInquiry.id, body)}
                                  />
                                </div>

                                {/* History */}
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
                                  Select a brief to read the thread.
                                </p>
                                <p className="mt-2 font-sans text-[12.5px] text-ink-muted">
                                  Every reply, status change and note stays together here.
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

              {tab === 'saved' && (
                <motion.div
                  key="saved"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                >
                  {savedDesigners.length === 0 ? (
                    <EmptyState
                      icon={Bookmark}
                      title="Nothing saved yet."
                      description="Tap “Save studio” on any profile and it will wait for you here while you compare practices, budgets and styles."
                      actionLabel="Browse the directory"
                      actionTo="/designers"
                    />
                  ) : (
                    <>
                      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
                        <div>
                          <p className="eyebrow text-clay">Your shortlist</p>
                          <h2 className="mt-2 font-display text-[34px] font-semibold leading-none tracking-[-0.02em] text-ink">
                            {savedDesigners.length} saved {savedDesigners.length === 1 ? 'studio' : 'studios'}
                          </h2>
                        </div>
                        <p className="max-w-md font-sans text-[12px] leading-relaxed text-ink-muted sm:text-right">
                          Saved studios stay on your account across devices. Open a profile to send a brief or
                          remove it from your list.
                        </p>
                      </div>
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            setCompareIds(savedDesigners.slice(0, 3).map((designer) => designer.id));
                            setCompareOpen(true);
                          }}
                          className="btn btn-outline btn-sm"
                        >
                          Compare saved
                        </button>
                      </div>
                      <div className="mt-9 grid gap-x-7 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
                        {savedDesigners.map((designer, index) => (
                          <DesignerCard
                            key={designer.id}
                            designer={designer}
                            reviews={allReviews}
                            index={index}
                            aspect="aspect-[4/5]"
                          />
                        ))}
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {tab === 'reviews' && (
                <motion.div
                  key="reviews"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
                >
                  {myReviews.length === 0 ? (
                    <EmptyState
                      icon={Star}
                      title="You have not written a review yet."
                      description="Worked with a studio from the directory? A short, honest note helps the next client brief with confidence. Reviews are editable at any time."
                      actionLabel="Find a studio to review"
                      actionTo="/designers"
                    />
                  ) : (
                    <>
                      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
                        <div>
                          <p className="eyebrow text-clay">Your guest-book notes</p>
                          <h2 className="mt-2 font-display text-[34px] font-semibold leading-none tracking-[-0.02em] text-ink">
                            {myReviews.length} {myReviews.length === 1 ? 'review' : 'reviews'} published
                          </h2>
                        </div>
                        <p className="max-w-md font-sans text-[12px] leading-relaxed text-ink-muted sm:text-right">
                          One review per studio. Open a studio profile and update your note whenever your experience
                          changes.
                        </p>
                      </div>

                      <div className="mt-8 space-y-5">
                        {myReviews.map((review) => {
                          const designer = designerById.get(review.designerId);
                          return (
                            <article key={review.id} className="border border-line bg-stone-50 p-5 sm:p-7">
                              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                <div className="flex items-start gap-3.5">
                                  <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-line bg-stone text-clay">
                                    <BookOpenText size={18} strokeWidth={1.4} aria-hidden="true" />
                                  </span>
                                  <div>
                                    <p className="font-sans text-[9.5px] font-semibold uppercase tracking-editorial text-clay">
                                      Review for {designer?.studio || 'a studio'}
                                    </p>
                                    <h3 className="mt-2 font-display text-[28px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">
                                      {review.title}
                                    </h3>
                                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                      <RatingStars value={review.rating} size={14} />
                                      <span className="font-sans text-[10.5px] text-ink-muted">
                                        {review.projectTitle || 'General collaboration'} ·{' '}
                                        {formatDate(review.updatedAt || review.createdAt)}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                {designer && (
                                  <Link
                                    to={`/designers/${designer.id}#reviews`}
                                    className="btn btn-outline btn-sm shrink-0"
                                  >
                                    <span className="relative z-10">Edit on studio page</span>
                                    <ArrowUpRight size={13} className="relative z-10" aria-hidden="true" />
                                  </Link>
                                )}
                              </div>
                              <p className="mt-5 border-t border-line pt-5 font-sans text-[13.5px] leading-[1.9] text-ink-muted">
                                {review.body}
                              </p>
                            </article>
                          );
                        })}
                      </div>
                    </>
                  )}
                </motion.div>
              )}
          </div>
        </div>
      </section>

      <Modal open={compareOpen} onClose={() => setCompareOpen(false)} labelledBy="compare-saved" size="max-w-3xl">
        <div className="p-6 pt-8 sm:p-8">
          <p className="eyebrow text-clay">Saved studios</p>
          <h2 id="compare-saved" className="mt-3 font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">
            Compare your <span className="font-light italic text-clay">shortlist.</span>
          </h2>
          {compareDesigners.length === 0 ? (
            <p className="mt-4 font-sans text-[13px] text-ink-muted">Select studios from the list to compare.</p>
          ) : (
            <div className="mt-6 overflow-x-auto border border-line bg-stone-50">
              <table className="w-full min-w-[620px] text-left">
                <thead>
                  <tr className="bg-stone">
                    <th scope="col" className="px-4 py-3 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">Studio</th>
                    <th scope="col" className="px-4 py-3 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">City</th>
                    <th scope="col" className="px-4 py-3 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">Budget</th>
                    <th scope="col" className="px-4 py-3 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">Experience</th>
                    <th scope="col" className="px-4 py-3 font-sans text-[9px] font-semibold uppercase tracking-editorial text-ink-muted">Styles</th>
                  </tr>
                </thead>
                <tbody>
                  {compareDesigners.map((designer) => (
                    <tr key={designer.id}>
                      <td className="whitespace-nowrap border-t border-line bg-stone-50 px-4 py-3 font-sans text-[12px] font-semibold text-ink">{designer.studio}</td>
                      <td className="whitespace-nowrap border-t border-line bg-stone-50 px-4 py-3 font-sans text-[12px] text-ink-muted">{designer.city || '—'}</td>
                      <td className="whitespace-nowrap border-t border-line bg-stone-50 px-4 py-3 font-sans text-[12px] text-ink-muted">{formatBudgetRange(designer.budgetMin, designer.budgetMax)}</td>
                      <td className="whitespace-nowrap border-t border-line bg-stone-50 px-4 py-3 font-sans text-[12px] text-ink-muted">{designer.experience} yrs</td>
                      <td className="border-t border-line bg-stone-50 px-4 py-3 font-sans text-[12px] text-ink-muted">{designer.styles.join(', ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-6 flex justify-end">
            <button type="button" onClick={() => setCompareOpen(false)} className="btn btn-outline btn-sm">Close</button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog
        open={Boolean(closeTarget)}
        title="Close this inquiry?"
        description={
          closeTarget
            ? `The thread with ${designerById.get(closeTarget.designerId)?.studio || 'the studio'} will be archived. The full history stays on your dashboard, but neither side can reply after closing.`
            : ''
        }
        confirmLabel="Close inquiry"
        cancelLabel="Keep it open"
        onConfirm={handleCloseInquiry}
        onClose={() => setCloseTarget(null)}
      />
    </>
  );
}
