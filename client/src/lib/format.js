export function cn(...values) {
  return values.filter(Boolean).join(' ');
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-IN').format(Number(value) || 0);
}

export function formatArea(value) {
  return `${formatNumber(value)} sq.ft.`;
}

export function formatLakhs(value) {
  return `₹${formatNumber(value)} L`;
}

export function formatBudgetRange(min, max) {
  return `₹${formatNumber(min)}–${formatNumber(max)} L`;
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function timeAgo(value) {
  if (!value) return '';
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function initials(name = '') {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function getDesignerReviews(reviews, designerId) {
  return reviews.filter((review) => review.designerId === designerId && review.status === 'published');
}

export function getRatingSummary(reviews, designerId) {
  const list = getDesignerReviews(reviews, designerId);
  const count = list.length;
  const average = count ? list.reduce((sum, review) => sum + Number(review.rating || 0), 0) / count : 0;
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: list.filter((review) => Number(review.rating) === star).length,
  }));
  return { count, average, distribution };
}

export function truncate(text, max = 140) {
  const value = String(text ?? '');
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

export function sortByNewest(list, key = 'createdAt') {
  return [...list].sort((a, b) => new Date(b[key]).getTime() - new Date(a[key]).getTime());
}
