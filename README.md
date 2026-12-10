# CareerTrack — Personal Job Application Manager

A full-stack web application for tracking your entire job search: applications, the exact resume submitted to each one, recruiter contacts, communication history, follow-up commitments, interviews, and a complete activity timeline per application.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4, Radix UI (shadcn-style components), Lucide icons, Recharts, React Router, React Hook Form + Zod |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL via Prisma ORM |
| Auth | JWT, bcrypt password hashing |
| File storage | Local disk (server/uploads/resumes) — owner-only, streamed through an authenticated API route |

## Project Structure

```
Job-Tracker/
├── server/              # Express + Prisma API
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts      # realistic sample data
│   ├── src/
│   │   ├── routes/      # one file per resource
│   │   ├── services/    # activity logging, default statuses, access checks
│   │   ├── middleware/  # auth, upload, error handling
│   │   └── config/      # env, prisma client
│   └── uploads/resumes/ # uploaded resume files (gitignored)
├── client/               # Vite React app
│   └── src/
│       ├── pages/        # one per sidebar section + application detail tabs
│       ├── components/   # layout + shadcn-style ui/ primitives
│       ├── context/       # auth context
│       └── lib/           # api client, types, zod schemas, formatting
└── package.json          # convenience scripts to run both at once
```

## 1. Prerequisites

- Node.js 20+
- A PostgreSQL database (local install, Docker, or a free cloud instance such as Neon, Supabase, or Railway)

## 2. Setup

```bash
# from the repo root
npm run install:all
```

### Configure the server

```bash
cd server
cp .env.example .env
```

