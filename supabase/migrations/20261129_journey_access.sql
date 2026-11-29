begin;
create table if not exists public.everwesty_owner (
  singleton boolean primary key default true check(singleton),
  user_id uuid unique not null references auth.users(id) on delete cascade
);
create table if not exists public.journey_modules (
  user_id uuid not null references auth.users(id) on delete cascade,
  journey_id text not null,
  essays boolean not null default false,
  primary key(user_id,journey_id)
);
alter table public.everwesty_owner enable row level security;
alter table public.journey_modules enable row level security;
revoke all on public.everwesty_owner,public.journey_modules from public, anon, authenticated;
grant select on public.everwesty_owner to authenticated;
grant select,insert,update,delete on public.journey_modules to authenticated;
drop policy if exists owner_identity on public.everwesty_owner;
create policy owner_identity on public.everwesty_owner for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists module_read on public.journey_modules;
create policy module_read on public.journey_modules for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.everwesty_owner));
drop policy if exists module_admin on public.journey_modules;
create policy module_admin on public.journey_modules for all to authenticated using(exists(select 1 from public.everwesty_owner)) with check(exists(select 1 from public.everwesty_owner));

alter table public.journey_modules add column if not exists settings jsonb not null default '{}'::jsonb;
create table if not exists public.journey_module_history (
  revision bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  changed_by uuid, user_id uuid not null, journey_id text not null, settings jsonb not null, essays boolean not null
);
alter table public.journey_module_history enable row level security;
revoke all on public.journey_module_history from public,anon,authenticated;
grant select on public.journey_module_history to authenticated;
drop policy if exists owner_history on public.journey_module_history;
create policy owner_history on public.journey_module_history for select to authenticated using(exists(select 1 from public.everwesty_owner));
create or replace function public.archive_journey_settings() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.journey_module_history(changed_by,user_id,journey_id,settings,essays)
    values(auth.uid(),new.user_id,new.journey_id,new.settings,new.essays);
  return new;
end $$;
revoke all on function public.archive_journey_settings() from public,anon,authenticated;
drop trigger if exists archive_settings on public.journey_modules;
create trigger archive_settings after insert or update on public.journey_modules for each row execute function public.archive_journey_settings();

-- Keep stored essays readable when the module is disabled and reject changes to
-- those records from older clients or direct REST writes.
create or replace function public.guard_optional_modules() returns trigger language plpgsql set search_path='' as $$
declare j jsonb; previous jsonb;
begin
  if auth.uid() is null then return new; end if;
  for j in select value from jsonb_array_elements(coalesce(new.data->'everests','[]'::jsonb)) loop
    previous:=null;
    if tg_op='UPDATE' then
      if old.data ? 'topics' and j->>'id'='medicina' then
        previous:=jsonb_build_object('data',old.data);
      else
        select value into previous from jsonb_array_elements(coalesce(old.data->'everests','[]'::jsonb)) where value->>'id'=j->>'id';
      end if;
    end if;
    if previous is not null and (
      coalesce(previous->'data'->'essays','[]'::jsonb) is distinct from coalesce(j->'data'->'essays','[]'::jsonb)
      or previous->'data'->'driveUrl' is distinct from j->'data'->'driveUrl'
    ) then
      if not exists(select 1 from public.journey_modules m where m.user_id=new.user_id and m.journey_id=j->>'id' and m.essays) then raise exception 'Módulo de redações desativado' using errcode='42501'; end if;
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists guard_modules on public.study_states;
create trigger guard_modules before insert or update on public.study_states for each row execute function public.guard_optional_modules();
commit;
