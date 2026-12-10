'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { canSeeDemoStudios } from '../../lib/monetization';
import {
  PASSPORT_TIERS,
  getPassportTierInfo,
  getStudioPassportRewardState,
  getUnlockedPassportPerks,
} from '../../lib/passportTiers';
import { useOrzaLang, UI_COPY } from '../../lib/i18n';
import OrzaBrandLink from '../../components/OrzaBrandLink';
import LangToggle from '../../components/LangToggle';
import PassportTierIcon from '../../components/PassportTierIcon';
import BottomNav from '../../components/BottomNav';
import {
  BookOpen,
  MapPin,
  CheckCircle2,
  Trash2,
  Lock,
  Calendar,
  ChevronDown,
  ChevronUp,
  Gift,
  X,
} from 'lucide-react';

function formatVisitDate(dateStr, lang = 'es') {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(lang === 'en' ? 'en-US' : 'es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function PassportPage() {
  const { lang } = useOrzaLang();
  const t = UI_COPY[lang]?.passport || UI_COPY.es.passport;

  const [groupedStudios, setGroupedStudios] = useState([]);
  const [totalVisits, setTotalVisits] = useState(0);
  const [expandedStudioId, setExpandedStudioId] = useState(null);
  const [showPerksModal, setShowPerksModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [userRole, setUserRole] = useState('user');

  async function loadPassport() {
    setLoading(true);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      setUserId(null);
      setUserRole('user');
      setGroupedStudios([]);
      setTotalVisits(0);
      setLoading(false);
      return;
    }

    const uid = session.user.id;
    setUserId(uid);

    // 1. Leer perfil (rol y migración silenciosa si había sellos viejos)
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, email, passport, role')
      .eq('id', uid)
      .single();

    const currentRole = profile?.role || 'user';
    setUserRole(currentRole);

    const allowDemo = canSeeDemoStudios(session.user, profile);

    if (profile && Array.isArray(profile.passport) && profile.passport.length > 0) {
      const legacyRows = profile.passport.map((studioId) => ({
        user_id: uid,
        studio_id: studioId,
      }));

      await supabase
        .from('passport_entries')
        .upsert(legacyRows, {
          onConflict: 'user_id,studio_id,visited_date',
          ignoreDuplicates: true,
        });

      await supabase.from('profiles').update({ passport: [] }).eq('id', uid);
      localStorage.removeItem('fitco_passport');
    }

    // 2. Leer los check-ins del usuario (filtrando is_demo = false si no es cuenta demo_user)
    const buildEntriesQuery = (includeRewardColumns) => {
      const studioColumns = includeRewardColumns
        ? `
          id,
          name,
          slug,
          zone,
          disciplines,
          is_demo,
          reward_enabled,
          reward_checkins_required,
          reward_title
        `
        : `
          id,
          name,
          slug,
          zone,
          disciplines,
          is_demo
        `;

      let query = supabase
        .from('passport_entries')
        .select(`
          id,
          studio_id,
          visited_date,
          is_demo,
          studios (
            ${studioColumns}
          )
        `)
        .eq('user_id', uid)
        .order('visited_date', { ascending: false });

      if (currentRole !== 'demo_user') {
        query = query.or('is_demo.is.null,is_demo.eq.false');
      }
      return query;
    };

    let { data: entries, error } = await buildEntriesQuery(true);

    // Fallback seguro si las columnas de cortesías aún no existen en el entorno actual
    if (
      error &&
      (error.code === '42703' ||
        error.code === 'PGRST204' ||
        /reward_enabled|reward_checkins_required|reward_title/i.test(
          String(error.message || '')
        ))
    ) {
      const fallbackRes = await buildEntriesQuery(false);
      entries = fallbackRes.data;
      error = fallbackRes.error;
    }

    if (error || !entries) {
      setGroupedStudios([]);
      setTotalVisits(0);
      setLoading(false);
      return;
    }

    // Para usuarios sin acceso demo, ignorar entradas ligadas a estudios ficticios (is_demo = true)
    const validEntries = allowDemo
      ? entries.filter((e) => Boolean(e.studios))
      : entries.filter((e) => e.studios && !e.studios.is_demo);

    setTotalVisits(validEntries.length);

    // 3. Agrupar visitas por estudio
    const groupedMap = validEntries.reduce((acc, entry) => {
      const studio = entry.studios;
      if (!studio) return acc;

      if (!acc[studio.id]) {
        acc[studio.id] = {
          ...studio,
          visitCount: 0,
          lastVisited: entry.visited_date,
          visits: [],
        };
      }

      acc[studio.id].visitCount += 1;
      acc[studio.id].visits.push({
        entryId: entry.id,
        date: entry.visited_date,
      });

      if (entry.visited_date > acc[studio.id].lastVisited) {
        acc[studio.id].lastVisited = entry.visited_date;
      }

      return acc;
    }, {});

    const sortedStudios = Object.values(groupedMap).sort((a, b) =>
      b.lastVisited.localeCompare(a.lastVisited)
    );

    setGroupedStudios(sortedStudios);
    setLoading(false);
  }

  useEffect(() => {
    loadPassport();
  }, []);

  async function removeSingleVisit(entryId) {
    const { error } = await supabase
      .from('passport_entries')
      .delete()
      .eq('id', entryId);

    if (!error) {
      loadPassport();
    }
  }

  const uniqueCount = groupedStudios.length;
  const tierInfo = getPassportTierInfo(totalVisits);
  const currentTierName = tierInfo.currentTier
    ? tierInfo.currentTier.name
    : t.starterTier;
  const unlockedPerks = getUnlockedPassportPerks(groupedStudios);
  const unlockedCount = unlockedPerks.length;

  const tierProgressHint = tierInfo.nextTier
    ? tierInfo.remainingForNext === 1
      ? t.nextTierHintSingular.replace('{tier}', tierInfo.nextTier.name)
      : t.nextTierHint
          .replace('{remaining}', String(tierInfo.remainingForNext))
          .replace('{tier}', tierInfo.nextTier.name)
    : t.maxTierReached.replace('{tier}', PASSPORT_TIERS[PASSPORT_TIERS.length - 1].name);

  return (
    <main className="max-w-md md:max-w-6xl mx-auto min-h-screen px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
      {/* Header */}
      <header className="mb-6">
        <div className="flex md:hidden items-center justify-between gap-2 mb-3">
          <OrzaBrandLink variant="compact" />
          <LangToggle />
        </div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-navy/50 mb-1">
          {t.eyebrow}
        </p>
        <h1
          className="text-3xl md:text-4xl font-semibold text-navy leading-none"
          style={{ fontFamily: 'var(--font-serif), serif' }}
        >
          {t.title}
        </h1>
      </header>

      {/* Banner de comunidad si no hay sesión */}
      {!loading && !userId && (
        <div className="bg-white rounded-2xl p-4 mb-5 border border-navy/10 shadow-sm flex items-center justify-between gap-3 max-w-2xl">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-navy/10 text-navy flex items-center justify-center shrink-0 mt-0.5">
              <Lock className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-navy">
                {t.guestBannerTitle}
              </p>
              <p className="text-[11px] text-navy/65 leading-snug mt-0.5">
                {t.guestBannerSubtitle}
              </p>
            </div>
          </div>
          <Link
            href="/perfil?redirect=/passport"
            className="px-3.5 py-2 rounded-xl bg-navy text-cream text-[11px] font-semibold shrink-0 hover:opacity-95 transition"
          >
            {t.signInBtn}
          </Link>
        </div>
      )}

      {/* Tarjeta Principal de Tu Passport: Check-ins, Nivel, Cortesías y Barra de 6 Niveles */}
      <section className="bg-navy text-cream rounded-3xl p-5 md:p-6 mb-6 shadow-sm max-w-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          {/* Izquierda: Total de check-ins + Nivel actual + Estudios visitados */}
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-4xl font-bold tracking-tight leading-none tabular-nums">
                {totalVisits}
              </span>
              <span className="text-xs uppercase tracking-[0.16em] text-cream/65 font-semibold">
                {totalVisits === 1 ? t.checkinSingular : t.checkinPlural}
              </span>
            </div>

            <div className="mt-2.5 flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cream/12 border border-cream/20 text-xs font-semibold text-cream">
                <PassportTierIcon
                  tierId={tierInfo.currentTier?.id}
                  className="w-3.5 h-3.5 text-cream"
                />
                {currentTierName}
              </span>
              <span className="text-xs text-cream/60">
                {uniqueCount}{' '}
                {uniqueCount === 1
                  ? t.studioVisitedSingular
                  : t.studioVisitedPlural}
              </span>
            </div>
          </div>

          {/* Derecha: Botón Cortesías / Perks con badge numérico solo si > 0 */}
          <button
            type="button"
            onClick={() => setShowPerksModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-cream/12 hover:bg-cream/20 border border-cream/20 text-xs font-semibold text-cream transition shrink-0"
          >
            <Gift className="w-3.5 h-3.5 text-coral shrink-0" />
            <span>{t.perksBtn}</span>
            {unlockedCount > 0 && (
              <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-coral text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                {unlockedCount}
              </span>
            )}
          </button>
        </div>

        {/* Barra de progreso editorial de 6 niveles (Copper → Rhodium) */}
        <div className="pt-4 border-t border-cream/12 space-y-3">
          <p className="text-[11px] text-cream/65">{tierProgressHint}</p>

          <div className="relative">
            {/* Línea base + progreso conectando los centros de Copper (5) a Rhodium (30) */}
            <div
              aria-hidden="true"
              className="absolute top-[14px] left-[8.333%] right-[8.333%] h-[1.5px] bg-cream/15 rounded-full overflow-hidden"
            >
              <div
                className="h-full bg-cream/85 transition-all duration-300"
                style={{ width: `${tierInfo.trackFillPct}%` }}
              />
            </div>

            {/* 6 nodos equidistantes con evolución geométrica */}
            <div className="grid grid-cols-6 relative z-10">
              {PASSPORT_TIERS.map((tier) => {
                const isReached = totalVisits >= tier.minCheckins;
                const isCurrent = tierInfo.currentTier?.id === tier.id;

                return (
                  <div
                    key={tier.id}
                    className="flex flex-col items-center text-center"
                  >
                    <div
                      className={`w-7 h-7 rounded-full border flex items-center justify-center transition ${
                        isCurrent
                          ? 'bg-cream text-navy border-cream shadow-sm ring-2 ring-cream/25'
                          : isReached
                          ? 'bg-navy text-cream border-cream/70'
                          : 'bg-navy text-cream/30 border-cream/15'
                      }`}
                    >
                      <PassportTierIcon tierId={tier.id} className="w-4 h-4" />
                    </div>
                    <span
                      className={`text-[10px] mt-1.5 leading-none tracking-tight ${
                        isCurrent
                          ? 'font-bold text-cream'
                          : isReached
                          ? 'font-medium text-cream/85'
                          : 'text-cream/35'
                      }`}
                    >
                      {tier.name}
                    </span>
                    <span
                      className={`text-[9px] mt-0.5 tabular-nums leading-none ${
                        isReached ? 'text-cream/65' : 'text-cream/30'
                      }`}
                    >
                      {tier.minCheckins}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Lista de Estudios Agrupados */}
      {loading ? (
        <p className="text-center text-sm text-navy/50 py-12">{t.loading}</p>
      ) : groupedStudios.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center border border-navy/5 shadow-sm max-w-md">
          <BookOpen className="w-8 h-8 text-navy/25 mx-auto mb-3" />
          <p className="text-sm font-medium text-navy mb-1">
            {t.emptyTitle}
          </p>
          <p className="text-xs text-navy/60 mb-5">
            {userId ? t.emptyLoggedIn : t.emptyGuest}
          </p>
          <Link
            href={userId ? '/' : '/perfil?redirect=/passport'}
            className="inline-block px-5 py-2.5 rounded-full bg-navy text-cream text-xs font-semibold"
          >
            {userId ? t.exploreStudios : t.signUpOrIn}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 items-start">
          {groupedStudios.map((studio) => {
            const isExpanded = expandedStudioId === studio.id;
            const reward = getStudioPassportRewardState(
              studio,
              studio.visitCount
            );

            return (
              <div
                key={studio.id}
                className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm transition"
              >
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/studio/${studio.slug}`} className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-coral text-[11px] font-semibold mb-0.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {t.lastVisit} {formatVisitDate(studio.lastVisited, lang)}
                      </span>
                    </div>
                    <h2 className="font-semibold text-sm text-navy truncate">
                      {studio.name}
                    </h2>
                    <p className="text-xs text-navy/55 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0" /> {studio.zone}
                    </p>
                  </Link>

                  {/* Badge de visitas (ej. 5x) + botón desplegar fechas */}
                  <button
                    onClick={() =>
                      setExpandedStudioId(isExpanded ? null : studio.id)
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy/5 hover:bg-navy/10 text-navy transition shrink-0"
                    title={t.viewHistoryTitle}
                  >
                    <span className="text-xs font-bold">
                      {studio.visitCount}×
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5 text-navy/60" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-navy/60" />
                    )}
                  </button>
                </div>

                {/* Indicador discreto de cortesía SOLO si studio.reward_enabled === true */}
                {reward.enabled && (
                  <div className="mt-3 pt-2.5 border-t border-navy/8">
                    {reward.unlocked ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-coral">
                          <Gift className="w-3.5 h-3.5 shrink-0" />
                          {t.perkUnlockedLabel}
                        </span>
                        {reward.title && (
                          <span className="text-[11px] text-navy/70 font-medium truncate">
                            {reward.title}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-navy/65 font-medium">
                            {t.perkProgressLabel
                              .replace('{visits}', String(reward.visits))
                              .replace('{required}', String(reward.required))}
                          </span>
                          {reward.title && (
                            <span className="text-navy/45 truncate max-w-[50%]">
                              {reward.title}
                            </span>
                          )}
                        </div>
                        <div className="w-full h-1 bg-navy/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-coral rounded-full transition-all"
                            style={{ width: `${reward.progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Historial desplegable por día */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-navy/10 space-y-2">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-navy/45 font-semibold">
                      {t.visitHistory} ({studio.visitCount})
                    </p>
                    {studio.visits.map((visit) => (
                      <div
                        key={visit.entryId}
                        className="flex items-center justify-between text-xs text-navy/75 bg-cream/50 px-3 py-1.5 rounded-lg"
                      >
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-navy/45" />
                          {formatVisitDate(visit.date, lang)}
                        </span>
                        <button
                          onClick={() => removeSingleVisit(visit.entryId)}
                          className="text-navy/35 hover:text-coral transition p-1"
                          title={t.deleteCheckinTitle}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal / Drawer de Cortesías desbloqueadas */}
      {showPerksModal && (
        <div
          className="fixed inset-0 z-50 bg-navy/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setShowPerksModal(false)}
        >
          <div
            className="bg-cream w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-xl border border-navy/10 max-h-[82vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-navy/10">
              <div>
                <h2
                  className="text-2xl font-semibold text-navy leading-tight"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {t.perksModalTitle}
                </h2>
                <p className="text-xs text-navy/60 mt-1">
                  {t.perksModalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPerksModal(false)}
                aria-label={t.perksModalClose}
                className="p-1.5 rounded-full bg-navy/5 text-navy hover:bg-navy/10 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 overflow-y-auto space-y-3">
              {unlockedPerks.length === 0 ? (
                <div className="bg-white rounded-2xl p-6 text-center border border-navy/8 space-y-2">
                  <div className="w-10 h-10 rounded-full bg-navy/5 text-navy/45 flex items-center justify-center mx-auto">
                    <Gift className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-navy">
                    {t.perksEmptyTitle}
                  </p>
                  <p className="text-xs text-navy/60 leading-relaxed">
                    {t.perksEmptyDesc}
                  </p>
                </div>
              ) : (
                unlockedPerks.map((perk) => (
                  <div
                    key={perk.studioId}
                    className="bg-white rounded-2xl p-4 border border-coral/25 shadow-2xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy truncate">
                          {perk.studioName}
                        </p>
                        {perk.studioZone && (
                          <p className="text-[11px] text-navy/55 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 shrink-0" />
                            {perk.studioZone}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-coral/15 text-coral shrink-0">
                        {perk.visits}×
                      </span>
                    </div>

                    <div className="px-3 py-2 rounded-xl bg-cream/80 border border-navy/8 flex items-center gap-2">
                      <Gift className="w-4 h-4 text-coral shrink-0" />
                      <span className="text-xs font-semibold text-navy">
                        {perk.rewardTitle || t.perksDefaultTitle}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-navy/55">
                        {t.perksVisitsLabel
                          .replace('{visits}', String(perk.visits))
                          .replace('{required}', String(perk.required))}
                      </span>
                      {perk.studioSlug && (
                        <Link
                          href={`/studio/${perk.studioSlug}`}
                          onClick={() => setShowPerksModal(false)}
                          className="text-[11px] font-semibold text-coral hover:underline shrink-0"
                        >
                          {t.perksViewStudio}
                        </Link>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Barra de Navegación Móvil */}
      <BottomNav />
    </main>
  );
}
