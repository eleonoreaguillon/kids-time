-- set_project_share_password : refuse les appels sans connexion.
-- Avant : "v_owner <> auth.uid()" valait NULL quand auth.uid() etait NULL,
-- donc un appel anonyme n'etait pas bloque.
-- A executer apres 2026-05-31_hash_share_password.sql.

CREATE OR REPLACE FUNCTION public.set_project_share_password(p_project_id uuid, p_password text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_owner uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'unauthorized';
  END IF;

  SELECT user_id INTO v_owner FROM projects WHERE id = p_project_id;
  IF v_owner IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'unauthorized';
  END IF;

  IF p_password IS NULL OR p_password = '' THEN
    UPDATE projects SET share_password = NULL WHERE id = p_project_id;
  ELSE
    UPDATE projects
    SET share_password = crypt(p_password, gen_salt('bf', 10))
    WHERE id = p_project_id;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_project_share_password(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_project_share_password(uuid, text) TO authenticated;
