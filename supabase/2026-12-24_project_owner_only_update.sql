-- Seule la personne qui a cree un projet peut modifier sa fiche (nom,
-- parametres, partage, archivage, proprietaire). Les collaborateurs gardent la
-- lecture, et l'ecriture sur les enfants, groupes et journees.

DROP POLICY IF EXISTS projects_update_own ON projects;
CREATE POLICY projects_update_own ON projects
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
