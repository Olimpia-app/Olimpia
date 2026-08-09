INSERT INTO public.profiles (id, username, display_name, user_type)
VALUES ('c74f11d6-6474-40ae-953f-a8c085dcbbdd', 'olimpia_admin', 'Administrador', 'admin')
ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username, display_name = EXCLUDED.display_name, user_type = EXCLUDED.user_type;

INSERT INTO public.user_roles (user_id, role)
VALUES ('c74f11d6-6474-40ae-953f-a8c085dcbbdd', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;