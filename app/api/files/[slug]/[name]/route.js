import { readLocalFile } from '@/lib/store';

export const runtime = 'nodejs';

const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };

// Serves uploads saved by the local (no-Supabase) storage mode
export async function GET(req, { params }) {
  const { slug, name } = await params;
  const buf = await readLocalFile(slug, name);
  if (!buf) return new Response('Not found', { status: 404 });
  const ext = name.split('.').pop().toLowerCase();
  return new Response(buf, { headers: { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': 'public, max-age=31536000, immutable' } });
}
