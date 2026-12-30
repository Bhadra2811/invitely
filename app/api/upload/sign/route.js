import { api, checkToken, signedUpload } from '@/lib/store';

export const runtime = 'nodejs';

const VIDEO = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
const MAX = 50 * 1024 * 1024; // Supabase free plan: 50 MB per file

// Step 1 of a video upload: get a one-time URL the browser can upload straight to
export const POST = api(async (req) => {
  const b = await req.json().catch(() => ({}));
  const ext = VIDEO[b.type];
  if (!ext) return Response.json({ error: 'Please choose an MP4, WEBM or MOV video' }, { status: 415 });
  if (!(Number(b.size) > 0) || Number(b.size) > MAX) return Response.json({ error: 'Video must be under 50 MB — try a shorter clip (10–20 seconds)' }, { status: 413 });
  const row = await checkToken(String(b.slug || ''), String(b.token || ''));
  if (!row) return Response.json({ error: 'Invalid edit link' }, { status: 403 });
  return Response.json(await signedUpload(row.slug, ext));
});
