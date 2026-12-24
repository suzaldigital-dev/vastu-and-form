import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INQUIRY_STATUSES,
  REPORT_REASONS,
  ROLE_HOME,
  SESSION_TTL_MS,
  SPECIALIZATION_OPTIONS,
  STORAGE_KEYS,
  STYLES,
  EXPERTISE_OPTIONS,
  CITIES,
} from '../lib/constants';
import {
  hashPassword,
  randomHex,
  randomId,
  safeRedirect,
  sanitizeEmail,
  sanitizeMultiline,
  sanitizePhone,
  sanitizeText,
  verifyPassword,
} from '../lib/security';
import {
  isValidEmail,
  isValidImageUrl,
  isValidName,
  isValidPhone,
  toNumber,
  validateBriefPayload,
  validateBudgetRange,
  validatePassword,
  validateProjectPayload,
} from '../lib/validators';
import { createSeedDatabase, DB_VERSION } from '../data/seed';

const AppContext = createContext(null);

const DEFAULT_STUDIO_IMAGE =
  'https://images.unsplash.com/photo-1487958449943-2429e8be8625?auto=format&fit=crop&w=1200&q=80';

function isValidDatabase(value) {
  return Boolean(
    value &&
      value.version === DB_VERSION &&
      Array.isArray(value.users) &&
      Array.isArray(value.designers) &&
      Array.isArray(value.projects) &&
      Array.isArray(value.reviews) &&
      Array.isArray(value.inquiries) &&
      Array.isArray(value.reports) &&
      Array.isArray(value.activityLogs),
  );
}

/**
 * Builds the studio profile for a client who has just been manually upgraded
 * to mediator by the administrator. All values satisfy the same validation
 * rules as the public Studio profile editor, so the mediator can edit and save
 * the profile immediately.
 */
function buildMediatorProfile(account, designerId, now) {
  const firstName = (account.name || 'New').split(/\s+/)[0];
  const studio = `${firstName} & Co.`;
  const city = CITIES.includes(account.city) ? account.city : CITIES[0];
  const monogram =
    studio
      .split(/\s+/)
      .filter((word) => /^[A-Za-z]/.test(word))
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join('') || 'VF';

  return {
    id: designerId,
    userId: account.id,
    name: account.name,
    studio,
    monogram,
    tagline: 'A newly onboarded mediator on Vastu & Form.',
    expertise: 'Architecture & Interior Design',
    specializations: ['Residential Interiors'],
    bio: `${account.name} is a newly onboarded mediator on Vastu & Form, practising from ${city}. This profile is being completed — portfolio projects, credentials and a full practice story will be published here shortly.`,
    city,
    state: '',
    experience: 0,
    budgetMin: 10,
    budgetMax: 50,
    styles: ['Minimalist'],
    coverImage: DEFAULT_STUDIO_IMAGE,
    founded: new Date().getFullYear(),
    teamSize: 1,
    coaReg: 'Verification pending',
    iiidId: 'Not provided',
    email: account.email,
    phone: account.phone || '',
    awards: [],
    services: ['Residential design', 'Interior design'],
    popularity: 0,
    createdAt: now,
    updatedAt: now,
  };
}

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private mode or full; the app keeps working in memory.
  }
}

function publicUser(account) {
  if (!account) return null;
  const { passwordHash, salt, ...safe } = account;
  void passwordHash;
  void salt;
  return safe;
}

function withLog(database, actor, action, targetType, targetLabel) {
  return [
    {
      id: randomId('log'),
      actorId: actor?.id || 'system',
      actorName: actor?.name || 'System',
      action,
      targetType,
      targetLabel,
      createdAt: new Date().toISOString(),
    },
    ...database.activityLogs,
  ];
}

function defaultStatusNote(status) {
  switch (status) {
    case 'Pending':
      return 'Brief submitted to the studio.';
    case 'Responded':
      return 'The studio has responded to the inquiry.';
    case 'Accepted':
      return 'The studio has accepted this project for discussion.';
    case 'Closed':
      return 'The inquiry has been closed and archived.';
    default:
      return 'Status updated.';
  }
}

