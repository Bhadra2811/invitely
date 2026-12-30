import { notFound } from 'next/navigation';
import InvitationView from '@/components/InvitationView';
import { getInvitation, listWishes } from '@/lib/store';
import { displayNames, fmtDate, safeUrl } from '@/lib/format';
import { resolveColors } from '@/lib/defaults';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const row = await getInvitation(slug);
  if (!row) return { title: 'Invitation not found' };
  const d = row.data || {};
  const occasion = (d.eventLabel || '').trim() || d.eventType || 'celebration';
  const title = (d.eventLabel || '').trim() && !d.person2 ? `${d.person1}'s ${occasion}` : `${displayNames(d)} — ${d.tagline || occasion}`;
  const description = `You're invited to the ${occasion} · ${fmtDate(d.date)}`;
  const cover = safeUrl(d.coverPhoto);
  return {
    title,
    description,
    openGraph: { title, description, type: 'website', images: cover ? [{ url: cover }] : [] },
    twitter: { card: cover ? 'summary_large_image' : 'summary', title, description, images: cover ? [cover] : [] },
  };
}

export async function generateViewport({ params }) {
  const { slug } = await params;
  const row = await getInvitation(slug);
  return { themeColor: resolveColors(row?.data || {}).bg };
}

export default async function InvitationPage({ params }) {
  const { slug } = await params;
  const row = await getInvitation(slug);
  if (!row) notFound();
  const wishes = row.data?.wishesEnabled ? await listWishes(row.slug, 100).catch(() => []) : [];
  return <InvitationView data={row.data} slug={row.slug} initialWishes={wishes} />;
}
