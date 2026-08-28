-- Run this in your Supabase project's SQL Editor

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.ledger_invoices (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  filename text not null,
  vendor text,
  amount numeric,
  currency text default 'PKR',
  invoice_date date,
  category text,
  raw_text text,
  extraction_method text default 'heuristic',
  created_at timestamptz not null default now()
);

create table if not exists public.installments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  buyer_name text not null,
  amount numeric not null,
  due_date date not null,
  paid boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.projects enable row level security;
alter table public.ledger_invoices enable row level security;
alter table public.installments enable row level security;

-- Demo policies: public read/write for the live demo.
-- In a real per-client deployment, scope these to an authenticated user_id/org_id instead.
create policy "Allow public read projects" on public.projects for select using (true);
create policy "Allow public insert projects" on public.projects for insert with check (true);

create policy "Allow public read invoices" on public.ledger_invoices for select using (true);
create policy "Allow public insert invoices" on public.ledger_invoices for insert with check (true);

create policy "Allow public read installments" on public.installments for select using (true);
create policy "Allow public insert installments" on public.installments for insert with check (true);
create policy "Allow public update installments" on public.installments for update using (true);
