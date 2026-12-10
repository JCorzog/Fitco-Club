'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';
import { useOrzaLang, UI_COPY } from '../../../lib/i18n';
import { SITE_EMAILS } from '../../../lib/constants';
import { readLocalStorageArray } from '../../../lib/security';
import { getCurrentPositionSafe } from '../../../lib/native';
import StudioLogo from '../../../components/StudioLogo';
import LangToggle from '../../../components/LangToggle';
import BottomNav from '../../../components/BottomNav';
import {
  PLAN_TIERS,
  canSeeDemoStudios,
  isOrzaDemoStudio,
  getCdmxWeekStart,
  getLastMinuteSpotsInfo,
  isClaimExpired,
  buildLastMinuteExpiresAtIso,
  evaluateUserLastMinuteEligibility,
  normalizeLastMinuteTerms,
  formatExpirationCountdown,
  getEffectivePlanTier,
  formatDropinPrice,
  normalizeExternalUrl,
  normalizeInstagramHandle,
  normalizeVibesList,
  checkUserMembershipMatch,
} from '../../../lib/monetization';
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
  Award,
  BadgeCheck,
  Ticket,
  Copy,
  Check,
  Tag,
  Instagram,
  AlertCircle,
  Zap,
  Newspaper,
  Music,
  Users,
  Flag,
} from 'lucide-react';

const REVIEW_VIBE_TAGS = [
  { value: 'Buena música', labelEs: 'Buena música', labelEn: 'Great music' },
  { value: 'Alta exigencia', labelEs: 'Alta exigencia', labelEn: 'High intensity' },
  { value: 'Técnica top', labelEs: 'Técnica top', labelEn: 'Top technique' },
  { value: 'Buen ambiente', labelEs: 'Buen ambiente', labelEn: 'Great vibe' },
  { value: 'Retador', labelEs: 'Retador', labelEn: 'Challenging' },
  { value: 'Ideal principiantes', labelEs: 'Ideal principiantes', labelEn: 'Beginner friendly' },
];

function getVibeTagLabel(tag, lang) {
  const found = REVIEW_VIBE_TAGS.find((t) => t.value === tag);
  if (!found) return tag;
  return lang === 'en' ? found.labelEn : found.labelEs;
}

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

