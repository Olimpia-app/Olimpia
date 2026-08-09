CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role public.app_role := 'user'::public.app_role;
  requested_school uuid := NULL;
  normalized_username text;
  school_name text;
BEGIN
  IF NEW.raw_user_meta_data ->> 'user_type' IN ('admin', 'escola', 'professor', 'aluno', 'user') THEN
    requested_role := (NEW.raw_user_meta_data ->> 'user_type')::public.app_role;
  END IF;

  IF COALESCE(NEW.raw_user_meta_data ->> 'school_id', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' THEN
    requested_school := (NEW.raw_user_meta_data ->> 'school_id')::uuid;
  END IF;

  normalized_username := lower(COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'username'), ''), split_part(NEW.email, '@', 1), NEW.id::text));
  school_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''), normalized_username);

  INSERT INTO public.profiles (id, username, display_name, email, user_type, school_id, cidade, estado)
  VALUES (
    NEW.id,
    normalized_username,
    NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'email_real'), ''),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'user_type'), ''),
    requested_school,
    NULLIF(trim(NEW.raw_user_meta_data ->> 'cidade'), ''),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'estado'), '')
  )
  ON CONFLICT (id) DO UPDATE
  SET username = EXCLUDED.username,
      display_name = EXCLUDED.display_name,
      email = EXCLUDED.email,
      user_type = EXCLUDED.user_type,
      school_id = EXCLUDED.school_id,
      cidade = EXCLUDED.cidade,
      estado = EXCLUDED.estado,
      updated_at = now();

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, requested_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  IF requested_role = 'escola' AND NOT EXISTS (
    SELECT 1 FROM public.schools s WHERE s.created_by = NEW.id
  ) THEN
    INSERT INTO public.schools (name, city, state, created_by)
    VALUES (
      school_name,
      NULLIF(trim(NEW.raw_user_meta_data ->> 'cidade'), ''),
      NULLIF(trim(NEW.raw_user_meta_data ->> 'estado'), ''),
      NEW.id
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_auth_user();

WITH auth_source AS (
  SELECT
    u.id,
    lower(COALESCE(NULLIF(trim(u.raw_user_meta_data ->> 'username'), ''), split_part(u.email, '@', 1), u.id::text)) AS username,
    NULLIF(trim(u.raw_user_meta_data ->> 'display_name'), '') AS display_name,
    NULLIF(trim(u.raw_user_meta_data ->> 'email_real'), '') AS email,
    NULLIF(trim(u.raw_user_meta_data ->> 'user_type'), '') AS user_type,
    CASE
      WHEN COALESCE(u.raw_user_meta_data ->> 'school_id', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        THEN (u.raw_user_meta_data ->> 'school_id')::uuid
      ELSE NULL
    END AS school_id,
    NULLIF(trim(u.raw_user_meta_data ->> 'cidade'), '') AS cidade,
    NULLIF(trim(u.raw_user_meta_data ->> 'estado'), '') AS estado,
    CASE
      WHEN u.raw_user_meta_data ->> 'user_type' IN ('admin', 'escola', 'professor', 'aluno', 'user')
        THEN (u.raw_user_meta_data ->> 'user_type')::public.app_role
      ELSE 'user'::public.app_role
    END AS app_role
  FROM auth.users u
)
INSERT INTO public.profiles (id, username, display_name, email, user_type, school_id, cidade, estado)
SELECT id, username, display_name, email, user_type, school_id, cidade, estado
FROM auth_source
ON CONFLICT (id) DO UPDATE
SET username = EXCLUDED.username,
    display_name = EXCLUDED.display_name,
    email = EXCLUDED.email,
    user_type = EXCLUDED.user_type,
    school_id = EXCLUDED.school_id,
    cidade = EXCLUDED.cidade,
    estado = EXCLUDED.estado,
    updated_at = now();

WITH auth_source AS (
  SELECT
    u.id,
    CASE
      WHEN u.raw_user_meta_data ->> 'user_type' IN ('admin', 'escola', 'professor', 'aluno', 'user')
        THEN (u.raw_user_meta_data ->> 'user_type')::public.app_role
      ELSE 'user'::public.app_role
    END AS app_role
  FROM auth.users u
)
INSERT INTO public.user_roles (user_id, role)
SELECT id, app_role
FROM auth_source
ON CONFLICT (user_id, role) DO NOTHING;

WITH auth_source AS (
  SELECT
    u.id,
    lower(COALESCE(NULLIF(trim(u.raw_user_meta_data ->> 'username'), ''), split_part(u.email, '@', 1), u.id::text)) AS username,
    NULLIF(trim(u.raw_user_meta_data ->> 'display_name'), '') AS display_name,
    NULLIF(trim(u.raw_user_meta_data ->> 'cidade'), '') AS cidade,
    NULLIF(trim(u.raw_user_meta_data ->> 'estado'), '') AS estado,
    CASE
      WHEN u.raw_user_meta_data ->> 'user_type' IN ('admin', 'escola', 'professor', 'aluno', 'user')
        THEN (u.raw_user_meta_data ->> 'user_type')::public.app_role
      ELSE 'user'::public.app_role
    END AS app_role
  FROM auth.users u
)
INSERT INTO public.schools (name, city, state, created_by)
SELECT
  COALESCE(display_name, username),
  cidade,
  estado,
  id
FROM auth_source src
WHERE src.app_role = 'escola'
  AND NOT EXISTS (
    SELECT 1 FROM public.schools s WHERE s.created_by = src.id
  );