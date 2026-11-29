'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import {
  Compass,
  BookOpen,
  Trophy,
  User,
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

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawNotchedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w, y, r, Math.PI, Math.PI * 0.5, true);
  ctx.lineTo(x + w, y + h - r);
  ctx.arc(x + w, y + h, r, Math.PI * 1.5, Math.PI, true);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x, y + h, r, 0, Math.PI * 1.5, true);
  ctx.lineTo(x, y + r);
  ctx.arc(x, y, r, Math.PI * 0.5, 0, true);
  ctx.closePath();
}

function fitText(ctx, text, maxWidth, initialSize, fontTemplate) {
  let size = initialSize;
  ctx.font = fontTemplate.replace('{size}', size);
  while (ctx.measureText(text).width > maxWidth && size > 15) {
    size -= 1;
    ctx.font = fontTemplate.replace('{size}', size);
  }
  return size;
}

async function generateTop4StoryBlob(studios) {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Fondo alabastro
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, width, height);

  // 2. Marco exterior fino
  ctx.strokeStyle = '#102132';
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  // 3. Encabezado
  ctx.fillStyle = '#102132';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '600 58px Georgia, "Times New Roman", serif';
  ctx.fillText('ORZA', width / 2, 165);

  ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(16, 33, 50, 0.78)';
  ctx.fillText('T H E   F I T N E S S   G U I D E', width / 2, 215);

  // 4. Líneas laterales + Logo de Orza
  const dividerY = 335;
  ctx.strokeStyle = 'rgba(16, 33, 50, 0.25)';
  ctx.lineWidth = 2;

  const orzaLogoImg = await loadImage('/orza-logo.png');
  if (orzaLogoImg) {
    ctx.beginPath();
    ctx.moveTo(130, dividerY);
    ctx.lineTo(width / 2 - 115, dividerY);
    ctx.moveTo(width / 2 + 115, dividerY);
    ctx.lineTo(width - 130, dividerY);
    ctx.stroke();

    const logoSize = 165;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(
      orzaLogoImg,
      width / 2 - logoSize / 2,
      dividerY - logoSize / 2,
      logoSize,
      logoSize
    );
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.moveTo(130, dividerY);
    ctx.lineTo(width - 130, dividerY);
    ctx.stroke();
  }

  // 5. Título principal
  ctx.fillStyle = '#102132';
  ctx.font = 'italic 62px Georgia, "Times New Roman", serif';
  ctx.fillText('MI TOP 4 ESTUDIOS', width / 2, 480);

  // 6. Marco editorial interior
  const boxX = 120;
  const boxY = 555;
  const boxW = width - 240;
  const boxH = 875;

  ctx.strokeStyle = '#102132';
  ctx.lineWidth = 2.5;
  drawNotchedRect(ctx, boxX, boxY, boxW, boxH, 28);
  ctx.stroke();

  // 7. Filas de los 4 estudios
  const numberColors = ['#D46A56', '#102132', '#5B7083', '#6E8294'];
  const rowHeight = boxH / 4;

  for (let i = 0; i < 4; i++) {
    const studio = studios[i];
    const rowTop = boxY + i * rowHeight;
    const centerY = rowTop + rowHeight / 2;

    if (i > 0) {
      ctx.strokeStyle = 'rgba(16, 33, 50, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(boxX + 45, rowTop);
      ctx.lineTo(boxX + boxW - 45, rowTop);
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = numberColors[i];
    ctx.font = 'italic 600 92px Georgia, "Times New Roman", serif';
    ctx.fillText(`0${i + 1}`, boxX + 55, centerY + 4);

    const textX = boxX + 215;
    const maxTextW = boxW - 275;

    if (studio) {
      const nameUpper = (studio.name || '').toUpperCase();
      ctx.fillStyle = '#102132';
      fitText(
        ctx,
        nameUpper,
        maxTextW,
        44,
        '700 {size}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
      );
      ctx.fillText(nameUpper, textX, centerY - 22);

      const discipline =
        Array.isArray(studio.disciplines) && studio.disciplines.length > 0
          ? studio.disciplines.slice(0, 2).join(' & ')
          : 'Boutique Studio';
      const subtitle = [studio.zone, discipline].filter(Boolean).join(' · ');

      ctx.fillStyle = 'rgba(16, 33, 50, 0.78)';
      fitText(ctx, subtitle, maxTextW, 30, 'italic {size}px Georgia, "Times New Roman", serif');
      ctx.fillText(subtitle, textX, centerY + 30);
    } else {
      ctx.fillStyle = 'rgba(16, 33, 50, 0.3)';
      ctx.font = 'italic 34px Georgia, "Times New Roman", serif';
      ctx.fillText('Por descubrir...', textX, centerY);
    }
  }

  // 8. Pie de tarjeta (zona segura para Stories)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#102132';
  ctx.font = '500 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('DESCUBRE Y SACA TU PASAPORTE EN', width / 2, 1545);

  ctx.font = '700 52px Georgia, "Times New Roman", serif';
  ctx.fillText('orzaguide.com', width / 2, 1620);

  ctx.font = '500 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(16, 33, 50, 0.85)';
  ctx.fillText('THE FITNESS GUIDE · CDMX', width / 2, 1682);

  ctx.font = '400 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(16, 33, 50, 0.72)';
  ctx.fillText('Comparte tu top y etiquétanos ✦', width / 2, 1755);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
  });
}

