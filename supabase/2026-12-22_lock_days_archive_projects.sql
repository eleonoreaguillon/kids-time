-- Bouclage des journees et archivage des projets.
-- A executer AVANT de deployer le code qui les utilise.

ALTER TABLE shooting_days ADD COLUMN IF NOT EXISTS locked_at timestamptz;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS archived boolean NOT NULL DEFAULT false;

-- Une journee bouclee ne change plus, meme si un telephone reste sur une
-- ancienne version ou renvoie des donnees saisies hors-ligne. Seule
-- l'annulation du bouclage (locked_at remis a NULL) la rouvre.
CREATE OR REPLACE FUNCTION public.protect_locked_day()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.locked_at IS NOT NULL AND NEW.locked_at IS NOT NULL THEN
      RETURN OLD;
    END IF;
  ELSIF EXISTS (
    SELECT 1 FROM shooting_days
    WHERE project_id = NEW.project_id AND date = NEW.date
      AND locked_at IS NOT NULL AND id <> NEW.id
  ) THEN
    RETURN NULL; -- pas de doublon d'une journee bouclee
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_locked_day ON shooting_days;
CREATE TRIGGER protect_locked_day
  BEFORE INSERT OR UPDATE ON shooting_days
  FOR EACH ROW EXECUTE FUNCTION public.protect_locked_day();
