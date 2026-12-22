-- Stage 2 Multilingual Service Translations (KA -> EN + RU)
-- Mechanics keep creating and editing services exclusively in Georgian with zero UI changes.
-- Periodic AI batch jobs (scripts/translate-services-ai.mjs) populate public.service_translations
-- (and optional convenience columns on mechanic_services) without affecting existing PostgREST queries.

CREATE TABLE IF NOT EXISTS public.service_translations (
  service_id integer PRIMARY KEY REFERENCES public.mechanic_services(id) ON DELETE CASCADE,
  name_en text,
  name_ru text,
  description_en text,
  description_ru text,
  source_hash text,
  translated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_translations_translated_at
  ON public.service_translations (translated_at DESC);

ALTER TABLE public.service_translations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'service_translations'
      AND policyname = 'Public can read service translations'
  ) THEN
    CREATE POLICY "Public can read service translations"
      ON public.service_translations
      FOR SELECT
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'service_translations'
      AND policyname = 'Admins can manage service translations'
  ) THEN
    CREATE POLICY "Admins can manage service translations"
      ON public.service_translations
      FOR ALL
      USING (
        EXISTS (
          SELECT 1 FROM public.profiles
          WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.profiles
          WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
        )
      );
  END IF;
END $$;

-- Optional convenience columns on mechanic_services (nullable, non-breaking)
ALTER TABLE public.mechanic_services
  ADD COLUMN IF NOT EXISTS name_en text,
  ADD COLUMN IF NOT EXISTS name_ru text,
  ADD COLUMN IF NOT EXISTS description_en text,
  ADD COLUMN IF NOT EXISTS description_ru text,
  ADD COLUMN IF NOT EXISTS translated_at timestamptz;
