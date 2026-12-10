'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { canSeeDemoStudios } from '../../lib/monetization';
import { readLocalStorageArray } from '../../lib/security';
import { useOrzaLang, UI_COPY } from '../../lib/i18n';
import OrzaBrandLink from '../../components/OrzaBrandLink';
import LangToggle from '../../components/LangToggle';
import BottomNav from '../../components/BottomNav';
import {
  generateTop4StoryBlob as generateEditorialTop4Blob,
  shareOrDownloadStoryBlob,
} from '../../lib/storyCard';
import {
  Plus,
  X,
  MapPin,
  Share2,
  Loader2,
  Lock,
} from 'lucide-react';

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

export default function Top4Page() {
  const { lang } = useOrzaLang();
  const t = UI_COPY[lang]?.top4 || UI_COPY.es.top4;

  const [studios, setStudios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [userName, setUserName] = useState('');
  const [sharing, setSharing] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  async function loadTop4() {
    setLoading(true);
    let saved = readLocalStorageArray('fitco_top4');

    const {
      data: { session },
    } = await supabase.auth.getSession();

    let profile = null;

    if (session?.user) {
      setUserId(session.user.id);
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id, email, role, top4, name')
        .eq('id', session.user.id)
        .single();

      profile = profileData || null;

      if (profile?.name) {
        setUserName(profile.name);
      }

      if (profile && Array.isArray(profile.top4)) {
        const merged = Array.from(new Set([...profile.top4, ...saved])).slice(0, 4);
        saved = merged;
        localStorage.setItem('fitco_top4', JSON.stringify(saved));

        if (JSON.stringify(merged) !== JSON.stringify(profile.top4)) {
          await supabase
            .from('profiles')
            .update({ top4: merged })
            .eq('id', session.user.id);
        }
      }
    } else {
      setUserId(null);
      setUserName('');
    }

    if (saved.length === 0) {
      setStudios([]);
      setLoading(false);
      return;
    }

    const allowDemo = canSeeDemoStudios(session?.user, profile);

    let studiosQuery = supabase.from('studios').select('*').in('id', saved);
    if (!allowDemo) {
      studiosQuery = studiosQuery.or('is_demo.is.null,is_demo.eq.false');
    }

    const { data } = await studiosQuery;

    if (data) {
      const ordered = saved
        .map((id) => data.find((s) => s.id === id))
        .filter(Boolean);
      setStudios(ordered);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadTop4();
  }, []);

  async function removeFromTop4(id) {
    const saved = readLocalStorageArray('fitco_top4');
    const updated = saved.filter((item) => item !== id);

    localStorage.setItem('fitco_top4', JSON.stringify(updated));
    setStudios((prev) => prev.filter((s) => s.id !== id));

    if (userId) {
      await supabase.from('profiles').update({ top4: updated }).eq('id', userId);
    }
  }

  async function handleShareStory() {
    if (studios.length === 0 || sharing) return;

    if (!userId) {
      setShowAuthModal(true);
      return;
    }

    setSharing(true);
    try {
      const blob = await generateEditorialTop4Blob({ userName, studios });
      await shareOrDownloadStoryBlob(
        blob,
        'mi-top4-orza.png',
        t.shareTitle,
        t.shareText
      );
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('Error al generar tarjeta:', err);
      }
    } finally {
      setSharing(false);
    }
  }

  const slots = [0, 1, 2, 3];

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
        <p className="text-xs md:text-sm text-navy/60 mt-2">
          {t.subtitle}
        </p>
      </header>

      {/* Grid 2x2 en móvil / 4 columnas estilo Letterboxd en escritorio */}
      {loading ? (
        <p className="text-center text-sm text-navy/50 py-12">{t.loading}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 md:gap-5">
            {slots.map((idx) => {
              const studio = studios[idx];
              if (!studio) {
                return (
                  <Link
                    key={idx}
                    href="/"
                    className="aspect-[3/4] rounded-2xl border-2 border-dashed border-navy/15 bg-white/60 flex flex-col items-center justify-center p-4 text-center hover:border-navy/35 transition"
                  >
                    <div className="w-9 h-9 rounded-full bg-navy/5 flex items-center justify-center text-navy/50 mb-2">
                      <Plus className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-navy/70">
                      {t.slotLabel.replace('{num}', String(idx + 1))}
                    </span>
                    <span className="text-[11px] text-navy/45 mt-0.5">
                      {t.chooseStudio}
                    </span>
                  </Link>
                );
              }

              return (
                <div
                  key={studio.id}
                  className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-navy shadow-sm group"
                >
                  <Link href={`/studio/${studio.slug}`} className="block w-full h-full">
                    <img
                      src={
                        studio.image_url ||
                        getFallbackImage(studio.name, studio.disciplines, studio.classes)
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
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/25 to-transparent" />

                    <span className="absolute top-2.5 left-2.5 w-6 h-6 rounded-full bg-cream/95 text-navy text-xs font-bold flex items-center justify-center shadow-sm">
                      {idx + 1}
                    </span>

                    <div className="absolute bottom-3 left-3 right-3 text-cream">
                      <h2 className="font-semibold text-sm leading-snug line-clamp-2">
                        {studio.name}
                      </h2>
                      <p className="text-[10px] text-cream/75 flex items-center gap-1 mt-1 truncate">
                        <MapPin className="w-2.5 h-2.5 shrink-0" /> {studio.zone}
                      </p>
                    </div>
                  </Link>

                  <button
                    onClick={() => removeFromTop4(studio.id)}
                    className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-navy/75 text-cream flex items-center justify-center hover:bg-coral transition"
                    title={t.removeTitle}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Botón Compartir en Stories */}
          {studios.length > 0 && (
            <div className="mt-6 md:mt-8 max-w-md mx-auto">
              <button
                onClick={handleShareStory}
                disabled={sharing}
                className="w-full py-3.5 px-4 rounded-xl bg-navy text-cream text-sm font-medium flex items-center justify-center gap-2 shadow-sm hover:opacity-95 active:scale-[0.99] transition disabled:opacity-60"
              >
                {sharing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t.generatingCard}
                  </>
                ) : (
                  <>
                    {!userId ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                    {t.shareStories}
                  </>
                )}
              </button>
              <p className="text-[11px] text-center text-navy/50 mt-2">
                {userId ? t.shareHintLoggedIn : t.shareHintGuest}
              </p>
            </div>
          )}
        </>
      )}

      {/* Modal de Registro / Inicio de Sesión */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-navy/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="bg-cream w-full max-w-sm rounded-3xl p-6 shadow-xl border border-navy/10">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-navy/10 text-navy flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <button
                onClick={() => setShowAuthModal(false)}
                className="p-1.5 rounded-full bg-navy/5 text-navy hover:bg-navy/10 transition"
                aria-label={t.modalCloseAria}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h2
              className="text-2xl font-semibold text-navy leading-tight"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              {t.modalTitle}
            </h2>
            <p className="text-xs text-navy/70 mt-2 leading-relaxed">
              {t.modalBody}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                href="/perfil?redirect=/top4"
                className="w-full py-3 px-4 rounded-xl bg-navy text-cream text-xs font-semibold text-center hover:opacity-95 transition"
              >
                {t.modalPrimaryBtn}
              </Link>
              <button
                onClick={() => setShowAuthModal(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-white border border-navy/15 text-navy text-xs font-medium hover:bg-navy/5 transition"
              >
                {t.modalSecondaryBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barra de Navegación Móvil */}
      <BottomNav />
    </main>
  );
}
