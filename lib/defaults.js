export const SITE_NAME = 'Invitely';

export const THEMES = {
  ivory: { name: 'Ivory & Gold', bg: '#fbf7f0', card: '#ffffff', text: '#3b3125', muted: '#8a7a66', accent: '#b08d57', soft: '#efe4d2' },
  blush: { name: 'Blush Rose', bg: '#fdf4f4', card: '#ffffff', text: '#4a2c32', muted: '#9a7179', accent: '#c46b7d', soft: '#f6dde2' },
  emerald: { name: 'Emerald', bg: '#f1f6f2', card: '#ffffff', text: '#1f3a2e', muted: '#5f7c6e', accent: '#2f7a57', soft: '#d8e8de' },
  lavender: { name: 'Lavender', bg: '#f6f3fb', card: '#ffffff', text: '#352b4a', muted: '#7d7194', accent: '#8064b0', soft: '#e6def3' },
  midnight: { name: 'Midnight Gold', bg: '#0f1424', card: '#171e33', text: '#f1ece2', muted: '#a7a9b8', accent: '#d4b26a', soft: '#262f4a' },
  maroon: { name: 'Royal Maroon', bg: '#fbf5ef', card: '#ffffff', text: '#4a1d1f', muted: '#8f6a60', accent: '#8e2a2f', soft: '#f1dfd3' },
};

export const EVENT_TYPES = ['Wedding', 'Nikah', 'Engagement', 'Reception', 'Birthday', 'Housewarming', 'Baby Shower', 'Anniversary', 'Party'];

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

    // Media
    coverPhoto: '',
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
  return merged;
}
