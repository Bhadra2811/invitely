'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { SITE_NAME, withDefaults, resolveColors, fontCss } from '@/lib/defaults';
import { fmtDate, fmtShortDate, fmtTime, targetDate, safeUrl, mapLink, mapEmbed, gcalLink, waLink, displayNames } from '@/lib/format';

function Ornament() {
  return (
    <svg className="inv-ornament" viewBox="0 0 200 20" aria-hidden="true">
      <path d="M0 10 H80" />
      <path d="M120 10 H200" />
      <path d="M100 2 L108 10 L100 18 L92 10 Z" />
      <circle cx="86" cy="10" r="2" />
      <circle cx="114" cy="10" r="2" />
    </svg>
  );
}

function Title({ children, sub }) {
  return (
    <>
      {sub && <p className="inv-kicker">{sub}</p>}
      <h2 className="inv-h2">{children}</h2>
      <Ornament />
    </>
  );
}

function Countdown({ date, time, tz }) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const target = targetDate(date, time, tz);
  if (!target || now === null) return <div className="inv-countdown" style={{ minHeight: 86 }} />;
  const diff = Math.max(0, target.getTime() - now);
  if (diff === 0) return <p className="inv-today">The celebration has begun ✨</p>;
  const units = [
    ['Days', Math.floor(diff / 864e5)],
    ['Hours', Math.floor((diff / 36e5) % 24)],
    ['Minutes', Math.floor((diff / 6e4) % 60)],
    ['Seconds', Math.floor((diff / 1e3) % 60)],
  ];
  return (
    <div className="inv-countdown">
      {units.map(([label, v]) => (
        <div key={label} className="inv-cd-box">
          <span className="inv-cd-num">{String(v).padStart(2, '0')}</span>
          <span className="inv-cd-label">{label}</span>
        </div>
      ))}
    </div>
  );
}

function Avatar({ src, name }) {
  const s = safeUrl(src);
  return s
    ? <img className="inv-avatar" src={s} alt={name} />
    : <div className="inv-avatar inv-avatar-empty">{(name || '?').trim()[0]?.toUpperCase()}</div>;
}

/* ---------------- RSVP form ---------------- */
function RsvpForm({ slug, data, preview }) {
  const key = `rsvp:${slug}`;
  const [done, setDone] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [attending, setAttending] = useState(true);
  const [guests, setGuests] = useState(1);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const max = Math.max(1, Math.min(50, Number(data.rsvpMaxGuests) || 10));

  useEffect(() => {
    if (preview) return;
    try { const v = JSON.parse(localStorage.getItem(key) || 'null'); if (v) setDone(v); } catch {}
  }, [key, preview]);

  async function submit(e) {
    e.preventDefault();
    if (preview) return;
    setErr('');
    if (!name.trim()) { setErr('Please enter your name'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/rsvp', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slug, name, phone, attending, guests: data.rsvpAskGuests ? guests : 1, message }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Could not send. Please try again.');
      const v = { name: name.trim(), attending, guests };
      localStorage.setItem(key, JSON.stringify(v));
      setDone(v);
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  }

  if (done) {
    return (
      <div className="inv-card inv-thanks">
        <p className="inv-thanks-icon">{done.attending ? '🎉' : '💌'}</p>
        <h3 className="inv-card-title">Thank you, {done.name}!</h3>
        <p>
          {done.attending
            ? data.rsvpAskGuests ? `We've saved ${done.guests} ${done.guests === 1 ? 'seat' : 'seats'} for you. See you there!` : 'We can’t wait to celebrate with you!'
            : 'We’ll miss you — thank you for letting us know.'}
        </p>
        <button className="inv-link" onClick={() => { localStorage.removeItem(key); setDone(null); }}>Change my response</button>
      </div>
    );
  }

  return (
    <form className="inv-card inv-form" onSubmit={submit}>
      <label className="inv-input">
        <span>Your name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Full name" required />
      </label>
      <label className="inv-input">
        <span>Phone (optional)</span>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} inputMode="tel" placeholder="+91 …" />
      </label>
      <div className="inv-input">
        <span>Will you attend?</span>
        <div className="inv-choice">
          <button type="button" className={attending ? 'on' : ''} onClick={() => setAttending(true)}>Joyfully accept</button>
          <button type="button" className={!attending ? 'on' : ''} onClick={() => setAttending(false)}>Regretfully decline</button>
        </div>
      </div>
      {attending && data.rsvpAskGuests && (
        <div className="inv-input">
          <span>Number of guests (including you)</span>
          <div className="inv-stepper">
            <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} aria-label="Fewer">−</button>
            <b>{guests}</b>
            <button type="button" onClick={() => setGuests((g) => Math.min(max, g + 1))} aria-label="More">+</button>
          </div>
        </div>
      )}
      <label className="inv-input">
        <span>Message (optional)</span>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={300} rows={2} />
      </label>
      <button className="inv-btn" disabled={busy || preview}>{busy ? 'Sending…' : 'Send RSVP'}</button>
      {preview && <p className="inv-note">Preview — guests will fill this in on your live link.</p>}
      {err && <p className="inv-err">{err}</p>}
    </form>
  );
}

