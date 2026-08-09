ALTER TABLE public.schools
ADD COLUMN IF NOT EXISTS audience_levels text[] NOT NULL DEFAULT ARRAY['Fundamental I','Fundamental II','Ensino Médio']::text[];