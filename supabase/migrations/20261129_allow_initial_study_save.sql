begin;

-- The first version of this trigger treated the initial study-state insert as
-- an optional-module change. That blocked the first attendance/progress save.
-- Keep the guard, but only compare optional data when a previous journey exists.
create or replace function public.guard_optional_modules() returns trigger
language plpgsql set search_path='' as $$
declare
  j jsonb;
  previous jsonb;
begin
  if auth.uid() is null then
    return new;
  end if;

  for j in select value from jsonb_array_elements(coalesce(new.data->'everests', '[]'::jsonb)) loop
    previous := null;

    if tg_op = 'UPDATE' then
      if old.data ? 'topics' and j->>'id' = 'medicina' then
        previous := jsonb_build_object('data', old.data);
      else
        select value into previous
        from jsonb_array_elements(coalesce(old.data->'everests', '[]'::jsonb))
        where value->>'id' = j->>'id';
      end if;
    end if;

    if previous is not null and (
      coalesce(previous->'data'->'essays', '[]'::jsonb)
        is distinct from coalesce(j->'data'->'essays', '[]'::jsonb)
      or previous->'data'->'driveUrl' is distinct from j->'data'->'driveUrl'
    ) then
      if not exists (
        select 1 from public.journey_modules m
        where m.user_id = new.user_id
          and m.journey_id = j->>'id'
          and m.essays
      ) then
        raise exception 'Módulo de redações desativado' using errcode = '42501';
      end if;
    end if;
  end loop;

  return new;
end $$;

drop trigger if exists guard_modules on public.study_states;
create trigger guard_modules
before insert or update on public.study_states
for each row execute function public.guard_optional_modules();

commit;
