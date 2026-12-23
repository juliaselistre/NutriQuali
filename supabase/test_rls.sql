-- Teste local de isolamento entre contas. NÃO executar no Supabase real.
\set ON_ERROR_STOP on
create role anon; create role authenticated; create schema auth; create schema storage;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text); alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
grant usage on schema auth, storage to authenticated, anon; grant all on storage.objects to authenticated;
\ir schema.sql
\ir schema.sql
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b');
set role authenticated; set test.uid = '00000000-0000-0000-0000-00000000000a';
insert into public.nutri_patients(id,owner_id,full_name) values ('00000000-0000-0000-0000-0000000000a1',auth.uid(),'A');
insert into public.nutri_consultations(owner_id,patient_id) values (auth.uid(),'00000000-0000-0000-0000-0000000000a1');
insert into public.nutri_body_assessments(owner_id,patient_id,circumferences) values (auth.uid(),'00000000-0000-0000-0000-0000000000a1','{"arm":30}');
insert into public.nutri_energy_calculations(owner_id,patient_id) values (auth.uid(),'00000000-0000-0000-0000-0000000000a1');
insert into public.nutri_payments(owner_id,patient_id,description,amount,due_date) values (auth.uid(),'00000000-0000-0000-0000-0000000000a1','x',10,current_date);
insert into public.nutri_library(owner_id,kind,title) values (auth.uid(),'recipe','x');
insert into public.nutri_professional_profiles(owner_id,full_name) values (auth.uid(),'A');
insert into storage.objects(bucket_id,name) values ('nutri-exams', auth.uid()||'/p/x.pdf');
set test.uid = '00000000-0000-0000-0000-00000000000b';
do $$ declare t text; n int; begin
  foreach t in array array['public.nutri_patients','public.nutri_consultations','public.nutri_body_assessments','public.nutri_energy_calculations','public.nutri_professional_profiles','public.nutri_payments','public.nutri_library','storage.objects'] loop
    execute 'select count(*) from '||t into n; if n<>0 then raise exception 'VAZOU: %', t; end if; end loop;
  update public.nutri_patients set full_name='x'; get diagnostics n = row_count; if n<>0 then raise exception 'alterou de outra conta'; end if;
  delete from public.nutri_patients; get diagnostics n = row_count; if n<>0 then raise exception 'apagou de outra conta'; end if;
  begin insert into public.nutri_consultations(owner_id,patient_id) values (auth.uid(),'00000000-0000-0000-0000-0000000000a1'); raise exception 'FALHA vinculo'; exception when raise_exception then if sqlerrm='FALHA vinculo' then raise; end if; end;
  begin insert into public.nutri_patients(owner_id,full_name) values ('00000000-0000-0000-0000-00000000000a','x'); raise exception 'FALHA dono'; exception when insufficient_privilege then null; end;
  begin insert into storage.objects(bucket_id,name) values ('nutri-exams','00000000-0000-0000-0000-00000000000a/p/y.pdf'); raise exception 'FALHA arquivo'; exception when insufficient_privilege then null; end;
end $$;
reset role; set role anon;
do $$ begin perform 1 from public.nutri_patients; raise exception 'FALHA anon'; exception when insufficient_privilege then null; end $$;
reset role; select 'ISOLAMENTO OK' as resultado;
