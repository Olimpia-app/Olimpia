
-- 1) Ensure the trigger exists on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2) Make sure the admin email is registered
INSERT INTO public.admin_emails (email)
VALUES ('olimpia_admin@olimpia.internal')
ON CONFLICT DO NOTHING;

-- 3) Create the admin user in auth.users if not present
DO $$
DECLARE
  v_uid uuid;
BEGIN
  SELECT id INTO v_uid FROM auth.users WHERE email = 'olimpia_admin@olimpia.internal';
  IF v_uid IS NULL THEN
    v_uid := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'olimpia_admin@olimpia.internal',
      crypt('Adm@Olimpia2026!', gen_salt('bf')),
      now(),
      jsonb_build_object('provider','email','providers',ARRAY['email']),
      jsonb_build_object(
        'username','olimpia_admin',
        'display_name','Administrador Olímpia',
        'user_type','admin'
      ),
      now(), now(), '', '', '', ''
    );
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (
      gen_random_uuid(), v_uid,
      jsonb_build_object('sub', v_uid::text, 'email', 'olimpia_admin@olimpia.internal'),
      'email', v_uid::text, now(), now(), now()
    );
  ELSE
    -- Reset password to the requested one in case it already exists
    UPDATE auth.users
    SET encrypted_password = crypt('Adm@Olimpia2026!', gen_salt('bf')),
        email_confirmed_at = COALESCE(email_confirmed_at, now()),
        updated_at = now()
    WHERE id = v_uid;
  END IF;

  -- Ensure profile + admin role for admin
  INSERT INTO public.profiles (id, email_internal, username, display_name, user_type)
  VALUES (v_uid, 'olimpia_admin@olimpia.internal', 'olimpia_admin', 'Administrador Olímpia', 'admin')
  ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    display_name = COALESCE(public.profiles.display_name, EXCLUDED.display_name),
    user_type = 'admin';

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_uid, 'admin'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;
END $$;

-- 4) Backfill any existing auth.users that don't have a profile/role yet
DO $$
DECLARE
  r RECORD;
  v_is_admin BOOLEAN;
  v_user_type TEXT;
  v_role public.app_role;
BEGIN
  FOR r IN
    SELECT u.id, u.email, u.raw_user_meta_data AS meta
    FROM auth.users u
    LEFT JOIN public.profiles p ON p.id = u.id
    WHERE p.id IS NULL
  LOOP
    v_user_type := r.meta->>'user_type';
    INSERT INTO public.profiles (id, email, email_internal, username, display_name, user_type, school_id, cidade, estado)
    VALUES (
      r.id,
      r.meta->>'email_real',
      r.email,
      r.meta->>'username',
      COALESCE(r.meta->>'display_name', r.meta->>'username', split_part(r.email,'@',1)),
      v_user_type,
      NULLIF(r.meta->>'school_id','')::uuid,
      r.meta->>'cidade',
      r.meta->>'estado'
    )
    ON CONFLICT (id) DO NOTHING;

    SELECT EXISTS(SELECT 1 FROM public.admin_emails WHERE email = r.email) INTO v_is_admin;
    v_role := CASE
      WHEN v_is_admin OR v_user_type = 'admin' THEN 'admin'::public.app_role
      WHEN v_user_type IN ('escola','professor','aluno') THEN v_user_type::public.app_role
      ELSE 'user'::public.app_role
    END;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (r.id, v_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END LOOP;
END $$;
