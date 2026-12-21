-- La lista blanca jugadas_coaches quedó redundante: WeHunt ya tiene su propio
-- alta de coaches (cuentas con correo @coaches.wolverines.mx, ver
-- wehunt/index.html). Ahora el editor de jugadas confía en ese mismo criterio
-- en vez de mantener un alta aparte.
create function es_coach_wehunt() returns boolean
  language sql stable security definer set search_path = public
  as $$ select coalesce((auth.jwt() ->> 'email') like '%@coaches.wolverines.mx', false) $$;

drop policy "coach registrado acceso total" on jugadas_playbooks;
drop policy "coach registrado acceso total" on jugadas_items;
drop policy "coach registrado acceso total" on jugadas_categorias;
drop policy "coach registrado acceso total" on jugadas_item_categorias;

create policy "coach de wehunt acceso total" on jugadas_playbooks for all to authenticated
  using (es_coach_wehunt()) with check (es_coach_wehunt());
create policy "coach de wehunt acceso total" on jugadas_items for all to authenticated
  using (es_coach_wehunt()) with check (es_coach_wehunt());
create policy "coach de wehunt acceso total" on jugadas_categorias for all to authenticated
  using (es_coach_wehunt()) with check (es_coach_wehunt());
create policy "coach de wehunt acceso total" on jugadas_item_categorias for all to authenticated
  using (es_coach_wehunt()) with check (es_coach_wehunt());

drop table jugadas_coaches;
