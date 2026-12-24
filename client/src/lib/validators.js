export const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
export const PHONE_PATTERN = /^(?:\+91[\s-]?)?[6-9](?:[\s-]?\d){9}$/;
export const NAME_PATTERN = /^[A-Za-z][A-Za-z .'-]{1,59}$/;

export function isValidEmail(value) {
  const email = String(value ?? '').trim();
  return email.length <= 120 && EMAIL_PATTERN.test(email);
}

export function isValidPhone(value) {
  const phone = String(value ?? '').trim();
  return PHONE_PATTERN.test(phone);
}

export function isValidName(value) {
  return NAME_PATTERN.test(String(value ?? '').trim());
}

/** Image URLs must be absolute HTTPS URLs on a real host. */
export function isValidImageUrl(value) {
  const raw = String(value ?? '').trim();
  if (!raw || raw.length > 600) return false;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return false;
    if (!url.hostname || url.hostname === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function passwordChecks(password = '') {
  const value = String(password);
  return [
    { label: '8–72 characters', pass: value.length >= 8 && value.length <= 72 },
    { label: 'Upper & lowercase letter', pass: /[a-z]/.test(value) && /[A-Z]/.test(value) },
    { label: 'At least one number', pass: /\d/.test(value) },
    { label: 'One special character', pass: /[^A-Za-z0-9]/.test(value) },
  ];
}

export function validatePassword(password) {
  const value = String(password ?? '');
  if (!value) return 'Password is required.';
  if (value.length < 8) return 'Use at least 8 characters.';
  if (value.length > 72) return 'Keep the password under 72 characters.';
  if (!/[a-z]/.test(value) || !/[A-Z]/.test(value)) return 'Include both upper and lowercase letters.';
  if (!/\d/.test(value)) return 'Include at least one number.';
  if (!/[^A-Za-z0-9]/.test(value)) return 'Include at least one special character.';
  return '';
}

export function passwordStrength(password = '') {
  const checks = passwordChecks(password);
  const score = checks.filter((check) => check.pass).length;
  const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
  return {
    score,
    label: password ? labels[score] : 'Enter a password',
    checks,
  };
}

export function toNumber(value) {
  if (value === '' || value === null || value === undefined) return NaN;
  return Number(value);
}

export function validateBudgetRange(minValue, maxValue) {
  const min = toNumber(minValue);
  const max = toNumber(maxValue);
  if (!Number.isFinite(min) || !Number.isFinite(max)) return 'Enter both budget limits in ₹ Lakhs.';
  if (min < 1) return 'Minimum budget must be at least ₹1 Lakh.';
  if (max > 5000) return 'Maximum budget cannot exceed ₹5,000 Lakhs (₹50 Cr).';
  if (min > max) return 'Minimum budget cannot be greater than the maximum.';
  return '';
}

export function validateProjectPayload(project, currentYear = new Date().getFullYear()) {
  const errors = {};
  if (!project.title || project.title.trim().length < 3) errors.title = 'Project title must be at least 3 characters.';
  if (project.title && project.title.trim().length > 80) errors.title = 'Keep the title under 80 characters.';
  if (!project.style) errors.style = 'Choose a design style.';
  if (!project.category) errors.category = 'Choose a project category.';
  if (!project.location || project.location.trim().length < 2) errors.location = 'Add the project location.';
  const area = toNumber(project.area);
  if (!Number.isFinite(area) || area < 100 || area > 1000000) {
    errors.area = 'Area must be between 100 and 10,00,000 sq.ft.';
  }
  const year = toNumber(project.year);
  if (!Number.isInteger(year) || year < 1980 || year > currentYear + 1) {
    errors.year = `Year must be between 1980 and ${currentYear + 1}.`;
  }
  if (!project.description || project.description.trim().length < 60) {
    errors.description = 'Write at least 60 characters describing the idea, constraints and outcome.';
  }
  if (project.description && project.description.trim().length > 1200) {
    errors.description = 'Keep the description under 1,200 characters.';
  }
  if (!isValidImageUrl(project.image)) errors.image = 'Enter a valid https:// image URL.';
  const materials = Array.isArray(project.materials) ? project.materials : [];
  if (materials.length === 0 || materials.some((item) => !item || item.trim().length < 2)) {
    errors.materials = 'List at least one material or finish.';
  }
  if (materials.length > 8) errors.materials = 'List no more than 8 materials.';
  return errors;
}

export function validateBriefPayload(payload) {
  const errors = {};
  if (!payload.designerId) errors.designerId = 'Choose a studio for this brief.';
  if (!payload.projectType) errors.projectType = 'Select a project type.';
  const area = toNumber(payload.area);
  if (!Number.isFinite(area) || area < 100 || area > 1000000) {
    errors.area = 'Area must be between 100 and 10,00,000 sq.ft.';
  }
  const budget = toNumber(payload.budget);
  if (!Number.isFinite(budget) || budget < 1 || budget > 5000) {
    errors.budget = 'Enter a budget between ₹1 Lakh and ₹5,000 Lakhs.';
  }
  if (!payload.timeline) errors.timeline = 'Choose a timeline.';
  if (!payload.city || payload.city.trim().length < 2) errors.city = 'Enter the project city.';
  if (!payload.requirements || payload.requirements.trim().length < 30) {
    errors.requirements = 'Describe your requirements in at least 30 characters.';
  }
  if (payload.requirements && payload.requirements.trim().length > 1200) {
    errors.requirements = 'Keep the brief under 1,200 characters.';
  }
  if (!payload.clientName || !isValidName(payload.clientName)) {
    errors.clientName = 'Enter your full name (letters only).';
  }
  if (!isValidEmail(payload.clientEmail)) errors.clientEmail = 'Enter a valid email address.';
  if (!isValidPhone(payload.clientPhone)) errors.clientPhone = 'Enter a valid 10-digit Indian mobile number.';
  return errors;
}
