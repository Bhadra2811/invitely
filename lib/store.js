/**
 * Storage layer with two backends:
 *  - "supabase": used when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set (needed on Vercel)
 *  - "local":    zero-setup fallback for your laptop; saves everything in the .data/ folder
 */
import { createClient } from '@supabase/supabase-js';
import { cache } from 'react';
import fs from 'fs/promises';
import path from 'path';
import { mailMode } from '@/lib/mail';

export const BUCKET = 'invites';
const LOCAL_DIR = path.join(process.cwd(), '.data');

export function backend() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return 'supabase';
  return 'local';
}

export class SetupError extends Error {}

function assertUsable() {
  if (backend() === 'local' && process.env.VERCEL) {
    throw new SetupError('Storage not configured: add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel → Settings → Environment Variables, then redeploy.');
  }
}

let client;
function sb() {
  if (!client) {
    const url = process.env.SUPABASE_URL.trim().replace(/\/+$/, '');
    client = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY.trim(), { auth: { persistSession: false } });
  }
  return client;
}

function explain(error) {
  const msg = (typeof error === 'string' ? error : [error?.message, error?.details, error?.hint].filter(Boolean).join(' — '))
    || (error?.code ? `Supabase error ${error.code}` : '')
    || (error?.status ? `Supabase HTTP ${error.status}` : '')
    || (() => { try { return JSON.stringify(error); } catch { return 'Unknown database error'; } })();
  if (/fetch failed|ENOTFOUND|ECONNREFUSED/i.test(msg)) return 'Cannot reach Supabase — check SUPABASE_URL (it looks like https://xxxx.supabase.co) and your internet connection.';
  if (/Invalid API key|JWT|apikey/i.test(msg)) return 'Supabase rejected the key — use the service_role key from Project Settings → API.';
  if (error?.code === '42501' || error?.status === 401 || error?.status === 403 || /permission denied|row-level security/i.test(msg)) return 'Database refused access — make sure SUPABASE_SERVICE_ROLE_KEY is the secret (sb_secret_…) key, and run the latest supabase/schema.sql (it grants access).';
  if (error?.code === '42703' || error?.code === 'PGRST204' || /column .* (does not exist|in the schema cache)/i.test(msg)) return 'Database needs an update — run the latest supabase/schema.sql in the Supabase SQL Editor again.';
  if (error?.code === '42P01' || error?.code === 'PGRST205' || /relation .* does not exist|schema cache/i.test(msg)) return 'Database tables are missing — run supabase/schema.sql in the Supabase SQL Editor.';
  if (error?.code === '42703' || /column .* does not exist/i.test(msg)) return 'Database needs an update — run the latest supabase/schema.sql in the Supabase SQL Editor again.';
  if (/Bucket not found/i.test(msg)) return 'Storage bucket "invites" is missing — run supabase/schema.sql in the Supabase SQL Editor.';
  return msg;
}
function fail(error) {
  console.error('[store]', error);
  throw new SetupError(explain(error));
}

/* ---------------- local helpers ---------------- */
const fileOf = (slug) => path.join(LOCAL_DIR, 'invitations', `${slug}.json`);
async function readLocal(slug) {
  try { return JSON.parse(await fs.readFile(fileOf(slug), 'utf8')); } catch { return null; }
}
async function writeLocal(rec) {
  await fs.mkdir(path.dirname(fileOf(rec.slug)), { recursive: true });
  await fs.writeFile(fileOf(rec.slug), JSON.stringify(rec, null, 2));
}
const validSlug = (s) => typeof s === 'string' && /^[a-z0-9-]{3,80}$/.test(s);

/* ---------------- invitations ---------------- */
export const getInvitation = cache(async (slug) => {
  if (!validSlug(slug)) return null;
  assertUsable();
  if (backend() === 'local') {
    const r = await readLocal(slug);
    return r ? { slug: r.slug, edit_token: r.edit_token, owner_email: r.owner_email || '', data: r.data } : null;
  }
  const { data, error } = await sb().from('invitations').select('slug, edit_token, owner_email, data').eq('slug', slug).maybeSingle();
  if (error) fail(error);
  return data;
});

export async function checkToken(slug, token) {
  if (!token) return null;
  const row = await getInvitation(slug);
  return row && row.edit_token === token ? row : null;
}

/** returns true if created, false if slug already taken */
export async function createInvitation({ slug, edit_token, owner_email = '', data }) {
  assertUsable();
  if (backend() === 'local') {
    if (await readLocal(slug)) return false;
    await writeLocal({ slug, edit_token, owner_email, data, rsvps: [], wishes: [], created_at: new Date().toISOString() });
    return true;
  }
  const { error } = await sb().from('invitations').insert({ slug, edit_token, owner_email, data });
  if (error?.code === '23505') return false;
  if (error) fail(error);
  return true;
}

