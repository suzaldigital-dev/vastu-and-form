import test from 'node:test';
import assert from 'node:assert/strict';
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
} from '../src/lib/security.js';

test('hashPassword is deterministic for a salt and never returns the plain password', async () => {
  const salt = randomHex(16);
  const a = await hashPassword('Client@1234', salt);
  const b = await hashPassword('Client@1234', salt);
  assert.equal(a, b);
  assert.match(a, /^[a-f0-9]{64}$/);
  assert.notEqual(a, 'Client@1234');
});

test('different salts produce different hashes for the same password', async () => {
  const a = await hashPassword('Client@1234', randomHex(16));
  const b = await hashPassword('Client@1234', randomHex(16));
  assert.notEqual(a, b);
});

test('verifyPassword accepts the right password and rejects wrong ones', async () => {
  const salt = randomHex(16);
  const hash = await hashPassword('Designer@1234', salt);
  assert.equal(await verifyPassword('Designer@1234', salt, hash), true);
  assert.equal(await verifyPassword('designer@1234', salt, hash), false);
  assert.equal(await verifyPassword('Designer@1234', 'other-salt', hash), false);
  assert.equal(await verifyPassword('Designer@1234', salt, 'short'), false);
});

test('random IDs are unique and prefixed', () => {
  const ids = new Set(Array.from({ length: 50 }, () => randomId('inq')));
  assert.equal(ids.size, 50);
  for (const id of ids) assert.match(id, /^inq_/);
});

test('sanitizeText strips markup, nested tags, script schemes and event handlers', () => {
  assert.equal(sanitizeText('<b>Hello</b> world'), 'Hello world');
  const nested = sanitizeText('<scr<script>ipt>alert(1)</script>');
  assert.equal(nested.includes('<'), false);
  assert.equal(nested.includes('>'), false);
  assert.equal(nested.includes('script'), false);
  assert.match(nested, /alert\(1\)/);
  assert.equal(sanitizeText('javascript:alert(1)'), 'alert(1)');
  assert.equal(sanitizeText('<img src=x onerror=alert(1)>'), '');
  assert.equal(sanitizeText('Safe text onerror=alert(1) here'), 'Safe text alert(1) here');
  assert.equal(sanitizeText('  lots   of\tspace  '), 'lots of space');
  assert.equal(sanitizeText('abcdefgh', 4), 'abcd');
  assert.equal(sanitizeText(null), '');
});

test('sanitizeMultiline keeps line breaks but removes markup and runaway blank lines', () => {
  const cleaned = sanitizeMultiline('<p>Line one</p>\n\n\n\nLine two <script>bad()</script>');
  assert.equal(cleaned.includes('<'), false);
  assert.equal(cleaned.includes('\n\n\n'), false);
  assert.match(cleaned, /Line one/);
  assert.match(cleaned, /Line two/);
});

test('email and phone sanitizers constrain characters and length', () => {
  assert.equal(sanitizeEmail('  Client@VastuForm.Demo '), 'client@vastuform.demo');
  assert.equal(sanitizeEmail('<a>bad</a>@Example.com'), 'abada@example.com');
  assert.equal(sanitizeEmail('bad email@example.com'), 'bademail@example.com');
  assert.equal(sanitizePhone('+91 98765-43210'), '+91 98765-43210');
  assert.equal(sanitizePhone('98765abc43210'), '9876543210');
});

test('safeRedirect only allows same-origin absolute paths', () => {
  assert.equal(safeRedirect('/client-dashboard'), '/client-dashboard');
  assert.equal(safeRedirect('/inquiry?designer=d-meera'), '/inquiry?designer=d-meera');
  assert.equal(safeRedirect('https://evil.example/steal'), null);
  assert.equal(safeRedirect('//evil.example/steal'), null);
  assert.equal(safeRedirect('/auth?redirect=x'), null);
  assert.equal(safeRedirect('javascript:alert(1)'), null);
  assert.equal(safeRedirect('/\\evil.example'), null);
  assert.equal(safeRedirect(''), null);
  assert.equal(safeRedirect(undefined), null);
});
