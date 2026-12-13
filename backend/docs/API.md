# BriefReady API (Phase 1 + AI backend and PDF export)

Base URL (local): `http://localhost:5001/api`

## Conventions

**Authentication.** Send the token from login/register on every protected request:
`Authorization: Bearer <token>`

**Success response**
```json
{ "success": true, "message": "Project created", "data": { "project": { } } }
```

**Error response**
```json
{ "success": false, "message": "Validation failed", "errors": [ { "field": "email", "message": "Enter a valid email address" } ] }
```
`errors` is only present for validation problems.

| Status | Meaning |
|---|---|
| 200 / 201 | OK / created |
| 400 | Validation failed, malformed id, or bad JSON |
| 401 | Missing, invalid, expired or revoked token; wrong login |
| 404 | Not found (also returned for another user's project) |
| 409 | Email already registered |
| 413 | Request body over 1 MB |
| 429 | Too many attempts (rate limit on auth routes) |
| 500 | Server error |

---

## Health
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | no | API status and database connection state |

## Auth — `/auth`
| Method | Path | Auth | Body | Description |
|---|---|---|---|---|
| POST | `/auth/register` | no | `name` (2–80), `email`, `password` (8–72) | Create account. Returns `{ token, user }` (201) |
| POST | `/auth/login` | no | `email`, `password` | Returns `{ token, user }` |
| GET | `/auth/me` | yes | – | Returns `{ user }` |
| POST | `/auth/logout` | yes | – | Tokens are stateless: the client deletes its token. Returns 200 |
| PATCH | `/auth/change-password` | yes | `currentPassword`, `newPassword` | Returns a fresh `{ token, user }`. All older tokens stop working |
| POST | `/auth/forgot-password` | no | `email` | Always 200 (does not reveal whether the email exists). Link valid 30 min |
| POST | `/auth/reset-password` | no | `token`, `password` | Sets a new password; old tokens stop working |

The reset link has the form `<CLIENT_ORIGIN>/reset-password?token=…`. No email provider is connected in
Phase 1, so in development the link is **printed in the backend terminal**.

User object: `{ id, name, email, role, createdAt, updatedAt }` (password data is never returned).

## Users — `/users` (all require auth)
| Method | Path | Body | Description |
|---|---|---|---|
| PATCH | `/users/me` | any of `name`, `email`, `role` | Update profile (Account page). 409 if the email is taken |
| GET | `/users/me/stats` | – | `{ stats: { projects, briefs, openQuestions, totalQuestions } }` |
| GET | `/users/me/activity` | – | `{ activity: [ { id, t: "YYYY-MM-DD", x: "Created …", createdAt } ] }` latest 12 |

## Projects — `/projects` (all require auth; every query is limited to the logged-in user)
| Method | Path | Body / query | Description |
|---|---|---|---|
| GET | `/projects` | `?search=&type=&sort=new\|old\|name` | `{ projects, count }` |
| POST | `/projects` | see below | Create (201) |
| GET | `/projects/:id` | – | `{ project }` |
| PATCH | `/projects/:id` | any of `name`, `type`, `text`, `form`, `items` | Update. `form` is merged field by field |
| DELETE | `/projects/:id` | – | Delete one |
| DELETE | `/projects` | – | Delete all of my projects (Settings → Delete all projects). `{ deleted }` |
| PUT | `/projects/:id/brief` | any of `overview`, `objective`, `audience`, `timeline`, `resp` | Save brief; sets `brief.saved = true` |
| PATCH | `/projects/:id/questions/:itemId` | `{ "resolved": true\|false }` | Tick/untick a client question |

### Project object
These names match the frontend (`src/data.js → mkProject`) exactly.
```json
{
  "id": "…", "user": "…", "name": "Threadhouse Online Store",
  "type": "E-commerce",               // Website | Mobile App | UI/UX | Software | E-commerce | Marketing | Other
  "text": "…client request…",         // 20–20000 chars
  "form": { "aud": "", "users": "", "goal": "", "role": "", "tech": "", "deadline": "", "undecided": false, "ctx": "" },
  "items": [ { "id": "disc", "s": "unclear", "req": "Discount feature", "why": "…", "ev": "…|null", "q": "…", "p": "important" } ],
  "resolved": { "disc": true },
  "brief": { "saved": false, "overview": "", "objective": "", "audience": "", "timeline": "", "resp": "" },
  "date": "2026-12-13",               // derived from createdAt
  "createdAt": "…", "updatedAt": "…"
}
```
`items[].s` is `confirmed | unclear | missing`; `items[].p` is `critical | important | optional`.
`items` are the Phase 1 analysis. The AI Clarity Map produces the same item shape (see below).

**POST /projects** body: `text` (required) plus optional `name` (defaults to "Untitled project"), `type`
(default `E-commerce`), `form`, `items`, `resolved`, `brief`. `items` can still be sent by the
client and are stored as-is. For real analysis use the AI endpoints below (they save their results separately and never
overwrite `items` unless you ask with `applyToProject`).

## AI features — `/projects/:id/ai` (all require auth)

Five features, powered by Gemini. Each one reads the **saved project from MongoDB** (name, type, client request, form
fields, saved brief and, for features 3–5, the analysis), asks Gemini for a JSON result that follows a schema, validates and
cleans it, and **saves it in MongoDB** (collection `airesults`, one document per project + feature; generating again
replaces it).

| Feature key | Name | What it returns |
|---|---|---|
| `clarity-map` | Project Clarity Map | Requirements classified `confirmed / unclear / missing` with evidence quote, question and priority (same item shape as Phase 1 `items`) |
| `clarity-lens` | Clarity Lens | Unclear statements quoted from the client request (with `start`/`end` offsets), the issue, severity, a clearer rewrite |
| `scope-boundary` | Scope Boundary | `inScope`, `needsConfirmation`, `outOfScope`, scope-creep risks, assumptions |
| `project-grief` | Project Grief | Risks (likelihood × impact, mitigation, early warning) and challenges |
| `client-questions` | Client Questions | Prioritised questions to send the client, with the reason for each |

| Method | Path | Body | Description |
|---|---|---|---|
| POST | `/projects/:id/ai/:feature` | optional `{ "applyToProject": true }` (clarity-map only) | Generate with Gemini, save, return `{ result }`. Takes roughly 5–40 s |
| GET | `/projects/:id/ai` | – | All saved results: `{ results: { "clarity-map": {…} \| null, … } }` |
| GET | `/projects/:id/ai/:feature` | – | One saved result: `{ result }`. 404 if not generated yet |

`applyToProject: true` (clarity-map only) also stores the generated items as the project's own `items` (what the Phase 1 pages,
stats and the "resolved" checkboxes read) and drops `resolved` flags of items that no longer exist. Default: off.

