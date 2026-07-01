# Digital Resource Onboarding Portal

A web-based client onboarding portal that replaces the Google Doc + Basecamp
back-and-forth. Clients receive a personal link, answer the questions for
the services they signed up for, upload assets, and submit. Their submission
shows up in the admin dashboard and automatically becomes a Basecamp to-do
assigned to the right account manager.

**Live site:** https://onboarding.yourdigitalresource.com
**Backup URL (always works):** https://digital-resource-portal-kappa.vercel.app

---

## Who this README is for

You. The non-technical operator who runs the day-to-day. No coding required
for anything in here.

If something breaks or you want to add a feature beyond what's here, see the
**"Where to get help"** section at the bottom.

---

## Table of contents

1. [Day-to-day: onboarding a new client](#1-day-to-day-onboarding-a-new-client)
2. [Reviewing a submitted client](#2-reviewing-a-submitted-client)
3. [Handling sensitive credentials](#3-handling-sensitive-credentials)
4. [Adding / managing team members (AMs)](#4-adding--managing-team-members-ams)
5. [Editing services, sections, and questions (no code)](#5-editing-services-sections-and-questions-no-code)
6. [What happens when a client hits "Submit"](#6-what-happens-when-a-client-hits-submit)
7. [The accounts behind the portal](#7-the-accounts-behind-the-portal)
8. [Troubleshooting](#8-troubleshooting)
9. [Glossary](#9-glossary)
10. [Where to get help](#10-where-to-get-help)

---

## 1. Day-to-day: onboarding a new client

1. Sign in at **https://onboarding.yourdigitalresource.com/login**
2. Click **+ New client** (top-right of the dashboard)
3. Fill in:
   - **Client's name** — how they'll be addressed (e.g. "Jane Doe")
   - **Client's email** — where the welcome email lands; also their login identity
   - **Assigned account manager** — pick from the dropdown; defaults to you
   - **Industry hint** — type "dental" if they're a dental practice (this
     unlocks the dental campaigns section). Otherwise free-text (HVAC,
     roofing, etc.)
   - **Stretch Zone checkbox** — only check this if they're a Stretch Zone
     franchise (it unlocks the LoyalSnap service in their service-pick screen)
   - **Basecamp project URL** — *optional but recommended*: paste the URL of
     their **Admin to-do list** in Basecamp. The submission will auto-create
     a to-do there, assigned to the AM.
4. Click **Create client & generate magic link**
5. You land on the client's detail page. The **Persistent portal link** is
   the URL to share with the client — it works **forever until they submit**.
   They can leave and come back as many times as they want. Click **Copy**
   and send it via email/Slack/wherever, **or** click **Resend welcome email**
   to send our branded welcome email automatically (when this works depends
   on email-domain status — see [Section 7](#7-the-accounts-behind-the-portal)).

### Quick reference: what the client sees

- They click the link → they're signed in automatically
- They land on a friendly welcome screen with their name
- They pick which services they signed up for
- They fill out the CORE business questions (asked once, reused everywhere)
- They fill out the service-specific questions for each service they picked
- If they marked themselves as dental, they get the dental campaign questions too
- They can save and come back via the same link as many times as needed
- When ready, they hit **Submit onboarding** → done.

---

## 2. Reviewing a submitted client

1. From the admin dashboard, click any client row
2. The detail page shows:
   - **Status** (Not started / In progress / Complete)
   - **Persistent portal link** (still works for clients pre-submission)
   - **Basecamp project URL** (editable — you can paste it after the fact)
   - **Assigned AM** (editable — reassign anytime)
   - **Selected services** (the services they checked)
   - **Sensitive credentials** (logins they shared — see Section 3)
   - **Uploaded files** (logos, photos, business licenses, etc. — download links)
   - **Answers** — every question grouped by section, with their response

### Downloading uploaded files

Each file has a **Download** button. Download links are time-limited (signed
for 1 hour). If a link expires, refresh the page — new links get generated.

---

## 3. Handling sensitive credentials

Clients can share login info (website admin, hosting, GBP, etc.) right in the
portal. We treat these specially:

- **Encrypted at rest** in the database — no one can read them without our
  encryption key
- **Never included in the team email summary** — the email just says
  "🔒 Sensitive credentials available in the admin dashboard"
- **Never included in the Zapier/Basecamp webhook payload**
- **Permanently deletable** once your team has imported them into your
  password manager

### How to handle a credential

1. On the client detail page, scroll to **Sensitive credentials**
2. Click **Reveal** — the URL, username, and password appear with **Copy**
   buttons next to each
3. Copy them into your password manager (1Password, Bitwarden, etc.)
4. Click **Mark imported & delete** → confirm the dialog
5. The credential is permanently wiped from the database (with an audit log
   entry of who deleted it and when)

**Why this matters:** the longer credentials sit in the portal, the bigger
the risk if anyone's account is ever compromised. Delete as soon as you've
saved them safely.

---

## 4. Adding / managing team members (AMs)

The Team page is **owner-only** (you don't see it as an AM).

1. Sign in as an owner → click **Team** in the top-right of the admin header
2. Click **+ Add team member**
3. Fill in:
   - **Full name** (e.g. "Jane Smith")
   - **Email** (their Digital Resource email)
   - **Initials** (e.g. "JS" — used in the dashboard's AM column and the
     Basecamp webhook)
   - **Role:**
     - **Owner** — full access (can edit the question library + manage team)
     - **Account Manager** — can manage clients/submissions only (safer for
       most teammates)
   - **Temporary password** — leave blank and we'll auto-generate one
4. Click **Create team member**. The next screen shows the temp credentials
   to share with them. **Show this only to that person.** They sign in at
   `/login` and can change their password from their profile (TBD — see
   [Section 8](#8-troubleshooting) for password resets).

### Removing/changing an AM

- **Make Owner / Make AM** — toggle roles inline on the Team page
- **Reset password** — generates a fresh temp password to share
- We don't delete team accounts directly (would orphan their assigned
  clients). To retire someone, set their role to AM if they were Owner,
  reassign their clients, and ignore the account. Or contact your developer
  to fully remove them.

### Permissions cheat-sheet

| Action | Owner | AM | Client |
|---|---|---|---|
| See all clients | ✅ | ✅ | only themselves |
| Create clients, send portal links | ✅ | ✅ | — |
| View submissions, reveal credentials, download files | ✅ | ✅ | — |
| Edit the question library (services/sections/questions) | ✅ | ❌ | — |
| Add or remove team members | ✅ | ❌ | — |
| Permanently delete services/questions/clients | ✅ | ❌ | — |

---

## 5. Editing services, sections, and questions (no code)

If your onboarding process changes — new service, renamed question, new
question added — you do it in the **Editor**, no code required.

1. Sign in as Owner → click **Editor** in the header
2. Three areas:
   - **Services** — the 12 starter services (LSA, DRLM, Email, Web, etc.)
     plus any you've added
   - **Standalone sections** — CORE business questions + conditional blocks
     like Dental campaigns
   - **Totals** — at-a-glance counts

### Adding a new service

1. Editor → **Services** → **+ New service**
2. Give it a name, a friendly description, and a sort order (lower = appears
   higher in the client's pick list)
3. Save → you land on the new service's page → **+ Add section** to start
   building its questions

### Adding a question to an existing section

1. Editor → **Services** → click any service → click any section under it
2. **+ Add question**
3. Fill in:
   - **Label** — what the client reads (e.g. "What's your dream campaign goal?")
   - **Question type** — Text, Textarea, Email, Phone, URL, Date, Dropdown,
     Checkboxes, Radio buttons, Single checkbox, Address, Weekly schedule,
     Credential (URL+UN+PW), File upload, or Repeatable group
   - For dropdown/radio/checkboxes: add the choices (label + stored value)
   - **Required** — check if the client must answer
   - **Sensitive** — check if it's a credential we should encrypt + hide from
     emails
4. Save → the change is **live immediately** for any client filling out their
   onboarding. No deploy needed.

### Disabling vs deleting

Almost always: use **Disable**. It hides the thing from clients but preserves
all the data already collected. **Delete** is permanent and cascades through
client answers — only use it when you really want it gone forever.

### Conditional sections (advanced)

A section can be "conditional" — only shown when a specific question has a
specific answer. The dental campaign block is an example: it has
`conditional_on = is-dental=yes`, meaning it appears only when the client
answers "Yes" to "Is your business dental?" in CORE.

To create a new conditional section, set the **Conditional rule** to a string
like `question-slug=value`. The question-slug must match an existing
question's slug exactly.

---

## 6. What happens when a client hits "Submit"

Three things, all automatic:

1. **Status flips to Complete** — visible in the admin dashboard
2. **Summary email sent** to (a) the assigned AM and (b) the shared team
   inbox configured in our settings. The email shows every answer grouped by
   section, with credentials masked.
3. **Zapier webhook fires** with the full submission as JSON. Our Zap reads
   it, finds the AM in Basecamp by email, and creates a **to-do in the right
   project's Admin list, assigned to the AM**, with the client name and a
   link back to the admin dashboard.

After submission, the persistent portal link no longer signs the client in —
it shows them a "We've got everything, thanks!" page instead.

---

## 7. The accounts behind the portal

There are five external accounts powering this:

| Service | What it does | Login |
|---|---|---|
| **Supabase** | Database + file storage + magic-link login system | supabase.com |
| **Vercel** | Hosts the live website | vercel.com |
| **Resend** | Sends emails (welcome links, submission summaries) | resend.com |
| **Zapier** | Catches submission webhooks and creates Basecamp to-dos | zapier.com |
| **GoDaddy** | DNS for `yourdigitalresource.com` (where `onboarding.` lives) | godaddy.com (web team) |

You generally won't touch these day-to-day. The most likely things:

- **Supabase → SQL Editor**: where we run database migrations (rare —
  developer-led)
- **Vercel → Environment Variables**: if a key ever changes (e.g. you rotate
  the Resend key), it gets pasted here, then redeployed
- **Resend → Domains**: confirms `portal.yourdigitalresource.com` is verified
  (one-time setup, then leave alone)
- **Zapier → Zaps**: the "Send onboarding to Basecamp" Zap is on; you can
  pause/edit it here if needed

### Domains in play

- **`onboarding.yourdigitalresource.com`** — the live portal (CNAME → Vercel)
- **`portal.yourdigitalresource.com`** — email-sending subdomain (Resend's
  DNS records live here; you don't visit this in a browser)

---

## 8. Troubleshooting

### "A client says the portal link doesn't work"
- Open the client's detail page → check the **Persistent portal link** is
  showing
- If they're hitting "We've got everything" → they already submitted. Confirm
  in admin (status will say Complete). If they need to add something, contact
  your developer.
- If they get a generic error → click **Regenerate**… wait, you don't need
  to. Persistent portal links don't expire pre-submission. Have them try a
  different browser or incognito (their browser may have cached a stale
  cookie).

### "An AM didn't get the submission email"
- Check the **assigned AM** on the client's detail page — was it actually
  assigned to them?
- Check the AM's spam folder. The email is from
  `onboarding@portal.yourdigitalresource.com`.
- If neither helps, the email may have been suppressed by Resend
  (resend.com → Logs) — usually a hard bounce on the recipient address.

### "An AM can't log in"
- Confirm they're using the email + temp password you shared at creation
- If they lost it: Team page → find them → **Reset password** → share the new
  temp password
- If they say the page won't load → confirm they're at
  `https://onboarding.yourdigitalresource.com/login` (not localhost, not the
  old kappa URL)

### "The Basecamp to-do didn't appear"
- Check the client's detail page → is the **Basecamp project URL** set, and
  is it the to-do *list* URL (with `/buckets/.../todolists/...`), not the
  project URL?
- In Zapier (zapier.com → Zaps) → open the "Send onboarding to Basecamp"
  Zap → **History**. Each submission shows up here. If the to-do step failed,
  the history shows why.
- If the AM email isn't a Basecamp member, the "Find Person" step skips the
  assignee but still creates the to-do (it just won't be assigned).

### "A client revealed a credential — can I undo the delete?"
- No. By design, **Mark imported & delete** wipes the value irretrievably.
  The audit log (Supabase → `credential_deletions` table) records when it
  was deleted and by whom, but the value is gone. Ask the client to re-share
  via the portal if needed.

### "I accidentally deleted a service / section / question"
- The data is gone. There's no undo. Recreate it via the Editor. (This is why
  **Disable** is recommended over Delete.)

### "I need to roll back a deploy / restore data"
- Vercel keeps every deployment for 30 days. vercel.com → project → Deployments
  → pick a previous one → **Promote to Production**. Brings the live site
  back to that build.
- Supabase has Point-in-Time Recovery on paid plans. The free tier has daily
  backups (~7 day retention). Contact your developer for a restore.

---

## 9. Glossary

- **AM (Account Manager)** — a team member who manages clients but can't
  edit the question library
- **CORE** — the seven business sections every client fills out, regardless
  of which services they bought
- **Magic link** — a one-time URL that signs someone in. Our **persistent
  portal link** is built on top of this concept but lasts until the client
  submits, not just one click.
- **CNAME / TXT / MX** — types of DNS records. CNAME points one domain at
  another; TXT carries text data (like email auth keys); MX tells the
  internet where to deliver mail.
- **DKIM / SPF / DMARC** — three layers of email authentication that prove
  emails really come from your domain. We use Resend's DKIM + SPF; your
  existing DMARC policy on the root domain is satisfied because Resend's
  signatures align to `portal.yourdigitalresource.com`.
- **Webhook** — a URL that one app POSTs data to when something happens. Our
  portal POSTs to Zapier on submit.
- **Slug** — a URL-safe, machine-readable name (lowercase, dashes only). Each
  question, section, and service has one. Used internally for matching, not
  shown to clients.

---

## 10. Where to get help

- **Question about the live site:** check this README first, then the
  Troubleshooting section
- **Something's broken and you need code changes:** contact your developer
  (the person who built/maintains this). They'll have access to the GitHub
  repo, the Vercel project, and the Supabase database.
- **Account-specific issues (billing, paid tiers, etc.):**
  - Supabase: supabase.com support
  - Vercel: vercel.com support
  - Resend: resend.com support
  - Zapier: zapier.com support
  - GoDaddy: your web team

### Where things live (for your developer)

- **Code:** project folder at `~/Desktop/digital-resource-portal/` on the
  owner's Mac. The source of truth is whatever's deployed on Vercel.
- **Database migrations:** `supabase/migrations/*.sql` in the project. Each
  migration is run once in the Supabase SQL Editor.
- **Environment variables:** `.env.local` on the dev machine + Vercel
  Settings → Environment Variables for production.
- **Encryption key:** `CREDENTIAL_ENCRYPTION_KEY` env var. **Never change
  it** — if it changes, every existing encrypted credential becomes
  unreadable.
