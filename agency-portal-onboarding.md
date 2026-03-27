# Agency Client Onboarding Portal
## Full Product Design & Build Blueprint

---

## 1. Executive Summary

**Core Problem:** Marketing agencies lose hours per client onboarding through scattered emails, repeated follow-ups, and manual data entry into project tools. Clients are confused about what to submit, when, and how. Account Managers lack a single source of truth.

**Solution:** A branded client portal where new clients complete a structured, step-by-step onboarding flow — submitting business info, goals, credentials, and files — while internal automations push that data into Basecamp, Google Drive, and Slack automatically.

**Outcome:** Clients onboard in under 30 minutes. Account Managers spend zero time chasing info. Projects start faster. Everyone knows what's happening.

---

## 2. Client Onboarding Flow

### Pre-Portal (Triggered by Agency)
1. Account Manager marks a new client as "Active" in the portal backend
2. System auto-generates a unique portal link for that client
3. Welcome email is sent to client with their login link and a "what to expect" summary

### Step-by-Step Client Journey

```
[Welcome Email] → [Magic Link / Login] → [Welcome Screen]
       ↓
[Step 1: Business Info]
       ↓
[Step 2: Brand Assets]
       ↓
[Step 3: Goals & Strategy]
       ↓
[Step 4: Access Credentials]
       ↓
[Step 5: File Uploads]
       ↓
[Review & Submit]
       ↓
[Confirmation Screen]
```

#### Step 1 — Business Info
- Company name, website, industry
- Primary contact name, email, phone
- Business address
- Year founded, team size
- Notes / anything else we should know

#### Step 2 — Brand Assets
- Logo upload (PNG, SVG, AI)
- Brand colors (hex codes or upload brand guide)
- Fonts used
- Brand voice description (dropdown + freetext)
- Existing brand guidelines upload (PDF)
- Examples of brands you like / dislike

#### Step 3 — Goals & Strategy
- Primary goal (dropdown: Lead Gen, Brand Awareness, Sales, Retention, Other)
- Secondary goals (multi-select)
- Target audience description
- Key competitors
- Current biggest challenge (freetext)
- Success metrics / KPIs they care about
- Timeline expectations

#### Step 4 — Access Credentials
- List of platforms (e.g. Google Ads, Facebook, Website CMS, Analytics, etc.)
- For each: username, password or "invite sent", notes
- Warning message shown: "Your credentials are encrypted and only accessible to your account team."
- Option to say "I'll send this separately" per platform

#### Step 5 — File Uploads
- Any additional files (contracts, prior reports, brand assets, etc.)
- Drag-and-drop upload zone
- Label each file (dropdown: Brand Asset, Report, Contract, Reference, Other)

#### Review & Submit
- Full read-only summary of everything entered
- Edit buttons per section
- Single "Submit Onboarding" CTA button
- Checkbox: "I confirm this information is accurate"

#### Confirmation Screen
- "You're all set!" message
- Summary of what happens next (timeline, who will reach out)
- Link to view their portal dashboard anytime

---

## 3. Internal Workflow (After Submission)

### Immediate (Automated)
1. Slack notification sent to #onboarding channel: "New client onboarded: [Client Name] — submitted by [Contact Name]"
2. Google Drive folder created: `/Clients/[Client Name]/Onboarding/`
   - Subfolders: Brand Assets, Credentials (restricted), Reports, Files
   - All uploaded files moved into correct subfolder automatically
3. Basecamp project created from template: "[Client Name] — Onboarding"
   - To-do list pre-populated with standard setup tasks
   - Client onboarding data pasted into a Basecamp Message for reference
4. Client status updated to "Submitted" in portal backend

### Account Manager Tasks (Manual, but now easy)
- Opens Slack notification → clicks link to portal submission
- Reviews all submitted data in one place
- Moves credential access from portal to secure password manager (e.g. 1Password)
- Completes Basecamp setup tasks (assign team members, set deadlines)
- Sends welcome/kickoff message to client

### Ongoing Portal Use
- Client can log back in to update info or upload more files
- Account Manager can leave notes visible to client
- Status bar shows client where they are: Submitted → In Review → Active

