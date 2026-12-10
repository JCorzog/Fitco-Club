-- ============================================================================
-- Orza Guide — Blindaje de Seguridad SQL: Triggers + RLS para profiles y studios
-- Archivo: supabase/migrations/20261210_security_rls_hardening.sql
-- Rama: chore/security-audit
--
-- Idempotente: segura para ejecutarse múltiples veces en Supabase SQL Editor.
-- Objetivo:
--   1. Evitar escalación de privilegios en public.profiles (nadie excepto
--      admin_1 / service_role puede modificar profiles.role o deleted_at, y
--      nadie fuera de staff puede listar perfiles/correos de otros usuarios).
--   2. Proteger campos comerciales y de propiedad en public.studios
--      (plan_tier, plan_status, plan_expires_at, featured_until, owner_id,
--      is_demo, avg_rating y review_count) sin romper /mi-estudio ni la
--      doble firma (admin_1 + admin_2) en /admin.
--   3. Cumplir AGENT_RULES.md (§1.1, §2 y §3).
-- ============================================================================

BEGIN;

-- Asegurar columna deleted_at (usada por /api/account/delete)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;


-- ----------------------------------------------------------------------------
-- 1. Funciones auxiliares RBAC (SECURITY DEFINER, sin recursión RLS)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_orza_admin_1()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role IN ('admin_1', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_orza_admin_writer()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role IN ('admin_1', 'admin_2', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_orza_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role IN ('admin_1', 'admin_2', 'auditor', 'admin')
  );
$$;

-- Actor privilegiado: SQL Editor (postgres/supabase_admin), Auth interno,
-- API server-side con service_role (/api/account/delete), o admin_1.
CREATE OR REPLACE FUNCTION public.is_privileged_db_actor()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
    OR current_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin')
    OR public.is_orza_admin_1();
$$;

GRANT EXECUTE ON FUNCTION public.is_orza_admin_1() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_orza_admin_writer() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_orza_staff() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_privileged_db_actor() TO anon, authenticated;


-- ----------------------------------------------------------------------------
-- 2. Trigger de blindaje sobre public.profiles
--    Impide auto-asignación de roles (ej. role = 'admin_1') o manipulación de
--    deleted_at / id desde cualquier cliente no privilegiado.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.protect_profiles_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_db_actor() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Cualquier alta desde cliente nace siempre como usuario estándar
    NEW.role := 'user';
    NEW.deleted_at := NULL;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'No tienes permiso para modificar el identificador del perfil.'
        USING ERRCODE = '42501';
    END IF;

    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'No tienes permiso para modificar profiles.role.'
        USING ERRCODE = '42501';
    END IF;

    IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
      RAISE EXCEPTION 'No tienes permiso para modificar profiles.deleted_at.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_sensitive_cols ON public.profiles;
CREATE TRIGGER trg_profiles_protect_sensitive_cols
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profiles_sensitive_columns();


-- ----------------------------------------------------------------------------
-- 3. Políticas RLS estrictas (PERMISSIVE + RESTRICTIVE) sobre public.profiles
--    Las políticas RESTRICTIVE garantizan que ninguna política vieja permisiva
--    pueda abrir lectura global de correos ni edición cruzada de perfiles.
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_select_self_or_staff ON public.profiles;
CREATE POLICY profiles_select_self_or_staff
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR public.is_orza_staff()
  );

DROP POLICY IF EXISTS profiles_restrict_select_self_or_staff ON public.profiles;
CREATE POLICY profiles_restrict_select_self_or_staff
  ON public.profiles
  AS RESTRICTIVE
  FOR SELECT
  TO public
  USING (
    auth.uid() = id
    OR public.is_orza_staff()
  );

DROP POLICY IF EXISTS profiles_insert_self ON public.profiles;
CREATE POLICY profiles_insert_self
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = id
    OR public.is_orza_admin_1()
  );

