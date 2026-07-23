# TrackVerse

Automatic application tracker for internships, hackathons, and fellowships —
plus a unified calendar that pulls deadlines from your applications AND
academic dates (exams, paper submissions) detected from your Gmail.

This zip contains **working code for Phase 1 and Phase 2 of the PRD**, plus
the calendar/academic-tracking feature layered on top. Later phases (Market
Fit Intelligence, Discovery Agent, RAG Interview Prep) exist only as
commented database schema — building their actual logic on zero real data
would produce hallucinated, untrustworthy output, so they are intentionally
not implemented here. The developer/admin dashboard from the PRD is also
deliberately not built yet, per explicit request — coming later.

---

## Structure

```
trackverse/
├── backend/           FastAPI + SQLite, all API routes
│   ├── main.py         entrypoint
│   ├── models.py        database schema (incl. Phase 5/8 scaffold tables)
│   ├── routers/          applications.py, calendar.py, gmail.py
│   ├── services/          classifier.py, matcher.py
│   ├── mock_inbox.json    sample emails for testing Gmail sync without OAuth
│   └── requirements.txt
├── frontend-react/     React + TypeScript + Vite — the primary frontend
│   ├── src/
│   │   ├── pages/          Login.tsx, Dashboard.tsx, Calendar.tsx
│   │   ├── components/      Sidebar, StatsGrid, ApplicationTable, CalendarGrid,
│   │   │                     AddApplicationModal, CustomCursor, Layout,
│   │   │                     ProtectedRoute
│   │   ├── hooks/            useAuth, useApplications, useCalendarEvents,
│   │   │                     useCursor, useToast
│   │   ├── api.ts             typed fetch client
│   │   ├── types.ts            shared TypeScript types
│   │   └── theme.css            full palette + component styles
│   └── public/
│       └── trackverse-extension.zip   bundled for the in-app download link
├── frontend/            Original plain HTML/CSS/JS version — kept for
│                          reference, no longer the primary frontend
├── extension/            Chrome MV3 extension (source)
│   ├── manifest.json
│   ├── background.js      service worker
│   ├── content.js          capture logic — all 6 known bugs fixed
│   ├── popup.html/js
│   └── options.html/js     configurable backend URL
└── docs/
    └── PRD_SUMMARY.md
```

There is also a **standalone `TrackVerse_Extension.zip`** delivered alongside
this project zip — see "Extension install fix" below for why that matters.

---

## What changed in this version

**1. React + TypeScript frontend** — `frontend-react/` replaces the plain
HTML/JS dashboard as the primary frontend. Built with Vite, fully typed
against the backend schema. Running `npm run build` catches real bugs at
compile time — it caught a genuine bug in the original vanilla-JS modal
that silently sent incomplete data to the backend (see below).

**2. Calendar weekday labels fixed** — the month grid now has an explicit,
high-contrast weekday header row (Sun–Sat, weekends colour-flagged) directly
above the date grid, styled as its own pill row rather than small muted text
that was easy to miss.

**3. Login page added** — `/login` is the entry point. "Sign in with Google"
connects Gmail so status tracking and academic date detection can run. Real
Google OAuth needs a Google Cloud project that can't ship pre-configured in
a zip, so this currently calls a demo-connect endpoint — the full pipeline
(status sync, academic detection) is testable end to end without any setup.
Session state is read from the real backend (`/api/gmail/status`), not just
`localStorage`, so refreshing the page doesn't lose your session. Swap the
demo call for a redirect to real OAuth once you have Google credentials —
see `backend/routers/gmail.py`.

**4. Extension install fix** — the original combined zip nested the
extension inside `trackverse/extension/`. If you pointed Chrome's "Load
unpacked" at the top-level extracted folder instead of that subfolder,
`manifest.json` wouldn't be found and the load would fail. The extension is
now also shipped as its own standalone zip with `manifest.json` at the root,
removing that ambiguity entirely.

**5. Real bug caught during the React rewrite** — the original "Manual add"
modal only collected a `name` field and never sent `organization`, which the
backend requires. Nobody would have seen this until they actually tried
manually adding an application — the extension's auto-capture always sent
both fields, so this path was untested. TypeScript's compiler refused to
build until it was fixed. This is worth knowing even if you don't use the
React frontend: the same bug exists in `frontend/index.html`'s vanilla JS
version, uncorrected.

