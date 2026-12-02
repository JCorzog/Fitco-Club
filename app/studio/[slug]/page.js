'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';
import {
  ArrowLeft,
  MapPin,
  Star,
  Flame,
  Clock,
  CalendarX,
  Dumbbell,
  Sparkles,
  PawPrint,
  ExternalLink,
  CheckCircle2,
  XCircle,
  MessageSquare,
  UserCheck,
  Send,
  BookOpen,
  Trophy,
  Mail,
  Lock,
  X,
  Gift,
} from 'lucide-react';

function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistanceLabel(distanceMeters) {
  if (distanceMeters >= 1000) {
    return `estás a ${(distanceMeters / 1000).toFixed(1)} km`;
  }
  return `estás a ${Math.round(distanceMeters)} m`;
}

function getCdmxTodayString() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getCdmxCurrentMonth() {
  return getCdmxTodayString().slice(0, 7); // Formato 'YYYY-MM'
}

function getFallbackImage(name = '', disciplines = [], classes = []) {
  const text = [name, ...(disciplines || []), ...(classes || [])]
    .join(' ')
    .toLowerCase();
  if (text.includes('pilates') || text.includes('barre')) {
    return 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1000&q=80';
  }
  if (text.includes('yoga')) {
    return 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1000&q=80';
  }
  if (text.includes('box')) {
    return 'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?auto=format&fit=crop&w=1000&q=80';
  }
  if (text.includes('cycling') || text.includes('spin')) {
    return 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1000&q=80';
  }
  if (text.includes('hiit') || text.includes('fuerza') || text.includes('hyrox')) {
    return 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1000&q=80';
  }
  return 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=1000&q=80';
}