---

## 4. Data Model

### Table: Clients
| Field | Type | Notes |
|---|---|---|
| id | UUID | Primary key |
| company_name | Text | |
| website | URL | |
| industry | Text | |
| primary_contact_name | Text | |
| primary_contact_email | Email | Used for login |
| primary_contact_phone | Text | |
| address | Text | |
| year_founded | Number | |
| team_size | Select | 1-10, 11-50, 51-200, 200+ |
| assigned_account_manager | Relation → Users | |
| status | Select | Invited, In Progress, Submitted, In Review, Active |
| portal_link_token | Text | Unique magic link token |
| created_at | DateTime | |
| submitted_at | DateTime | |
| drive_folder_url | URL | Auto-filled after submission |
| basecamp_project_url | URL | Auto-filled after setup |

---

### Table: Brand Info
| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| client_id | Relation → Clients | |
| logo_file_id | Relation → Files | |
| brand_colors | JSON | Array of hex codes |
| fonts | Text | |
| brand_voice | Select | Professional, Playful, Bold, Minimal, Other |
| brand_voice_notes | Long Text | |
| guidelines_file_id | Relation → Files | |
| brands_like | Text | |
| brands_dislike | Text | |

---

### Table: Goals
| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| client_id | Relation → Clients | |
| primary_goal | Select | Lead Gen, Brand Awareness, Sales, Retention, Other |
| secondary_goals | Multi-Select | |
| target_audience | Long Text | |
| competitors | Text | |
| biggest_challenge | Long Text | |
| success_metrics | Text | |
| timeline | Text | |

---

### Table: Credentials
| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| client_id | Relation → Clients | |
| platform_name | Text | e.g. Google Ads, Facebook |
| username | Text | Encrypted |
| password | Text | Encrypted at rest |
| access_method | Select | Credentials, Invite Sent, Sending Separately |
| notes | Text | |
| verified | Boolean | AM marks when confirmed |

---

### Table: Files
| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| client_id | Relation → Clients | |
| filename | Text | |
| file_url | URL | Cloud storage URL |
| file_type | Select | Brand Asset, Report, Contract, Reference, Other |
| drive_url | URL | Auto-filled after Drive sync |
| uploaded_at | DateTime | |
| uploaded_by | Select | Client, Internal |

---

### Table: Users (Internal)
| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| name | Text | |
| email | Email | |
| role | Select | Account Manager, Admin, Viewer |

---

### Table: Onboarding Progress
| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| client_id | Relation → Clients | |
| step_1_complete | Boolean | Business Info |
| step_2_complete | Boolean | Brand Assets |
| step_3_complete | Boolean | Goals |
| step_4_complete | Boolean | Credentials |
| step_5_complete | Boolean | Files |
| last_active_at | DateTime | |
| completion_percent | Computed | Auto-calculated |

---

## 5. UI Structure

### Client-Facing Screens

#### Screen 1: Magic Link / Login
- Agency logo + welcome message
- Email input → sends magic link (no password needed)
- OR: direct magic link from email bypasses this screen

#### Screen 2: Welcome / Dashboard
- "Welcome, [Name]!" header
- Progress bar (Steps 1–5 + Review)
- Status of each step (Not Started / In Progress / Complete)
- "Continue Where You Left Off" CTA
- Contact info for their account manager

#### Screen 3–7: Onboarding Step Pages (one per step)
- Step title + short description of what's needed and why
- Clean form with grouped fields
- Auto-save on blur (every field saves as typed)
- "Save & Continue" button
- "Back" button
- Progress indicator at top

#### Screen 8: Review & Submit
- Accordion sections, one per step
- Each section shows submitted data in read-only format
- "Edit" button per section
- Submit CTA + confirmation checkbox
- Estimated time: "Takes about 2 minutes to review"

#### Screen 9: Confirmation
- Success illustration or checkmark
- "What happens next" timeline (3 bullet points)
- "View your portal" link

#### Screen 10: Portal Home (Post-Submission)
- Status badge: Submitted / In Review / Active
- Submitted info summary (read-only)
- Upload additional files
- Notes from account manager
- Contact your AM button

