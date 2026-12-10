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
      geoUnsupported: 'Tu navegador no soporta geolocalización.',
      geoDenied: 'Activa el permiso de ubicación para ver estudios cercanos.',
      resultSingular: 'resultado',
      resultPlural: 'resultados',
      emptyRequestPrompt:
        '¿No encuentras este estudio? Solicita que lo agreguemos',
      requestStudioBtn: 'Solicitar estudio',
      missingFavoritePrefix: '¿Falta tu estudio favorito?',
      missingFavoriteCta: 'Sugiérelo aquí',
      requestModalEyebrow: 'Comunidad Orza',
      requestModalTitle: 'Solicitar estudio',
      requestModalSubtitle:
        'Cuéntanos qué estudio te gustaría ver en la guía para revisarlo y agregarlo.',
      requestModalClose: 'Cerrar',
      requestStudioNameLabel: 'Nombre del estudio',
      requestStudioNamePlaceholder: 'Ej. Commando Studio',
      requestZoneLabel: 'Zona / Colonia',
      requestZonePlaceholder: 'Ej. Polanco, Roma Norte, Interlomas...',
      requestLinkLabel: 'Instagram o sitio web (opcional)',
      requestLinkPlaceholder: 'Ej. @estudio o https://...',
      requestEmailLabel: 'Tu correo (opcional)',
      requestEmailPlaceholder:
        'Para avisarte cuando lo agreguemos o si eres del estudio',
      requestSubmitting: 'Enviando...',
      requestSubmitBtn: 'Enviar solicitud',
      requestSuccessTitle: '¡Gracias! Revisaremos tu solicitud pronto.',
      requestSuccessSub: 'Tu sugerencia ayuda a mantener completa la guía de Orza.',
      requestErrorGeneric:
        'No pudimos enviar tu solicitud en este momento. Intenta de nuevo.',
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
      loadingStudio: 'Cargando ficha del estudio...',
      notFoundStudio: 'No encontramos este estudio.',
      backToExplore: 'Volver a Explorar',
      validatingLocation: 'Validando ubicación...',
      checkedInToday: 'Hoy ✓ ({count}×)',
      checkinCountBtn: 'Check-in ({count}×)',
      checkinPassportBtn: 'Check-in Passport',
      inYourTop4: 'En tu Top 4 ★',
      addToTop4: 'Agregar a Top 4',
      dropinHeroLabel: 'Clase suelta',
      fromHeroLabel: 'Desde',
      dropinEyebrow: 'Clase suelta (Drop-in)',
      directBookingTitle: 'Reserva directa',
      directWithStudio: 'Directo con estudio',
      bookDropinCta: 'Reservar clase suelta',
      promosTitle: 'Promociones y cupones',
      activeSingular: 'activa',
      activePlural: 'activas',
      promoTypeCoupon: 'Cupón',
      promoTypeFirstClass: 'Primera clase',
      promoTypePromo: 'Promoción',
      promoTypeLastMinute: 'Last Minute',
      validUntil: 'Válido hasta',
      statusRedeemed: 'Canjeado ✓',
      statusExpired: 'Expirado',
      couponClaimed: 'Cupón reclamado',
      couponCodeLabel: 'Código de cupón',
      claiming: 'Reclamando...',
      claimAndReveal: 'Reclamar y revelar código',
      claimPromo: 'Reclamar promoción',
      vibeEyebrow: 'El Vibe',
      membershipsTitle: 'Membresías y reglas',
      configureTierProfile: 'Configurar mi nivel en Perfil →',
      notIncluded: 'No incluido',
      included: 'Incluido',
      bookingLabel: 'Reserva:',
      cancellationLabel: 'Cancelación:',
      classesTitle: 'Clases disponibles',
      logisticsTitle: 'Logística y amenities',
      equipmentRequired: 'Requiere equipo especial',
      noEquipmentRequired: 'Sin equipo especial',
      visitOfficialSite: 'Visitar sitio oficial',
      allReviewsPill: 'Todas',
      reviewSingular: 'reseña',
      reviewPlural: 'reseñas',
      filteredSuffix: ' filtradas',
      cancelBtn: 'Cancelar',
      writeReviewBtn: '+ Escribir reseña',
      studioRatingLabel: 'Calificación del estudio',
      authorPlaceholder: 'Tu nombre o apodo',
      coachOptionalOption: 'Coach (opcional)',
      otherCoachOption: 'Otro coach...',
      coachNamePlaceholder: 'Escribe el nombre del coach',
      coachRatingLabel: 'Calificación del coach',
      classVibeLabel: 'Vibe de la clase (opcional)',
      commentPlaceholder: '¿Qué tal la clase, la música, las instalaciones o el coach?',
      publishingReview: 'Publicando...',
      publishReviewBtn: 'Publicar reseña',
      noCoachReviews: 'Aún no hay reseñas para este coach.',
      beFirstToReview: 'Sé el primero en reseñar este estudio.',
      seeAllReviews: 'Ver todas las reseñas',
      memberFallback: 'Miembro Orza',
      coachLabel: 'Coach:',
      claimOwnerQuestion: '¿Eres dueño o parte del equipo de {studio}?',
      claimOwnerDesc:
        'Reclama tu perfil para subir tu logo oficial, fotos del estudio, gestionar coaches y activar promociones.',
      claimProfileBtn: 'Reclamar perfil',
      closeAria: 'Cerrar',
      modalPassportTitle: 'Inicia sesión para hacer check-in',
      modalPromoTitle: 'Inicia sesión para reclamar tu cupón',
      modalReviewTitle: 'Solo la comunidad de Orza puede reseñar',
      modalPassportDesc:
        'Crea tu cuenta gratis o inicia sesión para registrar tus visitas a {studio} y llevar tu historial en el Passport.',
      modalPromoDesc:
        'Crea tu cuenta gratis o inicia sesión para guardar promociones y cupones exclusivos de {studio} en tu perfil.',
      modalReviewDesc:
        'Crea tu cuenta gratis o inicia sesión para compartir tu reseña sobre {studio} y ayudar a la comunidad.',
      modalReportTitle: 'Inicia sesión para reportar esta reseña',
      modalReportDesc:
        'Necesitamos verificar tu cuenta para enviar reportes de moderación y mantener segura la comunidad de {studio}.',
      modalSignInBtn: 'Registrarse / Iniciar sesión',
      modalKeepExploring: 'Continuar sin cuenta',
      reportReviewBtn: 'Reportar',
      reportedReviewBadge: 'Reportada',
      reportModalEyebrow: 'Moderación de comunidad',
      reportModalTitle: 'Reportar reseña',
      reportModalSubtitle:
        'Selecciona el motivo del reporte. Nuestro equipo revisará esta reseña para mantener una comunidad segura.',
      reportReasonLabel: 'Motivo del reporte',
      reportReasonSpam: 'Spam',
      reportReasonOffensive: 'Contenido ofensivo',
      reportReasonFake: 'Reseña falsa',
      reportReasonOther: 'Otro',
      reportCommentsLabel: 'Comentarios adicionales (opcional)',
      reportCommentsPlaceholder:
        'Comparte detalles útiles para el equipo de moderación...',
      reportCancelBtn: 'Cancelar',
      reportSubmitBtn: 'Enviar reporte',
      reportSubmitting: 'Enviando...',
      reportSuccessTitle: 'Reporte enviado',
      reportSuccessDesc:
        'Gracias por ayudarnos a cuidar la comunidad. Revisaremos esta reseña pronto.',
      reportErrorGeneric:
        'No pudimos enviar tu reporte en este momento. Intenta de nuevo.',
      alertCheckinDailyLimit: 'No se puede hacer check-in más de 1 vez al día.',
      alertCheckinSuccess: 'Check-in realizado con éxito.',
      alertCheckinGeoUnsupported:
        'Tu navegador no soporta geolocalización para validar el check-in.',
      alertCheckinNoCoords:
        'Este estudio aún no tiene coordenadas configuradas para validar el check-in.',
      alertCheckinTooFar:
        'Debes estar en el estudio (máximo 200 m) para hacer check-in. Actualmente {distance}.',
      alertCheckinGeoDenied:
        'Activa el permiso de ubicación en tu navegador para verificar que estás en el estudio.',
      distanceKm: 'estás a {km} km',
      distanceM: 'estás a {m} m',
      alertRewardRedeemed: '¡Recompensa canjeada: {reward}! Muéstrala en recepción o barra.',
      alertRewardError: 'No se pudo canjear la recompensa: ',
      alertClaimError: 'No se pudo reclamar la promoción: ',
      alertTop4Full:
        'Tu Top 4 ya está lleno. Quita un estudio en la pestaña Top 4 para agregar este.',
      alertBadWords: 'Por favor evita usar lenguaje ofensivo en tu reseña.',
      alertReviewError: 'No se pudo guardar la reseña: ',
      locationCardTitle: 'Ubicación',
      openInMaps: 'Ver en Google Maps',
    },
    passport: {
      eyebrow: 'Registro Fitness CDMX',
      title: 'Tu Passport',
      guestBannerTitle: 'Activa tu Pasaporte Orza',
      guestBannerSubtitle:
        'Inicia sesión o crea tu cuenta gratis para registrar check-ins y llevar tu historial.',
      signInBtn: 'Entrar',
      studiosVisited: 'Estudios visitados',
      studioVisitedSingular: 'estudio visitado',
      studioVisitedPlural: 'estudios visitados',
      starterTier: 'Inicio',
      perksBtn: 'Cortesías',
      nextTierHint: 'Faltan {remaining} check-ins para {tier}',
      nextTierHintSingular: 'Falta 1 check-in para {tier}',
      maxTierReached: 'Nivel máximo {tier} alcanzado',
      perksModalTitle: 'Tus Cortesías',
      perksModalSubtitle: 'Beneficios desbloqueados con tus check-ins del Passport.',
      perksModalClose: 'Cerrar',
      perksEmptyTitle: 'Aún no tienes cortesías desbloqueadas',
      perksEmptyDesc:
        'Al acumular check-ins en estudios participantes, tus cortesías aparecerán aquí automáticamente.',
      perksVisitsLabel: '{visits} visitas acumuladas (meta {required})',
      perksDefaultTitle: 'Cortesía del estudio',
      perksViewStudio: 'Ver estudio →',
      perkProgressLabel: '{visits} / {required} para cortesía',
      perkUnlockedLabel: 'Cortesía desbloqueada',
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
      continueWithoutAccount: 'Continuar sin cuenta',
      continueWithoutAccountSub: 'Explora estudios sin registrarte',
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
      deleteAccountSectionTitle: 'Eliminar cuenta',
      deleteAccountSectionDesc:
        'Puedes eliminar permanentemente tu cuenta, tus check-ins del Passport y tus datos personales en cualquier momento.',
      deleteAccountOpenBtn: 'Eliminar mi cuenta',
      deleteAccountModalEyebrow: 'Acción irreversible',
      deleteAccountModalTitle: '¿Eliminar tu cuenta?',
      deleteAccountModalWarning:
        'Esta acción no se puede deshacer. Se eliminarán tus check-ins del Passport, tu Top 4 y tu acceso a Orza Guide, y se liberará tu correo electrónico.',
      deleteAccountConfirmLabel: 'Escribe ELIMINAR para confirmar',
      deleteAccountConfirmWord: 'ELIMINAR',
      deleteAccountConfirmPlaceholder: 'ELIMINAR',
      deleteAccountCancelBtn: 'Cancelar',
      deleteAccountConfirmBtn: 'Eliminar permanentemente',
      deleteAccountDeleting: 'Eliminando cuenta...',
      deleteAccountError:
        'No pudimos eliminar tu cuenta en este momento. Intenta de nuevo o escríbenos a {email}.',
      legalLinkPrivacy: 'Privacidad',
      legalLinkTerms: 'Términos',
      legalLinkSupport: 'Soporte',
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
      supportLink: 'Centro de Soporte',
      rightsReserved: 'Orza Guide. Todos los derechos reservados.',
      madeInCdmx: 'Hecho en Ciudad de México',
    },
    legalPrivacy: {
      backLink: '← Volver a Orza Guide',
      eyebrow: 'Legal · Orza Guide',
      title: 'Política de Privacidad',
      lastUpdated: 'Última actualización: diciembre de 2026',
      s1Title: '1. Responsable del tratamiento de datos',
      s1AvailableAt: 'disponible en',
      s1BodyBeforeEmail:
        'es responsable del uso, tratamiento y protección de los datos personales que compartes al utilizar nuestra plataforma, de conformidad con la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP) en México. Para cualquier duda o solicitud relacionada con tu privacidad, puedes escribirnos directamente a',
      s2Title: '2. Datos personales que recopilamos',
      s2Intro:
        'Para ofrecerte las funcionalidades de Orza Guide podemos recopilar las siguientes categorías de información:',
      s2AccountLabel: 'Datos de cuenta y perfil:',
      s2AccountText:
        'dirección de correo electrónico, nombre o apodo de perfil, zona preferida y membresía configurada.',
      s2ContentLabel: 'Contenido generado por el usuario:',
      s2ContentText:
        'reseñas, calificaciones de estudios y coaches, selección de Top 4 y registros de check-ins en tu Passport.',
      s2LocationLabel: 'Ubicación GPS puntual (opcional):',
      s2LocationTextBefore:
        'únicamente se solicita cuando el usuario activa la función "Cerca de mí" o realiza un check-in en Passport para validar proximidad física dentro de un radio de 200 metros. Orza Guide',
      s2LocationNoBold: 'no',
      s2LocationTextAfter:
        'rastrea, monitorea ni almacena tu ubicación en segundo plano.',
      s2CookiesLabel: 'Cookies esenciales de sesión:',
      s2CookiesText:
        'necesarias para mantener tu sesión iniciada y guardar tus preferencias básicas de navegación (como el idioma seleccionado).',
      s3Title: '3. Finalidad del uso de tus datos',
      s3Intro: 'Utilizamos tu información personal exclusivamente para:',
      s3Item1: 'Crear, administrar y autenticar tu cuenta en la plataforma.',
      s3Item2:
        'Mostrar tus reseñas, calificaciones y actividad pública dentro de la comunidad de Orza Guide.',
      s3Item3:
        'Validar tus check-ins del Passport (radio de 200 m) y mostrar estudios cercanos cuando tú lo solicitas.',
      s3Item4:
        'Mejorar el funcionamiento, seguridad, moderación y soporte de la plataforma.',
      s3NoSellNotice:
        'Orza Guide no vende, alquila ni comercializa tus datos personales a terceros bajo ninguna circunstancia.',
      s4Title: '4. Almacenamiento y seguridad',
      s4BodyBefore:
        'Tus datos se almacenan y procesan en infraestructura en la nube con cifrado en tránsito y en reposo, además de controles estrictos de acceso a nivel de base de datos y red a través de proveedores especializados como',
      s4And: 'y',
      s4BodyAfter:
        'Implementamos medidas técnicas y administrativas razonables para proteger tu información contra acceso no autorizado, pérdida o alteración.',
      s5Title: '5. Derechos ARCO (LFPDPPP) y eliminación de cuenta',
      s5Body1:
        'Conforme a la LFPDPPP en México, tienes derecho a Acceder, Rectificar, Cancelar u Oponerte al tratamiento de tus datos personales (Derechos ARCO), así como a eliminar tu cuenta de manera permanente.',
      s5SelfServiceBeforeLink:
        'Puedes eliminar tu cuenta y tus datos personales directamente en cualquier momento desde la sección "Eliminar cuenta" en',
      s5SelfServiceLinkLabel: 'tu Perfil (/perfil)',
      s5SelfServiceAfterLink: '.',
      s5Body2BeforeEmail:
        'También puedes ejercer tus Derechos ARCO o solicitar asistencia escribiendo desde tu correo registrado a',
      s5Or: 'o a',
      s5Body2AfterEmail:
        'indicando el derecho que deseas ejercer o tu solicitud de baja definitiva.',
      s6Title: '6. Cambios a esta Política de Privacidad',
      s6Body:
        'Orza Guide puede actualizar esta Política de Privacidad para reflejar cambios legales, técnicos u operativos en la plataforma. Cualquier modificación será publicada en esta misma página indicando la nueva fecha de última actualización.',
    },
    legalTerms: {
      backLink: '← Volver a Orza Guide',
      eyebrow: 'Legal · Orza Guide',
      title: 'Términos y Condiciones',
      lastUpdated: 'Última actualización: diciembre de 2026',
      s1Title: '1. Naturaleza del servicio y acceso gratuito',
      s1AvailableAt: 'disponible en',
      s1Body:
        'es una guía digital independiente de descubrimiento, reseñas y seguimiento personal de estudios boutique de fitness en la Ciudad de México. Orza Guide no vende clases, no gestiona reservaciones ni actúa como intermediario comercial entre los usuarios y los estudios listados.',
      s1FreeNotice:
        'Orza Guide es 100% gratuito para los usuarios. No existen compras dentro de la aplicación (In-App Purchases) ni suscripciones para atletas. Cualquier plan de pago o visibilidad destacada es exclusivamente B2B para estudios y se contrata completamente fuera de la aplicación.',
      s2Title: '2. Información de estudios y promociones',
      s2Body:
        'Toda la información publicada sobre ubicaciones, disciplinas, horarios, amenidades, membresías aceptadas (como Wellhub, TotalPass o Fitpass), tarifas de clase suelta y promociones tiene fines estrictamente informativos y puede cambiar sin previo aviso por decisión exclusiva de cada estudio o proveedor de membresías. Te recomendamos confirmar siempre la disponibilidad y condiciones vigentes directamente con el estudio antes de asistir.',
      s3Title: '3. Reglas de comunidad, reseñas y moderación',
      s3Body:
        'Al publicar reseñas, calificaciones o comentarios en Orza Guide, te comprometes a compartir únicamente experiencias reales, honestas y respetuosas. Mantenemos tolerancia cero frente a spam, acoso, lenguaje de odio, contenido ofensivo, difamación, reseñas falsas o conflictos de interés. Los usuarios pueden reportar cualquier reseña inapropiada directamente desde la ficha del estudio, y Orza Guide se reserva el derecho de moderar, eliminar contenido o suspender cuentas que incumplan estas reglas.',
      s4Title: '4. Propiedad intelectual',
      s4Body:
        'El diseño, código fuente, interfaz, marca, identidad visual y contenido editorial original pertenecen a Orza Guide y están protegidos por la legislación aplicable. Las marcas, nombres comerciales y logotipos de los estudios mostrados en la plataforma pertenecen a sus respectivos propietarios y se exhiben únicamente con fines informativos y de referencia dentro de la guía.',
      s5Title: '5. Limitación de responsabilidad',
      s5Body:
        'La asistencia y participación en clases o actividades físicas en los estudios listados se realiza bajo tu propia responsabilidad y directamente con el establecimiento correspondiente. Orza Guide no asume responsabilidad alguna por la calidad del servicio, lesiones, cancelaciones, cambios de horario, políticas internas o incidentes ocurridos en los estudios que aparecen en la plataforma.',
      s6Title: '6. Contacto y reclamaciones',
      s6Intro:
        'Para brindarte atención directa según tu consulta, utiliza el canal correspondiente:',
      s6StudiosLabel: 'Representantes de estudios',
      s6StudiosDesc:
        '(actualizar información, reclamar perfiles, promociones o alianzas):',
      s6PrivacyLabel: 'Privacidad y datos personales',
      s6PrivacyDesc: '(Derechos ARCO y eliminación de cuenta):',
      s6GeneralLabel: 'Dudas generales y soporte de usuarios:',
    },
    support: {
      backLink: '← Volver a Orza Guide',
      eyebrow: 'Ayuda · Orza Guide',
      title: 'Centro de Soporte',
      subtitle:
        '¿Tienes alguna duda sobre tu cuenta, tu Passport o un estudio? Aquí encuentras nuestros canales directos y respuestas rápidas.',
      contactTitle: 'Contacto directo',
      usersCardEyebrow: 'Usuarios y comunidad',
      usersCardTitle: 'Soporte general',
      usersCardDesc:
        'Dudas sobre la app, check-ins, reportes de contenido, sugerencias o eliminación de cuenta.',
      studiosCardEyebrow: 'Estudios y alianzas',
      studiosCardTitle: 'Dueños y managers',
      studiosCardDesc:
        'Reclamar perfil, actualizar información operativa, promociones o planes B2B.',
      faqTitle: 'Preguntas frecuentes',
      faq1Q: '¿Cómo funciona el check-in en Passport?',
      faq1A:
        'Cuando estés en el estudio, abre su ficha en Orza Guide y toca "Check-in Passport". Verificamos tu ubicación puntual dentro de un radio de 200 metros (sin rastreo en segundo plano). Puedes registrar máximo 1 check-in por día por estudio en horario de Ciudad de México.',
      faq2Q: '¿Cómo funcionan los niveles del Passport?',
      faq2A:
        'Cada check-in suma a tu historial total y desbloquea niveles: Copper (5), Bronze (10), Silver (15), Gold (20), Platinum (25) y Rhodium (30). Además, en estudios participantes puedes desbloquear cortesías al acumular visitas.',
      faq3Q: '¿Cómo solicito que agreguen un estudio?',
      faq3A:
        'En la vista de Explorar (al final de la lista o cuando tu búsqueda no arroje resultados), toca "¿Falta tu estudio favorito? Sugiérelo aquí" y envíanos el nombre y la zona. Nuestro equipo lo revisará para agregarlo a la guía.',
      faq4Q: '¿Cómo puedo eliminar mi cuenta y mis datos?',
      faq4A:
        'Inicia sesión, entra a tu Perfil (/perfil), baja a la sección "Eliminar cuenta" y confirma escribiendo ELIMINAR. La baja borra tus datos personales y libera tu correo de inmediato. También puedes escribirnos a',
      legalNote: 'Consulta también nuestra',
      privacyLinkLabel: 'Política de Privacidad',
      and: 'y nuestros',
      termsLinkLabel: 'Términos y Condiciones',
    },
    resetPassword: {
      title: 'Nueva contraseña',
      successMsg: '¡Contraseña actualizada! Redirigiendo a tu perfil...',
      newPasswordLabel: 'Contraseña nueva (mín. 8 caracteres)',
      confirmPasswordLabel: 'Confirmar contraseña',
      saving: 'Guardando...',
      saveBtn: 'Guardar contraseña',
      minLenError: 'La contraseña debe tener al menos 8 caracteres.',
      mismatchError: 'Las contraseñas no coinciden.',
      expiredError: 'El enlace expiró o no es válido. Solicita uno nuevo.',
    },
    studioPortal: {
      loading: 'Cargando portal de estudio...',
      gateTitle: 'Portal de Estudios Aliados',
      gateGuestDesc:
        'Inicia sesión con la cuenta vinculada a tu estudio para administrar tu ficha, coaches, promociones y consultar métricas.',
      gateNoStudioDesc:
        'Tu cuenta aún no tiene un estudio asignado. Reclama el perfil de tu estudio en Orza para activar tu portal.',
      goToProfile: 'Ir a Perfil',
      profileLink: 'Perfil',
      signOut: 'Salir',
      portalEyebrow: 'Portal B2B',
      pageTitle: 'Mi Estudio',
      managedBranch: 'Sucursal administrada',
      viewPublicListing: 'Ver mi ficha pública',
      planPrefix: 'Plan',
      untilPrefix: 'hasta',
      hidePlans: 'Ocultar',
      viewPlans: 'Ver planes',
      currentPlanBadge: 'Plan actual',
      requestUpgrade: 'Solicitar upgrade de plan',
      metricCheckins: 'Check-ins reales',
      metricAthletes: 'Atletas únicos',
      metricRedemptions: 'Canjes meta',
      metricCoupons: 'Cupones mes',
      tabOperation: 'Operación',
      tabCoaches: 'Coaches',
      tabPromos: 'Promos',
      dropinTitle: 'Clase suelta (Drop-in)',
      featuredBadge: 'Destacado',
      dropinPriceLabel: 'Precio clase suelta',
      dropinPricePlaceholder: 'Ej. 380',
      currencyLabel: 'Moneda',
      dropinUrlLabel: 'Link directo de reserva / compra',
      dropinUrlPlaceholder: 'https://tuestudio.com/reservar',
      dropinNotesLabel: 'Notas de clase suelta',
      dropinNotesPlaceholder:
        'Ej. Incluye préstamo de zapatos, agua y toalla en tu primera visita.',
      profilePhotosTitle: 'Perfil operativo y fotos',
      vibeLabel: 'Mensaje / Vibe en tu ficha',
      vibePlaceholder:
        'Describe la energía de tu estudio, música o qué distingue a tu comunidad...',
      coverUrlLabel: 'URL de foto de portada',
      logoUrlLabel: 'URL de logo oficial',
      websiteUrlLabel: 'Sitio web oficial',
      bookingWindowLabel: 'Ventana de reserva',
      bookingWindowPlaceholder: 'Ej. 7 días antes',
      cancellationLabel: 'Cancelación',
      cancellationPlaceholder: 'Ej. 12h antes sin cargo',
      equipmentQuestion: '¿Requiere equipo especial?',
      equipmentPlaceholder:
        'Detalle de equipo (ej. Calcetines antiderrapantes, guantes...)',
      disciplinesTitle: 'Disciplinas y clases disponibles',
      mainDisciplinesLabel: 'Disciplinas principales',
      addDisciplinePlaceholder: 'Agregar otra disciplina...',
      addBtn: '+ Añadir',
      classesLabel: 'Clases disponibles (separadas por coma)',
      classesPlaceholder: 'Ej. Reformer Sculpt, Full Body HIIT, Power Yoga',
      amenitiesTitle: 'Amenities',
      addAmenityPlaceholder:
        'Otro amenity (ej. Valet Parking, Sala Infrarroja)...',
      membershipsTitle: 'Membresías aceptadas',
      notAvailableOption: 'No disponible',
      includedOption: 'Incluido',
      wellhubRulesPlaceholder:
        'Reglas Wellhub (ej. reserva previa, horarios, restricciones...)',
      totalpassRulesPlaceholder: 'Reglas TotalPass...',
      fitpassRulesPlaceholder: 'Reglas Fitpass...',
      membershipNotesLabel: 'Notas generales de membresías (opcional)',
      membershipNotesPlaceholder:
        'Ej. Reservas abiertas 48h antes, cancelación con 6h de anticipación...',
      changesSavedBtn: 'Cambios guardados',
      saving: 'Guardando...',
      saveOperationBtn: 'Guardar datos operativos y Drop-in',
      addCoachTitle: 'Agregar coach',
      coachNamePlaceholder: 'Nombre del coach *',
      coachIgPlaceholder: 'Instagram (@usuario)',
      coachDisciplinesPlaceholder:
        'Disciplinas separadas por coma (ej. Pilates, Barre)',
      coachVibesPlaceholder:
        'Vibes separados por coma (ej. Reggaeton, Intenso, Técnico)',
      coachAvatarPlaceholder: 'URL de foto / avatar (opcional)',
      coachPlaylistPlaceholder:
        'Playlist (URL Spotify / Apple Music, opcional)',
      addCoachBtn: 'Agregar coach al estudio',
      emptyCoaches:
        'Aún no has registrado coaches. Agrégalos para que los miembros puedan calificarlos en sus reseñas.',
      statusActive: 'Activo',
      statusPaused: 'Pausado',
      noInstagram: 'Sin Instagram',
      playlistLabel: 'Playlist',
      pauseCoachTitle: 'Pausar coach',
      activateCoachTitle: 'Activar coach',
      deleteCoachTitle: 'Eliminar coach',
      lmTitle: 'Cupo semanal y expiración 4 h',
      activeLabel: 'Activa',
      lmClaimedWeek: 'Reclamados esta semana',
      lmSpotsAvailable: 'Spots disponibles',
      lmSoldOut: 'Sin espacio en la semana',
      lmCapLabel: 'Cupo (máx. {max})',
      lmDiscountLabel: 'Descuento',
      lmCodeLabel: 'Código',
      lmRuleLabel: 'Regla visible (ventana 4 h)',
      lmSavedBtn: 'Last Minute guardado',
      lmSaveBtn: 'Guardar configuración Last Minute',
      lmCancelBtn: 'Dar de baja / Cancelar Last Minute',
      newPromoTitle: 'Nueva promoción o cupón',
      freePlanBadge: 'Plan Free (máx. 1)',
      freePlanNote:
        'En plan Free puedes mantener 1 promoción básica activa. Los planes Partner y Featured desbloquean cupones con código, ofertas de Primera Clase, límites de canje y promociones ilimitadas.',
      promoTypeLabel: 'Tipo',
      promoTypeGeneral: 'Promoción general',
      promoTypeCoupon: 'Cupón con código',
      promoTypeFirstClass: 'Primera clase',
      promoTypeLastMinute: 'Last Minute (4 h)',
      discountTagLabel: 'Etiqueta descuento',
      discountTagPlaceholder: 'Ej. 20% OFF / 2x1',
      promoTitlePlaceholder: 'Título de la promoción *',
      promoCodePlaceholder: 'Código (ej. ORZA20)',
      promoMaxLmPlaceholder: 'Cupo semanal (máx. {max})',
      promoMaxPlaceholder: 'Límite canjes (opcional)',
      promoDescPlaceholder: 'Descripción breve del beneficio...',
      validUntilLabel: 'Válido hasta',
      termsLabel: 'Términos',
      termsPlaceholder: 'Ej. Solo nuevos alumnos',
      publishingPromo: 'Publicando...',
      publishPromoBtn: 'Publicar promoción',
      emptyPromos: 'Aún no tienes promociones ni cupones creados.',
      promoActiveBadge: 'Activa',
      promoInactiveBadge: 'Dada de baja',
      expiresLabel: 'Vence:',
      deactivatePromoBtn: 'Dar de baja / Cancelar',
      reactivatePromoBtn: 'Reactivar',
      deletePromoBtn: 'Eliminar',
      recentClaimsTitle: 'Cupones reclamados recientes (validación)',
      promoFallbackTitle: 'Promoción',
      monthlyRewardsTitle: 'Recompensas mensuales',
      monthlyRewardsDesc:
        'Define metas de check-ins al mes para premiar la lealtad de tus miembros.',
      emptyRewards: 'Aún no tienes metas mensuales configuradas.',
      checkinsPerMonth: '{count} check-ins al mes',
      visitsPlaceholder: 'Visitas',
      rewardTitlePlaceholder: 'Ej. 1 batido, café o acceso especial',
      addRewardBtn: 'Agregar',
      rewardsSavedBtn: 'Recompensas guardadas',
      saveRewardsBtn: 'Guardar metas de check-in',
      spotNewsTitle: 'Apariciones en Spot News (Promos & Recovery)',
      openFeedLink: 'Abrir feed →',
      emptySpotNews:
        'Tu estudio aún no tiene publicaciones vinculadas en Spot News.',
      spotNewsCatRecovery: 'Recovery & Salud',
      spotNewsCatPromos: 'Promos & Drops',
      statusPublished: 'Publicada',
      statusDraft: 'Borrador',
      requestTakedown: 'Solicitar baja',
      viewInSpotNews: 'Ver en Spot News',
      spotNewsCuratorialNote:
        'Las menciones editoriales en Spot News (drops exclusivos y artículos de especialistas en recovery/salud) son curadas directamente por el equipo de Orza para mantener la calidad de la guía.',
      requestFeatureBtn: 'Solicitar un nuevo feature',
      passportPerkTitle: 'Cortesía en Passport',
      passportPerkDesc:
        'Premia a los miembros que acumulen visitas en tu estudio. Aparecerá en su historial del Passport y en su panel de Cortesías al alcanzar la meta.',
      passportPerkToggleLabel: 'Activar cortesía en Passport',
      passportPerkCheckinsLabel: 'Check-ins requeridos (1–30)',
      passportPerkTitleLabel: 'Título de la cortesía',
      passportPerkTitlePlaceholder: 'Ej. 1 shake de cortesía, 1 clase para invitado',
      passportPerkSaveBtn: 'Guardar cortesía en Passport',
      passportPerkSavedBtn: 'Cortesía guardada',
      passportPerkInvalidCheckins:
        'Los check-ins requeridos deben ser un número entero entre 1 y 30.',
      passportPerkMissingTitle:
        'Escribe el título de la cortesía antes de activarla en Passport.',
      passportPerkSaveError: 'No se pudo guardar la cortesía en Passport: ',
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
      geoUnsupported: 'Your browser does not support geolocation.',
      geoDenied: 'Enable location permissions to see nearby studios.',
      resultSingular: 'result',
      resultPlural: 'results',
      emptyRequestPrompt:
        "Can't find this studio? Request that we add it",
      requestStudioBtn: 'Request studio',
      missingFavoritePrefix: 'Missing your favorite studio?',
      missingFavoriteCta: 'Suggest it here',
      requestModalEyebrow: 'Orza Community',
      requestModalTitle: 'Request a studio',
      requestModalSubtitle:
        'Tell us which studio you would like to see in the guide so we can review and add it.',
      requestModalClose: 'Close',
      requestStudioNameLabel: 'Studio name',
      requestStudioNamePlaceholder: 'e.g. Commando Studio',
      requestZoneLabel: 'Area / Neighborhood',
      requestZonePlaceholder: 'e.g. Polanco, Roma Norte, Interlomas...',
      requestLinkLabel: 'Instagram or website (optional)',
      requestLinkPlaceholder: 'e.g. @studio or https://...',
      requestEmailLabel: 'Your email (optional)',
      requestEmailPlaceholder:
        "To notify you when added or if you're with the studio",
      requestSubmitting: 'Sending...',
      requestSubmitBtn: 'Send request',
      requestSuccessTitle: "Thank you! We'll review your request soon.",
      requestSuccessSub: 'Your suggestion helps keep the Orza guide complete.',
      requestErrorGeneric:
        'We could not send your request right now. Please try again.',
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
      loadingStudio: 'Loading studio profile...',
      notFoundStudio: 'We could not find this studio.',
      backToExplore: 'Back to Explore',
      validatingLocation: 'Checking location...',
      checkedInToday: 'Today ✓ ({count}×)',
      checkinCountBtn: 'Check-in ({count}×)',
      checkinPassportBtn: 'Passport Check-in',
      inYourTop4: 'In your Top 4 ★',
      addToTop4: 'Add to Top 4',
      dropinHeroLabel: 'Drop-in',
      fromHeroLabel: 'From',
      dropinEyebrow: 'Single class (Drop-in)',
      directBookingTitle: 'Direct booking',
      directWithStudio: 'Direct with studio',
      bookDropinCta: 'Book drop-in class',
      promosTitle: 'Promotions & coupons',
      activeSingular: 'active',
      activePlural: 'active',
      promoTypeCoupon: 'Coupon',
      promoTypeFirstClass: 'First class',
      promoTypePromo: 'Promotion',
      promoTypeLastMinute: 'Last Minute',
      validUntil: 'Valid until',
      statusRedeemed: 'Redeemed ✓',
      statusExpired: 'Expired',
      couponClaimed: 'Coupon claimed',
      couponCodeLabel: 'Coupon code',
      claiming: 'Claiming...',
      claimAndReveal: 'Claim & reveal code',
      claimPromo: 'Claim promotion',
      vibeEyebrow: 'The Vibe',
      membershipsTitle: 'Memberships & rules',
      configureTierProfile: 'Set my tier in Profile →',
      notIncluded: 'Not included',
      included: 'Included',
      bookingLabel: 'Booking:',
      cancellationLabel: 'Cancellation:',
      classesTitle: 'Available classes',
      logisticsTitle: 'Logistics & amenities',
      equipmentRequired: 'Special gear required',
      noEquipmentRequired: 'No special gear required',
      visitOfficialSite: 'Visit official website',
      allReviewsPill: 'All',
      reviewSingular: 'review',
      reviewPlural: 'reviews',
      filteredSuffix: ' filtered',
      cancelBtn: 'Cancel',
      writeReviewBtn: '+ Write a review',
      studioRatingLabel: 'Studio rating',
      authorPlaceholder: 'Your name or nickname',
      coachOptionalOption: 'Coach (optional)',
      otherCoachOption: 'Other coach...',
      coachNamePlaceholder: 'Type coach name',
      coachRatingLabel: 'Coach rating',
      classVibeLabel: 'Class vibe (optional)',
      commentPlaceholder: 'How was the class, music, facilities, or coach?',
      publishingReview: 'Publishing...',
      publishReviewBtn: 'Publish review',
      noCoachReviews: 'No reviews for this coach yet.',
      beFirstToReview: 'Be the first to review this studio.',
      seeAllReviews: 'View all reviews',
      memberFallback: 'Orza Member',
      coachLabel: 'Coach:',
      claimOwnerQuestion: 'Are you the owner or part of the {studio} team?',
      claimOwnerDesc:
        'Claim your profile to upload your official logo, studio photos, manage coaches, and publish promotions.',
      claimProfileBtn: 'Claim profile',
      closeAria: 'Close',
      modalPassportTitle: 'Sign in to check in',
      modalPromoTitle: 'Sign in to claim your coupon',
      modalReviewTitle: 'Only Orza members can leave reviews',
      modalPassportDesc:
        'Create a free account or sign in to log your visits to {studio} and track your Passport history.',
      modalPromoDesc:
        'Create a free account or sign in to save exclusive promotions and coupons from {studio} in your profile.',
      modalReviewDesc:
        'Create a free account or sign in to share your review of {studio} and help the community.',
      modalReportTitle: 'Sign in to report this review',
      modalReportDesc:
        'We verify your account to submit moderation reports and keep the {studio} community safe.',
      modalSignInBtn: 'Sign up / Sign in',
      modalKeepExploring: 'Continue without an account',
      reportReviewBtn: 'Report',
      reportedReviewBadge: 'Reported',
      reportModalEyebrow: 'Community moderation',
      reportModalTitle: 'Report review',
      reportModalSubtitle:
        'Select the reason for your report. Our team will review this content to keep the community safe.',
      reportReasonLabel: 'Reason for report',
      reportReasonSpam: 'Spam',
      reportReasonOffensive: 'Offensive content',
      reportReasonFake: 'Fake review',
      reportReasonOther: 'Other',
      reportCommentsLabel: 'Additional comments (optional)',
      reportCommentsPlaceholder:
        'Share helpful details for our moderation team...',
      reportCancelBtn: 'Cancel',
      reportSubmitBtn: 'Submit report',
      reportSubmitting: 'Submitting...',
      reportSuccessTitle: 'Report submitted',
      reportSuccessDesc:
        'Thank you for helping keep our community safe. We will review this shortly.',
      reportErrorGeneric:
        'We could not submit your report right now. Please try again.',
      alertCheckinDailyLimit: 'You can only check in once per day at the same studio.',
      alertCheckinSuccess: 'Check-in completed successfully.',
      alertCheckinGeoUnsupported:
        'Your browser does not support geolocation to verify check-in.',
      alertCheckinNoCoords:
        'This studio does not have coordinates configured for check-in yet.',
      alertCheckinTooFar:
        'You must be at the studio (within 200 m) to check in. Currently {distance}.',
      alertCheckinGeoDenied:
        'Enable location permissions in your browser to verify you are at the studio.',
      distanceKm: 'you are {km} km away',
      distanceM: 'you are {m} m away',
      alertRewardRedeemed: 'Reward redeemed: {reward}! Show this at the front desk or bar.',
      alertRewardError: 'Could not redeem reward: ',
      alertClaimError: 'Could not claim promotion: ',
      alertTop4Full:
        'Your Top 4 is already full. Remove a studio in the Top 4 tab to add this one.',
      alertBadWords: 'Please avoid offensive language in your review.',
      alertReviewError: 'Could not save review: ',
      locationCardTitle: 'Location',
      openInMaps: 'Open in Google Maps',
    },
    passport: {
      eyebrow: 'CDMX Fitness Log',
      title: 'Your Passport',
      guestBannerTitle: 'Activate your Orza Passport',
      guestBannerSubtitle:
        'Sign in or create a free account to log check-ins and track your history.',
      signInBtn: 'Sign in',
      studiosVisited: 'Studios visited',
      studioVisitedSingular: 'studio visited',
      studioVisitedPlural: 'studios visited',
      starterTier: 'Starter',
      perksBtn: 'Perks',
      nextTierHint: '{remaining} check-ins to {tier}',
      nextTierHintSingular: '1 check-in to {tier}',
      maxTierReached: 'Max tier {tier} reached',
      perksModalTitle: 'Your Perks',
      perksModalSubtitle: 'Benefits unlocked through your Passport check-ins.',
      perksModalClose: 'Close',
      perksEmptyTitle: 'No perks unlocked yet',
      perksEmptyDesc:
        'As you accumulate check-ins at participating studios, your unlocked perks will appear here automatically.',
      perksVisitsLabel: '{visits} visits logged (goal {required})',
      perksDefaultTitle: 'Studio perk',
      perksViewStudio: 'View studio →',
      perkProgressLabel: '{visits} / {required} for perk',
      perkUnlockedLabel: 'Perk unlocked',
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
      continueWithoutAccount: 'Continue without an account',
      continueWithoutAccountSub: 'Browse studios without signing up',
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
      deleteAccountSectionTitle: 'Delete account',
      deleteAccountSectionDesc:
        'You can permanently delete your account, Passport check-ins, and personal data at any time.',
      deleteAccountOpenBtn: 'Delete my account',
      deleteAccountModalEyebrow: 'Irreversible action',
      deleteAccountModalTitle: 'Delete your account?',
      deleteAccountModalWarning:
        'This action cannot be undone. Your Passport check-ins, Top 4, and Orza Guide access will be permanently deleted, and your email address will be released.',
      deleteAccountConfirmLabel: 'Type DELETE to confirm',
      deleteAccountConfirmWord: 'DELETE',
      deleteAccountConfirmPlaceholder: 'DELETE',
      deleteAccountCancelBtn: 'Cancel',
      deleteAccountConfirmBtn: 'Delete permanently',
      deleteAccountDeleting: 'Deleting account...',
      deleteAccountError:
        'We could not delete your account right now. Please try again or email {email}.',
      legalLinkPrivacy: 'Privacy',
      legalLinkTerms: 'Terms',
      legalLinkSupport: 'Support',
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
      supportLink: 'Support Center',
      rightsReserved: 'Orza Guide. All rights reserved.',
      madeInCdmx: 'Made in Mexico City',
    },
    legalPrivacy: {
      backLink: '← Back to Orza Guide',
      eyebrow: 'Legal · Orza Guide',
      title: 'Privacy Policy',
      lastUpdated: 'Last updated: December 2026',
      s1Title: '1. Data Controller',
      s1AvailableAt: 'available at',
      s1BodyBeforeEmail:
        'is responsible for the use, processing, and protection of the personal data you share while using our platform, in accordance with Mexico’s Federal Law on Protection of Personal Data Held by Private Parties (LFPDPPP). For any questions or requests regarding your privacy, you can contact us directly at',
      s2Title: '2. Personal Data We Collect',
      s2Intro:
        'To provide Orza Guide features, we may collect the following categories of information:',
      s2AccountLabel: 'Account and profile details:',
      s2AccountText:
        'email address, profile name or nickname, preferred area, and selected membership.',
      s2ContentLabel: 'User-generated content:',
      s2ContentText:
        'reviews, studio and coach ratings, Top 4 selections, and Passport check-in logs.',
      s2LocationLabel: 'One-time GPS location (optional):',
      s2LocationTextBefore:
        'requested only when you tap "Near me" or validate a Passport check-in to confirm physical proximity within a 200-meter radius. Orza Guide does',
      s2LocationNoBold: 'NOT',
      s2LocationTextAfter:
        'track, monitor, or store your location in the background.',
      s2CookiesLabel: 'Essential session cookies:',
      s2CookiesText:
        'required to keep you signed in and remember basic browsing preferences (such as your selected language).',
      s3Title: '3. How We Use Your Data',
      s3Intro: 'We use your personal information exclusively to:',
      s3Item1: 'Create, manage, and authenticate your account on the platform.',
      s3Item2:
        'Display your reviews, ratings, and public activity within the Orza Guide community.',
      s3Item3:
        'Validate your Passport check-ins (200 m radius) and show nearby studios when you request it.',
      s3Item4:
        'Improve platform performance, security, moderation, and support.',
      s3NoSellNotice:
        'Orza Guide does not sell, rent, or trade your personal data to third parties under any circumstances.',
      s4Title: '4. Storage and Security',
      s4BodyBefore:
        'Your data is stored and processed in cloud infrastructure with encryption in transit and at rest, along with strict database and network access controls through specialized providers such as',
      s4And: 'and',
      s4BodyAfter:
        'We apply reasonable technical and administrative safeguards to protect your information against unauthorized access, loss, or alteration.',
      s5Title: '5. ARCO Rights (LFPDPPP) & Account Deletion',
      s5Body1:
        'Under Mexico’s LFPDPPP, you have the right to Access, Rectify, Cancel, or Object to the processing of your personal data (ARCO Rights), as well as permanently delete your account.',
      s5SelfServiceBeforeLink:
        'You can permanently delete your account and personal data at any time from the "Delete account" section in',
      s5SelfServiceLinkLabel: 'your Profile (/perfil)',
      s5SelfServiceAfterLink: '.',
      s5Body2BeforeEmail:
        'You may also exercise your ARCO Rights or request assistance by emailing from your registered address to',
      s5Or: 'or',
      s5Body2AfterEmail:
        'indicating the right you wish to exercise or your permanent deletion request.',
      s6Title: '6. Changes to This Privacy Policy',
      s6Body:
        'Orza Guide may update this Privacy Policy to reflect legal, technical, or operational changes on the platform. Any updates will be published on this page with the corresponding revision date.',
    },
    legalTerms: {
      backLink: '← Back to Orza Guide',
      eyebrow: 'Legal · Orza Guide',
      title: 'Terms & Conditions',
      lastUpdated: 'Last updated: December 2026',
      s1Title: '1. Nature of the Service & Free Access',
      s1AvailableAt: 'available at',
      s1Body:
        'is an independent digital guide for discovering, reviewing, and personally tracking boutique fitness studios in Mexico City. Orza Guide does not sell classes, manage bookings, or act as a commercial intermediary between users and listed studios.',
      s1FreeNotice:
        'Orza Guide is 100% free for users. There are no In-App Purchases or user subscriptions. Any paid plan or featured visibility is strictly B2B for studios and is contracted entirely outside the application.',
      s2Title: '2. Studio Information & Promotions',
      s2Body:
        'All published information regarding locations, disciplines, schedules, amenities, accepted memberships (such as Wellhub, TotalPass, or Fitpass), drop-in pricing, and promotions is for informational purposes only and may change without prior notice at the sole discretion of each studio or membership provider. Always confirm current availability and terms directly with the studio before attending.',
      s3Title: '3. Community Rules, Reviews & Moderation',
      s3Body:
        'By posting reviews, ratings, or comments on Orza Guide, you agree to share only real, honest, and respectful experiences. We enforce zero tolerance for spam, harassment, hate speech, offensive content, defamation, fake reviews, or conflicts of interest. Users can report inappropriate reviews directly on any studio page, and Orza Guide reserves the right to moderate, remove content, or suspend accounts that violate these rules.',
      s4Title: '4. Intellectual Property',
      s4Body:
        'The design, source code, interface, brand, visual identity, and original editorial content belong to Orza Guide and are protected by applicable law. Studio trademarks, trade names, and logos displayed on the platform belong to their respective owners and are shown solely for informational and directory reference purposes.',
      s5Title: '5. Limitation of Liability',
      s5Body:
        'Attending classes or engaging in physical activities at listed studios is at your own responsibility and directly with the corresponding venue. Orza Guide is not responsible for service quality, injuries, cancellations, schedule changes, internal policies, or incidents occurring at any listed studio.',
      s6Title: '6. Contact & Inquiries',
      s6Intro:
        'For direct assistance depending on your inquiry, please use the appropriate channel:',
      s6StudiosLabel: 'Studio representatives',
      s6StudiosDesc:
        '(updating studio details, claiming profiles, promotions, or partnerships):',
      s6PrivacyLabel: 'Privacy & personal data',
      s6PrivacyDesc: '(ARCO Rights and account deletion):',
      s6GeneralLabel: 'General inquiries & user support:',
    },
    support: {
      backLink: '← Back to Orza Guide',
      eyebrow: 'Help · Orza Guide',
      title: 'Support Center',
      subtitle:
        'Have a question about your account, your Passport, or a studio? Find our direct contact channels and quick answers below.',
      contactTitle: 'Direct contact',
      usersCardEyebrow: 'Users & community',
      usersCardTitle: 'General support',
      usersCardDesc:
        'Questions about the app, check-ins, content reports, suggestions, or account deletion.',
      studiosCardEyebrow: 'Studios & partnerships',
      studiosCardTitle: 'Owners & managers',
      studiosCardDesc:
        'Claim a studio profile, update operational details, promotions, or B2B plans.',
      faqTitle: 'Frequently asked questions',
      faq1Q: 'How does Passport check-in work?',
      faq1A:
        'When you are at the studio, open its Orza Guide page and tap "Passport Check-in". We verify your one-time location within a 200-meter radius (no background tracking). You can log up to 1 check-in per day per studio in Mexico City time.',
      faq2Q: 'How do Passport tiers work?',
      faq2A:
        'Every check-in adds to your total count and unlocks tiers: Copper (5), Bronze (10), Silver (15), Gold (20), Platinum (25), and Rhodium (30). Participating studios also unlock complimentary perks as you accumulate visits.',
      faq3Q: 'How can I request a studio to be added?',
      faq3A:
        'In Explore (at the bottom of the list or when a search returns no results), tap "Missing your favorite studio? Suggest it here" and submit the name and neighborhood. Our team will review and add it to the guide.',
      faq4Q: 'How can I delete my account and data?',
      faq4A:
        'Sign in, go to your Profile (/perfil), scroll to "Delete account", and confirm by typing DELETE. Deletion permanently removes your personal data and releases your email immediately. You can also write to us at',
      legalNote: 'You can also review our',
      privacyLinkLabel: 'Privacy Policy',
      and: 'and our',
      termsLinkLabel: 'Terms & Conditions',
    },
    resetPassword: {
      title: 'New password',
      successMsg: 'Password updated! Redirecting to your profile...',
      newPasswordLabel: 'New password (min. 8 characters)',
      confirmPasswordLabel: 'Confirm password',
      saving: 'Saving...',
      saveBtn: 'Save password',
      minLenError: 'Password must be at least 8 characters long.',
      mismatchError: 'Passwords do not match.',
      expiredError: 'This link has expired or is invalid. Please request a new one.',
    },
    studioPortal: {
      loading: 'Loading studio portal...',
      gateTitle: 'Partner Studio Portal',
      gateGuestDesc:
        'Sign in with the account linked to your studio to manage your listing, coaches, promotions, and view real metrics.',
      gateNoStudioDesc:
        'Your account does not have an assigned studio yet. Claim your studio profile on Orza to activate your portal.',
      goToProfile: 'Go to Profile',
      profileLink: 'Profile',
      signOut: 'Sign out',
      portalEyebrow: 'B2B Portal',
      pageTitle: 'My Studio',
      managedBranch: 'Managed location',
      viewPublicListing: 'View my public listing',
      planPrefix: 'Plan',
      untilPrefix: 'until',
      hidePlans: 'Hide',
      viewPlans: 'View plans',
      currentPlanBadge: 'Current plan',
      requestUpgrade: 'Request plan upgrade',
      metricCheckins: 'Real check-ins',
      metricAthletes: 'Unique athletes',
      metricRedemptions: 'Goal redemptions',
      metricCoupons: 'Monthly coupons',
      tabOperation: 'Operations',
      tabCoaches: 'Coaches',
      tabPromos: 'Promos',
      dropinTitle: 'Single class (Drop-in)',
      featuredBadge: 'Featured',
      dropinPriceLabel: 'Drop-in price',
      dropinPricePlaceholder: 'e.g. 380',
      currencyLabel: 'Currency',
      dropinUrlLabel: 'Direct booking / checkout link',
      dropinUrlPlaceholder: 'https://yourstudio.com/book',
      dropinNotesLabel: 'Drop-in notes',
      dropinNotesPlaceholder:
        'e.g. Includes shoe rental, water, and towel on your first visit.',
      profilePhotosTitle: 'Operational profile & photos',
      vibeLabel: 'Message / Vibe on your listing',
      vibePlaceholder:
        'Describe your studio energy, music, or what makes your community unique...',
      coverUrlLabel: 'Cover photo URL',
      logoUrlLabel: 'Official logo URL',
      websiteUrlLabel: 'Official website',
      bookingWindowLabel: 'Booking window',
      bookingWindowPlaceholder: 'e.g. 7 days ahead',
      cancellationLabel: 'Cancellation',
      cancellationPlaceholder: 'e.g. 12h prior free',
      equipmentQuestion: 'Special gear required?',
      equipmentPlaceholder:
        'Gear details (e.g. Grip socks, boxing gloves...)',
      disciplinesTitle: 'Disciplines & available classes',
      mainDisciplinesLabel: 'Main disciplines',
      addDisciplinePlaceholder: 'Add another discipline...',
      addBtn: '+ Add',
      classesLabel: 'Available classes (comma-separated)',
      classesPlaceholder: 'e.g. Reformer Sculpt, Full Body HIIT, Power Yoga',
      amenitiesTitle: 'Amenities',
      addAmenityPlaceholder:
        'Another amenity (e.g. Valet Parking, Infrared Room)...',
      membershipsTitle: 'Accepted memberships',
      notAvailableOption: 'Not available',
      includedOption: 'Included',
      wellhubRulesPlaceholder:
        'Wellhub rules (e.g. advance booking, hours, restrictions...)',
      totalpassRulesPlaceholder: 'TotalPass rules...',
      fitpassRulesPlaceholder: 'Fitpass rules...',
      membershipNotesLabel: 'General membership notes (optional)',
      membershipNotesPlaceholder:
        'e.g. Bookings open 48h prior, 6h cancellation window...',
      changesSavedBtn: 'Changes saved',
      saving: 'Saving...',
      saveOperationBtn: 'Save operations & Drop-in',
      addCoachTitle: 'Add coach',
      coachNamePlaceholder: 'Coach name *',
      coachIgPlaceholder: 'Instagram (@handle)',
      coachDisciplinesPlaceholder:
        'Comma-separated disciplines (e.g. Pilates, Barre)',
      coachVibesPlaceholder:
        'Comma-separated vibes (e.g. Reggaeton, Intense, Technical)',
      coachAvatarPlaceholder: 'Photo / avatar URL (optional)',
      coachPlaylistPlaceholder:
        'Playlist (Spotify / Apple Music URL, optional)',
      addCoachBtn: 'Add coach to studio',
      emptyCoaches:
        'No coaches added yet. Add them so members can rate them in their reviews.',
      statusActive: 'Active',
      statusPaused: 'Paused',
      noInstagram: 'No Instagram',
      playlistLabel: 'Playlist',
      pauseCoachTitle: 'Pause coach',
      activateCoachTitle: 'Activate coach',
      deleteCoachTitle: 'Delete coach',
      lmTitle: 'Weekly cap & 4h expiration',
      activeLabel: 'Active',
      lmClaimedWeek: 'Claimed this week',
      lmSpotsAvailable: 'Available spots',
      lmSoldOut: 'No spots left this week',
      lmCapLabel: 'Cap (max {max})',
      lmDiscountLabel: 'Discount',
      lmCodeLabel: 'Code',
      lmRuleLabel: 'Visible rule (4h window)',
      lmSavedBtn: 'Last Minute saved',
      lmSaveBtn: 'Save Last Minute settings',
      lmCancelBtn: 'Deactivate / Cancel Last Minute',
      newPromoTitle: 'New promotion or coupon',
      freePlanBadge: 'Free plan (max 1)',
      freePlanNote:
        'On the Free plan you can keep 1 active basic promotion. Partner and Featured plans unlock code coupons, First Class offers, redemption caps, and unlimited promotions.',
      promoTypeLabel: 'Type',
      promoTypeGeneral: 'General promotion',
      promoTypeCoupon: 'Code coupon',
      promoTypeFirstClass: 'First class',
      promoTypeLastMinute: 'Last Minute (4h)',
      discountTagLabel: 'Discount label',
      discountTagPlaceholder: 'e.g. 20% OFF / 2-for-1',
      promoTitlePlaceholder: 'Promotion title *',
      promoCodePlaceholder: 'Code (e.g. ORZA20)',
      promoMaxLmPlaceholder: 'Weekly cap (max {max})',
      promoMaxPlaceholder: 'Redemption limit (optional)',
      promoDescPlaceholder: 'Brief description of the offer...',
      validUntilLabel: 'Valid until',
      termsLabel: 'Terms',
      termsPlaceholder: 'e.g. First-time students only',
      publishingPromo: 'Publishing...',
      publishPromoBtn: 'Publish promotion',
      emptyPromos: 'You have not created any promotions or coupons yet.',
      promoActiveBadge: 'Active',
      promoInactiveBadge: 'Deactivated',
      expiresLabel: 'Expires:',
      deactivatePromoBtn: 'Deactivate / Cancel',
      reactivatePromoBtn: 'Reactivate',
      deletePromoBtn: 'Delete',
      recentClaimsTitle: 'Recent coupon claims (validation)',
      promoFallbackTitle: 'Promotion',
      monthlyRewardsTitle: 'Monthly rewards',
      monthlyRewardsDesc:
        'Set monthly check-in milestones to reward your loyal members.',
      emptyRewards: 'No monthly milestones configured yet.',
      checkinsPerMonth: '{count} check-ins / month',
      visitsPlaceholder: 'Visits',
      rewardTitlePlaceholder: 'e.g. 1 smoothie, coffee, or guest pass',
      addRewardBtn: 'Add',
      rewardsSavedBtn: 'Rewards saved',
      saveRewardsBtn: 'Save check-in goals',
      spotNewsTitle: 'Spot News Appearances (Promos & Recovery)',
      openFeedLink: 'Open feed →',
      emptySpotNews:
        'Your studio does not have linked posts in Spot News yet.',
      spotNewsCatRecovery: 'Recovery & Health',
      spotNewsCatPromos: 'Promos & Drops',
      statusPublished: 'Published',
      statusDraft: 'Draft',
      requestTakedown: 'Request removal',
      viewInSpotNews: 'View in Spot News',
      spotNewsCuratorialNote:
        'Editorial features in Spot News (exclusive drops and recovery/health specialist articles) are curated directly by the Orza team to uphold guide quality.',
      requestFeatureBtn: 'Request a new feature',
      passportPerkTitle: 'Passport Perk',
      passportPerkDesc:
        'Reward members who accumulate visits at your studio. It will appear in their Passport history and Perks panel once they hit the goal.',
      passportPerkToggleLabel: 'Enable Passport perk',
      passportPerkCheckinsLabel: 'Check-ins required (1–30)',
      passportPerkTitleLabel: 'Perk title',
      passportPerkTitlePlaceholder: 'e.g. 1 complimentary shake, 1 guest class',
      passportPerkSaveBtn: 'Save Passport perk',
      passportPerkSavedBtn: 'Perk saved',
      passportPerkInvalidCheckins:
        'Required check-ins must be a whole number between 1 and 30.',
      passportPerkMissingTitle:
        'Enter a perk title before enabling it on Passport.',
      passportPerkSaveError: 'Could not save Passport perk: ',
    },
  },
};
