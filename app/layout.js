import './globals.css';
import { SITE_NAME } from '@/lib/defaults';
import { fontVariables } from './fonts';

export const metadata = {
  title: `${SITE_NAME} — Beautiful online invitations`,
  description: 'Design your own wedding, engagement or birthday invitation with photos, venue maps, countdown and music — and share it with one link.',
};

export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