export async function updateInvitation(slug, data) {
  assertUsable();
  if (backend() === 'local') {
    const r = await readLocal(slug);
    if (!r) return;
    r.data = data; r.updated_at = new Date().toISOString();
    await writeLocal(r);
    return;
  }
  const { error } = await sb().from('invitations').update({ data, updated_at: new Date().toISOString() }).eq('slug', slug);
  if (error) fail(error);
}

export async function updateOwnerEmail(slug, owner_email) {
  assertUsable();
  if (backend() === 'local') {
    const r = await readLocal(slug); if (!r) return;
    r.owner_email = owner_email; await writeLocal(r); return;
  }
  const { error } = await sb().from('invitations').update({ owner_email }).eq('slug', slug);
  if (error) fail(error);
}

/** All invitations created with this email (used for "email me my links") */
export async function findByEmail(email) {
  assertUsable();
  if (backend() === 'local') {
    const dir = path.join(LOCAL_DIR, 'invitations');
    let names = [];
    try { names = await fs.readdir(dir); } catch {}
    const out = [];
    for (const n of names) {
      const r = await readLocal(n.replace(/\.json$/, ''));
      if (r && r.owner_email === email) out.push({ slug: r.slug, edit_token: r.edit_token, data: r.data });
    }
    return out;
  }
  const { data, error } = await sb().from('invitations').select('slug, edit_token, data').eq('owner_email', email).limit(50);
  if (error) fail(error);
  return data || [];
}

/* ---------------- files ---------------- */
export async function saveFile(slug, buf, contentType, ext) {
  assertUsable();
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  if (backend() === 'local') {
    const dir = path.join(LOCAL_DIR, 'uploads', slug);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), buf);
    return `/api/files/${slug}/${name}`;
  }
  const store = sb().storage.from(BUCKET);
  const { error } = await store.upload(`${slug}/${name}`, buf, { contentType, cacheControl: '31536000', upsert: false });
  if (error) fail(error);
  return store.getPublicUrl(`${slug}/${name}`).data.publicUrl;
}

/** Large files (videos) go straight from the browser to Supabase Storage, skipping Vercel's 4.5 MB limit */
export async function signedUpload(slug, ext) {
  assertUsable();
  if (backend() === 'local') return { direct: true };
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const store = sb().storage.from(BUCKET);
  const { data, error } = await store.createSignedUploadUrl(`${slug}/${name}`);
  if (error) fail(error);
  return { uploadUrl: data.signedUrl, publicUrl: store.getPublicUrl(`${slug}/${name}`).data.publicUrl };
}

export async function readLocalFile(slug, name) {
  if (!validSlug(slug) || !/^[\w.-]+$/.test(name)) return null;
  try { return await fs.readFile(path.join(LOCAL_DIR, 'uploads', slug, name)); } catch { return null; }
}

/* ---------------- RSVPs ---------------- */
export async function addRsvp(slug, rsvp) {
  assertUsable();
  const row = { ...rsvp, id: crypto.randomUUID(), created_at: new Date().toISOString() };
  if (backend() === 'local') {
    const r = await readLocal(slug);
    if (!r) return null;
    r.rsvps = [...(r.rsvps || []), row];
    await writeLocal(r);
    return row;
  }
  const { error } = await sb().from('rsvps').insert({ id: row.id, slug, name: row.name, phone: row.phone, attending: row.attending, guests: row.guests, message: row.message });
  if (error) fail(error);
  return row;
}

export async function listRsvps(slug) {
  assertUsable();
  if (backend() === 'local') return ((await readLocal(slug))?.rsvps || []).slice().reverse();
  const { data, error } = await sb().from('rsvps').select('*').eq('slug', slug).order('created_at', { ascending: false });
  if (error) fail(error);
  return data;
}

export async function deleteRsvp(slug, id) {
  assertUsable();
  if (backend() === 'local') {
    const r = await readLocal(slug); if (!r) return;
    r.rsvps = (r.rsvps || []).filter((x) => x.id !== id); await writeLocal(r); return;
  }
  const { error } = await sb().from('rsvps').delete().eq('slug', slug).eq('id', id);
  if (error) fail(error);
}

/* ---------------- Wishes ---------------- */
export async function addWish(slug, wish) {
  assertUsable();
  const row = { ...wish, id: crypto.randomUUID(), created_at: new Date().toISOString() };
  if (backend() === 'local') {
    const r = await readLocal(slug);
    if (!r) return null;
    r.wishes = [...(r.wishes || []), row];
    await writeLocal(r);
    return row;
  }
  const { error } = await sb().from('wishes').insert({ id: row.id, slug, name: row.name, message: row.message });
  if (error) fail(error);
  return row;
}

