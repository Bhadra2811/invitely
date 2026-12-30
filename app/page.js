import CreateForm from '@/components/CreateForm';
import Logo from '@/components/Logo';
import { SITE_NAME } from '@/lib/defaults';
import { health } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const h = await health();
  return (
    <main className="home">
      {!h.ok && (
        <div className="setup-banner">
          <b>Setup needed:</b> {h.problems.join(' · ')}
        </div>
      )}
      {h.ok && h.backend === 'local' && (
        <div className="setup-banner info">Running in <b>local mode</b> — invitations are saved in the <code>.data</code> folder on this computer. Add Supabase keys before deploying to Vercel.</div>
      )}
      <nav className="home-nav"><a href="/" className="home-logo"><Logo size={38} />{SITE_NAME}</a></nav>

      <section className="home-hero">
        <p className="home-eyebrow">Digital invitations · Free to create</p>
        <h1>Your invitation,<br /><em>designed by you.</em></h1>
        <p className="home-sub">
          Add your names, photos, venues and music. Get a beautiful invitation website with a countdown,
          maps and WhatsApp RSVP — then share it with a single link.
        </p>
        <CreateForm />
      </section>

      <section className="home-features">
        {[
          ['📸', 'Your photos', 'Cover photo and a gallery of your favourite moments.'],
          ['📍', 'Venues & maps', 'Every event with directions and “Save the date” buttons.'],
          ['⏳', 'Live countdown', 'Guests see exactly how long until the big day.'],
          ['🎵', 'Music', 'Your song plays when guests open the envelope.'],
          ['💌', 'RSVP & guest count', 'Guests confirm online — you see the full guest list and headcount.'],
          ['✍️', 'Wishes', 'A guestbook where friends leave blessings and wishes.'],
          ['🎨', '6 themes', 'Ivory & Gold, Blush Rose, Emerald, Lavender, Midnight, Maroon.'],
          ['🔗', 'One link', 'Share on WhatsApp, Instagram or anywhere.'],
        ].map(([icon, title, text]) => (
          <div key={title} className="home-feature">
            <span>{icon}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </section>

      <footer className="home-foot">© {new Date().getFullYear()} {SITE_NAME}</footer>
    </main>
  );
}
