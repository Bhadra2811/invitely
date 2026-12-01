'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EVENT_TYPES, COUPLE_EVENTS } from '@/lib/defaults';
import { slugify } from '@/lib/urls';

export default function CreateForm() {
  const router = useRouter();
  const [eventType, setEventType] = useState('Wedding');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [email, setEmail] = useState('');
  const [link, setLink] = useState('');
  const [linkTouched, setLinkTouched] = useState(false);
  const [host, setHost] = useState('');
  const [recover, setRecover] = useState(false);
  const [recoverMsg, setRecoverMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [mine, setMine] = useState([]);

  const single = !COUPLE_EVENTS.includes(eventType);

  useEffect(() => {
    try { setMine(JSON.parse(localStorage.getItem('my-invites') || '[]')); } catch {}
    const root = process.env.NEXT_PUBLIC_ROOT_DOMAIN;
    setHost(root ? `.${root}` : `${window.location.host}/`);
  }, []);

  const auto = slugify([p1, single ? '' : p2].filter(Boolean).join('-'));
  const shownLink = linkTouched ? link : auto;
  const rootMode = host.startsWith('.');

  async function sendLinks() {
    setRecoverMsg('');
    const r = await fetch('/api/recover', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email.trim() }) });
    const j = await r.json().catch(() => ({}));
    setRecoverMsg(r.ok ? `If ${email.trim()} has invitations, we've emailed the links. Check your inbox (and spam).` : (j.error || 'Something went wrong'));
  }

  async function create(e) {
    e.preventDefault();
    setErr('');
    if (!p1.trim()) { setErr('Please enter a name'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setErr('Please enter your email — RSVPs and your edit link are sent there'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/invitations', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ person1: p1, person2: single ? '' : p2, eventType, email: email.trim(), link: shownLink }),
      });
      const j = await r.json().catch(() => ({ error: `Server error (${r.status}). Check the terminal running npm run dev.` }));
      if (!r.ok) throw new Error(j.error || 'Something went wrong');
      router.push(`/edit/${j.slug}?token=${j.token}`);
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  return (
    <>
      <form className="create" onSubmit={create}>
        <div className="create-types">
          {EVENT_TYPES.map((t) => (
            <button type="button" key={t} className={t === eventType ? 'on' : ''} onClick={() => setEventType(t)}>{t}</button>
          ))}
        </div>
        <div className="create-names">
          <input value={p1} onChange={(e) => setP1(e.target.value)} maxLength={40} placeholder={single ? 'Name (e.g. Aarav)' : 'Name (e.g. Astin)'} />
          {!single && <span className="create-amp">&amp;</span>}
          {!single && <input value={p2} onChange={(e) => setP2(e.target.value)} maxLength={40} placeholder="Partner (e.g. Christy)" />}
        </div>
        <label className="create-link">
          <span>Your link</span>
          <div>
            {!rootMode && <em>{host}</em>}
            <input value={shownLink} placeholder="joe-jane" maxLength={40}
              onChange={(e) => { setLinkTouched(true); setLink(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')); }} />
            {rootMode && <em>{host}</em>}
          </div>
        </label>
        <input className="create-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email — RSVPs will be sent here" autoComplete="email" />
        <button className="btn btn-lg" disabled={busy}>{busy ? 'Creating…' : 'Create my invitation →'}</button>
        {err && <p className="create-err">{err}</p>}
        <button type="button" className="linkbtn" onClick={() => { setRecover((v) => !v); setRecoverMsg(''); }}>
          Already made one? Email me my invitations
        </button>
        {recover && (
          <div className="create-recover">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="The email you used" />
            <button type="button" className="btn" onClick={sendLinks} disabled={busy}>Send links</button>
          </div>
        )}
        {recoverMsg && <p className="create-ok">{recoverMsg}</p>}
      </form>

      {mine.length > 0 && (
        <div className="mine">
          <p>Your invitations on this device</p>
          <ul>
            {mine.map((m) => (
              <li key={m.slug}>
                <span>{m.names || m.slug}</span>
                <a href={`/edit/${m.slug}?token=${m.token}`}>Edit</a>
                <a href={`/${m.slug}`} target="_blank" rel="noopener noreferrer">View</a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
