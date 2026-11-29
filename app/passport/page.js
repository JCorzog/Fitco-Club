'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import {
  Compass,
  BookOpen,
  Trophy,
  User,
  MapPin,
  CheckCircle2,
  Trash2,
  Lock,
} from 'lucide-react';

export default function PassportPage() {
  const [studios, setStudios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);

  async function loadPassport() {
    setLoading(true);
    let saved = JSON.parse(localStorage.getItem('fitco_passport') || '[]');

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user) {
      setUserId(session.user.id);
      const { data: profile } = await supabase
        .from('profiles')
        .select('passport')
        .eq('id', session.user.id)
        .single();

      if (profile && Array.isArray(profile.passport)) {
        const merged = Array.from(new Set([...profile.passport, ...saved]));
        saved = merged;
        localStorage.setItem('fitco_passport', JSON.stringify(saved));

        if (merged.length !== profile.passport.length) {
          await supabase
            .from('profiles')
            .update({ passport: merged })
            .eq('id', session.user.id);
        }
      }
    } else {
      setUserId(null);
    }

    if (saved.length === 0) {
      setStudios([]);
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from('studios')
      .select('id, name, slug, zone, disciplines')
      .in('id', saved);

    if (data) setStudios(data);
    setLoading(false);
  }

  useEffect(() => {
    loadPassport();
  }, []);

  async function removeStamp(id) {
    const saved = JSON.parse(localStorage.getItem('fitco_passport') || '[]');
    const updated = saved.filter((item) => item !== id);

    localStorage.setItem('fitco_passport', JSON.stringify(updated));
    setStudios((prev) => prev.filter((s) => s.id !== id));

    if (userId) {
      await supabase
        .from('profiles')
        .update({ passport: updated })
        .eq('id', userId);
    }
  }

  const progress = Math.min(100, Math.round((studios.length / 208) * 100));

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
                Inicia sesión o crea tu cuenta gratis para sellar estudios y guardar tu progreso.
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

      {/* Tarjeta de Progreso */}
      <div className="bg-navy text-cream rounded-2xl p-5 mb-6 shadow-sm">
        <div className="flex items-end justify-between mb-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.15em] text-cream/60">
              Estudios sellados
            </p>
            <p className="text-3xl font-bold mt-0.5">
              {studios.length}{' '}
              <span className="text-sm font-normal text-cream/60">/ 208</span>
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-cream/15">
            {progress}% CDMX
          </span>
        </div>
        <div className="w-full h-2 bg-cream/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-coral rounded-full transition-all"
            style={{ width: `${Math.max(progress, studios.length > 0 ? 4 : 0)}%` }}
          />
        </div>
      </div>

      {/* Lista de Sellos */}
      {loading ? (
        <p className="text-center text-sm text-navy/50 py-12">Cargando sellos...</p>
      ) : studios.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center border border-navy/5 shadow-sm">
          <BookOpen className="w-8 h-8 text-navy/25 mx-auto mb-3" />
          <p className="text-sm font-medium text-navy mb-1">
            Aún no tienes sellos en tu Passport
          </p>
          <p className="text-xs text-navy/60 mb-5">
            {userId
              ? 'Entra a cualquier estudio que ya hayas visitado y toca "Sellar Passport".'
              : 'Crea tu cuenta gratis y entra a cualquier estudio que hayas visitado para sellarlo.'}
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
          {studios.map((studio) => (
            <div
              key={studio.id}
              className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm flex items-center justify-between gap-3"
            >
              <Link href={`/studio/${studio.slug}`} className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-coral text-[11px] font-semibold mb-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Visitado
                </div>
                <h2 className="font-semibold text-sm text-navy truncate">
                  {studio.name}
                </h2>
                <p className="text-xs text-navy/55 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 shrink-0" /> {studio.zone}
                </p>
              </Link>
              <button
                onClick={() => removeStamp(studio.id)}
                className="p-2 rounded-full text-navy/35 hover:text-coral hover:bg-coral/10 transition"
                title="Quitar sello"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Barra de Navegación Móvil */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-navy/10">
        <div className="max-w-md mx-auto flex justify-around py-3 text-[11px] font-medium text-navy/50">
          <Link href="/" className="flex flex-col items-center gap-1">
            <Compass className="w-5 h-5" />
            Explorar
          </Link>
          <Link href="/passport" className="flex flex-col items-center gap-1 text-navy">
            <BookOpen className="w-5 h-5" />
            Passport
          </Link>
          <Link href="/top4" className="flex flex-col items-center gap-1">
            <Trophy className="w-5 h-5" />
            Top 4
          </Link>
          <Link href="/perfil" className="flex flex-col items-center gap-1">
            <User className="w-5 h-5" />
            Perfil
          </Link>
        </div>
      </nav>
    </main>
  );
}