---

## Setup — backend

```bash
cd trackverse
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

Runs from the **project root**, not from inside `backend/` — the code uses
relative imports. API docs live at `http://127.0.0.1:8000/docs`.

Optional: copy `backend/.env.example` to `backend/.env` and add an
`ANTHROPIC_API_KEY` to enable Claude-based classification for ambiguous
emails. Without it, the classifier runs on regex only, which handles most
clearly-worded emails fine.

---

## Setup — frontend (React)

```bash
cd trackverse/frontend-react
npm install
npm run dev
```

Visit `http://127.0.0.1:5173`. You'll land on `/login` — click "Sign in with
Google" to connect the demo Gmail account and reach the dashboard.

To build for production: `npm run build` outputs to `frontend-react/dist/`.

---

## Setup — extension

**Use the standalone `TrackVerse_Extension.zip`**, not the `extension/`
folder inside the main project zip, to avoid the folder-nesting issue
described above.

1. Unzip `TrackVerse_Extension.zip` — confirm `manifest.json` is directly
   inside the extracted folder, not nested further
2. Go to `chrome://extensions`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked**, select the extracted folder
5. Visit LinkedIn Jobs, Unstop, Devfolio, Internshala, or Dare2Compete and
   apply to something — check the console for `TrackVerse: capturing...`
6. If your backend is not on `127.0.0.1:8000`, open the extension's
   **Settings** (via the popup) and set the correct URL

If it still fails to load, check `chrome://extensions` for the specific
error Chrome reports — "Manifest file is missing or unreadable" means
you're pointing at the wrong folder; anything else is a genuinely new issue
worth reporting.

---

## Testing Gmail sync without real Gmail OAuth

Real Gmail OAuth needs a Google Cloud project and consent screen that can't
be pre-packaged in a zip. Instead:

1. Log in via the React app's "Sign in with Google" button (or
   `POST http://127.0.0.1:8000/api/gmail/connect-demo` directly)
2. Click **"Sync Gmail"** on the dashboard, or **"Sync academic dates"** on
   the calendar page — this runs the classifier over
   `backend/mock_inbox.json`, which includes both application status emails
   and academic emails (exam schedule, assignment deadline, term paper)
3. Watch application statuses update and new calendar events appear

To go live with real Gmail: replace `_load_mock_emails()` in
`backend/routers/gmail.py` with an actual Gmail API call, and swap the
`login()` function in `frontend-react/src/hooks/useAuth.tsx` to redirect to
a real `/api/auth/gmail/start` OAuth flow. The classifier and matcher don't
change — they don't know or care where the email text came from.

---

## What's real vs scaffolded — read this before presenting

| Feature | Status |
|---|---|
| Extension auto-capture (3-layer detection) | **Real, working** |
| All 6 known Phase 1 bugs | **Fixed in this code** |
| Backend CRUD for applications | **Real, working** |
| Email classification (regex + optional Claude) | **Real, working** |
| Gmail → status update matching | **Real, working** (on mock inbox; swap in real OAuth to go live) |
| Academic date detection from email | **Real, working** (same classifier, new pattern set) |
| Unified calendar (deadlines + academic dates) | **Real, working**, weekday labels fixed |
| React + TypeScript frontend | **Real, working** — verified with `npm run build`, zero type errors |
| Login / Gmail connect flow | **Real, working** in demo mode — real OAuth needs your Google credentials |
| Custom cursor + palette | **Real, working** |
| Developer / admin dashboard | **Not built** — explicitly deferred, coming later |
| Market Fit Intelligence (Phase 5) | **Schema only** — gated behind 200+ users in the PRD, not built |
| Discovery Agent (Phase 7) | **Not present** — gated behind Phase 5 completion |
| RAG Interview Prep (Phase 8) | **Schema only** — gated behind 500+ interview reports, not built |
| PostgreSQL / multi-user / Supabase Auth (Phase 3) | **Not present** — this zip runs on SQLite, single-user, exactly matching where Phase 1-2 actually sit in the roadmap |

If you demo this, demo what's in this table as "real." Claiming the gated
phases are built will not survive a single follow-up question.

