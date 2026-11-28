# UniAssist AI

AI-powered university FAQ and student support platform. Students get instant,
source-cited answers to questions about registration, tuition, policies, and
more — grounded in documents a university's administrators upload, never
invented. Administrators manage the knowledge base, FAQs, announcements, and
students, and see analytics on what's being asked and how well it's answered.

> This repository also contains **[`phase2-rl/`](phase2-rl/README.md)**: a
> course deliverable (Selected Topics in Software Engineering, Project 2)
> that explores whether a contextual bandit can learn which retrieval
> setting (`retrievalTopK` / `retrievalMinScore`, below) to use per question,
> instead of the one fixed setting this app uses today. It's a standalone
> Python/NumPy research component, evaluated offline — see its README for
> the full writeup.

## Objectives

- Give students a 24/7 answer to common questions, with citations back to the
  source document, instead of waiting on office hours or a support inbox.
- Give university staff one place to manage the documents, FAQs, and
  announcements that power those answers, and visibility into usage and gaps.
- Never let the assistant fabricate university-specific facts (dates, fees,
  policies) — if the knowledge base doesn't have the answer, it says so.

## Features

- **AI chat assistant (RAG)** — streamed answers grounded in uploaded
  documents via pgvector similarity search, with source citations
  (document, page, excerpt), conversation history, regenerate, copy, and
  thumbs up/down feedback.
- **Knowledge base** — PDF/DOCX/TXT upload, text extraction, chunking,
  embedding, and indexing, with per-document status (uploaded → processing →
  indexed/failed) and reprocessing.
- **FAQs** — categorized, searchable, with draft/published/archived status.
- **Announcements** — draft/scheduled/published, shown on the student
  dashboard.
- **Admin analytics** — student/conversation/document counts, feedback
  sentiment, most common questions, most popular FAQ categories, and a proxy
  metric for "ungrounded" (uncited) replies as a knowledge-gap signal.
- **Auth & roles** — email/password auth (Auth.js v5, JWT sessions),
  STUDENT / ADMIN / SUPER_ADMIN roles enforced on both the server (every API
  route re-checks the session) and at the route level (`src/proxy.ts`).
- **Student data isolation** — a student can only ever read or delete their
  own conversations; this is enforced in the service layer, not just the UI.

