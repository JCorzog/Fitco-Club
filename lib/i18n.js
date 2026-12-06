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
    },
    studio: {
      membershipAllowanceNotice:
        'Este estudio está incluido a partir de este nivel. La cantidad de visitas disponibles depende de tu plan activo; verifícalo directamente en la app de TotalPass, Wellhub o Fitpass.',
    },
  },
  en: {
    nav: {
      explore: 'Explore',
      passport: 'Passport',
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
    },
    studio: {
      membershipAllowanceNotice:
        'This studio is included starting from this tier. Available visits depend on your active plan; check your exact allowance directly in the TotalPass, Wellhub, or Fitpass app.',
    },
  },
};
