'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import InvitationView from '@/components/InvitationView';
import { THEMES, EVENT_TYPES, SITE_NAME, BLESSING_PRESETS, SCRIPT_FONTS, BODY_FONTS, COLOR_FIELDS, resolveColors } from '@/lib/defaults';
import { displayNames, fmtDate } from '@/lib/format';
import { inviteUrl } from '@/lib/urls';

async function compressImage(file, max = 1800, quality = 0.85) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality));
    return blob ? new File([blob], 'photo.jpg', { type: 'image/jpeg' }) : file;
  } catch { return file; }
}

function Field({ label, hint, children }) {
  return (
    <label className="ed-field">
      <span className="ed-label">{label}</span>
      {children}
      {hint && <span className="ed-hint">{hint}</span>}
    </label>
  );
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="ed-toggle">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="ed-switch" />
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
    </label>
  );
}

function Section({ title, children, defaultOpen = false }) {
  return (
    <details className="ed-section" open={defaultOpen}>
      <summary>{title}</summary>
      <div className="ed-section-body">{children}</div>
    </details>
  );
}

function PhotoPicker({ value, onUpload, onClear, busy, label = 'Upload photo', round }) {
  return (
    <div className="ed-photo">
      {value && <img src={value} alt="" className={round ? 'round' : ''} />}
      <label className="ed-upload small">
        {busy ? 'Uploading…' : value ? 'Change' : `+ ${label}`}
        <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onUpload(f); }} />
      </label>
      {value && <button className="linkbtn danger" onClick={onClear}>Remove</button>}
    </div>
  );
}

