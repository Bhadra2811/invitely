# Invitely — DIY invitation websites

Anyone can create a wedding / engagement / birthday invitation, add their own photos, venues and music,
and share one link: `https://your-site.vercel.app/i/astin-christy-x7k2`

- `/` — landing page, pick occasion + names → creates the invite
- `/edit/<slug>?token=…` — private editor (autosaves, live phone preview, photo uploads)
- `/i/<slug>` — public invitation guests open (envelope intro, music, countdown, events + maps, gallery, WhatsApp RSVP)

No login needed: each invite gets a secret **edit link**. It's also remembered in the browser that created it.

## Setup (about 10 minutes)

### 1. Supabase (free) — stores details and photos
1. Create a project at https://supabase.com
2. **SQL Editor → New query** → paste `supabase/schema.sql` → **Run**
   (creates the `invitations` table and a public `invites` storage bucket)
3. **Project Settings → API**: copy the **Project URL** and the **service_role** secret key

### 2. GitHub
```bash
cd invitely
git init && git add . && git commit -m "Invitely"
git branch -M main
git remote add origin https://github.com/bhadra2811/invitely.git
git push -u origin main
```

### 3. Vercel
1. **Add New → Project** → import `bhadra2811/invitely` (framework auto-detects Next.js)
2. **Environment Variables**:
   - `SUPABASE_URL` = your Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = your service_role key
3. **Deploy**. Optionally add a custom domain under Settings → Domains.

### Run locally
```bash
cp .env.example .env.local   # fill in the two values
npm install
npm run dev                  # http://localhost:3000
```

## Customising
- Brand name: `SITE_NAME` in `lib/defaults.js`
- Colour themes and occasions: `THEMES` / `EVENT_TYPES` in `lib/defaults.js`
- Invitation design: `components/InvitationView.js` + the INVITATION section of `app/globals.css`

## Notes
- Uploads are limited to 4 MB per file (Vercel's request limit); photos are auto-resized in the browser first.
- The service_role key stays on the server; the table has row-level security on with no public policies.
- Vercel's free Hobby plan is for non-commercial use — upgrade to Pro if you start charging customers.
