-- Administración también puede crear y editar jugadas (antes solo coaches).
alter policy "coach de wehunt acceso total" on jugadas_playbooks using (es_coach_wehunt() or app_es_admin()) with check (es_coach_wehunt() or app_es_admin());
alter policy "coach de wehunt acceso total" on jugadas_items using (es_coach_wehunt() or app_es_admin()) with check (es_coach_wehunt() or app_es_admin());
alter policy "coach de wehunt acceso total" on jugadas_categorias using (es_coach_wehunt() or app_es_admin()) with check (es_coach_wehunt() or app_es_admin());
alter policy "coach de wehunt acceso total" on jugadas_item_categorias using (es_coach_wehunt() or app_es_admin()) with check (es_coach_wehunt() or app_es_admin());
