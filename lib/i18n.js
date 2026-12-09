'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const LANG_STORAGE_KEY = 'orza_lang';
const LANG_EVENT = 'orza-lang-change';

const OrzaLangContext = createContext(null);

function normalizeLang(value) {
  return value === 'en' ? 'en' : 'es';
}

export function OrzaLangProvider({ children }) {
  const [lang, setLangState] = useState('es');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'es') {
        setLangState(saved);
        if (typeof document !== 'undefined') {
          document.documentElement.lang = saved;
        }
      }
    } catch {
      // Ignore storage access errors
    }

    const handleCustomSync = (e) => {
      const next = e?.detail;
      if (next === 'en' || next === 'es') {
        setLangState(next);
        if (typeof document !== 'undefined') {
          document.documentElement.lang = next;
        }
      }
    };

    const handleStorageSync = (e) => {
      if (e.key === LANG_STORAGE_KEY && (e.newValue === 'en' || e.newValue === 'es')) {
        setLangState(e.newValue);
        if (typeof document !== 'undefined') {
          document.documentElement.lang = e.newValue;
        }
      }
    };

    window.addEventListener(LANG_EVENT, handleCustomSync);
    window.addEventListener('storage', handleStorageSync);
    return () => {
      window.removeEventListener(LANG_EVENT, handleCustomSync);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  const setLang = useCallback((next) => {
    const safe = normalizeLang(next);
    setLangState(safe);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = safe;
    }
    try {
      localStorage.setItem(LANG_STORAGE_KEY, safe);
    } catch {
      // Ignore storage write errors (e.g. private browsing)
    }
    try {
      window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: safe }));
    } catch {
      // Ignore event dispatch errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'es' ? 'en' : 'es');
  }, [lang, setLang]);

  return (
    <OrzaLangContext.Provider value={{ lang, setLang, toggleLang }}>
      {children}
    </OrzaLangContext.Provider>
  );
}

export function useOrzaLang() {
  const ctx = useContext(OrzaLangContext);
  const [fallbackLang, setFallbackLang] = useState('es');

  useEffect(() => {
    if (ctx) return undefined;

    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'es') {
        setFallbackLang(saved);
      }
    } catch {
      // Ignore storage access errors
    }

    const handleSync = (e) => {
      const next = e?.detail;
      if (next === 'en' || next === 'es') {
        setFallbackLang(next);
      }
    };

    const handleStorage = (e) => {
      if (e.key === LANG_STORAGE_KEY && (e.newValue === 'en' || e.newValue === 'es')) {
        setFallbackLang(e.newValue);
      }
    };

    window.addEventListener(LANG_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(LANG_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, [ctx]);

  const fallbackSetLang = useCallback((next) => {
    const safe = normalizeLang(next);
    setFallbackLang(safe);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = safe;
    }
    try {
      localStorage.setItem(LANG_STORAGE_KEY, safe);
    } catch {
      // Ignore storage errors
    }
    try {
      window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: safe }));
    } catch {
      // Ignore event errors
    }
  }, []);

  const fallbackToggleLang = useCallback(() => {
    fallbackSetLang(fallbackLang === 'es' ? 'en' : 'es');
  }, [fallbackLang, fallbackSetLang]);

  if (ctx) {
    return ctx;
  }

  return {
    lang: fallbackLang,
    setLang: fallbackSetLang,
    toggleLang: fallbackToggleLang,
  };
}

