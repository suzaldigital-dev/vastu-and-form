import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidEmail,
  isValidImageUrl,
  isValidName,
  isValidPhone,
  passwordStrength,
  validateBriefPayload,
  validateBudgetRange,
  validatePassword,
  validateProjectPayload,
} from '../src/lib/validators.js';

test('email validation accepts normal addresses and rejects malformed ones', () => {
  assert.equal(isValidEmail('client@vastuform.demo'), true);
  assert.equal(isValidEmail('meera.kapoor+studio@vastuform.in'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('a@b'), false);
  assert.equal(isValidEmail('a b@example.com'), false);
  assert.equal(isValidEmail(''), false);
  assert.equal(isValidEmail(`${'a'.repeat(115)}@example.com`), false);
});

test('Indian mobile numbers accept 10-digit and +91 formats with optional spacing', () => {
  assert.equal(isValidPhone('9876543210'), true);
  assert.equal(isValidPhone('+91 98200 41187'), true);
  assert.equal(isValidPhone('+91-9811052091'), true);
  assert.equal(isValidPhone('5812345678'), false, 'must start with 6-9');
  assert.equal(isValidPhone('98765'), false);
  assert.equal(isValidPhone('98765432101'), false);
  assert.equal(isValidPhone('+1 9876543210'), false);
});

test('names allow letters, spaces and common punctuation only', () => {
  assert.equal(isValidName('Aarav Khanna'), true);
  assert.equal(isValidName("Devika O'Neil-Rao"), true);
  assert.equal(isValidName('A'), false);
  assert.equal(isValidName('Client 123'), false);
  assert.equal(isValidName('<script>alert(1)</script>'), false);
});

test('image URLs must be secure https URLs on real hosts', () => {
  assert.equal(isValidImageUrl('https://images.unsplash.com/photo-1600585154340-be6161a56a0c'), true);
  assert.equal(isValidImageUrl('http://images.unsplash.com/photo-1'), false);
  assert.equal(isValidImageUrl('javascript:alert(1)'), false);
  assert.equal(isValidImageUrl('data:image/png;base64,AAAA'), false);
  assert.equal(isValidImageUrl('https://localhost/image.jpg'), false);
  assert.equal(isValidImageUrl('https://127.0.0.1/image.jpg'), false);
  assert.equal(isValidImageUrl(''), false);
});

test('password policy requires length, mixed case, a number and a special character', () => {
  assert.equal(validatePassword('Client@1234'), '');
  assert.equal(validatePassword('Designer@1234'), '');
  assert.match(validatePassword('Sh0rt!A'), /at least 8/);
  assert.match(validatePassword('alllowercase1!'), /upper and lowercase/);
  assert.match(validatePassword('NoNumbers!!'), /number/);
  assert.match(validatePassword('NoSpecial123'), /special character/);
  assert.match(validatePassword(''), /required/);

  const strong = passwordStrength('Client@1234');
  assert.equal(strong.checks.every((check) => check.pass), true);
  assert.equal(strong.label, 'Strong');
  const weak = passwordStrength('abc');
  assert.equal(weak.checks.every((check) => check.pass), false);
  assert.equal(weak.label, 'Too weak');
  assert.equal(passwordStrength('').label, 'Enter a password');
});

test('budget range validation enforces sane bounds in ₹ Lakhs', () => {
  assert.equal(validateBudgetRange(18, 65), '');
  assert.match(validateBudgetRange('', 65), /both budget limits/);
  assert.match(validateBudgetRange(0, 65), /at least/);
  assert.match(validateBudgetRange(10, 5001), /cannot exceed/);
  assert.match(validateBudgetRange(80, 20), /cannot be greater/);
});

test('project payload validation returns field-level errors', () => {
  const valid = {
    title: 'The Neem Courtyard House',
    style: 'Modern Indian',
    category: 'Residential',
    location: 'Alibaug, Maharashtra',
    area: '3200',
    year: String(new Date().getFullYear()),
    description: 'A courtyard house planned around a mature neem tree, with lime-plaster walls, deep verandahs and cross ventilation that keeps the rooms cool through a Konkan summer.',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c',
    materials: ['Lime plaster', 'Reclaimed teak'],
  };
  assert.deepEqual(validateProjectPayload(valid), {});

  const broken = validateProjectPayload({
    title: 'ab',
    style: '',
    category: '',
    location: '',
    area: '20',
    year: '1900',
    description: 'too short',
    image: 'http://example.com/a.jpg',
    materials: [],
  });
  assert.deepEqual(
    Object.keys(broken).sort(),
    ['area', 'category', 'description', 'image', 'location', 'materials', 'style', 'title', 'year'].sort(),
  );
  assert.equal(validateProjectPayload({ ...valid, year: String(new Date().getFullYear() + 5) }).year !== undefined, true);
  assert.equal(validateProjectPayload({ ...valid, materials: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'] }).materials !== undefined, true);
});

test('client brief validation covers every required field', () => {
  const valid = {
    designerId: 'd-meera',
    projectType: 'Residential — Apartment',
    area: '1800',
    budget: '60',
    timeline: '1–3 months',
    city: 'Pune',
    requirements: 'We want a calm, light-filled apartment interior with reclaimed teak joinery and a generous dining table for a family of five.',
    clientName: 'Ishita Rao',
    clientEmail: 'ishita@example.com',
    clientPhone: '9876543210',
  };
  assert.deepEqual(validateBriefPayload(valid), {});

  const empty = validateBriefPayload({});
  for (const field of ['designerId', 'projectType', 'area', 'budget', 'timeline', 'city', 'requirements', 'clientName', 'clientEmail', 'clientPhone']) {
    assert.equal(typeof empty[field], 'string', `expected an error for ${field}`);
  }
  assert.equal(validateBriefPayload({ ...valid, budget: '0' }).budget !== undefined, true);
  assert.equal(validateBriefPayload({ ...valid, area: '50' }).area !== undefined, true);
  assert.equal(validateBriefPayload({ ...valid, clientPhone: '12345' }).clientPhone !== undefined, true);
  assert.equal(validateBriefPayload({ ...valid, requirements: 'too short' }).requirements !== undefined, true);
});
