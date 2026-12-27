-- No máximo 2 contas, venha o cadastro da tela, da API ou do painel.
create or replace function public.nutri_limit_accounts() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(727401);
 if (select count(*) from auth.users) >= 2 then raise exception 'Limite de contas atingido.'; end if;
 return new;
end; $$;
drop trigger if exists nutri_limit_accounts on auth.users;
create trigger nutri_limit_accounts before insert on auth.users for each row execute function public.nutri_limit_accounts();
create or replace function public.nutri_open_slots() returns integer language sql stable security definer set search_path='' as $$ select greatest(0, 2 - (select count(*) from auth.users))::int $$;
revoke execute on function public.nutri_limit_accounts() from public, anon, authenticated;
revoke execute on function public.nutri_open_slots() from public, anon, authenticated;
grant execute on function public.nutri_open_slots() to service_role;
