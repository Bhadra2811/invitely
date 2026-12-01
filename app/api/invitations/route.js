import { api, createInvitation } from '@/lib/store';
import { defaultInvitation, EVENT_TYPES } from '@/lib/defaults';
import { sendMail, welcomeEmail, isEmail } from '@/lib/mail';
import { displayNames } from '@/lib/format';
import { inviteUrl, slugify, RESERVED } from '@/lib/urls';
import { randomBytes, randomUUID } from 'crypto';

export const runtime = 'nodejs';

const clean = (v, max = 40) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export const POST = api(async (req) => {
  let body = {};
  try { body = await req.json(); } catch {}
  const person1 = clean(body.person1);
  const person2 = clean(body.person2);
  const eventType = EVENT_TYPES.includes(body.eventType) ? body.eventType : 'Wedding';
  if (!person1) return Response.json({ error: 'Please enter a name' }, { status: 400 });
  const email = clean(body.email, 120).toLowerCase();
  if (!isEmail(email)) return Response.json({ error: 'Please enter a valid email — RSVPs and your edit link are sent there' }, { status: 400 });

  // Link name: what the user typed, else the names ("joe-jane")
  let base = slugify(body.link) || slugify([person1, person2].filter(Boolean).join('-')) || 'invite';
  if (base.length < 3 || RESERVED.includes(base)) base = `${base}-invite`.replace(/^-/, '');

  const edit_token = randomUUID();
  const data = defaultInvitation({ person1, person2, eventType });
  const candidates = [base, ...Array.from({ length: 18 }, (_, i) => `${base}-${i + 2}`), `${base}-${randomBytes(2).toString('hex')}`];

  for (const slug of candidates) {
    if (await createInvitation({ slug, edit_token, owner_email: email, data })) {
      const origin = new URL(req.url).origin;
      const publicUrl = inviteUrl(origin, slug);
      const mail = await sendMail({ to: email, ...welcomeEmail({ names: displayNames(data), publicUrl, editUrl: `${origin}/edit/${slug}?token=${edit_token}` }) });
      return Response.json({ slug, token: edit_token, url: publicUrl, emailed: mail.sent });
    }
  }
  return Response.json({ error: 'That link name is taken — try another' }, { status: 409 });
});
