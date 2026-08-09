-- Olympiad overrides (admin edits/creates)
CREATE TABLE public.olympiad_overrides (
  slug text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

GRANT SELECT ON public.olympiad_overrides TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.olympiad_overrides TO authenticated;
GRANT ALL ON public.olympiad_overrides TO service_role;

ALTER TABLE public.olympiad_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "olympiad_overrides_select_all"
  ON public.olympiad_overrides FOR SELECT
  USING (true);

CREATE POLICY "olympiad_overrides_admin_insert"
  ON public.olympiad_overrides FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "olympiad_overrides_admin_update"
  ON public.olympiad_overrides FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "olympiad_overrides_admin_delete"
  ON public.olympiad_overrides FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Olympiad events (editable schedule)
CREATE TABLE public.olympiad_events_db (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  type text NOT NULL,
  label text,
  start_date date NOT NULL,
  end_date date,
  sort integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

CREATE INDEX idx_olympiad_events_db_slug ON public.olympiad_events_db(slug);

GRANT SELECT ON public.olympiad_events_db TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.olympiad_events_db TO authenticated;
GRANT ALL ON public.olympiad_events_db TO service_role;

ALTER TABLE public.olympiad_events_db ENABLE ROW LEVEL SECURITY;

CREATE POLICY "olympiad_events_db_select_all"
  ON public.olympiad_events_db FOR SELECT
  USING (true);

CREATE POLICY "olympiad_events_db_admin_insert"
  ON public.olympiad_events_db FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "olympiad_events_db_admin_update"
  ON public.olympiad_events_db FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "olympiad_events_db_admin_delete"
  ON public.olympiad_events_db FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Public read access for existing tables (so logged-out users see admin edits)
DROP POLICY IF EXISTS "materials_select_authenticated" ON public.materials;
CREATE POLICY "materials_select_all"
  ON public.materials FOR SELECT
  USING (true);
GRANT SELECT ON public.materials TO anon;

DROP POLICY IF EXISTS "announcements_select_authenticated" ON public.announcements;
CREATE POLICY "announcements_select_all"
  ON public.announcements FOR SELECT
  USING (true);
GRANT SELECT ON public.announcements TO anon;

DROP POLICY IF EXISTS "olympiad_data_select_authenticated" ON public.olympiad_data;
CREATE POLICY "olympiad_data_select_all"
  ON public.olympiad_data FOR SELECT
  USING (true);
GRANT SELECT ON public.olympiad_data TO anon;

-- Storage: ensure olympiad-banners and materials readable, admin can upload
DO $$ BEGIN
  CREATE POLICY "olympiad_banners_public_read"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'olympiad-banners');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "olympiad_banners_admin_write"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'olympiad-banners' AND public.has_role(auth.uid(), 'admin'::public.app_role));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "olympiad_banners_admin_update"
    ON storage.objects FOR UPDATE TO authenticated
    USING (bucket_id = 'olympiad-banners' AND public.has_role(auth.uid(), 'admin'::public.app_role));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "olympiad_banners_admin_delete"
    ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'olympiad-banners' AND public.has_role(auth.uid(), 'admin'::public.app_role));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- updated_at triggers
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER set_updated_at_olympiad_overrides
  BEFORE UPDATE ON public.olympiad_overrides
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_updated_at_olympiad_events_db
  BEFORE UPDATE ON public.olympiad_events_db
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();