import { listExpiring, deleteInvitation, setWarned, dayIST, deleteOn, KEEP_DAYS, WARN_DAYS } from '@/lib/store';
import { sendMail, deleteWarningEmail } from '@/lib/mail';
import { displayNames, fmtDate } from '@/lib/format';
import { inviteUrl } from '@/lib/urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Runs daily (see vercel.json). Deletes invitations KEEP_DAYS after their main date,
// and emails the owner WARN_DAYS before that — unless they chose "Keep online forever".
export async function GET(req) {
  // Allowed: Vercel's scheduler (with CRON_SECRET if set), or anyone locally
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization');
  const fromVercelCron = (req.headers.get('user-agent') || '').includes('vercel-cron');
  const allowed = secret ? auth === `Bearer ${secret}` : (!process.env.VERCEL || fromVercelCron);
  if (!allowed) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const origin = process.env.SITE_URL || new URL(req.url).origin;
  const out = { deleted: [], warned: [], errors: [] };

  // 1) delete: main date on/before today - KEEP_DAYS
  for (const r of await listExpiring(dayIST(-KEEP_DAYS))) {
    try { await deleteInvitation(r.slug); out.deleted.push(r.slug); }
    catch (e) { out.errors.push(`${r.slug}: ${e.message}`); }
  }

  // 2) warn: deletion is WARN_DAYS (or fewer) away and no warning sent yet
  for (const r of await listExpiring(dayIST(-(KEEP_DAYS - WARN_DAYS)))) {
    if (r.delete_warned || !r.owner_email) continue;
    try {
      const names = displayNames(r.data) || r.slug;
      await sendMail({
        to: r.owner_email,
        ...deleteWarningEmail({ names, deleteDate: fmtDate(deleteOn(r.data)), keepUrl: `${origin}/edit/${r.slug}?token=${r.edit_token}`, publicUrl: inviteUrl(origin, r.slug) }),
      });
      await setWarned(r.slug, true);
      out.warned.push(r.slug);
    } catch (e) { out.errors.push(`${r.slug}: ${e.message}`); }
  }

  console.log('[cleanup]', JSON.stringify(out));
  return Response.json({ ok: true, today: dayIST(0), ...out });
}
