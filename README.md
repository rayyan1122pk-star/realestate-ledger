# PropertyLedger — Project Cost & Installment Tracker

AI-powered invoice automation and client installment tracking, built specifically for real estate developers and builders. Every expense is tagged to a specific project (development), and client payments are tracked separately, giving a real per-project profitability view, not just one company-wide total.

Built as a demo product for [Ascenta](https://ascenta-agency.vercel.app).

## What it does

- **Project-tagged invoices**: upload vendor/contractor invoice PDFs, AI extracts vendor, amount, date, and a construction-specific category (Materials, Labor, Marketing, Legal & NOC, Equipment, Utilities), all scoped to the project it belongs to
- **Client installment tracking**: log buyer payment plans (amount, due date, paid status) per project
- **Per-project profitability**: total cost vs. paid installments, computed live, for every active development
- **Multi-project overview**: see all projects side by side with cost, revenue, outstanding, and profit

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · Supabase (Postgres) · custom dependency-free PDF text extraction (see `lib/pdfText.ts`) · optional OpenAI extraction

## Setup

1. `npm install`
2. Create a Supabase project (or reuse an existing one), then run `supabase/schema.sql` in its SQL Editor
3. Copy `.env.example` to `.env.local` and fill in `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`
4. `npm run dev`

## Note on the demo's Row Level Security policy

`schema.sql` uses permissive public read/write policies so the live demo works without authentication. **For a real client deployment**, this should be replaced with an `org_id`/`user_id` column and policies scoped to `auth.uid()` so each client only sees their own projects.
