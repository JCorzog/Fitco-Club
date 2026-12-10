-- ============================================================================
-- Orza Guide — Store Compliance Migration (App Store & Google Play)
-- Archivo: supabase/migrations/20261210_store_compliance.sql
-- Rama: feat/store-compliance
--
-- Idempotente: segura para ejecutarse múltiples veces en Supabase SQL Editor.
-- Incluye:
--   1. Columna profiles.deleted_at para anonimización/auditoría de bajas.
--   2. Tabla public.review_reports + políticas RLS explícitas (UGC Apple 1.2).
-- ============================================================================

BEGIN;

-- 1. Columna deleted_at en public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- 2. Tabla de reportes de reseñas (public.review_reports)
CREATE TABLE IF NOT EXISTS public.review_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  reporter_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reason text NOT NULL,
  details text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_review_reports_status_created
  ON public.review_reports (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_review_reports_review_id
  ON public.review_reports (review_id);

ALTER TABLE public.review_reports ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.review_reports TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.review_reports TO authenticated;

-- Usuarios autenticados pueden crear reportes de reseñas (sin permiso de lectura global)
DROP POLICY IF EXISTS "review_reports_insert_authenticated" ON public.review_reports;
CREATE POLICY "review_reports_insert_authenticated"
  ON public.review_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (
    reporter_id IS NULL OR reporter_id = auth.uid()
  );

-- Solo staff de Orza (admin_1, admin_2, auditor, admin) puede consultar reportes
DROP POLICY IF EXISTS "review_reports_select_staff" ON public.review_reports;
CREATE POLICY "review_reports_select_staff"
  ON public.review_reports
  FOR SELECT
  TO authenticated
  USING (public.is_orza_staff());

-- Solo admin_1 / admin_2 pueden actualizar estado (dismissed / resolved)
DROP POLICY IF EXISTS "review_reports_update_admins" ON public.review_reports;
CREATE POLICY "review_reports_update_admins"
  ON public.review_reports
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin_1', 'admin_2', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin_1', 'admin_2', 'admin')
    )
  );

COMMIT;
