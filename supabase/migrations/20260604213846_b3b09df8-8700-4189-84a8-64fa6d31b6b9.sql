
CREATE TABLE public.schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  city TEXT,
  state TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schools TO authenticated;
GRANT SELECT ON public.schools TO anon;
GRANT ALL ON public.schools TO service_role;
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
CREATE POLICY "schools select all" ON public.schools FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "schools insert auth" ON public.schools FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "schools update own or admin" ON public.schools FOR UPDATE TO authenticated USING (auth.uid() = created_by OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "schools delete admin" ON public.schools FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
