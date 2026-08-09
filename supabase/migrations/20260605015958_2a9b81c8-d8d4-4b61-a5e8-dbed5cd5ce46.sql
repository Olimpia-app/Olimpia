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
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'email_real', NEW.email)), ''),
    requested_role::text,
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

REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM anon;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM authenticated;