function buildGoogleMapsUrl(studio) {
  if (!studio) return null;
  const name = String(studio.name || '').trim();
  const address = String(studio.address || '').trim();
  const zone = String(studio.zone || '').trim();
  const isMetepec = zone.toLowerCase().includes('metepec');
  const city = isMetepec ? 'Metepec, Estado de México' : 'CDMX, México';
  const zonePart = isMetepec && zone.toLowerCase() === 'metepec' ? '' : zone;

  const parts = [name, address, zonePart, city].filter(Boolean);
  if (parts.length === 0) return null;

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    parts.join(', ')
  )}`;
}

function formatDistanceLabel(distanceMeters, studioCopy) {
  if (distanceMeters >= 1000) {
    return studioCopy.distanceKm.replace(
      '{km}',
      (distanceMeters / 1000).toFixed(1)
    );
  }
  return studioCopy.distanceM.replace('{m}', String(Math.round(distanceMeters)));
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

function CoachAvatar({ coach }) {
  const [imgError, setImgError] = useState(false);
  const initials = (coach.name || 'CO')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (!coach.avatar_url || imgError) {
    return (
      <div className="w-10 h-10 rounded-full bg-navy text-cream flex items-center justify-center text-xs font-bold shrink-0">
        {initials}
      </div>
    );
  }

  return (
    <img
      src={coach.avatar_url}
      alt={coach.name}
      onError={() => setImgError(true)}
      className="w-10 h-10 rounded-full object-cover border border-navy/10 shrink-0"
    />
  );
}

export default function StudioDetail() {
  const { slug } = useParams();
  const { lang } = useOrzaLang();
  const studioCopy = UI_COPY[lang]?.studio || UI_COPY.es.studio;
  const [studio, setStudio] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [coaches, setCoaches] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [studioSpotNews, setStudioSpotNews] = useState([]);
  const [userClaims, setUserClaims] = useState([]);
  const [userAllLastMinuteClaims, setUserAllLastMinuteClaims] = useState([]);
  const [lastMinuteWeeklyClaims, setLastMinuteWeeklyClaims] = useState([]);
  const [allowDemoStudios, setAllowDemoStudios] = useState(false);
  const [nowTick, setNowTick] = useState(() => new Date());
  const [loading, setLoading] = useState(true);

  // Usuario y preferencias de membresía
  const [userId, setUserId] = useState(null);
  const [userRole, setUserRole] = useState('user');
  const [userMembership, setUserMembership] = useState(null);
  const [userMembershipTier, setUserMembershipTier] = useState(null);

  // Modal de registro / login para acciones de comunidad
  const [authPrompt, setAuthPrompt] = useState(null); // null | 'passport' | 'review' | 'promo' | 'report'

  // Estado de reporte de reseñas (Apple 1.2 UGC)
  const [reportingReview, setReportingReview] = useState(null);
  const [reportReason, setReportReason] = useState('Spam');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [reportError, setReportError] = useState('');
  const [reportedReviewIds, setReportedReviewIds] = useState({});

  // Estado de Passport (bitácora por fecha) y Top 4
  const [visitCount, setVisitCount] = useState(0);
  const [monthVisits, setMonthVisits] = useState(0);
  const [visitedToday, setVisitedToday] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [inTop4, setInTop4] = useState(false);

  // Recompensas mensuales canjeadas en este estudio
  const [redeemedThresholds, setRedeemedThresholds] = useState([]);
  const [redeemingThreshold, setRedeemingThreshold] = useState(null);

  // Reclamo de promociones / cupones
  const [claimingPromoId, setClaimingPromoId] = useState(null);
  const [copiedCode, setCopiedCode] = useState(null);

  // Filtro de reseñas por coach
  const [selectedCoachFilter, setSelectedCoachFilter] = useState('all');

  // Estado del formulario de reseña
  const [showForm, setShowForm] = useState(false);
  const [studioRating, setStudioRating] = useState(5);
  const [coachRating, setCoachRating] = useState(5);
  const [selectedCoachId, setSelectedCoachId] = useState(''); // '' | coach.id | '__other__'
  const [authorName, setAuthorName] = useState('');
  const [coachName, setCoachName] = useState('');
  const [selectedVibeTags, setSelectedVibeTags] = useState([]);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function refreshUserStudioState(uid, studioId) {
    if (!uid || !studioId) {
      setVisitCount(0);
      setMonthVisits(0);
      setVisitedToday(false);
      setRedeemedThresholds([]);
      setUserClaims([]);
      setUserAllLastMinuteClaims([]);
      return;
    }

    const todayCdmx = getCdmxTodayString();
    const currentMonth = getCdmxCurrentMonth();

    const [entriesRes, redemptionsRes, claimsRes, allUserClaimsRes] =
      await Promise.all([
        supabase
          .from('passport_entries')
          .select('id, visited_date, created_at')
          .eq('user_id', uid)
          .eq('studio_id', studioId),
        supabase
          .from('reward_redemptions')
          .select('checkin_threshold')
          .eq('user_id', uid)
          .eq('studio_id', studioId)
          .eq('reward_month', currentMonth),
        supabase
          .from('promotion_claims')
          .select('id, promotion_id, status, claimed_at, redeemed_at, expires_at')
          .eq('user_id', uid)
          .eq('studio_id', studioId),
        supabase
          .from('promotion_claims')
          .select(
            'id, promotion_id, studio_id, status, claimed_at, redeemed_at, expires_at, studio_promotions(type, title, coupon_code)'
          )
          .eq('user_id', uid)
          .order('claimed_at', { ascending: false }),
      ]);

    if (entriesRes.data) {
      setVisitCount(entriesRes.data.length);
      setVisitedToday(entriesRes.data.some((e) => e.visited_date === todayCdmx));
      setMonthVisits(
        entriesRes.data.filter((e) => {
          const dateRef =
            typeof e.visited_date === 'string' && e.visited_date
              ? e.visited_date
              : typeof e.created_at === 'string'
              ? e.created_at
              : '';
          return dateRef.startsWith(currentMonth);
        }).length
      );
    }

    if (redemptionsRes.data) {
      setRedeemedThresholds(
        redemptionsRes.data.map((r) => Number(r.checkin_threshold))
      );
    }

    if (claimsRes.data) {
      setUserClaims(claimsRes.data);
    }

    if (allUserClaimsRes.data) {
      setUserAllLastMinuteClaims(
        allUserClaimsRes.data.filter(
          (c) => c.studio_promotions?.type === 'last_minute'
        )
      );
    }
  }

  async function loadData() {
    const { data: studioData } = await supabase
      .from('studios')
      .select('*')
      .eq('slug', slug)
      .single();

    if (studioData) {
      let savedTop4 = readLocalStorageArray('fitco_top4');

      const [sessionRes, reviewsRes, coachesRes, promosRes, spotNewsRes] =
        await Promise.all([
          supabase.auth.getSession(),
          supabase
            .from('reviews')
            .select('*')
            .eq('studio_id', studioData.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('coaches')
            .select('*')
            .eq('primary_studio_id', studioData.id)
            .eq('is_active', true)
            .order('avg_rating', { ascending: false, nullsFirst: false })
            .order('name', { ascending: true }),
          supabase
            .from('studio_promotions')
            .select('*')
            .eq('studio_id', studioData.id)
            .eq('is_active', true)
            .order('created_at', { ascending: false }),
          supabase
            .from('spot_news')
            .select('*')
            .eq('studio_id', studioData.id)
            .order('created_at', { ascending: false }),
        ]);

      const session = sessionRes?.data?.session;
      let profile = null;

      if (session?.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('id, email, top4, name, role, membership, membership_tier')
          .eq('id', session.user.id)
          .single();
        profile = profileData || null;
      }

      const allowDemo = canSeeDemoStudios(session?.user, profile);

      if (studioData.is_demo && !allowDemo) {
        setStudio(null);
        setLoading(false);
        return;
      }

      setAllowDemoStudios(allowDemo);
      setStudio(studioData);

      if (session?.user) {
        setUserId(session.user.id);

        if (profile) {
          setUserRole(profile.role || 'user');
          setUserMembership(profile.membership || null);
          setUserMembershipTier(profile.membership_tier || null);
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

        await refreshUserStudioState(session.user.id, studioData.id);
      } else {
        setUserId(null);
        setUserRole('user');
        setUserMembership(null);
        setUserMembershipTier(null);
        setVisitCount(0);
        setMonthVisits(0);
        setVisitedToday(false);
        setRedeemedThresholds([]);
        setUserClaims([]);
        setUserAllLastMinuteClaims([]);
      }

      setInTop4(savedTop4.includes(studioData.id));

      if (reviewsRes.data) setReviews(reviewsRes.data);
      if (coachesRes.data) setCoaches(coachesRes.data);
      if (spotNewsRes?.data) {
        const visibleNews = spotNewsRes.data.filter((item) => {
          if (item.is_published === false) return false;
          if (!allowDemo && item.is_demo) return false;
          return true;
        });
        setStudioSpotNews(visibleNews);
      } else {
        setStudioSpotNews([]);
      }

      if (promosRes.data) {
        const now = new Date();
        const isDemoStudio = isOrzaDemoStudio(studioData);
        const validPromos = promosRes.data.filter((p) => {
          const startsOk = !p.valid_from || new Date(p.valid_from) <= now;
          const endsOk = !p.valid_until || new Date(p.valid_until) >= now;
          if (!startsOk || !endsOk) return false;
          if (p.type === 'last_minute' && !(allowDemo && isDemoStudio)) {
            return false;
          }
          return true;
        });
        setPromotions(validPromos);

        const lastMinuteIds = validPromos
          .filter((p) => p.type === 'last_minute')
          .map((p) => p.id);

        if (allowDemo && isDemoStudio && lastMinuteIds.length > 0) {
          const weekStartIso = getCdmxWeekStart(now).toISOString();
          const { data: lmClaims } = await supabase
            .from('promotion_claims')
            .select('id, promotion_id, studio_id, status, claimed_at, expires_at')
            .in('promotion_id', lastMinuteIds)
            .in('status', ['claimed', 'redeemed'])
            .gte('claimed_at', weekStartIso);
          setLastMinuteWeeklyClaims(lmClaims || []);
        } else {
          setLastMinuteWeeklyClaims([]);
        }
      }
    }
    setLoading(false);
  }

  async function refreshLastMinuteWeeklyClaims(promoId) {
    if (!promoId) return;
    const weekStartIso = getCdmxWeekStart(new Date()).toISOString();
    const { data: lmClaims } = await supabase
      .from('promotion_claims')
      .select('id, promotion_id, studio_id, status, claimed_at, expires_at')
      .eq('promotion_id', promoId)
      .in('status', ['claimed', 'redeemed'])
      .gte('claimed_at', weekStartIso);
    setLastMinuteWeeklyClaims(lmClaims || []);
  }

  useEffect(() => {
    if (slug) loadData();
  }, [slug]);

  useEffect(() => {
    const hasTimedClaims =
      userClaims.some((c) => Boolean(c.expires_at)) ||
      userAllLastMinuteClaims.some((c) => Boolean(c.expires_at));
    if (!hasTimedClaims) return undefined;
    const timer = setInterval(() => setNowTick(new Date()), 30000);
    return () => clearInterval(timer);
  }, [userClaims, userAllLastMinuteClaims]);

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
        alert(studioCopy.alertCheckinDailyLimit);
      } else {
        alert(studioCopy.alertClaimError + error.message);
      }
      return;
    }

    await refreshUserStudioState(userId, studio.id);
    alert(studioCopy.alertCheckinSuccess);
  }

  async function handlePassportCheckIn() {
    if (!studio) return;

    if (!userId) {
      setAuthPrompt('passport');
      return;
    }

    if (visitedToday) {
      alert(studioCopy.alertCheckinDailyLimit);
      return;
    }

    // Si el estudio aún no tiene lat/lng cargados en Supabase, permite el check-in sin bloquear
    if (typeof studio.lat !== 'number' || typeof studio.lng !== 'number') {
      setCheckingIn(true);
      await insertDailyCheckIn();
      return;
    }

    setCheckingIn(true);

    try {
      const coords = await getCurrentPositionSafe({
        enableHighAccuracy: true,
        timeout: 10000,
      });

      const distance = getDistanceInMeters(
        coords.lat,
        coords.lng,
        studio.lat,
        studio.lng
      );

      if (distance > 200) {
        setCheckingIn(false);
        alert(
          studioCopy.alertCheckinTooFar.replace(
            '{distance}',
            formatDistanceLabel(distance, studioCopy)
          )
        );
        return;
      }

      await insertDailyCheckIn();
    } catch (err) {
      setCheckingIn(false);
      if (err?.code === 'UNSUPPORTED') {
        alert(studioCopy.alertCheckinGeoUnsupported);
      } else {
        alert(studioCopy.alertCheckinGeoDenied);
      }
    }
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
        alert(studioCopy.alertRewardError + error.message);
      }
      return;
    }

    setRedeemedThresholds((prev) => [...prev, threshold]);
    alert(studioCopy.alertRewardRedeemed.replace('{reward}', tier.reward));
  }

  async function handleClaimPromotion(promo) {
    if (!studio || !promo) return;

    if (!userId) {
      setAuthPrompt('promo');
      return;
    }

    const isLastMinute = promo.type === 'last_minute';
    if (isLastMinute && !(allowDemoStudios && isOrzaDemoStudio(studio))) {
      return;
    }

    const existingClaim =
      userClaims.find((c) => c.promotion_id === promo.id) || null;
    const existingExpired = isLastMinute && isClaimExpired(existingClaim);

    if (isLastMinute) {
      const eligibility = evaluateUserLastMinuteEligibility(
        userAllLastMinuteClaims,
        promo.id,
        new Date()
      );
      if (!eligibility.canClaim) {
        if (eligibility.reason === 'active_other_coupon') {
          alert(studioCopy.lastMinuteActiveOtherBlock);
        } else if (eligibility.reason === 'cooldown_48h') {
          alert(
            studioCopy.lastMinuteCooldownBlock.replace(
              '{remaining}',
              eligibility.cooldownRemainingLabel || '48h'
            )
          );
        } else if (eligibility.reason === 'daily_limit') {
          alert(studioCopy.lastMinuteDailyLimitBlock);
        }
        return;
      }

      const spots = getLastMinuteSpotsInfo(promo, lastMinuteWeeklyClaims);
      if (spots.isSoldOut && (!existingClaim || existingExpired)) {
        alert(studioCopy.lastMinuteSoldOut);
        return;
      }
    }

    setClaimingPromoId(promo.id);
    const now = new Date();
    const expiresAtIso = isLastMinute ? buildLastMinuteExpiresAtIso(now) : null;

    let created = null;
    let error = null;

    if (isLastMinute && existingClaim && existingExpired) {
      const updateRes = await supabase
        .from('promotion_claims')
        .update({
          status: 'claimed',
          claimed_at: now.toISOString(),
          expires_at: expiresAtIso,
          redeemed_at: null,
        })
        .eq('id', existingClaim.id)
        .eq('user_id', userId)
        .select('id, promotion_id, status, claimed_at, redeemed_at, expires_at')
        .single();
      created = updateRes.data;
      error = updateRes.error;
    } else {
      const insertPayload = {
        promotion_id: promo.id,
        studio_id: studio.id,
        user_id: userId,
        status: 'claimed',
      };
      if (expiresAtIso) {
        insertPayload.expires_at = expiresAtIso;
      }
      const insertRes = await supabase
        .from('promotion_claims')
        .insert(insertPayload)
        .select('id, promotion_id, status, claimed_at, redeemed_at, expires_at')
        .single();
      created = insertRes.data;
      error = insertRes.error;
    }

    setClaimingPromoId(null);

    if (error) {
      if (error.code === '23505') {
        await refreshUserStudioState(userId, studio.id);
        if (isLastMinute) {
          await refreshLastMinuteWeeklyClaims(promo.id);
        }
      } else {
        alert(studioCopy.alertClaimError + error.message);
      }
      return;
    }

    if (created) {
      setUserClaims((prev) => [
        created,
        ...prev.filter((c) => c.id !== created.id),
      ]);
      if (isLastMinute) {
        setUserAllLastMinuteClaims((prev) => [
          {
            ...created,
            studio_id: studio.id,
            studio_promotions: {
              type: 'last_minute',
              title: promo.title,
              coupon_code: promo.coupon_code,
            },
          },
          ...prev.filter((c) => c.id !== created.id),
        ]);
        await refreshLastMinuteWeeklyClaims(promo.id);
      }
    } else {
      await refreshUserStudioState(userId, studio.id);
      if (isLastMinute) {
        await refreshLastMinuteWeeklyClaims(promo.id);
      }
    }
  }

  function handleCopyPromoCode(code) {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  async function toggleTop4() {
    if (!studio) return;
    const saved = readLocalStorageArray('fitco_top4');
    let updated;

    if (saved.includes(studio.id)) {
      updated = saved.filter((id) => id !== studio.id);
      setInTop4(false);
    } else {
      if (saved.length >= 4) {
        alert(studioCopy.alertTop4Full);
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

  function toggleVibeTag(tag) {
    setSelectedVibeTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function handleSubmitReview(e) {
    e.preventDefault();
    if (!comment.trim() || !studio) return;

    if (!userId) {
      setAuthPrompt('review');
      return;
    }

    const chosenCoach =
      selectedCoachId && selectedCoachId !== '__other__'
        ? coaches.find((c) => c.id === selectedCoachId) || null
        : null;

    const resolvedCoachName = chosenCoach
      ? chosenCoach.name
      : selectedCoachId === '__other__'
      ? coachName.trim()
      : '';

    const hasCoach = Boolean(chosenCoach || resolvedCoachName);

    const BAD_WORDS = [
      'puto', 'puta', 'pendejo', 'pendeja', 'verga', 'chingar', 'chingada',
      'cabron', 'cabrón', 'culero', 'culera', 'mierda', 'estupido', 'estúpido',
      'idiota', 'imbecil', 'imbécil', 'mamada', 'jodido', 'jodida', 'ojete',
      'zorra', 'perra', 'maricon', 'maricón', 'pinche',
    ];
    const fullText = `${authorName} ${resolvedCoachName} ${comment}`.toLowerCase();
    const hasBadWord = BAD_WORDS.some((word) =>
      new RegExp(`\\b${word}\\b`, 'i').test(fullText)
    );
    if (hasBadWord) {
      alert(studioCopy.alertBadWords);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from('reviews').insert({
      studio_id: studio.id,
      user_id: userId,
      rating: studioRating,
      studio_rating: studioRating,
      coach_id: chosenCoach ? chosenCoach.id : null,
      coach_name: resolvedCoachName || null,
      coach_rating: hasCoach ? coachRating : null,
      vibe_tags: selectedVibeTags.length > 0 ? selectedVibeTags : null,
      author_name: authorName.trim() || studioCopy.memberFallback,
      comment: comment.trim(),
    });

    setSubmitting(false);

    if (!error) {
      setSelectedCoachId('');
      setCoachName('');
      setComment('');
      setStudioRating(5);
      setCoachRating(5);
      setSelectedVibeTags([]);
      setShowForm(false);
      loadData();
    } else {
      alert(studioCopy.alertReviewError + error.message);
    }
  }

  function handleOpenReportModal(rev) {
    if (!rev) return;
    if (!userId) {
      setAuthPrompt('report');
      return;
    }
    setReportingReview(rev);
    setReportReason('Spam');
    setReportDetails('');
    setReportError('');
    setReportSubmitted(false);
    setSubmittingReport(false);
  }

  function handleCloseReportModal() {
    if (submittingReport) return;
    setReportingReview(null);
    setReportError('');
    setReportSubmitted(false);
  }

  async function handleSubmitReviewReport(e) {
    e.preventDefault();
    if (!reportingReview || !userId || submittingReport) return;

    const cleanDetails = reportDetails.trim();
    setSubmittingReport(true);
    setReportError('');

    try {
      let activeUserId = userId;
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        activeUserId = sessionData?.session?.user?.id || userId;
      } catch {
        activeUserId = userId;
      }

      const payload = {
        review_id: reportingReview.id,
        reporter_id: activeUserId,
        reason: reportReason,
        details: cleanDetails || null,
      };

      // Sin .select() ni .single(): usuarios estándar solo tienen INSERT en review_reports por RLS
      let { error } = await supabase.from('review_reports').insert(payload);

      if (
        error &&
        (error.code === '42703' ||
          error.code === 'PGRST204' ||
          String(error.message || '').toLowerCase().includes('schema cache'))
      ) {
        const msg = String(error.message || '');
        const fallbackPayload = { ...payload };
        if (msg.includes('reporter_id')) {
          delete fallbackPayload.reporter_id;
          fallbackPayload.user_id = activeUserId;
        }
        if (msg.includes('details')) {
          delete fallbackPayload.details;
          if (cleanDetails) fallbackPayload.comment = cleanDetails;
        }
        const retryRes = await supabase
          .from('review_reports')
          .insert(fallbackPayload);
        error = retryRes.error;
      }

      setSubmittingReport(false);

      if (error) {
        console.error('Error al reportar reseña:', error);
        setReportError(studioCopy.reportErrorGeneric);
        return;
      }

      setReportedReviewIds((prev) => ({ ...prev, [reportingReview.id]: true }));
      setReportSubmitted(true);
      setTimeout(() => {
        setReportingReview(null);
        setReportSubmitted(false);
      }, 1600);
    } catch (err) {
      console.error('Error inesperado al reportar reseña:', err);
      setSubmittingReport(false);
      setReportError(studioCopy.reportErrorGeneric);
    }
  }

  if (loading) {
    return (
      <main className="max-w-md mx-auto min-h-screen px-4 py-16 text-center text-sm text-navy/50">
        {studioCopy.loadingStudio}
      </main>
    );
  }

  if (!studio) {
    return (
      <main className="max-w-md mx-auto min-h-screen px-4 py-16 text-center">
        <p className="text-sm text-navy/60 mb-4">{studioCopy.notFoundStudio}</p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-navy text-cream text-xs font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {studioCopy.backToExplore}
        </Link>
      </main>
    );
  }

  const effectivePlan = getEffectivePlanTier(studio);
  const planMeta = PLAN_TIERS[effectivePlan] || PLAN_TIERS.free;
  const planBadgeLabel =
    lang === 'en' ? planMeta.badgeLabelEn || planMeta.badgeLabel : planMeta.badgeLabel;

  const dropinPriceLabel = formatDropinPrice(
    studio.dropin_price,
    studio.dropin_currency || 'MXN'
  );
  const dropinUrl = normalizeExternalUrl(studio.dropin_url);
  const websiteUrl = normalizeExternalUrl(studio.website_url);
  const showDropinBlock = Boolean(dropinPriceLabel || dropinUrl || studio.dropin_notes);

  const membershipMatch = checkUserMembershipMatch(
    studio,
    userMembership,
    userMembershipTier,
    lang
  );

  const hasWellhub = studio.wellhub_tier && studio.wellhub_tier !== 'No';
  const hasTotalPass = studio.totalpass_tier && studio.totalpass_tier !== 'No';
  const hasFitpass = Boolean(studio.fitpass_accepted);

  const wellhubRuleText =
    hasWellhub && studio.wellhub_rules ? String(studio.wellhub_rules).trim() : '';
  const totalpassRuleText =
    hasTotalPass && studio.totalpass_rules
      ? String(studio.totalpass_rules).trim()
      : '';
  const fitpassRuleText =
    hasFitpass && studio.fitpass_rules ? String(studio.fitpass_rules).trim() : '';
  const membershipNotesText = studio.membership_notes
    ? String(studio.membership_notes).trim()
    : '';
  const acceptsAnyMembership = hasWellhub || hasTotalPass || hasFitpass;
  const hasCustomMembershipRule = Boolean(
    wellhubRuleText || totalpassRuleText || fitpassRuleText || membershipNotesText
  );

  const rewardTiers = Array.isArray(studio.monthly_rewards)
    ? studio.monthly_rewards
        .map((item) => ({
          checkins: Number(
            item?.checkins ??
              item?.threshold ??
              item?.visits ??
              item?.required_checkins ??
              0
          ),
          reward: String(
            item?.reward ?? item?.title ?? item?.benefit ?? item?.description ?? ''
          ).trim(),
        }))
        .filter((item) => item.checkins > 0 && item.reward.length > 0)
        .sort((a, b) => a.checkins - b.checkins)
    : [];

  const nextTarget =
    rewardTiers.find((t) => monthVisits < Number(t.checkins)) ||
    rewardTiers[rewardTiers.length - 1];

  const progressMax = nextTarget ? Math.max(1, Number(nextTarget.checkins)) : 10;
  const rewardProgressPct = Math.min(
    100,
    Math.round((monthVisits / progressMax) * 100)
  );

  // Mapa rápido de reclamos por promotion_id
  const claimsByPromoId = userClaims.reduce((acc, claim) => {
    acc[claim.promotion_id] = claim;
    return acc;
  }, {});

  const lastMinutePromo =
    allowDemoStudios && isOrzaDemoStudio(studio)
      ? promotions.find((p) => p.type === 'last_minute') || null
      : null;
  const lastMinuteSpots = lastMinutePromo
    ? getLastMinuteSpotsInfo(lastMinutePromo, lastMinuteWeeklyClaims, nowTick)
    : null;
  const lastMinuteUserClaim = lastMinutePromo
    ? claimsByPromoId[lastMinutePromo.id] || null
    : null;
  const lastMinuteUserClaimExpired = isClaimExpired(lastMinuteUserClaim, nowTick);
  const lastMinuteHasActiveClaim = Boolean(
    lastMinuteUserClaim &&
      lastMinuteUserClaim.status === 'claimed' &&
      !lastMinuteUserClaimExpired
  );
  const lastMinuteCountdown = lastMinuteUserClaim?.expires_at
    ? formatExpirationCountdown(lastMinuteUserClaim.expires_at, lang, nowTick)
    : null;
  const lastMinuteEligibility = lastMinutePromo
    ? evaluateUserLastMinuteEligibility(
        userAllLastMinuteClaims,
        lastMinutePromo.id,
        nowTick
      )
    : null;
  const lastMinuteBlocked = Boolean(
    userId && lastMinuteEligibility && !lastMinuteEligibility.canClaim
  );
  const regularPromotions = promotions.filter((p) => p.type !== 'last_minute');

  // Mapa de coaches por id para resolver nombres y estadísticas
  const coachesById = coaches.reduce((acc, c) => {
    acc[c.id] = c;
    return acc;
  }, {});

  // Nombres de coaches que aparecen en reseñas históricas sin coach_id
  const legacyCoachNames = Array.from(
    new Set(
      reviews
        .filter((r) => !r.coach_id && r.coach_name)
        .map((r) => r.coach_name.trim())
        .filter(
          (name) =>
            name &&
            !coaches.some(
              (c) => c.name.trim().toLowerCase() === name.toLowerCase()
            )
        )
    )
  );

  const filteredReviews = reviews.filter((rev) => {
    if (selectedCoachFilter === 'all') return true;
    if (selectedCoachFilter.startsWith('legacy:')) {
      const targetName = selectedCoachFilter.replace('legacy:', '').toLowerCase();
      return (rev.coach_name || '').trim().toLowerCase() === targetName;
    }
    const targetCoach = coachesById[selectedCoachFilter];
    if (rev.coach_id === selectedCoachFilter) return true;
    if (
      targetCoach &&
      rev.coach_name &&
      rev.coach_name.trim().toLowerCase() === targetCoach.name.trim().toLowerCase()
    ) {
      return true;
    }
    return false;
  });

  const activeCoachFilterLabel =
    selectedCoachFilter === 'all'
      ? null
      : selectedCoachFilter.startsWith('legacy:')
      ? selectedCoachFilter.replace('legacy:', '')
      : coachesById[selectedCoachFilter]?.name || null;

  const claimMailto = `mailto:${SITE_EMAILS.studios}?subject=${encodeURIComponent(
    `Reclamar perfil: ${studio.name}`
  )}&body=${encodeURIComponent(
    `Hola equipo de Orza,\n\nSoy parte del equipo de ${studio.name} (${studio.zone}) y me gustaría reclamar nuestro perfil para actualizar el logo, fotos e información de membresías.\n\n¡Gracias!`
  )}`;

  const redirectUrl = `/perfil?redirect=${encodeURIComponent(`/studio/${slug}`)}`;

  const passportButtonLabel = checkingIn
    ? studioCopy.validatingLocation
    : visitedToday
    ? studioCopy.checkedInToday.replace('{count}', String(visitCount))
    : visitCount > 0
    ? studioCopy.checkinCountBtn.replace('{count}', String(visitCount))
    : studioCopy.checkinPassportBtn;

  const promoTypeLabels = {
    coupon: studioCopy.promoTypeCoupon,
    first_class: studioCopy.promoTypeFirstClass,
    promo: studioCopy.promoTypePromo,
    last_minute: studioCopy.promoTypeLastMinute,
  };
  const dateLocale = lang === 'en' ? 'en-US' : 'es-MX';

  const hasSelectedFormCoach =
    Boolean(selectedCoachId && selectedCoachId !== '__other__') ||
    (selectedCoachId === '__other__' && coachName.trim().length > 0);

  const googleMapsUrl = buildGoogleMapsUrl(studio);
  const isMetepecZone = String(studio.zone || '')
    .toLowerCase()
    .includes('metepec');

  const claimProfileCard = !studio.owner_id && effectivePlan === 'free' && (
    <section className="bg-cream/80 rounded-2xl p-4 border border-navy/10 text-center space-y-2">
      <p className="text-xs font-semibold text-navy">
        {studioCopy.claimOwnerQuestion.replace('{studio}', studio.name)}
      </p>
      <p className="text-[11px] text-navy/65 leading-relaxed">
        {studioCopy.claimOwnerDesc}
      </p>
      <a
        href={claimMailto}
        className="inline-flex items-center justify-center gap-1.5 mt-1 px-4 py-2 rounded-full bg-white border border-navy/15 text-navy text-xs font-semibold hover:bg-navy hover:text-cream transition shadow-xs"
      >
        <Mail className="w-3.5 h-3.5" />
        {studioCopy.claimProfileBtn}
      </a>
    </section>
  );

  return (
    <main className="max-w-md md:max-w-6xl mx-auto min-h-screen pb-24 md:pb-12 md:px-6 lg:px-8 md:pt-6">
      {/* Breadcrumb volver en escritorio */}
      <div className="hidden md:flex items-center justify-between mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy/65 hover:text-coral transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {studioCopy.backToExplore}
        </Link>
      </div>

      <div className="lg:grid lg:grid-cols-12 lg:gap-x-8 lg:gap-y-6 lg:items-start">
        {/* Portada Hero (Izquierda fila 1 en escritorio) */}
        <div className="relative h-64 md:h-80 w-full bg-navy md:rounded-3xl md:overflow-hidden shadow-sm lg:col-span-8 lg:col-start-1 lg:row-start-1">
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
          <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/30 to-navy/30" />

          {/* Botón Volver / Marca Orza hacia Home (solo móvil; en desktop está DesktopNav + breadcrumb) */}
          <Link
            href="/"
            className="md:hidden absolute top-5 left-4 flex items-center gap-1.5 bg-cream/95 backdrop-blur text-navy px-3 py-1.5 rounded-full text-xs font-medium shadow-sm hover:bg-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <img
              src="/orza-logo.png"
              alt="Orza"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="w-4 h-4 object-contain grayscale contrast-200 brightness-50"
            />
            <span
              className="font-semibold text-sm leading-none"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              Orza
            </span>
          </Link>

          {/* Rating, Exigencia y selector de idioma */}
          <div className="absolute top-5 right-4 flex items-center gap-1.5">
            <LangToggle className="md:hidden" />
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

          {/* Logo, Insignia de Plan B2B y Título sobre la portada */}
          <div className="absolute bottom-4 inset-x-5 flex items-end gap-3 text-cream">
            <StudioLogo studio={studio} size="md" />
            <div className="min-w-0 flex-1 pr-2">
              {effectivePlan !== 'free' && (
                <div className="mb-1">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm ${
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
                    {planBadgeLabel}
                  </span>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] uppercase tracking-[0.12em] text-cream/85 mb-0.5">
                <span className="inline-flex items-center gap-1 min-w-0">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">{studio.zone}</span>
                </span>
                {dropinPriceLabel ? (
                  <span className="whitespace-nowrap text-cream/90">
                    · {studioCopy.dropinHeroLabel} {dropinPriceLabel}
                  </span>
                ) : studio.price_from ? (
                  <span className="whitespace-nowrap text-cream/90">
                    · {studioCopy.fromHeroLabel} ${studio.price_from} MXN
                  </span>
                ) : null}
              </div>
              <h1
                className="text-2xl md:text-3xl font-semibold leading-tight truncate pr-1"
                style={{ fontFamily: 'var(--font-serif), serif' }}
              >
                {studio.name}
              </h1>
            </div>
          </div>
        </div>

        {/* Columna derecha fija en escritorio (acciones, ubicación/mapa, promociones y reclamar perfil) */}
        <aside className="px-4 md:px-0 pt-5 lg:pt-0 space-y-5 lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-24">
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
              {inTop4 ? studioCopy.inYourTop4 : studioCopy.addToTop4}
            </button>
          </div>

          {/* Tarjeta de ubicación y mapa */}
          {(studio.zone || studio.address || googleMapsUrl) && (
            <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-2.5">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-coral/15 text-coral flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-navy/45">
                    {studioCopy.locationCardTitle}
                  </p>
                  <p className="text-xs font-semibold text-navy mt-0.5">
                    {studio.zone
                      ? `${studio.zone} · ${
                          isMetepecZone ? 'Estado de México' : 'CDMX'
                        }`
                      : 'CDMX'}
                  </p>
                  {studio.address && (
                    <p className="text-[11px] text-navy/65 mt-0.5 leading-snug">
                      {studio.address}
                    </p>
                  )}
                </div>
              </div>
              {googleMapsUrl && (
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-cream text-navy text-[11px] font-semibold border border-navy/10 hover:border-coral hover:text-coral transition"
                >
                  <MapPin className="w-3.5 h-3.5 text-coral" />
                  {studioCopy.openInMaps}
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              )}
            </section>
          )}

        {/* Tarjeta discreta "En Spot News" si el estudio tiene publicaciones activas */}
        {studioSpotNews.length > 0 && (
          <Link
            href="/spot-news"
            className="block bg-white rounded-2xl p-3.5 border border-navy/10 shadow-sm hover:border-coral/40 transition"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-navy text-coral flex items-center justify-center shrink-0 mt-0.5">
                  <Newspaper className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-coral">
                      {studioCopy.inSpotNewsEyebrow}
                    </span>
                    {studioSpotNews.length > 1 && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-cream text-navy/65">
                        {studioCopy.inSpotNewsMore.replace(
                          '{count}',
                          String(studioSpotNews.length - 1)
                        )}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-navy leading-snug mt-0.5 line-clamp-2">
                    {studioSpotNews[0].title}
                  </p>
                  <span className="inline-block text-[11px] font-semibold text-coral mt-1">
                    {studioCopy.inSpotNewsCta}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        )}

        {/* Bloque de Clase Suelta (Drop-in) */}
        {showDropinBlock && (
          <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-coral font-bold flex items-center gap-1">
                  <Tag className="w-3 h-3" /> {studioCopy.dropinEyebrow}
                </p>
                <h2
                  className="text-xl font-semibold text-navy leading-tight mt-0.5"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {dropinPriceLabel ? dropinPriceLabel : studioCopy.directBookingTitle}
                </h2>
              </div>
              {effectivePlan !== 'free' && (
                <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-cream text-navy shrink-0">
                  {studioCopy.directWithStudio}
                </span>
              )}
            </div>

            {studio.dropin_notes && (
              <p className="text-xs text-navy/75 leading-relaxed bg-cream/70 p-3 rounded-xl">
                {studio.dropin_notes}
              </p>
            )}

            {dropinUrl && (
              <a
                href={dropinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-coral text-white text-xs font-semibold hover:opacity-95 transition shadow-xs"
              >
                {studioCopy.bookDropinCta} <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </section>
        )}

        {/* Bloque Last Minute (exclusivo Orza Demo Studio + cuentas demo/admin) */}
        {lastMinutePromo && lastMinuteSpots && (
          <section className="bg-navy text-cream rounded-2xl p-4 border border-coral/40 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.18em] text-coral font-bold flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 shrink-0" />{' '}
                  {studioCopy.lastMinuteEyebrow}
                </p>
                <h2
                  className="text-2xl font-semibold leading-tight mt-0.5"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {lastMinutePromo.title || studioCopy.lastMinuteTitle}
                </h2>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-coral text-white shrink-0">
                {lastMinutePromo.discount_label || '25% OFF'}
              </span>
            </div>

            {/* Contador semanal en tiempo real */}
            <div
              className={`rounded-xl p-3 space-y-1.5 ${
                lastMinuteSpots.isSoldOut
                  ? 'bg-coral/20 border border-coral/40'
                  : 'bg-cream/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className={lastMinuteSpots.isSoldOut ? 'text-coral' : ''}>
                  {lastMinuteSpots.isSoldOut
                    ? studioCopy.lastMinuteSoldOut
                    : studioCopy.lastMinuteSpotsLeft
                        .replace(
                          '{remaining}',
                          String(lastMinuteSpots.remainingSpots)
                        )
                        .replace('{cap}', String(lastMinuteSpots.weeklyCap))}
                </span>
                <span className="text-[11px] text-cream/75 shrink-0">
                  {lastMinuteSpots.remainingSpots}/{lastMinuteSpots.weeklyCap}
                </span>
              </div>
              <div className="w-full h-1.5 bg-cream/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-coral rounded-full transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (lastMinuteSpots.remainingSpots /
                          Math.max(1, lastMinuteSpots.weeklyCap)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>

            {/* Regla visible de reserva (ventana 4 h) */}
            <p className="text-xs text-cream/85 leading-relaxed">
              {normalizeLastMinuteTerms(
                lastMinutePromo.terms,
                studioCopy.lastMinuteRule
              )}{' '}
              <span className="text-cream/65">
                {studioCopy.lastMinuteExpiresHint}
              </span>
            </p>

            {lastMinuteHasActiveClaim ? (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/20 text-emerald-200 px-2.5 py-1 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {studioCopy.lastMinuteClaimed}
                  </span>
                  {lastMinuteCountdown && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-coral">
                      <Clock className="w-3.5 h-3.5" />
                      {studioCopy.lastMinuteExpiresIn
                        .replace('{remaining}', lastMinuteCountdown.remainingLabel)
                        .replace('{time}', lastMinuteCountdown.timeLabel)}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 bg-cream text-navy px-3 py-2.5 rounded-xl">
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-navy/50 font-bold">
                      {studioCopy.lastMinuteCodeLabel}
                    </p>
                    <p className="text-sm font-mono font-bold tracking-wider">
                      {lastMinutePromo.coupon_code || 'ORZALAST25'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyPromoCode(
                        lastMinutePromo.coupon_code || 'ORZALAST25'
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy text-cream text-[11px] font-semibold hover:bg-coral transition shrink-0"
                  >
                    {copiedCode ===
                    (lastMinutePromo.coupon_code || 'ORZALAST25') ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> {studioCopy.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> {studioCopy.copy}
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                {lastMinuteBlocked ? (
                  <div className="p-3 rounded-xl bg-amber-400/15 border border-amber-300/35 text-[11px] text-amber-100 space-y-1.5 leading-relaxed">
                    <p className="flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                      <span>
                        {lastMinuteEligibility.reason === 'active_other_coupon'
                          ? studioCopy.lastMinuteActiveOtherBlock
                          : lastMinuteEligibility.reason === 'cooldown_48h'
                          ? studioCopy.lastMinuteCooldownBlock.replace(
                              '{remaining}',
                              lastMinuteEligibility.cooldownRemainingLabel ||
                                '48h'
                            )
                          : studioCopy.lastMinuteDailyLimitBlock}
                      </span>
                    </p>
                    {lastMinuteEligibility.reason === 'active_other_coupon' && (
                      <Link
                        href="/perfil"
                        className="inline-block text-[11px] font-bold text-coral underline"
                      >
                        {studioCopy.lastMinuteViewMyCoupons}
                      </Link>
                    )}
                  </div>
                ) : (
                  lastMinuteUserClaimExpired && (
                    <p className="text-[11px] text-amber-200">
                      {studioCopy.lastMinuteExpiredNotice}
                    </p>
                  )
                )}

                <button
                  type="button"
                  onClick={() => handleClaimPromotion(lastMinutePromo)}
                  disabled={
                    claimingPromoId === lastMinutePromo.id ||
                    lastMinuteSpots.isSoldOut ||
                    lastMinuteBlocked
                  }
                  className="w-full flex items-center justify-center gap-1.5 py-3 rounded-xl bg-coral text-white text-xs font-semibold hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {!userId && <Lock className="w-3.5 h-3.5" />}
                  {claimingPromoId === lastMinutePromo.id
                    ? studioCopy.lastMinuteClaiming
                    : lastMinuteSpots.isSoldOut
                    ? studioCopy.lastMinuteSoldOut
                    : lastMinuteBlocked
                    ? studioCopy.lastMinuteBlockedBtn
                    : studioCopy.lastMinuteClaimBtn.replace(
                        '{code}',
                        lastMinutePromo.coupon_code || 'ORZALAST25'
                      )}
                </button>
              </div>
            )}
          </section>
        )}

        {/* Promociones y Cupones Activos (studio_promotions + promotion_claims) */}
        {regularPromotions.length > 0 && (
          <section className="bg-white rounded-2xl p-4 border border-coral/25 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Ticket className="w-4 h-4 text-coral shrink-0" />
                <h2
                  className="text-xl font-semibold text-navy leading-none"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {studioCopy.promosTitle}
                </h2>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-coral/15 text-coral">
                {regularPromotions.length}{' '}
                {regularPromotions.length === 1
                  ? studioCopy.activeSingular
                  : studioCopy.activePlural}
              </span>
            </div>

            <div className="space-y-3">
              {regularPromotions.map((promo) => {
                const claim = claimsByPromoId[promo.id] || null;
                const isClaiming = claimingPromoId === promo.id;
                const typeLabel =
                  promoTypeLabels[promo.type] || studioCopy.promoTypePromo;

                return (
                  <div
                    key={promo.id}
                    className="p-3.5 rounded-xl bg-cream/75 border border-navy/10 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-navy/10 text-navy">
                            {typeLabel}
                          </span>
                          {promo.discount_label && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-coral text-white">
                              {promo.discount_label}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-navy leading-snug">
                          {promo.title}
                        </p>
                      </div>
                    </div>

                    {promo.description && (
                      <p className="text-xs text-navy/75 leading-relaxed">
                        {promo.description}
                      </p>
                    )}

                    {(promo.terms || promo.valid_until) && (
                      <p className="text-[11px] text-navy/55 leading-snug">
                        {promo.valid_until && (
                          <span>
                            {studioCopy.validUntil}{' '}
                            {new Date(promo.valid_until).toLocaleDateString(
                              dateLocale,
                              {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              }
                            )}
                          </span>
                        )}
                        {promo.valid_until && promo.terms ? ' · ' : ''}
                        {promo.terms}
                      </p>
                    )}

                    {claim ? (
                      <div className="pt-2 border-t border-navy/10 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {claim.status === 'redeemed'
                              ? studioCopy.statusRedeemed
                              : claim.status === 'expired'
                              ? studioCopy.statusExpired
                              : studioCopy.couponClaimed}
                          </span>
                          <span className="text-[10px] text-navy/50">
                            {new Date(claim.claimed_at).toLocaleDateString(
                              dateLocale,
                              {
                                day: 'numeric',
                                month: 'short',
                              }
                            )}
                          </span>
                        </div>

                        {promo.coupon_code && (
                          <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-navy/15">
                            <div>
                              <p className="text-[9px] uppercase tracking-wider text-navy/45 font-bold">
                                {studioCopy.couponCodeLabel}
                              </p>
                              <p className="text-xs font-mono font-bold text-navy tracking-wider">
                                {promo.coupon_code}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyPromoCode(promo.coupon_code)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-navy text-cream text-[11px] font-semibold hover:bg-coral transition shrink-0"
                            >
                              {copiedCode === promo.coupon_code ? (
                                <>
                                  <Check className="w-3.5 h-3.5" /> {studioCopy.copied}
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" /> {studioCopy.copy}
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleClaimPromotion(promo)}
                        disabled={isClaiming}
                        className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-navy text-cream text-xs font-semibold hover:opacity-95 transition disabled:opacity-50"
                      >
                        {!userId && <Lock className="w-3.5 h-3.5" />}
                        {isClaiming
                          ? studioCopy.claiming
                          : promo.coupon_code
                          ? studioCopy.claimAndReveal
                          : studioCopy.claimPromo}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Recompensas Mensuales en este Estudio (monthly_rewards) */}
        {rewardTiers.length > 0 && (
          <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-coral shrink-0" />
                <h2
                  className="text-lg font-semibold text-navy leading-none"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {studioCopy.rewardsTitle}
                </h2>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-cream text-navy shrink-0">
                {userId
                  ? studioCopy.rewardsMonthVisits.replace(
                      '{count}',
                      String(monthVisits)
                    )
                  : studioCopy.rewardsMonthlyGoal}
              </span>
            </div>

            {userId && (
              <div>
                <div className="flex justify-between gap-2 text-[11px] text-navy/65 mb-1">
                  <span className="leading-snug">
                    {studioCopy.rewardsNextTarget
                      .replace('{checkins}', String(nextTarget?.checkins ?? 0))
                      .replace('{reward}', String(nextTarget?.reward ?? ''))}
                  </span>
                  <span className="font-semibold text-navy shrink-0">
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
                        {studioCopy.rewardsPerMonth.replace(
                          '{checkins}',
                          String(threshold)
                        )}
                      </p>
                      <p className="text-xs font-semibold text-navy leading-snug">
                        {tier.reward}
                      </p>
                    </div>

                    {alreadyRedeemed ? (
                      <span className="text-[11px] font-semibold px-3 py-1.5 rounded-xl bg-navy/10 text-navy shrink-0">
                        {studioCopy.rewardsRedeemed}
                      </span>
                    ) : unlocked ? (
                      <button
                        onClick={() => handleRedeemReward(tier)}
                        disabled={redeemingThreshold === threshold}
                        className="text-[11px] font-semibold px-3 py-1.5 rounded-xl bg-coral text-white hover:opacity-95 transition shrink-0 disabled:opacity-50"
                      >
                        {redeemingThreshold === threshold
                          ? studioCopy.rewardsRedeeming
                          : studioCopy.rewardsRedeem}
                      </button>
                    ) : (
                      <span className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white text-navy/55 border border-navy/10 shrink-0">
                        {userId
                          ? studioCopy.rewardsMissing.replace(
                              '{count}',
                              String(Math.max(0, threshold - monthVisits))
                            )
                          : studioCopy.rewardsLocked}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

          {/* Reclamar perfil en sidebar lateral (escritorio) */}
          {claimProfileCard && (
            <div className="hidden lg:block">{claimProfileCard}</div>
          )}
        </aside>

        {/* Columna izquierda fila 2 en escritorio: Vibe, Membresías, Clases, Logística, Coaches y Reseñas */}
        <div className="px-4 md:px-0 pt-5 lg:pt-0 space-y-5 lg:col-span-8 lg:col-start-1 lg:row-start-2">
        {/* Vibe / Estilo */}
        {studio.style_vibe && (
          <div className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm">
            <p className="text-[10px] uppercase tracking-[0.18em] text-navy/45 font-semibold mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-coral" /> {studioCopy.vibeEyebrow}
            </p>
            <p className="text-sm text-navy/85 leading-relaxed">
              {studio.style_vibe}
            </p>
          </div>
        )}

        {/* Transparencia de Membresías + Indicador personalizado del plan del usuario */}
        <section className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm">
          <h2
            className="text-xl font-semibold text-navy mb-3"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {studioCopy.membershipsTitle}
          </h2>

          {membershipMatch && (
            <div
              className={`mb-3.5 p-3 rounded-xl border flex items-start gap-2.5 text-xs ${
                membershipMatch.status === 'included'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : membershipMatch.status === 'included_generic'
                  ? 'bg-sky/20 border-sky/40 text-navy'
                  : membershipMatch.status === 'upgrade_needed'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-coral/10 border-coral/25 text-navy'
              }`}
            >
              {membershipMatch.status === 'included' ||
              membershipMatch.status === 'included_generic' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
              ) : membershipMatch.status === 'upgrade_needed' ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-coral" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug">
                  {membershipMatch.headline}
                </p>
                <p className="text-[11px] opacity-80 mt-0.5 leading-relaxed">
                  {membershipMatch.detail}
                </p>
                {membershipMatch.status === 'included_generic' && (
                  <Link
                    href="/perfil"
                    className="inline-block mt-1 text-[11px] font-semibold underline text-navy"
                  >
                    {studioCopy.configureTierProfile}
                  </Link>
                )}
              </div>
            </div>
          )}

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
                    <XCircle className="w-3 h-3" /> {studioCopy.notIncluded}
                  </span>
                )}
              </div>
              {wellhubRuleText && (
                <p className="text-navy/70 leading-relaxed">
                  {wellhubRuleText}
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
                    <XCircle className="w-3 h-3" /> {studioCopy.notIncluded}
                  </span>
                )}
              </div>
              {totalpassRuleText && (
                <p className="text-navy/70 leading-relaxed">
                  {totalpassRuleText}
                </p>
              )}
            </div>

            <div className="p-3 rounded-xl bg-cream/70">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-navy">Fitpass</span>
                {hasFitpass ? (
                  <span className="flex items-center gap-1 text-coral font-semibold bg-coral/15 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3 text-coral" />{' '}
                    {studio.fitpass_tier || studioCopy.included}
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-navy/40">
                    <XCircle className="w-3 h-3" /> {studioCopy.notIncluded}
                  </span>
                )}
              </div>
              {fitpassRuleText && (
                <p className="text-navy/70 leading-relaxed">
                  {fitpassRuleText}
                </p>
              )}
            </div>
          </div>

          {membershipNotesText && (
            <p className="mt-3 text-xs text-navy/75 leading-relaxed bg-cream/70 p-3 rounded-xl">
              {membershipNotesText}
            </p>
          )}

          {acceptsAnyMembership && !hasCustomMembershipRule && (
            <p className="mt-3 text-[11px] text-navy/65 leading-relaxed bg-cream/60 px-3 py-2.5 rounded-xl border border-navy/5">
              {studioCopy.membershipAllowanceNotice}
            </p>
          )}

          <div className="mt-4 pt-3 border-t border-navy/10 space-y-2 text-xs text-navy/75">
            {studio.booking_window && (
              <p className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-navy/50 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-navy">{studioCopy.bookingLabel}</strong>{' '}
                  {studio.booking_window}
                </span>
              </p>
            )}
            {studio.cancellation_policy && (
              <p className="flex items-start gap-2">
                <CalendarX className="w-4 h-4 text-coral shrink-0 mt-0.5" />
                <span>
                  <strong className="text-navy">
                    {studioCopy.cancellationLabel}
                  </strong>{' '}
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
            {studioCopy.classesTitle}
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
            {studioCopy.logisticsTitle}
          </h2>

          <div className="flex items-start gap-2.5 text-xs text-navy/80 bg-cream/70 p-3 rounded-xl">
            <Dumbbell className="w-4 h-4 text-navy shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-navy mb-0.5">
                {studio.equipment_required
                  ? studioCopy.equipmentRequired
                  : studioCopy.noEquipmentRequired}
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

          {websiteUrl && (
            <a
              href={websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-navy text-cream text-xs font-semibold"
            >
              {studioCopy.visitOfficialSite} <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </section>

        {/* Tarjeta 1: Coaches */}
        {(coaches.length > 0 || legacyCoachNames.length > 0) && (
          <section className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-navy">
                  <Users className="w-4 h-4 text-coral shrink-0" />
                  <h2
                    className="text-xl font-semibold text-navy leading-none"
                    style={{ fontFamily: 'var(--font-serif), serif' }}
                  >
                    {studioCopy.coachesTitle}
                  </h2>
                </div>
                <p className="text-[11px] text-navy/55 mt-1">
                  {studioCopy.coachesSubtitle}
                </p>
              </div>
              {coaches.length > 0 && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cream text-navy/70 border border-navy/10 shrink-0">
                  {coaches.length}
                </span>
              )}
            </div>

            {/* Directorio de Coaches activos del estudio */}
            {coaches.length > 0 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                {coaches.map((coach) => {
                  const isSelected = selectedCoachFilter === coach.id;
                  const ig = normalizeInstagramHandle(coach.instagram_handle);
                  const playlistUrl = normalizeExternalUrl(coach.playlist_url);
                  const vibesList = normalizeVibesList(coach.vibes);
                  const coachReviews = reviews.filter(
                    (r) =>
                      r.coach_id === coach.id ||
                      (r.coach_name &&
                        r.coach_name.trim().toLowerCase() ===
                          coach.name.trim().toLowerCase())
                  );
                  const computedAvg =
                    coach.avg_rating && Number(coach.avg_rating) > 0
                      ? Number(coach.avg_rating).toFixed(1)
                      : coachReviews.length > 0
                      ? (
                          coachReviews.reduce(
                            (sum, r) => sum + Number(r.coach_rating || r.rating || 0),
                            0
                          ) / coachReviews.length
                        ).toFixed(1)
                      : null;

                  return (
                    <div
                      key={coach.id}
                      onClick={() =>
                        setSelectedCoachFilter(isSelected ? 'all' : coach.id)
                      }
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedCoachFilter(isSelected ? 'all' : coach.id);
                        }
                      }}
                      className={`w-52 shrink-0 p-3 rounded-2xl border cursor-pointer transition space-y-2 ${
                        isSelected
                          ? 'bg-navy text-cream border-navy shadow-sm'
                          : 'bg-cream/70 text-navy border-navy/10 hover:border-navy/30'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <CoachAvatar coach={coach} />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold truncate">{coach.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span
                              className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${
                                isSelected ? 'text-cream' : 'text-navy'
                              }`}
                            >
                              <Star className="w-3 h-3 fill-coral text-coral" />
                              {computedAvg || 'New'}
                            </span>
                            {ig && (
                              <a
                                href={`https://instagram.com/${encodeURIComponent(ig)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className={`inline-flex items-center gap-0.5 text-[10px] truncate hover:underline ${
                                  isSelected ? 'text-cream/80' : 'text-navy/60'
                                }`}
                              >
                                <Instagram className="w-2.5 h-2.5 shrink-0" />@{ig}
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      {vibesList.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {vibesList.slice(0, 3).map((v) => (
                            <span
                              key={v}
                              className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                isSelected
                                  ? 'bg-cream/15 text-cream'
                                  : 'bg-white text-navy/75 border border-navy/10'
                              }`}
                            >
                              {v}
                            </span>
                          ))}
                        </div>
                      )}

                      {playlistUrl && (
                        <a
                          href={playlistUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full transition ${
                            isSelected
                              ? 'bg-cream/15 text-cream hover:bg-cream/25'
                              : 'bg-white text-navy border border-navy/15 hover:border-coral hover:text-coral'
                          }`}
                        >
                          <Music className="w-3 h-3 text-coral shrink-0" />
                          {studioCopy.playlistLink}
                          <ExternalLink className="w-2.5 h-2.5 opacity-70 shrink-0" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pills de filtro por coach (incluye coaches activos + históricos) */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedCoachFilter('all')}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition shrink-0 ${
                  selectedCoachFilter === 'all'
                    ? 'bg-navy text-cream'
                    : 'bg-cream text-navy/70 border border-navy/10'
                }`}
              >
                {studioCopy.allReviewsPill} ({reviews.length})
              </button>
              {coaches.map((coach) => (
                <button
                  type="button"
                  key={coach.id}
                  onClick={() => setSelectedCoachFilter(coach.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition shrink-0 ${
                    selectedCoachFilter === coach.id
                      ? 'bg-coral text-white'
                      : 'bg-cream text-navy/75 border border-navy/10'
                  }`}
                >
                  {coach.name}
                </button>
              ))}
              {legacyCoachNames.map((name) => {
                const key = `legacy:${name}`;
                return (
                  <button
                    type="button"
                    key={key}
                    onClick={() => setSelectedCoachFilter(key)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition shrink-0 ${
                      selectedCoachFilter === key
                        ? 'bg-coral text-white'
                        : 'bg-cream text-navy/75 border border-navy/10'
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Tarjeta 2: Reseñas del estudio */}
        <section className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2
                className="text-xl font-semibold text-navy leading-none"
                style={{ fontFamily: 'var(--font-serif), serif' }}
              >
                {studioCopy.reviewsTitle}
              </h2>
              <p className="text-[11px] text-navy/50 mt-1">
                {filteredReviews.length}{' '}
                {filteredReviews.length === 1
                  ? studioCopy.reviewSingular
                  : studioCopy.reviewPlural}
                {selectedCoachFilter !== 'all' ? studioCopy.filteredSuffix : ''}
              </p>
            </div>
            <button
              onClick={handleOpenReviewForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-navy text-cream text-xs font-medium shrink-0"
            >
              {!userId && <Lock className="w-3 h-3" />}
              {showForm ? studioCopy.cancelBtn : studioCopy.writeReviewBtn}
            </button>
          </div>

          {/* Indicador de filtro activo por coach */}
          {activeCoachFilterLabel && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-coral/10 border border-coral/25 text-xs">
              <span className="text-navy font-medium truncate">
                {studioCopy.activeCoachFilter}:{' '}
                <strong className="font-semibold text-coral">
                  {activeCoachFilterLabel}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedCoachFilter('all')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy hover:text-coral transition shrink-0"
              >
                <X className="w-3 h-3" /> {studioCopy.clearCoachFilter}
              </button>
            </div>
          )}

          {/* Formulario para nueva reseña */}
          {showForm && userId && (
            <form
              onSubmit={handleSubmitReview}
              className="bg-cream/80 rounded-2xl p-4 space-y-3.5 border border-navy/10"
            >
              {/* Calificación del Estudio */}
              <div>
                <p className="text-[11px] font-semibold text-navy/70 mb-1.5">
                  {studioCopy.studioRatingLabel}
                </p>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setStudioRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`w-6 h-6 transition ${
                          star <= studioRating
                            ? 'fill-coral text-coral'
                            : 'text-navy/20'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Autor y Selector de Coach */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder={studioCopy.authorPlaceholder}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-white border border-navy/10 text-xs focus:outline-none focus:border-navy"
                />

                <select
                  value={selectedCoachId}
                  onChange={(e) => {
                    setSelectedCoachId(e.target.value);
                    if (e.target.value !== '__other__') {
                      setCoachName('');
                    }
                  }}
                  className="px-3 py-2.5 rounded-xl bg-white border border-navy/10 text-xs text-navy focus:outline-none focus:border-navy"
                >
                  <option value="">{studioCopy.coachOptionalOption}</option>
                  {coaches.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                  <option value="__other__">{studioCopy.otherCoachOption}</option>
                </select>
              </div>

              {selectedCoachId === '__other__' && (
                <input
                  type="text"
                  placeholder={studioCopy.coachNamePlaceholder}
                  value={coachName}
                  onChange={(e) => setCoachName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-navy/10 text-xs focus:outline-none focus:border-navy"
                />
              )}

              {/* Calificación del Coach (si seleccionó coach) */}
              {hasSelectedFormCoach && (
                <div className="bg-white/80 rounded-xl p-3 border border-navy/10">
                  <p className="text-[11px] font-semibold text-navy/70 mb-1.5">
                    {studioCopy.coachRatingLabel}
                  </p>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setCoachRating(star)}
                        className="p-0.5"
                      >
                        <Star
                          className={`w-5 h-5 transition ${
                            star <= coachRating
                              ? 'fill-coral text-coral'
                              : 'text-navy/20'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Vibe tags opcionales */}
              <div>
                <p className="text-[11px] font-semibold text-navy/70 mb-1.5">
                  {studioCopy.classVibeLabel}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {REVIEW_VIBE_TAGS.map((tagObj) => {
                    const active = selectedVibeTags.includes(tagObj.value);
                    return (
                      <button
                        type="button"
                        key={tagObj.value}
                        onClick={() => toggleVibeTag(tagObj.value)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                          active
                            ? 'bg-navy text-cream'
                            : 'bg-white text-navy/70 border border-navy/10'
                        }`}
                      >
                        {lang === 'en' ? tagObj.labelEn : tagObj.labelEs}
                      </button>
                    );
                  })}
                </div>
              </div>

              <textarea
                rows={3}
                required
                placeholder={studioCopy.commentPlaceholder}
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
                {submitting
                  ? studioCopy.publishingReview
                  : studioCopy.publishReviewBtn}
              </button>
            </form>
          )}

          {/* Lista de reseñas */}
          {filteredReviews.length === 0 ? (
            <div className="text-center py-6 bg-cream/50 rounded-xl space-y-2">
              <MessageSquare className="w-6 h-6 text-navy/30 mx-auto" />
              <p className="text-xs text-navy/60">
                {selectedCoachFilter !== 'all'
                  ? studioCopy.noCoachReviews
                  : studioCopy.beFirstToReview}
              </p>
              {selectedCoachFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedCoachFilter('all')}
                  className="text-[11px] font-semibold text-coral underline"
                >
                  {studioCopy.seeAllReviews}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReviews.map((rev) => {
                const displayStudioRating = rev.studio_rating ?? rev.rating;
                const linkedCoach = rev.coach_id ? coachesById[rev.coach_id] : null;
                const displayCoachName = linkedCoach?.name || rev.coach_name;
                const reviewVibes = normalizeVibesList(rev.vibe_tags);

                return (
                  <div
                    key={rev.id}
                    className="p-3.5 rounded-xl bg-cream/60 border border-navy/5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-navy">
                        {rev.author_name || studioCopy.memberFallback}
                      </span>
                      <span className="flex items-center gap-1 text-xs font-bold text-navy">
                        <Star className="w-3 h-3 fill-coral text-coral" />
                        {displayStudioRating}
                      </span>
                    </div>

                    {displayCoachName && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-navy/5 text-navy">
                          <UserCheck className="w-3 h-3 text-coral" />
                          {studioCopy.coachLabel} {displayCoachName}
                          {rev.coach_rating ? ` · ★ ${rev.coach_rating}` : ''}
                        </span>
                      </div>
                    )}

                    {reviewVibes.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {reviewVibes.map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-white text-navy/70 border border-navy/10"
                          >
                            {getVibeTagLabel(tag, lang)}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="text-xs text-navy/80 leading-relaxed">
                      {rev.comment}
                    </p>

                    <div className="flex items-center justify-end pt-1">
                      {reportedReviewIds[rev.id] ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-navy/45">
                          <Flag className="w-3 h-3 text-coral" />
                          {studioCopy.reportedReviewBadge}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenReportModal(rev)}
                          className="inline-flex items-center gap-1 text-[10px] font-medium text-navy/40 hover:text-coral transition"
                        >
                          <Flag className="w-3 h-3" />
                          {studioCopy.reportReviewBtn}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Reclamar Perfil en móvil (debajo de reseñas) */}
        {claimProfileCard && (
          <div className="lg:hidden">{claimProfileCard}</div>
        )}
        </div>
      </div>

      {/* Modal de Registro / Inicio de Sesión para Passport, Reseñas o Promociones */}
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
                aria-label={studioCopy.closeAria}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h2
              className="text-2xl font-semibold text-navy leading-tight"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              {authPrompt === 'passport'
                ? studioCopy.modalPassportTitle
                : authPrompt === 'promo'
                ? studioCopy.modalPromoTitle
                : authPrompt === 'report'
                ? studioCopy.modalReportTitle
                : studioCopy.modalReviewTitle}
            </h2>
            <p className="text-xs text-navy/70 mt-2 leading-relaxed">
              {(authPrompt === 'passport'
                ? studioCopy.modalPassportDesc
                : authPrompt === 'promo'
                ? studioCopy.modalPromoDesc
                : authPrompt === 'report'
                ? studioCopy.modalReportDesc
                : studioCopy.modalReviewDesc
              ).replace('{studio}', studio.name)}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                href={redirectUrl}
                className="w-full py-3 px-4 rounded-xl bg-navy text-cream text-xs font-semibold text-center hover:opacity-95 transition"
              >
                {studioCopy.modalSignInBtn}
              </Link>
              <button
                onClick={() => setAuthPrompt(null)}
                className="w-full py-2.5 px-4 rounded-xl bg-white border border-navy/15 text-navy text-xs font-medium hover:bg-navy/5 transition"
              >
                {studioCopy.modalKeepExploring}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para reportar una reseña (Apple 1.2 UGC) */}
      {reportingReview && (
        <div
          className="fixed inset-0 z-50 bg-navy/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          onClick={handleCloseReportModal}
        >
          <div
            className="bg-cream w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-xl border border-navy/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coral flex items-center gap-1">
                  <Flag className="w-3 h-3" /> {studioCopy.reportModalEyebrow}
                </p>
                <h2
                  className="text-2xl font-semibold text-navy leading-tight mt-0.5"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {studioCopy.reportModalTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCloseReportModal}
                disabled={submittingReport}
                className="p-1.5 rounded-full bg-navy/5 text-navy hover:bg-navy/10 transition shrink-0"
                aria-label={studioCopy.closeAria}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reportSubmitted ? (
              <div className="bg-white rounded-2xl p-6 text-center border border-navy/10 space-y-2">
                <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-navy">
                  {studioCopy.reportSuccessTitle}
                </p>
                <p className="text-xs text-navy/60 leading-relaxed">
                  {studioCopy.reportSuccessDesc}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReviewReport} className="space-y-4">
                <p className="text-xs text-navy/65 leading-relaxed">
                  {studioCopy.reportModalSubtitle}
                </p>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-2">
                    {studioCopy.reportReasonLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: 'Spam', label: studioCopy.reportReasonSpam },
                      {
                        value: 'Contenido ofensivo',
                        label: studioCopy.reportReasonOffensive,
                      },
                      {
                        value: 'Reseña falsa',
                        label: studioCopy.reportReasonFake,
                      },
                      { value: 'Otro', label: studioCopy.reportReasonOther },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setReportReason(opt.value)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition text-left ${
                          reportReason === opt.value
                            ? 'bg-navy text-cream border-navy'
                            : 'bg-white text-navy/75 border-navy/10 hover:border-navy/30'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1.5">
                    {studioCopy.reportCommentsLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder={studioCopy.reportCommentsPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-xs text-navy focus:outline-none focus:border-navy resize-none"
                  />
                </div>

                {reportError && (
                  <p className="text-xs text-coral bg-coral/10 px-3 py-2 rounded-xl">
                    {reportError}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCloseReportModal}
                    disabled={submittingReport}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-white border border-navy/15 text-navy text-xs font-semibold hover:bg-navy/5 transition disabled:opacity-50"
                  >
                    {studioCopy.reportCancelBtn}
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-coral text-white text-xs font-semibold hover:opacity-95 transition disabled:opacity-50"
                  >
                    {submittingReport
                      ? studioCopy.reportSubmitting
                      : studioCopy.reportSubmitBtn}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <BottomNav />
    </main>
  );
}
