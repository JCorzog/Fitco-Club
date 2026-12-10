'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../lib/supabase';
import {
  USER_SELECTABLE_TIERS_BY_APP,
  canSeeDemoStudios,
  isOrzaDemoStudio,
  getCdmxWeekStart,
  getLastMinuteSpotsInfo,
  normalizeLastMinuteTerms,
  getEffectivePlanTier,
  getPlanSortWeight,
  isPromotionCurrentlyValid,
  isStudioIncludedInFilter,
  formatDropinPrice,
} from '../lib/monetization';
import { useOrzaLang, UI_COPY } from '../lib/i18n';
import { matchesSearchTokens, normalizeSearchText } from '../lib/search';
import { getCurrentPositionSafe } from '../lib/native';
import StudioLogo from '../components/StudioLogo';
import OrzaBrandLink from '../components/OrzaBrandLink';
import LangToggle from '../components/LangToggle';
import StudioRequestModal from '../components/StudioRequestModal';
import BottomNav from '../components/BottomNav';
import {
  Search,
  MapPin,
  Star,
  SlidersHorizontal,
  X,
  Flame,
  PawPrint,
  Navigation,
  Award,
  BadgeCheck,
  Ticket,
  Sparkles,
  Globe,
  Zap,
} from 'lucide-react';

const QUICK_DISCIPLINES = [
  { value: 'Pilates', labelEs: 'Pilates', labelEn: 'Pilates' },
  { value: 'HIIT', labelEs: 'HIIT', labelEn: 'HIIT' },
  { value: 'Barre', labelEs: 'Barre', labelEn: 'Barre' },
  { value: 'Cycling', labelEs: 'Cycling', labelEn: 'Cycling' },
  { value: 'Fuerza', labelEs: 'Fuerza', labelEn: 'Strength' },
  { value: 'Box', labelEs: 'Box', labelEn: 'Boxing' },
  { value: 'Yoga', labelEs: 'Yoga', labelEn: 'Yoga' },
  { value: 'Hyrox', labelEs: 'Hyrox', labelEn: 'Hyrox' },
];

const QUICK_AMENITIES = [
  { value: 'Regaderas', labelEs: 'Regaderas', labelEn: 'Showers' },
  { value: 'Estacionamiento', labelEs: 'Estacionamiento', labelEn: 'Parking' },
  { value: 'Valet Parking', labelEs: 'Valet Parking', labelEn: 'Valet Parking' },
  { value: 'Toallas', labelEs: 'Toallas', labelEn: 'Towels' },
  { value: 'Lockers', labelEs: 'Lockers', labelEn: 'Lockers' },
  { value: 'Sala Infrarroja', labelEs: 'Sala Infrarroja', labelEn: 'Infrared Room' },
];

function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radio de la Tierra en km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistance(km) {
  if (km == null) return null;
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
}

function getFallbackImage(name = '', disciplines = [], classes = []) {
  const text = [name, ...(disciplines || []), ...(classes || [])]
    .join(' ')
    .toLowerCase();
  if (text.includes('pilates') || text.includes('barre')) {
    return 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=800&q=80';
  }
  if (text.includes('yoga')) {
    return 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80';
  }
  if (text.includes('box')) {
    return 'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?auto=format&fit=crop&w=800&q=80';
  }
  if (text.includes('cycling') || text.includes('spin')) {
    return 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80';
  }
  if (text.includes('hiit') || text.includes('fuerza') || text.includes('hyrox')) {
    return 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80';
  }
  return 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=800&q=80';
}

