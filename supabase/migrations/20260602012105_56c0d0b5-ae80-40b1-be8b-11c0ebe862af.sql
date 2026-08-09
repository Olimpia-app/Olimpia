
-- 1. Extend profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username text UNIQUE,
  ADD COLUMN IF NOT EXISTS email_internal text,
  ADD COLUMN IF NOT EXISTS cidade text,
  ADD COLUMN IF NOT EXISTS estado text;

CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- 2. Update handle_new_user to also capture username, email_internal, cidade, estado
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _is_admin BOOLEAN;
  _user_type TEXT;
  _school_id UUID;
  _grade TEXT;
  _interests TEXT[];
  _username TEXT;
  _cidade TEXT;
  _estado TEXT;
BEGIN
  _user_type := NEW.raw_user_meta_data->>'user_type';
  _school_id := NULLIF(NEW.raw_user_meta_data->>'school_id', '')::UUID;
  _grade := NEW.raw_user_meta_data->>'grade';
  _username := NEW.raw_user_meta_data->>'username';
  _cidade := NEW.raw_user_meta_data->>'cidade';
  _estado := NEW.raw_user_meta_data->>'estado';
  IF NEW.raw_user_meta_data ? 'interests' THEN
    SELECT ARRAY(SELECT jsonb_array_elements_text(NEW.raw_user_meta_data->'interests'))
      INTO _interests;
  ELSE
    _interests := '{}';
  END IF;

  INSERT INTO public.profiles (id, email, email_internal, username, display_name, user_type, school_id, grade, interests, cidade, estado)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'email_real',
    NEW.email,
    _username,
    COALESCE(NEW.raw_user_meta_data->>'display_name', _username, split_part(NEW.email, '@', 1)),
    _user_type,
    _school_id,
    _grade,
    COALESCE(_interests, '{}'),
    _cidade,
    _estado
  )
  ON CONFLICT (id) DO NOTHING;

  SELECT EXISTS(SELECT 1 FROM public.admin_emails WHERE email = NEW.email) INTO _is_admin;
  INSERT INTO public.user_roles (user_id, role)
  VALUES (
    NEW.id,
    CASE
      WHEN _is_admin OR _user_type = 'admin' THEN 'admin'::public.app_role
      WHEN _user_type IN ('escola','professor','aluno') THEN _user_type::public.app_role
      ELSE 'user'::public.app_role
    END
  )
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$function$;

-- 3. Attach trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Helper to lookup internal email from username (security definer to bypass RLS on login)
CREATE OR REPLACE FUNCTION public.email_for_username(_username text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email_internal FROM public.profiles WHERE username = _username LIMIT 1
$$;

GRANT EXECUTE ON FUNCTION public.email_for_username(text) TO anon, authenticated;

-- 5. school_settings table
CREATE TABLE IF NOT EXISTS public.school_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  olympiad_id text NOT NULL,
  inscrita boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid,
  UNIQUE(school_id, olympiad_id)
);

GRANT SELECT ON public.school_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.school_settings TO authenticated;
GRANT ALL ON public.school_settings TO service_role;

ALTER TABLE public.school_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "school_settings_select_all"
  ON public.school_settings FOR SELECT
  USING (true);

CREATE POLICY "school_settings_admin_write"
  ON public.school_settings FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "school_settings_escola_write"
  ON public.school_settings FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.schools s
      WHERE s.id = school_settings.school_id
        AND s.created_by = auth.uid()
        AND public.has_role(auth.uid(), 'escola'::app_role)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.schools s
      WHERE s.id = school_settings.school_id
        AND s.created_by = auth.uid()
        AND public.has_role(auth.uid(), 'escola'::app_role)
    )
  );

CREATE POLICY "school_settings_professor_write"
  ON public.school_settings FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.school_id = school_settings.school_id
        AND public.has_role(auth.uid(), 'professor'::app_role)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.school_id = school_settings.school_id
        AND public.has_role(auth.uid(), 'professor'::app_role)
    )
  );

-- 6. Ensure admin_emails contains the seed admin so the trigger flags it admin
INSERT INTO public.admin_emails(email) VALUES ('olimpia_admin@olimpia.internal')
  ON CONFLICT DO NOTHING;
