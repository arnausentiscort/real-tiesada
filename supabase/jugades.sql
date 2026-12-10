create table if not exists jugades_marques (
  id text primary key,
  mark text check (mark in ('mola', 'cagada', 'malgravada', 'no')),
  crop real default 0.5,
  start_s real,
  end_s real,
  title text,
  kind text,
  stars int default 0,
  updated_at timestamptz default now()
);

alter table jugades_marques enable row level security;

create policy "jugades llegir" on jugades_marques for select to anon using (true);
create policy "jugades escriure" on jugades_marques for insert to anon with check (true);
create policy "jugades canviar" on jugades_marques for update to anon using (true) with check (true);
