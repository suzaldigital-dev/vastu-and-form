/**
 * Converts rows from the Supabase (snake_case) schema into the camelCase shape
 * the portal UI already consumes, and back again for writes.
 */

const array = (value) => (Array.isArray(value) ? value : []);
const numberOr = (value, fallback = 0) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

export function userFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name || '',
    email: row.email || '',
    role: row.role || 'client',
    status: row.status || 'active',
    phone: row.phone || '',
    city: row.city || '',
    savedDesigners: array(row.saved_designers),
    designerId: row.designer_id || null,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at || null,
    password: row.password_plain || '',
  };
}

export function listingFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name || '',
    studio: row.studio || '',
    monogram: row.monogram || 'VF',
    tagline: row.tagline || '',
    expertise: row.expertise || 'Architecture & Interior Design',
    specializations: array(row.specializations),
    bio: row.bio || '',
    city: row.city || '',
    state: row.state || '',
    experience: numberOr(row.experience),
    budgetMin: numberOr(row.budget_min),
    budgetMax: numberOr(row.budget_max),
    styles: array(row.styles),
    coverImage: row.cover_image || '',
    featured: Boolean(row.featured),
    listed: row.listed === undefined ? true : Boolean(row.listed),
    founded: numberOr(row.founded, new Date().getFullYear()),
    teamSize: numberOr(row.team_size, 1),
    coaReg: row.coa_reg || '',
    iiidId: row.iiid_id || '',
    email: row.email || '',
    phone: row.phone || '',
    awards: array(row.awards),
    services: array(row.services),
    popularity: numberOr(row.popularity),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listingToRow(designer) {
  return {
    id: designer.id,
    user_id: designer.userId,
    name: designer.name || '',
    studio: designer.studio || '',
    monogram: designer.monogram || 'VF',
    tagline: designer.tagline || '',
    expertise: designer.expertise || 'Architecture & Interior Design',
    specializations: array(designer.specializations),
    bio: designer.bio || '',
    city: designer.city || '',
    state: designer.state || '',
    experience: numberOr(designer.experience),
    budget_min: numberOr(designer.budgetMin),
    budget_max: numberOr(designer.budgetMax),
    styles: array(designer.styles),
    cover_image: designer.coverImage || '',
    featured: Boolean(designer.featured),
    listed: designer.listed === undefined ? true : Boolean(designer.listed),
    founded: numberOr(designer.founded, new Date().getFullYear()),
    team_size: numberOr(designer.teamSize, 1),
    coa_reg: designer.coaReg || '',
    iiid_id: designer.iiidId || '',
    email: designer.email || '',
    phone: designer.phone || '',
    awards: array(designer.awards),
    services: array(designer.services),
    popularity: numberOr(designer.popularity),
    created_at: designer.createdAt || new Date().toISOString(),
    updated_at: designer.updatedAt || new Date().toISOString(),
  };
}

export function inquiryReadFromRow(row) {
  if (!row) return null;
  return {
    inquiryId: row.inquiry_id,
    userId: row.user_id,
    lastReadAt: row.last_read_at || null,
  };
}

export function consultationFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    designerId: row.designer_id,
    clientId: row.client_id,
    clientName: row.client_name || '',
    clientEmail: row.client_email || '',
    clientPhone: row.client_phone || '',
    preferredDate: row.preferred_date || '',
    preferredSlot: row.preferred_slot || '',
    mode: row.mode || 'In-person',
    notes: row.notes || '',
    status: row.status || 'Requested',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function consultationToRow(consultation) {
  return {
    id: consultation.id,
    designer_id: consultation.designerId,
    client_id: consultation.clientId,
    client_name: consultation.clientName || '',
    client_email: consultation.clientEmail || '',
    client_phone: consultation.clientPhone || '',
    preferred_date: consultation.preferredDate,
    preferred_slot: consultation.preferredSlot,
    mode: consultation.mode || 'In-person',
    notes: consultation.notes || '',
    status: consultation.status || 'Requested',
    created_at: consultation.createdAt || new Date().toISOString(),
    updated_at: consultation.updatedAt || new Date().toISOString(),
  };
}

export function projectFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    designerId: row.designer_id,
    title: row.title || '',
    category: row.category || '',
    style: row.style || '',
    location: row.location || '',
    area: numberOr(row.area),
    year: numberOr(row.year, new Date().getFullYear()),
    description: row.description || '',
    image: row.image || '',
    materials: array(row.materials),
    gallery: array(row.gallery),
    status: row.status || 'published',
    featured: Boolean(row.featured),
    createdAt: row.created_at,
    moderatedAt: row.moderated_at || null,
  };
}