---

### Internal-Facing Screens (Account Manager View)

#### Screen A: AM Dashboard
- List of all clients with status badges
- Filter by status
- Quick stats: X submitted this week, X in review, X active
- Click any client → opens their submission view

#### Screen B: Client Submission Detail
- Full view of everything the client submitted
- Credential section with reveal/copy buttons
- Files list with download links + Drive links
- Internal notes field
- Status updater dropdown
- "Create Basecamp Project" button (one-click)
- "Open Drive Folder" button

#### Screen C: Client Management
- Edit client details
- Resend portal invite
- View activity log (when they logged in, what they changed)

---

## 6. Workflow Logic

### When a Client Saves Any Field
- Auto-save to database immediately
- Update `last_active_at` timestamp
- Recalculate `completion_percent`
- No action to integrations yet

### When a Client Completes a Step
- Mark that step as complete in Onboarding Progress table
- Update progress bar in real-time
- If all 5 steps complete: show "Ready to Review" prompt

### When a Client Submits (Review & Submit)
**Trigger:** Client clicks "Submit Onboarding" and confirms

**Automation chain:**
1. Set `submitted_at` timestamp; set status = "Submitted"
2. Send confirmation email to client
3. Send Slack message to #onboarding:
   ```
   ✅ New Onboarding Submitted
   Client: [Company Name]
   Contact: [Name] | [Email]
   AM: [Account Manager Name]
   View submission: [Portal Link]
   ```
4. Create Google Drive folder structure:
   - `/Clients/[Company Name]/Onboarding/Brand Assets/`
   - `/Clients/[Company Name]/Onboarding/Reports/`
   - `/Clients/[Company Name]/Onboarding/Credentials/` (restricted)
   - `/Clients/[Company Name]/Onboarding/Other Files/`
5. Copy uploaded files to correct Drive subfolders
6. Update each file record with `drive_url`
7. Create Basecamp project from template (or flag for AM to do manually)
8. Notify AM via email: "Review [Client Name]'s onboarding submission"

### When Files Are Uploaded
- Store in cloud storage (S3 or Supabase Storage)
- Create File record in database
- If client is already submitted: sync to Drive immediately + notify AM
- If not yet submitted: sync to Drive as part of submission trigger

### When AM Updates Status
- "In Review" → no client notification
- "Active" → send client email: "Your onboarding is complete! Here's what to expect..."
- Log status change in activity log

---

## 7. MVP Feature Set

These are the only things you need to launch:

- [ ] Client magic-link login
- [ ] 5-step onboarding form with auto-save
- [ ] File upload (brand assets + general files)
- [ ] Credentials section (encrypted)
- [ ] Review & Submit screen
- [ ] Confirmation email to client
- [ ] Slack notification on submission
- [ ] Google Drive folder creation + file sync
- [ ] Internal AM dashboard (list + detail view)
- [ ] Basic status management (Invited, Submitted, Active)

**Explicitly NOT in MVP:**
- Basecamp auto-project creation (AM does this manually from data)
- Client portal post-submission updates
- GoHighLevel integration
- Multi-language support
- Client-to-AM messaging

---

## 8. Future Features (Post-MVP)

- **Basecamp auto-project creation** with pre-filled to-do lists
- **GoHighLevel sync** — push client data to CRM on submission
- **Client portal messaging** — client and AM exchange notes in-portal
- **E-signature** for contracts/SOWs
- **Onboarding templates** — different flows per service type (SEO, Paid, Social)
- **Progress reminders** — auto-email if client hasn't completed in 3 days
- **Team visibility dashboard** — everyone sees all active onboardings
- **Client health score** — track how complete/responsive each client is
- **Video walkthroughs** — embed Loom videos inside each step
- **White-label** — custom domain + brand per agency sub-brand

---

## 9. Recommended Build Stack

### Option A: No-Code (Recommended for Non-Technical Teams)