function getAutoLogoUrl(websiteUrl) {
  if (!websiteUrl) return null;
  try {
    const url = new URL(
      websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`
    );
    return `https://www.google.com/s2/favicons?domain=${url.hostname}&sz=128`;
  } catch {
    return null;
  }
}

function StudioLogo({ studio }) {
  const [imgError, setImgError] = useState(false);
  const logoSrc = studio.logo_url || getAutoLogoUrl(studio.website_url);

  const initials = (studio.name || 'OZ')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (!logoSrc || imgError) {
    return (
      <div className="w-12 h-12 rounded-2xl bg-navy text-cream border-2 border-white/90 shadow-md flex items-center justify-center text-sm font-bold tracking-wider shrink-0">
        {initials}
      </div>
    );
  }

  return (
    <div className="w-12 h-12 rounded-2xl bg-white border-2 border-white shadow-md overflow-hidden flex items-center justify-center p-1.5 shrink-0">
      <img
        src={logoSrc}
        alt={`Logo ${studio.name}`}
        onError={() => setImgError(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export default function StudioDetail() {
  const { slug } = useParams();
  const [studio, setStudio] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [userRole, setUserRole] = useState('user');

  // Modal de registro / login para acciones de comunidad
  const [authPrompt, setAuthPrompt] = useState(null); // null | 'passport' | 'review'

  // Estado de Passport (bitácora por fecha) y Top 4
  const [visitCount, setVisitCount] = useState(0);
  const [monthVisits, setMonthVisits] = useState(0);
  const [visitedToday, setVisitedToday] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [inTop4, setInTop4] = useState(false);

  // Recompensas mensuales canjeadas en este estudio
  const [redeemedThresholds, setRedeemedThresholds] = useState([]);
  const [redeemingThreshold, setRedeemingThreshold] = useState(null);

  // Estado del formulario de reseña
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [authorName, setAuthorName] = useState('');
  const [coachName, setCoachName] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function refreshStudioPassport(uid, studioId) {
    if (!uid || !studioId) {
      setVisitCount(0);
      setMonthVisits(0);
      setVisitedToday(false);
      setRedeemedThresholds([]);
      return;
    }

    const { data: entries } = await supabase
      .from('passport_entries')
      .select('id, visited_date')
      .eq('user_id', uid)
      .eq('studio_id', studioId);

    const todayCdmx = getCdmxTodayString();
    const currentMonth = getCdmxCurrentMonth();

    if (entries) {
      setVisitCount(entries.length);
      setVisitedToday(entries.some((e) => e.visited_date === todayCdmx));
      setMonthVisits(
        entries.filter(
          (e) =>
            typeof e.visited_date === 'string' &&
            e.visited_date.startsWith(currentMonth)
        ).length
      );
    }

    const { data: redemptions } = await supabase
      .from('reward_redemptions')
      .select('checkin_threshold')
      .eq('user_id', uid)
      .eq('studio_id', studioId)
      .eq('reward_month', currentMonth);

    if (redemptions) {
      setRedeemedThresholds(redemptions.map((r) => Number(r.checkin_threshold)));
    }
  }

  async function loadData() {
    const { data: studioData } = await supabase
      .from('studios')
      .select('*')
      .eq('slug', slug)
      .single();

    if (studioData) {
      setStudio(studioData);

      let savedTop4 = JSON.parse(localStorage.getItem('fitco_top4') || '[]');

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        setUserId(session.user.id);
        const { data: profile } = await supabase
          .from('profiles')
          .select('top4, name, role')
          .eq('id', session.user.id)
          .single();

        if (profile) {
          setUserRole(profile.role || 'user');
          if (profile.name && !authorName) {
            setAuthorName(profile.name);
          }
          if (Array.isArray(profile.top4)) {
            savedTop4 = Array.from(
              new Set([...profile.top4, ...savedTop4])
            ).slice(0, 4);
            localStorage.setItem('fitco_top4', JSON.stringify(savedTop4));
          }
        }

        await refreshStudioPassport(session.user.id, studioData.id);
      } else {
        setUserId(null);
        setUserRole('user');
        setVisitCount(0);
        setMonthVisits(0);
        setVisitedToday(false);
        setRedeemedThresholds([]);
      }

      setInTop4(savedTop4.includes(studioData.id));

      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('*')
        .eq('studio_id', studioData.id)
        .order('created_at', { ascending: false });

      if (reviewsData) setReviews(reviewsData);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (slug) loadData();
  }, [slug]);

  async function insertDailyCheckIn() {
    if (!studio || !userId) return;

    const todayCdmx = getCdmxTodayString();
    const isDemoEntry = userRole === 'demo_user';

    const { error } = await supabase.from('passport_entries').insert({
      user_id: userId,
      studio_id: studio.id,
      visited_date: todayCdmx,
      is_demo: isDemoEntry,
    });

    setCheckingIn(false);

    if (error) {
      if (error.code === '23505') {
        setVisitedToday(true);
        alert('No se puede hacer check in más que 1 vez al día');
      } else {
        alert('No se pudo registrar el check-in: ' + error.message);
      }
      return;
    }

    await refreshStudioPassport(userId, studio.id);
    alert('Check in Realizado con Éxito');
  }

  async function handlePassportCheckIn() {
    if (!studio) return;

    if (!userId) {
      setAuthPrompt('passport');
      return;
    }

    if (visitedToday) {
      alert('No se puede hacer check in más que 1 vez al día');
      return;
    }

    // Si el estudio aún no tiene lat/lng cargados en Supabase, permite el check-in sin bloquear
    if (typeof studio.lat !== 'number' || typeof studio.lng !== 'number') {
      setCheckingIn(true);
      await insertDailyCheckIn();
      return;
    }

    if (!navigator.geolocation) {
      alert('Tu navegador no soporta geolocalización para validar el check-in.');
      return;
    }

    setCheckingIn(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const distance = getDistanceInMeters(
          position.coords.latitude,
          position.coords.longitude,
          studio.lat,
          studio.lng
        );

        if (distance > 200) {
          setCheckingIn(false);
          alert(
            `Debes estar cerca de ${studio.name} para hacer check-in (${formatDistanceLabel(
              distance
            )}).`
          );
          return;
        }

        await insertDailyCheckIn();
      },
      () => {
        setCheckingIn(false);
        alert(
          'Activa el permiso de ubicación en tu navegador para verificar que estás en el estudio.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleRedeemReward(tier) {
    if (!studio || !userId) {
      setAuthPrompt('passport');
      return;
    }

    const threshold = Number(tier.checkins);
    if (monthVisits < threshold || redeemedThresholds.includes(threshold)) return;

    setRedeemingThreshold(threshold);
    const currentMonth = getCdmxCurrentMonth();

    const { error } = await supabase.from('reward_redemptions').insert({
      user_id: userId,
      studio_id: studio.id,
      reward_month: currentMonth,
      checkin_threshold: threshold,
      reward_title: tier.reward,
    });

    setRedeemingThreshold(null);

    if (error) {
      if (error.code === '23505') {
        setRedeemedThresholds((prev) => [...prev, threshold]);
      } else {
        alert('No se pudo registrar el canje: ' + error.message);
      }
      return;
    }

    setRedeemedThresholds((prev) => [...prev, threshold]);
    alert(`¡Recompensa canjeada: ${tier.reward}! Muéstrala en recepción o barra.`);
  }

  async function toggleTop4() {
    if (!studio) return;
    const saved = JSON.parse(localStorage.getItem('fitco_top4') || '[]');
    let updated;

    if (saved.includes(studio.id)) {
      updated = saved.filter((id) => id !== studio.id);
      setInTop4(false);
    } else {
      if (saved.length >= 4) {
        alert(
          'Tu Top 4 ya está lleno. Quita un estudio en la pestaña Top 4 para agregar este.'
        );
        return;
      }
      updated = [...saved, studio.id];
      setInTop4(true);
    }

    localStorage.setItem('fitco_top4', JSON.stringify(updated));

    if (userId) {
      await supabase
        .from('profiles')
        .update({ top4: updated })
        .eq('id', userId);
    }
  }

  function handleOpenReviewForm() {
    if (!userId) {
      setAuthPrompt('review');
      return;
    }
    setShowForm(!showForm);
  }

  async function handleSubmitReview(e) {
    e.preventDefault();
    if (!comment.trim() || !studio) return;

    if (!userId) {
      setAuthPrompt('review');
      return;
    }

    const BAD_WORDS = [
      'puto', 'puta', 'pendejo', 'pendeja', 'verga', 'chingar', 'chingada',
      'cabron', 'cabrón', 'culero', 'culera', 'mierda', 'estupido', 'estúpido',
      'idiota', 'imbecil', 'imbécil', 'mamada', 'jodido', 'jodida', 'ojete',
      'zorra', 'perra', 'maricon', 'maricón', 'pinche',
    ];
    const fullText = `${authorName} ${coachName} ${comment}`.toLowerCase();
    const hasBadWord = BAD_WORDS.some((word) =>
      new RegExp(`\\b${word}\\b`, 'i').test(fullText)
    );
    if (hasBadWord) {
      alert('Por favor evita usar lenguaje ofensivo en tu reseña.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from('reviews').insert({
      studio_id: studio.id,
      user_id: userId,
      rating,
      author_name: authorName.trim() || 'Miembro Orza',
      coach_name: coachName.trim() || null,
      comment: comment.trim(),
    });

    setSubmitting(false);

    if (!error) {
      setCoachName('');
      setComment('');
      setRating(5);
      setShowForm(false);
      loadData();
    } else {
      alert('No se pudo guardar la reseña: ' + error.message);
    }
  }

  if (loading) {
    return (
      <main className="max-w-md mx-auto min-h-screen px-4 py-16 text-center text-sm text-navy/50">
        Cargando ficha del estudio...
      </main>
    );
  }

  if (!studio) {
    return (
      <main className="max-w-md mx-auto min-h-screen px-4 py-16 text-center">
        <p className="text-sm text-navy/60 mb-4">No encontramos este estudio.</p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-navy text-cream text-xs font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Volver a Explorar
        </Link>
      </main>
    );
  }

  const hasWellhub = studio.wellhub_tier && studio.wellhub_tier !== 'No';
  const hasTotalPass = studio.totalpass_tier && studio.totalpass_tier !== 'No';
  const hasFitpass = Boolean(studio.fitpass_accepted);

  const rewardTiers = Array.isArray(studio.monthly_rewards)
    ? [...studio.monthly_rewards].sort(
        (a, b) => Number(a.checkins) - Number(b.checkins)
      )
    : [];

  const nextTarget =
    rewardTiers.find((t) => monthVisits < Number(t.checkins)) ||
    rewardTiers[rewardTiers.length - 1];

  const progressMax = nextTarget ? Math.max(1, Number(nextTarget.checkins)) : 10;
  const rewardProgressPct = Math.min(
    100,
    Math.round((monthVisits / progressMax) * 100)
  );

  const claimMailto = `mailto:hola@orzaguide.com?subject=${encodeURIComponent(
    `Reclamar perfil: ${studio.name}`
  )}&body=${encodeURIComponent(
    `Hola equipo de Orza,\n\nSoy parte del equipo de ${studio.name} (${studio.zone}) y me gustaría reclamar nuestro perfil para actualizar el logo, fotos e información de membresías.\n\n¡Gracias!`
  )}`;

  const redirectUrl = `/perfil?redirect=${encodeURIComponent(`/studio/${slug}`)}`;

  const passportButtonLabel = checkingIn
    ? 'Validando ubicación...'
    : visitedToday
    ? `Hoy ✓ (${visitCount}×)`
    : visitCount > 0
    ? `Check-in (${visitCount}×)`
    : 'Check-in Passport';

  return (
    <main className="max-w-md mx-auto min-h-screen pb-16">
      {/* Portada Hero */}
      <div className="relative h-64 w-full bg-navy">
        <img
          src={
            studio.image_url ||
            getFallbackImage(studio.name, studio.disciplines, studio.classes)
          }
          alt={studio.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/30 to-navy/30" />

        {/* Botón Volver */}
        <Link
          href="/"
          className="absolute top-5 left-4 flex items-center gap-1.5 bg-cream/95 backdrop-blur text-navy px-3 py-1.5 rounded-full text-xs font-medium shadow-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Explorar
        </Link>

        {/* Rating y Exigencia */}
        <div className="absolute top-5 right-4 flex items-center gap-2">
          {studio.intensity_level && (
            <span className="flex items-center gap-1 bg-navy/80 backdrop-blur text-cream px-2.5 py-1 rounded-full text-xs font-medium">
              <Flame className="w-3.5 h-3.5 text-coral" />
              {studio.intensity_level}/5
            </span>
          )}
          <span className="flex items-center gap-1 bg-cream/95 backdrop-blur px-2.5 py-1 rounded-full text-xs font-bold text-navy shadow-sm">
            <Star className="w-3.5 h-3.5 fill-coral text-coral" />
            {studio.avg_rating > 0 ? studio.avg_rating : 'New'}
          </span>
        </div>

        {/* Logo y Título sobre la portada */}
        <div className="absolute bottom-4 left-4 right-4 flex items-end gap-3 text-cream">
          <StudioLogo studio={studio} />
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.18em] text-cream/80 flex items-center gap-1 mb-0.5 truncate">
              <MapPin className="w-3 h-3 shrink-0" /> {studio.zone}
              {studio.price_from ? ` · Desde $${studio.price_from} MXN` : ''}
            </p>
            <h1
              className="text-2xl font-semibold leading-tight truncate"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              {studio.name}
            </h1>
          </div>
        </div>
      </div>

      <div className="px-4 pt-5 space-y-5">
        {/* Acciones Rápidas: Passport Check-in y Top 4 */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={handlePassportCheckIn}
            disabled={checkingIn}
            className={`flex items-center justify-center gap-2 py-3 rounded-2xl text-xs font-semibold transition border disabled:opacity-60 ${
              visitedToday || visitCount > 0
                ? 'bg-navy text-cream border-navy'
                : 'bg-white text-navy border-navy/15 shadow-sm'
            }`}
          >
            {!userId && visitCount === 0 ? (
              <Lock className="w-3.5 h-3.5 text-navy/60" />
            ) : (
              <BookOpen className="w-4 h-4" />
            )}
            {passportButtonLabel}
          </button>

          <button
            onClick={toggleTop4}
            className={`flex items-center justify-center gap-2 py-3 rounded-2xl text-xs font-semibold transition border ${
              inTop4
                ? 'bg-coral text-white border-coral'
                : 'bg-white text-navy border-navy/15 shadow-sm'
            }`}
          >
            <Trophy className="w-4 h-4" />
            {inTop4 ? 'En tu Top 4 ★' : 'Agregar a Top 4'}
          </button>
        </div>

        {/* Recompensas Mensuales en este Estudio */}
        {rewardTiers.length > 0 && (
          <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-coral shrink-0" />
                <h2
                  className="text-lg font-semibold text-navy leading-none"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  Recompensas del mes
                </h2>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-cream text-navy">
                {userId ? `${monthVisits} check-ins este mes` : 'Meta mensual'}
              </span>
            </div>

            {userId && (
              <div>
                <div className="flex justify-between text-[11px] text-navy/65 mb-1">
                  <span>
                    Siguiente meta: {nextTarget?.checkins} check-ins (
                    {nextTarget?.reward})
                  </span>
                  <span className="font-semibold text-navy">
                    {monthVisits}/{nextTarget?.checkins}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-cream rounded-full overflow-hidden">
                  <div
                    className="h-full bg-coral rounded-full transition-all"
                    style={{ width: `${rewardProgressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              {rewardTiers.map((tier) => {
                const threshold = Number(tier.checkins);
                const unlocked = Boolean(userId) && monthVisits >= threshold;
                const alreadyRedeemed = redeemedThresholds.includes(threshold);

                return (
                  <div
                    key={threshold}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-cream/70"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-navy/55">
                        {threshold} check-ins al mes
                      </p>
                      <p className="text-xs font-semibold text-navy truncate">
                        {tier.reward}
                      </p>
                    </div>

                    {alreadyRedeemed ? (
                      <span className="text-[11px] font-semibold px-3 py-1.5 rounded-xl bg-navy/10 text-navy shrink-0">
                        Canjeado ✓
                      </span>
                    ) : unlocked ? (
                      <button
                        onClick={() => handleRedeemReward(tier)}
                        disabled={redeemingThreshold === threshold}
                        className="text-[11px] font-semibold px-3 py-1.5 rounded-xl bg-coral text-white hover:opacity-95 transition shrink-0 disabled:opacity-50"
                      >
                        {redeemingThreshold === threshold
                          ? 'Canjeando...'
                          : 'Canjear'}
                      </button>
                    ) : (
                      <span className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white text-navy/55 border border-navy/10 shrink-0">
                        {userId
                          ? `Faltan ${Math.max(0, threshold - monthVisits)}`
                          : 'Bloqueado'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Vibe / Estilo */}
        {studio.style_vibe && (
          <div className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm">
            <p className="text-[10px] uppercase tracking-[0.18em] text-navy/45 font-semibold mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-coral" /> El Vibe
            </p>
            <p className="text-sm text-navy/85 leading-relaxed">
              {studio.style_vibe}
            </p>
          </div>
        )}

        {/* Transparencia de Membresías */}
        <section className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm">
          <h2
            className="text-xl font-semibold text-navy mb-3"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            Membresías y reglas
          </h2>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-cream/70">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-navy">Wellhub</span>
                {hasWellhub ? (
                  <span className="flex items-center gap-1 text-navy font-semibold bg-navy/10 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3 text-navy" />{' '}
                    {studio.wellhub_tier}
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-navy/40">
                    <XCircle className="w-3 h-3" /> No incluido
                  </span>
                )}
              </div>
              {studio.wellhub_rules && (
                <p className="text-navy/70 leading-relaxed">
                  {studio.wellhub_rules}
                </p>
              )}
            </div>

            <div className="p-3 rounded-xl bg-cream/70">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-navy">TotalPass</span>
                {hasTotalPass ? (
                  <span className="flex items-center gap-1 text-navy font-semibold bg-sky/40 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3 text-navy" />{' '}
                    {studio.totalpass_tier}
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-navy/40">
                    <XCircle className="w-3 h-3" /> No incluido
                  </span>
                )}
              </div>
              {studio.totalpass_rules && (
                <p className="text-navy/70 leading-relaxed">
                  {studio.totalpass_rules}
                </p>
              )}
            </div>

            <div className="p-3 rounded-xl bg-cream/70">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-navy">Fitpass</span>
                {hasFitpass ? (
                  <span className="flex items-center gap-1 text-coral font-semibold bg-coral/15 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3 text-coral" />{' '}
                    {studio.fitpass_tier || 'Incluido'}
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-navy/40">
                    <XCircle className="w-3 h-3" /> No incluido
                  </span>
                )}
              </div>
              {studio.fitpass_rules && (
                <p className="text-navy/70 leading-relaxed">
                  {studio.fitpass_rules}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-navy/10 space-y-2 text-xs text-navy/75">
            {studio.booking_window && (
              <p className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-navy/50 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-navy">Reserva:</strong>{' '}
                  {studio.booking_window}
                </span>
              </p>
            )}
            {studio.cancellation_policy && (
              <p className="flex items-start gap-2">
                <CalendarX className="w-4 h-4 text-coral shrink-0 mt-0.5" />
                <span>
                  <strong className="text-navy">Cancelación:</strong>{' '}
                  {studio.cancellation_policy}
                </span>
              </p>
            )}
          </div>
        </section>

        {/* Clases y Disciplinas */}
        <section className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm">
          <h2
            className="text-xl font-semibold text-navy mb-3"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            Clases disponibles
          </h2>
          <div className="flex flex-wrap gap-2">
            {(studio.classes && studio.classes.length > 0
              ? studio.classes
              : studio.disciplines || []
            ).map((item) => (
              <span
                key={item}
                className="text-xs px-3 py-1.5 rounded-xl bg-cream text-navy font-medium"
              >
                {item}
              </span>
            ))}
          </div>
        </section>

        {/* Logística, Equipo y Amenities */}
        <section className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm space-y-4">
          <h2
            className="text-xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            Logística y amenities
          </h2>

          <div className="flex items-start gap-2.5 text-xs text-navy/80 bg-cream/70 p-3 rounded-xl">
            <Dumbbell className="w-4 h-4 text-navy shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-navy mb-0.5">
                {studio.equipment_required
                  ? 'Requiere equipo especial'
                  : 'Sin equipo especial'}
              </p>
              <p className="text-navy/70">{studio.equipment_details}</p>
            </div>
          </div>

          {studio.amenities && studio.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {studio.amenities.map((a) => (
                <span
                  key={a}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-navy/5 text-navy font-medium"
                >
                  {a}
                </span>
              ))}
              {studio.pet_friendly && (
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-coral/15 text-coral font-medium flex items-center gap-1">
                  <PawPrint className="w-3 h-3" /> Pet Friendly
                </span>
              )}
            </div>
          )}

          {studio.website_url && (
            <a
              href={studio.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-navy text-cream text-xs font-semibold"
            >
              Visitar sitio oficial <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </section>

        {/* Reseñas y Coaches */}
        <section className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2
                className="text-xl font-semibold text-navy leading-none"
                style={{ fontFamily: 'var(--font-serif), serif' }}
              >
                Reseñas y coaches
              </h2>
              <p className="text-[11px] text-navy/50 mt-1">
                {reviews.length} {reviews.length === 1 ? 'reseña' : 'reseñas'}
              </p>
            </div>
            <button
              onClick={handleOpenReviewForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-navy text-cream text-xs font-medium"
            >
              {!userId && <Lock className="w-3 h-3" />}
              {showForm ? 'Cancelar' : '+ Escribir reseña'}
            </button>
          </div>

          {/* Formulario para nueva reseña */}
          {showForm && userId && (
            <form
              onSubmit={handleSubmitReview}
              className="bg-cream/80 rounded-2xl p-4 mb-4 space-y-3 border border-navy/10"
            >
              <div>
                <p className="text-[11px] font-semibold text-navy/70 mb-1.5">
                  Calificación
                </p>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`w-6 h-6 transition ${
                          star <= rating
                            ? 'fill-coral text-coral'
                            : 'text-navy/20'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Tu nombre o apodo"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-white border border-navy/10 text-xs focus:outline-none focus:border-navy"
                />
                <input
                  type="text"
                  placeholder="Coach (opcional)"
                  value={coachName}
                  onChange={(e) => setCoachName(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-white border border-navy/10 text-xs focus:outline-none focus:border-navy"
                />
              </div>

              <textarea
                rows={3}
                required
                placeholder="¿Qué tal la clase, la música, las instalaciones o el coach?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-navy/10 text-xs focus:outline-none focus:border-navy resize-none"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-coral text-white text-xs font-semibold disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Publicando...' : 'Publicar reseña'}
              </button>
            </form>
          )}

          {/* Lista de reseñas */}
          {reviews.length === 0 ? (
            <div className="text-center py-6 bg-cream/50 rounded-xl">
              <MessageSquare className="w-6 h-6 text-navy/30 mx-auto mb-2" />
              <p className="text-xs text-navy/60">
                Sé el primero en reseñar este estudio.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-3.5 rounded-xl bg-cream/60 border border-navy/5 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-navy">
                      {rev.author_name || 'Miembro Orza'}
                    </span>
                    <span className="flex items-center gap-1 text-xs font-bold text-navy">
                      <Star className="w-3 h-3 fill-coral text-coral" />
                      {rev.rating}
                    </span>
                  </div>
                  {rev.coach_name && (
                    <p className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-navy/5 text-navy">
                      <UserCheck className="w-3 h-3 text-coral" />
                      Coach: {rev.coach_name}
                    </p>
                  )}
                  <p className="text-xs text-navy/80 leading-relaxed">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Reclamar Perfil (Para dueños de estudios) */}
        <section className="bg-cream/80 rounded-2xl p-4 border border-navy/10 text-center space-y-2">
          <p className="text-xs font-semibold text-navy">
            ¿Eres dueño o parte del equipo de {studio.name}?
          </p>
          <p className="text-[11px] text-navy/65 leading-relaxed">
            Reclama tu perfil para subir tu logo oficial, fotos del estudio y mantener tus reglas de membresía al día.
          </p>
          <a
            href={claimMailto}
            className="inline-flex items-center justify-center gap-1.5 mt-1 px-4 py-2 rounded-full bg-white border border-navy/15 text-navy text-xs font-semibold hover:bg-navy hover:text-cream transition shadow-xs"
          >
            <Mail className="w-3.5 h-3.5" />
            Reclamar perfil
          </a>
        </section>
      </div>

      {/* Modal de Registro / Inicio de Sesión para Passport o Reseñas */}
      {authPrompt && (
        <div className="fixed inset-0 z-50 bg-navy/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="bg-cream w-full max-w-sm rounded-3xl p-6 shadow-xl border border-navy/10">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-navy/10 text-navy flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <button
                onClick={() => setAuthPrompt(null)}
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
              {authPrompt === 'passport'
                ? 'Inicia sesión para hacer check-in'
                : 'Solo la comunidad de Orza puede reseñar'}
            </h2>
            <p className="text-xs text-navy/70 mt-2 leading-relaxed">
              {authPrompt === 'passport'
                ? `Crea tu cuenta gratis o inicia sesión para registrar tus visitas a ${studio.name} y llevar tu historial en el Passport.`
                : `Crea tu cuenta gratis o inicia sesión para compartir tu reseña sobre ${studio.name} y ayudar a la comunidad.`}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                href={redirectUrl}
                className="w-full py-3 px-4 rounded-xl bg-navy text-cream text-xs font-semibold text-center hover:opacity-95 transition"
              >
                Registrarse / Iniciar sesión
              </Link>
              <button
                onClick={() => setAuthPrompt(null)}
                className="w-full py-2.5 px-4 rounded-xl bg-white border border-navy/15 text-navy text-xs font-medium hover:bg-navy/5 transition"
              >
                Seguir explorando
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
