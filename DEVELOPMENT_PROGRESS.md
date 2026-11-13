# Development Progress

Last updated: 2026-11-13

## Status at a glance

**Every phase is built, and the full stack has been verified end-to-end
against a real Neon Postgres database and the real Gemini API** — not just
compiled, actually exercised: registration, login (student + super admin),
document upload → extract → chunk → embed → index, a real chat question
answered correctly with a correct citation and similarity score, a real
unanswerable question correctly refused rather than guessed, feedback
submission, and admin analytics returning real numbers. See "Verified live"
below for the exact test transcript. `next build`, `tsc --noEmit`, and
`eslint .` are all clean; 16 unit tests pass; **all 6 Playwright e2e tests
pass against the live app** (see "Real bug found via e2e" below — one of
them caught a genuine bug before it could reach you).

## AI provider: Gemini, not OpenAI

The user had a Gemini Pro subscription but no OpenAI billing set up, so the
AI layer was switched from `@ai-sdk/openai` to `@ai-sdk/google` mid-session.
This is a real architectural swap, not a config tweak:

- Chat model: `gemini-flash-lite-latest` (see "Model/threshold calibration"
  below for why this specific model, not a newer one).
- Embedding model: `gemini-embedding-001`, truncated to **768 dimensions**
  via the `dimensions`/`outputDimensionality` option (it natively supports
  up to 3072 via Matryoshka truncation). `DocumentChunk.embedding` is
  `vector(768)`, not `vector(1536)`.
- Embeddings use Gemini's `taskType` parameter — `RETRIEVAL_QUERY` for the
  student's question, `RETRIEVAL_DOCUMENT` for indexed chunks
  (`src/lib/ai/embeddings.ts`: `generateQueryEmbedding` vs
  `generateDocumentEmbeddings`) — this measurably improves retrieval
  relevance versus embedding both the same way.

## Model / threshold calibration (found via real testing, not guessed)

Two real problems surfaced only by actually calling the live API, fixed in
this session:

