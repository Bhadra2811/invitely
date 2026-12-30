export const SITE_NAME = 'Invitely';

export const THEMES = {
  ivory: { name: 'Ivory & Gold', bg: '#fbf7f0', card: '#ffffff', text: '#3b3125', muted: '#8a7a66', accent: '#b08d57', soft: '#efe4d2' },
  blush: { name: 'Blush Rose', bg: '#fdf4f4', card: '#ffffff', text: '#4a2c32', muted: '#9a7179', accent: '#c46b7d', soft: '#f6dde2' },
  emerald: { name: 'Emerald', bg: '#f1f6f2', card: '#ffffff', text: '#1f3a2e', muted: '#5f7c6e', accent: '#2f7a57', soft: '#d8e8de' },
  lavender: { name: 'Lavender', bg: '#f6f3fb', card: '#ffffff', text: '#352b4a', muted: '#7d7194', accent: '#8064b0', soft: '#e6def3' },
  midnight: { name: 'Midnight Gold', bg: '#0f1424', card: '#171e33', text: '#f1ece2', muted: '#a7a9b8', accent: '#d4b26a', soft: '#262f4a' },
  maroon: { name: 'Royal Maroon', bg: '#fbf5ef', card: '#ffffff', text: '#4a1d1f', muted: '#8f6a60', accent: '#8e2a2f', soft: '#f1dfd3' },
};

export const SCRIPT_FONTS = [
  { id: 'greatvibes', label: 'Great Vibes', css: "var(--f-greatvibes), 'Great Vibes', cursive" },
  { id: 'parisienne', label: 'Parisienne', css: "var(--f-parisienne), 'Parisienne', cursive" },
  { id: 'dancing', label: 'Dancing Script', css: "var(--f-dancing), 'Dancing Script', cursive" },
  { id: 'allura', label: 'Allura', css: "var(--f-allura), 'Allura', cursive" },
  { id: 'alexbrush', label: 'Alex Brush', css: "var(--f-alexbrush), 'Alex Brush', cursive" },
  { id: 'pinyon', label: 'Pinyon Script', css: "var(--f-pinyon), 'Pinyon Script', cursive" },
  { id: 'playfair', label: 'Playfair (no script)', css: "var(--f-playfair), 'Playfair Display', Georgia, serif" },
];

export const BODY_FONTS = [
  { id: 'cormorant', label: 'Cormorant Garamond', css: "var(--f-cormorant), 'Cormorant Garamond', Georgia, serif" },
  { id: 'playfair', label: 'Playfair Display', css: "var(--f-playfair), 'Playfair Display', Georgia, serif" },
  { id: 'lora', label: 'Lora', css: "var(--f-lora), Lora, Georgia, serif" },
  { id: 'ebgaramond', label: 'EB Garamond', css: "var(--f-ebgaramond), 'EB Garamond', Georgia, serif" },
  { id: 'montserrat', label: 'Montserrat (modern)', css: "var(--f-montserrat), Montserrat, system-ui, sans-serif" },
  { id: 'poppins', label: 'Poppins (modern)', css: "var(--f-poppins), Poppins, system-ui, sans-serif" },
];

export const COLOR_FIELDS = [
  ['bg', 'Background'],
  ['card', 'Cards & boxes'],
  ['text', 'Main text'],
  ['muted', 'Soft text'],
  ['accent', 'Accent (names, buttons)'],
];

