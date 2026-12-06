export const PLAN_TIERS = {
  free: {
    id: 'free',
    label: 'Free',
    badgeLabel: null,
    badgeLabelEn: null,
    summary: 'Ficha básica en el directorio y métricas esenciales.',
    benefits: [
      'Ficha pública en Orza y edición de datos operativos',
      'Métricas mensuales reales de check-ins Passport',
      'Hasta 1 promoción básica activa',
    ],
  },
  partner: {
    id: 'partner',
    label: 'Partner',
    badgeLabel: 'Estudio Aliado',
    badgeLabelEn: 'Partner Studio',
    shortLabelEs: 'Aliado',
    shortLabelEn: 'Partner',
    summary: 'Conversión directa, roster de coaches y promociones ilimitadas.',
    benefits: [
      'Insignia oficial "Estudio Aliado" en tu ficha',
      'Bloque destacado de Clase Suelta (Drop-in) con link directo',
      'Gestión completa de coaches, cupones y promociones activas',
      'Recompensas mensuales por check-in y validación de canjes',
    ],
  },
  featured: {
    id: 'featured',
    label: 'Featured',
    badgeLabel: 'Estudio Destacado',
    badgeLabelEn: 'Featured Studio',
    shortLabelEs: 'Destacado',
    shortLabelEn: 'Featured',
    summary: 'Máxima visibilidad editorial en Orza + todo lo de Partner.',
    benefits: [
      'Todo lo incluido en el plan Partner',
      'Insignia "Estudio Destacado" y visibilidad preferente',
      'Destacado de promociones y cupones de primera clase',
      'Vigencia programable con seguimiento en Panel Maestro',
    ],
  },
};

export const TOTALPASS_TIERS = [
  'TP1',
  'TP2',
  'TP3',
  'TP4',
  'TP5',
  'TP6',
  'TP7',
];

export const WELLHUB_TIERS = [
  'Digital',
  'Starter',
  'Basic',
  'Bronze',
  'Silver',
  'Silver+',
  'Gold',
  'Gold+',
  'Platinum',
  'Diamond',
];

export const FITPASS_TIERS = ['Classic', 'Pro'];

export const MEMBERSHIP_TIER_ORDER = {
  Wellhub: WELLHUB_TIERS,
  TotalPass: TOTALPASS_TIERS,
  Fitpass: FITPASS_TIERS,
};

export const USER_SELECTABLE_TIERS_BY_APP = {
  Wellhub: WELLHUB_TIERS,
  TotalPass: TOTALPASS_TIERS,
  Fitpass: FITPASS_TIERS,
};

export const WELLHUB_OPTIONS = ['No', ...WELLHUB_TIERS];
export const TOTALPASS_OPTIONS = ['No', ...TOTALPASS_TIERS];
export const FITPASS_OPTIONS = ['', ...FITPASS_TIERS];

export const DEMO_STUDIO_SLUG = 'orza-demo-studio';

const DEMO_STUDIO_ALLOWED_EMAILS = new Set([
  'demo.studio@orzaguide.com',
  'demo.user@orzaguide.com',
]);

const DEMO_STUDIO_ALLOWED_USER_IDS = new Set([
  'd8ce60fb-33ff-400b-99e8-16fbd782a5b3',
  '0a727eaa-c76b-4da4-b82e-302440b443cc',
]);

const DEMO_STUDIO_ALLOWED_ROLES = new Set(['admin_1', 'admin']);

export function canSeeDemoStudios(user, profile = null) {
  if (!user) return false;

  const email = String(user.email || profile?.email || '')
    .trim()
    .toLowerCase();
  const userId = String(user.id || profile?.id || '').trim();
  const role = String(profile?.role || '').trim().toLowerCase();

  return (
    (Boolean(email) && DEMO_STUDIO_ALLOWED_EMAILS.has(email)) ||
    (Boolean(userId) && DEMO_STUDIO_ALLOWED_USER_IDS.has(userId)) ||
    (Boolean(role) && DEMO_STUDIO_ALLOWED_ROLES.has(role))
  );
}

export function getEffectivePlanTier(studio) {
  if (!studio) return 'free';
  const tier = studio.plan_tier || 'free';
  if (
    studio.plan_status &&
    studio.plan_status !== 'active' &&
    studio.plan_status !== 'trialing'
  ) {
    return 'free';
  }
  if (tier === 'featured' && studio.featured_until) {
    const until = new Date(studio.featured_until);
    if (!Number.isNaN(until.getTime()) && until < new Date()) {
      return 'partner';
    }
  }
  if (tier === 'partner' || tier === 'featured') return tier;
  return 'free';
}

export function getPlanSortWeight(studio) {
  const effective = getEffectivePlanTier(studio);
  if (effective === 'featured') return 2;
  if (effective === 'partner') return 1;
  return 0;
}

export function isPromotionCurrentlyValid(promo, now = new Date()) {
  if (!promo || !promo.is_active) return false;
  if (promo.valid_from && new Date(promo.valid_from) > now) return false;
  if (promo.valid_until && new Date(promo.valid_until) < now) return false;
  return true;
}