/* ---------------- Wishes ---------------- */
function Wishes({ slug, initial, preview }) {
  const [list, setList] = useState(initial || []);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (preview) return;
    setErr('');
    if (!name.trim() || !message.trim()) { setErr('Please add your name and a message'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/wishes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug, name, message }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Could not send');
      setList((l) => [j.wish, ...l]);
      setMessage(''); setSent(true);
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  }

  const shown = preview && list.length === 0
    ? [{ id: 'a', name: 'A friend', message: 'Wishing you a lifetime of love and happiness!' }]
    : list;

  return (
    <>
      <form className="inv-card inv-form" onSubmit={submit}>
        <label className="inv-input"><span>Your name</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></label>
        <label className="inv-input"><span>Your wishes</span><textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} rows={3} /></label>
        <button className="inv-btn" disabled={busy || preview}>{busy ? 'Sending…' : sent ? 'Send another' : 'Send blessings'}</button>
        {preview && <p className="inv-note">Preview — guests' wishes will appear below on your live link.</p>}
        {err && <p className="inv-err">{err}</p>}
      </form>
      {shown.length > 0 && (
        <div className="inv-wishes">
          {shown.map((w) => (
            <div key={w.id} className="inv-wish">
              <p className="inv-wish-msg">“{w.message}”</p>
              <p className="inv-wish-name">— {w.name}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/** 'portrait' or 'landscape' — follows the device as it rotates. `forced` is used by the editor preview. */
function useOrientation(forced) {
  const [o, setO] = useState(forced || null);
  useEffect(() => {
    if (forced) { setO(forced); return; }
    const mq = window.matchMedia('(orientation: portrait)');
    const update = () => setO(mq.matches ? 'portrait' : 'landscape');
    update();
    mq.addEventListener ? mq.addEventListener('change', update) : mq.addListener(update);
    return () => { mq.removeEventListener ? mq.removeEventListener('change', update) : mq.removeListener(update); };
  }, [forced]);
  return o;
}

/** Cover photo: picks the portrait or landscape version (CSS-only on live pages, so no flash) */
function CoverPicture({ portrait, landscape, className, style, forced, onShape }) {
  const onLoad = onShape ? (e) => { const i = e.currentTarget; if (i.naturalWidth) onShape(i.naturalWidth / i.naturalHeight); } : undefined;
  if (forced) return <img className={className} style={style} src={forced === 'portrait' ? portrait : landscape} alt="" onLoad={onLoad} />;
  if (portrait === landscape) return <img className={className} style={style} src={landscape} alt="" onLoad={onLoad} />;
  return (
    <picture>
      <source media="(orientation: portrait)" srcSet={portrait} />
      <img className={className} style={style} src={landscape} alt="" onLoad={onLoad} />
    </picture>
  );
}

/** Silent looping cover video. Muted is set in JS so iPhones allow autoplay. Swaps clip when the phone rotates. */
function CoverVideo({ src, whole, position, onShape, backdrop = false, spread = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current; if (!v || !src) return;
    v.muted = true; v.defaultMuted = true;
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  }, [src]);
  if (!src) return null;
  return (
    <video
      ref={ref}
      key={src}
      className={backdrop ? 'inv-hero-backdrop' : `inv-hero-media ${whole ? 'whole' : 'fill'} ${spread ? 'spread' : ''}`}
      src={src}
      autoPlay muted loop playsInline preload="auto"
      disablePictureInPicture
      onLoadedMetadata={onShape ? (e) => { const v = e.currentTarget; if (v.videoWidth) onShape(v.videoWidth / v.videoHeight); } : undefined}
      style={whole || backdrop ? undefined : { objectPosition: position }}
      aria-hidden="true"
    />
  );
}

const PETALS = [8, 22, 37, 51, 64, 78, 90, 15, 44, 70];

export default function InvitationView({ data: raw, slug = '', preview = false, initialWishes = [], previewOrientation = null }) {
  const data = useMemo(() => withDefaults(raw || {}), [raw]);
  const t = resolveColors(data);
  const fonts = fontCss(data);
  const [opened, setOpened] = useState(preview);
  const [overlayGone, setOverlayGone] = useState(preview);
  const [playing, setPlaying] = useState(false);
  const [lightbox, setLightbox] = useState(-1);
  const audioRef = useRef(null);
  const rootRef = useRef(null);

  const names = displayNames(data);
  const occasion = (data.eventLabel || '').trim() || data.eventType || 'Celebration';
  const initials = [data.person1, data.person2].filter(Boolean).map((n) => n.trim()[0]?.toUpperCase()).join(' & ');
  const music = safeUrl(data.musicUrl);
  // Cover: separate portrait / landscape versions; if only one is given it is used for both
  const forcedOrientation = preview ? (previewOrientation || 'portrait') : null;
  const orientation = useOrientation(forcedOrientation);
  const photoL = safeUrl(data.coverPhoto) || safeUrl(data.coverPhotoPortrait);
  const photoP = safeUrl(data.coverPhotoPortrait) || safeUrl(data.coverPhoto);
  const isVideo = data.coverType === 'video';
  const videoL = isVideo ? (safeUrl(data.coverVideo) || safeUrl(data.coverVideoPortrait)) : '';
  const videoP = isVideo ? (safeUrl(data.coverVideoPortrait) || safeUrl(data.coverVideo)) : '';
  const coverVideo = orientation ? (orientation === 'portrait' ? videoP : videoL) : '';
  const cover = photoL; // used for share previews etc.
  // Fit: 'auto' fills the screen when the shapes are close, otherwise shows the whole picture inside the frame
  const heroRef = useRef(null);
  // Occasion name: shrink to fit the screen width if a long word would overflow
  const eyebrowRef = useRef(null);
  useEffect(() => {
    const el = eyebrowRef.current; if (!el) return;
    const fit = () => {
      el.style.fontSize = '';
      const hero = el.closest('.inv-hero');
      const max = (hero ? hero.clientWidth : window.innerWidth) - 40;
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (max > 0 && el.scrollWidth > max && size > 11) { size -= 1; el.style.fontSize = size + 'px'; }
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(el.closest('.inv-hero') || el);
    document.fonts?.ready?.then(fit).catch(() => {});
    return () => ro?.disconnect();
  }, [data.eventLabel, data.eventLabelStyle, data.eventLabelSize, data.fontScript, data.fontBody, data.eventType]);
  const [heroShape, setHeroShape] = useState(null);
  const [photoShape, setPhotoShape] = useState(null);
  const [videoShape, setVideoShape] = useState(null);
  useEffect(() => {
    const el = heroRef.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => { const r = el.getBoundingClientRect(); if (r.height) setHeroShape(r.width / r.height); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const mediaShape = isVideo && coverVideo ? videoShape : photoShape;
  const fitMode = data.coverFit || 'auto';
  // auto: fill only when the shapes match almost exactly (≤ ~5% trimmed); otherwise show the complete picture
  // Portrait screens: a wider-than-screen cover is shown a bit larger so it spreads toward the top and bottom
  const spread = fitMode === 'auto' && orientation === 'portrait' && mediaShape && heroShape && mediaShape > heroShape * 1.05;
  const coverWhole = fitMode === 'contain' || (fitMode === 'auto' && (
    !mediaShape || !heroShape ? true : Math.abs(Math.log(mediaShape / heroShape)) > Math.log(1.05)
  ));
  const coverPos = `center ${data.coverPosition === 'top' ? '15%' : data.coverPosition === 'bottom' ? '85%' : '50%'}`;
  const hasCover = !!(videoL || photoL);
  const gallery = (data.gallery || []).map(safeUrl).filter(Boolean);
  const events = (data.events || []).filter((e) => e && (e.title || e.venue));
  const journey = (data.journey || []).filter((j) => j && (j.title || j.text));
  const venueEv = events.find((e) => e.venue || e.address);
  const hasFamily = data.person1Parents || data.person2Parents;
  const hasPeople = data.showPeople;

  const nav = [
    ['home', 'Home'],
    hasPeople && ['couple', data.person2 ? 'Couple' : 'About'],
    (data.story || journey.length) && ['journey', 'Journey'],
    gallery.length && ['gallery', 'Gallery'],
    events.length && ['events', 'Events'],
    venueEv && ['venue', 'Venue'],
    data.rsvpEnabled && ['rsvp', 'RSVP'],
    data.wishesEnabled && ['wishes', 'Wishes'],
  ].filter(Boolean);

  const style = { '--bg': t.bg, '--card': t.card, '--text': t.text, '--muted': t.muted, '--accent': t.accent, '--soft': t.soft, '--on-accent': t.onAccent, '--script': fonts.script, '--serif': fonts.body };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = root.querySelectorAll('.reveal:not(.in)');
    if (preview || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }),
      { threshold: 0.1 }
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [data, opened, preview]);

  useEffect(() => {
    if (lightbox < 0) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(-1);
      if (e.key === 'ArrowRight') setLightbox((i) => (i + 1) % gallery.length);
      if (e.key === 'ArrowLeft') setLightbox((i) => (i - 1 + gallery.length) % gallery.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox, gallery.length]);

  function openInvite(withMusic) {
    setOpened(true);
    setTimeout(() => setOverlayGone(true), 1000);
    if (withMusic && music && audioRef.current) audioRef.current.play().then(() => setPlaying(true)).catch(() => {});
  }
  function toggleMusic() {
    const a = audioRef.current; if (!a) return;
    if (a.paused) a.play().then(() => setPlaying(true)).catch(() => {});
    else { a.pause(); setPlaying(false); }
  }
  function go(id) {
    rootRef.current?.querySelector(`[data-sec="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const waText = `Hi${data.rsvpName ? ' ' + data.rsvpName : ''}! I received the invitation for ${names}'s ${occasion} and I'd love to attend. 🎉`;

  return (
    <div className={`inv ${preview ? 'inv-preview' : ''} ${forcedOrientation === 'landscape' ? 'land' : ''}`} style={style} ref={rootRef}>
      {/* ENVELOPE */}
      {!overlayGone && (
        <div className={`inv-envelope ${opened ? 'open' : ''}`}>
          <div className="inv-env-inner">
            {data.opening && <p className="inv-opening">{data.opening}</p>}
            <div className="inv-monogram">{initials}</div>
            <p className="inv-env-small">{occasion.toUpperCase()} INVITATION</p>
            <h1 className="inv-script inv-env-names">{names}</h1>
            <Ornament />
            {music ? (
              <div className="inv-env-btns">
                <button className="inv-btn" onClick={() => openInvite(true)}>♪ Open with music</button>
                <button className="inv-link" onClick={() => openInvite(false)}>Open without music</button>
              </div>
            ) : (
              <button className="inv-btn" onClick={() => openInvite(false)}>Open Invitation</button>
            )}
          </div>
        </div>
      )}

      {music && <audio ref={audioRef} src={music} loop preload="none" />}
      {music && opened && (
        <button className={`inv-music ${playing ? 'playing' : ''}`} onClick={toggleMusic} aria-label={playing ? 'Pause music' : 'Play music'}>
          {playing ? '♫' : '♪'}
        </button>
      )}

      {/* HERO */}
      <header ref={heroRef} data-sec="home" className={`inv-hero ${hasCover ? 'has-cover' : ''}`}>
        {hasCover && coverWhole && (
          isVideo && coverVideo
            ? <CoverVideo src={coverVideo} backdrop />
            : photoL
              ? <CoverPicture forced={forcedOrientation} portrait={photoP} landscape={photoL} className="inv-hero-backdrop" />
              : <div className="inv-hero-backdrop" aria-hidden="true" />
        )}
        {photoL && !(isVideo && coverVideo && videoShape) && (
          <CoverPicture forced={forcedOrientation} portrait={photoP} landscape={photoL} onShape={setPhotoShape}
            className={`inv-hero-media ${coverWhole ? 'whole' : 'fill'} ${coverWhole && spread ? 'spread' : ''}`} style={coverWhole ? undefined : { objectPosition: coverPos }} />
        )}
        {isVideo && <CoverVideo src={coverVideo} whole={coverWhole} spread={coverWhole && spread} position={coverPos} onShape={setVideoShape} />}
        <div className="inv-hero-shade" />
        {PETALS.map((left, i) => (
          <span key={i} className="inv-petal" style={{ left: `${left}%`, animationDelay: `${(i * 1.3) % 9}s`, animationDuration: `${9 + (i % 4) * 2}s` }} />
        ))}
        <div className="inv-hero-content">
          {data.opening && <p className="inv-opening">{data.opening}</p>}
          {data.openingTranslation && <p className="inv-opening-tr">{data.openingTranslation}</p>}
          <p ref={eyebrowRef} className={`inv-eyebrow style-${data.eventLabelStyle || 'caps'} size-${data.eventLabelSize || 'M'}`}>{occasion}</p>
          <h1 className="inv-script inv-names">
            {data.person1}
            {data.person2 && <><span className="inv-amp">&amp;</span>{data.person2}</>}
          </h1>
          {data.tagline && <p className="inv-tagline">{data.tagline}</p>}
          <p className="inv-hero-date">{fmtShortDate(data.date)}</p>
          <button className="inv-btn inv-hero-btn" onClick={() => go('invitation')}>View Invitation</button>
        </div>
      </header>

      {/* NAV */}
      {nav.length > 2 && (
        <nav className="inv-nav">
          <span className="inv-nav-mono">{initials.replace(/ & /, '')}</span>
          <div className="inv-nav-links">
            {nav.map(([id, label]) => <button key={id} onClick={() => go(id)}>{label}</button>)}
          </div>
        </nav>
      )}

      {/* INVITATION + COUNTDOWN */}
      <section data-sec="invitation" className="inv-section reveal">
        <Title sub="You are invited">{occasion} Invitation</Title>
        {data.intro && <p className="inv-intro">{data.intro}</p>}
        <p className="inv-bigdate">{fmtDate(data.date)}</p>
        {data.time && <p className="inv-muted">{fmtTime(data.time)} onwards</p>}
        <p className="inv-kicker" style={{ marginTop: 34 }}>Counting down</p>
        <Countdown date={data.date} time={data.time} tz={data.tzOffset} />
      </section>

      {/* COUPLE / PEOPLE */}
      {hasPeople && (
        <section data-sec="couple" className="inv-section inv-band reveal">
          <Title sub={data.person2 ? 'Meet the couple' : 'Meet'}>{data.person2 ? 'The Couple' : data.person1}</Title>
          <div className={`inv-people ${data.person2 ? 'two' : ''}`}>
            {[1, 2].filter((n) => n === 1 || data.person2).map((n) => (
              <div key={n} className="inv-person reveal">
                <Avatar src={data[`person${n}Photo`]} name={data[`person${n}`]} />
                {data[`person${n}Role`] && <p className="inv-kicker">{data[`person${n}Role`]}</p>}
                <h3 className="inv-script inv-person-name">{data[`person${n}`]}</h3>
                {data[`person${n}Parents`] && <p className="inv-muted inv-parents">{data[`person${n}Parents`]}</p>}
                {data[`person${n}About`] && <p className="inv-person-about">{data[`person${n}About`]}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* STORY + JOURNEY */}
      {(data.story || journey.length > 0) && (
        <section data-sec="journey" className="inv-section reveal">
          <Title sub="Our journey">{data.person2 ? 'Our Story' : 'The Story'}</Title>
          {data.story && <p className="inv-story">{data.story}</p>}
          {journey.length > 0 && (
            <div className="inv-timeline">
              {journey.map((j, i) => (
                <div key={i} className="inv-tl-item reveal">
                  <div className="inv-tl-dot" />
                  <div className="inv-tl-card">
                    {safeUrl(j.photo) && <img src={safeUrl(j.photo)} alt="" className="inv-tl-img" loading="lazy" />}
                    {j.year && <p className="inv-tl-year">{j.year}</p>}
                    {j.title && <h3 className="inv-tl-title">{j.title}</h3>}
                    {j.text && <p className="inv-tl-text">{j.text}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* GALLERY */}
      {gallery.length > 0 && (
        <section data-sec="gallery" className="inv-section reveal">
          <Title sub="Our beautiful memories">Gallery</Title>
          <div className={`inv-gallery ${gallery.length === 1 ? 'one' : ''}`}>
            {gallery.map((src, i) => (
              <button key={src + i} className="inv-photo" onClick={() => setLightbox(i)} aria-label={`Open photo ${i + 1}`}>
                <img src={src} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* VERSE */}
      {data.verse && (
        <section className="inv-verse reveal">
          <p className="inv-verse-mark">❝</p>
          <p className="inv-verse-text">{data.verse}</p>
          {data.verseRef && <p className="inv-verse-ref">— {data.verseRef}</p>}
        </section>
      )}

      {/* EVENTS */}
      {events.length > 0 && (
        <section data-sec="events" className="inv-section reveal">
          <Title sub="Join us on our special days">{events.length > 1 ? 'The Celebrations' : 'The Celebration'}</Title>
          <div className="inv-events">
            {events.map((ev, i) => {
              const ml = mapLink(ev);
              const cal = gcalLink(ev, names);
              return (
                <article key={i} className="inv-card reveal">
                  <h3 className="inv-card-title">{ev.title}</h3>
                  {ev.date && <p className="inv-card-date">{fmtDate(ev.date)}</p>}
                  {ev.time && <p className="inv-card-time">{fmtTime(ev.time)}</p>}
                  {ev.venue && <p className="inv-card-venue">{ev.venue}</p>}
                  {ev.address && <p className="inv-muted inv-card-addr">{ev.address}</p>}
                  <div className="inv-card-actions">
                    {ml && <a className="inv-btn-sm" href={ml} target="_blank" rel="noopener noreferrer">📍 Directions</a>}
                    {cal && <a className="inv-btn-sm ghost" href={cal} target="_blank" rel="noopener noreferrer">📅 Save the date</a>}
                  </div>
                </article>
              );
            })}
          </div>
          {data.dressCode && <p className="inv-dress"><span>Dress code</span>{data.dressCode}</p>}
        </section>
      )}

      {/* VENUE */}
      {venueEv && (
        <section data-sec="venue" className="inv-section reveal">
          <Title sub="How to reach">Venue</Title>
          <p className="inv-card-venue">{venueEv.venue}</p>
          {venueEv.address && <p className="inv-muted inv-card-addr">{venueEv.address}</p>}
          {!preview && mapEmbed(venueEv) && (
            <div className="inv-map"><iframe title="Map" src={mapEmbed(venueEv)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>
          )}
          {preview && <div className="inv-map inv-map-ph">🗺 Map appears here on the live link</div>}
          <a className="inv-btn" style={{ marginTop: 20 }} href={mapLink(venueEv)} target="_blank" rel="noopener noreferrer">Open Google Maps</a>
        </section>
      )}

      {/* FAMILY */}
      {hasFamily && !hasPeople && (
        <section className="inv-section inv-band reveal">
          <Title sub="With the blessings of">Our Families</Title>
          <div className="inv-family">
            {data.person1Parents && <div><p className="inv-script inv-fam-name">{data.person1}</p><p className="inv-muted">{data.person1Parents}</p></div>}
            {data.person2Parents && <div><p className="inv-script inv-fam-name">{data.person2}</p><p className="inv-muted">{data.person2Parents}</p></div>}
          </div>
        </section>
      )}

      {/* RSVP */}
      {data.rsvpEnabled && (
        <section data-sec="rsvp" className="inv-section reveal">
          <Title sub="Kindly respond">RSVP</Title>
          <p className="inv-muted">
            Please confirm your attendance{data.rsvpDeadline ? ` by ${fmtDate(data.rsvpDeadline)}` : ''}.
          </p>
          <RsvpForm slug={slug} data={data} preview={preview} />
          {data.rsvpPhone && (
            <p className="inv-or">
              or <a href={waLink(data.rsvpPhone, waText)} target="_blank" rel="noopener noreferrer">message {data.rsvpName || 'us'} on WhatsApp</a>
            </p>
          )}
        </section>
      )}

      {/* WISHES */}
      {data.wishesEnabled && (
        <section data-sec="wishes" className="inv-section reveal">
          <Title sub="Guestbook">{data.wishesTitle || 'Leave Your Wishes'}</Title>
          <Wishes slug={slug} initial={initialWishes} preview={preview} />
        </section>
      )}

      {/* CLOSING */}
      <footer className="inv-closing reveal">
        <p className="inv-kicker">Thank you</p>
        {data.closing && <p className="inv-closing-text">{data.closing}</p>}
        <p className="inv-script inv-closing-names">{names}</p>
        <p className="inv-hero-date" style={{ color: 'var(--muted)' }}>{fmtShortDate(data.date)}</p>
        {data.hashtag && <p className="inv-hashtag">#{data.hashtag.replace(/^#/, '')}</p>}
        {!preview && <a className="inv-made" href="/">Made with {SITE_NAME} · Create your own invitation</a>}
      </footer>

      {lightbox >= 0 && gallery[lightbox] && (
        <div className="inv-lightbox" onClick={() => setLightbox(-1)}>
          <img src={gallery[lightbox]} alt="" />
          {gallery.length > 1 && (
            <>
              <button className="inv-lb-nav prev" onClick={(e) => { e.stopPropagation(); setLightbox((i) => (i - 1 + gallery.length) % gallery.length); }} aria-label="Previous">‹</button>
              <button className="inv-lb-nav next" onClick={(e) => { e.stopPropagation(); setLightbox((i) => (i + 1) % gallery.length); }} aria-label="Next">›</button>
            </>
          )}
          <button className="inv-lb-close" aria-label="Close">×</button>
        </div>
      )}
    </div>
  );
}
