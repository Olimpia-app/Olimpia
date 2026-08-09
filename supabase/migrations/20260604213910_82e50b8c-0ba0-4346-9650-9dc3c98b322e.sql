
CREATE TABLE public.school_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  olympiad_id TEXT NOT NULL,
  inscrita BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, olympiad_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.school_settings TO authenticated;
GRANT SELECT ON public.school_settings TO anon;
GRANT ALL ON public.school_settings TO service_role;
ALTER TABLE public.school_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ss select all" ON public.school_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "ss write owner or admin" ON public.school_settings FOR ALL TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.schools s WHERE s.id = school_settings.school_id AND s.created_by = auth.uid())
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.school_id = school_settings.school_id AND p.user_type = 'professor')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.schools s WHERE s.id = school_settings.school_id AND s.created_by = auth.uid())
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.school_id = school_settings.school_id AND p.user_type = 'professor')
  );

CREATE TABLE public.olympiad_overrides (
  slug TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  deleted BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.olympiad_overrides TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.olympiad_overrides TO authenticated;
GRANT ALL ON public.olympiad_overrides TO service_role;
ALTER TABLE public.olympiad_overrides ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ov select all" ON public.olympiad_overrides FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "ov write admin" ON public.olympiad_overrides FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
