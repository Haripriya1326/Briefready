# BriefReady – The Project Clarity Studio

React frontend (`/`) + Node.js / Express / MongoDB Atlas backend (`/backend`).

**Status:** frontend, backend and database are connected. See "Deploy" below.

```
briefready/
├─ src/, index.html, package.json …   React frontend (unchanged)
└─ backend/
   ├─ src/
   │  ├─ config/       env.js (validates .env), db.js (MongoDB)
   │  ├─ models/       User, Project, Settings, Activity, AiResult
   │  ├─ ai/           features, Gemini JSON schemas, prompts, result clean-up
   │  ├─ reports/      PDF report builder
   │  ├─ validators/   Zod schemas
   │  ├─ routes/       URL → controller
   │  ├─ controllers/  read request, send response
   │  ├─ services/     business logic + database queries
   │  ├─ middleware/   auth, validation, errors, rate limits
   │  ├─ utils/        token, ApiError, response helpers
   │  ├─ app.js        Express app
   │  └─ server.js     starts DB + server
   ├─ scripts/smoke-test.js   (full API check against your database)
   ├─ scripts/ai-selftest.js  (offline AI + PDF check, no database/key needed)
   ├─ docs/API.md      full API documentation
   └─ .env.example
```

---

## Beginner guide for macOS

### 1. Install the tools (one time)
1. Open **Terminal** (press `⌘ + Space`, type *Terminal*, press Enter).
2. Install **Node.js** (version 18.18 or newer; 20 or 22 recommended). Download the "LTS" installer from
   <https://nodejs.org> and run it, or with Homebrew: `brew install node`.
3. Check it worked:
   ```bash
   node -v
   npm -v
   ```

### 2. Get your MongoDB Atlas connection string
1. Sign in at <https://cloud.mongodb.com> and open your cluster → **Connect** → **Drivers**.
2. Copy the connection string. It looks like `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/...`.
3. Put your real database-user password in place of `<password>` (if it contains symbols such as `@` or `#`,
   URL-encode them, e.g. `@` → `%40`). Add the database name `briefready` before the `?`.
4. In Atlas → **Network Access**, make sure your current IP address is allowed (**Add Current IP Address**).
   "Could not connect" errors are almost always this.

### 3. Configure the backend
In Terminal, go to the project folder (type `cd ` then drag the `briefready` folder into the Terminal window):
```bash
cd backend
npm install
cp .env.example .env
open -e .env        # opens .env in TextEdit
```
Fill in `.env`:
- `MONGODB_URI` – your string from step 2.
- `JWT_SECRET` – generate one and paste it in:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `GEMINI_API_KEY` – create a free key at <https://aistudio.google.com/apikey> and paste it in. Without it the server
  still starts; only the AI endpoints answer `503`. Optional: `GEMINI_MODEL` (default `gemini-3.6-flash`).
- Leave `PORT=5001` and `CLIENT_ORIGIN=http://localhost:5173` unless you know you need to change them.

`.env` holds secrets. Never share it or upload it anywhere.

### 4. Start the backend
```bash
npm run dev
```
You should see:
```
✅ MongoDB connected (briefready)
🚀 BriefReady API running on http://localhost:5001/api  (development)
```
Open <http://localhost:5001/api/health> in a browser — you should see `"status":"ok"` and `"database":"connected"`.
Stop the server with `Control + C`.

### 5. Check everything works (optional but recommended)
With the backend running, open a **second** Terminal tab (`⌘ + T`):
```bash
cd backend
npm run check
```
It creates two temporary test users, tries every endpoint (including "can user B see user A's project?"),
then deletes the test data. You should see all ✅. If `GEMINI_API_KEY` is set it also calls Gemini for all five features
(takes a minute and uses a little of your quota); without a key those live checks are skipped.

No key or no internet? `npm run check:ai` tests the AI layer and the PDF export offline against a fake Gemini server.

### 6. Start the frontend (in a separate Terminal tab)
```bash
cd /path/to/briefready      # the folder that contains the frontend's package.json
npm install
npm run dev                 # http://localhost:5173
```

### Troubleshooting
| Message | Fix |
|---|---|
| `Invalid environment configuration` | `.env` is missing or a value is empty. Re-do step 3 |
| `Could not connect to MongoDB Atlas` | Check the password in `MONGODB_URI` and Atlas → Network Access |
| `Port 5001 is already in use` | Another copy is running (press `Control + C` there) or change `PORT` |
| `503 AI features are not configured` | Add `GEMINI_API_KEY` to `backend/.env`, restart `npm run dev` |
| `503 ... model ... is not available` | Set `GEMINI_MODEL` in `.env` to a model your key can use |
| `command not found: node` | Install Node.js (step 1), then open a new Terminal window |
| On macOS, port 5000 is used by AirPlay | That is why the backend uses 5001 |

---

## API at a glance
Full details: [`backend/docs/API.md`](backend/docs/API.md).

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `PATCH /auth/change-password`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Profile | `PATCH /users/me`, `GET /users/me/stats`, `GET /users/me/activity` |
| Projects | `GET/POST /projects`, `GET/PATCH/DELETE /projects/:id`, `DELETE /projects`, `PUT /projects/:id/brief`, `PATCH /projects/:id/questions/:itemId` |
| AI features | `POST /projects/:id/ai/:feature`, `GET /projects/:id/ai`, `GET /projects/:id/ai/:feature` — features: `clarity-map`, `clarity-lens`, `scope-boundary`, `project-grief`, `client-questions` |
| PDF report | `GET /projects/:id/report.pdf` |
| Settings | `GET/PATCH /settings` |

## Security notes
- Passwords are hashed with bcrypt (cost 12); hashes are never returned by the API.
- Secrets come only from `.env` (git-ignored). `.env.example` contains placeholders.
- Every project query includes the owner's id; another user's project returns 404.
- Changing/resetting a password invalidates all older tokens. Auth routes are rate-limited.
- The Gemini key lives only in `backend/.env` and is sent to Google in a request header; it is never logged or returned.
- AI endpoints need the same JWT as everything else, are limited per user, and only ever read the caller's own projects.
- Helmet security headers, CORS limited to `CLIENT_ORIGIN`, 1 MB body limit.

## Run on your computer
1. Set up `backend/.env` (guide above), then `cd backend && npm install && npm run dev`.
2. In a second terminal, from the project root: `npm install && npm run dev`, then open http://localhost:5173.

## Deploy (one free Render service + MongoDB Atlas)
1. **Atlas:** create a free cluster and a database user. Network Access: allow `0.0.0.0/0` (Render's free IPs change), so use a strong password. Copy the connection string and add `/briefready` before the `?`.
2. **Gemini:** create a key at https://aistudio.google.com/apikey.
3. **GitHub:** upload the contents of this folder to a new repository (`render.yaml` must be at the top). Never upload `backend/.env`.
4. **Render:** https://render.com, New, Blueprint, pick the repository. Enter `MONGODB_URI`, `GEMINI_API_KEY` and `CLIENT_ORIGIN` (your app's address, e.g. `https://briefready.onrender.com`).
5. When the deploy finishes, open `/api/health` on your address. If the address differs from what you entered, correct `CLIENT_ORIGIN`.

Free services sleep when idle, so the first visit can take about a minute.

### Optional: password-reset email
Add `RESEND_API_KEY` (and `MAIL_FROM` from a domain verified in Resend) in Render. Without a verified domain, Resend only delivers to your own address.

## Not included
Google / LinkedIn / GitHub sign-in (those demo buttons were removed) and weekly digest / reminder emails (the toggles are saved, but nothing is sent).
