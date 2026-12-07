-- NutriQuali — esquema inicial para Supabase.
-- Aplicar no SQL Editor antes de conectar dados reais.
create extension if not exists pgcrypto;
create table if not exists public.patients (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 full_name text not null, birth_date date, sex text, phone text, email text, goals text, allergies text, restrictions text, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.patients add column if not exists birth_date date;
alter table public.patients add column if not exists sex text;
alter table public.patients add column if not exists phone text;
alter table public.patients add column if not exists email text;
alter table public.patients add column if not exists goals text;
alter table public.patients add column if not exists allergies text;
alter table public.patients add column if not exists restrictions text;
alter table public.patients add column if not exists notes text;
alter table public.patients add column if not exists updated_at timestamptz not null default now();

create table if not exists public.consultations (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 patient_id uuid not null references public.patients(id) on delete cascade, occurred_at timestamptz not null default now(),
 anamnesis jsonb not null default '{}'::jsonb, clinical_notes text, created_at timestamptz not null default now()
);
create table if not exists public.body_assessments (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 patient_id uuid not null references public.patients(id) on delete cascade, consultation_id uuid references public.consultations(id) on delete set null,
 measured_at date not null default current_date, weight_kg numeric(6,2), height_cm numeric(6,2), waist_cm numeric(6,2),
 hip_cm numeric(6,2), body_fat_pct numeric(5,2), notes text, created_at timestamptz not null default now()
);
create table if not exists public.exams (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 patient_id uuid not null references public.patients(id) on delete cascade, exam_date date, title text not null,
 file_path text, results jsonb not null default '{}'::jsonb, notes text, created_at timestamptz not null default now()
);
create table if not exists public.meal_plans (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 patient_id uuid not null references public.patients(id) on delete cascade, title text not null, start_date date, end_date date,
 energy_kcal numeric(8,2), macro_targets jsonb not null default '{}'::jsonb, meals jsonb not null default '[]'::jsonb,
 status text not null default 'draft', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create or replace function public.check_patient_owner() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if not exists(select 1 from public.patients p where p.id=new.patient_id and p.owner_id=new.owner_id) then
  raise exception 'Paciente não pertence à conta informada.';
 end if;
 return new;
end; $$;
drop trigger if exists consultations_patient_owner on public.consultations;
create trigger consultations_patient_owner before insert or update on public.consultations for each row execute function public.check_patient_owner();
drop trigger if exists assessments_patient_owner on public.body_assessments;
create trigger assessments_patient_owner before insert or update on public.body_assessments for each row execute function public.check_patient_owner();
drop trigger if exists exams_patient_owner on public.exams;
create trigger exams_patient_owner before insert or update on public.exams for each row execute function public.check_patient_owner();
drop trigger if exists meal_plans_patient_owner on public.meal_plans;
create trigger meal_plans_patient_owner before insert or update on public.meal_plans for each row execute function public.check_patient_owner();

alter table public.patients enable row level security;
alter table public.consultations enable row level security;
alter table public.body_assessments enable row level security;
alter table public.exams enable row level security;
alter table public.meal_plans enable row level security;
drop policy if exists patients_owner_only on public.patients;
create policy patients_owner_only on public.patients for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
drop policy if exists consultations_owner_only on public.consultations;
create policy consultations_owner_only on public.consultations for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
drop policy if exists body_assessments_owner_only on public.body_assessments;
create policy body_assessments_owner_only on public.body_assessments for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
drop policy if exists exams_owner_only on public.exams;
create policy exams_owner_only on public.exams for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
drop policy if exists meal_plans_owner_only on public.meal_plans;
create policy meal_plans_owner_only on public.meal_plans for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
create index if not exists patients_owner_name_idx on public.patients(owner_id,full_name);
create index if not exists consultations_patient_date_idx on public.consultations(patient_id,occurred_at desc);
create index if not exists assessments_patient_date_idx on public.body_assessments(patient_id,measured_at desc);
create index if not exists exams_patient_date_idx on public.exams(patient_id,exam_date desc);
create index if not exists meal_plans_patient_idx on public.meal_plans(patient_id,created_at desc);

-- Atualização automática dos campos updated_at.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists patients_set_updated_at on public.patients;
create trigger patients_set_updated_at
before update on public.patients
for each row execute function public.set_updated_at();

drop trigger if exists meal_plans_set_updated_at on public.meal_plans;
create trigger meal_plans_set_updated_at
before update on public.meal_plans
for each row execute function public.set_updated_at();

-- Privilégios mínimos para a aplicação autenticada.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.patients to authenticated;
grant select, insert, update, delete on public.consultations to authenticated;
grant select, insert, update, delete on public.body_assessments to authenticated;
grant select, insert, update, delete on public.exams to authenticated;
grant select, insert, update, delete on public.meal_plans to authenticated;
