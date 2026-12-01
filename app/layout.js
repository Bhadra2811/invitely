import { Great_Vibes, Cormorant_Garamond, Inter } from 'next/font/google';
import './globals.css';
import { SITE_NAME } from '@/lib/defaults';

const script = Great_Vibes({ subsets: ['latin'], weight: '400', variable: '--font-script', display: 'swap' });
const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--font-serif', display: 'swap' });
const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata = {
  title: `${SITE_NAME} — Beautiful online invitations`,
  description: 'Design your own wedding, engagement or birthday invitation with photos, venue maps, countdown and music — and share it with one link.',
};

export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${script.variable} ${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
