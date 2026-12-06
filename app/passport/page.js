'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { canSeeDemoStudios } from '../../lib/monetization';
import { useOrzaLang, UI_COPY } from '../../lib/i18n';
import {
  Compass,
  BookOpen,
  Trophy,
  User,
  MapPin,
  CheckCircle2,
  Trash2,
  Lock,
  Calendar,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

function formatVisitDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function PassportPage() {
  const { lang } = useOrzaLang();
  const navCopy = UI_COPY[lang]?.nav || UI_COPY.es.nav;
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
    <main className="max-w-md mx-auto min-h-screen px-4 pt-6 pb-24">
      {/* Header */}
      <header className="mb-6">
        <p className="text-[10px] uppercase tracking-[0.2em] text-navy/50 mb-1">
          CDMX Fitness Log
        </p>
        <h1
          className="text-3xl font-semibold text-navy leading-none"
          style={{ fontFamily: 'var(--font-serif), serif' }}
        >
          Tu Passport
        </h1>
      </header>

      {/* Banner de comunidad si no hay sesión */}
      {!loading && !userId && (
        <div className="bg-white rounded-2xl p-4 mb-5 border border-navy/10 shadow-sm flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-navy/10 text-navy flex items-center justify-center shrink-0 mt-0.5">
              <Lock className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-navy">
                Activa tu Pasaporte Orza
              </p>
              <p className="text-[11px] text-navy/65 leading-snug mt-0.5">
                Inicia sesión o crea tu cuenta gratis para registrar check-ins y llevar tu historial.
              </p>
            </div>
          </div>
          <Link
            href="/perfil?redirect=/passport"
            className="px-3.5 py-2 rounded-xl bg-navy text-cream text-[11px] font-semibold shrink-0 hover:opacity-95 transition"
          >
            Entrar
          </Link>
        </div>
      )}

      {/* Tarjeta de Progreso Dual */}
      <div className="bg-navy text-cream rounded-2xl p-5 mb-6 shadow-sm">
        <div className="flex items-end justify-between mb-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.15em] text-cream/60">
              Estudios visitados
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
              {totalVisits} {totalVisits === 1 ? 'check-in' : 'check-ins'}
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
        <p className="text-center text-sm text-navy/50 py-12">Cargando historial...</p>
      ) : groupedStudios.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center border border-navy/5 shadow-sm">
          <BookOpen className="w-8 h-8 text-navy/25 mx-auto mb-3" />
          <p className="text-sm font-medium text-navy mb-1">
            Aún no tienes check-ins en tu Passport
          </p>
          <p className="text-xs text-navy/60 mb-5">
            {userId
              ? 'Cuando estés en un estudio, entra a su perfil y registra tu visita del día.'
              : 'Crea tu cuenta gratis para hacer check-in cuando visites tus estudios favoritos.'}
          </p>
          <Link
            href={userId ? '/' : '/perfil?redirect=/passport'}
            className="inline-block px-5 py-2.5 rounded-full bg-navy text-cream text-xs font-semibold"
          >
            {userId ? 'Explorar estudios' : 'Registrarse / Iniciar sesión'}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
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
                      <span>Última vez: {formatVisitDate(studio.lastVisited)}</span>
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
                    title="Ver historial de visitas"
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
                      Historial de visitas ({studio.visitCount})
                    </p>
                    {studio.visits.map((visit) => (
                      <div
                        key={visit.entryId}
                        className="flex items-center justify-between text-xs text-navy/75 bg-cream/50 px-3 py-1.5 rounded-lg"
                      >
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-navy/45" />
                          {formatVisitDate(visit.date)}
                        </span>
                        <button
                          onClick={() => removeSingleVisit(visit.entryId)}
                          className="text-navy/35 hover:text-coral transition p-1"
                          title="Eliminar este check-in"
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
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-navy/10">
        <div className="max-w-md mx-auto flex justify-around py-3 text-[11px] font-medium text-navy/50">
          <Link href="/" className="flex flex-col items-center gap-1">
            <Compass className="w-5 h-5" />
            {navCopy.explore}
          </Link>
          <Link href="/passport" className="flex flex-col items-center gap-1 text-navy">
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
