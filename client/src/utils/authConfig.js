/**
 * Single source of truth for the one pre-seeded administrator account.
 *
 * Override any of these values in `client/.env.local` (or in the hosting
 * provider's environment settings) before building:
 *
 *   VITE_ADMIN_NAME=Your Name
 *   VITE_ADMIN_EMAIL=you@example.com
 *   VITE_ADMIN_PASSWORD=YourStrongPassword1!
 *
 * The seed only creates this admin account. No client, mediator or demo
 * accounts are seeded. Credentials are never rendered anywhere in the UI.
 */
const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

export const ADMIN_CREDENTIALS = Object.freeze({
  name: env.VITE_ADMIN_NAME || 'Platform Admin',
  email: String(env.VITE_ADMIN_EMAIL || 'admin@vastuform.demo').trim().toLowerCase(),
  password: env.VITE_ADMIN_PASSWORD || 'Admin@1234',
});
