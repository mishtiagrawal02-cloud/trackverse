# TrackVerse — PRD Summary (for this build)

Full PRD (v5, all 8 phases) was covered separately in this conversation.
This file summarises only what applies to the code in this zip.

## What's implemented here

**Phase 1 — Extension auto-capture**
- 3-layer detection: confirmation-page text match (primary) → click trigger
  (fallback) → all 6 known bugs from the PRD fixed at the source
- Platform-specific parsers: LinkedIn, Unstop, Devfolio, Internshala,
  generic fallback for others
- Deduplication, bad-capture filtering, auto-categorisation by keyword

**Phase 2 — Gmail status tracking**
- Two-stage classifier: regex pre-screen (free, instant) → Claude API
  fallback only for ambiguous emails (optional, needs ANTHROPIC_API_KEY)
- Fuzzy org-name matching (difflib) links emails to the right Application
- Runs against `mock_inbox.json` out of the box — swap in real Gmail OAuth
  when ready (see `backend/routers/gmail.py` for exactly where)

**New: Unified Calendar**
- Not originally in the PRD — added per your request
- Same classifier that reads status emails also detects academic dates
  (exam schedules, assignment/paper deadlines) using a second pattern set
- Application deadlines (captured by the extension) and academic dates
  (detected from Gmail) live in the same `CalendarEvent` table, rendered
  on one month-view calendar with colour-coded event types

## What's explicitly NOT implemented (by design)

Per the PRD's own gating rules — these phases require real user data
volume to function honestly, and building them on zero data would produce
output that looks real but isn't:

- **Phase 5 — Market Fit Intelligence**: gated behind 200+ active users
- **Phase 7 — Discovery Agent**: gated behind Phase 5 completion
- **Phase 8 — RAG Interview Prep**: gated behind 500+ interview reports

Their database tables exist (`UserSkillGap`, `InterviewExperience`) so the
schema is forward-compatible, but no pipeline logic runs against them.

## Known limitations of the current classifier

Two real bugs were found and fixed during testing of this build:

1. **Org-name extraction** — the first version grabbed the first
   capitalized word in a subject line (often "Update" or "Regarding"
   rather than the actual company). Fixed by grouping consecutive
   capitalized words and filtering common non-org stopwords.

2. **Classification priority** — rejection emails containing phrases like
   "will not be moving forward" were matching the *shortlisted* pattern
   first, because "moving forward" is a substring of that negated phrase.
   Fixed by checking rejection before shortlist in the classification
   order, rather than relying on dict insertion order.

Both are exactly the kind of subtle failure mode worth testing for before
trusting this pipeline on a real inbox — regex classification is fast and
free but brittle in ways that aren't obvious until you run it against
real (or realistic mock) text.
