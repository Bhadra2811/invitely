import { api, getInvitation, checkToken, addWish, listWishes, deleteWish } from '@/lib/store';

export const runtime = 'nodejs';
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export const GET = api(async (req) => {
  const slug = new URL(req.url).searchParams.get('slug');
  const inv = await getInvitation(slug);
  if (!inv) return Response.json({ error: 'Not found' }, { status: 404 });
  return Response.json({ wishes: await listWishes(inv.slug) });
});

export const POST = api(async (req) => {
  const b = await req.json().catch(() => ({}));
  const inv = await getInvitation(b.slug);
  if (!inv) return Response.json({ error: 'Invitation not found' }, { status: 404 });
  if (!inv.data?.wishesEnabled) return Response.json({ error: 'Wishes are turned off' }, { status: 400 });
  const name = clean(b.name, 60), message = clean(b.message, 500);
  if (!name || !message) return Response.json({ error: 'Please add your name and a message' }, { status: 400 });
  const row = await addWish(inv.slug, { name, message });
  return Response.json({ ok: true, wish: { id: row.id, name, message, created_at: row.created_at } });
});

export const DELETE = api(async (req) => {
  const b = await req.json().catch(() => ({}));
  const inv = await checkToken(b.slug, b.token);
  if (!inv) return Response.json({ error: 'Invalid edit link' }, { status: 403 });
  await deleteWish(inv.slug, String(b.id || ''));
  return Response.json({ ok: true });
});