export function AppProvider({ children }) {
  const [db, setDb] = useState(null);
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((message, tone = 'success') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: randomId('toast'), message, tone });
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  // Boot: hydrate from LocalStorage or create a fresh seeded database.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let stored = readJson(STORAGE_KEYS.db);
      if (!isValidDatabase(stored)) {
        stored = await createSeedDatabase();
      }

      let storedSession = readJson(STORAGE_KEYS.session);
      if (storedSession) {
        const account = stored.users.find((item) => item.id === storedSession.userId);
        const valid =
          account &&
          account.status === 'active' &&
          storedSession.token &&
          Number(storedSession.expiresAt) > Date.now();
        if (!valid) {
          storedSession = null;
          writeJson(STORAGE_KEYS.session, null);
        }
      }

      if (cancelled) return;
      setDb(stored);
      setSession(storedSession);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist database changes.
  useEffect(() => {
    if (!ready || !db) return;
    writeJson(STORAGE_KEYS.db, db);
  }, [db, ready]);

  // Cross-tab synchronisation for data and session.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === STORAGE_KEYS.db && event.newValue) {
        try {
          const next = JSON.parse(event.newValue);
          if (isValidDatabase(next)) setDb(next);
        } catch {
          // Ignore malformed writes from other tabs.
        }
      }
      if (event.key === STORAGE_KEYS.session) {
        try {
          setSession(event.newValue ? JSON.parse(event.newValue) : null);
        } catch {
          setSession(null);
        }
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const account = useMemo(() => {
    if (!db || !session) return null;
    return db.users.find((item) => item.id === session.userId) || null;
  }, [db, session]);

  const user = useMemo(() => publicUser(account), [account]);

  const designerProfile = useMemo(() => {
    if (!db || !account || account.role !== 'mediator') return null;
    return db.designers.find((item) => item.id === account.designerId) || null;
  }, [db, account]);

  const endSession = useCallback(
    (message, tone = 'info') => {
      writeJson(STORAGE_KEYS.session, null);
      setSession(null);
      if (message) notify(message, tone);
    },
    [notify],
  );

  // Session expiry and account status checks (runs on changes and every 30s).
  useEffect(() => {
    if (!ready || !db || !session) return undefined;

    function validate() {
      const current = db.users.find((item) => item.id === session.userId);
      if (!current) {
        endSession('This account is no longer available. Please sign in again.', 'error');
        return;
      }
      if (current.status !== 'active') {
        endSession('Your account has been suspended. Contact the administrator.', 'error');
        return;
      }
      if (!session.expiresAt || Number(session.expiresAt) <= Date.now()) {
        endSession('Your session expired for security. Please sign in again.', 'info');
      }
    }

    validate();
    const timer = setInterval(validate, 30000);
    return () => clearInterval(timer);
  }, [ready, db, session, endSession]);

  // ---------- Authentication ----------

  const login = useCallback(
    async ({ email, password }) => {
      if (!db) return { ok: false, error: 'The portal is still loading. Please try again.' };
      const cleanEmail = sanitizeEmail(email);
      if (!isValidEmail(cleanEmail)) return { ok: false, error: 'Enter a valid email address.' };
      if (!password) return { ok: false, error: 'Enter your password.' };

      const found = db.users.find((item) => item.email.toLowerCase() === cleanEmail);
      if (!found) return { ok: false, error: 'Email or password is incorrect.' };

      const passwordOk = await verifyPassword(password, found.salt, found.passwordHash);
      if (!passwordOk) return { ok: false, error: 'Email or password is incorrect.' };

      if (found.status !== 'active') {
        return { ok: false, error: 'This account has been suspended by the administrator.' };
      }

      const nextSession = {
        userId: found.id,
        token: randomHex(32),
        issuedAt: Date.now(),
        expiresAt: Date.now() + SESSION_TTL_MS,
      };
      writeJson(STORAGE_KEYS.session, nextSession);
      setSession(nextSession);
      notify(`Welcome back, ${found.name.split(' ')[0]}.`);
      return { ok: true, user: publicUser(found) };
    },
    [db, notify],
  );

  const register = useCallback(
    async (payload) => {
      if (!db) return { ok: false, error: 'The portal is still loading. Please try again.' };

      // Signup is strictly client-only. Any role, studio or invite-code field in
      // the payload is ignored; mediator access is granted only by an admin.
      const name = sanitizeText(payload.name, 60);
      const email = sanitizeEmail(payload.email);
      const phone = sanitizePhone(payload.phone);
      const city = CITIES.includes(payload.city) ? payload.city : '';
      const password = String(payload.password ?? '');

      if (!isValidName(name)) return { ok: false, error: 'Enter your full name using letters only (2–60 characters).' };
      if (!isValidEmail(email)) return { ok: false, error: 'Enter a valid email address.' };
      const passwordError = validatePassword(password);
      if (passwordError) return { ok: false, error: passwordError };
      if (!isValidPhone(phone)) return { ok: false, error: 'Enter a valid 10-digit Indian mobile number.' };
      if (!city) return { ok: false, error: 'Choose your city.' };
      if (db.users.some((item) => item.email.toLowerCase() === email)) {
        return { ok: false, error: 'An account already exists for this email. Try signing in instead.' };
      }

      const salt = randomHex(16);
      const passwordHash = await hashPassword(password, salt);
      const now = new Date().toISOString();
      const userId = randomId('u');

      const newUser = {
        id: userId,
        name,
        email,
        role: 'client',
        status: 'active',
        phone,
        city,
        savedDesigners: [],
        salt,
        passwordHash,
        createdAt: now,
      };

      setDb((previous) => ({
        ...previous,
        users: [...previous.users, newUser],
        activityLogs: [
          {
            id: randomId('log'),
            actorId: userId,
            actorName: name,
            action: 'Registered a new client account.',
            targetType: 'user',
            targetLabel: name,
            createdAt: now,
          },
          ...previous.activityLogs,
        ],
      }));

      const nextSession = {
        userId,
        token: randomHex(32),
        issuedAt: Date.now(),
        expiresAt: Date.now() + SESSION_TTL_MS,
      };
      writeJson(STORAGE_KEYS.session, nextSession);
      setSession(nextSession);
      notify('Your account has been created.');
      return { ok: true, user: publicUser(newUser) };
    },
    [db, notify],
  );

  const logout = useCallback(
    (message = 'You have been signed out securely.') => {
      endSession(message, 'info');
    },
    [endSession],
  );

  // ---------- Client actions ----------

  const toggleSaved = useCallback(
    (designerId) => {
      if (!account || account.role !== 'client') {
        return { ok: false, error: 'Sign in as a client to save studios.' };
      }
      if (!db.designers.some((item) => item.id === designerId)) {
        return { ok: false, error: 'That studio is no longer listed.' };
      }
      const alreadySaved = (account.savedDesigners || []).includes(designerId);
      setDb((previous) => ({
        ...previous,
        users: previous.users.map((item) => {
          if (item.id !== account.id) return item;
          const current = item.savedDesigners || [];
          return {
            ...item,
            savedDesigners: alreadySaved
              ? current.filter((id) => id !== designerId)
              : [...current, designerId],
          };
        }),
      }));
      notify(alreadySaved ? 'Studio removed from your saved list.' : 'Studio saved to your list.');
      return { ok: true, saved: !alreadySaved };
    },
    [account, db, notify],
  );

  const addInquiry = useCallback(
    (payload) => {
      if (!account || account.role !== 'client' || account.status !== 'active') {
        throw new Error('Only signed-in clients can send a project brief.');
      }
      const errors = validateBriefPayload(payload);
      if (Object.keys(errors).length > 0) {
        const error = new Error('Please correct the highlighted fields.');
        error.fields = errors;
        throw error;
      }
      const designer = db.designers.find((item) => item.id === payload.designerId);
      if (!designer) throw new Error('The selected studio is no longer available.');

      const now = new Date().toISOString();
      const clientName = sanitizeText(payload.clientName, 60);
      const inquiry = {
        id: randomId('inq'),
        designerId: designer.id,
        clientId: account.id,
        clientName,
        clientEmail: sanitizeEmail(payload.clientEmail),
        clientPhone: sanitizePhone(payload.clientPhone),
        projectType: sanitizeText(payload.projectType, 80),
        city: sanitizeText(payload.city, 60),
        area: toNumber(payload.area),
        budget: toNumber(payload.budget),
        timeline: sanitizeText(payload.timeline, 60),
        requirements: sanitizeMultiline(payload.requirements, 1200),
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
        timelineHistory: [
          { status: 'Pending', at: now, note: 'Brief submitted to the studio.', by: clientName },
        ],
        messages: [
          {
            id: randomId('msg'),
            senderId: account.id,
            senderRole: 'client',
            senderName: clientName,
            body: sanitizeMultiline(payload.requirements, 1200),
            at: now,
          },
        ],
      };

      setDb((previous) => ({
        ...previous,
        inquiries: [inquiry, ...previous.inquiries],
        activityLogs: withLog(
          previous,
          { id: account.id, name: clientName },
          `Sent a new project brief to ${designer.studio}.`,
          'inquiry',
          `${inquiry.projectType} — ${designer.studio}`,
        ),
      }));
      return inquiry;
    },
    [account, db],
  );

  const sendInquiryMessage = useCallback(
    (inquiryId, rawBody) => {
      if (!account || account.status !== 'active') throw new Error('Your session is no longer active.');
      const inquiry = db.inquiries.find((item) => item.id === inquiryId);
      if (!inquiry) throw new Error('Inquiry not found.');

      // The sender role is derived from the authenticated account, never from
      // a caller-supplied value. "designer" remains the stored message-role
      // identifier for the studio/mediator side of a thread.
      const senderRole =
        account.role === 'client' ? 'client' : account.role === 'mediator' ? 'designer' : null;
      if (!senderRole) throw new Error('This account cannot reply to inquiries.');
      if (senderRole === 'client' && inquiry.clientId !== account.id) {
        throw new Error('You can only reply to your own inquiries.');
      }
      if (senderRole === 'designer' && inquiry.designerId !== account.designerId) {
        throw new Error('You can only reply to inquiries sent to your studio.');
      }
      if (inquiry.status === 'Closed') throw new Error('This conversation is closed.');

      const body = sanitizeMultiline(rawBody, 2000);
      if (body.length < 2) throw new Error('Write a message before sending.');
      if (body.length > 2000) throw new Error('Keep messages under 2,000 characters.');

      const now = new Date().toISOString();
      const message = {
        id: randomId('msg'),
        senderId: account.id,
        senderRole,
        senderName: account.name,
        body,
        at: now,
      };

      const nextStatus = senderRole === 'designer' && inquiry.status === 'Pending' ? 'Responded' : inquiry.status;
      const history =
        nextStatus !== inquiry.status
          ? [
              ...inquiry.timelineHistory,
              {
                status: nextStatus,
                at: now,
                note: defaultStatusNote(nextStatus),
                by: account.name,
              },
            ]
          : inquiry.timelineHistory;

      let updated;
      setDb((previous) => ({
        ...previous,
        inquiries: previous.inquiries.map((item) => {
          if (item.id !== inquiryId) return item;
          updated = {
            ...item,
            status: nextStatus,
            messages: [...item.messages, message],
            timelineHistory: history,
            updatedAt: now,
          };
          return updated;
        }),
      }));
      return { message, status: nextStatus };
    },
    [account, db],
  );

  const updateInquiryStatus = useCallback(
    (inquiryId, nextStatus, note) => {
      if (!account || account.status !== 'active') throw new Error('Your session is no longer active.');
      if (!INQUIRY_STATUSES.includes(nextStatus)) throw new Error('Invalid inquiry status.');
      const inquiry = db.inquiries.find((item) => item.id === inquiryId);
      if (!inquiry) throw new Error('Inquiry not found.');

      const isOwnerDesigner = account.role === 'mediator' && account.designerId === inquiry.designerId;
      const isOwnerClient = account.role === 'client' && inquiry.clientId === account.id;
      if (!isOwnerDesigner && !isOwnerClient) throw new Error('You cannot change this inquiry.');
      if (isOwnerClient && nextStatus !== 'Closed') throw new Error('Clients can only close an inquiry.');
      if (inquiry.status === 'Closed') throw new Error('A closed inquiry cannot be reopened.');

      const allowed = {
        Pending: ['Responded', 'Accepted', 'Closed'],
        Responded: ['Accepted', 'Closed'],
        Accepted: ['Closed'],
        Closed: [],
      };
      if (!allowed[inquiry.status].includes(nextStatus)) {
        throw new Error(`An inquiry marked ${inquiry.status} cannot be moved to ${nextStatus}.`);
      }

      const now = new Date().toISOString();
      const cleanNote = sanitizeText(note, 240) || defaultStatusNote(nextStatus);
      setDb((previous) => ({
        ...previous,
        inquiries: previous.inquiries.map((item) =>
          item.id === inquiryId
            ? {
                ...item,
                status: nextStatus,
                updatedAt: now,
                timelineHistory: [
                  ...item.timelineHistory,
                  { status: nextStatus, at: now, note: cleanNote, by: account.name },
                ],
              }
            : item,
        ),
      }));
      return { ok: true, status: nextStatus };
    },
    [account, db],
  );

  const submitReview = useCallback(
    ({ designerId, rating, title, body, projectTitle }) => {
      if (!account || account.role !== 'client' || account.status !== 'active') {
        throw new Error('Only signed-in clients can leave a review.');
      }
      const designer = db.designers.find((item) => item.id === designerId);
      if (!designer) throw new Error('The studio could not be found.');

      const numericRating = Number(rating);
      if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
        throw new Error('Choose a star rating between 1 and 5.');
      }
      const cleanTitle = sanitizeText(title, 80);
      const cleanBody = sanitizeMultiline(body, 1200);
      const cleanProjectTitle = sanitizeText(projectTitle, 80);
      if (cleanTitle.length < 4 || cleanTitle.length > 80) throw new Error('Review title must be 4–80 characters.');
      if (cleanBody.length < 20 || cleanBody.length > 1200) {
        throw new Error('Review must be 20–1,200 characters so it is useful to other clients.');
      }

      const now = new Date().toISOString();
      const existing = db.reviews.find(
        (item) => item.designerId === designerId && item.clientId === account.id,
      );
      let saved;

      setDb((previous) => {
        const already = previous.reviews.find(
          (item) => item.designerId === designerId && item.clientId === account.id,
        );
        if (already) {
          saved = {
            ...already,
            rating: numericRating,
            title: cleanTitle,
            body: cleanBody,
            projectTitle: cleanProjectTitle,
            status: 'published',
            updatedAt: now,
          };
          return {
            ...previous,
            reviews: previous.reviews.map((item) => (item.id === already.id ? saved : item)),
            activityLogs: withLog(
              previous,
              account,
              `Updated a review for ${designer.studio}.`,
              'review',
              cleanTitle,
            ),
          };
        }
        saved = {
          id: randomId('rev'),
          designerId,
          clientId: account.id,
          clientName: account.name,
          rating: numericRating,
          title: cleanTitle,
          body: cleanBody,
          projectTitle: cleanProjectTitle,
          status: 'published',
          createdAt: now,
          updatedAt: now,
        };
        return {
          ...previous,
          reviews: [saved, ...previous.reviews],
          activityLogs: withLog(
            previous,
            account,
            `Published a new review for ${designer.studio}.`,
            'review',
            cleanTitle,
          ),
        };
      });

      return { review: saved, updated: Boolean(existing) };
    },
    [account, db],
  );

  const submitReport = useCallback(
    ({ targetType, targetId, targetLabel, reason, details }) => {
      if (!account || account.status !== 'active') throw new Error('Sign in to report content.');
      if (!['project', 'designer', 'review'].includes(targetType)) throw new Error('Invalid report target.');
      if (!REPORT_REASONS.includes(reason)) throw new Error('Choose a reason for the report.');
      const cleanDetails = sanitizeMultiline(details, 600);
      if (cleanDetails.length < 10) throw new Error('Describe the issue in at least 10 characters.');
      if (!targetId || !targetLabel) throw new Error('The reported item could not be found.');

      const report = {
        id: randomId('rep'),
        targetType,
        targetId,
        targetLabel: sanitizeText(targetLabel, 120),
        reporterId: account.id,
        reporterName: account.name,
        reason,
        details: cleanDetails,
        status: 'open',
        createdAt: new Date().toISOString(),
        resolvedAt: null,
        resolvedBy: null,
        resolutionNote: '',
      };
      setDb((previous) => ({
        ...previous,
        reports: [report, ...previous.reports],
        activityLogs: withLog(
          previous,
          account,
          `Submitted a report: ${reason}.`,
          'report',
          report.targetLabel,
        ),
      }));
      return report;
    },
    [account],
  );

  // ---------- Designer actions ----------

  const updateDesignerProfile = useCallback(
    (designerId, updates) => {
      if (!account || account.role !== 'mediator' || account.designerId !== designerId) {
        throw new Error('You can only edit your own studio profile.');
      }
      const current = db.designers.find((item) => item.id === designerId);
      if (!current) throw new Error('Studio profile not found.');

      const next = {
        name: sanitizeText(updates.name, 60),
        studio: sanitizeText(updates.studio, 80),
        monogram: sanitizeText(updates.monogram, 2).toUpperCase(),
        tagline: sanitizeText(updates.tagline, 140),
        expertise: EXPERTISE_OPTIONS.includes(updates.expertise) ? updates.expertise : current.expertise,
        specializations: Array.isArray(updates.specializations)
          ? updates.specializations.filter((item) => SPECIALIZATION_OPTIONS.includes(item)).slice(0, 6)
          : current.specializations,
        bio: sanitizeMultiline(updates.bio, 1500),
        city: CITIES.includes(updates.city) ? updates.city : current.city,
        state: sanitizeText(updates.state, 40),
        experience: toNumber(updates.experience),
        budgetMin: toNumber(updates.budgetMin),
        budgetMax: toNumber(updates.budgetMax),
        styles: Array.isArray(updates.styles)
          ? updates.styles.filter((item) => STYLES.includes(item)).slice(0, 6)
          : current.styles,
        coverImage: String(updates.coverImage ?? '').trim(),
        founded: toNumber(updates.founded),
        teamSize: toNumber(updates.teamSize),
        coaReg: sanitizeText(updates.coaReg, 40),
        iiidId: sanitizeText(updates.iiidId, 40),
        phone: sanitizePhone(updates.phone),
        awards: Array.isArray(updates.awards)
          ? updates.awards.map((item) => sanitizeText(item, 140)).filter(Boolean).slice(0, 6)
          : current.awards,
        services: Array.isArray(updates.services)
          ? updates.services.map((item) => sanitizeText(item, 80)).filter(Boolean).slice(0, 8)
          : current.services,
        updatedAt: new Date().toISOString(),
      };

      if (!isValidName(next.name)) throw new Error('Enter a valid studio lead name.');
      if (next.studio.length < 2 || next.studio.length > 80) throw new Error('Studio name must be 2–80 characters.');
      if (!next.monogram) throw new Error('Add a one or two letter monogram.');
      if (next.tagline.length < 10) throw new Error('Tagline must be at least 10 characters.');
      if (next.bio.length < 60) throw new Error('Studio story must be at least 60 characters.');
      if (next.specializations.length === 0) throw new Error('Choose at least one specialization.');
      if (next.styles.length === 0) throw new Error('Choose at least one design style.');
      if (!Number.isInteger(next.experience) || next.experience < 0 || next.experience > 60) {
        throw new Error('Experience must be a whole number between 0 and 60 years.');
      }
      const budgetError = validateBudgetRange(next.budgetMin, next.budgetMax);
      if (budgetError) throw new Error(budgetError);
      if (!isValidImageUrl(next.coverImage)) throw new Error('Cover image must be a valid https:// image URL.');
      const currentYear = new Date().getFullYear();
      if (!Number.isInteger(next.founded) || next.founded < 1950 || next.founded > currentYear) {
        throw new Error(`Founding year must be between 1950 and ${currentYear}.`);
      }
      if (!Number.isInteger(next.teamSize) || next.teamSize < 1 || next.teamSize > 500) {
        throw new Error('Team size must be a whole number between 1 and 500.');
      }
      if (!next.coaReg) throw new Error('Add your COA registration number or “Verification pending”.');
      if (!next.iiidId) throw new Error('Add your IIID membership number or “Not provided”.');
      if (!isValidPhone(next.phone)) throw new Error('Enter a valid 10-digit Indian mobile number.');

      setDb((previous) => ({
        ...previous,
        designers: previous.designers.map((item) =>
          item.id === designerId ? { ...item, ...next, budgetMin: next.budgetMin, budgetMax: next.budgetMax } : item,
        ),
        users: previous.users.map((item) =>
          item.id === account.id ? { ...item, name: next.name, phone: next.phone, city: next.city } : item,
        ),
        activityLogs: withLog(previous, account, 'Updated the studio profile.', 'designer', next.studio),
      }));
      return next;
    },
    [account, db],
  );

  const addProject = useCallback(
    (designerId, payload) => {
      if (!account || account.role !== 'mediator' || account.designerId !== designerId) {
        throw new Error('You can only add projects to your own portfolio.');
      }
      const clean = {
        title: sanitizeText(payload.title, 80),
        category: sanitizeText(payload.category, 40),
        style: sanitizeText(payload.style, 40),
        location: sanitizeText(payload.location, 80),
        area: toNumber(payload.area),
        year: toNumber(payload.year),
        description: sanitizeMultiline(payload.description, 1200),
        image: String(payload.image ?? '').trim(),
        materials: Array.isArray(payload.materials)
          ? payload.materials.map((item) => sanitizeText(item, 40)).filter(Boolean)
          : [],
        gallery: Array.isArray(payload.gallery)
          ? payload.gallery.map((item) => String(item).trim()).filter(isValidImageUrl).slice(0, 4)
          : [],
      };
      const errors = validateProjectPayload(clean);
      if (Object.keys(errors).length > 0) {
        const error = new Error('Please correct the highlighted project fields.');
        error.fields = errors;
        throw error;
      }
      const project = {
        id: randomId('p'),
        designerId,
        ...clean,
        status: 'published',
        featured: false,
        createdAt: new Date().toISOString(),
      };
      setDb((previous) => ({
        ...previous,
        projects: [project, ...previous.projects],
        activityLogs: withLog(previous, account, `Added “${project.title}” to the portfolio.`, 'project', project.title),
      }));
      return project;
    },
    [account],
  );

  const deleteProject = useCallback(
    (projectId) => {
      if (!account || account.role !== 'mediator') throw new Error('Only the studio can remove its projects.');
      const project = db.projects.find((item) => item.id === projectId);
      if (!project) throw new Error('Project not found.');
      if (project.designerId !== account.designerId) throw new Error('You can only delete your own projects.');
      setDb((previous) => ({
        ...previous,
        projects: previous.projects.filter((item) => item.id !== projectId),
        activityLogs: withLog(previous, account, `Removed “${project.title}” from the portfolio.`, 'project', project.title),
      }));
      return { ok: true };
    },
    [account, db],
  );

  // ---------- Admin actions ----------

  const assertAdmin = useCallback(() => {
    if (!account || account.role !== 'admin' || account.status !== 'active') {
      throw new Error('Administrator access is required.');
    }
  }, [account]);

  const adminSetUserStatus = useCallback(
    (userId, status) => {
      assertAdmin();
      if (!['active', 'suspended'].includes(status)) throw new Error('Invalid account status.');
      const target = db.users.find((item) => item.id === userId);
      if (!target) throw new Error('User not found.');
      if (target.id === account.id) throw new Error('You cannot change the status of your own account.');
      if (status === 'suspended' && target.role === 'admin') {
        const activeAdmins = db.users.filter((item) => item.role === 'admin' && item.status === 'active').length;
        if (activeAdmins <= 1) throw new Error('The last active administrator cannot be suspended.');
      }
      setDb((previous) => ({
        ...previous,
        users: previous.users.map((item) => (item.id === userId ? { ...item, status } : item)),
        activityLogs: withLog(
          previous,
          account,
          `${status === 'suspended' ? 'Suspended' : 'Reactivated'} the ${target.role} account of ${target.name}.`,
          'user',
          target.email,
        ),
      }));
      return { ok: true };
    },
    [account, db, assertAdmin],
  );

  const adminUpgradeToMediator = useCallback(
    (userId) => {
      assertAdmin();
      const target = db.users.find((item) => item.id === userId);
      if (!target) throw new Error('User not found.');
      if (target.role === 'mediator') throw new Error('This account is already a mediator.');
      if (target.role !== 'client') throw new Error('Only client accounts can be upgraded to mediator.');
      if (target.status !== 'active') {
        throw new Error('Reactivate this account before upgrading it to a mediator.');
      }

      const now = new Date().toISOString();
      const existing = db.designers.find((designer) => designer.userId === userId) || null;
      const designerId = existing?.id || randomId('d');
      const profile = existing
        ? { ...existing, name: target.name, email: target.email, phone: target.phone || existing.phone, updatedAt: now }
        : buildMediatorProfile(target, designerId, now);

      setDb((previous) => ({
        ...previous,
        users: previous.users.map((item) =>
          item.id === userId ? { ...item, role: 'mediator', designerId } : item,
        ),
        designers: existing
          ? previous.designers.map((designer) => (designer.id === designerId ? profile : designer))
          : [...previous.designers, profile],
        activityLogs: withLog(
          previous,
          account,
          `Upgraded ${target.name} from client to mediator.`,
          'user',
          target.email,
        ),
      }));

      return { ok: true, profile, user: { ...publicUser(target), role: 'mediator', designerId } };
    },
    [account, db, assertAdmin],
  );

  const adminDeleteUser = useCallback(
    (userId) => {
      assertAdmin();
      const target = db.users.find((item) => item.id === userId);
      if (!target) throw new Error('User not found.');
      if (target.id === account.id) throw new Error('You cannot delete your own administrator account.');
      if (target.role === 'admin') {
        const admins = db.users.filter((item) => item.role === 'admin');
        if (admins.length <= 1) throw new Error('The last administrator account cannot be deleted.');
      }

      setDb((previous) => {
        const removedDesignerIds = previous.designers
          .filter((designer) => designer.userId === userId)
          .map((designer) => designer.id);
        return {
          ...previous,
          users: previous.users
            .filter((item) => item.id !== userId)
            .map((item) => ({
              ...item,
              savedDesigners: (item.savedDesigners || []).filter((id) => !removedDesignerIds.includes(id)),
            })),
          designers: previous.designers.filter((designer) => designer.userId !== userId),
          projects: previous.projects.filter((project) => !removedDesignerIds.includes(project.designerId)),
          reviews: previous.reviews.filter(
            (review) =>
              review.clientId !== userId && !removedDesignerIds.includes(review.designerId),
          ),
          inquiries: previous.inquiries.filter(
            (inquiry) =>
              inquiry.clientId !== userId && !removedDesignerIds.includes(inquiry.designerId),
          ),
          activityLogs: withLog(
            previous,
            account,
            `Deleted the ${target.role} account of ${target.name} and cascaded their records.`,
            'user',
            target.email,
          ),
        };
      });
      return { ok: true };
    },
    [account, db, assertAdmin],
  );

  const adminSetProjectStatus = useCallback(
    (projectId, status) => {
      assertAdmin();
      if (!['published', 'flagged', 'hidden'].includes(status)) throw new Error('Invalid portfolio status.');
      const project = db.projects.find((item) => item.id === projectId);
      if (!project) throw new Error('Project not found.');
      const designer = db.designers.find((item) => item.id === project.designerId);
      const label = { published: 'Published', flagged: 'Flagged for review', hidden: 'Hidden from public view' }[status];
      setDb((previous) => ({
        ...previous,
        projects: previous.projects.map((item) =>
          item.id === projectId ? { ...item, status, moderatedAt: new Date().toISOString() } : item,
        ),
        activityLogs: withLog(
          previous,
          account,
          `${label} “${project.title}” by ${designer?.studio || 'Unknown studio'}.`,
          'project',
          project.title,
        ),
      }));
      return { ok: true };
    },
    [account, db, assertAdmin],
  );

  const adminResolveReport = useCallback(
    (reportId, resolution, note) => {
      assertAdmin();
      if (!['resolved', 'dismissed'].includes(resolution)) throw new Error('Invalid resolution.');
      const report = db.reports.find((item) => item.id === reportId);
      if (!report) throw new Error('Report not found.');
      if (report.status !== 'open') throw new Error('This report has already been closed.');
      const cleanNote = sanitizeMultiline(note, 300);
      if (cleanNote.length < 5) throw new Error('Add a short resolution note (at least 5 characters).');
      const now = new Date().toISOString();
      setDb((previous) => ({
        ...previous,
        reports: previous.reports.map((item) =>
          item.id === reportId
            ? {
                ...item,
                status: resolution,
                resolvedAt: now,
                resolvedBy: account.name,
                resolutionNote: cleanNote,
              }
            : item,
        ),
        activityLogs: withLog(
          previous,
          account,
          `${resolution === 'resolved' ? 'Resolved' : 'Dismissed'} a report (${report.reason}) on ${report.targetLabel}.`,
          'report',
          report.targetLabel,
        ),
      }));
      return { ok: true };
    },
    [account, db, assertAdmin],
  );

  const value = useMemo(
    () => ({
      ready,
      db,
      user,
      designerProfile,
      roleHome: user ? ROLE_HOME[user.role] : null,
      toast,
      notify,
      dismissToast,
      login,
      register,
      logout,
      toggleSaved,
      addInquiry,
      sendInquiryMessage,
      updateInquiryStatus,
      submitReview,
      submitReport,
      updateDesignerProfile,
      addProject,
      deleteProject,
      adminSetUserStatus,
      adminUpgradeToMediator,
      adminDeleteUser,
      adminSetProjectStatus,
      adminResolveReport,
    }),
    [
      ready,
      db,
      user,
      designerProfile,
      toast,
      notify,
      dismissToast,
      login,
      register,
      logout,
      toggleSaved,
      addInquiry,
      sendInquiryMessage,
      updateInquiryStatus,
      submitReview,
      submitReport,
      updateDesignerProfile,
      addProject,
      deleteProject,
      adminSetUserStatus,
      adminUpgradeToMediator,
      adminDeleteUser,
      adminSetProjectStatus,
      adminResolveReport,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}

export { safeRedirect };