| Layer | Tool | Why |
|---|---|---|
| Portal UI + Forms | **Softr** or **Glide** | Connects to Airtable, looks polished, no coding |
| Database | **Airtable** | Visual, easy to manage, great for non-technical |
| File Storage | **Google Drive** (via Make) | You already use it |
| Automations | **Make (Integromat)** | Best for multi-step flows: form → Drive → Slack → Basecamp |
| Email | **Brevo (Sendinblue)** | Free tier, great transactional email |
| Login / Auth | **Softr built-in** or **MagicLink via Make** | Simple, no passwords |
| Credentials Encryption | Store in Airtable with field-level permissions | Not perfect but practical for MVP |

**Total monthly cost estimate:** $50–$150/month
**Time to build:** 2–4 weeks with focused effort
**Maintainability:** Very high — anyone can update fields or flows

---

### Option B: Low-Code (More Power, Slight Learning Curve)

| Layer | Tool | Why |
|---|---|---|
| Portal UI | **Webflow** (frontend) + **Wized** (logic layer) | Fully custom look, real interactions |
| Database + Auth | **Supabase** | Free tier, Postgres, built-in auth, file storage |
| File Storage | **Supabase Storage** or **Cloudflare R2** | Cheap, fast, secure |
| Automations | **Make** or **n8n** (self-hosted) | n8n is free if self-hosted |
| Email | **Resend** or **Postmark** | Developer-friendly transactional email |
| Credentials | **Supabase** with row-level security + encryption | Proper security |

**Total monthly cost estimate:** $20–$80/month
**Time to build:** 4–8 weeks
**Maintainability:** Medium — needs someone comfortable with Supabase and Make/n8n

---

### Recommendation for Your Situation

**Go with Option A (Airtable + Softr + Make).**

You are non-technical. You need something you can maintain yourself. Airtable is a spreadsheet you can actually understand. Softr turns it into a real portal with almost no code. Make handles all the automations visually. This stack will get you to launch faster and you will not be dependent on a developer to make changes.

---

## 10. Integration Plan

### Google Drive Integration
- **Tool:** Make (Integromat)
- **Trigger:** Onboarding form submitted
- **Actions:**
  1. Make calls Google Drive API: creates folder `/Clients/[Name]/Onboarding/`
  2. Creates subfolders (Brand Assets, Reports, Credentials, Other)
  3. For each uploaded file: copies from Airtable attachment URL → uploads to correct Drive subfolder
  4. Writes Drive folder URL back to Airtable Client record
- **Credentials subfolder:** Set folder sharing to "Restricted — only specific people" via Drive API

---

### Slack Integration
- **Tool:** Make
- **Trigger:** Client status changes to "Submitted"
- **Actions:**
  1. Make sends message to #onboarding Slack channel using Slack API
  2. Message includes: client name, contact, AM, link to portal record
  3. Optional: tag the assigned AM's Slack handle
- **Setup time:** 30 minutes in Make once Slack is connected

---

### Basecamp Integration
- **Tool:** Make
- **Trigger:** AM clicks "Create Basecamp Project" in portal OR auto-triggered on submission
- **Actions (MVP — Manual trigger by AM):**
  1. Make calls Basecamp API: creates project from template
  2. Pastes onboarding summary as a Message in Basecamp
  3. Creates standard to-do list (Account Setup, Creative Brief, Kickoff Call, etc.)
  4. Writes Basecamp project URL back to Airtable Client record
- **Note:** Basecamp API requires a Basecamp account with API access. Make has a native Basecamp module.

---

### GoHighLevel (Future)
- **Tool:** Make or GHL Webhook
- **Trigger:** Onboarding submitted
- **Actions:**
  1. Create/update Contact in GHL with client info
  2. Add to a pipeline stage "Onboarding Complete"
  3. Trigger any GHL automations (nurture sequences, tasks)
- **Note:** GHL has a REST API and webhooks. Straightforward Make integration when ready.

---

## 11. Step-by-Step Build Plan

This is the exact order to build. Do not skip steps.

### Phase 1: Foundation (Week 1)

**Step 1 — Set up Airtable base**
- Create the tables listed in Section 4 (Clients, Brand Info, Goals, Credentials, Files, Users, Onboarding Progress)
- Add all fields
- Create one test client record manually

