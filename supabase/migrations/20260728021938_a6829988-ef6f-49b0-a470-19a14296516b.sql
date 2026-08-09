CREATE TABLE public.user_olympiads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE,
  scope text NOT NULL DEFAULT 'user',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_olympiads_scope_check CHECK (scope IN ('user','school')),
  CONSTRAINT user_olympiads_owner_slug_key UNIQUE (owner_id, slug)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_olympiads TO authenticated;
GRANT ALL ON public.user_olympiads TO service_role;

ALTER TABLE public.user_olympiads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their own olympiads"
ON public.user_olympiads FOR ALL TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

CREATE POLICY "School members can view school-scoped olympiads"
ON public.user_olympiads FOR SELECT TO authenticated
USING (
  scope = 'school'
  AND school_id IS NOT NULL
  AND (
    school_id = public.user_school_id(auth.uid())
    OR public.is_school_owner(auth.uid(), school_id)
  )
);

CREATE TRIGGER update_user_olympiads_updated_at
BEFORE UPDATE ON public.user_olympiads
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX user_olympiads_school_idx ON public.user_olympiads (school_id) WHERE scope = 'school';