import { api, checkToken, saveFile, backend } from '@/lib/store';

export const runtime = 'nodejs';

const MAX = 4 * 1024 * 1024; // Vercel request body limit is ~4.5 MB
const TYPES = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
};
const VIDEO_MAX = 50 * 1024 * 1024;

export const POST = api(async (req) => {
  let form;
  try { form = await req.formData(); } catch { return Response.json({ error: 'Bad upload' }, { status: 400 }); }
  const slug = String(form.get('slug') || '');
  const token = String(form.get('token') || '');
  const file = form.get('file');
  if (!file || typeof file === 'string') return Response.json({ error: 'No file' }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ error: 'Only JPG, PNG, WEBP, GIF images, MP3/M4A audio or MP4/WEBM/MOV video' }, { status: 415 });
  const limit = file.type.startsWith('video/') && backend() === 'local' ? VIDEO_MAX : MAX;
  if (file.size > limit) return Response.json({ error: `File is larger than ${Math.round(limit / 1048576)} MB` }, { status: 413 });
  const row = await checkToken(slug, token);
  if (!row) return Response.json({ error: 'Invalid edit link' }, { status: 403 });
  const url = await saveFile(row.slug, Buffer.from(await file.arrayBuffer()), file.type, ext);
  return Response.json({ url });
});
