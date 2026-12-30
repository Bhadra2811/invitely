import { api, checkToken, updateInvitation, updateOwnerEmail, deleteInvitation, setWarned } from '@/lib/store';
import { isEmail } from '@/lib/mail';

export const runtime = 'nodejs';

export const PUT = api(async (req, { params }) => {
  const { slug } = await params;
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: 'Bad JSON' }, { status: 400 }); }
  const { token, data, ownerEmail } = body || {};
  if (ownerEmail !== undefined) {
    const email = String(ownerEmail).trim().toLowerCase();
    if (!isEmail(email)) return Response.json({ error: 'Please enter a valid email' }, { status: 400 });
    if (!(await checkToken(slug, token))) return Response.json({ error: 'Invalid edit link' }, { status: 403 });
    await updateOwnerEmail(slug, email);
    return Response.json({ ok: true });
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return Response.json({ error: 'Invalid data' }, { status: 400 });
  if (JSON.stringify(data).length > 150_000) return Response.json({ error: 'Too much content' }, { status: 413 });
  const row = await checkToken(slug, token);
  if (!row) return Response.json({ error: 'Invalid edit link' }, { status: 403 });
  await updateInvitation(slug, data);
  // New date or "keep forever" changed → a fresh deletion warning may be needed later
  if (row.data?.date !== data.date || !!row.data?.keepForever !== !!data.keepForever) {
    await setWarned(slug, false).catch(() => {});
  }
  return Response.json({ ok: true });
});

// "Delete this invitation" button in the editor
export const DELETE = api(async (req, { params }) => {
  const { slug } = await params;
  const b = await req.json().catch(() => ({}));
  if (!(await checkToken(slug, b.token))) return Response.json({ error: 'Invalid edit link' }, { status: 403 });
  await deleteInvitation(slug);
  return Response.json({ ok: true });
});
