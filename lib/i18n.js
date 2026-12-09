'use client';

import { useEffect, useState } from 'react';

const LANG_STORAGE_KEY = 'orza_lang';
const LANG_EVENT = 'orza-lang-change';

export function useOrzaLang() {
  const [lang, setLangState] = useState('es');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'es') {
        setLangState(saved);
      }
    } catch {
      // Ignore storage access errors
    }

    const handleSync = (e) => {
      const next = e?.detail;
      if (next === 'en' || next === 'es') {
        setLangState(next);
      }
    };

    window.addEventListener(LANG_EVENT, handleSync);
    return () => window.removeEventListener(LANG_EVENT, handleSync);
  }, []);

  function setLang(next) {
    const safe = next === 'en' ? 'en' : 'es';
    setLangState(safe);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, safe);
      window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: safe }));
    } catch {
      // Ignore storage access errors
    }
  }

  function toggleLang() {
    setLang(lang === 'es' ? 'en' : 'es');
  }

  return { lang, setLang, toggleLang };
}

export const UI_COPY = {
  es: {
    nav: {
      explore: 'Explorar',
      passport: 'Passport',
      spotNews: 'Spot News',
      top4: 'Top 4',
      profile: 'Perfil',
      visitors: 'Visitantes',
    },
    home: {
      studiosCount: 'estudios',
      searchPlaceholder: 'Buscar estudio, clase o disciplina...',
      all: 'Todos',
      myPlan: 'Mi plan',
      withPromos: 'Con promociones',
      nearMe: 'Cerca de mí',
      locating: 'Ubicando...',
      location: 'Ubicación',
      membership: 'Membresía',
      directOnly: 'Solo Directo',
      tier: 'Nivel',
      upToTier: 'Hasta',
      includesRange: 'incluye',
      filters: 'Filtros',
      loading: 'Cargando estudios...',
      empty: 'No hay estudios con estos filtros.',
      clearFilters: 'Limpiar filtros',
      featured: 'Destacado',
      partner: 'Aliado',
      dropin: 'Clase suelta',
      fromPrice: 'Desde',
      activePromo: 'Promo activa',
      visitorsLink: 'Visitantes',
      spotNewsLink: 'Spot News',
      lastMinuteBadge: 'Last Minute',
      lastMinuteSpotsLeft: 'Quedan {remaining}/{cap} spots esta semana',
      lastMinuteSoldOut: 'Sin espacio en la semana',
      lastMinuteRule:
        'Válido al reservar directo dentro de las 4 horas previas a la clase · Expira en 4 h.',
      lastMinuteCta: 'Reclamar código →',
      advancedTitle: 'Filtros avanzados',
      minIntensity: 'Nivel de exigencia mínimo',
      any: 'Cualquiera',
      exerciseType: 'Tipo de ejercicio',
      amenities: 'Amenities',
      petFriendlyOnly: 'Solo Pet Friendly',
      clear: 'Limpiar',
      seeStudios: 'Ver estudios',
      hierarchicalHint: 'Incluye estudios de tu nivel y niveles inferiores.',
    },
    visitors: {
      eyebrow: 'CDMX Drop-in & Curated Guide',
      title: 'Guía para Visitantes',
      subtitle:
        'Entrena sin membresía anual en Roma/Condesa, Polanco y Reforma/Juárez. Clases sueltas con precio transparente en MXN y promociones activas.',
      allZones: 'Todas las zonas',
      onlyBookingLink: 'Reserva directa',
      onlyPromos: 'Con promo activa',
      loading: 'Cargando guía curada...',
      empty: 'No hay estudios con estos filtros en las zonas seleccionadas.',
      reset: 'Ver todos',
      dropinLabel: 'Clase suelta',
      promoOnlyLabel: 'Promoción activa',
      bookDirect: 'Reservar clase suelta',
      viewDetails: 'Ver ficha y reseñas',
      viewPromo: 'Ver →',
      reviewsSingular: 'reseña',
      reviewsPlural: 'reseñas',
      noReviews: 'Nuevo',
      equipmentNote: 'Requiere equipo',
      noEquipment: 'Sin equipo especial',
      amenitiesTitle: 'Amenities',
      backExplore: 'Explorar todo CDMX',
      studiosFound: 'estudios listos para visitar',
      featured: 'Destacado',
      partner: 'Aliado',
      lastMinuteBadge: 'Last Minute',
      lastMinuteSpotsLeft: 'Quedan {remaining}/{cap} spots esta semana',
      lastMinuteSoldOut: 'Sin espacio en la semana',
      lastMinuteRule:
        'Válido al reservar directo dentro de las 4 horas previas a la clase · Expira en 4 h.',
      lastMinuteCta: 'Reclamar código →',
    },
    studio: {
      membershipAllowanceNotice:
        'Este estudio está incluido a partir de este nivel. La cantidad de visitas disponibles depende de tu plan activo; verifícalo directamente en la app de TotalPass, Wellhub o Fitpass.',
      lastMinuteEyebrow: 'Last Minute · Cupo semanal',
      lastMinuteTitle: 'Reserva de último minuto',
      lastMinuteSpotsLeft: 'Quedan {remaining}/{cap} spots esta semana',
      lastMinuteSoldOut: 'Sin espacio en la semana',
      lastMinuteRule:
        'Válido al reservar directo dentro de las 4 horas previas a la clase · Expira en 4 h.',
      lastMinuteExpiresHint:
        'Límite: 1 cupón activo a la vez, 1 por día (CDMX) y cooldown de 48 h si expira sin usarse.',
      lastMinuteClaimBtn: 'Reclamar código {code}',
      lastMinuteClaiming: 'Reclamando...',
      lastMinuteClaimed: 'Spot reclamado',
      lastMinuteExpiresIn: 'Expira en {remaining} · {time} CDMX',
      lastMinuteExpiredNotice:
        'Tu código anterior expiró. Puedes reclamar otro spot si hay cupo.',
      lastMinuteActiveOtherBlock:
        'Solo puedes tener 1 cupón Last Minute activo a la vez. Úsalo o espera a que expire antes de reclamar otro.',
      lastMinuteViewMyCoupons: 'Ver en Mis cupones →',
      lastMinuteDailyLimitBlock:
        'Ya alcanzaste el máximo de 1 cupón Last Minute por hoy. Podrás volver a reclamar mañana en horario CDMX.',
      lastMinuteCooldownBlock:
        'Tu último cupón Last Minute expiró sin canjearse. Podrás reclamar otro en {remaining} (cooldown de 48 h).',
      lastMinuteBlockedBtn: 'No disponible por ahora',
      lastMinuteCodeLabel: 'Código Last Minute',
      copy: 'Copiar',
      copied: 'Copiado',
      rewardsTitle: 'Recompensas del mes',
      rewardsMonthVisits: '{count} check-ins este mes',
      rewardsMonthlyGoal: 'Meta mensual',
      rewardsNextTarget: 'Siguiente meta: {checkins} check-ins ({reward})',
      rewardsPerMonth: '{checkins} check-ins al mes',
      rewardsRedeemed: 'Canjeado ✓',
      rewardsRedeem: 'Canjear',
      rewardsRedeeming: 'Canjeando...',
      rewardsMissing: 'Faltan {count}',
      rewardsLocked: 'Bloqueado',
      inSpotNewsEyebrow: 'En Spot News',
      inSpotNewsCta: 'Leer en Spot News →',
      inSpotNewsMore: '+{count} más',
      coachesTitle: 'Coaches',
      coachesSubtitle: 'Toca un coach para filtrar reseñas',
      reviewsTitle: 'Reseñas del estudio',
      activeCoachFilter: 'Filtrado por',
      clearCoachFilter: 'Ver todas',
      playlistLink: 'Playlist',
    },
    spotNews: {
      backExplore: 'Explorar todo CDMX',
      eyebrow: 'Orza Editorial & Drops',
      title: 'Spot News',
      subtitle:
        'Drops exclusivos de estudios aliados y guías de recovery y salud escritas por especialistas en CDMX.',
      tabPromos: 'Promos & Drops',
      tabRecovery: 'Recovery & Salud',
      loading: 'Cargando Spot News...',
      emptyPromos: 'No hay promos ni drops activos en este momento.',
      emptyRecovery: 'Aún no hay artículos de recovery y salud publicados.',
      partnerStudio: 'Estudio aliado',
      codeLabel: 'Código',
      memberCodeTitle: 'Código exclusivo para miembros Orza',
      signInToUnlock: 'Inicia sesión para desbloquear',
      showCode: 'Mostrar',
      hideCode: 'Ocultar',
      copy: 'Copiar',
      copied: 'Copiado',
      viewStudio: 'Ver estudio',
      openCta: 'Aprovechar',
      demoBadge: 'Demo',
    },
    profile: {
      cooldownActiveBadge: 'Cooldown 48 h activo',
      cooldownActiveNote:
        'Expiró sin canje · podrás reclamar otro Last Minute en {remaining}.',
    },
    footer: {
      brandName: 'Orza Guide',
      brandTagline:
        'Guía independiente de estudios boutique de fitness en la Ciudad de México. Descubre, entrena y registra tu recorrido.',
      platformTitle: 'Plataforma',
      explore: 'Explorar',
      passport: 'Passport',
      ownStudio: '¿Tienes un estudio?',
      ownStudioSubject: 'Soy dueño de un estudio en Orza Guide',
      legalContactTitle: 'Legal y Contacto',
      privacyPolicy: 'Aviso de Privacidad',
      termsOfUse: 'Términos y Condiciones',
      rightsReserved: 'Orza Guide. Todos los derechos reservados.',
      madeInCdmx: 'Hecho en Ciudad de México',
    },
  },
  en: {
    nav: {
      explore: 'Explore',
      passport: 'Passport',
      spotNews: 'Spot News',
      top4: 'Top 4',
      profile: 'Profile',
      visitors: 'Visitors',
    },
    home: {
      studiosCount: 'studios',
      searchPlaceholder: 'Search studio, class, or discipline...',
      all: 'All',
      myPlan: 'My plan',
      withPromos: 'With promos',
      nearMe: 'Near me',
      locating: 'Locating...',
      location: 'Area',
      membership: 'Membership',
      directOnly: 'Drop-in Only',
      tier: 'Tier',
      upToTier: 'Up to',
      includesRange: 'includes',
      filters: 'Filters',
      loading: 'Loading studios...',
      empty: 'No studios match these filters.',
      clearFilters: 'Clear filters',
      featured: 'Featured',
      partner: 'Partner',
      dropin: 'Drop-in',
      fromPrice: 'From',
      activePromo: 'Active promo',
      visitorsLink: "Visitor's Guide",
      spotNewsLink: 'Spot News',
      lastMinuteBadge: 'Last Minute',
      lastMinuteSpotsLeft: '{remaining}/{cap} spots left this week',
      lastMinuteSoldOut: 'No spots left this week',
      lastMinuteRule:
        'Valid when booking directly within 4 hours before class · Expires in 4h.',
      lastMinuteCta: 'Claim code →',
      advancedTitle: 'Advanced filters',
      minIntensity: 'Minimum intensity level',
      any: 'Any',
      exerciseType: 'Workout type',
      amenities: 'Amenities',
      petFriendlyOnly: 'Pet Friendly only',
      clear: 'Clear',
      seeStudios: 'View studios',
      hierarchicalHint: 'Includes studios in your tier and lower tiers.',
    },
    visitors: {
      eyebrow: 'CDMX Drop-in & Curated Guide',
      title: "Visitor's Guide",
      subtitle:
        'Train in Roma/Condesa, Polanco, and Reforma/Juárez with no annual contract. Transparent drop-in pricing in MXN, amenities, and active offers.',
      allZones: 'All areas',
      onlyBookingLink: 'Direct booking',
      onlyPromos: 'Active promo',
      loading: 'Loading curated guide...',
      empty: 'No studios match these filters in the selected neighborhoods.',
      reset: 'Show all',
      dropinLabel: 'Single class (Drop-in)',
      promoOnlyLabel: 'Active offer',
      bookDirect: 'Book drop-in class',
      viewDetails: 'Studio & reviews',
      viewPromo: 'View →',
      reviewsSingular: 'review',
      reviewsPlural: 'reviews',
      noReviews: 'New',
      equipmentNote: 'Gear required',
      noEquipment: 'No special gear',
      amenitiesTitle: 'Amenities',
      backExplore: 'Explore all CDMX',
      studiosFound: 'visitor-ready studios',
      featured: 'Featured',
      partner: 'Partner',
      lastMinuteBadge: 'Last Minute',
      lastMinuteSpotsLeft: '{remaining}/{cap} spots left this week',
      lastMinuteSoldOut: 'No spots left this week',
      lastMinuteRule:
        'Valid when booking directly within 4 hours before class · Expires in 4h.',
      lastMinuteCta: 'Claim code →',
    },
    studio: {
      membershipAllowanceNotice:
        'This studio is included starting from this tier. Available visits depend on your active plan; check your exact allowance directly in the TotalPass, Wellhub, or Fitpass app.',
      lastMinuteEyebrow: 'Last Minute · Weekly cap',
      lastMinuteTitle: 'Last-minute booking',
      lastMinuteSpotsLeft: '{remaining}/{cap} spots left this week',
      lastMinuteSoldOut: 'No spots left this week',
      lastMinuteRule:
        'Valid when booking directly within 4 hours before class · Expires in 4h.',
      lastMinuteExpiresHint:
        'Limit: 1 active coupon at a time, 1 per day (CDMX), and 48h cooldown if unused.',
      lastMinuteClaimBtn: 'Claim code {code}',
      lastMinuteClaiming: 'Claiming...',
      lastMinuteClaimed: 'Spot claimed',
      lastMinuteExpiresIn: 'Expires in {remaining} · {time} CDMX',
      lastMinuteExpiredNotice:
        'Your previous code expired. You can claim another spot if available.',
      lastMinuteActiveOtherBlock:
        'You can only have 1 active Last Minute coupon at a time. Use it or wait for it to expire before claiming another.',
      lastMinuteViewMyCoupons: 'View in My Coupons →',
      lastMinuteDailyLimitBlock:
        'You reached the limit of 1 Last Minute coupon for today. You can claim again tomorrow (CDMX time).',
      lastMinuteCooldownBlock:
        'Your last Last Minute coupon expired unused. You can claim another in {remaining} (48h cooldown).',
      lastMinuteBlockedBtn: 'Unavailable right now',
      lastMinuteCodeLabel: 'Last Minute code',
      copy: 'Copy',
      copied: 'Copied',
      rewardsTitle: 'Monthly rewards',
      rewardsMonthVisits: '{count} check-ins this month',
      rewardsMonthlyGoal: 'Monthly goal',
      rewardsNextTarget: 'Next milestone: {checkins} check-ins ({reward})',
      rewardsPerMonth: '{checkins} check-ins / month',
      rewardsRedeemed: 'Redeemed ✓',
      rewardsRedeem: 'Redeem',
      rewardsRedeeming: 'Redeeming...',
      rewardsMissing: '{count} left',
      rewardsLocked: 'Locked',
      inSpotNewsEyebrow: 'In Spot News',
      inSpotNewsCta: 'Read in Spot News →',
      inSpotNewsMore: '+{count} more',
      coachesTitle: 'Coaches',
      coachesSubtitle: 'Tap a coach to filter reviews',
      reviewsTitle: 'Studio reviews',
      activeCoachFilter: 'Filtered by',
      clearCoachFilter: 'Show all',
      playlistLink: 'Playlist',
    },
    spotNews: {
      backExplore: 'Explore all CDMX',
      eyebrow: 'Orza Editorial & Drops',
      title: 'Spot News',
      subtitle:
        'Exclusive partner studio drops plus recovery and wellness guides written by CDMX specialists.',
      tabPromos: 'Promos & Drops',
      tabRecovery: 'Recovery & Health',
      loading: 'Loading Spot News...',
      emptyPromos: 'No active promos or drops right now.',
      emptyRecovery: 'No recovery & health articles published yet.',
      partnerStudio: 'Partner studio',
      codeLabel: 'Code',
      memberCodeTitle: 'Exclusive code for Orza members',
      signInToUnlock: 'Sign in to unlock',
      showCode: 'Show',
      hideCode: 'Hide',
      copy: 'Copy',
      copied: 'Copied',
      viewStudio: 'View studio',
      openCta: 'Claim offer',
      demoBadge: 'Demo',
    },
    profile: {
      cooldownActiveBadge: '48h cooldown active',
      cooldownActiveNote:
        'Expired unused · you can claim another Last Minute spot in {remaining}.',
    },
    footer: {
      brandName: 'Orza Guide',
      brandTagline:
        'Independent guide to boutique fitness studios in Mexico City. Discover, train, and track your journey.',
      platformTitle: 'Platform',
      explore: 'Explore',
      passport: 'Passport',
      ownStudio: 'Own a studio?',
      ownStudioSubject: 'I own a studio on Orza Guide',
      legalContactTitle: 'Legal & Contact',
      privacyPolicy: 'Privacy Policy',
      termsOfUse: 'Terms & Conditions',
      rightsReserved: 'Orza Guide. All rights reserved.',
      madeInCdmx: 'Made in Mexico City',
    },
  },
};
