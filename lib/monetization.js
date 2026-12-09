export const PLAN_TIERS = {
  free: {
    id: 'free',
    label: 'Free',
    badgeLabel: null,
    badgeLabelEn: null,
    summary: 'Ficha básica en el directorio y métricas esenciales.',
    summaryEn: 'Basic directory listing and essential metrics.',
    benefits: [
      'Ficha pública en Orza y edición de datos operativos',
      'Métricas mensuales reales de check-ins Passport',
      'Hasta 1 promoción básica activa',
    ],
    benefitsEn: [
      'Public listing on Orza with operational data editing',
      'Real monthly Passport check-in metrics',
      'Up to 1 active basic promotion',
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
    summaryEn: 'Direct conversion, coach roster, and unlimited promotions.',
    benefits: [
      'Insignia oficial "Estudio Aliado" en tu ficha',
      'Bloque destacado de Clase Suelta (Drop-in) con link directo',
      'Gestión completa de coaches, cupones y promociones activas',
      'Recompensas mensuales por check-in y validación de canjes',
    ],
    benefitsEn: [
      'Official "Partner Studio" badge on your listing',
      'Featured Drop-in block with direct booking link',
      'Full management of coaches, coupons, and active promos',
      'Monthly check-in rewards and redemption tracking',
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
    summaryEn: 'Top editorial visibility on Orza + everything in Partner.',
    benefits: [
      'Todo lo incluido en el plan Partner',
      'Insignia "Estudio Destacado" y visibilidad preferente',
      'Destacado de promociones y cupones de primera clase',
      'Vigencia programable con seguimiento en Panel Maestro',
    ],
    benefitsEn: [
      'Everything included in the Partner plan',
      '"Featured Studio" badge and priority placement',
      'Highlighted promotions and first-class coupons',
      'Scheduled validity with Master Panel tracking',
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
export const LAST_MINUTE_EXPIRATION_HOURS = 4;
export const LAST_MINUTE_COOLDOWN_HOURS = 48;
export const LAST_MINUTE_MAX_WEEKLY_CAP = 10;
export const LAST_MINUTE_DEFAULT_WEEKLY_CAP = 10;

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

export function isOrzaDemoStudio(studio) {
  if (!studio) return false;
  return studio.slug === DEMO_STUDIO_SLUG || Boolean(studio.is_demo);
}

export function getCdmxDateString(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function getCdmxWeekStart(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).formatToParts(now);

  const getPart = (type) => parts.find((p) => p.type === type)?.value;
  const year = Number(getPart('year'));
  const month = Number(getPart('month'));
  const day = Number(getPart('day'));
  const weekday = getPart('weekday');

  const weekdayOffsets = {
    Mon: 0,
    Tue: 1,
    Wed: 2,
    Thu: 3,
    Fri: 4,
    Sat: 5,
    Sun: 6,
  };
  const diffToMonday = weekdayOffsets[weekday] ?? 0;

  // CDMX es UTC-6 permanente (sin horario de verano)
  const cdmxTodayMidnightUtc = Date.UTC(year, month - 1, day, 6, 0, 0, 0);
  return new Date(cdmxTodayMidnightUtc - diffToMonday * 24 * 60 * 60 * 1000);
}

export function isClaimExpired(claim, now = new Date()) {
  if (!claim || claim.status !== 'claimed') return false;
  if (!claim.expires_at) return false;
  const exp = new Date(claim.expires_at);
  return !Number.isNaN(exp.getTime()) && exp.getTime() <= now.getTime();
}

export function isLastMinuteClaimOccupyingSpot(claim, now = new Date()) {
  if (!claim) return false;
  if (claim.status !== 'claimed' && claim.status !== 'redeemed') return false;

  const weekStart = getCdmxWeekStart(now);
  const claimedAt = claim.claimed_at ? new Date(claim.claimed_at) : null;
  if (!claimedAt || Number.isNaN(claimedAt.getTime())) return false;
  if (claimedAt.getTime() < weekStart.getTime()) return false;

  if (isClaimExpired(claim, now)) return false;

  return true;
}

export function getLastMinuteSpotsInfo(promo, claims = [], now = new Date()) {
  const rawCap = Number(promo?.max_redemptions);
  const weeklyCap = Math.min(
    LAST_MINUTE_MAX_WEEKLY_CAP,
    Math.max(
      1,
      Number.isFinite(rawCap) && rawCap > 0
        ? Math.floor(rawCap)
        : LAST_MINUTE_DEFAULT_WEEKLY_CAP
    )
  );
  const claimedCount = (claims || []).filter(
    (c) =>
      (!promo?.id || c.promotion_id === promo.id) &&
      isLastMinuteClaimOccupyingSpot(c, now)
  ).length;
  const remainingSpots = Math.max(0, weeklyCap - claimedCount);

  return {
    weeklyCap,
    claimedCount,
    remainingSpots,
    isSoldOut: remainingSpots <= 0,
  };
}

export function buildLastMinuteExpiresAtIso(
  now = new Date(),
  hours = LAST_MINUTE_EXPIRATION_HOURS
) {
  return new Date(now.getTime() + hours * 60 * 60 * 1000).toISOString();
}

export function formatDurationRemaining(remainingMs) {
  const safeMs = Math.max(0, Number(remainingMs) || 0);
  const totalMinutes = Math.ceil(safeMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  }
  return `${minutes}m`;
}

export function getClaimCooldownInfo(
  claim,
  now = new Date(),
  cooldownHours = LAST_MINUTE_COOLDOWN_HOURS
) {
  if (!claim || claim.status !== 'claimed' || !claim.expires_at) return null;
  const exp = new Date(claim.expires_at);
  if (Number.isNaN(exp.getTime())) return null;
  if (exp.getTime() > now.getTime()) return null;

  const cooldownUntil = new Date(
    exp.getTime() + cooldownHours * 60 * 60 * 1000
  );
  const remainingMs = cooldownUntil.getTime() - now.getTime();
  if (remainingMs <= 0) return null;

  return {
    active: true,
    cooldownUntil,
    cooldownUntilIso: cooldownUntil.toISOString(),
    remainingMs,
    remainingLabel: formatDurationRemaining(remainingMs),
  };
}

/**
 * Evalúa protecciones anti-acaparamiento Last Minute para un usuario:
 * 1. Máximo 1 cupón Last Minute activo a la vez (status === 'claimed' y expires_at > now()).
 * 2. Cooldown de 48 h desde expires_at si un cupón expiró sin canjearse (status === 'claimed' y expires_at <= now()).
 * 3. Máximo 1 cupón Last Minute por día calendario en America/Mexico_City.
 */
export function evaluateUserLastMinuteEligibility(
  userLastMinuteClaims = [],
  targetPromotionId = null,
  now = new Date()
) {
  const lmClaims = (userLastMinuteClaims || []).filter(
    (c) => !c?.studio_promotions?.type || c.studio_promotions.type === 'last_minute'
  );

  // 1. Cupón Last Minute activo simultáneo en otra promoción
  const activeOtherClaim = lmClaims.find(
    (c) =>
      c.status === 'claimed' &&
      c.expires_at &&
      !isClaimExpired(c, now) &&
      (!targetPromotionId || c.promotion_id !== targetPromotionId)
  );
  if (activeOtherClaim) {
    return {
      canClaim: false,
      reason: 'active_other_coupon',
      blockingClaim: activeOtherClaim,
      cooldownUntil: null,
      cooldownRemainingLabel: null,
    };
  }

  // 2. Cooldown de 48 h tras expiración sin canje
  let latestCooldown = null;
  let latestCooldownClaim = null;
  for (const c of lmClaims) {
    const info = getClaimCooldownInfo(c, now);
    if (
      info &&
      (!latestCooldown ||
        info.cooldownUntil.getTime() > latestCooldown.cooldownUntil.getTime())
    ) {
      latestCooldown = info;
      latestCooldownClaim = c;
    }
  }
  if (latestCooldown) {
    return {
      canClaim: false,
      reason: 'cooldown_48h',
      blockingClaim: latestCooldownClaim,
      cooldownUntil: latestCooldown.cooldownUntil,
      cooldownRemainingLabel: latestCooldown.remainingLabel,
    };
  }

  // 3. Máximo 1 reclamo/canje Last Minute por día calendario en America/Mexico_City
  const todayCdmx = getCdmxDateString(now);
  const claimedToday = lmClaims.find((c) => {
    if (c.status !== 'claimed' && c.status !== 'redeemed') return false;
    if (
      targetPromotionId &&
      c.promotion_id === targetPromotionId &&
      c.status === 'claimed' &&
      !isClaimExpired(c, now)
    ) {
      return false;
    }
    return Boolean(c.claimed_at) && getCdmxDateString(c.claimed_at) === todayCdmx;
  });
  if (claimedToday) {
    return {
      canClaim: false,
      reason: 'daily_limit',
      blockingClaim: claimedToday,
      cooldownUntil: null,
      cooldownRemainingLabel: null,
    };
  }

  return {
    canClaim: true,
    reason: null,
    blockingClaim: null,
    cooldownUntil: null,
    cooldownRemainingLabel: null,
  };
}

export function normalizeLastMinuteTerms(rawTerms, fallbackLabel) {
  const trimmed = typeof rawTerms === 'string' ? rawTerms.trim() : '';
  if (!trimmed) return fallbackLabel;
  if (/entre 2 y 6 horas|2\s*[–-]\s*6\s*h|2 to 6 hours/i.test(trimmed)) {
    return fallbackLabel;
  }
  return trimmed;
}

export function formatExpirationCountdown(
  expiresAt,
  lang = 'es',
  now = new Date()
) {
  if (!expiresAt) return null;
  const exp = new Date(expiresAt);
  if (Number.isNaN(exp.getTime())) return null;

  const locale = lang === 'en' ? 'en-US' : 'es-MX';
  const timeLabel = exp.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Mexico_City',
  });

  const diffMs = exp.getTime() - now.getTime();
  if (diffMs <= 0) {
    return {
      expired: true,
      remainingLabel: lang === 'en' ? 'Expired' : 'Expirado',
      timeLabel,
    };
  }

  return {
    expired: false,
    remainingLabel: formatDurationRemaining(diffMs),
    timeLabel,
  };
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
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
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
export function checkUserMembershipMatch(
  studio,
  userMembership,
  userTier,
  lang = 'es'
) {
  if (!studio || !userMembership || userMembership === 'Directo / Varias') {
    return null;
  }

  const isEn = lang === 'en';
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
    const dropinFormatted = formatDropinPrice(
      studio.dropin_price,
      studio.dropin_currency
    );
    return {
      status: 'not_included',
      headline: isEn
        ? `Not included in ${userMembership}`
        : `No incluido en ${userMembership}`,
      detail: studio.dropin_price
        ? isEn
          ? `Available as a single drop-in class (${dropinFormatted}).`
          : `Disponible por clase suelta (${dropinFormatted}).`
        : isEn
        ? 'This studio does not currently accept your primary membership.'
        : 'Este estudio no opera actualmente con tu membresía principal.',
    };
  }

  if (!userTier) {
    return {
      status: 'included_generic',
      headline: isEn
        ? `Accepts your ${userMembership} membership`
        : `Acepta tu membresía ${userMembership}`,
      detail: studioTier
        ? isEn
          ? `Available starting from ${studioTier}. Set your exact tier in Profile to confirm.`
          : `Disponible desde nivel ${studioTier}. Agrega tu nivel exacto en Perfil para confirmarlo.`
        : isEn
        ? 'Available with your saved membership.'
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
          headline: isEn
            ? `Included in your ${userMembership} ${userTier}`
            : `Incluido en tu ${userMembership} ${userTier}`,
          detail: isEn
            ? `Confirmed access for your saved plan (${studioTier}).`
            : `Acceso confirmado para tu plan guardado (${studioTier}).`,
        }
      : {
          status: 'included_generic',
          headline: isEn
            ? `Accepts ${userMembership} (${studioTier || 'active'})`
            : `Acepta ${userMembership} (${studioTier || 'activo'})`,
          detail: isEn
            ? `Your saved plan is ${userMembership} ${userTier}. Check studio rules.`
            : `Tu plan guardado es ${userMembership} ${userTier}. Revisa las reglas del estudio.`,
        };
  }

  if (userRank >= studioRank) {
    return {
      status: 'included',
      headline: isEn
        ? `Included in your ${userMembership} ${userTier}`
        : `Incluido en tu ${userMembership} ${userTier}`,
      detail:
        userRank === studioRank
          ? isEn
            ? `Exact match with the required tier (${studioTier}).`
            : `Coincide exactamente con el nivel requerido (${studioTier}).`
          : isEn
          ? `Requires from ${studioTier}, covered by your ${userTier} tier.`
          : `Requiere desde ${studioTier}, cubierto por tu nivel ${userTier}.`,
    };
  }

  return {
    status: 'upgrade_needed',
    headline: isEn
      ? `Requires ${userMembership} ${studioTier}`
      : `Requiere ${userMembership} ${studioTier}`,
    detail: isEn
      ? `Your saved plan is ${userMembership} ${userTier}.`
      : `Tu plan guardado es ${userMembership} ${userTier}.`,
  };
}
