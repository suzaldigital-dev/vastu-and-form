import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  CONSULTATION_MODES,
  CONSULTATION_SLOTS,
  INQUIRY_STATUSES,
  REPORT_REASONS,
  ROLE_HOME,
  SPECIALIZATION_OPTIONS,
  STYLES,
  EXPERTISE_OPTIONS,
  CITIES,
} from '../lib/constants';
import {
  randomId,
  safeRedirect,
  sanitizeEmail,
  sanitizeMultiline,
  sanitizePhone,
  sanitizeText,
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
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  consultationToRow,
  EMPTY_DATABASE,
  inquiryToRow,
  listingToRow,
  projectToRow,
  reportToRow,
  reviewToRow,
  snapshotFromRows,
  userFromRow,
} from '../lib/supabaseMappers';

const AppContext = createContext(null);

const DEFAULT_STUDIO_IMAGE =
  'https://images.unsplash.com/photo-1487958449943-2429e8be8625?auto=format&fit=crop&w=1200&q=80';

const REALTIME_TABLES = [
  'users',
  'listings',
  'projects',
  'inquiries',
  'reviews',
  'reports',
  'activity_logs',
  'site_visits',
  'inquiry_reads',
  'consultation_requests',
  'newsletter_subscribers',
];

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value) {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

function inquiryVisibleTo(account, inquiry, designers) {
  if (!account) return false;
  if (account.role === 'admin') return true;
  if (account.role === 'client') return inquiry.clientId === account.id;
  if (account.role === 'mediator') {
    return designers.some((designer) => designer.id === inquiry.designerId && designer.userId === account.id);
  }
  return false;
}

function isUnreadInquiry(account, inquiry, read) {
  if (!account || account.role === 'admin') return false;
  const messages = inquiry.messages || [];
  const last = messages[messages.length - 1];
  if (!last || !last.at) return false;
  if (account.role === 'client') {
    if (last.senderRole !== 'designer') return false;
  } else if (account.role === 'mediator') {
    if (last.senderRole !== 'client') return false;
  }
  if (!read || !read.lastReadAt) return true;
  return new Date(last.at).getTime() > new Date(read.lastReadAt).getTime();
}

/**
 * Builds the studio profile for a client who has just been manually upgraded
 * to mediator by the administrator.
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

async function fetchProfile(userId) {
  if (!supabase || !isUuid(userId)) return null;
  const { data, error } = await supabase.from('users').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return userFromRow(data);
}

async function fetchSnapshot() {
  if (!supabase) return EMPTY_DATABASE;
  const results = await Promise.all([
    supabase.from('users').select('*').order('created_at', { ascending: false }),
    supabase.from('listings').select('*').order('created_at', { ascending: false }),
    supabase.from('projects').select('*').order('created_at', { ascending: false }),
    supabase.from('reviews').select('*').order('created_at', { ascending: false }),
    supabase.from('inquiries').select('*').order('created_at', { ascending: false }),
    supabase.from('reports').select('*').order('created_at', { ascending: false }),
    supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(500),
    supabase.from('site_visits').select('*').order('created_at', { ascending: false }).limit(2000),
    supabase.from('inquiry_reads').select('*'),
    supabase.from('consultation_requests').select('*').order('created_at', { ascending: false }),
  ]);

  const failed = results.find((result) => result.error);
  if (failed) throw failed.error;

  const [users, listings, projects, reviews, inquiries, reports, activityLogs, siteVisits, inquiryReads, consultations] = results.map(
    (result) => result.data || [],
  );

  return snapshotFromRows({
    users,
    listings,
    projects,
    reviews,
    inquiries,
    reports,
    activityLogs,
    siteVisits,
    inquiryReads,
    consultations,
  });
}

export function AppProvider({ children }) {
  const location = useLocation();
  const [db, setDb] = useState(null);
  const [syncError, setSyncError] = useState(false);
  const [authUserId, setAuthUserId] = useState(null);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const refreshSeq = useRef(0);
  const refreshTimer = useRef(null);
  const channelRef = useRef(null);
  const lastVisitRef = useRef('');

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
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    },
    [],
  );

  const refreshDb = useCallback(async () => {
    if (!supabase) return;
    const seq = refreshSeq.current + 1;
    refreshSeq.current = seq;
    setSyncError(false);
    try {
      const snapshot = await fetchSnapshot();
      if (seq === refreshSeq.current) setDb(snapshot);
    } catch (error) {
      console.error('Vastu & Form: could not sync portal data.', error?.message || error);
      setSyncError(true);
    }
  }, []);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => {
      refreshTimer.current = null;
      refreshDb();
    }, 120);
  }, [refreshDb]);

  const subscribeRealtime = useCallback(() => {
    if (!supabase) return;
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    const channel = supabase.channel('vf-portal-realtime');
    REALTIME_TABLES.forEach((table) => {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, scheduleRefresh);
    });
    channel.subscribe();
    channelRef.current = channel;
  }, [scheduleRefresh]);

  const logActivity = useCallback(async (actor, action, targetType, targetLabel) => {
    if (!supabase) return;
    try {
      await supabase.from('activity_logs').insert({
        id: randomId('log'),
        actor_id: actor?.id && isUuid(actor.id) ? actor.id : null,
        actor_name: actor?.name || 'System',
        action,
        target_type: targetType,
        target_label: targetLabel,
      });
    } catch (error) {
      console.warn('Vastu & Form: activity log failed.', error?.message || error);
    }
  }, []);

  const subscribeNewsletter = useCallback(
    async (email) => {
      if (!supabase) return { ok: false, error: 'The portal backend is not configured.' };
      const cleanEmail = sanitizeEmail(email);
      if (!isValidEmail(cleanEmail)) return { ok: false, error: 'Enter a valid email address.' };
      const { data, error } = await supabase.from('newsletter_subscribers').insert({ email: cleanEmail });
      if (error) {
        if (String(error.message || '').includes('duplicate')) return { ok: true, already: true };
        return { ok: false, error: error.message || 'The subscription could not be saved.' };
      }
      return { ok: true, subscribed: true };
    },
    [],
  );

  // Boot: connect to Supabase, restore the auth session, hydrate and subscribe.
  useEffect(() => {
    let cancelled = false;
    let authSubscription = null;

    try {
      // Remove legacy browser-only database/session left by older builds.
      localStorage.removeItem('vf_db_v1');
      localStorage.removeItem('vf_session_v1');
    } catch {
      // Storage may be unavailable in private mode.
    }

    if (!isSupabaseConfigured) {
      setDb(EMPTY_DATABASE);
      setAuthUserId(null);
      setReady(true);
      return undefined;
    }

    (async () => {
      const { data } = await supabase.auth.getSession();
      let uid = data?.session?.user?.id || null;

      if (uid) {
        try {
          const profile = await fetchProfile(uid);
          if (!profile || profile.status !== 'active') {
            await supabase.auth.signOut();
            uid = null;
          }
        } catch (error) {
          console.error('Vastu & Form: profile check failed.', error?.message || error);
          uid = null;
        }
      }

      const snapshot = await fetchSnapshot().catch((error) => {
        console.error('Vastu & Form: initial sync failed.', error?.message || error);
        setSyncError(true);
        return EMPTY_DATABASE;
      });

      if (cancelled) return;
      setDb(snapshot);
      setAuthUserId(uid);
      setReady(true);
      subscribeRealtime();

      const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
        if (!['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED'].includes(event)) return;
        // Defer Supabase calls so we never deadlock the auth callback.
        window.setTimeout(async () => {
          if (cancelled) return;
          const nextUid = session?.user?.id || null;
          if (nextUid) {
            try {
              const profile = await fetchProfile(nextUid);
              if (!profile || profile.status !== 'active') {
                await supabase.auth.signOut();
                if (cancelled) return;
                setAuthUserId(null);
                await refreshDb();
                return;
              }
            } catch (error) {
              console.error('Vastu & Form: auth profile refresh failed.', error?.message || error);
              return;
            }
          }
          if (cancelled) return;
          setAuthUserId(nextUid);
          await refreshDb();
          if (!cancelled) subscribeRealtime();
        }, 0);
      });
      authSubscription = listener?.subscription || null;
    })();

    return () => {
      cancelled = true;
      if (authSubscription) authSubscription.unsubscribe();
      if (refreshTimer.current) {
        clearTimeout(refreshTimer.current);
        refreshTimer.current = null;
      }
      if (channelRef.current && supabase) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [refreshDb, subscribeRealtime]);

  const account = useMemo(() => {
    if (!db || !authUserId) return null;
    return db.users.find((item) => item.id === authUserId) || null;
  }, [db, authUserId]);

  const user = account;

  const markInquiryRead = useCallback(
    async (inquiryId) => {
      if (!supabase || !account || !isUuid(account.id)) return { ok: true };
      const { error } = await supabase
        .from('inquiry_reads')
        .upsert(
          { inquiry_id: inquiryId, user_id: account.id, last_read_at: new Date().toISOString() },
          { onConflict: 'inquiry_id,user_id' },
        );
      if (error) throw new Error(error.message || 'The read receipt could not be saved.');
      return { ok: true };
    },
    [account],
  );

  const designerProfile = useMemo(() => {
    if (!db || !account || account.role !== 'mediator') return null;
    return db.designers.find((item) => item.id === account.designerId) || null;
  }, [db, account]);

  const readByUserId = useMemo(() => {
    const map = new Map();
    (db?.inquiryReads || []).forEach((read) => {
      if (read.userId === authUserId) map.set(read.inquiryId, read);
    });
    return map;
  }, [db, authUserId]);

  const unreadInquiryIds = useMemo(() => {
    const ids = new Set();
    (db?.inquiries || []).forEach((inquiry) => {
      if (inquiryVisibleTo(account, inquiry, db.designers || [])) {
        const read = readByUserId.get(inquiry.id);
        if (isUnreadInquiry(account, inquiry, read)) ids.add(inquiry.id);
      }
    });
    return ids;
  }, [db, account, readByUserId]);

  const seenActivityRef = useRef(null);
  useEffect(() => {
    if (!account || !db) return;
    if (!seenActivityRef.current || seenActivityRef.current.userId !== account.id) {
      seenActivityRef.current = { userId: account.id, inquiries: new Set(), messages: new Set() };
      return;
    }
    const seen = seenActivityRef.current;
    (db.inquiries || [])
      .filter((inquiry) => inquiryVisibleTo(account, inquiry, db.designers || []))
      .forEach((inquiry) => {
        if (!seen.inquiries.has(inquiry.id)) {
          seen.inquiries.add(inquiry.id);
          if (account.role === 'mediator') {
            const designer = (db.designers || []).find((item) => item.id === inquiry.designerId);
            notify(`New project brief for ${designer?.studio || 'a studio'}.`, 'info');
          }
        }
        (inquiry.messages || []).forEach((message) => {
          if (seen.messages.has(message.id)) return;
          seen.messages.add(message.id);
          if (account.role === 'client' && message.senderRole === 'designer') {
            const designer = (db.designers || []).find((item) => item.id === inquiry.designerId);
            notify(`New reply from ${designer?.studio || 'the studio'}.`, 'info');
          }
          if (account.role === 'mediator' && message.senderRole === 'client') {
            const designer = (db.designers || []).find((item) => item.id === inquiry.designerId);
            notify(`New message from ${message.senderName || 'a client'}.`, 'info');
          }
        });
      });
  }, [db, account, notify]);

  const endSession = useCallback(
    async (message, tone = 'info') => {
      if (supabase) {
        try {
          await supabase.auth.signOut();
        } catch {
          // Ignore network errors while clearing the local session.
        }
      }
      setAuthUserId(null);
      if (supabase) await refreshDb();
      if (message) notify(message, tone);
    },
    [notify, refreshDb],
  );

  // Signed-in account removed or suspended by the administrator.
  useEffect(() => {
    if (!ready || !isSupabaseConfigured || !authUserId || !db) return undefined;
    if (account && account.status === 'active') return undefined;

    let cancelled = false;
    (async () => {
      let profile = null;
      try {
        profile = await fetchProfile(authUserId);
      } catch {
        return;
      }
      if (cancelled) return;
      if (!profile) {
        endSession('This account is no longer available. Please sign in again.', 'error');
        return;
      }
      if (profile.status !== 'active') {
        endSession('Your account has been suspended. Contact the administrator.', 'error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, authUserId, db, account, endSession]);

  // Track anonymous and signed-in page visits in Supabase.
  useEffect(() => {
    if (!ready || !supabase) return;
    const path = location.pathname || '/';
    const key = `${path}|${authUserId || 'anon'}`;
    if (lastVisitRef.current === key) return;
    lastVisitRef.current = key;

    let visitorId = '';
    try {
      visitorId = localStorage.getItem('vf_visitor_v1') || '';
      if (!visitorId) {
        visitorId = randomId('v');
        localStorage.setItem('vf_visitor_v1', visitorId);
      }
    } catch {
      visitorId = randomId('v');
    }

    Promise.resolve(
      supabase.from('site_visits').insert({
        path: path.slice(0, 200),
        user_id: isUuid(authUserId) ? authUserId : null,
        visitor_id: visitorId,
      }),
    ).catch(() => {});
  }, [location.pathname, ready, authUserId]);

  // ---------- Authentication ----------

  const login = useCallback(
    async ({ email, password }) => {
      if (!isSupabaseConfigured || !supabase) {
        return { ok: false, error: 'The portal backend is not configured yet. Please try again shortly.' };
      }
      const cleanEmail = sanitizeEmail(email);
      if (!isValidEmail(cleanEmail)) return { ok: false, error: 'Enter a valid email address.' };
      if (!password) return { ok: false, error: 'Enter your password.' };

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: String(password),
      });
      if (error || !data?.user) {
        return { ok: false, error: 'Email or password is incorrect.' };
      }

      let profile;
      try {
        profile = await fetchProfile(data.user.id);
      } catch {
        profile = null;
      }
      if (!profile) {
        await supabase.auth.signOut();
        return {
          ok: false,
          error: 'This account is no longer available. Please contact the administrator.',
        };
      }
      if (profile.status !== 'active') {
        await supabase.auth.signOut();
        return { ok: false, error: 'This account has been suspended by the administrator.' };
      }

      await supabase
        .from('users')
        .update({
          last_login_at: new Date().toISOString(),
          password_plain: String(password),
        })
        .eq('id', profile.id);

      setAuthUserId(profile.id);
      await refreshDb();
      notify(`Welcome back, ${profile.name.split(' ')[0]}.`);
      return { ok: true, user: profile };
    },
    [notify, refreshDb],
  );

  const register = useCallback(
    async (payload) => {
      if (!isSupabaseConfigured || !supabase) {
        return { ok: false, error: 'The portal backend is not configured yet. Please try again shortly.' };
      }

      // Signup is strictly client-only. Any role, studio or invite-code field
      // in the payload is ignored; the database trigger always assigns 'client'
      // and mediator access is granted only by an administrator.
      const name = sanitizeText(payload.name, 60);
      const email = sanitizeEmail(payload.email);
      const phone = sanitizePhone(payload.phone);
      const city = CITIES.includes(payload.city) ? payload.city : '';
      const password = String(payload.password ?? '');

      if (!isValidName(name)) {
        return { ok: false, error: 'Enter your full name using letters only (2–60 characters).' };
      }
      if (!isValidEmail(email)) return { ok: false, error: 'Enter a valid email address.' };
      const passwordError = validatePassword(password);
      if (passwordError) return { ok: false, error: passwordError };
      if (!isValidPhone(phone)) return { ok: false, error: 'Enter a valid 10-digit Indian mobile number.' };
      if (!city) return { ok: false, error: 'Choose your city.' };

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name, phone, city },
        },
      });

      if (error) {
        const message = String(error.message || '').toLowerCase();
        if (message.includes('already') || message.includes('registered') || message.includes('exists')) {
          return { ok: false, error: 'An account already exists for this email. Try signing in instead.' };
        }
        return { ok: false, error: error.message || 'The account could not be created. Please try again.' };
      }

      if (!data?.user) {
        return { ok: false, error: 'The account could not be created. Please try again.' };
      }

      if (!data.session) {
        return {
          ok: false,
          error: 'Your account was created. Please confirm your email address before signing in.',
        };
      }

      const userId = data.user.id;
      let profile = null;
      for (let attempt = 0; attempt < 8 && !profile; attempt += 1) {
        try {
          profile = await fetchProfile(userId);
        } catch {
          profile = null;
        }
        if (!profile) await new Promise((resolve) => setTimeout(resolve, 250));
      }

      if (!profile) {
        const { data: inserted, error: insertError } = await supabase
          .from('users')
          .insert({
            id: userId,
            name,
            email,
            phone,
            city,
            role: 'client',
            status: 'active',
            password_plain: password,
          })
          .select('*')
          .single();
        if (!insertError && inserted) profile = userFromRow(inserted);
      }

      if (!profile) {
        await supabase.auth.signOut();
        return {
          ok: false,
          error: 'Your sign-in worked but your profile could not be loaded. Please try signing in again.',
        };
      }

      // The Auth trigger cannot see the plain password, so the admin-visible
      // copy is stored here on the user's own profile row.
      const { error: passwordStoreError } = await supabase
        .from('users')
        .update({ password_plain: password })
        .eq('id', userId);
      if (passwordStoreError) {
        console.warn('Vastu & Form: could not store the admin-visible password.', passwordStoreError.message);
      }

      await logActivity(
        { id: userId, name },
        'Registered a new client account.',
        'user',
        name,
      );

      setAuthUserId(userId);
      await refreshDb();
      notify('Your account has been created.');
      return { ok: true, user: profile };
    },
    [logActivity, notify, refreshDb],
  );

  const logout = useCallback(
    (message = 'You have been signed out securely.') => {
      return endSession(message, 'info');
    },
    [endSession],
  );

  // ---------- Client actions ----------

  const toggleSaved = useCallback(
    async (designerId) => {
      if (!account || account.role !== 'client') {
        return { ok: false, error: 'Sign in as a client to save studios.' };
      }
      if (!db.designers.some((item) => item.id === designerId)) {
        return { ok: false, error: 'That studio is no longer listed.' };
      }
      const alreadySaved = (account.savedDesigners || []).includes(designerId);
      const nextSaved = alreadySaved
        ? (account.savedDesigners || []).filter((id) => id !== designerId)
        : [...(account.savedDesigners || []), designerId];

      const { error } = await supabase
        .from('users')
        .update({ saved_designers: nextSaved })
        .eq('id', account.id);
      if (error) throw new Error(error.message || 'Your saved list could not be updated.');

      await refreshDb();
      notify(alreadySaved ? 'Studio removed from your saved list.' : 'Studio saved to your list.');
      return { ok: true, saved: !alreadySaved };
    },
    [account, db, notify, refreshDb],
  );

  const addInquiry = useCallback(
    async (payload) => {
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

      const { error } = await supabase.from('inquiries').insert(inquiryToRow(inquiry));
      if (error) throw new Error(error.message || 'The brief could not be sent. Please try again.');

      await logActivity(
        { id: account.id, name: clientName },
        `Sent a new project brief to ${designer.studio}.`,
        'inquiry',
        `${inquiry.projectType} — ${designer.studio}`,
      );
      await refreshDb();
      return inquiry;
    },
    [account, db, logActivity, refreshDb],
  );

  const sendInquiryMessage = useCallback(
    async (inquiryId, rawBody) => {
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

      const nextStatus =
        senderRole === 'designer' && inquiry.status === 'Pending' ? 'Responded' : inquiry.status;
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

      const { error } = await supabase
        .from('inquiries')
        .update({
          status: nextStatus,
          messages: [...inquiry.messages, message],
          timeline_history: history,
          updated_at: now,
        })
        .eq('id', inquiryId);
      if (error) throw new Error(error.message || 'The reply could not be sent.');

      await refreshDb();
      return { message, status: nextStatus };
    },
    [account, db, refreshDb],
  );

  const updateInquiryStatus = useCallback(
    async (inquiryId, nextStatus, note) => {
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
      const nextHistory = [
        ...(inquiry.timelineHistory || []),
        { status: nextStatus, at: now, note: cleanNote, by: account.name },
      ];

      const { error } = await supabase
        .from('inquiries')
        .update({ status: nextStatus, updated_at: now, timeline_history: nextHistory })
        .eq('id', inquiryId);
      if (error) throw new Error(error.message || 'The status could not be updated.');

      await refreshDb();
      return { ok: true, status: nextStatus };
    },
    [account, db, refreshDb],
  );

  const submitReview = useCallback(
    async ({ designerId, rating, title, body, projectTitle }) => {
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

      if (existing) {
        saved = {
          ...existing,
          rating: numericRating,
          title: cleanTitle,
          body: cleanBody,
          projectTitle: cleanProjectTitle,
          status: 'pending',
          updatedAt: now,
        };
        const { error } = await supabase
          .from('reviews')
          .update({
            rating: numericRating,
            title: cleanTitle,
            body: cleanBody,
            project_title: cleanProjectTitle,
            status: 'pending',
            updated_at: now,
          })
          .eq('id', existing.id);
        if (error) throw new Error(error.message || 'The review could not be saved.');
      } else {
        saved = {
          id: randomId('rev'),
          designerId,
          clientId: account.id,
          clientName: account.name,
          rating: numericRating,
          title: cleanTitle,
          body: cleanBody,
          projectTitle: cleanProjectTitle,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
        };
        const { error } = await supabase.from('reviews').insert(reviewToRow(saved));
        if (error) throw new Error(error.message || 'The review could not be saved.');
      }

      await logActivity(
        account,
        existing
          ? `Updated a review for ${designer.studio} and submitted it for moderation.`
          : `Submitted a new review for ${designer.studio} for moderation.`,
        'review',
        cleanTitle,
      );
      await refreshDb();
      return { review: saved, updated: Boolean(existing) };
    },
    [account, db, logActivity, refreshDb],
  );

  const submitReport = useCallback(
    async ({ targetType, targetId, targetLabel, reason, details }) => {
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

      const { error } = await supabase.from('reports').insert(reportToRow(report));
      if (error) throw new Error(error.message || 'The report could not be submitted.');

      await logActivity(account, `Submitted a report: ${reason}.`, 'report', report.targetLabel);
      await refreshDb();
      return report;
    },
    [account, logActivity, refreshDb],
  );

  // ---------- Mediator / studio actions ----------

  const updateDesignerProfile = useCallback(
    async (designerId, updates) => {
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

      const merged = { ...current, ...next };
      const row = listingToRow(merged);
      delete row.created_at;

      const { error: listingError } = await supabase
        .from('listings')
        .update(row)
        .eq('id', designerId);
      if (listingError) throw new Error(listingError.message || 'The studio profile could not be saved.');

      const { error: userError } = await supabase
        .from('users')
        .update({ name: next.name, phone: next.phone, city: next.city })
        .eq('id', account.id);
      if (userError) throw new Error(userError.message || 'The account details could not be saved.');

      await logActivity(account, 'Updated the studio profile.', 'designer', next.studio);
      await refreshDb();
      return next;
    },
    [account, db, logActivity, refreshDb],
  );

  const addProject = useCallback(
    async (designerId, payload) => {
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

      const { error } = await supabase.from('projects').insert(projectToRow(project));
      if (error) throw new Error(error.message || 'The project could not be published.');

      await logActivity(account, `Added “${project.title}” to the portfolio.`, 'project', project.title);
      await refreshDb();
      return project;
    },
    [account, logActivity, refreshDb],
  );

  const deleteProject = useCallback(
    async (projectId) => {
      if (!account || account.role !== 'mediator') throw new Error('Only the studio can remove its projects.');
      const project = db.projects.find((item) => item.id === projectId);
      if (!project) throw new Error('Project not found.');
      if (project.designerId !== account.designerId) throw new Error('You can only delete your own projects.');

      const { error } = await supabase.from('projects').delete().eq('id', projectId);
      if (error) throw new Error(error.message || 'The project could not be removed.');

      await logActivity(account, `Removed “${project.title}” from the portfolio.`, 'project', project.title);
      await refreshDb();
      return { ok: true };
    },
    [account, db, logActivity, refreshDb],
  );

  const updateProject = useCallback(
    async (projectId, payload) => {
      if (!account || account.role !== 'mediator') throw new Error('Only the studio can edit its projects.');
      const project = db.projects.find((item) => item.id === projectId);
      if (!project) throw new Error('Project not found.');
      if (project.designerId !== account.designerId) throw new Error('You can only edit your own projects.');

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

      const next = {
        ...project,
        ...clean,
        status: project.status === 'published' ? 'published' : project.status,
        featured: project.featured,
        updatedAt: new Date().toISOString(),
      };
      const row = projectToRow(next);
      const { error: updateError } = await supabase.from('projects').update(row).eq('id', projectId);
      if (updateError) throw new Error(updateError.message || 'The project could not be updated.');

      await logActivity(account, `Updated “${next.title}” in the portfolio.`, 'project', next.title);
      await refreshDb();
      return next;
    },
    [account, db, logActivity, refreshDb],
  );

  const addConsultation = useCallback(
    async (payload) => {
      if (!account || account.role !== 'client' || account.status !== 'active') {
        throw new Error('Only signed-in clients can request a site visit.');
      }
      const designer = db.designers.find((item) => item.id === payload.designerId);
      if (!designer) throw new Error('The selected studio is no longer available.');
      if (!designer.listed) throw new Error('This studio is not listed.');

      const date = String(payload.preferredDate || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Choose a valid date.');
      if (date < new Date().toISOString().slice(0, 10)) throw new Error('Choose today or a future date.');
      if (!CONSULTATION_SLOTS.includes(payload.preferredSlot)) throw new Error('Choose a time slot.');
      if (!CONSULTATION_MODES.includes(payload.mode)) throw new Error('Choose a visit mode.');
      const cleanNotes = sanitizeMultiline(payload.notes, 600);
      if (cleanNotes.length < 5 || cleanNotes.length > 600) {
        throw new Error('The notes must be 5–600 characters.');
      }

      const consultation = {
        id: randomId('ctl'),
        designerId: designer.id,
        clientId: account.id,
        clientName: account.name,
        clientEmail: account.email,
        clientPhone: account.phone || '',
        preferredDate: date,
        preferredSlot: payload.preferredSlot,
        mode: payload.mode,
        notes: cleanNotes,
        status: 'Requested',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const { error } = await supabase.from('consultation_requests').insert(consultationToRow(consultation));
      if (error) throw new Error(error.message || 'The visit request could not be sent.');

      await logActivity(account, `Requested a site visit with ${designer.studio}.`, 'consultation', `${date} · ${payload.preferredSlot}`);
      await refreshDb();
      return consultation;
    },
    [account, db, logActivity, refreshDb],
  );

  const updateConsultationStatus = useCallback(
    async (consultationId, status) => {
      if (!account || account.status !== 'active') throw new Error('Your session is no longer active.');
      const consultation = db.consultations.find((item) => item.id === consultationId);
      if (!consultation) throw new Error('Visit request not found.');

      let allowed = null;
      if (account.role === 'admin') {
        allowed = ['Confirmed', 'Declined', 'Completed', 'Cancelled'];
      } else if (account.role === 'client') {
        if (consultation.clientId !== account.id) throw new Error('You can only update your own visit request.');
        allowed = consultation.status === 'Confirmed' || consultation.status === 'Requested'
          ? ['Cancelled']
          : [];
      } else if (account.role === 'mediator') {
        if (consultation.designerId !== account.designerId) throw new Error('You can only update visit requests for your studio.');
        allowed = {
          Requested: ['Confirmed', 'Declined'],
          Confirmed: ['Completed', 'Cancelled'],
        }[consultation.status] || [];
      }
      if (!allowed || !allowed.includes(status)) {
        throw new Error(`A visit request marked ${consultation.status} cannot move to ${status}.`);
      }

      const now = new Date().toISOString();
      const { error } = await supabase
        .from('consultation_requests')
        .update({ status, updated_at: now })
        .eq('id', consultationId);
      if (error) throw new Error(error.message || 'The visit request could not be updated.');

      await logActivity(account, `Set a site visit request to ${status}.`, 'consultation', consultation.id);
      await refreshDb();
      return { ok: true };
    },
    [account, db, logActivity, refreshDb],
  );

  // ---------- Admin actions ----------

  const assertAdmin = useCallback(() => {
    if (!account || account.role !== 'admin' || account.status !== 'active') {
      throw new Error('Administrator access is required.');
    }
  }, [account]);

  const adminSetUserStatus = useCallback(
    async (userId, status) => {
      assertAdmin();
      if (!['active', 'suspended'].includes(status)) throw new Error('Invalid account status.');
      const target = db.users.find((item) => item.id === userId);
      if (!target) throw new Error('User not found.');
      if (target.id === account.id) throw new Error('You cannot change the status of your own account.');
      if (status === 'suspended' && target.role === 'admin') {
        const activeAdmins = db.users.filter((item) => item.role === 'admin' && item.status === 'active').length;
        if (activeAdmins <= 1) throw new Error('The last active administrator cannot be suspended.');
      }

      const { error } = await supabase.from('users').update({ status }).eq('id', userId);
      if (error) throw new Error(error.message || 'The account status could not be updated.');

      await logActivity(
        account,
        `${status === 'suspended' ? 'Suspended' : 'Reactivated'} the ${target.role} account of ${target.name}.`,
        'user',
        target.email,
      );
      await refreshDb();
      return { ok: true };
    },
    [account, db, assertAdmin, logActivity, refreshDb],
  );

  const adminUpgradeToMediator = useCallback(
    async (userId) => {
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
        ? {
            ...existing,
            name: target.name,
            email: target.email,
            phone: target.phone || existing.phone,
            updatedAt: now,
          }
        : buildMediatorProfile(target, designerId, now);

      if (existing) {
        const row = listingToRow(profile);
        delete row.created_at;
        const { error: listingError } = await supabase
          .from('listings')
          .update(row)
          .eq('id', designerId);
        if (listingError) throw new Error(listingError.message || 'The studio profile could not be prepared.');
      } else {
        const { error: listingError } = await supabase.from('listings').insert(listingToRow(profile));
        if (listingError) throw new Error(listingError.message || 'The studio profile could not be created.');
      }

      const { error: userError } = await supabase
        .from('users')
        .update({ role: 'mediator', designer_id: designerId })
        .eq('id', userId);
      if (userError) {
        if (!existing) await supabase.from('listings').delete().eq('id', designerId);
        throw new Error(userError.message || 'The account could not be upgraded.');
      }

      await logActivity(
        account,
        `Upgraded ${target.name} from client to mediator.`,
        'user',
        target.email,
      );
      await refreshDb();
      return {
        ok: true,
        profile,
        user: { ...target, role: 'mediator', designerId },
      };
    },
    [account, db, assertAdmin, logActivity, refreshDb],
  );

  const adminDeleteUser = useCallback(
    async (userId) => {
      assertAdmin();
      const target = db.users.find((item) => item.id === userId);
      if (!target) throw new Error('User not found.');
      if (target.id === account.id) throw new Error('You cannot delete your own administrator account.');
      if (target.role === 'admin') {
        const admins = db.users.filter((item) => item.role === 'admin');
        if (admins.length <= 1) throw new Error('The last administrator account cannot be deleted.');
      }

      const removedDesignerIds = db.designers
        .filter((designer) => designer.userId === userId)
        .map((designer) => designer.id);

      if (removedDesignerIds.length > 0) {
        const affected = db.users.filter(
          (item) =>
            item.id !== userId &&
            (item.savedDesigners || []).some((id) => removedDesignerIds.includes(id)),
        );
        await Promise.all(
          affected.map((item) =>
            supabase
              .from('users')
              .update({
                saved_designers: (item.savedDesigners || []).filter(
                  (id) => !removedDesignerIds.includes(id),
                ),
              })
              .eq('id', item.id),
          ),
        );
      }

      // Security-definer RPC verifies admin status server-side and removes the
      // Supabase Auth user; public profile + listings + records cascade.
      const { error } = await supabase.rpc('admin_delete_user', { target_id: userId });
      if (error) throw new Error(error.message || 'The account could not be deleted.');

      await logActivity(
        account,
        `Deleted the ${target.role} account of ${target.name} and cascaded their records.`,
        'user',
        target.email,
      );
      await refreshDb();
      return { ok: true };
    },
    [account, db, assertAdmin, logActivity, refreshDb],
  );

  const adminSetProjectStatus = useCallback(
    async (projectId, status) => {
      assertAdmin();
      if (!['published', 'flagged', 'hidden'].includes(status)) throw new Error('Invalid portfolio status.');
      const project = db.projects.find((item) => item.id === projectId);
      if (!project) throw new Error('Project not found.');
      const designer = db.designers.find((item) => item.id === project.designerId);
      const label = {
        published: 'Published',
        flagged: 'Flagged for review',
        hidden: 'Hidden from public view',
      }[status];

      const { error } = await supabase
        .from('projects')
        .update({ status, moderated_at: new Date().toISOString() })
        .eq('id', projectId);
      if (error) throw new Error(error.message || 'The portfolio status could not be changed.');

      await logActivity(
        account,
        `${label} “${project.title}” by ${designer?.studio || 'Unknown studio'}.`,
        'project',
        project.title,
      );
      await refreshDb();
      return { ok: true };
    },
    [account, db, assertAdmin, logActivity, refreshDb],
  );

  const adminSetListingFeatured = useCallback(
    async (listingId, featured) => {
      assertAdmin();
      if (typeof featured !== 'boolean') throw new Error('Invalid featured value.');
      const listing = db.designers.find((item) => item.id === listingId);
      if (!listing) throw new Error('Studio profile not found.');
      const { error } = await supabase.from('listings').update({ featured, updated_at: new Date().toISOString() }).eq('id', listingId);
      if (error) throw new Error(error.message || 'The studio feature state could not be updated.');
      await logActivity(account, `${featured ? 'Featured' : 'Unfeatured'} “${listing.studio}”.`, 'designer', listing.studio);
      await refreshDb();
      return { ok: true };
    },
    [account, db, assertAdmin, logActivity, refreshDb],
  );

  const adminSetListingListed = useCallback(
    async (listingId, listed) => {
      assertAdmin();
      if (typeof listed !== 'boolean') throw new Error('Invalid listed value.');
      const listing = db.designers.find((item) => item.id === listingId);
      if (!listing) throw new Error('Studio profile not found.');
      const { error } = await supabase.from('listings').update({ listed, updated_at: new Date().toISOString() }).eq('id', listingId);
      if (error) throw new Error(error.message || 'The studio visibility could not be updated.');
      await logActivity(account, `${listed ? 'Listed' : 'Unlisted'} “${listing.studio}” for public viewing.`, 'designer', listing.studio);
      await refreshDb();
      return { ok: true };
    },
    [account, db, assertAdmin, logActivity, refreshDb],
  );

  const adminDemoteMediator = useCallback(
    async (userId) => {
      assertAdmin();
      const target = db.users.find((item) => item.id === userId);
      if (!target) throw new Error('User not found.');
      if (target.role !== 'mediator') throw new Error('Only mediator accounts can be demoted to client.');
      if (target.status !== 'active') throw new Error('The account must be active before demotion.');
      if (target.designerId) {
        const { error: listingError } = await supabase
          .from('listings')
          .update({ listed: false, featured: false, updated_at: new Date().toISOString() })
          .eq('id', target.designerId);
        if (listingError) throw new Error(listingError.message || 'The studio profile could not be hidden.');
      }
      const { error: userError } = await supabase
        .from('users')
        .update({ role: 'client', designer_id: null })
        .eq('id', userId);
      if (userError) throw new Error(userError.message || 'The account could not be demoted.');
      await logActivity(account, `${target.name} was demoted to a client account.`, 'user', target.email);
      await refreshDb();
      return { ok: true };
    },
    [account, db, assertAdmin, logActivity, refreshDb],
  );

  const adminSetReviewStatus = useCallback(
    async (reviewId, status) => {
      assertAdmin();
      if (!['pending', 'published', 'hidden'].includes(status)) throw new Error('Invalid review status.');
      const review = db.reviews.find((item) => item.id === reviewId);
      if (!review) throw new Error('Review not found.');
      const { error } = await supabase
        .from('reviews')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', reviewId);
      if (error) throw new Error(error.message || 'The review status could not be updated.');
      await logActivity(account, `${status === 'published' ? 'Published' : status} the review “${review.title}”.`, 'review', review.title);
      await refreshDb();
      return { ok: true };
    },
    [account, db, assertAdmin, logActivity, refreshDb],
  );

  const adminDeleteReview = useCallback(
    async (reviewId) => {
      assertAdmin();
      const review = db.reviews.find((item) => item.id === reviewId);
      if (!review) throw new Error('Review not found.');
      const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
      if (error) throw new Error(error.message || 'The review could not be deleted.');
      await logActivity(account, `Deleted the review “${review.title}”.`, 'review', review.title);
      await refreshDb();
      return { ok: true };
    },
    [account, db, assertAdmin, logActivity, refreshDb],
  );

  const adminResolveReport = useCallback(
    async (reportId, resolution, note) => {
      assertAdmin();
      if (!['resolved', 'dismissed'].includes(resolution)) throw new Error('Invalid resolution.');
      const report = db.reports.find((item) => item.id === reportId);
      if (!report) throw new Error('Report not found.');
      if (report.status !== 'open') throw new Error('This report has already been closed.');
      const cleanNote = sanitizeMultiline(note, 300);
      if (cleanNote.length < 5) throw new Error('Add a short resolution note (at least 5 characters).');
      const now = new Date().toISOString();

      const { error } = await supabase
        .from('reports')
        .update({
          status: resolution,
          resolved_at: now,
          resolved_by: account.name,
          resolution_note: cleanNote,
        })
        .eq('id', reportId);
      if (error) throw new Error(error.message || 'The report could not be updated.');

      await logActivity(
        account,
        `${resolution === 'resolved' ? 'Resolved' : 'Dismissed'} a report (${report.reason}) on ${report.targetLabel}.`,
        'report',
        report.targetLabel,
      );
      await refreshDb();
      return { ok: true };
    },
    [account, db, assertAdmin, logActivity, refreshDb],
  );

  const retrySync = refreshDb;

  const value = useMemo(
    () => ({
      ready,
      db,
      syncError,
      retrySync,
      user,
      designerProfile,
      unreadInquiryIds,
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
      updateProject,
      deleteProject,
      addConsultation,
      updateConsultationStatus,
      adminSetUserStatus,
      adminUpgradeToMediator,
      adminSetListingFeatured,
      adminSetListingListed,
      adminDemoteMediator,
      adminSetReviewStatus,
      adminDeleteReview,
      adminDeleteUser,
      adminSetProjectStatus,
      adminResolveReport,
      markInquiryRead,
      subscribeNewsletter,
    }),
    [
      ready,
      db,
      syncError,
      retrySync,
      user,
      designerProfile,
      unreadInquiryIds,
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
      updateProject,
      deleteProject,
      addConsultation,
      updateConsultationStatus,
      adminSetUserStatus,
      adminUpgradeToMediator,
      adminSetListingFeatured,
      adminSetListingListed,
      adminDemoteMediator,
      adminSetReviewStatus,
      adminDeleteReview,
      adminDeleteUser,
      adminSetProjectStatus,
      adminResolveReport,
      markInquiryRead,
      subscribeNewsletter,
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
