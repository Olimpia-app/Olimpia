
-- 1) Permitir que visitantes não autenticados vejam a lista de escolas (necessário no cadastro)
DROP POLICY IF EXISTS schools_select_authenticated ON public.schools;
CREATE POLICY schools_select_public ON public.schools FOR SELECT TO anon, authenticated USING (true);
GRANT SELECT ON public.schools TO anon;

-- 2) Garantir que o trigger handle_new_user esteja anexado a auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3) Registrar e-mail de admin (o trigger consulta esta tabela)
INSERT INTO public.admin_emails (email) VALUES ('olimpia_admin@olimpia.internal') ON CONFLICT DO NOTHING;

-- 4) Recriar usuário admin olimpia_admin / Adm@Olimpia2026!
DO $$
DECLARE _uid uuid := gen_random_uuid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'olimpia_admin@olimpia.internal') THEN
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token,
      email_change, email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', _uid, 'authenticated', 'authenticated',
      'olimpia_admin@olimpia.internal',
      crypt('Adm@Olimpia2026!', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('username','olimpia_admin','display_name','Admin Olímpia','user_type','admin'),
      now(), now(), '', '', '', ''
    );
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (
      gen_random_uuid(), _uid,
      jsonb_build_object('sub', _uid::text, 'email', 'olimpia_admin@olimpia.internal'),
      'email', _uid::text, now(), now(), now()
    );
  END IF;
END $$;
