'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { canSeeDemoStudios } from '../../lib/monetization';
import { useOrzaLang, UI_COPY } from '../../lib/i18n';
import OrzaBrandLink from '../../components/OrzaBrandLink';
import LangToggle from '../../components/LangToggle';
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
  const [totalRealStudios, setTotalRealStudios] = useState(208);
  const [expandedStudioId, setExpandedStudioId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [userRole, setUserRole] = useState('user');

  async function loadPassport() {
    setLoading(true);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      const { count: realStudiosCount } = await supabase
        .from('studios')
        .select('id', { count: 'exact', head: true })
        .or('is_demo.is.null,is_demo.eq.false');

      if (typeof realStudiosCount === 'number' && realStudiosCount > 0) {
        setTotalRealStudios(realStudiosCount);
      }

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

    // Obtener conteo de estudios (excluyendo is_demo = true para usuarios regulares)
    let studiosCountQuery = supabase
      .from('studios')
      .select('id', { count: 'exact', head: true });
    if (!allowDemo) {
      studiosCountQuery = studiosCountQuery.or('is_demo.is.null,is_demo.eq.false');
    }
    const { count: visibleStudiosCount } = await studiosCountQuery;

    if (typeof visibleStudiosCount === 'number' && visibleStudiosCount > 0) {
      setTotalRealStudios(visibleStudiosCount);
    }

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
    let entriesQuery = supabase
      .from('passport_entries')
      .select(`
        id,
        studio_id,
        visited_date,
        is_demo,
        studios (
          id,
          name,
          slug,
          zone,
          disciplines,
          is_demo
        )
      `)
      .eq('user_id', uid)
      .order('visited_date', { ascending: false });

    if (currentRole !== 'demo_user') {
      entriesQuery = entriesQuery.or('is_demo.is.null,is_demo.eq.false');
    }

    const { data: entries, error } = await entriesQuery;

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
  const progress = Math.min(
    100,
    Math.round((uniqueCount / Math.max(1, totalRealStudios)) * 100)
  );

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

      {/* Tarjeta de Progreso Dual */}
      <div className="bg-navy text-cream rounded-2xl p-5 md:p-6 mb-6 shadow-sm max-w-2xl">
        <div className="flex items-end justify-between mb-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.15em] text-cream/60">
              {t.studiosVisited}
            </p>
            <p className="text-3xl font-bold mt-0.5">
              {uniqueCount}{' '}
              <span className="text-sm font-normal text-cream/60">
                / {totalRealStudios}
              </span>
            </p>
          </div>

          <div className="text-right">
            <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-cream/15">
              {totalVisits}{' '}
              {totalVisits === 1 ? t.checkinSingular : t.checkinPlural}
            </span>
            <p className="text-[10px] text-cream/60 mt-1">{progress}% CDMX</p>
          </div>
        </div>

        <div className="w-full h-2 bg-cream/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-coral rounded-full transition-all"
            style={{ width: `${Math.max(progress, uniqueCount > 0 ? 4 : 0)}%` }}
          />
        </div>
      </div>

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

      {/* Barra de Navegación Móvil */}
      <BottomNav />
    </main>
  );
}
