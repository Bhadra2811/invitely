import { api, getInvitation, checkToken, addRsvp, listRsvps, deleteRsvp } from '@/lib/store';
import { sendMail, rsvpEmail } from '@/lib/mail';
import { displayNames } from '@/lib/format';

export const runtime = 'nodejs';
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// Guest submits RSVP
export const POST = api(async (req) => {
  const b = await req.json().catch(() => ({}));
  const inv = await getInvitation(b.slug);
  if (!inv) return Response.json({ error: 'Invitation not found' }, { status: 404 });
  const d = inv.data || {};
  if (!d.rsvpEnabled) return Response.json({ error: 'RSVP is closed' }, { status: 400 });
  const name = clean(b.name, 60);
  if (!name) return Response.json({ error: 'Please enter your name' }, { status: 400 });
  const attending = b.attending !== false;
  const max = Math.max(1, Math.min(50, Number(d.rsvpMaxGuests) || 10));
  let guests = attending ? Math.round(Number(b.guests) || 1) : 0;
  if (!d.rsvpAskGuests && attending) guests = 1;
  guests = Math.max(0, Math.min(max, guests));
  const row = await addRsvp(inv.slug, { name, phone: clean(b.phone, 20), attending, guests, message: clean(b.message, 300) });

  // Email the host (awaited so it isn't cut off on Vercel; failures never block the guest)
  if (inv.owner_email && d.notifyEmail !== false) {
    try {
      const all = await listRsvps(inv.slug);
      const yes = all.filter((r) => r.attending);
      const totals = { responses: all.length, attending: yes.length, declined: all.length - yes.length, guests: yes.reduce((s, r) => s + (Number(r.guests) || 1), 0) };
      const origin = new URL(req.url).origin;
      await sendMail({ to: inv.owner_email, ...rsvpEmail({ names: displayNames(d), rsvp: row, totals, askGuests: d.rsvpAskGuests, editUrl: `${origin}/edit/${inv.slug}?token=${inv.edit_token}` }) });
    } catch (e) { console.error('[rsvp mail]', e); }
  }
  return Response.json({ ok: true, id: row?.id });
});

// Host views responses
export const GET = api(async (req) => {
  const u = new URL(req.url);
  const inv = await checkToken(u.searchParams.get('slug'), u.searchParams.get('token'));
  if (!inv) return Response.json({ error: 'Invalid edit link' }, { status: 403 });
  return Response.json({ rsvps: await listRsvps(inv.slug) });
});

export const DELETE = api(async (req) => {
  const b = await req.json().catch(() => ({}));
  const inv = await checkToken(b.slug, b.token);
  if (!inv) return Response.json({ error: 'Invalid edit link' }, { status: 403 });
  await deleteRsvp(inv.slug, String(b.id || ''));
  return Response.json({ ok: true });
});
