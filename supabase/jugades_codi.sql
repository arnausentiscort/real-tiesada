-- Jugades · només qui té el codi pot canviar les marques
-- Tothom les pot continuar veient. Les 70 que ja hi ha no es toquen.
--
-- Com es fa (Supabase → SQL Editor):
--   1. Canvia EL-TEU-CODI per un codi teu, de 8 caràcters o més. Només aquí, no al fitxer del repo.
--   2. Enganxa-ho tot i prem Run.
--   3. A la web, obre les Jugades d'algú, toca «Posa el codi» i escriu el mateix codi (un cop per aparell).

begin;

create table if not exists jugades_config (
  id int primary key default 1 check (id = 1),
  codi text not null check (length(codi) >= 8 and codi <> 'EL-TEU-CODI')
);
alter table jugades_config enable row level security;
revoke all on jugades_config from public, anon, authenticated;

insert into jugades_config (id, codi) values (1, 'EL-TEU-CODI')
on conflict (id) do update set codi = excluded.codi;

create or replace function jugades_desar(p_codi text, p_files jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  if not exists (select 1 from jugades_config where codi = p_codi) then
    perform pg_sleep(1);
    raise exception 'Codi incorrecte';
  end if;
  insert into jugades_marques (id, mark, crop, start_s, end_s, title, kind, stars, updated_at)
  select f.id, f.mark, coalesce(f.crop, 0.5), f.start_s, f.end_s, f.title, f.kind, coalesce(f.stars, 0), coalesce(f.updated_at, now())
  from jsonb_to_recordset(p_files) as f(id text, mark text, crop real, start_s real, end_s real, title text, kind text, stars int, updated_at timestamptz)
  where f.id is not null
  on conflict (id) do update set
    mark = excluded.mark, crop = excluded.crop, start_s = excluded.start_s, end_s = excluded.end_s,
    title = excluded.title, kind = excluded.kind, stars = excluded.stars, updated_at = excluded.updated_at;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

revoke execute on function jugades_desar(text, jsonb) from public;
grant execute on function jugades_desar(text, jsonb) to anon, authenticated;

drop policy if exists "jugades escriure" on jugades_marques;
drop policy if exists "jugades canviar" on jugades_marques;

commit;
