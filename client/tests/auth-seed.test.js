import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DB_VERSION, createSeedDatabase } from '../src/data/seed.js';
import { ADMIN_CREDENTIALS } from '../src/utils/authConfig.js';
import {
  MEDIATOR_WHATSAPP_URL,
  ROLE_HOME,
  ROLE_LABELS,
  STORAGE_KEYS,
} from '../src/lib/constants.js';
import { verifyPassword } from '../src/lib/security.js';

test('seed creates exactly one active administrator and no demo accounts', async () => {
  const db = await createSeedDatabase();
  assert.equal(db.version, DB_VERSION);
  assert.equal(DB_VERSION, 2);
  assert.equal(db.users.length, 1);

  const [admin] = db.users;
  assert.equal(admin.role, 'admin');
  assert.equal(admin.status, 'active');
  assert.equal(admin.email, ADMIN_CREDENTIALS.email);
  assert.equal(admin.email, admin.email.toLowerCase());

  const roles = db.users.map((account) => account.role);
  assert.deepEqual(roles, ['admin']);
  assert.ok(!roles.includes('client'));
  assert.ok(!roles.includes('mediator'));
  assert.ok(!roles.includes('designer'));
});

test('admin password is stored only as a salted hash that verifies against the configured password', async () => {
  const db = await createSeedDatabase();
  const [admin] = db.users;
  assert.ok(!('password' in admin));
  assert.ok(!JSON.stringify(db).includes(ADMIN_CREDENTIALS.password));
  assert.equal(await verifyPassword(ADMIN_CREDENTIALS.password, admin.salt, admin.passwordHash), true);
  assert.equal(await verifyPassword('WrongPassword@1', admin.salt, admin.passwordHash), false);
});

test('seed collections start empty so no placeholder marketplace data is shipped', async () => {
  const db = await createSeedDatabase();
  for (const key of ['designers', 'projects', 'reviews', 'inquiries', 'reports']) {
    assert.ok(Array.isArray(db[key]), `${key} should be an array`);
    assert.equal(db[key].length, 0, `${key} should start empty`);
  }
  assert.equal(db.activityLogs.length, 1);
});

test('roles, homes and the mediator WhatsApp link match the public auth contract', () => {
  assert.deepEqual(ROLE_LABELS, { client: 'Client', mediator: 'Mediator', admin: 'Admin' });
  assert.deepEqual(ROLE_HOME, {
    client: '/client-dashboard',
    mediator: '/designer-dashboard',
    admin: '/admin',
  });
  assert.equal(
    MEDIATOR_WHATSAPP_URL,
    'https://wa.me/919817991934?text=Hi%2C%20I%20want%20to%20join%20as%20a%20Mediator%20and%20list%20properties%20on%20your%20portal.',
  );
  assert.match(MEDIATOR_WHATSAPP_URL, /^https:\/\/wa\.me\/919817991934\?text=/);
});

test('admin credentials are configurable and normalised', () => {
  assert.equal(typeof ADMIN_CREDENTIALS.name, 'string');
  assert.ok(ADMIN_CREDENTIALS.name.length > 0);
  assert.equal(ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.email.toLowerCase());
  assert.ok(ADMIN_CREDENTIALS.password.length >= 8);
  assert.equal(STORAGE_KEYS.db, 'vf_db_v1');
  assert.equal(STORAGE_KEYS.session, 'vf_session_v1');
});

const authSource = readFileSync(new URL('../src/pages/Auth.jsx', import.meta.url), 'utf8');
const contextSource = readFileSync(new URL('../src/context/AppContext.jsx', import.meta.url), 'utf8');

test('auth page exposes no role picker, no demo login and no admin credentials', () => {
  assert.ok(!authSource.includes('DEMO_ACCOUNTS'));
  assert.ok(!authSource.includes('Evaluator access'));
  assert.ok(!authSource.includes('inviteCode'));
  assert.ok(!authSource.includes('ADMIN_INVITE_CODE'));
  assert.ok(!authSource.includes('Continue as'));
  assert.ok(!authSource.includes(ADMIN_CREDENTIALS.password));
  assert.ok(!/['"]admin['"]/.test(authSource.replace(/ROLE_HOME/g, '')));
});

test('auth page renders the mediator WhatsApp CTA with the exact copy and safe link attributes', () => {
  assert.ok(authSource.includes('Wanna sign in as a Mediator and sell properties?'));
  assert.ok(authSource.includes('Connect on WhatsApp'));
  assert.ok(authSource.includes('href={MEDIATOR_WHATSAPP_URL}'));
  assert.ok(authSource.includes('target="_blank"'));
  assert.ok(authSource.includes('rel="noopener noreferrer"'));
  assert.ok(authSource.includes('MessageCircle'));
});

test('registration is client-only and ignores caller-supplied roles', () => {
  assert.ok(contextSource.includes("role: 'client'"));
  assert.ok(!contextSource.includes('payload.role'));
  assert.ok(!contextSource.includes("role === 'designer' &&"));
  assert.ok(!contextSource.includes('ADMIN_INVITE_CODE'));
  assert.ok(contextSource.includes('adminUpgradeToMediator'));
  assert.ok(!contextSource.includes("account.role === 'designer'"));
});
