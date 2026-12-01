const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function fmtDate(d) {
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  const [y, m, day] = d.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  return `${DAYS[dt.getUTCDay()]}, ${day} ${MONTHS[m - 1]} ${y}`;
}

export function fmtShortDate(d) {
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  const [y, m, day] = d.split('-');
  return `${day} . ${m} . ${y}`;
}

export function fmtTime(t) {
  if (!t || !/^\d{1,2}:\d{2}$/.test(t)) return '';
  let [h, mi] = t.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(mi).padStart(2, '0')} ${ap}`;
}

export function targetDate(date, time, tz = '+05:30') {
  if (!date) return null;
  const d = new Date(`${date}T${time || '00:00'}:00${tz || '+05:30'}`);
  return isNaN(d) ? null : d;
}

/** Only allow http(s) URLs into href/src to block javascript: links */
export function safeUrl(u) {
  if (!u || typeof u !== 'string') return '';
  const s = u.trim();
  if (/^https?:\/\//i.test(s)) return s;
  if (/^\/api\/files\/[\w-]+\/[\w.-]+$/.test(s)) return s; // local-mode uploads
  return '';
}

export function mapLink(ev) {
  const direct = safeUrl(ev.mapLink);
  if (direct) return direct;
  const q = [ev.venue, ev.address].filter(Boolean).join(', ');
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : '';
}

export function mapEmbed(ev) {
  const q = [ev.venue, ev.address].filter(Boolean).join(', ');
  return q ? `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed` : '';
}

function pad(n) { return String(n).padStart(2, '0'); }

export function gcalLink(ev, names) {
  if (!ev.date) return '';
  const [y, m, d] = ev.date.split('-').map(Number);
  const [h, mi] = (ev.time || '10:00').split(':').map(Number);
  const start = new Date(Date.UTC(y, m - 1, d, h, mi));
  const end = new Date(start.getTime() + 3 * 3600e3);
  const f = (x) => `${x.getUTCFullYear()}${pad(x.getUTCMonth() + 1)}${pad(x.getUTCDate())}T${pad(x.getUTCHours())}${pad(x.getUTCMinutes())}00`;
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${ev.title || 'Event'} — ${names}`,
    dates: `${f(start)}/${f(end)}`,
    location: [ev.venue, ev.address].filter(Boolean).join(', '),
    ctz: 'Asia/Kolkata',
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

export function waLink(phone, text) {
  const digits = (phone || '').replace(/\D/g, '');
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function displayNames(data) {
  return [data.person1, data.person2].filter(Boolean).join(' & ');
}
