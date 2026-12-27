-- NutriQuali: esquema do banco (projeto Supabase próprio, "NutriQuali Sistema").
create table if not exists public.nutri_patients (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 full_name text not null, birth_date date, sex text, phone text, email text, goals text, allergies text, restrictions text, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.nutri_patients add column if not exists birth_date date;
alter table public.nutri_patients add column if not exists sex text;
alter table public.nutri_patients add column if not exists phone text;
alter table public.nutri_patients add column if not exists email text;
alter table public.nutri_patients add column if not exists goals text;
alter table public.nutri_patients add column if not exists allergies text;
alter table public.nutri_patients add column if not exists restrictions text;
alter table public.nutri_patients add column if not exists notes text;
alter table public.nutri_patients add column if not exists updated_at timestamptz not null default now();

create table if not exists public.nutri_consultations (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 patient_id uuid not null references public.nutri_patients(id) on delete cascade, occurred_at timestamptz not null default now(),
 anamnesis jsonb not null default '{}'::jsonb, clinical_notes text, created_at timestamptz not null default now()
);
create table if not exists public.nutri_body_assessments (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 patient_id uuid not null references public.nutri_patients(id) on delete cascade, consultation_id uuid references public.nutri_consultations(id) on delete set null,
 measured_at date not null default current_date, weight_kg numeric(6,2), height_cm numeric(6,2), waist_cm numeric(6,2),
 hip_cm numeric(6,2), body_fat_pct numeric(5,2), notes text, created_at timestamptz not null default now()
);
create table if not exists public.nutri_exams (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 patient_id uuid not null references public.nutri_patients(id) on delete cascade, exam_date date, title text not null,
 file_path text, results jsonb not null default '{}'::jsonb, notes text, created_at timestamptz not null default now()
);
create table if not exists public.nutri_meal_plans (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 patient_id uuid not null references public.nutri_patients(id) on delete cascade, title text not null, start_date date, end_date date,
 energy_kcal numeric(8,2), macro_targets jsonb not null default '{}'::jsonb, meals jsonb not null default '[]'::jsonb,
 status text not null default 'draft', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create or replace function public.nutri_check_patient_owner() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if not exists(select 1 from public.nutri_patients p where p.id=new.patient_id and p.owner_id=new.owner_id) then
  raise exception 'Paciente não pertence à conta informada.';
 end if;
 return new;
end; $$;
drop trigger if exists consultations_patient_owner on public.nutri_consultations;
create trigger consultations_patient_owner before insert or update on public.nutri_consultations for each row execute function public.nutri_check_patient_owner();
drop trigger if exists assessments_patient_owner on public.nutri_body_assessments;
create trigger assessments_patient_owner before insert or update on public.nutri_body_assessments for each row execute function public.nutri_check_patient_owner();
drop trigger if exists exams_patient_owner on public.nutri_exams;
create trigger exams_patient_owner before insert or update on public.nutri_exams for each row execute function public.nutri_check_patient_owner();
drop trigger if exists meal_plans_patient_owner on public.nutri_meal_plans;
create trigger meal_plans_patient_owner before insert or update on public.nutri_meal_plans for each row execute function public.nutri_check_patient_owner();

alter table public.nutri_patients enable row level security;
alter table public.nutri_consultations enable row level security;
alter table public.nutri_body_assessments enable row level security;
alter table public.nutri_exams enable row level security;
alter table public.nutri_meal_plans enable row level security;
drop policy if exists patients_owner_only on public.nutri_patients;
create policy patients_owner_only on public.nutri_patients for all to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
drop policy if exists consultations_owner_only on public.nutri_consultations;
create policy consultations_owner_only on public.nutri_consultations for all to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
drop policy if exists body_assessments_owner_only on public.nutri_body_assessments;
create policy body_assessments_owner_only on public.nutri_body_assessments for all to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
drop policy if exists exams_owner_only on public.nutri_exams;
create policy exams_owner_only on public.nutri_exams for all to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
drop policy if exists meal_plans_owner_only on public.nutri_meal_plans;
create policy meal_plans_owner_only on public.nutri_meal_plans for all to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
create index if not exists nutri_patients_owner_name_idx on public.nutri_patients(owner_id,full_name);
create index if not exists nutri_consultations_patient_date_idx on public.nutri_consultations(patient_id,occurred_at desc);
create index if not exists nutri_assessments_patient_date_idx on public.nutri_body_assessments(patient_id,measured_at desc);
create index if not exists nutri_exams_patient_date_idx on public.nutri_exams(patient_id,exam_date desc);
create index if not exists nutri_meal_plans_patient_idx on public.nutri_meal_plans(patient_id,created_at desc);

-- Atualização automática dos campos updated_at.
create or replace function public.nutri_set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists patients_set_updated_at on public.nutri_patients;
create trigger patients_set_updated_at
before update on public.nutri_patients
for each row execute function public.nutri_set_updated_at();

drop trigger if exists meal_plans_set_updated_at on public.nutri_meal_plans;
create trigger meal_plans_set_updated_at
before update on public.nutri_meal_plans
for each row execute function public.nutri_set_updated_at();

-- Privilégios mínimos para a aplicação autenticada.
grant select, insert, update, delete on public.nutri_patients to authenticated;
grant select, insert, update, delete on public.nutri_consultations to authenticated;
grant select, insert, update, delete on public.nutri_body_assessments to authenticated;
grant select, insert, update, delete on public.nutri_exams to authenticated;
grant select, insert, update, delete on public.nutri_meal_plans to authenticated;


-- ============================================================
-- Versão 1.0: prontuário completo. Pode ser executado de novo
-- sem apagar nem alterar registros existentes.
-- ============================================================
alter table public.nutri_patients add column if not exists active boolean not null default true;
alter table public.nutri_patients add column if not exists consent_at date;

alter table public.nutri_consultations add column if not exists status text not null default 'done';
alter table public.nutri_consultations add column if not exists kind text;
alter table public.nutri_consultations add column if not exists updated_at timestamptz not null default now();
do $$ begin
  alter table public.nutri_consultations add constraint consultations_status_check check (status in ('scheduled','done','canceled'));
exception when duplicate_object then null; end $$;

alter table public.nutri_body_assessments add column if not exists muscle_mass_kg numeric(6,2);
alter table public.nutri_body_assessments add column if not exists circumferences jsonb not null default '{}'::jsonb;
alter table public.nutri_body_assessments add column if not exists skinfolds jsonb not null default '{}'::jsonb;
alter table public.nutri_body_assessments add column if not exists body_fat_method text;

alter table public.nutri_meal_plans add column if not exists guidance text;

create table if not exists public.nutri_energy_calculations (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 patient_id uuid not null references public.nutri_patients(id) on delete cascade,
 calculated_at date not null default current_date, inputs jsonb not null default '{}'::jsonb, results jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create table if not exists public.nutri_professional_profiles (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 full_name text, crn text, phone text, email text, address text, updated_at timestamptz not null default now()
);
create index if not exists nutri_energy_calculations_patient_idx on public.nutri_energy_calculations(patient_id, calculated_at desc);
create index if not exists nutri_consultations_owner_date_idx on public.nutri_consultations(owner_id, occurred_at desc);

drop trigger if exists energy_calculations_patient_owner on public.nutri_energy_calculations;
create trigger energy_calculations_patient_owner before insert or update on public.nutri_energy_calculations for each row execute function public.nutri_check_patient_owner();
drop trigger if exists consultations_set_updated_at on public.nutri_consultations;
create trigger consultations_set_updated_at before update on public.nutri_consultations for each row execute function public.nutri_set_updated_at();
drop trigger if exists professional_profiles_set_updated_at on public.nutri_professional_profiles;
create trigger professional_profiles_set_updated_at before update on public.nutri_professional_profiles for each row execute function public.nutri_set_updated_at();

alter table public.nutri_energy_calculations enable row level security;
alter table public.nutri_professional_profiles enable row level security;
drop policy if exists energy_calculations_owner_only on public.nutri_energy_calculations;
create policy energy_calculations_owner_only on public.nutri_energy_calculations for all to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
drop policy if exists professional_profiles_owner_only on public.nutri_professional_profiles;
create policy professional_profiles_owner_only on public.nutri_professional_profiles for all to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);

grant select, insert, update, delete on public.nutri_energy_calculations to authenticated;
grant select, insert, update, delete on public.nutri_professional_profiles to authenticated;

-- Visitantes sem login não têm acesso a nenhuma tabela.
revoke all on public.nutri_patients, public.nutri_consultations, public.nutri_body_assessments, public.nutri_exams,
  public.nutri_meal_plans, public.nutri_energy_calculations, public.nutri_professional_profiles from anon;
revoke execute on function public.nutri_check_patient_owner() from public, anon, authenticated;

-- Arquivos de exames: bucket privado; cada conta só acessa a própria pasta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nutri-exams', 'nutri-exams', false, 10485760, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists nutri_exams_files_select on storage.objects;
create policy nutri_exams_files_select on storage.objects for select to authenticated using (bucket_id = 'nutri-exams' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists nutri_exams_files_insert on storage.objects;
create policy nutri_exams_files_insert on storage.objects for insert to authenticated with check (bucket_id = 'nutri-exams' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists nutri_exams_files_delete on storage.objects;
create policy nutri_exams_files_delete on storage.objects for delete to authenticated using (bucket_id = 'nutri-exams' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Atendimento on-line: link da videochamada e origem das medidas.
alter table public.nutri_consultations add column if not exists meeting_url text;
alter table public.nutri_professional_profiles add column if not exists meeting_url text;
alter table public.nutri_body_assessments add column if not exists measured_by text;
alter table public.nutri_professional_profiles add column if not exists photo text;

-- Termo de consentimento, cardápios por dia, financeiro e modelos.
alter table public.nutri_patients add column if not exists consent_how text;
alter table public.nutri_patients add column if not exists consent_by text;
alter table public.nutri_professional_profiles add column if not exists crn_region text;
alter table public.nutri_professional_profiles add column if not exists pix_key text;
alter table public.nutri_professional_profiles add column if not exists session_price numeric(10,2);
alter table public.nutri_meal_plans add column if not exists menus jsonb;
create table if not exists public.nutri_payments (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 patient_id uuid not null references public.nutri_patients(id) on delete cascade, description text not null, amount numeric(10,2) not null check (amount > 0),
 due_date date not null, paid_at date, method text, sessions integer, issued_at date not null default current_date, created_at timestamptz not null default now()
);
create table if not exists public.nutri_library (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check (kind in ('plan','meal','guidance','recipe')), title text not null, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index if not exists nutri_payments_patient_idx on public.nutri_payments(patient_id, due_date);
create index if not exists nutri_payments_owner_idx on public.nutri_payments(owner_id, due_date);
create index if not exists nutri_library_owner_idx on public.nutri_library(owner_id, kind);
drop trigger if exists payments_patient_owner on public.nutri_payments;
create trigger payments_patient_owner before insert or update on public.nutri_payments for each row execute function public.nutri_check_patient_owner();
alter table public.nutri_payments enable row level security;
alter table public.nutri_library enable row level security;
drop policy if exists payments_owner_only on public.nutri_payments;
create policy payments_owner_only on public.nutri_payments for all to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
drop policy if exists library_owner_only on public.nutri_library;
create policy library_owner_only on public.nutri_library for all to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
grant select, insert, update, delete on public.nutri_payments, public.nutri_library to authenticated;
revoke all on public.nutri_payments, public.nutri_library from anon;