export function projectToRow(project) {
  return {
    id: project.id,
    designer_id: project.designerId,
    title: project.title || '',
    category: project.category || '',
    style: project.style || '',
    location: project.location || '',
    area: numberOr(project.area),
    year: numberOr(project.year, new Date().getFullYear()),
    description: project.description || '',
    image: project.image || '',
    materials: array(project.materials),
    gallery: array(project.gallery),
    status: project.status || 'published',
    featured: Boolean(project.featured),
    created_at: project.createdAt || new Date().toISOString(),
    moderated_at: project.moderatedAt || null,
  };
}

export function inquiryFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    designerId: row.designer_id,
    clientId: row.client_id,
    clientName: row.client_name || '',
    clientEmail: row.client_email || '',
    clientPhone: row.client_phone || '',
    projectType: row.project_type || '',
    city: row.city || '',
    area: numberOr(row.area),
    budget: numberOr(row.budget),
    timeline: row.timeline || '',
    requirements: row.requirements || '',
    status: row.status || 'Pending',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    timelineHistory: array(row.timeline_history),
    messages: array(row.messages),
  };
}

export function inquiryToRow(inquiry) {
  return {
    id: inquiry.id,
    designer_id: inquiry.designerId,
    client_id: inquiry.clientId,
    client_name: inquiry.clientName || '',
    client_email: inquiry.clientEmail || '',
    client_phone: inquiry.clientPhone || '',
    project_type: inquiry.projectType || '',
    city: inquiry.city || '',
    area: numberOr(inquiry.area),
    budget: numberOr(inquiry.budget),
    timeline: inquiry.timeline || '',
    requirements: inquiry.requirements || '',
    status: inquiry.status || 'Pending',
    timeline_history: array(inquiry.timelineHistory),
    messages: array(inquiry.messages),
    created_at: inquiry.createdAt || new Date().toISOString(),
    updated_at: inquiry.updatedAt || new Date().toISOString(),
  };
}

export function reviewFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    designerId: row.designer_id,
    clientId: row.client_id,
    clientName: row.client_name || '',
    rating: numberOr(row.rating, 5),
    title: row.title || '',
    body: row.body || '',
    projectTitle: row.project_title || '',
    status: row.status || 'published',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function reviewToRow(review) {
  return {
    id: review.id,
    designer_id: review.designerId,
    client_id: review.clientId,
    client_name: review.clientName || '',
    rating: numberOr(review.rating, 5),
    title: review.title || '',
    body: review.body || '',
    project_title: review.projectTitle || '',
    status: review.status || 'published',
    created_at: review.createdAt || new Date().toISOString(),
    updated_at: review.updatedAt || new Date().toISOString(),
  };
}

export function reportFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    targetType: row.target_type,
    targetId: row.target_id,
    targetLabel: row.target_label || '',
    reporterId: row.reporter_id,
    reporterName: row.reporter_name || '',
    reason: row.reason || '',
    details: row.details || '',
    status: row.status || 'open',
    createdAt: row.created_at,
    resolvedAt: row.resolved_at || null,
    resolvedBy: row.resolved_by || null,
    resolutionNote: row.resolution_note || '',
  };
}

export function reportToRow(report) {
  return {
    id: report.id,
    target_type: report.targetType,
    target_id: report.targetId,
    target_label: report.targetLabel || '',
    reporter_id: report.reporterId,
    reporter_name: report.reporterName || '',
    reason: report.reason || '',
    details: report.details || '',
    status: report.status || 'open',
    created_at: report.createdAt || new Date().toISOString(),
    resolved_at: report.resolvedAt || null,
    resolved_by: report.resolvedBy || null,
    resolution_note: report.resolutionNote || '',
  };
}

export function activityLogFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    actorId: row.actor_id || 'system',
    actorName: row.actor_name || 'System',
    action: row.action || '',
    targetType: row.target_type || 'system',
    targetLabel: row.target_label || '',
    createdAt: row.created_at,
  };
}

export function siteVisitFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    path: row.path || '/',
    userId: row.user_id || null,
    visitorId: row.visitor_id || '',
    createdAt: row.created_at,
  };
}

export function snapshotFromRows(rows) {
  const { users = [], listings = [], projects = [], reviews = [], inquiries = [], reports = [], activityLogs = [], siteVisits = [], inquiryReads = [], consultations = [] } = rows;
  return {
    version: 2,
    users: users.map(userFromRow),
    designers: listings.map(listingFromRow),
    projects: projects.map(projectFromRow),
    reviews: reviews.map(reviewFromRow),
    inquiries: inquiries.map(inquiryFromRow),
    reports: reports.map(reportFromRow),
    activityLogs: activityLogs.map(activityLogFromRow),
    siteVisits: siteVisits.map(siteVisitFromRow),
    inquiryReads: array(inquiryReads).map(inquiryReadFromRow),
    consultations: array(consultations).map(consultationFromRow),
  };
}

export const EMPTY_DATABASE = Object.freeze({
  version: 2,
  users: [],
  designers: [],
  projects: [],
  reviews: [],
  inquiries: [],
  reports: [],
  activityLogs: [],
  siteVisits: [],
  inquiryReads: [],
  consultations: [],
});