export const UI_COPY = {
  es: {
    nav: {
      ariaLabel: 'Navegación principal',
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
    passport: {
      eyebrow: 'Registro Fitness CDMX',
      title: 'Tu Passport',
      guestBannerTitle: 'Activa tu Pasaporte Orza',
      guestBannerSubtitle:
        'Inicia sesión o crea tu cuenta gratis para registrar check-ins y llevar tu historial.',
      signInBtn: 'Entrar',
      studiosVisited: 'Estudios visitados',
      checkinSingular: 'check-in',
      checkinPlural: 'check-ins',
      loading: 'Cargando historial...',
      emptyTitle: 'Aún no tienes check-ins en tu Passport',
      emptyLoggedIn:
        'Cuando estés en un estudio, entra a su perfil y registra tu visita del día.',
      emptyGuest:
        'Crea tu cuenta gratis para hacer check-in cuando visites tus estudios favoritos.',
      exploreStudios: 'Explorar estudios',
      signUpOrIn: 'Registrarse / Iniciar sesión',
      lastVisit: 'Última vez:',
      viewHistoryTitle: 'Ver historial de visitas',
      visitHistory: 'Historial de visitas',
      deleteCheckinTitle: 'Eliminar este check-in',
    },
    top4: {
      eyebrow: 'Favoritos Curados',
      title: 'Tu Top 4',
      subtitle: 'Tus 4 estudios favoritos de CDMX, siempre a la mano.',
      loading: 'Cargando favoritos...',
      slotLabel: 'Lugar #{num}',
      chooseStudio: 'Elegir estudio',
      removeTitle: 'Quitar del Top 4',
      generatingCard: 'Generando tarjeta...',
      shareStories: 'Compartir en Stories ✦',
      shareHintLoggedIn: 'Formato vertical 9:16 listo para Instagram Stories',
      shareHintGuest:
        'Crea tu cuenta o inicia sesión para compartir tu tarjeta en Stories',
      shareTitle: 'Mi Top 4 en Orza',
      shareText: 'Mi Top 4 de estudios en CDMX · Orza — The Fitness Guide',
      modalCloseAria: 'Cerrar',
      modalTitle: 'Regístrate para compartir tu Top 4',
      modalBody:
        'Crea tu cuenta gratis o inicia sesión para generar tu tarjeta de Instagram Stories y guardar tu Top 4 y Pasaporte en todos tus dispositivos. Tu selección actual ya está guardada.',
      modalPrimaryBtn: 'Registrarse / Iniciar sesión',
      modalSecondaryBtn: 'Seguir editando mi Top 4',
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
      eyebrow: 'Tarjeta de Miembro',
      title: 'Tu Perfil',
      signOut: 'Salir',
      loading: 'Cargando perfil...',
      redirectTop4Prefix: 'Inicia sesión o crea tu cuenta para volver a tu',
      redirectTop4Suffix: 'y compartirlo en Stories.',
      redirectSpotNewsPrefix:
        'Inicia sesión o crea tu cuenta gratis para desbloquear los códigos exclusivos de',
      signInTab: 'Iniciar sesión',
      signUpTab: 'Crear cuenta',
      nameLabel: 'Nombre o apodo',
      namePlaceholder: 'Ej. Alex',
      emailLabel: 'Correo electrónico',
      emailPlaceholder: 'tu@correo.com',
      passwordLabel: 'Contraseña',
      passwordPlaceholder: 'Mínimo 8 caracteres',
      showPasswordAria: 'Ver contraseña',
      hidePasswordAria: 'Ocultar contraseña',
      processing: 'Procesando...',
      joinOrza: 'Unirme a Orza',
      enter: 'Entrar',
      forgotPassword: '¿Olvidaste tu contraseña?',
      emailInUseError: 'Correo en uso',
      invalidCredentialsError: 'Correo o contraseña incorrectos.',
      signupConfirmMsg:
        '¡Cuenta creada! Revisa tu correo para confirmarla y luego inicia sesión.',
      forgotEmailRequired:
        'Escribe tu correo electrónico arriba para enviarte el enlace.',
      forgotSendError:
        'No pudimos enviar el correo. Intenta de nuevo en unos minutos.',
      forgotSendSuccess:
        '¡Listo! Revisa tu correo (o spam) para restablecer tu contraseña.',
      adminPanelTitle: 'Panel Maestro',
      adminAuditorDesc: 'Auditoría Reales vs. Fake y bitácora',
      adminDefaultDesc: 'Estadísticas, estudios, planes, firmas y moderación',
      studioPortalDemoTitle: 'Portal Estudio (Modo Demo)',
      studioPortalOwnerTitle: 'Administrar mi Estudio',
      studioPortalDemoDesc: 'Simular promociones y estadísticas para ventas',
      studioPortalOwnerDesc: 'Drop-in, coaches, promociones y métricas reales',
      spotNewsBannerSub: 'Promos & Drops · Recovery & Salud',
      demoEnvTitle: 'Entorno Demo User (Check-in Fake)',
      demoEnvDesc:
        'Simula visitas en vivo sin alterar los contadores reales ni el GPS.',
      simulateBtn: 'Simular',
      demoCheckinSuccess:
        '¡Check-in Demo registrado! (Marcado como is_demo = true)',
      demoCheckinError: 'Error en simulación: ',
      memberFallbackName: 'Miembro Orza',
      ambassadorBadge: 'Embajador',
      shareStoriesTitle: 'Compartir en Stories (9:16 PNG)',
      passportStoryBtn: 'Pasaporte 9:16',
      top4StoryBtn: 'Top 4 9:16',
      needTop4Alert:
        'Agrega al menos 1 estudio en tu Top 4 para generar tu tarjeta.',
      passportStoryTitle: 'Mi Pasaporte Orza · CDMX',
      passportStoryText: 'Mi progreso en Orza — The Fitness Guide CDMX',
      top4StoryTitle: 'Mi Top 4 en Orza',
      top4StoryText: 'Mi Top 4 de estudios en CDMX · Orza — The Fitness Guide',
      myCouponsTitle: 'Mis cupones',
      couponSingular: 'cupón',
      couponPlural: 'cupones',
      emptyCoupons: 'Aún no has reclamado cupones ni promociones de estudios.',
      explorePromosCta: 'Explorar estudios con promociones →',
      statusClaimed: 'Reclamado',
      statusRedeemed: 'Canjeado ✓',
      statusExpired: 'Expirado',
      statusCanceled: 'Cancelado',
      studioPromoFallback: 'Promoción de estudio',
      expiredAtLabel: 'Expiró a las {time} CDMX',
      expiresInLabel: 'Expira en {remaining} · {time} CDMX',
      copy: 'Copiar',
      copied: 'Copiado',
      validUntil: 'Válido hasta',
      cooldownActiveBadge: 'Cooldown 48 h activo',
      cooldownActiveNote:
        'Expiró sin canje · podrás reclamar otro Last Minute en {remaining}.',
      vouchersTitle: 'Cortesías Embajador',
      vouchersAvailable: 'disponibles',
      vouchersEmpty: 'Aún no tienes códigos descubiertos asignados este mes.',
      voucherRedeemed: 'Canjeado',
      voucherAnyStudio: 'Cualquier estudio aliado',
      voucherExpires: 'Vence',
      copyCodeTitle: 'Copiar código',
      preferencesTitle: 'Tus preferencias',
      mainMembershipLabel: 'Membresía principal',
      directMembershipOption: 'Directo / Varias',
      yourTierOf: 'Tu nivel de {membership}',
      tierHint:
        'Usaremos tu nivel para activar el botón rápido “Mi plan” en Explorar y confirmar acceso en cada estudio.',
      mainZoneLabel: 'Zona principal en CDMX',
      otherZoneOption: 'Otra zona',
      saveChanges: 'Guardar cambios',
      changesSaved: 'Cambios guardados',
      savePrefsError: 'No se pudieron guardar tus preferencias: ',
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
      ariaLabel: 'Main navigation',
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
    passport: {
      eyebrow: 'CDMX Fitness Log',
      title: 'Your Passport',
      guestBannerTitle: 'Activate your Orza Passport',
      guestBannerSubtitle:
        'Sign in or create a free account to log check-ins and track your history.',
      signInBtn: 'Sign in',
      studiosVisited: 'Studios visited',
      checkinSingular: 'check-in',
      checkinPlural: 'check-ins',
      loading: 'Loading history...',
      emptyTitle: 'No check-ins in your Passport yet',
      emptyLoggedIn:
        'When you are at a studio, open its profile and log your visit for the day.',
      emptyGuest:
        'Create a free account to check in when you visit your favorite studios.',
      exploreStudios: 'Explore studios',
      signUpOrIn: 'Sign up / Sign in',
      lastVisit: 'Last visit:',
      viewHistoryTitle: 'View visit history',
      visitHistory: 'Visit history',
      deleteCheckinTitle: 'Delete this check-in',
    },
    top4: {
      eyebrow: 'Curated Favorites',
      title: 'Your Top 4',
      subtitle: 'Your 4 favorite CDMX studios, always at hand.',
      loading: 'Loading favorites...',
      slotLabel: 'Spot #{num}',
      chooseStudio: 'Choose studio',
      removeTitle: 'Remove from Top 4',
      generatingCard: 'Generating card...',
      shareStories: 'Share to Stories ✦',
      shareHintLoggedIn: '9:16 vertical format ready for Instagram Stories',
      shareHintGuest:
        'Create an account or sign in to share your card to Stories',
      shareTitle: 'My Top 4 on Orza',
      shareText: 'My Top 4 CDMX studios · Orza — The Fitness Guide',
      modalCloseAria: 'Close',
      modalTitle: 'Sign up to share your Top 4',
      modalBody:
        'Create a free account or sign in to generate your Instagram Stories card and sync your Top 4 and Passport across devices. Your current selection is already saved.',
      modalPrimaryBtn: 'Sign up / Sign in',
      modalSecondaryBtn: 'Keep editing my Top 4',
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
      eyebrow: 'Member Card',
      title: 'Your Profile',
      signOut: 'Sign out',
      loading: 'Loading profile...',
      redirectTop4Prefix: 'Sign in or create an account to return to your',
      redirectTop4Suffix: 'and share it to Stories.',
      redirectSpotNewsPrefix:
        'Sign in or create a free account to unlock exclusive codes in',
      signInTab: 'Sign in',
      signUpTab: 'Create account',
      nameLabel: 'Name or nickname',
      namePlaceholder: 'e.g. Alex',
      emailLabel: 'Email address',
      emailPlaceholder: 'you@email.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'At least 8 characters',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      processing: 'Processing...',
      joinOrza: 'Join Orza',
      enter: 'Sign in',
      forgotPassword: 'Forgot your password?',
      emailInUseError: 'Email already in use',
      invalidCredentialsError: 'Incorrect email or password.',
      signupConfirmMsg:
        'Account created! Check your inbox to confirm it, then sign in.',
      forgotEmailRequired:
        'Enter your email address above so we can send the reset link.',
      forgotSendError:
        'We could not send the email. Please try again in a few minutes.',
      forgotSendSuccess:
        'Done! Check your inbox (or spam folder) to reset your password.',
      adminPanelTitle: 'Master Panel',
      adminAuditorDesc: 'Real vs. Demo audit and logs',
      adminDefaultDesc: 'Stats, studios, plans, verification, and moderation',
      studioPortalDemoTitle: 'Studio Portal (Demo Mode)',
      studioPortalOwnerTitle: 'Manage my Studio',
      studioPortalDemoDesc: 'Simulate promos and stats for sales demos',
      studioPortalOwnerDesc: 'Drop-in, coaches, promotions, and real metrics',
      spotNewsBannerSub: 'Promos & Drops · Recovery & Health',
      demoEnvTitle: 'Demo User Environment (Fake Check-in)',
      demoEnvDesc:
        'Simulate live visits without affecting real counters or GPS.',
      simulateBtn: 'Simulate',
      demoCheckinSuccess: 'Demo check-in logged! (Marked as is_demo = true)',
      demoCheckinError: 'Simulation error: ',
      memberFallbackName: 'Orza Member',
      ambassadorBadge: 'Ambassador',
      shareStoriesTitle: 'Share to Stories (9:16 PNG)',
      passportStoryBtn: 'Passport 9:16',
      top4StoryBtn: 'Top 4 9:16',
      needTop4Alert:
        'Add at least 1 studio to your Top 4 to generate your card.',
      passportStoryTitle: 'My Orza Passport · CDMX',
      passportStoryText: 'My progress on Orza — The Fitness Guide CDMX',
      top4StoryTitle: 'My Top 4 on Orza',
      top4StoryText: 'My Top 4 CDMX studios · Orza — The Fitness Guide',
      myCouponsTitle: 'My coupons',
      couponSingular: 'coupon',
      couponPlural: 'coupons',
      emptyCoupons: 'You have not claimed any studio coupons or promos yet.',
      explorePromosCta: 'Explore studios with promos →',
      statusClaimed: 'Claimed',
      statusRedeemed: 'Redeemed ✓',
      statusExpired: 'Expired',
      statusCanceled: 'Canceled',
      studioPromoFallback: 'Studio promotion',
      expiredAtLabel: 'Expired at {time} CDMX',
      expiresInLabel: 'Expires in {remaining} · {time} CDMX',
      copy: 'Copy',
      copied: 'Copied',
      validUntil: 'Valid until',
      cooldownActiveBadge: '48h cooldown active',
      cooldownActiveNote:
        'Expired unused · you can claim another Last Minute spot in {remaining}.',
      vouchersTitle: 'Ambassador Vouchers',
      vouchersAvailable: 'available',
      vouchersEmpty: 'You have no open vouchers assigned this month yet.',
      voucherRedeemed: 'Redeemed',
      voucherAnyStudio: 'Any partner studio',
      voucherExpires: 'Expires',
      copyCodeTitle: 'Copy code',
      preferencesTitle: 'Your preferences',
      mainMembershipLabel: 'Main membership',
      directMembershipOption: 'Direct / Multiple',
      yourTierOf: 'Your {membership} tier',
      tierHint:
        'We will use your tier to power the quick “My plan” filter in Explore and confirm access at each studio.',
      mainZoneLabel: 'Main area in CDMX',
      otherZoneOption: 'Other area',
      saveChanges: 'Save changes',
      changesSaved: 'Changes saved',
      savePrefsError: 'Could not save your preferences: ',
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
