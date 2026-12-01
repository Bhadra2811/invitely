import { api, findByEmail } from '@/lib/store';
import { sendMail, recoverEmail, isEmail } from '@/lib/mail';
import { displayNames } from '@/lib/format';
import { inviteUrl } from '@/lib/urls';

export const runtime = 'nodejs';

// "Email me my invitations" — passwordless login via the creator's email
export const POST = api(async (req) => {
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase();
  if (!isEmail(email)) return Response.json({ error: 'Please enter a valid email' }, { status: 400 });
  const found = await findByEmail(email);
  if (found.length) {
    const origin = new URL(req.url).origin;
    const items = found.map((r) => ({ names: displayNames(r.data || {}) || r.slug, editUrl: `${origin}/edit/${r.slug}?token=${r.edit_token}`, publicUrl: inviteUrl(origin, r.slug) }));
    await sendMail({ to: email, ...recoverEmail({ items }) });
  }
  // Same answer either way, so nobody can probe which emails exist
  return Response.json({ ok: true });
});
