# NSC Apex — The Matric Exam Operating System

**Owned & Engineered by Boraine Tech (Pty) Ltd**

NSC Apex is a production-hardened, multi-tenant SaaS Progressive Web App (PWA) built for South African Grade 12 (NSC / CAPS) learners, parents, and CSI corporate sponsors.

## Architecture & Stack
- **Framework:** Next.js 15 (App Router, React 19, strict TypeScript)
- **Styling & Icons:** Tailwind CSS v4, Lucide React
- **Validation & Observability:** Zod (`src/env.ts`, Server Actions), structured JSON logging (`src/lib/logger.ts`)
- **Backend:** Supabase (PostgreSQL, Auth, Storage, Atomic RPCs, Row-Level Security)
- **AI Harness:** Google Gemini Multimodal (`@google/generative-ai`) with on-device canvas compression (`src/lib/image-compressor.ts`) and deterministic local fallback
- **Offline-First PWA:** Service Worker (`public/sw.js`), `manifest.json`, and IndexedDB (`src/lib/offline-store.ts`) with idempotent outbox sync

## 1. Supabase Setup
1. Create a new Supabase project.
2. Run `supabase/migrations/001_production_schema.sql` in the Supabase SQL Editor.
3. Run `supabase/seed.sql` to populate 10 SA high schools, 12 SA university degrees, and 8 DBE past-paper questions.
4. Create a private Storage bucket named `handwritten-scans` and add RLS policies allowing authenticated users to upload to `{user_id}/*` and read their own objects.

## 2. Environment Variables
Copy `.env.example` to `.env.local` and populate:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY` (optional in local dev — deterministic fallback activates if omitted)
- `PAYFAST_MERCHANT_ID`, `PAYFAST_MERCHANT_KEY`, `PAYFAST_PASSPHRASE`
- `CRON_SECRET`

## 3. Local Development & Verification
```bash
npm ci
npx tsc --noEmit
npm run lint
npm run build
npm run dev
```

## 4. Vercel Deployment
- Connect the repository to Vercel.
- Configure all environment variables from `.env.example`.
- `vercel.json` automatically configures security headers, PWA cache-control, and the `/api/cron/weekly-parent-digest` schedule.
- Configure PayFast ITN webhook URL to `https://<your-domain>/api/webhooks/payfast`.
- Point uptime monitors to `GET /api/health`.
