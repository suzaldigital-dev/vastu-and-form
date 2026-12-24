/**
 * Client-side security helpers.
 * In a production deployment with a server, password hashing and authorization
 * must be repeated on the backend. This module keeps the browser-only demo honest:
 * no plain-text passwords are ever persisted and every free-text value is sanitised
 * before it enters the local datastore.
 */

const encoder = new TextEncoder();

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function randomHex(bytes = 16) {
  const values = new Uint8Array(bytes);
  crypto.getRandomValues(values);
  return Array.from(values)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function randomId(prefix = 'id') {
  const uuid =
    typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${randomHex(8)}`;
  return `${prefix}_${uuid}`;
}

export async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(String(value)));
  return toHex(digest);
}

/**
 * Salted SHA-256 for the LocalStorage fallback / unit tests. Production auth
 * runs through Supabase Auth. The static pepper
 * prevents a rainbow-table lookup against the random per-user salt.
 */
export async function hashPassword(password, salt) {
  return sha256Hex(`${salt}:${password}:vastu-form::sha256::v1`);
}

export async function verifyPassword(password, salt, expectedHash) {
  const candidate = await hashPassword(password, salt);
  if (candidate.length !== expectedHash.length) return false;
  let mismatch = 0;
  for (let index = 0; index < candidate.length; index += 1) {
    mismatch |= candidate.charCodeAt(index) ^ expectedHash.charCodeAt(index);
  }
  return mismatch === 0;
}

/**
 * Removes markup, event handlers and script-like URL schemes. Nested tags are
 * stripped in a loop so inputs such as "<scr<script>ipt>" cannot reassemble.
 */
function stripDangerous(input) {
  let text = String(input ?? '').replace(/\0/g, '');
  let previous;
  do {
    previous = text;
    text = text.replace(/<[^>]*>/g, ' ');
  } while (text !== previous);

  return text
    .replace(/[<>]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/on[a-z]+\s*=/gi, '');
}

export function sanitizeText(input, maxLength = 300) {
  return stripDangerous(input).replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function sanitizeMultiline(input, maxLength = 2000) {
  return stripDangerous(input)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeEmail(input) {
  return String(input ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9@._+-]/g, '')
    .slice(0, 120);
}

export function sanitizePhone(input) {
  return String(input ?? '')
    .trim()
    .replace(/[^\d+\s-]/g, '')
    .slice(0, 18);
}

/** Only allow same-origin, absolute-path redirects after authentication. */
export function safeRedirect(target) {
  if (!target || typeof target !== 'string') return null;
  if (!target.startsWith('/') || target.startsWith('//') || target.startsWith('/auth')) return null;
  if (target.includes('://') || target.includes('\\')) return null;
  return target;
}