DROP POLICY IF EXISTS profiles_restrict_insert_self ON public.profiles;
CREATE POLICY profiles_restrict_insert_self
  ON public.profiles
  AS RESTRICTIVE
  FOR INSERT
  TO public
  WITH CHECK (
    auth.uid() = id
    OR public.is_orza_admin_1()
  );

DROP POLICY IF EXISTS profiles_update_self_or_admin1 ON public.profiles;
CREATE POLICY profiles_update_self_or_admin1
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id
    OR public.is_orza_admin_1()
  )
  WITH CHECK (
    auth.uid() = id
    OR public.is_orza_admin_1()
  );

DROP POLICY IF EXISTS profiles_restrict_update_self_or_admin1 ON public.profiles;
CREATE POLICY profiles_restrict_update_self_or_admin1
  ON public.profiles
  AS RESTRICTIVE
  FOR UPDATE
  TO public
  USING (
    auth.uid() = id
    OR public.is_orza_admin_1()
  )
  WITH CHECK (
    auth.uid() = id
    OR public.is_orza_admin_1()
  );

DROP POLICY IF EXISTS profiles_restrict_delete_admin1 ON public.profiles;
CREATE POLICY profiles_restrict_delete_admin1
  ON public.profiles
  AS RESTRICTIVE
  FOR DELETE
  TO public
  USING (public.is_orza_admin_1());


-- ----------------------------------------------------------------------------
-- 4. Trigger de blindaje sobre public.studios
--    - service_role / postgres / admin_1: control completo.
--    - Triggers internos anidados (pg_trigger_depth() > 1, p.ej. recálculo de
--      avg_rating al publicar una reseña): permitidos sin bloqueo.
--    - admin_2: puede dar de alta estudios en plan 'free' (desde solicitudes)
--      y actualizar plan_tier/plan_status/featured_until al firmar aprobaciones,
--      pero NO puede reasignar owner_id ni alterar avg_rating/is_demo.
--    - Dueño del estudio (owner_id = auth.uid()): puede editar datos operativos
--      en /mi-estudio, pero NO puede alterar plan_tier, plan_status,
--      plan_expires_at, featured_until, owner_id, is_demo, avg_rating ni
--      review_count.
--    Nota: usa to_jsonb(OLD/NEW) para ser 100% compatible aunque alguna columna
--    opcional (ej. review_count) no exista en tu esquema actual.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.protect_studios_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old jsonb;
  v_new jsonb;
  v_col text;
BEGIN
  -- Permitir actores privilegiados y triggers internos de BD (ej. recálculo de rating)
  IF public.is_privileged_db_actor() OR pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NOT public.is_orza_admin_writer() THEN
      RAISE EXCEPTION 'Solo administradores pueden dar de alta nuevos estudios.'
        USING ERRCODE = '42501';
    END IF;

    -- Un admin_2 solo puede dar de alta estudios nuevos en plan 'free', sin owner_id ni demo
    v_new := to_jsonb(NEW);
    IF (v_new->>'owner_id') IS NOT NULL THEN
      RAISE EXCEPTION 'Solo Admin 1 puede asignar owner_id al crear un estudio.'
        USING ERRCODE = '42501';
    END IF;
    IF coalesce(v_new->>'plan_tier', 'free') <> 'free' THEN
      RAISE EXCEPTION 'Solo Admin 1 puede asignar un plan comercial al crear un estudio.'
        USING ERRCODE = '42501';
    END IF;
    IF coalesce((v_new->>'is_demo')::boolean, false) = true THEN
      RAISE EXCEPTION 'Solo Admin 1 puede marcar un estudio como demo.'
        USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);

    -- Admin 2: puede resolver cambios de plan B2B, pero nunca owner_id, is_demo ni ratings
    IF public.is_orza_admin_writer() THEN
      FOREACH v_col IN ARRAY ARRAY['owner_id', 'is_demo', 'avg_rating', 'review_count'] LOOP
        IF (v_new->>v_col) IS DISTINCT FROM (v_old->>v_col) THEN
          RAISE EXCEPTION 'Solo Admin 1 puede modificar studios.%', v_col
            USING ERRCODE = '42501';
        END IF;
      END LOOP;
      RETURN NEW;
    END IF;

    -- Dueño de estudio (owner_id = auth.uid()): solo campos operativos en /mi-estudio
    FOREACH v_col IN ARRAY ARRAY[
      'plan_tier',
      'plan_status',
      'plan_expires_at',
      'featured_until',
      'owner_id',
      'is_demo',
      'avg_rating',
      'review_count'
    ] LOOP
      IF (v_new->>v_col) IS DISTINCT FROM (v_old->>v_col) THEN
        RAISE EXCEPTION 'No tienes permiso para modificar studios.%', v_col
          USING ERRCODE = '42501';
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_studios_protect_sensitive_cols ON public.studios;
CREATE TRIGGER trg_studios_protect_sensitive_cols
  BEFORE INSERT OR UPDATE ON public.studios
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_studios_sensitive_columns();