function hexToRgb(h) {
  const m = /^#?([0-9a-f]{6})$/i.exec(h || '');
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const x = hexToRgb(a), y = hexToRgb(b);
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v * t + y[i] * (1 - t)).toString(16).padStart(2, '0')).join('');
}
function luminance(h) {
  const c = hexToRgb(h); if (!c) return 1;
  const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Final colours for an invitation: custom picks over the chosen palette */
export function resolveColors(data) {
  const base = THEMES[data?.theme] || THEMES.ivory;
  const c = { bg: base.bg, card: base.card, text: base.text, muted: base.muted, accent: base.accent, ...(data?.colors || {}) };
  for (const k of ['bg', 'card', 'text', 'muted', 'accent']) if (!hexToRgb(c[k])) c[k] = base[k];
  c.soft = data?.colors ? mix(c.accent, c.bg, 0.16) : base.soft;
  c.onAccent = luminance(c.accent) > 0.45 ? '#1d1a17' : '#ffffff';
  return c;
}

export function fontCss(data) {
  return {
    script: (SCRIPT_FONTS.find((f) => f.id === data?.fontScript) || SCRIPT_FONTS[0]).css,
    body: (BODY_FONTS.find((f) => f.id === data?.fontBody) || BODY_FONTS[0]).css,
  };
}

export const EVENT_TYPES = ['Wedding', 'Engagement', 'Reception', 'Birthday', 'Housewarming', 'Baby Shower', 'Anniversary', 'Party'];

export const COUPLE_EVENTS = ['Wedding', 'Nikah', 'Engagement', 'Reception', 'Anniversary'];

/** Optional blessing shown at the very top + a quote/verse section */
export const BLESSING_PRESETS = [
  { label: 'None', opening: '', openingTranslation: '', verse: '', verseRef: '' },
  {
    label: 'Islamic',
    opening: 'بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
    openingTranslation: 'In the name of Allah, the Most Gracious, the Most Merciful',
    verse: 'And among His signs is that He created for you mates from among yourselves, that you may dwell in tranquility with them, and He has put love and mercy between your hearts.',
    verseRef: 'Surah Ar-Rum 30:21',
  },
  {
    label: 'Christian',
    opening: 'With the blessings of God',
    openingTranslation: '',
    verse: 'Love is patient, love is kind. It always protects, always trusts, always hopes, always perseveres.',
    verseRef: '1 Corinthians 13:4–7',
  },
  {
    label: 'Hindu',
    opening: 'ॐ श्री गणेशाय नमः',
    openingTranslation: 'With the blessings of Lord Ganesha',
    verse: 'Two souls, one journey — bound by the seven sacred vows.',
    verseRef: 'Saptapadi',
  },
];

function inDays(n) {
  return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
}

export function defaultInvitation({ person1 = 'Astin', person2 = 'Christy', eventType = 'Wedding' } = {}) {
  const date = inDays(60);
  const couple = !!person2;
  const preset = eventType === 'Nikah' ? BLESSING_PRESETS[1] : BLESSING_PRESETS[0];
  return {
    theme: eventType === 'Nikah' ? 'emerald' : 'ivory',
    eventType,
    eventLabel: '',        // optional custom name shown on the invitation, e.g. "Chanthamcharthal"
    eventLabelStyle: 'caps', // 'caps' | 'script' | 'text'
    eventLabelSize: 'M',     // 'S' | 'M' | 'L' | 'XL'
    person1,
    person2,
    tagline: couple ? 'Forever Begins' : 'You are invited',
    intro: couple
      ? 'Together with the blessings of our families, we joyfully invite you to celebrate our union as we begin our new journey together.'
      : 'Join us as we celebrate a very special day. Your presence would make it complete.',
    date,
    time: '10:30',
    tzOffset: '+05:30',

    // Opening blessing / verse
    opening: preset.opening,
    openingTranslation: preset.openingTranslation,
    verse: preset.verse,
    verseRef: preset.verseRef,

    // Design
    colors: null,
    fontScript: 'greatvibes',
    fontBody: 'cormorant',

    // Media
    coverType: 'photo',     // 'photo' | 'video'
    coverPhoto: '',          // landscape (laptop / phone turned sideways)
    coverPhotoPortrait: '',  // portrait (phone held upright)
    coverVideo: '',
    coverVideoPortrait: '',
    coverFit: 'auto',       // 'auto' (recommended), 'cover' = always fill the screen, 'contain' = always show everything
    coverPosition: 'center',
    musicUrl: '',

    // Meet the couple / host
    showPeople: couple,
    person1Role: couple ? (eventType === 'Wedding' || eventType === 'Nikah' ? 'The Groom' : '') : 'Host',
    person1Photo: '',
    person1About: '',
    person2Role: couple && (eventType === 'Wedding' || eventType === 'Nikah') ? 'The Bride' : '',
    person2Photo: '',
    person2About: '',

    // Family blessings
    person1Parents: '',
    person2Parents: '',

    // Story & journey timeline
    story: '',
    journey: [],

    // Events
    events: [
      { title: couple ? (eventType === 'Nikah' ? 'Nikah Ceremony' : 'Wedding Ceremony') : 'Celebration', date, time: '10:30', venue: 'Venue name', address: 'Full address, City', mapLink: '' },
    ],
    dressCode: '',

    gallery: [],

    // RSVP
    rsvpEnabled: true,
    rsvpAskGuests: true,
    rsvpMaxGuests: 5,
    rsvpDeadline: '',
    rsvpPhone: '',
    rsvpName: '',
    notifyEmail: true,

    // Auto-delete 10 days after the main date unless kept
    keepForever: false,

    // Wishes / guestbook
    wishesEnabled: true,
    wishesTitle: eventType === 'Nikah' ? 'Leave Your Dua & Wishes' : 'Leave Your Wishes',

    closing: couple ? 'Thank you for being part of our special day. With love and blessings.' : 'Looking forward to seeing you!',
    hashtag: '',
  };
}

/** Fill in any fields missing from older invitations */
export function withDefaults(data) {
  const base = defaultInvitation({ person1: data?.person1, person2: data?.person2, eventType: data?.eventType });
  const merged = { ...base, ...data };
  // fields that didn't exist in v1: keep v1 behaviour (RSVP via WhatsApp only if phone set)
  if (data && data.rsvpEnabled === undefined) merged.rsvpEnabled = !!data.rsvpPhone;
  if (data && data.showPeople === undefined) merged.showPeople = false;
  // Cover fit v2: old 'fill' (the old default) → 'auto'; old 'whole' → 'contain'. New explicit fill is 'cover'.
  if (merged.coverFit === 'fill') merged.coverFit = 'auto';
  if (merged.coverFit === 'whole') merged.coverFit = 'contain';
  if (!['auto', 'cover', 'contain'].includes(merged.coverFit)) merged.coverFit = 'auto';
  return merged;
}

/* ---------------- auto-delete ---------------- */
export const KEEP_DAYS = 10;   // delete this many days after the main date
export const WARN_DAYS = 3;    // warning email this many days before deletion

/** YYYY-MM-DD of (today in India) + n days */
export function dayIST(n = 0) {
  const d = new Date(Date.now() + 5.5 * 3600e3 + n * 864e5);
  return d.toISOString().slice(0, 10);
}
/** Date the invitation will be removed, or null if it is kept forever / has no date */
export function deleteOn(data) {
  if (!data || data.keepForever || !/^\d{4}-\d{2}-\d{2}$/.test(data.date || '')) return null;
  const d = new Date(`${data.date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + KEEP_DAYS);
  return d.toISOString().slice(0, 10);
}

