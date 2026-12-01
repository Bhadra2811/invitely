import { health } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Open /api/health to check that storage is set up correctly
export async function GET() {
  return Response.json(await health());
}
