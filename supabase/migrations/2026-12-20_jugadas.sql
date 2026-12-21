-- Editor de jugadas (diagramas de formación + rutas) para coaches. Solo flag
-- football: Ofensiva/Defensiva, sin Equipos Especiales. "equipo" guarda el
-- texto de categoría (mismo catálogo que jugadores.categoria y el array
-- CATEGORIAS de temporada2026/admin_temporada.html), no hay tabla de equipos
-- formal en este proyecto.
--
-- Wolverines no tenía ninguna cuenta de coach real (el admin usa contraseña
-- compartida) — esta migración agrega Auth real solo para este feature:
-- jugadas_coaches es la lista blanca de quién puede entrar (se llena a mano
-- desde el dashboard tras crear la cuenta en Authentication).
create table jugadas_coaches (
  user_id uuid primary key references auth.users(id),
  nombre text not null,
  creado_en timestamptz not null default now()
);

create table jugadas_playbooks (
  id uuid primary key default gen_random_uuid(),
  equipo text not null,
  nombre text not null,
  creado_en timestamptz not null default now()
);

create table jugadas_items (
  id uuid primary key default gen_random_uuid(),
  playbook_id uuid not null references jugadas_playbooks(id) on delete cascade,
  numero integer not null,
  nombre text not null,
  tipo text not null check (tipo in ('ofensiva', 'defensiva')),
  diagrama jsonb not null default '{}'::jsonb,
  notas text,
  notas_posicion jsonb not null default '{}'::jsonb,
  id_personalizado text check (id_personalizado is null or char_length(id_personalizado) <= 4),
  creado_en timestamptz not null default now(),
  creado_por uuid references auth.users(id)
);

create table jugadas_categorias (
  id uuid primary key default gen_random_uuid(),
  playbook_id uuid not null references jugadas_playbooks(id) on delete cascade,
  tipo text not null check (tipo in ('ofensiva', 'defensiva')),
  nombre text not null,
  orden integer not null default 0,
  unique (playbook_id, tipo, nombre)
);

create table jugadas_item_categorias (
  item_id uuid not null references jugadas_items(id) on delete cascade,
  categoria_id uuid not null references jugadas_categorias(id) on delete cascade,
  primary key (item_id, categoria_id)
);

alter table jugadas_coaches enable row level security;
alter table jugadas_playbooks enable row level security;
alter table jugadas_items enable row level security;
alter table jugadas_categorias enable row level security;
alter table jugadas_item_categorias enable row level security;

-- Un coach solo puede ver su propia fila en la lista blanca (para que el
-- frontend confirme su acceso), nunca la de otros.
create policy "ve su propia fila" on jugadas_coaches for select to authenticated
  using (user_id = auth.uid());

create policy "coach registrado acceso total" on jugadas_playbooks for all to authenticated
  using (exists (select 1 from jugadas_coaches where user_id = auth.uid()))
  with check (exists (select 1 from jugadas_coaches where user_id = auth.uid()));

create policy "coach registrado acceso total" on jugadas_items for all to authenticated
  using (exists (select 1 from jugadas_coaches where user_id = auth.uid()))
  with check (exists (select 1 from jugadas_coaches where user_id = auth.uid()));

create policy "coach registrado acceso total" on jugadas_categorias for all to authenticated
  using (exists (select 1 from jugadas_coaches where user_id = auth.uid()))
  with check (exists (select 1 from jugadas_coaches where user_id = auth.uid()));

create policy "coach registrado acceso total" on jugadas_item_categorias for all to authenticated
  using (exists (select 1 from jugadas_coaches where user_id = auth.uid()))
  with check (exists (select 1 from jugadas_coaches where user_id = auth.uid()));
