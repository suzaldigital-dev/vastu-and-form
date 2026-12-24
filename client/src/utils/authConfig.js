/**
 * Reference credentials for the single administrator account.
 *
 * In the Supabase-backed build the administrator is a real Supabase Auth user
 * (created once in the `vastu-and-form-portal` project) whose `public.users`
 * profile has role = 'admin'. No client, mediator or demo accounts are seeded.
 *
 * These defaults mirror that account and are also used by the LocalStorage
 * fallback seed exercised in unit tests. They are never rendered in the UI.
 */
const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

export const ADMIN_CREDENTIALS = Object.freeze({
  name: env.VITE_ADMIN_NAME || 'Platform Admin',
  email: String(env.VITE_ADMIN_EMAIL || 'admin@vastuform.in').trim().toLowerCase(),
  password: env.VITE_ADMIN_PASSWORD || 'Admin@1234',
});
