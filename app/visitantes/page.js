'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import {
  canSeeDemoStudios,
  isOrzaDemoStudio,
  getCdmxWeekStart,
  getLastMinuteSpotsInfo,
  getEffectivePlanTier,
  getPlanSortWeight,
  isPromotionCurrentlyValid,
  formatDropinPrice,
  normalizeExternalUrl,
} from '../../lib/monetization';
import { useOrzaLang, UI_COPY } from '../../lib/i18n';
import {
  ArrowLeft,
  MapPin,
  Star,
  ExternalLink,
  Ticket,
  Award,
  BadgeCheck,
  Compass,
  BookOpen,
  Trophy,
  User,
  Globe,
  Dumbbell,
  PawPrint,
  MessageSquare,
  Tag,
  Zap,
} from 'lucide-react';

const VISITOR_ZONE_FILTERS = [
  { id: 'all', labelEs: 'Todas las zonas', labelEn: 'All areas' },
  { id: 'roma_condesa', labelEs: 'Roma / Condesa', labelEn: 'Roma / Condesa' },
  { id: 'polanco', labelEs: 'Polanco', labelEn: 'Polanco' },
  { id: 'reforma_juarez', labelEs: 'Reforma / Juárez', labelEn: 'Reforma / Juárez' },
];

function matchVisitorZoneBucket(zoneStr = '') {
  const z = String(zoneStr || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (z.includes('roma') || z.includes('condesa')) return 'roma_condesa';
  if (z.includes('polanco')) return 'polanco';
  if (z.includes('reforma') || z.includes('juarez')) return 'reforma_juarez';
  return null;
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

export default function VisitantesPage() {
  const { lang, setLang } = useOrzaLang();
  const t = UI_COPY[lang]?.visitors || UI_COPY.es.visitors;
  const navCopy = UI_COPY[lang]?.nav || UI_COPY.es.nav;

  const [studios, setStudios] = useState([]);
  const [promosByStudioId, setPromosByStudioId] = useState({});
  const [lastMinuteByStudioId, setLastMinuteByStudioId] = useState({});
  const [lastMinuteClaims, setLastMinuteClaims] = useState([]);
  const [reviewCountsByStudioId, setReviewCountsByStudioId] = useState({});
  const [allowDemoStudios, setAllowDemoStudios] = useState(false);
  const [loading, setLoading] = useState(true);

  const [zoneBucket, setZoneBucket] = useState('all');
  const [onlyDirectBooking, setOnlyDirectBooking] = useState(false);
  const [onlyPromos, setOnlyPromos] = useState(false);

  useEffect(() => {
    async function loadVisitorGuide() {
      const [sessionRes, promosRes, reviewsRes] = await Promise.all([
        supabase.auth.getSession(),
        supabase
          .from('studio_promotions')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false }),
        supabase.from('reviews').select('studio_id'),
      ]);

      const session = sessionRes?.data?.session;
      let profile = null;

      if (session?.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('id, email, role')
          .eq('id', session.user.id)
          .single();
        profile = profileData || null;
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

      const now = new Date();
      const promoMap = {};
      const lastMinuteMap = {};
      const lastMinutePromoIds = [];

      (promosRes.data || []).forEach((p) => {
        if (!isPromotionCurrentlyValid(p, now)) return;

        if (p.type === 'last_minute') {
          if (allowDemo && demoStudioIds.has(p.studio_id)) {
            if (!lastMinuteMap[p.studio_id]) {
              lastMinuteMap[p.studio_id] = p;
              lastMinutePromoIds.push(p.id);
            }
            if (!promoMap[p.studio_id]) promoMap[p.studio_id] = [];
            promoMap[p.studio_id].push(p);
          }
          return;
        }

        if (!promoMap[p.studio_id]) promoMap[p.studio_id] = [];
        promoMap[p.studio_id].push(p);
      });
      setPromosByStudioId(promoMap);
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

      const revCounts = {};
      (reviewsRes.data || []).forEach((r) => {
        if (!r.studio_id) return;
        revCounts[r.studio_id] = (revCounts[r.studio_id] || 0) + 1;
      });
      setReviewCountsByStudioId(revCounts);

      setLoading(false);
    }

    loadVisitorGuide();
  }, []);

  const curatedStudios = studios
    .map((s) => ({
      ...s,
      visitorBucket: matchVisitorZoneBucket(s.zone),
      activePromos: promosByStudioId[s.id] || [],
      reviewCount: reviewCountsByStudioId[s.id] || 0,
    }))
    .filter((s) => {
      const isVisibleDemo = Boolean(allowDemoStudios && s.is_demo);
      if (s.is_demo && !allowDemoStudios) return false;

      if (!s.visitorBucket && !(isVisibleDemo && zoneBucket === 'all')) {
        return false;
      }

      const hasDropin = s.dropin_price !== null && s.dropin_price !== undefined;
      const hasPromo = s.activePromos.length > 0;
      if (!hasDropin && !hasPromo && !isVisibleDemo) return false;

      if (zoneBucket !== 'all' && s.visitorBucket !== zoneBucket) return false;
      if (onlyDirectBooking && !normalizeExternalUrl(s.dropin_url)) return false;
      if (onlyPromos && !hasPromo) return false;
      return true;
    })
    .sort((a, b) => {
      const planDiff = getPlanSortWeight(b) - getPlanSortWeight(a);
      if (planDiff !== 0) return planDiff;
      return (Number(b.avg_rating) || 0) - (Number(a.avg_rating) || 0);
    });

  return (
    <main className="max-w-md mx-auto min-h-screen px-4 pt-6 pb-24">
      {/* Header Editorial + Selector ES / EN */}
      <header className="mb-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-navy/65 hover:text-navy transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {t.backExplore}
          </Link>

          <div className="inline-flex rounded-full bg-white border border-navy/15 p-0.5 text-[10px] font-bold shadow-2xs">
            <button
              type="button"
              onClick={() => setLang('es')}
              className={`px-2.5 py-1 rounded-full transition ${
                lang === 'es' ? 'bg-navy text-cream' : 'text-navy/55'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded-full transition ${
                lang === 'en' ? 'bg-navy text-cream' : 'text-navy/55'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="bg-navy text-cream rounded-3xl p-5 shadow-sm space-y-2">
          <p className="text-[10px] uppercase tracking-[0.2em] text-coral font-bold flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5" /> {t.eyebrow}
          </p>
          <h1
            className="text-3xl font-semibold leading-tight"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.title}
          </h1>
          <p className="text-xs text-cream/80 leading-relaxed">{t.subtitle}</p>
          <div className="pt-2 flex items-center justify-between text-[11px] text-cream/70 border-t border-cream/10">
            <span>Roma / Condesa · Polanco · Reforma / Juárez</span>
            <span className="font-bold text-cream">
              {curatedStudios.length}
            </span>
          </div>
        </div>
      </header>

      {/* Filtros de zona y opciones rápidas */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        {VISITOR_ZONE_FILTERS.map((zf) => (
          <button
            type="button"
            key={zf.id}
            onClick={() => setZoneBucket(zf.id)}
            className={`px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition shrink-0 ${
              zoneBucket === zf.id
                ? 'bg-navy text-cream'
                : 'bg-white text-navy border border-navy/15'
            }`}
          >
            {lang === 'en' ? zf.labelEn : zf.labelEs}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-4 no-scrollbar">
        <button
          type="button"
          onClick={() => setOnlyDirectBooking((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition shrink-0 ${
            onlyDirectBooking
              ? 'bg-coral text-white'
              : 'bg-white text-navy/75 border border-navy/15'
          }`}
        >
          <ExternalLink className="w-3 h-3" /> {t.onlyBookingLink}
        </button>

        <button
          type="button"
          onClick={() => setOnlyPromos((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition shrink-0 ${
            onlyPromos
              ? 'bg-coral text-white'
              : 'bg-white text-navy/75 border border-navy/15'
          }`}
        >
          <Ticket className="w-3 h-3" /> {t.onlyPromos}
        </button>
      </div>

      {/* Listado curado para visitantes */}
      {loading ? (
        <p className="text-center text-sm text-navy/50 py-14">{t.loading}</p>
      ) : curatedStudios.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center border border-navy/5 shadow-sm space-y-3">
          <p className="text-sm text-navy/65">{t.empty}</p>
          <button
            type="button"
            onClick={() => {
              setZoneBucket('all');
              setOnlyDirectBooking(false);
              setOnlyPromos(false);
            }}
            className="px-4 py-2 rounded-full bg-navy text-cream text-xs font-semibold"
          >
            {t.reset}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {curatedStudios.map((studio) => {
            const effectivePlan = getEffectivePlanTier(studio);
            const dropinLabel = formatDropinPrice(
              studio.dropin_price,
              studio.dropin_currency || 'MXN'
            );
            const directBookingUrl = normalizeExternalUrl(studio.dropin_url);
            const lastMinutePromo =
              allowDemoStudios && isOrzaDemoStudio(studio)
                ? lastMinuteByStudioId[studio.id] || null
                : null;
            const lastMinuteSpots = lastMinutePromo
              ? getLastMinuteSpotsInfo(lastMinutePromo, lastMinuteClaims)
              : null;
            const topPromo =
              studio.activePromos.find((p) => p.type !== 'last_minute') || null;

            return (
              <article
                key={studio.id}
                className={`bg-white rounded-2xl overflow-hidden border shadow-sm ${
                  effectivePlan === 'featured'
                    ? 'border-coral/35'
                    : 'border-navy/10'
                }`}
              >
                {/* Portada */}
                <Link
                  href={`/studio/${studio.slug}`}
                  className="block relative h-36 w-full bg-navy"
                >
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
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/20 to-transparent" />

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
                    {lastMinutePromo && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-coral text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                        <Zap className="w-3 h-3" />
                        {t.lastMinuteBadge} ·{' '}
                        {lastMinutePromo.discount_label || '25% OFF'}
                      </span>
                    )}
                  </div>

                  <div className="absolute top-3 right-3 flex items-center gap-1 bg-cream/95 backdrop-blur px-2.5 py-1 rounded-full shadow-sm">
                    <Star className="w-3.5 h-3.5 fill-coral text-coral" />
                    <span className="text-xs font-bold text-navy">
                      {studio.avg_rating > 0 ? studio.avg_rating : t.noReviews}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 text-cream">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-cream/80 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" /> {studio.zone}
                    </p>
                    <h2
                      className="text-xl font-semibold leading-tight truncate mt-0.5"
                      style={{ fontFamily: 'var(--font-serif), serif' }}
                    >
                      {studio.name}
                    </h2>
                  </div>
                </Link>

                {/* Detalle Drop-in, Promos, Amenities y Reseñas */}
                <div className="p-4 space-y-3">
                  {/* Precio exacto en MXN + conteo de reseñas */}
                  <div className="flex items-center justify-between gap-2 bg-cream/80 p-3 rounded-xl border border-navy/5">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider font-bold text-navy/50 flex items-center gap-1">
                        <Tag className="w-3 h-3 text-coral" />
                        {dropinLabel ? t.dropinLabel : t.promoOnlyLabel}
                      </p>
                      <p className="text-lg font-bold text-navy leading-tight mt-0.5">
                        {dropinLabel || topPromo?.discount_label || t.promoOnlyLabel}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy/70">
                        <MessageSquare className="w-3.5 h-3.5 text-coral" />
                        {studio.reviewCount}{' '}
                        {studio.reviewCount === 1
                          ? t.reviewsSingular
                          : t.reviewsPlural}
                      </span>
                    </div>
                  </div>

                  {studio.dropin_notes && (
                    <p className="text-xs text-navy/75 leading-relaxed">
                      {studio.dropin_notes}
                    </p>
                  )}

                  {/* Bloque Last Minute (exclusivo Orza Demo Studio + demo/admin) */}
                  {lastMinutePromo && lastMinuteSpots && (
                    <div className="p-3 rounded-xl bg-coral/10 border border-coral/25 space-y-1.5">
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
                        {lastMinutePromo.terms || t.lastMinuteRule}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-[11px] font-mono font-bold text-navy">
                          {lastMinutePromo.coupon_code || 'ORZALAST25'}
                        </span>
                        <Link
                          href={`/studio/${studio.slug}`}
                          className="text-[11px] font-bold text-coral underline shrink-0"
                        >
                          {t.lastMinuteCta}
                        </Link>
                      </div>
                    </div>
                  )}

                  {/* Promoción activa */}
                  {topPromo && (
                    <div className="p-2.5 rounded-xl bg-coral/10 border border-coral/25 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-coral flex items-center gap-1">
                          <Ticket className="w-3 h-3" />
                          {topPromo.discount_label || t.onlyPromos}
                        </p>
                        <p className="text-xs font-semibold text-navy truncate mt-0.5">
                          {topPromo.title}
                        </p>
                      </div>
                      <Link
                        href={`/studio/${studio.slug}`}
                        className="text-[11px] font-bold text-coral underline shrink-0"
                      >
                        {t.viewPromo}
                      </Link>
                    </div>
                  )}

                  {/* Disciplinas & Amenities */}
                  <div className="space-y-2">
                    {Array.isArray(studio.disciplines) &&
                      studio.disciplines.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {studio.disciplines.slice(0, 4).map((d) => (
                            <span
                              key={d}
                              className="text-[11px] px-2.5 py-0.5 rounded-md bg-cream text-navy/85 font-medium"
                            >
                              {d}
                            </span>
                          ))}
                        </div>
                      )}

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-navy/5 text-navy font-medium">
                        <Dumbbell className="w-3 h-3 text-navy/60" />
                        {studio.equipment_required
                          ? t.equipmentNote
                          : t.noEquipment}
                      </span>
                      {(studio.amenities || []).slice(0, 4).map((a) => (
                        <span
                          key={a}
                          className="px-2 py-0.5 rounded-full bg-navy/5 text-navy/80 font-medium"
                        >
                          {a}
                        </span>
                      ))}
                      {studio.pet_friendly && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-coral/15 text-coral font-semibold">
                          <PawPrint className="w-3 h-3" /> Pet Friendly
                        </span>
                      )}
                    </div>
                  </div>

                  {/* CTAs: Link directo de reserva + Ver ficha */}
                  <div className="flex gap-2 pt-1">
                    {directBookingUrl && (
                      <a
                        href={directBookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-coral text-white text-xs font-semibold hover:opacity-95 transition"
                      >
                        {t.bookDirect} <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <Link
                      href={`/studio/${studio.slug}`}
                      className={`${
                        directBookingUrl ? 'px-3.5' : 'flex-1'
                      } inline-flex items-center justify-center py-2.5 rounded-xl bg-navy text-cream text-xs font-semibold hover:opacity-95 transition`}
                    >
                      {t.viewDetails}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Barra de Navegación Móvil */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-navy/10">
        <div className="max-w-md mx-auto flex justify-around py-3 text-[11px] font-medium text-navy/50">
          <Link href="/" className="flex flex-col items-center gap-1">
            <Compass className="w-5 h-5" />
            {navCopy.explore}
          </Link>
          <Link href="/passport" className="flex flex-col items-center gap-1">
            <BookOpen className="w-5 h-5" />
            {navCopy.passport}
          </Link>
          <Link href="/top4" className="flex flex-col items-center gap-1">
            <Trophy className="w-5 h-5" />
            {navCopy.top4}
          </Link>
          <Link href="/perfil" className="flex flex-col items-center gap-1">
            <User className="w-5 h-5" />
            {navCopy.profile}
          </Link>
        </div>
      </nav>
    </main>
  );
}