export default function Home() {
  const { lang } = useOrzaLang();
  const t = UI_COPY[lang]?.home || UI_COPY.es.home;

  const [studios, setStudios] = useState([]);
  const [promosByStudioId, setPromosByStudioId] = useState({});
  const [lastMinuteByStudioId, setLastMinuteByStudioId] = useState({});
  const [lastMinuteClaims, setLastMinuteClaims] = useState([]);
  const [allowDemoStudios, setAllowDemoStudios] = useState(false);
  const [userId, setUserId] = useState(null);
  const [userPlan, setUserPlan] = useState(null); // { membership, membership_tier }
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestInitialName, setRequestInitialName] = useState('');

  // Geolocalización y orden por cercanía
  const [userLocation, setUserLocation] = useState(null);
  const [sortByNear, setSortByNear] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Filtros principales
  const [zone, setZone] = useState('Todas');
  const [appFilter, setAppFilter] = useState('Todas'); // Todas | Wellhub | TotalPass | Fitpass | Ninguna
  const [tierFilter, setTierFilter] = useState('Todos');
  const [promosOnly, setPromosOnly] = useState(false);

  // Filtros avanzados (modal 3 rayas)
  const [showFilters, setShowFilters] = useState(false);
  const [minIntensity, setMinIntensity] = useState(0);
  const [selectedDiscipline, setSelectedDiscipline] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [petFriendlyOnly, setPetFriendlyOnly] = useState(false);

  useEffect(() => {
    async function fetchDirectoryData() {
      const [sessionRes, promosRes] = await Promise.all([
        supabase.auth.getSession(),
        supabase
          .from('studio_promotions')
          .select(
            'id, studio_id, type, title, discount_label, coupon_code, terms, max_redemptions, valid_from, valid_until, is_active'
          )
          .eq('is_active', true),
      ]);

      const session = sessionRes?.data?.session;
      setUserId(session?.user?.id || null);
      let profile = null;

      if (session?.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('id, email, role, membership, membership_tier')
          .eq('id', session.user.id)
          .single();

        profile = profileData || null;

        if (
          profile?.membership &&
          ['Wellhub', 'TotalPass', 'Fitpass'].includes(profile.membership) &&
          profile?.membership_tier
        ) {
          setUserPlan({
            membership: profile.membership,
            membership_tier: profile.membership_tier,
          });
        }
      }

      const allowDemo = canSeeDemoStudios(session?.user, profile);
      setAllowDemoStudios(allowDemo);

      let studiosQuery = supabase
        .from('studios')
        .select('*')
        .order('avg_rating', { ascending: false });

      if (!allowDemo) {
        studiosQuery = studiosQuery.or('is_demo.is.null,is_demo.eq.false');
      }

      const studiosRes = await studiosQuery;
      const loadedStudios = studiosRes.data || [];
      setStudios(loadedStudios);

      const demoStudioIds = new Set(
        loadedStudios.filter((s) => isOrzaDemoStudio(s)).map((s) => s.id)
      );

      if (promosRes.data) {
        const now = new Date();
        const grouped = {};
        const lastMinuteMap = {};
        const lastMinutePromoIds = [];

        promosRes.data.forEach((p) => {
          if (!isPromotionCurrentlyValid(p, now)) return;

          if (p.type === 'last_minute') {
            if (allowDemo && demoStudioIds.has(p.studio_id)) {
              if (!lastMinuteMap[p.studio_id]) {
                lastMinuteMap[p.studio_id] = p;
                lastMinutePromoIds.push(p.id);
              }
              if (!grouped[p.studio_id]) grouped[p.studio_id] = [];
              grouped[p.studio_id].push(p);
            }
            return;
          }

          if (!grouped[p.studio_id]) grouped[p.studio_id] = [];
          grouped[p.studio_id].push(p);
        });

        setPromosByStudioId(grouped);
        setLastMinuteByStudioId(lastMinuteMap);

        if (allowDemo && lastMinutePromoIds.length > 0) {
          const weekStartIso = getCdmxWeekStart(now).toISOString();
          const { data: lmClaims } = await supabase
            .from('promotion_claims')
            .select('id, promotion_id, studio_id, status, claimed_at, expires_at')
            .in('promotion_id', lastMinutePromoIds)
            .in('status', ['claimed', 'redeemed'])
            .gte('claimed_at', weekStartIso);
          setLastMinuteClaims(lmClaims || []);
        } else {
          setLastMinuteClaims([]);
        }
      }

      setLoading(false);
    }
    fetchDirectoryData();
  }, []);

  const handleToggleNearby = async () => {
    setLocationError('');

    if (sortByNear) {
      setSortByNear(false);
      return;
    }

    if (userLocation) {
      setSortByNear(true);
      return;
    }

    setLocating(true);
    try {
      const coords = await getCurrentPositionSafe({
        enableHighAccuracy: true,
        timeout: 10000,
      });
      setUserLocation({
        lat: coords.lat,
        lng: coords.lng,
      });
      setSortByNear(true);
    } catch (err) {
      if (err?.code === 'UNSUPPORTED') {
        setLocationError(t.geoUnsupported);
      } else {
        setLocationError(t.geoDenied);
      }
    } finally {
      setLocating(false);
    }
  };

  const zones = [...new Set(studios.map((s) => s.zone).filter(Boolean))].sort();

  const handleAppChange = (val) => {
    setAppFilter(val);
    setTierFilter('Todos');
  };

  const isMyPlanActive = Boolean(
    userPlan &&
      appFilter === userPlan.membership &&
      tierFilter === userPlan.membership_tier
  );

  const handleToggleMyPlan = () => {
    if (!userPlan) return;
    if (isMyPlanActive) {
      setAppFilter('Todas');
      setTierFilter('Todos');
    } else {
      setAppFilter(userPlan.membership);
      setTierFilter(userPlan.membership_tier);
    }
  };

  const toggleAmenity = (item) => {
    setSelectedAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const openRequestModal = (prefillName = '') => {
    setRequestInitialName(prefillName);
    setShowRequestModal(true);
  };

  const resetAll = () => {
    setSearch('');
    setZone('Todas');
    setAppFilter('Todas');
    setTierFilter('Todos');
    setPromosOnly(false);
    setMinIntensity(0);
    setSelectedDiscipline('');
    setSelectedAmenities([]);
    setPetFriendlyOnly(false);
    setSortByNear(false);
    setLocationError('');
  };

  const advancedCount =
    (minIntensity > 0 ? 1 : 0) +
    (selectedDiscipline ? 1 : 0) +
    selectedAmenities.length +
    (petFriendlyOnly ? 1 : 0);

  const hasAnyFilter =
    zone !== 'Todas' ||
    appFilter !== 'Todas' ||
    tierFilter !== 'Todos' ||
    promosOnly ||
    advancedCount > 0 ||
    sortByNear ||
    search.trim() !== '';

  // Enriquecer con distancia si hay ubicación del usuario
  const studiosWithDistance = studios.map((s) => {
    const distanceKm =
      userLocation && s.lat != null && s.lng != null
        ? getDistanceKm(userLocation.lat, userLocation.lng, s.lat, s.lng)
        : null;
    return { ...s, distanceKm };
  });

  const filtered = studiosWithDistance
    .filter((s) => {
      const matchSearch = matchesSearchTokens(search, [
        s.name,
        s.zone,
        s.address,
        s.disciplines,
        s.classes,
      ]);

      const matchZone = zone === 'Todas' || s.zone === zone;

      // Inclusión jerárquica por tier (Wellhub / TotalPass / Fitpass)
      const matchApp = isStudioIncludedInFilter(s, appFilter, tierFilter);

      const matchPromos =
        !promosOnly || Boolean(promosByStudioId[s.id]?.length > 0);

      const matchIntensity =
        minIntensity === 0 || (s.intensity_level || 0) >= minIntensity;

      const normalizedSelectedDiscipline = normalizeSearchText(selectedDiscipline);
      const matchDiscipline =
        !normalizedSelectedDiscipline ||
        (s.disciplines || []).some((d) =>
          normalizeSearchText(d).includes(normalizedSelectedDiscipline)
        ) ||
        (s.classes || []).some((c) =>
          normalizeSearchText(c).includes(normalizedSelectedDiscipline)
        );

      const matchAmenities =
        selectedAmenities.length === 0 ||
        selectedAmenities.every((req) => {
          const normalizedReq = normalizeSearchText(req);
          return (s.amenities || []).some((a) =>
            normalizeSearchText(a).includes(normalizedReq)
          );
        });

      const matchPet = !petFriendlyOnly || Boolean(s.pet_friendly);

      return (
        matchSearch &&
        matchZone &&
        matchApp &&
        matchPromos &&
        matchIntensity &&
        matchDiscipline &&
        matchAmenities &&
        matchPet
      );
    })
    .sort((a, b) => {
      if (sortByNear && userLocation) {
        if (a.distanceKm == null && b.distanceKm == null) return 0;
        if (a.distanceKm == null) return 1;
        if (b.distanceKm == null) return -1;
        return a.distanceKm - b.distanceKm;
      }
      // Priorizar visualmente featured vigente -> partner -> free, conservando avg_rating DESC dentro de cada nivel
      const planDiff = getPlanSortWeight(b) - getPlanSortWeight(a);
      if (planDiff !== 0) return planDiff;
      return (Number(b.avg_rating) || 0) - (Number(a.avg_rating) || 0);
    });

  const availableTiers = USER_SELECTABLE_TIERS_BY_APP[appFilter] || [];

  return (
    <main className="max-w-md md:max-w-6xl mx-auto min-h-screen px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
      {/* Header Editorial */}
      <header className="flex items-center justify-between gap-2 mb-3 md:mb-5">
        <div className="md:hidden">
          <OrzaBrandLink variant="full" />
        </div>
        <div className="hidden md:block">
          <p className="text-[10px] uppercase tracking-[0.22em] text-navy/50 font-semibold">
            CDMX · The Fitness Guide
          </p>
          <h1
            className="text-4xl font-semibold tracking-tight text-navy leading-none mt-1"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            Orza Guide
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Selector ligero ES / EN (oculto en desktop porque ya está en DesktopNav) */}
          <LangToggle className="md:hidden" />

          <Link
            href="/visitantes"
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-navy/10 text-xs font-medium text-navy/80 hover:border-coral hover:text-coral transition shadow-2xs"
          >
            <Globe className="w-3.5 h-3.5 text-coral" />
            <span>{t.visitorsLink}</span>
            <span className="text-navy/40">· CDMX Drop-in →</span>
          </Link>

          {hasAnyFilter && filtered.length > 0 && (
            <span className="text-[11px] font-medium px-3 py-1.5 rounded-full bg-navy/5 text-navy whitespace-nowrap">
              {filtered.length}{' '}
              {filtered.length === 1 ? t.resultSingular : t.resultPlural}
            </span>
          )}
        </div>
      </header>

      {/* Acceso discreto a Guía para Visitantes (móvil) */}
      <div className="flex md:hidden items-center justify-between gap-2 mb-3.5">
        <Link
          href="/visitantes"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-navy/10 text-[11px] font-medium text-navy/80 hover:border-coral hover:text-coral transition shadow-2xs"
        >
          <Globe className="w-3.5 h-3.5 text-coral" />
          <span>{t.visitorsLink}</span>
          <span className="text-navy/40">· CDMX Drop-in →</span>
        </Link>
      </div>

      {/* Barra de búsqueda + filtros (apilada en móvil, horizontal y ordenada en escritorio) */}
      <div className="md:flex md:items-center md:gap-3 md:mb-5">
        {/* Buscador */}
        <div className="relative mb-3 md:mb-0 md:w-80 lg:w-96 shrink-0">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-navy/40" />
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 md:py-2.5 rounded-2xl bg-white border border-navy/10 text-sm focus:outline-none focus:border-navy shadow-sm"
          />
        </div>

        {/* Barra Compacta de Filtros */}
        <div className="flex items-center gap-2 overflow-x-auto md:flex-wrap md:overflow-visible pb-4 md:pb-0 mb-1 md:mb-0 no-scrollbar flex-1 min-w-0">
        {/* Botón Todos (Reset) */}
        <button
          onClick={resetAll}
          className={`px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition shrink-0 ${
            !hasAnyFilter
              ? 'bg-navy text-cream'
              : 'bg-white text-navy/70 border border-navy/15'
          }`}
        >
          {t.all}
        </button>

        {/* Botón rápido Mi plan (si el usuario tiene membership + membership_tier) */}
        {userPlan && (
          <button
            onClick={handleToggleMyPlan}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition shrink-0 ${
              isMyPlanActive
                ? 'bg-coral text-white'
                : 'bg-white text-navy border border-coral/35'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            {t.myPlan} ({userPlan.membership_tier})
          </button>
        )}

        {/* Filtro rápido Con promociones */}
        <button
          onClick={() => setPromosOnly((prev) => !prev)}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition shrink-0 ${
            promosOnly
              ? 'bg-coral text-white'
              : 'bg-white text-navy border border-navy/15'
          }`}
        >
          <Ticket className="w-3 h-3" />
          {t.withPromos}
        </button>

        {/* Botón Cerca de mí */}
        <button
          onClick={handleToggleNearby}
          disabled={locating}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition shrink-0 ${
            sortByNear
              ? 'bg-coral text-white'
              : 'bg-white text-navy border border-navy/15'
          }`}
        >
          <Navigation className="w-3 h-3" />
          {locating ? t.locating : t.nearMe}
        </button>

        {/* Dropdown Ubicación */}
        <select
          value={zone}
          onChange={(e) => setZone(e.target.value)}
          className={`max-w-[115px] truncate px-3 py-2 rounded-full text-xs font-medium outline-none cursor-pointer shrink-0 transition ${
            zone !== 'Todas'
              ? 'bg-coral text-white'
              : 'bg-white text-navy border border-navy/15'
          }`}
        >
          <option value="Todas">{t.location}</option>
          {zones.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>

        {/* Dropdown Membresía */}
        <select
          value={appFilter}
          onChange={(e) => handleAppChange(e.target.value)}
          className={`px-3 py-2 rounded-full text-xs font-medium outline-none cursor-pointer shrink-0 transition ${
            appFilter !== 'Todas'
              ? 'bg-navy text-cream'
              : 'bg-white text-navy border border-navy/15'
          }`}
        >
          <option value="Todas">{t.membership}</option>
          <option value="Wellhub">Wellhub</option>
          <option value="TotalPass">TotalPass</option>
          <option value="Fitpass">Fitpass</option>
          <option value="Ninguna">{t.directOnly}</option>
        </select>

        {/* Dropdown Nivel (inclusión jerárquica acumulativa según Membresía) */}
        {availableTiers.length > 0 && (
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className={`px-3 py-2 rounded-full text-xs font-medium outline-none cursor-pointer shrink-0 transition ${
              tierFilter !== 'Todos'
                ? 'bg-sky text-navy'
                : 'bg-white text-navy border border-navy/15'
            }`}
          >
            <option value="Todos">{t.tier}</option>
            {availableTiers.map((tierOpt, idx) => (
              <option key={tierOpt} value={tierOpt}>
                {idx === 0 ? tierOpt : `${t.upToTier} ${tierOpt}`}
              </option>
            ))}
          </select>
        )}

        {/* Botón 3 Rayas (Filtros Avanzados) */}
        <button
          onClick={() => setShowFilters(true)}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition ${
            advancedCount > 0
              ? 'bg-navy text-cream'
              : 'bg-white text-navy border border-navy/15'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          {t.filters}
          {advancedCount > 0 && (
            <span className="bg-coral text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
              {advancedCount}
            </span>
          )}
        </button>
        </div>
      </div>

      {/* Nota sutil de inclusión jerárquica acumulativa cuando se filtra por nivel */}
      {tierFilter !== 'Todos' && (
        <p className="text-[11px] text-navy/60 mb-3 px-1">
          {availableTiers.length > 0 &&
          availableTiers.indexOf(tierFilter) > 0
            ? `${t.myPlan}: ${tierFilter} (${t.includesRange} ${availableTiers[0]}–${tierFilter})`
            : `${t.myPlan}: ${tierFilter} · ${t.hierarchicalHint}`}
        </p>
      )}

      {/* Aviso sutil si falla la ubicación */}
      {locationError && (
        <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-coral/10 text-coral text-xs flex items-center justify-between gap-2">
          <span>{locationError}</span>
          <button onClick={() => setLocationError('')}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Lista de Estudios */}
      {loading ? (
        <p className="text-center text-sm text-navy/50 py-12">{t.loading}</p>
      ) : filtered.length === 0 ? (
        <div className="max-w-md mx-auto bg-white rounded-3xl p-6 sm:p-8 text-center border border-navy/10 shadow-sm space-y-4 my-6">
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-navy">{t.empty}</p>
            <p className="text-xs text-navy/65 leading-relaxed">
              {t.emptyRequestPrompt}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => openRequestModal(search.trim())}
              className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-coral text-white text-xs font-semibold hover:opacity-95 transition"
            >
              {t.requestStudioBtn}
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-navy/5 text-navy text-xs font-semibold hover:bg-navy/10 transition"
            >
              {t.clearFilters}
            </button>
          </div>
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {filtered.map((studio) => {
            const distanceLabel = formatDistance(studio.distanceKm);
            const effectivePlan = getEffectivePlanTier(studio);
            const activePromos = promosByStudioId[studio.id] || [];
            const lastMinutePromo =
              allowDemoStudios && isOrzaDemoStudio(studio)
                ? lastMinuteByStudioId[studio.id] || null
                : null;
            const lastMinuteSpots = lastMinutePromo
              ? getLastMinuteSpotsInfo(lastMinutePromo, lastMinuteClaims)
              : null;
            const topPromo =
              activePromos.find((p) => p.type !== 'last_minute') ||
              activePromos[0] ||
              null;
            const dropinPriceLabel = formatDropinPrice(
              studio.dropin_price,
              studio.dropin_currency || 'MXN'
            );

            return (
              <Link
                href={`/studio/${studio.slug}`}
                key={studio.id}
                className={`flex flex-col bg-white rounded-2xl overflow-hidden border shadow-sm hover:shadow-md transition ${
                  effectivePlan === 'featured'
                    ? 'border-coral/35'
                    : 'border-navy/5'
                }`}
              >
                {/* Foto / Portada del Estudio */}
                <div className="relative h-36 w-full bg-gradient-to-br from-navy via-navy/90 to-sky/80">
                  <img
                    src={
                      studio.image_url ||
                      getFallbackImage(
                        studio.name,
                        studio.disciplines,
                        studio.classes
                      )
                    }
                    alt={studio.name}
                    onError={(e) => {
                      const fallback = getFallbackImage(
                        studio.name,
                        studio.disciplines,
                        studio.classes
                      );
                      if (e.currentTarget.src !== fallback) {
                        e.currentTarget.src = fallback;
                      } else {
                        e.currentTarget.style.display = 'none';
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/65 via-transparent to-transparent" />

                  {/* Rating flotante */}
                  <div className="absolute top-3 right-3 flex items-center gap-1 bg-cream/95 backdrop-blur px-2.5 py-1 rounded-full shadow-sm">
                    <Star className="w-3.5 h-3.5 fill-coral text-coral" />
                    <span className="text-xs font-bold text-navy">
                      {studio.avg_rating > 0 ? studio.avg_rating : 'New'}
                    </span>
                  </div>

                  {/* Exigencia e Insignia discreta de Plan B2B */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                    {effectivePlan !== 'free' && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm ${
                          effectivePlan === 'featured'
                            ? 'bg-coral text-white'
                            : 'bg-cream/95 text-navy'
                        }`}
                      >
                        {effectivePlan === 'featured' ? (
                          <Award className="w-3 h-3" />
                        ) : (
                          <BadgeCheck className="w-3 h-3 text-coral" />
                        )}
                        {effectivePlan === 'featured' ? t.featured : t.partner}
                      </span>
                    )}

                    {studio.intensity_level && (
                      <div className="flex items-center gap-1 bg-navy/80 backdrop-blur text-cream px-2.5 py-1 rounded-full text-[11px] font-medium">
                        <Flame className="w-3 h-3 text-coral" />
                        {studio.intensity_level}/5
                      </div>
                    )}
                  </div>

                  {/* Logo del Estudio en esquina inferior izquierda */}
                  <div className="absolute bottom-3 left-3">
                    <StudioLogo studio={studio} />
                  </div>

                  {/* Badge discreto de Last Minute (solo Orza Demo Studio + demo/admin) o promoción activa */}
                  {lastMinutePromo ? (
                    <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-coral text-white text-[10px] font-bold shadow-sm">
                      <Zap className="w-3 h-3" />
                      {t.lastMinuteBadge} ·{' '}
                      {lastMinutePromo.discount_label || '25% OFF'}
                    </div>
                  ) : topPromo ? (
                    <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-coral text-white text-[10px] font-bold shadow-sm">
                      <Ticket className="w-3 h-3" />
                      {topPromo.discount_label || t.activePromo}
                    </div>
                  ) : null}
                </div>

                {/* Contenido de la Tarjeta */}
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex justify-between items-start gap-2 mb-1.5">
                    <div className="min-w-0">
                      <h2 className="font-semibold text-base text-navy leading-snug">
                        {studio.name}
                      </h2>
                      <p className="text-xs text-navy/60 flex items-center gap-1 mt-0.5 flex-wrap">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{studio.zone}</span>
                        {distanceLabel && (
                          <span className="text-coral font-medium">
                            · {distanceLabel}
                          </span>
                        )}
                      </p>
                    </div>
                    {dropinPriceLabel ? (
                      <div className="text-right shrink-0">
                        <span className="block text-[9px] uppercase tracking-wider text-navy/45 font-semibold">
                          {t.dropin}
                        </span>
                        <span className="text-xs font-bold text-navy whitespace-nowrap">
                          {dropinPriceLabel}
                        </span>
                      </div>
                    ) : studio.price_from ? (
                      <span className="text-[11px] font-medium text-navy/60 whitespace-nowrap shrink-0">
                        {t.fromPrice} ${studio.price_from}
                      </span>
                    ) : null}
                  </div>

                  {/* Bloque Last Minute (exclusivo Orza Demo Studio + cuentas demo/admin) */}
                  {lastMinutePromo && lastMinuteSpots && (
                    <div className="my-2.5 p-2.5 rounded-xl bg-coral/10 border border-coral/25 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-coral">
                          <Zap className="w-3 h-3 shrink-0" />
                          {t.lastMinuteBadge} ·{' '}
                          {lastMinutePromo.discount_label || '25% OFF'}
                        </span>
                        <span className="text-[10px] font-bold text-navy whitespace-nowrap">
                          {lastMinuteSpots.isSoldOut
                            ? t.lastMinuteSoldOut
                            : t.lastMinuteSpotsLeft
                                .replace(
                                  '{remaining}',
                                  String(lastMinuteSpots.remainingSpots)
                                )
                                .replace(
                                  '{cap}',
                                  String(lastMinuteSpots.weeklyCap)
                                )}
                        </span>
                      </div>
                      <p className="text-[11px] text-navy/75 leading-snug">
                        {normalizeLastMinuteTerms(
                          lastMinutePromo.terms,
                          t.lastMinuteRule
                        )}
                      </p>
                      <div className="flex items-center justify-between pt-0.5 text-[10px] font-semibold">
                        <span className="font-mono text-navy/80">
                          {lastMinutePromo.coupon_code || 'ORZALAST25'}
                        </span>
                        <span className="text-coral">{t.lastMinuteCta}</span>
                      </div>
                    </div>
                  )}

                  {/* Disciplinas */}
                  <div className="flex flex-wrap gap-1.5 my-3">
                    {(studio.disciplines || []).slice(0, 4).map((d) => (
                      <span
                        key={d}
                        className="text-[11px] px-2.5 py-0.5 rounded-md bg-cream text-navy/80 font-medium"
                      >
                        {d}
                      </span>
                    ))}
                  </div>

                  {/* Badges de Membresías */}
                  <div className="flex flex-wrap gap-1.5 pt-2.5 mt-auto border-t border-navy/5 text-[11px]">
                    {studio.wellhub_tier && studio.wellhub_tier !== 'No' && (
                      <span className="px-2 py-0.5 rounded bg-navy/5 text-navy font-medium">
                        Wellhub · {studio.wellhub_tier}
                      </span>
                    )}
                    {studio.totalpass_tier && studio.totalpass_tier !== 'No' && (
                      <span className="px-2 py-0.5 rounded bg-sky/30 text-navy font-medium">
                        TotalPass · {studio.totalpass_tier}
                      </span>
                    )}
                    {studio.fitpass_accepted && (
                      <span className="px-2 py-0.5 rounded bg-coral/15 text-coral font-medium">
                        Fitpass · {studio.fitpass_tier || '✓'}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Banner discreto al final de la lista para sugerir estudio */}
        <div className="mt-8 bg-white/85 rounded-2xl px-4 py-3.5 border border-navy/10 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-left">
          <p className="text-xs text-navy/70">
            {t.missingFavoritePrefix}
          </p>
          <button
            type="button"
            onClick={() => openRequestModal('')}
            className="text-xs font-semibold text-coral hover:underline underline-offset-2 shrink-0"
          >
            {t.missingFavoriteCta} →
          </button>
        </div>
        </>
      )}

      {/* Modal de Filtros Avanzados (3 rayas) */}
      {showFilters && (
        <div className="fixed inset-0 z-50 bg-navy/40 backdrop-blur-xs flex items-end md:items-center justify-center md:p-4">
          <div className="bg-cream w-full max-w-md rounded-t-3xl md:rounded-3xl p-5 max-h-[85vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h3
                className="text-2xl font-semibold text-navy"
                style={{ fontFamily: 'var(--font-serif), serif' }}
              >
                {t.advancedTitle}
              </h3>
              <button
                onClick={() => setShowFilters(false)}
                className="p-1.5 rounded-full bg-navy/5 text-navy"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Exigencia */}
            <div className="mb-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-navy/60 mb-2.5">
                {t.minIntensity}
              </p>
              <div className="flex gap-2">
                {[0, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setMinIntensity(lvl)}
                    className={`flex-1 py-2 rounded-xl text-xs font-medium transition ${
                      minIntensity === lvl
                        ? 'bg-navy text-cream'
                        : 'bg-white text-navy border border-navy/10'
                    }`}
                  >
                    {lvl === 0 ? t.any : `${lvl}+`}
                  </button>
                ))}
              </div>
            </div>

            {/* Tipo de Ejercicio */}
            <div className="mb-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-navy/60 mb-2.5">
                {t.exerciseType}
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_DISCIPLINES.map((d) => (
                  <button
                    key={d.value}
                    onClick={() =>
                      setSelectedDiscipline(
                        selectedDiscipline === d.value ? '' : d.value
                      )
                    }
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                      selectedDiscipline === d.value
                        ? 'bg-coral text-white'
                        : 'bg-white text-navy border border-navy/10'
                    }`}
                  >
                    {lang === 'en' ? d.labelEn : d.labelEs}
                  </button>
                ))}
              </div>
            </div>

            {/* Amenities */}
            <div className="mb-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-navy/60 mb-2.5">
                {t.amenities}
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_AMENITIES.map((a) => (
                  <button
                    key={a.value}
                    onClick={() => toggleAmenity(a.value)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                      selectedAmenities.includes(a.value)
                        ? 'bg-navy text-cream'
                        : 'bg-white text-navy border border-navy/10'
                    }`}
                  >
                    {lang === 'en' ? a.labelEn : a.labelEs}
                  </button>
                ))}
              </div>
            </div>

            {/* Pet Friendly */}
            <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-navy/10 mb-6">
              <div className="flex items-center gap-2 text-sm font-medium text-navy">
                <PawPrint className="w-4 h-4 text-coral" />
                {t.petFriendlyOnly}
              </div>
              <button
                onClick={() => setPetFriendlyOnly(!petFriendlyOnly)}
                className={`w-11 h-6 rounded-full transition relative ${
                  petFriendlyOnly ? 'bg-coral' : 'bg-navy/20'
                }`}
              >
                <span
                  className={`block w-4 h-4 bg-white rounded-full absolute top-1 transition ${
                    petFriendlyOnly ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
            </div>

            {/* Botones de acción */}
            <div className="flex gap-3">
              <button
                onClick={resetAll}
                className="flex-1 py-3 rounded-2xl text-xs font-semibold bg-white border border-navy/15 text-navy"
              >
                {t.clear}
              </button>
              <button
                onClick={() => setShowFilters(false)}
                className="flex-1 py-3 rounded-2xl text-xs font-semibold bg-navy text-cream"
              >
                {hasAnyFilter ? `${t.seeStudios} (${filtered.length})` : t.seeStudios}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Solicitar Estudio */}
      <StudioRequestModal
        isOpen={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        initialStudioName={requestInitialName}
        userId={userId}
      />

      {/* Barra de Navegación Móvil (5 pestañas con Spot News al centro) */}
      <BottomNav />
    </main>
  );
}
