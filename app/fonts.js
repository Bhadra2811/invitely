import {
  Great_Vibes, Parisienne, Dancing_Script, Allura, Alex_Brush, Pinyon_Script,
  Cormorant_Garamond, Playfair_Display, Lora, EB_Garamond, Montserrat, Poppins, Inter,
} from 'next/font/google';

// Each font exposes a CSS variable; the invitation picks which ones to use.
const greatVibes = Great_Vibes({ subsets: ['latin'], weight: '400', variable: '--f-greatvibes', display: 'swap' });
const parisienne = Parisienne({ subsets: ['latin'], weight: '400', variable: '--f-parisienne', display: 'swap', preload: false });
const dancing = Dancing_Script({ subsets: ['latin'], variable: '--f-dancing', display: 'swap', preload: false });
const allura = Allura({ subsets: ['latin'], weight: '400', variable: '--f-allura', display: 'swap', preload: false });
const alexBrush = Alex_Brush({ subsets: ['latin'], weight: '400', variable: '--f-alexbrush', display: 'swap', preload: false });
const pinyon = Pinyon_Script({ subsets: ['latin'], weight: '400', variable: '--f-pinyon', display: 'swap', preload: false });
const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--f-cormorant', display: 'swap' });
const playfair = Playfair_Display({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--f-playfair', display: 'swap', preload: false });
const lora = Lora({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--f-lora', display: 'swap', preload: false });
const ebGaramond = EB_Garamond({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--f-ebgaramond', display: 'swap', preload: false });
const montserrat = Montserrat({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--f-montserrat', display: 'swap', preload: false });
const poppins = Poppins({ subsets: ['latin'], weight: ['300', '400', '500', '600'], style: ['normal', 'italic'], variable: '--f-poppins', display: 'swap', preload: false });
const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const fontVariables = [
  greatVibes, parisienne, dancing, allura, alexBrush, pinyon,
  cormorant, playfair, lora, ebGaramond, montserrat, poppins, inter,
].map((f) => f.variable).join(' ');
