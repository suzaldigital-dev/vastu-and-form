export const BRAND = {
  name: 'Vastu & Form',
  short: 'V&F',
  tagline: 'Architecture & Interiors of India',
  email: 'hello@vastuform.in',
};

export const CITIES = ['Delhi NCR', 'Mumbai', 'Bengaluru', 'Jaipur', 'Chandigarh', 'Pune'];

export const STYLES = ['Minimalist', 'Modern Indian', 'Luxury', 'Brutalist', 'Sustainable', 'Traditional'];

export const STYLE_GUIDE = {
  Minimalist: {
    number: '01',
    title: 'Minimalist',
    blurb: 'Quiet planes, daylight as ornament and nothing that has not earned its place.',
    image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80',
    notes: ['Lime wash', 'White oak', 'Hidden storage'],
  },
  'Modern Indian': {
    number: '02',
    title: 'Modern Indian',
    blurb: 'Regional craft and contemporary discipline in the same room — terracotta, teak and brass, edited.',
    image: 'https://images.unsplash.com/photo-1615529182904-14819c35db37?auto=format&fit=crop&w=1200&q=80',
    notes: ['Terracotta', 'Reclaimed teak', 'Brass inlay'],
  },
  Luxury: {
    number: '03',
    title: 'Luxury',
    blurb: 'Rare stone, layered light and joinery measured to the millimetre. Restraint is the real indulgence.',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
    notes: ['Travertine', 'Bronze', 'Bespoke joinery'],
  },
  Brutalist: {
    number: '04',
    title: 'Brutalist',
    blurb: 'Honest concrete, deep shadow and forms that hold their ground against the Indian sun.',
    image: 'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1200&q=80',
    notes: ['Board-formed concrete', 'Exposed brick', 'Raw steel'],
  },
  Sustainable: {
    number: '05',
    title: 'Sustainable',
    blurb: 'Local earth, passive cooling and buildings that give more back to the site than they take.',
    image: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80',
    notes: ['Rammed earth', 'Bamboo', 'Passive cooling'],
  },
  Traditional: {
    number: '06',
    title: 'Traditional',
    blurb: 'Courtyards, jaalis and inherited craft — conservation practised as a living discipline, not a museum act.',
    image: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=80',
    notes: ['Jaali screens', 'Courtyards', 'Lime surkhi'],
  },
};

export const EXPERTISE_OPTIONS = [
  'Architecture',
  'Interior Design',
  'Architecture & Interior Design',
  'Heritage Conservation',
];

export const SPECIALIZATION_OPTIONS = [
  'Residential Interiors',
  'Luxury Residences',
  'Farmhouses',
  'Adaptive Reuse',
  'Bespoke Furniture',
  'Hospitality',
  'Workplace',
  'Retail',
  'Heritage Conservation',
  'Cultural',
  'Sustainable Design',
  'Bamboo & Earth',
];

export const PROJECT_TYPES = [
  'Residential — Apartment',
  'Residential — Villa / Bungalow',
  'Farmhouse',
  'Commercial Office',
  'Retail / Hospitality',
  'Adaptive Reuse',
  'Institutional / Cultural',
  'Other',
];

export const TIMELINES = ['Within 1 month', '1–3 months', '3–6 months', '6–12 months', 'Flexible'];

export const PROJECT_CATEGORIES = [
  'Residential',
  'Farmhouse',
  'Hospitality',
  'Workplace',
  'Retail',
  'Adaptive Reuse',
  'Cultural',
  'Heritage',
];

export const INQUIRY_STATUSES = ['Pending', 'Responded', 'Accepted', 'Closed'];

export const STATUS_META = {
  Pending: {
    order: 0,
    label: 'Pending',
    description: 'Brief submitted. The studio has been notified.',
    badge: 'border-[#E4D2BF] bg-[#F6EDE3] text-[#8A4B12]',
    dot: 'bg-[#B45309]',
  },
  Responded: {
    order: 1,
    label: 'Responded',
    description: 'The studio has replied and is reviewing scope.',
    badge: 'border-[#D9D2C6] bg-[#EFECE6] text-ink-soft',
    dot: 'bg-ink-soft',
  },
  Accepted: {
    order: 2,
    label: 'Accepted',
    description: 'The studio would like to take this project forward.',
    badge: 'border-[#C9D5CC] bg-[#E9EFEA] text-forest',
    dot: 'bg-forest',
  },
  Closed: {
    order: 3,
    label: 'Closed',
    description: 'This conversation has been archived.',
    badge: 'border-line bg-stone-50 text-ink-muted',
    dot: 'bg-stone-400',
  },
};

export const BUDGET_FILTERS = [
  { id: 'any', label: 'Any budget', min: 0, max: null },
  { id: 'under-40', label: 'Under ₹40 L', min: 0, max: 40 },
  { id: '40-75', label: '₹40–75 L', min: 40, max: 75 },
  { id: 'above-75', label: '₹75 L+', min: 75, max: null },
];

export const EXPERIENCE_FILTERS = [
  { id: 'any', label: 'Any experience', min: 0 },
  { id: '5', label: '5+ years', min: 5 },
  { id: '10', label: '10+ years', min: 10 },
  { id: '15', label: '15+ years', min: 15 },
];

export const SORT_OPTIONS = [
  { id: 'rating', label: 'Highest rated' },
  { id: 'popularity', label: 'Most popular' },
  { id: 'experience', label: 'Most experienced' },
  { id: 'budget-low', label: 'Most accessible' },
];

export const ROLE_LABELS = {
  client: 'Client',
  mediator: 'Mediator',
  admin: 'Admin',
};

export const ROLE_HOME = {
  client: '/client-dashboard',
  mediator: '/designer-dashboard',
  admin: '/admin',
};

/** Opens WhatsApp with a pre-filled request to join as a mediator. */
export const MEDIATOR_WHATSAPP_URL =
  'https://wa.me/919817991934?text=Hi%2C%20I%20want%20to%20join%20as%20a%20Mediator%20and%20list%20properties%20on%20your%20portal.';

export const REPORT_REASONS = [
  'Misleading information',
  'Inappropriate content',
  'Suspected spam',
  'Copyright concern',
  'Unresponsive studio',
  'Other',
];

export const CONSULTATION_SLOTS = ['Morning (9 AM – 12 PM)', 'Afternoon (12 PM – 4 PM)', 'Evening (4 PM – 7 PM)'];
export const CONSULTATION_MODES = ['In-person', 'Video call'];

export const STORAGE_KEYS = {
  db: 'vf_db_v1',
  session: 'vf_session_v1',
};

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export const EASE_EDITORIAL = [0.22, 1, 0.36, 1];