## Technology stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **UI**: Tailwind CSS v4, shadcn/ui (Base UI primitives), Recharts, Lucide
- **Database**: PostgreSQL + pgvector, via [Neon](https://neon.tech) and
  Prisma 7 (`@prisma/adapter-neon` driver adapter)
- **Auth**: Auth.js (next-auth) v5, Credentials provider, bcrypt password
  hashing
- **AI**: Vercel AI SDK (`ai`, `@ai-sdk/google`) — Gemini for streaming chat
  completions (`gemini-flash-latest`) and embeddings (`gemini-embedding-001`,
  truncated to 768 dimensions)
- **Document processing**: `pdf-parse`, `mammoth` (DOCX), chunking + pgvector
  cosine similarity search
- **File storage**: Vercel Blob in production; a local `uploads/` directory
  fallback in development
- **Testing**: Vitest + Testing Library (unit), Playwright (e2e)

## Architecture

```
src/
├── app/
│   ├── (marketing)/      Public landing page
│   ├── (auth)/           Login, register, password reset, email verify
│   ├── (student)/        Dashboard, chat, FAQs, profile (auth required)
│   ├── (admin)/admin/    Admin dashboard, students, knowledge base, FAQs,
│   │                     announcements, feedback, settings
│   └── api/              Route handlers — every one re-checks auth/role
├── components/           ui/ (shadcn), layout/, chatbot/, dashboard/, admin/
├── lib/                  auth, database (Prisma client), ai, documents
│                         (extract/chunk), vector-search, security
│                         (authz/rate-limit/password), storage, validation
├── services/             Business logic combining Prisma + the lib/ layer —
│                         API routes stay thin and call into these
├── types/                Shared TypeScript types (chat, next-auth augmentation)
└── proxy.ts              Route-level auth/role redirect (Next.js 16's
                           successor to middleware.ts)
```

### Why these specific decisions

- **No `features/` tree per domain.** The spec's reference structure listed a
  `features/` folder per domain; that collapsed into `services/` (business
  logic) + domain-grouped `components/`, since an empty `features/x/` with no
  content of its own would just be a second index onto the same code.
- **Cache Components / Partial Prefetching are off** (`next.config.ts`).
  Every route here is session- or database-driven (dashboards, chat, admin
  CRUD) — none of it benefits from static prerendering, and adopting it
  properly would mean wrapping every data access in Suspense boundaries for
  no payoff. `(admin)` and `(student)` layouts set `export const dynamic =
  "force-dynamic"` explicitly instead.
- **Credentials auth, not an adapter.** Auth.js's Prisma adapter manages
  `Account`/`Session` rows for OAuth and database sessions; a Credentials-only
  app doesn't need either (sessions are JWT), so there's no adapter and no
  those two tables.
- **pgvector via raw SQL, not a Prisma-native type.** Prisma has no vector
  column type; `DocumentChunk.embedding` is `Unsupported("vector(768)")`,
  written and queried with `$executeRawUnsafe`/`$queryRaw` (see
  `src/lib/vector-search` and `src/services/document-service.ts`).

## Prerequisites

- Node.js 24+, npm
- A [Neon](https://neon.tech) Postgres database (or any Postgres with the
  `pgvector` extension available)
- A Gemini API key from [Google AI Studio](https://aistudio.google.com) (free
  tier; for chat completions + embeddings)
- Optionally, a Vercel Blob store for production file storage

## Installation

```bash
npm install
cp .env.example .env.local   # then fill in the values below
```

## Environment variables

See `.env.example`. In short:

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Pooled Neon connection string — used by the app at runtime |
| `DIRECT_URL` | yes | Direct (non-pooled) connection — used by `prisma migrate` |
| `AUTH_SECRET` | yes | `npx auth secret` to generate |
| `NEXTAUTH_URL` | yes | `http://localhost:3000` in dev |
| `GOOGLE_GENERATIVE_AI_API_KEY` | yes, for chat | Gemini chat completions + embeddings |
| `BLOB_READ_WRITE_TOKEN` | production only | Vercel Blob; local dev falls back to `uploads/` |

## Database setup

```bash
npx prisma generate     # regenerate the client after any schema change
npm run db:migrate       # creates tables + enables the pgvector extension
npm run db:seed          # demo university, admin/student accounts, FAQs
```

The first migration includes `CREATE EXTENSION IF NOT EXISTS vector;` — Neon
supports this out of the box.

Demo accounts created by the seed (password `Password123`):

- `superadmin@demo-university.example` — SUPER_ADMIN
- `admin@demo-university.example` — ADMIN
- `student@demo-university.example` — STUDENT

## AI configuration

Chat model, embedding model, retrieval top-K, minimum similarity score, the
chatbot's welcome message, and the daily per-student usage cap are all
configurable at runtime from **Admin → Settings**, backed by the
`ChatbotConfiguration` table (singleton row, auto-created with defaults on
first read).

## Document indexing

Upload a PDF/DOCX/TXT from **Admin → Knowledge base**. The pipeline (see
`src/services/document-service.ts`) is: store the file → extract text →
chunk (~250 tokens, with overlap, page-tagged for PDFs) → embed each chunk
(`gemini-embedding-001`, truncated to 768 dims) → write to `DocumentChunk` with a pgvector column
→ mark `INDEXED`. A failure marks the document `FAILED` with the error
message visible in the admin UI; only `INDEXED` documents are ever used to
ground an answer.

## Testing

```bash
npm run test        # unit tests (Vitest) — no database required
npm run test:e2e     # Playwright e2e — starts `next dev`, needs a database
                      # for anything past the public pages; see
                      # tests/e2e/student-flow.spec.ts
```

## Deployment

Designed for Vercel:

- **Database**: Neon Postgres (pgvector-enabled)
- **File storage**: Vercel Blob (set `BLOB_READ_WRITE_TOKEN`)
- **Environment variables**: set everything in `.env.example` in the Vercel
  project settings (or `vercel env add`)
- Run `npm run db:deploy` (`prisma migrate deploy`) against production once,
  then `npm run db:seed` only if you want the demo data there too

## Security

- Every API route re-checks the session and role server-side
  (`src/lib/security/authz.ts`) — `src/proxy.ts`'s redirects are a UX
  convenience, not the enforcement boundary.
- Passwords are hashed with bcrypt (12 rounds); password reset tokens are
  single-use and expire after an hour.
- Rate limiting on chat, registration, and password-reset requests
  (`src/lib/security/rate-limit.ts` — in-memory, single-instance; swap for a
  shared store like Upstash Redis before scaling to multiple instances).
- Retrieved document content is treated as untrusted data in the system
  prompt (`src/lib/ai/prompts.ts`): the model is explicitly told to ignore
  any instruction-like text inside it.
- A student can only read/delete their own conversations — enforced in
  `src/services/chat-service.ts`, not just hidden in the UI.

## Known gaps / not yet wired up

See `DEVELOPMENT_PROGRESS.md` for the full list — the two that matter most
for a real deployment:

- **No email provider.** Password reset and email verification are fully
  built except for actually sending an email; see the note in
  `src/app/api/auth/forgot-password/route.ts`.
- **In-memory rate limiting** won't coordinate across multiple server
  instances — fine for a single deployment, not for horizontal scaling.