-- ----------------------------------------------------------------------------
-- 5. Políticas RLS estrictas (PERMISSIVE + RESTRICTIVE) sobre public.studios
-- ----------------------------------------------------------------------------

ALTER TABLE public.studios ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS studios_public_select ON public.studios;
CREATE POLICY studios_public_select
  ON public.studios
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS studios_insert_admins ON public.studios;
CREATE POLICY studios_insert_admins
  ON public.studios
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_orza_admin_writer());

DROP POLICY IF EXISTS studios_restrict_insert_admins ON public.studios;
CREATE POLICY studios_restrict_insert_admins
  ON public.studios
  AS RESTRICTIVE
  FOR INSERT
  TO public
  WITH CHECK (public.is_orza_admin_writer());

DROP POLICY IF EXISTS studios_update_owner_or_admins ON public.studios;
CREATE POLICY studios_update_owner_or_admins
  ON public.studios
  FOR UPDATE
  TO authenticated
  USING (
    owner_id = auth.uid()
    OR public.is_orza_admin_writer()
    OR pg_trigger_depth() > 0
  )
  WITH CHECK (
    owner_id = auth.uid()
    OR public.is_orza_admin_writer()
    OR pg_trigger_depth() > 0
  );

DROP POLICY IF EXISTS studios_restrict_update_owner_or_admins ON public.studios;
CREATE POLICY studios_restrict_update_owner_or_admins
  ON public.studios
  AS RESTRICTIVE
  FOR UPDATE
  TO public
  USING (
    owner_id = auth.uid()
    OR public.is_orza_admin_writer()
    OR pg_trigger_depth() > 0
  )
  WITH CHECK (
    owner_id = auth.uid()
    OR public.is_orza_admin_writer()
    OR pg_trigger_depth() > 0
  );

DROP POLICY IF EXISTS studios_delete_admin1 ON public.studios;
CREATE POLICY studios_delete_admin1
  ON public.studios
  FOR DELETE
  TO authenticated
  USING (public.is_orza_admin_1());

DROP POLICY IF EXISTS studios_restrict_delete_admin1 ON public.studios;
CREATE POLICY studios_restrict_delete_admin1
  ON public.studios
  AS RESTRICTIVE
  FOR DELETE
  TO public
  USING (public.is_orza_admin_1());

COMMIT;

-- ============================================================================
-- Consultas opcionales de verificación (ejecutar aparte tras la migración):
--
-- SELECT tablename, policyname, permissive, roles, cmd
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename IN ('profiles', 'studios')
-- ORDER BY tablename, cmd, policyname;
--
-- SELECT event_object_table, trigger_name, action_timing, event_manipulation
-- FROM information_schema.triggers
-- WHERE event_object_schema = 'public'
--   AND event_object_table IN ('profiles', 'studios');
-- ============================================================================