1. **`gemini-flash-latest` and `gemini-3.8-flash` both returned 503 "high
   demand"** repeatedly when tested live (confirmed via a standalone probe
   script against several model IDs). `gemini-2.5-flash` and
   `gemini-2.0-flash` are flatly rejected for new API keys ("no longer
   available to new users"). `gemini-flash-lite-latest` responded reliably
   (~900ms) and is what's configured as the default
   (`ChatbotConfiguration.modelName`, overridable in Admin → Settings).
2. **Retrieval threshold was miscalibrated.** The default
   `retrievalMinScore` was 0.7, mentally tuned for OpenAI's embedding
   similarity distribution. Measured against Gemini's actual embeddings: a
   genuinely relevant question scored **0.66**, a related-but-unanswered
   question scored **0.57**, a flatly irrelevant one scored **0.49**. A 0.7
   threshold silently rejected real, relevant matches — the chatbot would
   have claimed "I don't know" even when the answer was right there. Lowered
   the default to **0.6** based on this measurement. This is a judgment
   call from a tiny sample (one 3-paragraph test document) — **re-calibrate
   against your real corpus** once more documents are uploaded; it's
   admin-configurable, no code change needed.

## Real bug found via e2e testing (and fixed)

Running the Playwright suite against the live app caught something manual
curl testing had missed: `proxy.ts`'s redirect to `/login` for unauthenticated
visitors was resolving to `http://localhost:3000/login` — the wrong port,
since this sandbox's port 3000 was occupied by something else and `next dev`
fell back to 3001. Root cause: `NEXTAUTH_URL` was hardcoded to port 3000 in
`.env.local`, and Auth.js gives an explicitly-set `NEXTAUTH_URL` priority
over request-based detection **even with `trustHost: true`** — that's
correct, deliberate security behavior (an explicit canonical URL should
always win over trusting arbitrary request headers), but it meant a stale
env var silently broke every auth redirect for any real browser (curl
tests didn't follow the redirect, so they didn't catch it, which is itself
a lesson — follow redirects when testing auth flows).

Fix: added `trustHost: true` to `src/lib/auth/config.ts` (needed either
way, Auth.js requires it when no explicit URL is trusted) and removed the
hardcoded `NEXTAUTH_URL` from `.env.local` for local dev, so the origin is
derived from the real incoming request. `.env.example` now documents that
`NEXTAUTH_URL` should only be set in production, where the domain is fixed
and known. All 6 e2e tests pass after the fix, including the two that
caught this.

## Verified live (this session, against the real Neon DB + Gemini API)

- `POST /api/register` → real `User` row created.
- Credentials login as both `student@demo-university.example` and
  `superadmin@demo-university.example` → real JWT sessions, correct roles.
- `/dashboard` → server-rendered "Welcome back, Hana", real seeded
  announcement.
- `/faqs` → real seeded FAQ content rendered.
- `/admin/dashboard`, `/api/admin/analytics` → real counts, not placeholders
  (confirmed they changed as test data was added).
- `/admin/students`, `/admin/knowledge-base` → real data, correct role gate
  (non-admins get redirected, API routes 403 independently of the redirect).
- **Document upload** (`POST /api/documents`, a 3-paragraph TXT policy) →
  status went to `INDEXED`; confirmed via direct SQL that the chunk has a
  real 768-dim vector (`vector_dims(embedding) = 768`), not null.
- **Chat, answerable case**: asked the tuition-waiver/GPA question → got
  back the exact correct figures (March 10th, GPA 3.2) with a citation
  pointing at the right document and a real computed similarity score
  (0.6618).
- **Chat, unanswerable case**: asked about a dormitory pet policy (not in
  the document) → got an honest "I could not find verified information on
  this... contact the relevant office," zero citations, zero fabrication.
- **Feedback**: `POST /api/feedback` with a real message ID → row created;
  reflected in `/api/admin/analytics`'s feedback count.

This is the one part of the spec (Phase 4's "phase completion" check) that
cannot be verified by reading code — it had to actually run, and now it has.

## Completed, by phase

**Phase 0 — Foundation**: Next.js 16 + TypeScript + Tailwind v4 + shadcn
(Base UI) scaffold, Prisma 7 + `@prisma/adapter-neon`, Auth.js v5, zod, AI
SDK + `@ai-sdk/google`, `pdf-parse` v2, `mammoth`, `@vercel/blob`, Recharts,
Vitest + Testing Library, Playwright. Full folder structure (see README's
Architecture section for the final shape vs. the originally sketched tree).
`prisma/schema.prisma`: User, StudentProfile, University, Department,
Permission, Conversation, Message, Feedback, SavedAnswer, Document,
DocumentChunk (pgvector), FaqCategory, Faq, Announcement,
ChatbotConfiguration, ActivityLog, AiUsageLog, PasswordResetToken.
`prisma.config.ts` for Prisma 7's new config-file model, with
`migrations.initShadowDb` + `experimental.externalTables` so `migrate dev`'s
shadow database also has the `vector` extension available.

**Phase 1 — Frontend**: landing page (hero w/ animated chat demo, features,
how-it-works, categories, student/admin benefits, FAQ, CTA); auth pages
(login, register, forgot/reset password, verify-email interface,
unauthorized); student dashboard/chat/FAQs/profile; admin
dashboard/students/knowledge-base/FAQs/announcements/feedback/settings.
Light/dark mode, navy/indigo theme, Inter font.

**Phase 2 — Database, auth, security**: Auth.js Credentials + JWT sessions,
bcrypt (12 rounds). `src/proxy.ts` (Next 16's `middleware.ts` → `proxy.ts`
rename) redirects by auth/role. Every API route independently re-checks
session/role (`src/lib/security/authz.ts`) — the proxy redirect is a UX
nicety, not the enforcement boundary; verified live that a non-admin gets
redirected AND the API 403s independently. Rate limiting on chat/register/
forgot-password. Zod validation on every mutating endpoint.

**Phase 3 — Knowledge base**: upload → store (Blob or local fallback) →
extract (`pdf-parse`/`mammoth`) → chunk (page-tagged, ~250 tokens, overlap)
→ embed (Gemini, `RETRIEVAL_DOCUMENT`) → index, in
`src/services/document-service.ts`. **Verified live end to end.** Document
statuses with reprocess/delete in the admin UI. FAQ CRUD with categories,
keywords, language, draft/published/archived.

**Phase 4 — RAG chatbot**: `/api/chat` embeds the question
(`RETRIEVAL_QUERY`), searches `DocumentChunk` via pgvector cosine similarity
against `INDEXED` documents only, builds a system prompt that forbids
answering university-specific facts from outside the retrieved context,
instructs an honest "not found" response otherwise, and treats retrieved
document text as untrusted data (prompt-injection guard). Streams the
answer, persists the assistant message + citations in `onEnd`. Citations
come from retrieval, not the model, sent as a response header before the
stream starts. Per-student daily usage cap (admin-configurable).
**Verified live, both the positive and negative case.**

**Phase 5 — Admin, analytics, feedback**: `src/services/analytics-service.ts`
— student/conversation/document counts, feedback up/down, most-common-
questions, most-popular FAQ categories, "ungrounded replies" (assistant
messages with no citations) as a knowledge-gap proxy. **Verified live** —
numbers are real and changed as test data was added, not placeholders.

**Phase 6 — Quality**: `tsc --noEmit`, `eslint .`, `next build` all clean
(24 dynamic + 11 static routes). 16 unit tests (Vitest) — validation
schemas, document chunking, password hashing. **All 6 Playwright e2e tests
pass against the live app** (smoke spec + student-flow spec) — one of them
caught a real auth-redirect bug, see above.

**Phase 7 — Docs**: README.md, this file, `.env.example`.

## Known gaps (by design, documented rather than silently skipped)

- **No email provider.** Registration doesn't block on email verification;
  password reset returns the link directly in the API response in
  development only. Production needs a real provider (Resend, SES, etc.)
  wired into `src/app/api/auth/forgot-password/route.ts` and
  `src/app/api/register/route.ts`. `/verify-email` is an interface only.
- **In-memory rate limiting** is per-instance — fine for one deployment,
  needs a shared store (e.g. Upstash Redis) before running multiple
  instances.
- **"Most common questions"** groups by exact normalized text, not semantic
  clustering — a possible follow-up, not built (would need an extra
  embedding/clustering pass over every question).
- **FAQ content isn't part of chat retrieval** — the chatbot grounds answers
  only in uploaded `Document`s; FAQs are browse-only. Folding published
  FAQs into the same pgvector index would let the chatbot answer
  FAQ-covered questions too.
- **No malware/content scanning on uploads** beyond file-type/20MB checks —
  acceptable since uploads are admin-only.
- **Super-admin bootstrapping** is seed-script-only (`prisma/seed.ts`) or
  direct DB access — no in-app "make the first super admin" flow.
- **Retrieval threshold (0.6) is calibrated from one tiny test document** —
  re-tune `retrievalMinScore` in Admin → Settings once real documents are
  loaded; a richer corpus will likely score relevant matches higher.

## Test data currently in the database

The seed data (3 demo accounts, 3 FAQs, 1 announcement, 1 university) plus
whatever accumulated during live verification this session: a few extra
test conversations/messages under the seeded student account, one
feedback row, and one real indexed test document ("Financial Aid Policy
2026"). None of it is sensitive; run `npx prisma migrate reset` + `npm run
db:seed` if you want a clean slate before a demo.

## Exact next steps

1. Decide on an email provider if real password reset / verification
   matters before any real deployment.
2. Upload your actual university documents and re-check
   `retrievalMinScore` against real retrieval scores (see calibration note
   above) — it was tuned on one short test file.
3. Consider folding FAQs into the retrieval index if you want the chatbot
   to answer FAQ-covered questions directly.
4. `npm run test:e2e` already passes (6/6). Extend it to cover the chat and
   admin-upload flows now that both are verified working manually — the
   current suite only covers landing/auth/redirects/FAQ browsing.
5. When ready to deploy: Vercel + this Neon project + `BLOB_READ_WRITE_TOKEN`
   for persistent file storage + all of `.env.example` as environment
   variables + `npm run db:deploy` once against production.
