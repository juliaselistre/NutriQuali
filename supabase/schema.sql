-- NutriQuali: schema inicial. Execute somente em um projeto Supabase configurado para produção.
-- RLS garante isolamento por usuário autenticado; não use service_role no navegador.
create extension if not exists pgcrypto;

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  birth_date date,
  sex text,
  phone text,
  email text,
  goals text,
  allergies text,
  restrictions text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  occurred_at timestamptz not null default now(),
  anamnesis jsonb not null default '{}'::jsonb,
  clinical_notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.body_assessments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  consultation_id uuid references public.consultations(id) on delete set null,
  measured_at date not null default current_date,
  weight_kg numeric(6,2),
  height_cm numeric(6,2),
  waist_cm numeric(6,2),
  hip_cm numeric(6,2),
  body_fat_pct numeric(5,2),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  exam_date date,
  title text not null,
  file_path text,
  results jsonb not null default '{}'::jsonb,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  title text not null,
  start_date date,
  end_date date,
  energy_kcal numeric(8,2),
  macro_targets jsonb not null default '{}'::jsonb,
  meals jsonb not null default '[]'::jsonb,
  status text not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.patients enable row level security;
alter table public.consultations enable row level security;
alter table public.body_assessments enable row level security;
alter table public.exams enable row level security;
alter table public.meal_plans enable row level security;

create policy "patients_owner_only" on public.patients for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "consultations_owner_only" on public.consultations for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "body_assessments_owner_only" on public.body_assessments for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "exams_owner_only" on public.exams for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "meal_plans_owner_only" on public.meal_plans for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create index if not exists patients_owner_name_idx on public.patients(owner_id, full_name);
create index if not exists consultations_patient_date_idx on public.consultations(patient_id, occurred_at desc);
create index if not exists assessments_patient_date_idx on public.body_assessments(patient_id, measured_at desc);
create index if not exists exams_patient_date_idx on public.exams(patient_id, exam_date desc);
create index if not exists meal_plans_patient_idx on public.meal_plans(patient_id, created_at desc);