Edit `server/.env` and set `DATABASE_URL` to your PostgreSQL connection string, and change `JWT_SECRET` to a long random value (a suggested command is in the file's comments).

### Configure the client

```bash
cd client
cp .env.example .env
```

The default `VITE_API_URL=http://localhost:4000` works out of the box with the server's default port.

## 3. Create the database schema

```bash
cd server
npm run prisma:migrate   # creates tables from prisma/schema.prisma
```

## 4. (Optional) Load realistic sample data

```bash
cd server
npm run seed
```

This creates a demo account you can log in with immediately:

- **Email:** `demo@careertrack.app`
- **Password:** `Demo@12345`

It includes a fully worked example (Tech Systems — Senior QA Automation Engineer, with a resume version, recruiter conversations, a scheduled technical interview, and full status history), an application with an **overdue** follow-up, one **due today**, and one rejected/archived application. Re-running the seed script is safe — it only replaces the demo account's data.

To remove the sample data later, delete the demo user from your database (or just stop using that account — your own account's data is completely separate).

## 5. Run the app

From the repo root, run both the API and the frontend together:

```bash
npm run dev
```

Or run them separately:

```bash
cd server && npm run dev   # http://localhost:4000
cd client && npm run dev   # http://localhost:5173
```

Open http://localhost:5173, register a new account (or use the demo login above), and start tracking applications.

## Notable design decisions

- **Resume history is permanent.** Attaching a resume to an application creates an `ApplicationResume` record that freezes the resume's label at that moment. Replacing or renaming a resume in your library never changes what a past application says was submitted. Deleting a resume that's still referenced by any application archives it instead of removing the file, so you can always open exactly what you sent.
- **Every status change is logged**, never overwritten, in `ApplicationStatusHistory`, and a parallel `ApplicationActivity` feed powers the per-application Activity Timeline (resume attached, contact added, communication logged, interview scheduled, etc.).
- **Statuses are customizable** (Settings → Application Statuses). The 22 default statuses from the spec are seeded for every new account; defaults can be deactivated (hidden from pickers) but not deleted, so historical applications keep a meaningful status name.
- **Follow-ups are never automatic rejections.** An overdue follow-up only ever surfaces as a reminder (Follow-ups page, dashboard count, notification bell) — the application's status is changed only when you explicitly do so.
- **Notifications are computed, not stored.** The bell icon and the Follow-ups page always reflect live overdue/due-today/upcoming data rather than a potentially stale notification table. There is **no email or push notification** — this is in-app only, by design, since no email/SMS provider was configured. Reminder windows (how many hours before an interview, how many days before a follow-up) are configurable in Settings.
- **Resume files are never served from a public URL.** Previewing or downloading a resume goes through an authenticated API call that streams the file only to its owner; the frontend never links to the file directly or puts the auth token in a URL.
- **Authorization** is checked on every nested resource (contacts, resumes, communications, interviews, follow-ups) by verifying the parent application belongs to the requesting user before any read or write.

## API overview

All endpoints are under `/api` and (except `/api/auth/register` and `/api/auth/login`) require `Authorization: Bearer <token>`.

- `auth` — register, login, current user
- `applications` — CRUD, search/filter/sort/pagination, status changes, archive
- `applications/:id/contacts`, `/resumes`, `/communications`, `/interviews` — nested resources
- `recruiters` — aggregated contact directory across all applications
- `resumes` — resume library CRUD, file streaming
- `followups` — overdue / due-today / upcoming dashboard, complete, reschedule
- `interviews` — all interviews across applications
- `calendar` — merged interview/follow-up/custom event feed
- `analytics` — job search metrics with date-range filtering
- `dashboard` — summary cards, pipeline, recent applications, upcoming activity
- `settings/statuses`, `settings/reminders` — workflow and reminder customization
- `notifications` — computed in-app alerts

## Production notes

- Set a strong, unique `JWT_SECRET` and a managed PostgreSQL instance for `DATABASE_URL`.
- Resume uploads default to local disk (`server/uploads/resumes`), which does not survive across instances or redeploys on most hosts. Set the five `S3_*` env vars (see `server/.env.example`) to switch storage to an S3-compatible bucket (Backblaze B2, Cloudflare R2, AWS S3, etc.) instead — no code change needed, `server/src/services/storageService.ts` picks the driver automatically based on which env vars are present.
- Run `npm run prisma:deploy` (inside `server/`) instead of `prisma:migrate` in production environments.
- CORS is restricted to `CLIENT_ORIGIN` from `server/.env` — update it to your deployed frontend's URL.

## Deployment (free tier)

This combination keeps the whole app on free tiers while covering generous Postgres and file storage limits.

| Piece | Service | Why |
|---|---|---|
| Frontend | [Vercel](https://vercel.com) | Free static hosting for the Vite build |
| Backend | [Render](https://render.com) | Free web service for the Express API |
| Database | [Neon](https://neon.tech) | Free serverless Postgres (1 GB/project) |
| Resume files | [Backblaze B2](https://www.backblaze.com/cloud-storage) | Free 10 GB S3-compatible object storage, no card required |

### 1. Database — Neon

1. Create a free project at [neon.tech](https://neon.tech).
2. Copy the pooled connection string it gives you into `DATABASE_URL`.

### 2. Resume storage — Backblaze B2

No card required for the free 10 GB tier.

1. Sign up at [backblaze.com/cloud-storage](https://www.backblaze.com/cloud-storage) and create a bucket (e.g. `careertrack-resumes`), set to **Private**.
2. On the bucket's details page, note the **Endpoint** (e.g. `s3.us-west-002.backblazeb2.com`) — the region is the middle segment (e.g. `us-west-002`).
3. Go to **Application Keys** and create a new key scoped to just that bucket, with **Read and Write** access.
4. Note the **keyID** and **applicationKey** it shows (only shown once) — these become `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`.
5. Set `S3_ENDPOINT="https://s3.us-west-002.backblazeb2.com"` (prefix the endpoint with `https://`), `S3_REGION="us-west-002"`, and `S3_BUCKET_NAME="careertrack-resumes"`.

### 3. Backend — Render

This repo includes `render.yaml` at the root, so you can use Render's Blueprint flow:

1. In Render, choose **New > Blueprint** and point it at this repo.
2. Render reads `render.yaml` and creates a free web service rooted at `server/`.
3. Fill in the env vars it prompts for: `DATABASE_URL` (from Neon), `CLIENT_ORIGIN` (your Vercel URL, add it after step 4), and the five `S3_*` values. `JWT_SECRET` is generated for you.
4. Deploy. The build runs `npm install && npm run build`; the start command runs migrations (`prisma migrate deploy`) then starts the server.

Note: Render's free web services spin down after ~15 minutes of inactivity and take a few seconds to cold-start on the next request.

### 4. Frontend — Vercel

1. Import this repo into Vercel and set the project's **Root Directory** to `client`.
2. Vercel auto-detects the Vite framework preset (build command `npm run build`, output `dist`). The included `client/vercel.json` adds an SPA rewrite so client-side routes work on refresh/direct link.
3. Set the env var `VITE_API_URL` to your Render service's URL (e.g. `https://careertrack-api.onrender.com`).
4. Deploy, then update `CLIENT_ORIGIN` on the Render service to this Vercel URL so CORS allows it.
