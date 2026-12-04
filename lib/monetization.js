export const PLAN_TIERS = {
  free: {
    id: 'free',
    label: 'Free',
    badgeLabel: null,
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
    summary: 'Máxima visibilidad editorial en Orza + todo lo de Partner.',
    benefits: [
      'Todo lo incluido en el plan Partner',
      'Insignia "Estudio Destacado" y visibilidad preferente',
      'Destacado de promociones y cupones de primera clase',
      'Vigencia programable con seguimiento en Panel Maestro',
    ],
  },
};

export const MEMBERSHIP_TIER_ORDER = {
  Wellhub: [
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
  ],
  TotalPass: ['TP1', 'TP2', 'TP3', 'TP4', 'TP5'],
  Fitpass: ['Classic', 'Pro'],
};

export function getEffectivePlanTier(studio) {
  if (!studio) return 'free';
  const tier = studio.plan_tier || 'free';
  if (studio.plan_status && studio.plan_status !== 'active' && studio.plan_status !== 'trialing') {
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
    : num.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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

function getTierRank(appName, tier) {
  if (!appName || !tier) return -1;
  const list = MEMBERSHIP_TIER_ORDER[appName] || [];
  return list.findIndex((t) => t.toLowerCase() === String(tier).trim().toLowerCase());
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
        ? `Disponible por clase suelta (${formatDropinPrice(studio.dropin_price, studio.dropin_currency)}).`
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
      String(userTier).trim().toLowerCase() === String(studioTier || '').trim().toLowerCase();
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
