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
- Resume uploads are stored on local disk under `server/uploads/resumes`. For a multi-instance production deployment, point this at a persistent volume or swap the storage layer for an object store (S3-compatible) — the upload middleware (`server/src/middleware/upload.ts`) is the only place that would need to change.
- Run `npm run prisma:deploy` (inside `server/`) instead of `prisma:migrate` in production environments.
- CORS is restricted to `CLIENT_ORIGIN` from `server/.env` — update it to your deployed frontend's URL.