export default function Top4Page() {
  const [studios, setStudios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  async function loadTop4() {
    setLoading(true);
    let saved = JSON.parse(localStorage.getItem('fitco_top4') || '[]');

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user) {
      setUserId(session.user.id);
      const { data: profile } = await supabase
        .from('profiles')
        .select('top4')
        .eq('id', session.user.id)
        .single();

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
    }

    if (saved.length === 0) {
      setStudios([]);
      setLoading(false);
      return;
    }

    const { data } = await supabase.from('studios').select('*').in('id', saved);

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
    const saved = JSON.parse(localStorage.getItem('fitco_top4') || '[]');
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
      const blob = await generateTop4StoryBlob(studios);
      if (!blob) return;

      const file = new File([blob], 'mi-top4-orza.png', {
        type: 'image/png',
      });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Mi Top 4 en Orza',
          text: 'Mi Top 4 de estudios en CDMX · Orza — The Fitness Guide',
        });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'mi-top4-orza.png';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      }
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
    <main className="max-w-md mx-auto min-h-screen px-4 pt-6 pb-24">
      {/* Header */}
      <header className="mb-6">
        <p className="text-[10px] uppercase tracking-[0.2em] text-navy/50 mb-1">
          Curated Favorites
        </p>
        <h1
          className="text-3xl font-semibold text-navy leading-none"
          style={{ fontFamily: 'var(--font-serif), serif' }}
        >
          Tu Top 4
        </h1>
        <p className="text-xs text-navy/60 mt-2">
          Tus 4 estudios favoritos de CDMX, siempre a la mano.
        </p>
      </header>

      {/* Grid 2x2 estilo Letterboxd */}
      {loading ? (
        <p className="text-center text-sm text-navy/50 py-12">Cargando favoritos...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3.5">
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
                      Lugar #{idx + 1}
                    </span>
                    <span className="text-[11px] text-navy/45 mt-0.5">
                      Elegir estudio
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
                    title="Quitar del Top 4"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Botón Compartir en Stories */}
          {studios.length > 0 && (
            <div className="mt-6">
              <button
                onClick={handleShareStory}
                disabled={sharing}
                className="w-full py-3.5 px-4 rounded-xl bg-navy text-cream text-sm font-medium flex items-center justify-center gap-2 shadow-sm hover:opacity-95 active:scale-[0.99] transition disabled:opacity-60"
              >
                {sharing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generando tarjeta...
                  </>
                ) : (
                  <>
                    {!userId ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                    Compartir en Stories ✦
                  </>
                )}
              </button>
              <p className="text-[11px] text-center text-navy/50 mt-2">
                {userId
                  ? 'Formato vertical 9:16 listo para Instagram Stories'
                  : 'Crea tu cuenta o inicia sesión para compartir tu tarjeta en Stories'}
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
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h2
              className="text-2xl font-semibold text-navy leading-tight"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              Regístrate para compartir tu Top 4
            </h2>
            <p className="text-xs text-navy/70 mt-2 leading-relaxed">
              Crea tu cuenta gratis o inicia sesión para generar tu tarjeta de
              Instagram Stories y guardar tu Top 4 y Pasaporte en todos tus
              dispositivos. Tu selección actual ya está guardada.
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                href="/perfil?redirect=/top4"
                className="w-full py-3 px-4 rounded-xl bg-navy text-cream text-xs font-semibold text-center hover:opacity-95 transition"
              >
                Registrarse / Iniciar sesión
              </Link>
              <button
                onClick={() => setShowAuthModal(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-white border border-navy/15 text-navy text-xs font-medium hover:bg-navy/5 transition"
              >
                Seguir editando mi Top 4
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barra de Navegación Móvil */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-navy/10">
        <div className="max-w-md mx-auto flex justify-around py-3 text-[11px] font-medium text-navy/50">
          <Link href="/" className="flex flex-col items-center gap-1">
            <Compass className="w-5 h-5" />
            Explorar
          </Link>
          <Link href="/passport" className="flex flex-col items-center gap-1">
            <BookOpen className="w-5 h-5" />
            Passport
          </Link>
          <Link href="/top4" className="flex flex-col items-center gap-1 text-navy">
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
