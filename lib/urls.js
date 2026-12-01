/** Where guests open an invitation.
 *  - With NEXT_PUBLIC_ROOT_DOMAIN=invitely.in  →  https://joe-jane.invitely.in
 *  - Otherwise                                   →  https://your-site.vercel.app/joe-jane
 */
export function inviteUrl(origin, slug) {
  const root = process.env.NEXT_PUBLIC_ROOT_DOMAIN;
  if (root) return `https://${slug}.${root}`;
  return `${origin}/${slug}`;
}

export const RESERVED = ['api', 'edit', 'i', 'www', 'admin', 'app', 'login', 'help', 'about', 'new', 'create', 'static', 'assets'];

export function slugify(s) {
  return (s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
}