/* ---------------- Responses panel ---------------- */
function Responses({ slug, token, data }) {
  const [rsvps, setRsvps] = useState(null);
  const [wishes, setWishes] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setErr('');
    try {
      const [a, b] = await Promise.all([
        fetch(`/api/rsvp?slug=${slug}&token=${token}`).then((r) => r.json()),
        fetch(`/api/wishes?slug=${slug}`).then((r) => r.json()),
      ]);
      if (a.error) throw new Error(a.error);
      setRsvps(a.rsvps || []); setWishes(b.wishes || []);
    } catch (e) { setErr(e.message); }
  }, [slug, token]);

  useEffect(() => { load(); }, [load]);

  async function del(kind, id) {
    if (!confirm('Delete this entry?')) return;
    await fetch(`/api/${kind}`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug, token, id }) });
    load();
  }

  function exportCsv() {
    const rows = [['Name', 'Phone', 'Attending', 'Guests', 'Message', 'Date']];
    (rsvps || []).forEach((r) => rows.push([r.name, r.phone || '', r.attending ? 'Yes' : 'No', r.guests, r.message || '', (r.created_at || '').slice(0, 16).replace('T', ' ')]));
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = `rsvps-${slug}.csv`; a.click();
  }

  const yes = (rsvps || []).filter((r) => r.attending);
  const total = yes.reduce((s, r) => s + (Number(r.guests) || 1), 0);

  return (
    <div className="ed-resp">
      <div className="ed-resp-head">
        <h3>Guest responses</h3>
        <button className="btn btn-ghost" onClick={load}>↻ Refresh</button>
      </div>
      {err && <p className="ed-err">{err}</p>}
      {!data.rsvpEnabled && <p className="ed-hint">RSVP is turned off. Turn it on in Design → RSVP.</p>}

      <div className="ed-stats">
        <div><b>{rsvps ? rsvps.length : '–'}</b><span>Responses</span></div>
        <div><b>{rsvps ? yes.length : '–'}</b><span>Attending</span></div>
        {data.rsvpAskGuests && <div><b>{rsvps ? total : '–'}</b><span>Total guests</span></div>}
        <div><b>{rsvps ? rsvps.length - yes.length : '–'}</b><span>Declined</span></div>
      </div>

      {rsvps && rsvps.length > 0 && (
        <>
          <button className="btn btn-ghost full" onClick={exportCsv}>⬇ Download guest list (Excel/CSV)</button>
          <ul className="ed-list">
            {rsvps.map((r) => (
              <li key={r.id}>
                <div>
                  <b>{r.name}</b> <span className={`ed-pill ${r.attending ? 'yes' : 'no'}`}>{r.attending ? (data.rsvpAskGuests ? `${r.guests} guest${r.guests == 1 ? '' : 's'}` : 'Attending') : 'Declined'}</span>
                  {r.phone && <small> · {r.phone}</small>}
                  {r.message && <p>“{r.message}”</p>}
                </div>
                <button className="linkbtn danger" onClick={() => del('rsvp', r.id)}>Delete</button>
              </li>
            ))}
          </ul>
        </>
      )}
      {rsvps && rsvps.length === 0 && <p className="ed-empty">No RSVPs yet. Share your link to start collecting them.</p>}

      <div className="ed-resp-head" style={{ marginTop: 24 }}><h3>Wishes</h3></div>
      {wishes && wishes.length === 0 && <p className="ed-empty">No wishes yet.</p>}
      <ul className="ed-list">
        {(wishes || []).map((w) => (
          <li key={w.id}>
            <div><b>{w.name}</b><small> · {fmtDate((w.created_at || '').slice(0, 10))}</small><p>“{w.message}”</p></div>
            <button className="linkbtn danger" onClick={() => del('wishes', w.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- Editor ---------------- */
function EmailSettings({ slug, token, initialEmail, notify, setNotify }) {
  const [email, setEmail] = useState(initialEmail);
  const [saved, setSaved] = useState(initialEmail);
  const [msg, setMsg] = useState('');
  async function saveEmail() {
    setMsg('');
    const r = await fetch(`/api/invitations/${slug}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, ownerEmail: email.trim() }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setSaved(email.trim().toLowerCase()); setMsg('✓ Email saved'); } else setMsg(j.error || 'Could not save');
  }
  return (
    <div className="ed-event">
      <Toggle checked={notify} onChange={setNotify} label="Email me every RSVP" hint="Name, attending, guest count, message + running totals" />
      <Field label="Your email" hint="Also used to send you your edit links if you lose them.">
        <div className="ed-linkrow">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" />
          <button className="btn" onClick={saveEmail} disabled={email.trim().toLowerCase() === saved}>Save</button>
        </div>
      </Field>
      {msg && <span className="ed-hint">{msg}</span>}
    </div>
  );
}

export default function Editor({ slug, token, initial, ownerEmail = '' }) {
  const [data, setData] = useState(initial);
  const [status, setStatus] = useState('saved');
  const [saveErr, setSaveErr] = useState('');
  const [tab, setTab] = useState('edit');
  const [mode, setMode] = useState('design');
  const [busy, setBusy] = useState('');
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState('');
  const first = useRef(true);
  const saveSeq = useRef(0);

  useEffect(() => setOrigin(window.location.origin), []);

  const publicUrl = origin ? inviteUrl(origin, slug) : '';
  const editUrl = `${origin}/edit/${slug}?token=${token}`;
  const names = displayNames(data);

  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem('my-invites') || '[]').filter((x) => x.slug !== slug);
      list.unshift({ slug, token, names, at: Date.now() });
      localStorage.setItem('my-invites', JSON.stringify(list.slice(0, 30)));
    } catch {}
  }, [slug, token, names]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setStatus('unsaved');
    const id = setTimeout(() => save(data), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  async function save(d) {
    const seq = ++saveSeq.current;
    setStatus('saving');
    try {
      const r = await fetch(`/api/invitations/${slug}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, data: d }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Save failed (${r.status})`);
      if (seq === saveSeq.current) { setStatus('saved'); setSaveErr(''); }
    } catch (e) {
      if (seq === saveSeq.current) { setStatus('error'); setSaveErr(e.message); }
    }
  }

  const set = (k, v) => setData((d) => ({ ...d, [k]: v }));
  const listOps = (key, blank) => ({
    add: () => setData((d) => ({ ...d, [key]: [...(d[key] || []), blank()] })),
    remove: (i) => setData((d) => ({ ...d, [key]: d[key].filter((_, j) => j !== i) })),
    set: (i, k, v) => setData((d) => ({ ...d, [key]: d[key].map((e, j) => (j === i ? { ...e, [k]: v } : e)) })),
    move: (i, dir) => setData((d) => {
      const arr = [...d[key]]; const j = i + dir;
      if (j < 0 || j >= arr.length) return d;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return { ...d, [key]: arr };
    }),
  });
  const ev = listOps('events', () => ({ title: 'New event', date: data.date, time: '', venue: '', address: '', mapLink: '' }));
  const jr = listOps('journey', () => ({ year: '', title: '', text: '', photo: '' }));

  async function upload(file) {
    const f = await compressImage(file);
    const fd = new FormData();
    fd.append('slug', slug); fd.append('token', token); fd.append('file', f);
    const r = await fetch('/api/upload', { method: 'POST', body: fd });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Upload failed (${r.status})`);
    return j.url;
  }
  async function uploadTo(key, file, apply) {
    setBusy(key);
    try { const url = await upload(file); apply(url); } catch (e) { alert(e.message); }
    setBusy('');
  }

  async function onGallery(e) {
    const files = [...(e.target.files || [])]; e.target.value = '';
    if (!files.length) return;
    setBusy('gallery');
    for (const file of files.slice(0, 20)) {
      try { const url = await upload(file); setData((d) => ({ ...d, gallery: [...(d.gallery || []), url] })); }
      catch (err) { alert(`${file.name}: ${err.message}`); }
    }
    setBusy('');
  }
  const removePhoto = (i) => setData((d) => ({ ...d, gallery: d.gallery.filter((_, j) => j !== i) }));
  const movePhoto = (i, dir) => setData((d) => {
    const g = [...d.gallery]; const j = i + dir;
    if (j < 0 || j >= g.length) return d;
    [g[i], g[j]] = [g[j], g[i]];
    return { ...d, gallery: g };
  });

  async function copy(text, which) {
    try { await navigator.clipboard.writeText(text); setCopied(which); setTimeout(() => setCopied(''), 1800); }
    catch { prompt('Copy this link:', text); }
  }
  const shareMsg = `You're invited! 💌 ${names} — ${data.tagline || data.eventType}\n${publicUrl}`;
  async function nativeShare() {
    if (navigator.share) { try { await navigator.share({ title: names, text: `You're invited! 💌 ${names}`, url: publicUrl }); } catch {} }
    else copy(publicUrl, 'public');
  }

  const statusLabel = { saved: '✓ Saved', saving: 'Saving…', unsaved: 'Editing…', error: '⚠ Not saved' }[status];

  return (
    <div className="ed">
      <header className="ed-top">
        <a href="/" className="ed-logo">{SITE_NAME}</a>
        <span className={`ed-status ${status}`} title={saveErr}>{statusLabel}</span>
        <div className="ed-top-actions">
          <a className="btn btn-ghost" href={publicUrl || `/${slug}`} target="_blank" rel="noopener noreferrer">Open</a>
          <button className="btn" onClick={nativeShare}>Share</button>
        </div>
      </header>
      {status === 'error' && saveErr && <div className="ed-banner">{saveErr}</div>}

      <div className="ed-tabs">
        <button className={tab === 'edit' ? 'on' : ''} onClick={() => setTab('edit')}>✏️ Edit</button>
        <button className={tab === 'preview' ? 'on' : ''} onClick={() => setTab('preview')}>👁 Preview</button>
      </div>

      <div className={`ed-main show-${tab}`}>
        <aside className="ed-form">
          <div className="ed-modes">
            <button className={mode === 'design' ? 'on' : ''} onClick={() => setMode('design')}>🎨 Design</button>
            <button className={mode === 'responses' ? 'on' : ''} onClick={() => setMode('responses')}>📋 Responses</button>
          </div>

          {mode === 'responses' ? <Responses slug={slug} token={token} data={data} /> : (
            <>
              <div className="ed-share">
                <p className="ed-share-title">Your invitation link</p>
                <div className="ed-linkrow">
                  <input readOnly value={publicUrl} onFocus={(e) => e.target.select()} />
                  <button className="btn" onClick={() => copy(publicUrl, 'public')}>{copied === 'public' ? 'Copied!' : 'Copy'}</button>
                </div>
                <a className="btn btn-wa full" style={{ marginTop: 10 }} href={`https://wa.me/?text=${encodeURIComponent(shareMsg)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
                <p className="ed-warn">
                  🔒 Save your <b>private edit link</b> — anyone with it can edit.{' '}
                  <button className="linkbtn" onClick={() => copy(editUrl, 'edit')}>{copied === 'edit' ? 'Copied!' : 'Copy edit link'}</button>
                </p>
              </div>

              <Section title="🎨 Colours" defaultOpen>
                <span className="ed-label">Start from a palette</span>
                <div className="ed-palettes">
                  {Object.entries(THEMES).map(([key, th]) => (
                    <button key={key} className="ed-palette" onClick={() => setData((d) => ({ ...d, theme: key, colors: null }))} title={`Use ${th.name}`}>
                      <i style={{ background: th.bg }} /><i style={{ background: th.accent }} /><i style={{ background: th.text }} />{th.name}
                    </button>
                  ))}
                </div>
                <span className="ed-label" style={{ marginTop: 6 }}>Pick each colour</span>
                <div className="ed-colors">
                  {COLOR_FIELDS.map(([k, label]) => {
                    const val = resolveColors(data)[k];
                    const setColor = (v) => setData((d) => ({ ...d, colors: { ...(d.colors || {}), ...(() => { const c = resolveColors(d); return { bg: c.bg, card: c.card, text: c.text, muted: c.muted, accent: c.accent }; })(), [k]: v } }));
                    return (
                      <label key={k} className="ed-color">
                        <input type="color" value={val} onChange={(e) => setColor(e.target.value)} />
                        <span>{label}</span>
                        <input type="text" value={val} maxLength={7} onChange={(e) => { const v = e.target.value.trim(); if (/^#[0-9a-fA-F]{6}$/.test(v)) setColor(v.toLowerCase()); }} />
                      </label>
                    );
                  })}
                </div>
                {data.colors && <button className="linkbtn" onClick={() => set('colors', null)}>Reset to palette colours</button>}
              </Section>

              <Section title="🔤 Fonts" defaultOpen>
                <span className="ed-label">Names & headings</span>
                <div className="ed-fontpick">
                  {SCRIPT_FONTS.map((f) => (
                    <button key={f.id} className={(data.fontScript || 'greatvibes') === f.id ? 'on' : ''} onClick={() => set('fontScript', f.id)} style={{ fontFamily: f.css }}>
                      {(data.person1 || 'Astin').slice(0, 10)}<small>{f.label}</small>
                    </button>
                  ))}
                </div>
                <span className="ed-label" style={{ marginTop: 6 }}>Text</span>
                <div className="ed-fontpick">
                  {BODY_FONTS.map((f) => (
                    <button key={f.id} className={(data.fontBody || 'cormorant') === f.id ? 'on' : ''} onClick={() => set('fontBody', f.id)} style={{ fontFamily: f.css, fontSize: 16 }}>
                      Join us<small>{f.label}</small>
                    </button>
                  ))}
                </div>
              </Section>

              <Section title="💑 Names & message" defaultOpen>
                <Field label="Occasion">
                  <select value={data.eventType} onChange={(e) => set('eventType', e.target.value)}>
                    {[...EVENT_TYPES, ...(EVENT_TYPES.includes(data.eventType) ? [] : [data.eventType])].map((x) => <option key={x}>{x}</option>)}
                  </select>
                </Field>
                <div className="ed-row">
                  <Field label="Name 1"><input value={data.person1} maxLength={40} onChange={(e) => set('person1', e.target.value)} /></Field>
                  <Field label="Name 2" hint="Empty for birthdays etc."><input value={data.person2} maxLength={40} onChange={(e) => set('person2', e.target.value)} /></Field>
                </div>
                <Field label="Tagline"><input value={data.tagline} maxLength={60} onChange={(e) => set('tagline', e.target.value)} placeholder="Forever Begins" /></Field>
                <Field label="Invitation message"><textarea rows={3} value={data.intro} maxLength={600} onChange={(e) => set('intro', e.target.value)} /></Field>
              </Section>

              <Section title="📅 Main date & time" defaultOpen>
                <div className="ed-row">
                  <Field label="Date"><input type="date" value={data.date} onChange={(e) => set('date', e.target.value)} /></Field>
                  <Field label="Time"><input type="time" value={data.time} onChange={(e) => set('time', e.target.value)} /></Field>
                </div>
                <span className="ed-hint">Used for the countdown and the top of the invitation.</span>
              </Section>

              <Section title="🖼 Cover photo">
                <PhotoPicker value={data.coverPhoto} busy={busy === 'cover'} label="Upload cover photo"
                  onUpload={(f) => uploadTo('cover', f, (u) => set('coverPhoto', u))} onClear={() => set('coverPhoto', '')} />
                {data.coverPhoto && (
                  <Field label="Keep this part of the photo in view" hint="Use “Top” if heads are being cut off.">
                    <div className="ed-seg">
                      {[['top', 'Top'], ['center', 'Middle'], ['bottom', 'Bottom']].map(([v, l]) => (
                        <button key={v} type="button" className={(data.coverPosition || 'center') === v ? 'on' : ''} onClick={() => set('coverPosition', v)}>{l}</button>
                      ))}
                    </div>
                  </Field>
                )}
              </Section>

              <Section title="🕊 Blessing & verse">
                <div className="ed-chips">
                  {BLESSING_PRESETS.map((p) => (
                    <button key={p.label} onClick={() => setData((d) => ({ ...d, opening: p.opening, openingTranslation: p.openingTranslation, verse: p.verse, verseRef: p.verseRef }))}>{p.label}</button>
                  ))}
                </div>
                <Field label="Opening blessing" hint="Shown at the very top, e.g. Bismillah"><input value={data.opening} onChange={(e) => set('opening', e.target.value)} /></Field>
                <Field label="Translation / subtitle"><input value={data.openingTranslation} onChange={(e) => set('openingTranslation', e.target.value)} /></Field>
                <Field label="Verse or quote"><textarea rows={3} value={data.verse} onChange={(e) => set('verse', e.target.value)} /></Field>
                <Field label="Verse reference"><input value={data.verseRef} onChange={(e) => set('verseRef', e.target.value)} placeholder="Surah Ar-Rum 30:21" /></Field>
              </Section>

              <Section title="👫 Couple / hosts & families">
                <Toggle checked={data.showPeople} onChange={(v) => set('showPeople', v)} label={data.person2 ? 'Show “Meet the couple”' : 'Show host section'} hint="Photos, names, parents" />
                {[1, 2].filter((n) => n === 1 || data.person2).map((n) => (
                  <div key={n} className="ed-event">
                    <div className="ed-event-head"><b>{data[`person${n}`] || `Person ${n}`}</b></div>
                    <PhotoPicker round value={data[`person${n}Photo`]} busy={busy === `p${n}`} label="Photo"
                      onUpload={(f) => uploadTo(`p${n}`, f, (u) => set(`person${n}Photo`, u))} onClear={() => set(`person${n}Photo`, '')} />
                    <Field label="Role"><input value={data[`person${n}Role`]} onChange={(e) => set(`person${n}Role`, e.target.value)} placeholder={n === 1 ? 'The Groom' : 'The Bride'} /></Field>
                    <Field label="Parents / family"><input value={data[`person${n}Parents`]} onChange={(e) => set(`person${n}Parents`, e.target.value)} placeholder={n === 1 ? 'Son of Mr. Faisal & Mrs. Ayisha' : 'Daughter of Mr. Azeez & Mrs. Subaidha'} /></Field>
                    <Field label="A line about them (optional)"><input value={data[`person${n}About`]} onChange={(e) => set(`person${n}About`, e.target.value)} /></Field>
                  </div>
                ))}
              </Section>

              <Section title="📖 Story & journey">
                <Field label="Your story (optional)"><textarea rows={4} value={data.story} maxLength={2000} onChange={(e) => set('story', e.target.value)} /></Field>
                {(data.journey || []).map((j, i) => (
                  <div key={i} className="ed-event">
                    <div className="ed-event-head">
                      <b>Milestone {i + 1}</b>
                      <span>
                        <button className="linkbtn" onClick={() => jr.move(i, -1)}>↑</button>
                        <button className="linkbtn" onClick={() => jr.move(i, 1)}>↓</button>
                        <button className="linkbtn danger" onClick={() => jr.remove(i)}>Remove</button>
                      </span>
                    </div>
                    <div className="ed-row">
                      <Field label="Year / date"><input value={j.year} onChange={(e) => jr.set(i, 'year', e.target.value)} placeholder="2024" /></Field>
                      <Field label="Title"><input value={j.title} onChange={(e) => jr.set(i, 'title', e.target.value)} placeholder="Engagement" /></Field>
                    </div>
                    <Field label="Text"><textarea rows={2} value={j.text} onChange={(e) => jr.set(i, 'text', e.target.value)} /></Field>
                    <PhotoPicker value={j.photo} busy={busy === `j${i}`} label="Photo"
                      onUpload={(f) => uploadTo(`j${i}`, f, (u) => jr.set(i, 'photo', u))} onClear={() => jr.set(i, 'photo', '')} />
                  </div>
                ))}
                <button className="btn btn-ghost full" onClick={jr.add}>+ Add milestone</button>
              </Section>

              <Section title="📍 Events & venue">
                {(data.events || []).map((e, i) => (
                  <div key={i} className="ed-event">
                    <div className="ed-event-head">
                      <b>Event {i + 1}</b>
                      <span>
                        <button className="linkbtn" onClick={() => ev.move(i, -1)}>↑</button>
                        <button className="linkbtn" onClick={() => ev.move(i, 1)}>↓</button>
                        <button className="linkbtn danger" onClick={() => ev.remove(i)}>Remove</button>
                      </span>
                    </div>
                    <Field label="Title"><input value={e.title} onChange={(x) => ev.set(i, 'title', x.target.value)} placeholder="Wedding Ceremony" /></Field>
                    <div className="ed-row">
                      <Field label="Date"><input type="date" value={e.date || ''} onChange={(x) => ev.set(i, 'date', x.target.value)} /></Field>
                      <Field label="Time"><input type="time" value={e.time || ''} onChange={(x) => ev.set(i, 'time', x.target.value)} /></Field>
                    </div>
                    <Field label="Venue name"><input value={e.venue} onChange={(x) => ev.set(i, 'venue', x.target.value)} /></Field>
                    <Field label="Address"><textarea rows={2} value={e.address} onChange={(x) => ev.set(i, 'address', x.target.value)} /></Field>
                    <Field label="Google Maps link (optional)" hint="Google Maps → Share → Copy link. Otherwise we search the address.">
                      <input value={e.mapLink || ''} onChange={(x) => ev.set(i, 'mapLink', x.target.value)} placeholder="https://maps.app.goo.gl/..." />
                    </Field>
                  </div>
                ))}
                <button className="btn btn-ghost full" onClick={ev.add}>+ Add event</button>
                <Field label="Dress code (optional)"><input value={data.dressCode} onChange={(e) => set('dressCode', e.target.value)} placeholder="Traditional / Pastels" /></Field>
              </Section>

              <Section title="📸 Photo gallery">
                <div className="ed-gallery">
                  {(data.gallery || []).map((src, i) => (
                    <div key={src + i} className="ed-thumb">
                      <img src={src} alt="" />
                      <div className="ed-thumb-actions">
                        <button onClick={() => movePhoto(i, -1)} aria-label="Move left">‹</button>
                        <button onClick={() => removePhoto(i)} aria-label="Remove">×</button>
                        <button onClick={() => movePhoto(i, 1)} aria-label="Move right">›</button>
                      </div>
                    </div>
                  ))}
                </div>
                <label className="ed-upload">
                  {busy === 'gallery' ? 'Uploading…' : '+ Add photos'}
                  <input type="file" accept="image/*" multiple onChange={onGallery} disabled={!!busy} hidden />
                </label>
              </Section>

              <Section title="💌 RSVP" defaultOpen>
                <Toggle checked={data.rsvpEnabled} onChange={(v) => set('rsvpEnabled', v)} label="Collect RSVPs" hint="Guests confirm on your invitation; see them in Responses" />
                {data.rsvpEnabled && (
                  <>
                    <Toggle checked={data.rsvpAskGuests} onChange={(v) => set('rsvpAskGuests', v)} label="Ask number of guests" hint="Guests choose how many people are coming" />
                    <div className="ed-row">
                      {data.rsvpAskGuests && (
                        <Field label="Max guests per RSVP"><input type="number" min={1} max={50} value={data.rsvpMaxGuests} onChange={(e) => set('rsvpMaxGuests', Math.max(1, Math.min(50, Number(e.target.value) || 1)))} /></Field>
                      )}
                      <Field label="Reply by (optional)"><input type="date" value={data.rsvpDeadline} onChange={(e) => set('rsvpDeadline', e.target.value)} /></Field>
                    </div>
                    <EmailSettings slug={slug} token={token} initialEmail={ownerEmail} notify={data.notifyEmail !== false} setNotify={(v) => set('notifyEmail', v)} />
                    <div className="ed-row">
                      <Field label="WhatsApp number (optional)" hint="With country code: 919876543210"><input value={data.rsvpPhone} inputMode="tel" onChange={(e) => set('rsvpPhone', e.target.value)} /></Field>
                      <Field label="Contact name"><input value={data.rsvpName} onChange={(e) => set('rsvpName', e.target.value)} /></Field>
                    </div>
                  </>
                )}
              </Section>

              <Section title="✍️ Wishes / guestbook">
                <Toggle checked={data.wishesEnabled} onChange={(v) => set('wishesEnabled', v)} label="Let guests leave wishes" hint="Shown on the invitation; delete any in Responses" />
                {data.wishesEnabled && <Field label="Section title"><input value={data.wishesTitle} onChange={(e) => set('wishesTitle', e.target.value)} /></Field>}
              </Section>

              <Section title="🎵 Music & closing">
                <Field label="Background music" hint="Upload an MP3 (max 4 MB) or paste a direct .mp3 link.">
                  <input value={data.musicUrl} onChange={(e) => set('musicUrl', e.target.value)} placeholder="https://…/song.mp3" />
                </Field>
                <label className="ed-upload">
                  {busy === 'music' ? 'Uploading…' : '+ Upload MP3'}
                  <input type="file" accept="audio/*" hidden disabled={!!busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) uploadTo('music', f, (u) => set('musicUrl', u)); }} />
                </label>
                <Field label="Thank-you message"><textarea rows={2} value={data.closing} onChange={(e) => set('closing', e.target.value)} /></Field>
                <Field label="Hashtag"><input value={data.hashtag} onChange={(e) => set('hashtag', e.target.value)} placeholder="ShammasWedsNadha" /></Field>
              </Section>
            </>
          )}
        </aside>

        <section className="ed-preview">
          <div className="ed-phone">
            <div className="ed-phone-screen">
              <InvitationView data={data} slug={slug} preview />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
