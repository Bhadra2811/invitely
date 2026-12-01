import { NextResponse } from 'next/server';

// When NEXT_PUBLIC_ROOT_DOMAIN is set (e.g. invitely.in), joe-jane.invitely.in shows invitation "joe-jane"
export function middleware(req) {
  const root = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || '').toLowerCase();
  if (!root) return NextResponse.next();
  const host = (req.headers.get('host') || '').split(':')[0].toLowerCase();
  if (host === root || host === `www.${root}` || !host.endsWith(`.${root}`)) return NextResponse.next();
  const sub = host.slice(0, -(root.length + 1));
  if (!/^[a-z0-9-]{3,80}$/.test(sub)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = `/i/${sub}`;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ['/'] };
