
CREATE TABLE public.olympiad_events_db (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL,
  type TEXT NOT NULL,
  label TEXT,
  start_date DATE NOT NULL,
  end_date DATE,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.olympiad_events_db TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.olympiad_events_db TO authenticated;
GRANT ALL ON public.olympiad_events_db TO service_role;
ALTER TABLE public.olympiad_events_db ENABLE ROW LEVEL SECURITY;
CREATE POLICY "oe select all" ON public.olympiad_events_db FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "oe write admin" ON public.olympiad_events_db FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  olympiad_slug TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT,
  kind TEXT NOT NULL DEFAULT 'link',
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.materials TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.materials TO authenticated;
GRANT ALL ON public.materials TO service_role;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mat select all" ON public.materials FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "mat write admin" ON public.materials FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  olympiad_slug TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.announcements TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT ALL ON public.announcements TO service_role;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "an select all" ON public.announcements FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "an write admin" ON public.announcements FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
