import { api, checkToken, saveFile } from '@/lib/store';

export const runtime = 'nodejs';

const MAX = 4 * 1024 * 1024; // Vercel request body limit is ~4.5 MB
const TYPES = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg',
};

export const POST = api(async (req) => {
  let form;
  try { form = await req.formData(); } catch { return Response.json({ error: 'Bad upload' }, { status: 400 }); }
  const slug = String(form.get('slug') || '');
  const token = String(form.get('token') || '');
  const file = form.get('file');
  if (!file || typeof file === 'string') return Response.json({ error: 'No file' }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ error: 'Only JPG, PNG, WEBP, GIF images or MP3/M4A audio' }, { status: 415 });
  if (file.size > MAX) return Response.json({ error: 'File is larger than 4 MB' }, { status: 413 });
  const row = await checkToken(slug, token);
  if (!row) return Response.json({ error: 'Invalid edit link' }, { status: 403 });
  const url = await saveFile(row.slug, Buffer.from(await file.arrayBuffer()), file.type, ext);
  return Response.json({ url });
});