### Result envelope
```json
{
  "id": "…", "project": "…", "feature": "clarity-map", "label": "Project Clarity Map",
  "model": "gemini-3.6-flash-…", "generatedAt": "2026-12-13T10:15:00.000Z",
  "stale": false,
  "data": { }
}
```
`stale: true` means the client request, project type/name, form fields or brief were edited **after** the result was
generated. The result is still returned; the UI can offer "Re-run".

### `data` shapes
```jsonc
// clarity-map
{ "summary": "…", "readiness": "ready|needs-clarification|not-ready",
  "counts": { "total": 9, "confirmed": 4, "unclear": 2, "missing": 3, "questions": 5 },
  "items": [ { "id": "disc", "s": "unclear", "req": "Discount feature", "why": "…", "ev": "some kind of discount", "q": "Which discounts?", "p": "important" } ] }

// clarity-lens
{ "summary": "…", "clarityScore": 62, "counts": { "total": 4, "high": 1, "medium": 2, "low": 1 },
  "statements": [ { "id": "s1", "text": "some kind of discount feature", "start": 188, "end": 217,
    "issueType": "vague", "severity": "high", "why": "…", "improved": "…", "question": "…|null" } ] }

// scope-boundary
{ "summary": "…",
  "inScope": [ { "id": "1", "item": "…", "detail": "…", "evidence": "exact quote|null" } ],
  "needsConfirmation": [ { "id": "1", "item": "…", "reason": "…" } ],
  "outOfScope": [ { "id": "1", "item": "…", "reason": "…", "basis": "explicit|proposed" } ],
  "creepRisks": [ { "id": "1", "risk": "…", "trigger": "…", "likelihood": "low|medium|high", "prevention": "…" } ],
  "assumptions": [ "…" ] }

// project-grief
{ "summary": "…", "overallRisk": "low|medium|high", "counts": { "total": 7, "high": 2, "medium": 3, "low": 2 },
  "risks": [ { "id": "tight-deadline", "title": "…", "category": "timeline", "description": "…",
    "likelihood": "high", "impact": "high", "score": 9, "severity": "high", "mitigation": "…", "earlyWarning": "…" } ],
  "challenges": [ { "id": "1", "title": "…", "description": "…", "suggestion": "…" } ] }

// client-questions
{ "summary": "…", "counts": { "total": 12, "critical": 3, "important": 6, "optional": 3 },
  "questions": [ { "id": "q1", "question": "…", "reason": "…", "category": "budget",
    "priority": "critical", "relatedRequirement": "Budget|null" } ] }
```
`score` and `severity` of a risk are computed by the server (likelihood × impact, 1–9; ≥6 high, 3–5 medium, else low).

