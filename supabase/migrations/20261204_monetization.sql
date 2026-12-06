-- ============================================================================
-- Orza (Fitco-Club) — Migración de Monetización y Funcionalidades Core
-- Archivo: supabase/migrations/20261204_monetization.sql
-- Rama: feat/monetization
--
-- Idempotente: segura para ejecutarse múltiples veces en Supabase SQL Editor.
-- Sincronizada con el esquema real ejecutado en Supabase:
--   - coaches usa primary_studio_id (y avatar_url, instagram_handle, vibes,
--     avg_rating, is_active, disciplines).
--   - reviews incluye coach_id, studio_rating, coach_rating, vibe_tags,
--     attended_date, author_name, coach_name, rating, comment.
-- Basada en ARCHITECTURE_AUDIT.md y AGENT_RULES.md.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 0. Funciones auxiliares de autorización para RLS (SECURITY DEFINER)
--    Evitan recursión sobre profiles/studios y centralizan reglas de RBAC.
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

CREATE OR REPLACE FUNCTION public.is_studio_owner(p_studio_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.studios s
    WHERE s.id = p_studio_id
      AND s.owner_id = auth.uid()
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_orza_admin_1() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_orza_staff() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_studio_owner(uuid) TO anon, authenticated;


-- ----------------------------------------------------------------------------
-- 1. Tabla studios: Planes B2B, Drop-in y campos normalizados de membresías
-- ----------------------------------------------------------------------------

ALTER TABLE public.studios
  -- Planes B2B
  ADD COLUMN IF NOT EXISTS plan_tier text NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS plan_status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS plan_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS featured_until timestamptz,
  -- Clase suelta (Drop-in)
  ADD COLUMN IF NOT EXISTS dropin_price numeric(10, 2),
  ADD COLUMN IF NOT EXISTS dropin_currency text NOT NULL DEFAULT 'MXN',
  ADD COLUMN IF NOT EXISTS dropin_url text,
  ADD COLUMN IF NOT EXISTS dropin_notes text,
  -- Membresías (si aún no existen)
  ADD COLUMN IF NOT EXISTS wellhub_tier text DEFAULT 'No',
  ADD COLUMN IF NOT EXISTS totalpass_tier text DEFAULT 'No',
  ADD COLUMN IF NOT EXISTS fitpass_accepted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS fitpass_tier text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'studios_plan_tier_check'
      AND conrelid = 'public.studios'::regclass
  ) THEN
    ALTER TABLE public.studios
      ADD CONSTRAINT studios_plan_tier_check
      CHECK (plan_tier IN ('free', 'partner', 'featured'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'studios_plan_status_check'
      AND conrelid = 'public.studios'::regclass
  ) THEN
    ALTER TABLE public.studios
      ADD CONSTRAINT studios_plan_status_check
      CHECK (plan_status IN ('active', 'trialing', 'past_due', 'canceled', 'inactive'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'studios_dropin_price_non_negative_check'
      AND conrelid = 'public.studios'::regclass
  ) THEN
    ALTER TABLE public.studios
      ADD CONSTRAINT studios_dropin_price_non_negative_check
      CHECK (dropin_price IS NULL OR dropin_price >= 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_studios_plan_tier
  ON public.studios (plan_tier);

CREATE INDEX IF NOT EXISTS idx_studios_featured_until
  ON public.studios (featured_until DESC)
  WHERE featured_until IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_studios_memberships
  ON public.studios (wellhub_tier, totalpass_tier, fitpass_accepted, fitpass_tier);

CREATE INDEX IF NOT EXISTS idx_studios_dropin_price
  ON public.studios (dropin_price)
  WHERE dropin_price IS NOT NULL;


-- ----------------------------------------------------------------------------
-- 2. Tabla profiles: Nivel/plan específico de membresía del usuario
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS membership_tier text;


-- ----------------------------------------------------------------------------
-- 3. Tabla coaches (primary_studio_id) y columnas de reseñas por coach en reviews
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.coaches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  primary_studio_id uuid NOT NULL REFERENCES public.studios(id) ON DELETE CASCADE,
  name text NOT NULL,
  instagram_handle text,
  vibes text[] NOT NULL DEFAULT '{}'::text[],
  avatar_url text,
  avg_rating numeric(3, 2) DEFAULT 0,
  disciplines text[] NOT NULL DEFAULT '{}'::text[],
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Garantizar todas las columnas si la tabla coaches ya existía previamente
ALTER TABLE public.coaches
  ADD COLUMN IF NOT EXISTS primary_studio_id uuid REFERENCES public.studios(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS instagram_handle text,
  ADD COLUMN IF NOT EXISTS vibes text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS avg_rating numeric(3, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS disciplines text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_coaches_primary_studio_id
  ON public.coaches (primary_studio_id);

CREATE INDEX IF NOT EXISTS idx_coaches_primary_studio_active
  ON public.coaches (primary_studio_id)
  WHERE is_active = true;

CREATE UNIQUE INDEX IF NOT EXISTS idx_coaches_primary_studio_unique_name
  ON public.coaches (primary_studio_id, lower(btrim(name)));

-- Columnas de reseñas por coach en reviews (manteniendo coach_name y rating)
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS coach_id uuid REFERENCES public.coaches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS studio_rating integer,
  ADD COLUMN IF NOT EXISTS coach_rating integer,
  ADD COLUMN IF NOT EXISTS vibe_tags text[],
  ADD COLUMN IF NOT EXISTS attended_date date;

CREATE INDEX IF NOT EXISTS idx_reviews_coach_id
  ON public.reviews (coach_id)
  WHERE coach_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_reviews_studio_coach
  ON public.reviews (studio_id, coach_id);

-- Trigger de integridad: si se asigna coach_id en reviews, debe pertenecer al mismo estudio
CREATE OR REPLACE FUNCTION public.validate_review_coach_studio()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_coach_name text;
BEGIN
  IF NEW.coach_id IS NOT NULL THEN
    SELECT c.name
      INTO v_coach_name
    FROM public.coaches c
    WHERE c.id = NEW.coach_id
      AND c.primary_studio_id = NEW.studio_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'El coach indicado no pertenece a este estudio.'
        USING ERRCODE = '23503';
    END IF;

    IF NEW.coach_name IS NULL OR btrim(NEW.coach_name) = '' THEN
      NEW.coach_name := v_coach_name;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reviews_validate_coach ON public.reviews;
CREATE TRIGGER trg_reviews_validate_coach
  BEFORE INSERT OR UPDATE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_review_coach_studio();


-- ----------------------------------------------------------------------------
-- 4. Tablas studio_promotions y promotion_claims
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.studio_promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  studio_id uuid NOT NULL REFERENCES public.studios(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'promo',
  title text NOT NULL,
  description text,
  coupon_code text,
  discount_label text,
  terms text,
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_until timestamptz,
  max_redemptions integer,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'studio_promotions_type_check'
      AND conrelid = 'public.studio_promotions'::regclass
  ) THEN
    ALTER TABLE public.studio_promotions
      ADD CONSTRAINT studio_promotions_type_check
      CHECK (type IN ('coupon', 'promo', 'first_class'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'studio_promotions_valid_range_check'
      AND conrelid = 'public.studio_promotions'::regclass
  ) THEN
    ALTER TABLE public.studio_promotions
      ADD CONSTRAINT studio_promotions_valid_range_check
      CHECK (valid_until IS NULL OR valid_until >= valid_from);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'studio_promotions_max_redemptions_check'
      AND conrelid = 'public.studio_promotions'::regclass
  ) THEN
    ALTER TABLE public.studio_promotions
      ADD CONSTRAINT studio_promotions_max_redemptions_check
      CHECK (max_redemptions IS NULL OR max_redemptions > 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_studio_promotions_studio_active
  ON public.studio_promotions (studio_id, is_active);

CREATE INDEX IF NOT EXISTS idx_studio_promotions_active_dates
  ON public.studio_promotions (valid_from, valid_until)
  WHERE is_active = true;

CREATE UNIQUE INDEX IF NOT EXISTS idx_studio_promotions_unique_code
  ON public.studio_promotions (studio_id, upper(btrim(coupon_code)))
  WHERE coupon_code IS NOT NULL AND btrim(coupon_code) <> '';

CREATE TABLE IF NOT EXISTS public.promotion_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promotion_id uuid NOT NULL REFERENCES public.studio_promotions(id) ON DELETE CASCADE,
  studio_id uuid NOT NULL REFERENCES public.studios(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  redeemed_at timestamptz,
  status text NOT NULL DEFAULT 'claimed'
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'promotion_claims_status_check'
      AND conrelid = 'public.promotion_claims'::regclass
  ) THEN
    ALTER TABLE public.promotion_claims
      ADD CONSTRAINT promotion_claims_status_check
      CHECK (status IN ('claimed', 'redeemed', 'expired', 'canceled'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'promotion_claims_promotion_user_unique'
      AND conrelid = 'public.promotion_claims'::regclass
  ) THEN
    ALTER TABLE public.promotion_claims
      ADD CONSTRAINT promotion_claims_promotion_user_unique
      UNIQUE (promotion_id, user_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_promotion_claims_user_id
  ON public.promotion_claims (user_id, claimed_at DESC);

CREATE INDEX IF NOT EXISTS idx_promotion_claims_studio_status
  ON public.promotion_claims (studio_id, status);

CREATE INDEX IF NOT EXISTS idx_promotion_claims_promotion_id
  ON public.promotion_claims (promotion_id);

-- Trigger de integridad para promotion_claims: valida vigencia, studio_id y límite max_redemptions
CREATE OR REPLACE FUNCTION public.validate_promotion_claim()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_promo RECORD;
  v_current_claims integer;
BEGIN
  SELECT id, studio_id, is_active, valid_from, valid_until, max_redemptions
    INTO v_promo
  FROM public.studio_promotions
  WHERE id = NEW.promotion_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La promoción solicitada no existe.'
      USING ERRCODE = '23503';
  END IF;

  IF NEW.studio_id IS NULL THEN
    NEW.studio_id := v_promo.studio_id;
  ELSIF NEW.studio_id <> v_promo.studio_id THEN
    RAISE EXCEPTION 'El estudio no coincide con la promoción.'
      USING ERRCODE = '23514';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NOT v_promo.is_active THEN
      RAISE EXCEPTION 'Esta promoción no está activa.'
        USING ERRCODE = 'P0001';
    END IF;

    IF v_promo.valid_from IS NOT NULL AND now() < v_promo.valid_from THEN
      RAISE EXCEPTION 'Esta promoción aún no inicia su vigencia.'
        USING ERRCODE = 'P0001';
    END IF;

    IF v_promo.valid_until IS NOT NULL AND now() > v_promo.valid_until THEN
      RAISE EXCEPTION 'Esta promoción ha expirado.'
        USING ERRCODE = 'P0001';
    END IF;

    IF v_promo.max_redemptions IS NOT NULL THEN
      SELECT count(*)
        INTO v_current_claims
      FROM public.promotion_claims
      WHERE promotion_id = NEW.promotion_id
        AND status IN ('claimed', 'redeemed');

      IF v_current_claims >= v_promo.max_redemptions THEN
        RAISE EXCEPTION 'Esta promoción alcanzó su límite máximo de canjes.'
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  IF NEW.status = 'redeemed' AND NEW.redeemed_at IS NULL THEN
    NEW.redeemed_at := now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_promotion_claims_validate ON public.promotion_claims;
CREATE TRIGGER trg_promotion_claims_validate
  BEFORE INSERT OR UPDATE ON public.promotion_claims
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_promotion_claim();


-- ----------------------------------------------------------------------------
-- 5. Garantía de unicidad diaria en passport_entries
--    Conserva UNIQUE(user_id, studio_id, visited_date) sin duplicar índices.
-- ----------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_index i
    JOIN pg_class t ON t.oid = i.indrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'passport_entries'
      AND i.indisunique = true
      AND (
        SELECT array_agg(a.attname ORDER BY a.attname)
        FROM unnest(i.indkey) AS k(attnum)
        JOIN pg_attribute a
          ON a.attrelid = t.oid
         AND a.attnum = k.attnum
      ) = ARRAY['studio_id', 'user_id', 'visited_date']::name[]
  ) THEN
    ALTER TABLE public.passport_entries
      ADD CONSTRAINT passport_entries_user_studio_date_unique
      UNIQUE (user_id, studio_id, visited_date);
  END IF;
END $$;


-- ----------------------------------------------------------------------------
-- 6. Políticas RLS estrictas
-- ----------------------------------------------------------------------------

-- 6.1 reviews
-- Regla inviolable (AGENT_RULES.md §1.1):
--   - Lectura pública
--   - Inserción autenticada (auth.uid() = user_id)
--   - PROHIBIDO que owner_id de studios actualice o elimine reseñas

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS reviews_public_select ON public.reviews;
CREATE POLICY reviews_public_select
  ON public.reviews
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS reviews_authenticated_insert ON public.reviews;
CREATE POLICY reviews_authenticated_insert
  ON public.reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS reviews_restrict_authenticated_insert ON public.reviews;
CREATE POLICY reviews_restrict_authenticated_insert
  ON public.reviews
  AS RESTRICTIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS reviews_restrict_no_update ON public.reviews;
CREATE POLICY reviews_restrict_no_update
  ON public.reviews
  AS RESTRICTIVE
  FOR UPDATE
  TO public
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS reviews_admin1_delete ON public.reviews;
CREATE POLICY reviews_admin1_delete
  ON public.reviews
  FOR DELETE
  TO authenticated
  USING (public.is_orza_admin_1());

DROP POLICY IF EXISTS reviews_restrict_no_owner_delete ON public.reviews;
CREATE POLICY reviews_restrict_no_owner_delete
  ON public.reviews
  AS RESTRICTIVE
  FOR DELETE
  TO public
  USING (
    public.is_orza_admin_1()
    AND NOT (
      public.is_studio_owner(studio_id)
      AND NOT public.is_orza_admin_1()
    )
  );


-- 6.2 coaches (usando primary_studio_id)
-- Lectura pública de registros activos; dueños (owner_id) y staff ven todos los
-- coaches de su estudio; escritura restringida a owner_id del estudio y admin_1.

ALTER TABLE public.coaches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS coaches_public_select_active ON public.coaches;
CREATE POLICY coaches_public_select_active
  ON public.coaches
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    OR public.is_studio_owner(primary_studio_id)
    OR public.is_orza_staff()
  );

DROP POLICY IF EXISTS coaches_owner_or_admin_insert ON public.coaches;
CREATE POLICY coaches_owner_or_admin_insert
  ON public.coaches
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_studio_owner(primary_studio_id)
    OR public.is_orza_admin_1()
  );

DROP POLICY IF EXISTS coaches_owner_or_admin_update ON public.coaches;
CREATE POLICY coaches_owner_or_admin_update
  ON public.coaches
  FOR UPDATE
  TO authenticated
  USING (
    public.is_studio_owner(primary_studio_id)
    OR public.is_orza_admin_1()
  )
  WITH CHECK (
    public.is_studio_owner(primary_studio_id)
    OR public.is_orza_admin_1()
  );

DROP POLICY IF EXISTS coaches_owner_or_admin_delete ON public.coaches;
CREATE POLICY coaches_owner_or_admin_delete
  ON public.coaches
  FOR DELETE
  TO authenticated
  USING (
    public.is_studio_owner(primary_studio_id)
    OR public.is_orza_admin_1()
  );


-- 6.3 studio_promotions
-- Lectura pública de promociones activas; dueños (owner_id) y staff ven todas
-- las promociones de su estudio; escritura restringida a owner_id y admin_1.

ALTER TABLE public.studio_promotions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS studio_promotions_public_select_active ON public.studio_promotions;
CREATE POLICY studio_promotions_public_select_active
  ON public.studio_promotions
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    OR public.is_studio_owner(studio_id)
    OR public.is_orza_staff()
  );

DROP POLICY IF EXISTS studio_promotions_owner_or_admin_insert ON public.studio_promotions;
CREATE POLICY studio_promotions_owner_or_admin_insert
  ON public.studio_promotions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_studio_owner(studio_id)
    OR public.is_orza_admin_1()
  );

DROP POLICY IF EXISTS studio_promotions_owner_or_admin_update ON public.studio_promotions;
CREATE POLICY studio_promotions_owner_or_admin_update
  ON public.studio_promotions
  FOR UPDATE
  TO authenticated
  USING (
    public.is_studio_owner(studio_id)
    OR public.is_orza_admin_1()
  )
  WITH CHECK (
    public.is_studio_owner(studio_id)
    OR public.is_orza_admin_1()
  );

DROP POLICY IF EXISTS studio_promotions_owner_or_admin_delete ON public.studio_promotions;
CREATE POLICY studio_promotions_owner_or_admin_delete
  ON public.studio_promotions
  FOR DELETE
  TO authenticated
  USING (
    public.is_studio_owner(studio_id)
    OR public.is_orza_admin_1()
  );


-- 6.4 promotion_claims
-- Cada usuario solo ve y gestiona sus propios reclamos (auth.uid() = user_id),
-- con lectura para el owner_id del estudio (y staff) para validar canjes.

ALTER TABLE public.promotion_claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS promotion_claims_user_select ON public.promotion_claims;
CREATE POLICY promotion_claims_user_select
  ON public.promotion_claims
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS promotion_claims_studio_owner_select ON public.promotion_claims;
CREATE POLICY promotion_claims_studio_owner_select
  ON public.promotion_claims
  FOR SELECT
  TO authenticated
  USING (
    public.is_studio_owner(studio_id)
    OR public.is_orza_staff()
  );

DROP POLICY IF EXISTS promotion_claims_user_insert ON public.promotion_claims;
CREATE POLICY promotion_claims_user_insert
  ON public.promotion_claims
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS promotion_claims_user_update ON public.promotion_claims;
CREATE POLICY promotion_claims_user_update
  ON public.promotion_claims
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS promotion_claims_user_delete ON public.promotion_claims;
CREATE POLICY promotion_claims_user_delete
  ON public.promotion_claims
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

COMMIT;
