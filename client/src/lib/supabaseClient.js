import { createClient } from '@supabase/supabase-js';

const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};
const url = String(env.VITE_SUPABASE_URL || '').trim();
const anonKey = String(env.VITE_SUPABASE_ANON_KEY || '').trim();

/**
 * The anon public key is safe for the browser because every table is guarded
 * by Row Level Security. The service_role key must never be used here.
 */
export const isSupabaseConfigured = Boolean(
  url.startsWith('https://') && anonKey.length > 20,
);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'vf_supabase_auth',
      },
      realtime: {
        params: { eventsPerSecond: 10 },
      },
    })
  : null;
