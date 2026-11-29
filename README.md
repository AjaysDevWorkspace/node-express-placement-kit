# Node & Express Placement Kit

Backend placement prep for Rishihood students: 51 topics of notes (35 condensed from the faculty notes doc + 16 written to complete the syllabus: Topics 15–24 and 28–33), 319 MCQs with explanations, 210 interview questions with model answers, 83 predict-the-output questions, timed mock tests, an interview drill, a missed-questions list and a one-page revision sheet.

- **Students** open `/` and must **Continue with Google**. Only **@rishihood.edu.in** accounts get in. Progress (topics done, best MCQ score per topic, interview answers marked ready, mock tests, missed questions) saves to their account and follows them across devices.
- **Mentors** open `/admin` and sign in with Google. Only emails in `ADMIN_EMAILS` get in. The dashboard shows each student's readiness, topics done, MCQ average, mock best, interview answers ready, missed questions and last activity; flags students who need attention; a student × topic heatmap; the topics to reteach; per-student detail; and CSV export.

No passwords anywhere, no build step. Static files in `public/`, serverless functions in `api/`, data in Upstash Redis.

---

## Deploy to Vercel (about 15 minutes)

### 1. Push to GitHub

Create an empty repo on GitHub (no README), then:

```bash
cd node-express-placement-kit
git init -b main
git add .
git commit -m "Node & Express Placement Kit"
git remote add origin https://github.com/<you>/node-express-placement-kit.git
git push -u origin main
```

`.gitignore` already keeps `node_modules`, `.env` files and `.vercel` out of the repo.

### 2. Import into Vercel

Vercel → **Add New → Project** → pick the repo → **Framework preset: Other** → leave build and output settings empty (`vercel.json` already serves `public/` and turns `api/*.js` into functions) → **Deploy**.

Note your site address, e.g. `https://node-express-kit.vercel.app`. The first deploy shows "sign-in is not set up yet" until steps 3–5 are done.

### 3. Add the database

Vercel project → **Storage → Create Database → Upstash (Redis)** → free plan → connect it to this project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.

You can reuse the Upstash store from Backend Trail: this project stores everything under `nek:` keys and uses its own cookie names, so the two never collide.

### 4. Create the Google sign-in client

1. [Google Cloud Console](https://console.cloud.google.com/) → create or pick a project.
2. **APIs & Services → OAuth consent screen**:
   - If Rishihood email runs on **Google Workspace**, choose **Internal**. Google itself then only lets @rishihood.edu.in accounts sign in (the app also checks).
   - Otherwise choose **External**, add scopes `openid`, `email`, `profile`, and **publish** the app (in "Testing" only listed test users can sign in).
3. **Credentials → Create credentials → OAuth client ID → Web application**.
4. **Authorized redirect URIs** → add exactly: `https://YOUR-SITE.vercel.app/api/google`
   (also `http://localhost:3000/api/google` if you will run `vercel dev`).
5. Copy the **Client ID** and **Client secret**.

### 5. Set environment variables

Vercel project → **Settings → Environment Variables** (see `.env.example`):

| Name | Value |
|---|---|
| `GOOGLE_CLIENT_ID` | From step 4 |
| `GOOGLE_CLIENT_SECRET` | From step 4 |
| `JWT_SECRET` | Random, 32+ characters: `openssl rand -base64 48` |
| `ADMIN_EMAILS` | Mentor Google accounts allowed into `/admin`, comma-separated |
| `ALLOWED_EMAIL_DOMAINS` | Optional. Defaults to `rishihood.edu.in`. Comma-separate to allow more |
| `REQUIRE_GOOGLE_WORKSPACE` | Optional. `true` = only accounts managed by the college Google Workspace (rejects personal Google accounts registered with a college address) |
| `APP_URL` | Optional. Only if you use a custom domain |

### 6. Redeploy

**Deployments → ⋯ → Redeploy** so the variables take effect. Then open `/` with a Rishihood account and `/admin` with a mentor account. Share the `/` link with students.

---

## How sign-in is locked down

- Google OAuth 2.0 authorization-code flow with PKCE, `state` and `nonce`; the server verifies the ID token's signature, issuer, audience, expiry and nonce, and only accepts verified emails.
- Student emails must end in an allowed domain (default `rishihood.edu.in`). The Google account picker is pre-filtered to that domain, and the server enforces it on sign-in, on every `/api/auth?action=me` and on every progress save, so changing the domain list takes effect immediately.
- Sessions are signed JWTs in HttpOnly, Secure, SameSite=Lax cookies. Writes require JSON (a CSRF guard on top of SameSite).
- Mentors are matched against `ADMIN_EMAILS` on every request; removing an email locks that person out at once.

## Project layout

```
public/index.html     student app shell + styles
public/app.js         student app (sign-in, notes, MCQs, interview Qs, mock test, drill, revision)
public/content.js     all topic content
public/admin.html     mentor dashboard
api/google.js         Google sign-in redirect + callback (domain check here)
api/auth.js           sign-in settings, current student, sign-out
api/progress.js       load / save a student's progress
api/admin.js          student list, student detail, delete
api/_lib/core.js      Redis client, JWT cookie sessions, allowed domains, rate limiting
vercel.json           serves /public, clean URLs (/admin), security headers
.env.example          every environment variable, explained
```

## Run locally

```bash
npm install
npm i -g vercel
vercel link
vercel env pull .env.local
vercel dev     # http://localhost:3000 and http://localhost:3000/admin
```

## Notes

- **Readiness score** = 35% topics marked done + 45% best MCQ scores across all topics + 20% interview answers marked "I can say this".
- **Needs attention** flags a student who has not started, is below half the class-average readiness, has an MCQ average under 50%, or has been inactive for 5+ days.
- **Scores are reported by the browser**, so treat the dashboard as a progress tracker, not a proctored exam.
- **Deleting a student** removes their progress; they start fresh if they sign in again.
- Changing `JWT_SECRET` signs everyone out.

## Editing content

All content lives in `public/content.js` (one `window.KIT` object with `sessions` and `topics`). Each topic has `one` (one-liner), `an` (analogy), `overview`, `terms`, `steps`, `tables`, `code` (with expected output), `rules`, `traps`, `focus`, `revision`, `mn` (memory hook), `mcq` (`q`, `o` options, `a` index of the correct option, `w` explanation), `iq` (`[question, answer]`) and `think` (predict-the-output items). Options are shuffled on screen. Keep question order stable once students start, because missed questions are stored as `topicId:index`.

Not yet covered: Session 5 (advanced SQL and security), which lives in a separate doc.