**Step 2 — Set up Softr (or Glide)**
- Connect Softr to your Airtable base
- Create a new "Portal" app
- Set up client login using Airtable email field (Softr handles magic link auth)

**Step 3 — Build the onboarding form steps in Softr**
- Create one page per step (5 pages)
- Map each form field to its Airtable field
- Enable auto-save (Softr supports this natively)
- Add progress bar component at top of each page

**Step 4 — Build the Review & Submit page**
- Pull data from all 5 Airtable tables and display read-only
- Add "Submit" button that updates client status to "Submitted"

**Step 5 — Build confirmation screen**
- Simple static page with dynamic client name
- Show "What Happens Next" content

---

### Phase 2: Internal View (Week 2)

**Step 6 — Build AM Dashboard in Softr (internal view)**
- New Softr app or separate section (Softr supports user roles)
- List view of all clients with status badges
- Click-through to client detail page

**Step 7 — Build Client Detail page (internal)**
- Show all submitted data
- Show files with download links
- Status update dropdown
- Notes field (internal only)

---

### Phase 3: Automations (Week 2–3)

**Step 8 — Set up Make account**
- Connect: Airtable, Google Drive, Slack, Gmail/Brevo
- Test each connection with dummy data

**Step 9 — Build "On Submission" Make scenario**
Trigger: Airtable record status changes to "Submitted"
Actions (build and test one at a time):
1. Send confirmation email to client
2. Send Slack message to #onboarding
3. Create Google Drive folder structure
4. Copy files to Drive subfolders

**Step 10 — Build Basecamp scenario (optional for MVP)**
- Trigger: AM clicks button or status changes to "In Review"
- Action: Create Basecamp project, paste summary

**Step 11 — Build "Client Activated" email**
- Trigger: Status changes to "Active"
- Action: Send client a welcome email with kickoff details

---

### Phase 4: Polish & Test (Week 3–4)

**Step 12 — Internal test run**
- Have an AM play the role of a client and complete the full flow
- Check all automations fire correctly
- Check Drive folder structure is correct
- Spot check Slack messages

**Step 13 — Fix everything that broke**
- (Something will break. That's normal.)

**Step 14 — Soft launch with one real client**
- Pick a new client starting onboarding
- Walk them through it live on a call if needed
- Gather feedback

**Step 15 — Iterate**
- Fix friction points
- Add any missing fields
- Improve email copy

---

## 12. Risks & Pitfalls

| Risk | Impact | Mitigation |
|---|---|---|
| Clients abandon mid-flow | High | Auto-save everything. Add "Save & Exit" at each step. Send reminder email after 48 hours of inactivity. |
| Credentials stored insecurely | High | Use Airtable field-level permissions. Restrict Credentials table to AM role only. Long-term: move to 1Password or Bitwarden. Never store credentials in plain text emails. |
| Drive file sync fails silently | Medium | Add error handling in Make. Send AM a Slack alert if Drive sync fails. |
| Softr/Airtable get expensive at scale | Medium | Monitor record counts. Airtable free tier = 1,000 records. Pro = $20/month. Budget for it early. |
| AM doesn't adopt it | High | Make it easier than email FROM DAY ONE. Pre-populate Basecamp. Show them the time they save. Run first 3 clients through it together. |
| Clients confused by the portal | Medium | Keep each step short (max 8 fields). Write help text on every field. Add a "Need help? Email us" link on every page. |
| Make automation breaks after tool updates | Low | Document every scenario. Test weekly. Make sends failure alerts via email. |
| Scope creep during build | High | Build ONLY the MVP list. Lock it. Ship it. Add features after real users give feedback. |

---

## Summary Checklist

- [x] Core problem defined
- [x] Full client onboarding flow (9 screens)
- [x] Internal workflow documented
- [x] Data model with 7 tables and all fields
- [x] UI structure (10 client screens + 3 internal screens)
- [x] Workflow logic for all key triggers
- [x] MVP feature set defined
- [x] Future features listed
- [x] Build stack recommended (no-code + low-code options)
- [x] Integration plan for Basecamp, Drive, Slack, GHL
- [x] 15-step build plan (non-technical friendly)
- [x] 8 risks identified with mitigations
