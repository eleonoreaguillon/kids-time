-- Observations par journee.
-- A executer AVANT de deployer le code qui les utilise.
-- Les anciennes versions de l'appli continuent de fonctionner : le nouveau
-- parametre p_observations est facultatif (NULL = ne rien changer).

ALTER TABLE shooting_days ADD COLUMN IF NOT EXISTS observations text;

DROP FUNCTION IF EXISTS public.apply_day_changes(uuid, uuid, text, jsonb, text[], text[], text[]);

CREATE OR REPLACE FUNCTION public.apply_day_changes(
  p_id uuid,
  p_project_id uuid,
  p_date text,
  p_sessions jsonb,
  p_removed_sessions text[],
  p_add_ids text[],
  p_remove_ids text[],
  p_observations text DEFAULT NULL
)
RETURNS public.shooting_days
LANGUAGE plpgsql
SECURITY INVOKER          -- les regles d'acces (RLS) de la table s'appliquent
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_row shooting_days;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_project_id::text || p_date, 0));

  SELECT id INTO v_id FROM shooting_days WHERE id = p_id;
  IF v_id IS NULL THEN
    SELECT id INTO v_id FROM shooting_days
    WHERE project_id = p_project_id AND date = p_date
    ORDER BY locked_at NULLS LAST LIMIT 1;
  END IF;
  IF v_id IS NULL THEN
    INSERT INTO shooting_days (id, project_id, date, child_ids, sessions)
    VALUES (p_id, p_project_id, p_date, '[]'::jsonb, '{}'::jsonb);
    v_id := p_id;
  END IF;

  UPDATE shooting_days d SET
    observations = COALESCE(p_observations, d.observations),
    sessions = (COALESCE(d.sessions, '{}'::jsonb) - p_removed_sessions) || p_sessions,
    child_ids = (
      SELECT COALESCE(jsonb_agg(u.child ORDER BY u.pos), '[]'::jsonb)
      FROM (
        SELECT a.child, min(a.pos) AS pos
        FROM (
          SELECT e.child, e.pos FROM jsonb_array_elements_text(COALESCE(d.child_ids, '[]'::jsonb)) WITH ORDINALITY AS e(child, pos)
          UNION ALL
          SELECT n.child, 1000000 + n.pos FROM unnest(p_add_ids) WITH ORDINALITY AS n(child, pos)
        ) a
        WHERE NOT (a.child = ANY (p_remove_ids))
        GROUP BY a.child
      ) u
    )
  WHERE d.id = v_id;

  SELECT * INTO v_row FROM shooting_days WHERE id = v_id;
  RETURN v_row;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.apply_day_changes(uuid, uuid, text, jsonb, text[], text[], text[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_day_changes(uuid, uuid, text, jsonb, text[], text[], text[], text) TO authenticated;