export function normalizeExternalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function formatDropinPrice(price, currency = 'MXN') {
  if (price === null || price === undefined || price === '') return null;
  const num = Number(price);
  if (Number.isNaN(num) || num <= 0) return null;
  const formatted = Number.isInteger(num)
    ? num.toLocaleString('es-MX')
    : num.toLocaleString('es-MX', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `$${formatted} ${currency || 'MXN'}`;
}

export function normalizeInstagramHandle(handle) {
  if (!handle || typeof handle !== 'string') return '';
  return handle.trim().replace(/^@+/, '');
}

export function normalizeVibesList(vibes) {
  if (Array.isArray(vibes)) {
    return vibes.map((v) => String(v || '').trim()).filter(Boolean);
  }
  if (typeof vibes === 'string') {
    return vibes
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeTierKey(tier) {
  return String(tier || '')
    .trim()
    .replace(/\s+/g, '')
    .toLowerCase();
}

export function getTierRank(appName, tier) {
  if (!appName || !tier) return -1;
  const list = MEMBERSHIP_TIER_ORDER[appName] || [];
  const target = normalizeTierKey(tier);
  return list.findIndex((t) => normalizeTierKey(t) === target);
}

/**
 * Inclusión jerárquica acumulativa por tier:
 * Si el usuario selecciona un nivel (ej. TotalPass TP7, Wellhub Gold+ o Fitpass Pro),
 * incluye todos los estudios cuyo nivel requerido tenga índice <= al del plan seleccionado.
 */
export function isStudioIncludedInFilter(studio, appName, selectedTier) {
  if (!studio || !appName || appName === 'Todas') return true;

  if (appName === 'Ninguna') {
    return (
      (!studio.wellhub_tier || studio.wellhub_tier === 'No') &&
      (!studio.totalpass_tier || studio.totalpass_tier === 'No') &&
      !studio.fitpass_accepted
    );
  }

  let accepted = false;
  let studioTier = null;

  if (appName === 'Wellhub') {
    accepted = Boolean(studio.wellhub_tier && studio.wellhub_tier !== 'No');
    studioTier = studio.wellhub_tier;
  } else if (appName === 'TotalPass') {
    accepted = Boolean(studio.totalpass_tier && studio.totalpass_tier !== 'No');
    studioTier = studio.totalpass_tier;
  } else if (appName === 'Fitpass') {
    accepted = Boolean(studio.fitpass_accepted);
    studioTier = studio.fitpass_tier || 'Classic';
  } else {
    return true;
  }

  if (!accepted) return false;
  if (!selectedTier || selectedTier === 'Todos') return true;

  const selectedIndex = getTierRank(appName, selectedTier);
  const studioIndex = getTierRank(appName, studioTier);

  if (selectedIndex === -1) {
    return (
      normalizeTierKey(studioTier) === normalizeTierKey(selectedTier)
    );
  }

  return studioIndex !== -1 && studioIndex <= selectedIndex;
}

/**
 * Evalúa si un estudio entra en la membresía y nivel guardados en profiles.
 * Devuelve null si el usuario no tiene membresía agregadora configurada.
 */
export function checkUserMembershipMatch(studio, userMembership, userTier) {
  if (!studio || !userMembership || userMembership === 'Directo / Varias') {
    return null;
  }

  let accepted = false;
  let studioTier = null;

  if (userMembership === 'Wellhub') {
    accepted = Boolean(studio.wellhub_tier && studio.wellhub_tier !== 'No');
    studioTier = studio.wellhub_tier;
  } else if (userMembership === 'TotalPass') {
    accepted = Boolean(studio.totalpass_tier && studio.totalpass_tier !== 'No');
    studioTier = studio.totalpass_tier;
  } else if (userMembership === 'Fitpass') {
    accepted = Boolean(studio.fitpass_accepted);
    studioTier = studio.fitpass_tier || 'Classic';
  } else {
    return null;
  }

  if (!accepted) {
    return {
      status: 'not_included',
      headline: `No incluido en ${userMembership}`,
      detail: studio.dropin_price
        ? `Disponible por clase suelta (${formatDropinPrice(
            studio.dropin_price,
            studio.dropin_currency
          )}).`
        : 'Este estudio no opera actualmente con tu membresía principal.',
    };
  }

  if (!userTier) {
    return {
      status: 'included_generic',
      headline: `Acepta tu membresía ${userMembership}`,
      detail: studioTier
        ? `Disponible desde nivel ${studioTier}. Agrega tu nivel exacto en Perfil para confirmarlo.`
        : 'Disponible con tu membresía guardada.',
    };
  }

  const userRank = getTierRank(userMembership, userTier);
  const studioRank = getTierRank(userMembership, studioTier);

  if (userRank === -1 || studioRank === -1) {
    const exactMatch =
      String(userTier).trim().toLowerCase() ===
      String(studioTier || '').trim().toLowerCase();
    return exactMatch
      ? {
          status: 'included',
          headline: `Incluido en tu ${userMembership} ${userTier}`,
          detail: `Acceso confirmado para tu plan guardado (${studioTier}).`,
        }
      : {
          status: 'included_generic',
          headline: `Acepta ${userMembership} (${studioTier || 'activo'})`,
          detail: `Tu plan guardado es ${userMembership} ${userTier}. Revisa las reglas del estudio.`,
        };
  }

  if (userRank >= studioRank) {
    return {
      status: 'included',
      headline: `Incluido en tu ${userMembership} ${userTier}`,
      detail:
        userRank === studioRank
          ? `Coincide exactamente con el nivel requerido (${studioTier}).`
          : `Requiere desde ${studioTier}, cubierto por tu nivel ${userTier}.`,
    };
  }

  return {
    status: 'upgrade_needed',
    headline: `Requiere ${userMembership} ${studioTier}`,
    detail: `Tu plan guardado es ${userMembership} ${userTier}.`,
  };
}