### How results are kept honest
- Quotes (`ev`, `evidence`, lens `text`) are checked against the real client request. A quote that is not really in the
  request is removed; a Clarity Map item marked `confirmed` without a verifiable quote is downgraded to `unclear`; lens
  statements that cannot be found are dropped.
- Gemini is asked for schema-constrained JSON. A reply that is not valid is retried once, then the API answers 502.
- The client request is sent as delimited **data**; instructions hidden inside it are ignored by the system prompt.
- Features 3–5 also receive the project's analysis: the saved AI clarity map if there is one, otherwise `items`.
  Answered questions (`resolved`) are not asked again.
- One generation per project + feature runs at a time (a second request gets 409). Generation is rate limited per user
  (30 per 15 min in production).

### AI error responses
| Status | Meaning |
|---|---|
| 400 | Unknown feature, bad id, or `applyToProject` on a feature other than `clarity-map` |
| 401 | Missing/invalid token |
| 404 | Project not found (or not yours); or no saved result yet (GET one) |
| 409 | The same analysis is already running for this project |
| 422 | Gemini declined the content (safety filters) |
| 429 | Per-user rate limit, or Gemini quota used up |
| 502 | Gemini unreachable/overloaded, cut-off reply, or a reply that stayed invalid after one retry |
| 503 | `GEMINI_API_KEY` missing or rejected, or `GEMINI_MODEL` not available |
| 504 | Gemini took longer than `GEMINI_TIMEOUT_MS` |

Saved results are deleted together with their project ("Delete project" and "Delete all projects").

## PDF export

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/projects/:id/report.pdf` | yes | Downloads `BriefReady-<project-name>.pdf` (`application/pdf`) |

Contents: title, project details (type, created date, audience, users, goal, role, tech, deadline, context), the original
client request, the project brief (if any text was saved), and then each of the five AI sections. A feature that has not been
generated shows "Not generated yet"; a stale result carries a note. If no AI clarity map exists, the stored `items` are listed
as a requirements overview.

Because the route needs the `Authorization` header, a plain `<a href>` cannot download it. From the frontend:
```js
const res = await fetch(`${API}/projects/${id}/report.pdf`, { headers: { Authorization: `Bearer ${token}` } })
const blob = await res.blob()
const url = URL.createObjectURL(blob)
Object.assign(document.createElement('a'), { href: url, download: `BriefReady-report.pdf` }).click()
URL.revokeObjectURL(url)
```
(`Content-Disposition` is exposed to the browser through CORS if you want to read the file name from it.)

Limits: the PDF uses standard Latin fonts. Characters outside that set (for example Devanagari or Tamil script, emoji)
print as `?`; `₹` is printed as `Rs.`. The export never fails because of them.

## Settings — `/settings` (all require auth)
| Method | Path | Body | Description |
|---|---|---|---|
| GET | `/settings` | – | `{ settings: { notif: { email, digest, reminders } } }` (defaults: true, false, true) |
| PATCH | `/settings` | `{ "notif": { "digest": true } }` | Send any subset of the three toggles |

---

## Example (curl)
```bash
curl -X POST http://localhost:5001/api/auth/register -H "Content-Type: application/json" \
  -d '{"name":"Alex Demo","email":"alex@example.com","password":"a-strong-password"}'

curl http://localhost:5001/api/projects -H "Authorization: Bearer <token>"
```

## MongoDB collections
| Collection | Purpose | Key fields |
|---|---|---|
| `users` | Accounts | `name`, `email` (unique), `role`, `passwordHash`, `tokenVersion`, reset-token hash + expiry |
| `projects` | Projects with their saved analysis and brief | `user` (owner, indexed), `name`, `type`, `text`, `form`, `items`, `resolved`, `brief`, timestamps |
| `settings` | One document per user | `user` (unique), `notif.{email,digest,reminders}` |
| `activities` | Activity feed | `user`, `x` (text), `createdAt` |
| `airesults` | Latest AI result per project + feature | `user`, `project`, `feature`, `data`, `model`, `inputHash`, `usage`, `generatedAt` (unique on `project` + `feature`) |