export async function listWishes(slug, limit = 100) {
  assertUsable();
  if (backend() === 'local') return ((await readLocal(slug))?.wishes || []).slice().reverse().slice(0, limit);
  const { data, error } = await sb().from('wishes').select('id, name, message, created_at').eq('slug', slug).order('created_at', { ascending: false }).limit(limit);
  if (error) fail(error);
  return data;
}

export async function deleteWish(slug, id) {
  assertUsable();
  if (backend() === 'local') {
    const r = await readLocal(slug); if (!r) return;
    r.wishes = (r.wishes || []).filter((x) => x.id !== id); await writeLocal(r); return;
  }
  const { error } = await sb().from('wishes').delete().eq('slug', slug).eq('id', id);
  if (error) fail(error);
}

/* ---------------- deletion & expiry ---------------- */
export { KEEP_DAYS, WARN_DAYS, dayIST, deleteOn } from '@/lib/defaults';
import { KEEP_DAYS, WARN_DAYS } from '@/lib/defaults';

/** Deletes an invitation, its RSVPs, wishes and uploaded files */
export async function deleteInvitation(slug) {
  assertUsable();
  if (backend() === 'local') {
    await fs.rm(fileOf(slug), { force: true });
    await fs.rm(path.join(LOCAL_DIR, 'uploads', slug), { recursive: true, force: true });
    return;
  }
  const store = sb().storage.from(BUCKET);
  for (let i = 0; i < 20; i++) {           // remove files in batches of 100
    const { data: files, error } = await store.list(slug, { limit: 100 });
    if (error || !files?.length) break;
    await store.remove(files.map((f) => `${slug}/${f.name}`));
    if (files.length < 100) break;
  }
  const { error } = await sb().from('invitations').delete().eq('slug', slug);
  if (error) fail(error);
}

/** Invitations whose main date is on/before `onOrBefore` (YYYY-MM-DD) and that aren't kept forever */
export async function listExpiring(onOrBefore, limit = 200) {
  assertUsable();
  let rows = [];
  if (backend() === 'local') {
    let names = [];
    try { names = await fs.readdir(path.join(LOCAL_DIR, 'invitations')); } catch {}
    for (const n of names) {
      const r = await readLocal(n.replace(/\.json$/, ''));
      if (r) rows.push({ slug: r.slug, edit_token: r.edit_token, owner_email: r.owner_email || '', delete_warned: !!r.delete_warned, data: r.data || {} });
    }
  } else {
    let { data, error } = await sb().from('invitations')
      .select('slug, edit_token, owner_email, delete_warned, data')
      .lte('data->>date', onOrBefore).limit(limit);
    if (error && /delete_warned/.test(error.message || '')) {
      // column not added yet (old database) — still delete expired ones; warnings need the column
      ({ data, error } = await sb().from('invitations').select('slug, edit_token, owner_email, data').lte('data->>date', onOrBefore).limit(limit));
      (data || []).forEach((r) => { r.delete_warned = true; });
    }
    if (error) fail(error);
    rows = data || [];
  }
  return rows.filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.data?.date || '') && r.data.date <= onOrBefore && !r.data.keepForever);
}

export async function setWarned(slug, value = true) {
  assertUsable();
  if (backend() === 'local') {
    const r = await readLocal(slug); if (!r) return;
    r.delete_warned = value; await writeLocal(r); return;
  }
  const { error } = await sb().from('invitations').update({ delete_warned: value }).eq('slug', slug);
  if (error) fail(error);
}

/* ---------------- health ---------------- */
export async function health() {
  const out = { backend: backend(), mail: mailMode(), ok: true, problems: [] };
  try {
    assertUsable();
    if (out.backend === 'supabase') {
      for (const t of ['invitations', 'rsvps', 'wishes']) {
        const { error } = await sb().from(t).select('*').limit(1);
        if (error) { out.ok = false; out.problems.push(`${t}: ${explain(error)}`); }
      }
      const { error: colErr } = await sb().from('invitations').select('owner_email').limit(1);
      if (colErr) { out.ok = false; out.problems.push('email column missing — run the latest supabase/schema.sql again'); }
      const { error: warnErr } = await sb().from('invitations').select('delete_warned').limit(1);
      if (warnErr) out.notes = ['Optional: run the latest supabase/schema.sql to enable the 3-day deletion warning emails'];
      const { error } = await sb().storage.getBucket(BUCKET);
      if (error) { out.ok = false; out.problems.push(`bucket: ${explain(error)}`); }
    }
  } catch (e) { out.ok = false; out.problems.push(e.message); }
  return out;
}

/** Wrap an API handler so setup errors come back as readable JSON */
export function api(handler) {
  return async (...args) => {
    try { return await handler(...args); }
    catch (e) {
      console.error(e);
      const msg = e instanceof SetupError ? e.message : `Server error: ${e.message}`;
      return Response.json({ error: msg }, { status: 500 });
    }
  };
}
