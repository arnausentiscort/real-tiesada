-- Gala del Tiesador d'Or · Supabase
-- A cegues: les taules no tenen cap política (RLS activat), així que ningú
-- les pot llegir des de la web ni amb la clau anon. Tot passa per funcions.
-- Els vots només es compten quan la gala és oberta.

create table if not exists gala_voters (
  name text primary key,
  code text unique not null
);

create table if not exists gala_votes (
  voter text not null references gala_voters(name),
  award text not null,
  picks text[] not null,
  created_at timestamptz default now(),
  primary key (voter, award)
);

create table if not exists gala_config (
  id int primary key default 1 check (id = 1),
  open boolean not null default false,
  opened_at timestamptz,
  admin_code text not null
);

alter table gala_voters enable row level security;
alter table gala_votes  enable row level security;
alter table gala_config enable row level security;

-- Qui ets, a partir del codi
create or replace function gala_login(p_code text) returns text
language sql security definer set search_path = public as $$
  select name from gala_voters where code = upper(trim(p_code));
$$;

-- Els teus vots (només els teus)
create or replace function gala_my_votes(p_code text)
returns table(award text, picks text[])
language sql security definer set search_path = public as $$
  select v.award, v.picks from gala_votes v
  join gala_voters u on u.name = v.voter
  where u.code = upper(trim(p_code));
$$;

-- Votar (o canviar el vot) mentre la votació és oberta
create or replace function gala_vote(p_code text, p_award text, p_picks text[]) returns void
language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  select name into v_name from gala_voters where code = upper(trim(p_code));
  if v_name is null then raise exception 'Codi incorrecte'; end if;
  if (select open from gala_config where id = 1) then raise exception 'La votació ja és tancada'; end if;
  if p_picks is null or array_length(p_picks, 1) not between 1 and 3 then raise exception 'Vot buit'; end if;
  if v_name = any(p_picks) then raise exception 'No et pots votar a tu mateix'; end if;
  if (select count(distinct x) from unnest(p_picks) x) <> array_length(p_picks, 1) then raise exception 'Vot repetit'; end if;
  insert into gala_votes(voter, award, picks) values (v_name, p_award, p_picks)
  on conflict (voter, award) do update set picks = excluded.picks, created_at = now();
end $$;

-- Recompte: quanta gent ha votat (no què)
create or replace function gala_status() returns json
language sql security definer set search_path = public as $$
  select json_build_object(
    'open',   (select open from gala_config where id = 1),
    'voters', (select count(distinct voter) from gala_votes),
    'total',  (select count(*) from gala_voters),
    'done',   (select coalesce(json_agg(voter order by voter), '[]'::json) from (select distinct voter from gala_votes) d)
  );
$$;

-- Tancar la votació i obrir la gala (codi d'admin)
create or replace function gala_open(p_admin text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update gala_config set open = true, opened_at = now() where id = 1 and admin_code = p_admin;
  return found;
end $$;

-- Puntuació d'un premi: or 3, plata 2, bronze 1 (un sol vot = 1)
create or replace function gala_ranking(p_award text)
returns table(pick text, points int, firsts int)
language sql security definer set search_path = public as $$
  select p.pick,
         sum(case when array_length(v.picks, 1) = 1 then 1 else 4 - p.pos end)::int as points,
         sum(case when p.pos = 1 then 1 else 0 end)::int as firsts
  from gala_votes v, unnest(v.picks) with ordinality as p(pick, pos)
  where v.award = p_award
  group by p.pick;
$$;
revoke execute on function gala_ranking(text) from public, anon, authenticated;

-- Finalistes d'un premi, en ordre alfabètic (no delata res). Empats al tall: entren tots
create or replace function gala_finalists(p_award text, p_n int)
returns table(pick text)
language sql security definer set search_path = public as $$
  with r as (select * from gala_ranking(p_award)),
       cut as (select points from r order by points desc offset greatest(p_n, 1) - 1 limit 1)
  select r.pick from r
  where (select open from gala_config where id = 1)
    and r.points >= coalesce((select points from cut), 0)
  order by r.pick;
$$;

-- El sobre: el guanyador (o els guanyadors si hi ha empat perfecte)
create or replace function gala_winner(p_award text)
returns table(pick text, points int)
language sql security definer set search_path = public as $$
  with r as (select * from gala_ranking(p_award)),
       top as (select points, firsts from r order by points desc, firsts desc limit 1)
  select r.pick, r.points from r, top
  where (select open from gala_config where id = 1)
    and r.points = top.points and r.firsts = top.firsts
  order by r.pick;
$$;

grant execute on function gala_login(text), gala_my_votes(text), gala_vote(text, text, text[]),
  gala_status(), gala_open(text), gala_finalists(text, int), gala_winner(text) to anon;

-- Comentaris de la versió de prova (no són secrets: es poden llegir)
create table if not exists gala_feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  who text,
  screen text,
  text text not null check (length(text) between 1 and 1000)
);
alter table gala_feedback enable row level security;
drop policy if exists gala_feedback_insert on gala_feedback;
drop policy if exists gala_feedback_read on gala_feedback;
create policy gala_feedback_insert on gala_feedback for insert to anon with check (true);
create policy gala_feedback_read on gala_feedback for select to anon using (true);
