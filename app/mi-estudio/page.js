'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { SITE_EMAILS } from '../../lib/constants';
import { useOrzaLang, UI_COPY } from '../../lib/i18n';
import StudioLogo from '../../components/StudioLogo';
import OrzaBrandLink from '../../components/OrzaBrandLink';
import LangToggle from '../../components/LangToggle';
import BottomNav from '../../components/BottomNav';
import {
  PLAN_TIERS,
  WELLHUB_OPTIONS,
  TOTALPASS_OPTIONS,
  FITPASS_TIERS,
  DEMO_STUDIO_SLUG,
  LAST_MINUTE_MAX_WEEKLY_CAP,
  LAST_MINUTE_DEFAULT_WEEKLY_CAP,
  canSeeDemoStudios,
  isOrzaDemoStudio,
  getLastMinuteSpotsInfo,
  normalizeLastMinuteTerms,
  getEffectivePlanTier,
  normalizeExternalUrl,
  normalizeInstagramHandle,
  normalizeVibesList,
} from '../../lib/monetization';
import {
  PASSPORT_REWARD_MIN_CHECKINS,
  PASSPORT_REWARD_MAX_CHECKINS,
  PASSPORT_REWARD_DEFAULT_CHECKINS,
  normalizeStudioRewardRequired,
} from '../../lib/passportTiers';
import {
  ArrowLeft,
  Building2,
  Gift,
  Plus,
  Trash2,
  Save,
  Check,
  AlertTriangle,
  ExternalLink,
  Sparkles,
  Award,
  BadgeCheck,
  Tag,
  Users,
  Ticket,
  PauseCircle,
  PlayCircle,
  Lock,
  Mail,
  CheckCircle2,
  SlidersHorizontal,
  Zap,
  LogOut,
  Dumbbell,
  PawPrint,
  Newspaper,
  HeartPulse,
  Music,
  Ban,
} from 'lucide-react';

const FITPASS_SELECT_OPTIONS = ['No', 'Incluido', ...FITPASS_TIERS];

const PRESET_DISCIPLINES = [
  'Pilates',
  'HIIT',
  'Barre',
  'Cycling',
  'Fuerza',
  'Box',
  'Yoga',
  'Hyrox',
  'Running',
  'Funcional',
  'Recovery',
  'Lagree',
];

const PRESET_AMENITIES = [
  'Regaderas',
  'Toallas incluidas',
  'Lockers',
  'Estacionamiento',
  'Barra Café/Smoothies',
];

function getCdmxCurrentMonth() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date())
    .slice(0, 7); // Formato 'YYYY-MM'
}

export default function MyStudioPortalPage() {
  const router = useRouter();
  const { lang } = useOrzaLang();
  const t = UI_COPY[lang]?.studioPortal || UI_COPY.es.studioPortal;
  const dateLocale = lang === 'en' ? 'en-US' : 'es-MX';

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [allowDemoStudios, setAllowDemoStudios] = useState(false);
  const [ownedStudios, setOwnedStudios] = useState([]);
  const [selectedStudioId, setSelectedStudioId] = useState('');
  const [activeTab, setActiveTab] = useState('operacion'); // 'operacion' | 'coaches' | 'promociones'
  const [showPlanDetails, setShowPlanDetails] = useState(false);

  // Datos operativos y Drop-in
  const [styleVibeDraft, setStyleVibeDraft] = useState('');
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [logoUrlDraft, setLogoUrlDraft] = useState('');
  const [websiteUrlDraft, setWebsiteUrlDraft] = useState('');
  const [bookingWindowDraft, setBookingWindowDraft] = useState('');
  const [cancellationPolicyDraft, setCancellationPolicyDraft] = useState('');
  const [equipmentRequiredDraft, setEquipmentRequiredDraft] = useState(false);
  const [equipmentDetailsDraft, setEquipmentDetailsDraft] = useState('');
  const [petFriendlyDraft, setPetFriendlyDraft] = useState(false);

  // Disciplinas, Clases disponibles y Amenities
  const [disciplinesDraft, setDisciplinesDraft] = useState([]);
  const [customDisciplineInput, setCustomDisciplineInput] = useState('');
  const [classesDraft, setClassesDraft] = useState('');
  const [amenitiesDraft, setAmenitiesDraft] = useState([]);
  const [customAmenityInput, setCustomAmenityInput] = useState('');

  // Membresías operativas (interfaz simétrica: dropdown con niveles + 'No disponible')
  const [wellhubTierDraft, setWellhubTierDraft] = useState('No');
  const [wellhubRulesDraft, setWellhubRulesDraft] = useState('');
  const [totalpassTierDraft, setTotalpassTierDraft] = useState('No');
  const [totalpassRulesDraft, setTotalpassRulesDraft] = useState('');
  const [fitpassSelectDraft, setFitpassSelectDraft] = useState('No');
  const [fitpassRulesDraft, setFitpassRulesDraft] = useState('');

  // Drop-in
  const [dropinPriceDraft, setDropinPriceDraft] = useState('');
  const [dropinCurrencyDraft, setDropinCurrencyDraft] = useState('MXN');
  const [dropinUrlDraft, setDropinUrlDraft] = useState('');
  const [dropinNotesDraft, setDropinNotesDraft] = useState('');

  // Diseño de recompensas mensuales
  const [rewardDrafts, setRewardDrafts] = useState([]);
  const [newCheckins, setNewCheckins] = useState('10');
  const [newRewardTitle, setNewRewardTitle] = useState('');

  // Cortesía en Passport (public.studios: reward_enabled, reward_checkins_required, reward_title)
  const [rewardEnabledDraft, setRewardEnabledDraft] = useState(false);
  const [rewardCheckinsRequiredDraft, setRewardCheckinsRequiredDraft] = useState(
    String(PASSPORT_REWARD_DEFAULT_CHECKINS)
  );
  const [rewardTitleDraft, setRewardTitleDraft] = useState('');
  const [savingPassportPerk, setSavingPassportPerk] = useState(false);
  const [savedPassportPerk, setSavedPassportPerk] = useState(false);

  // Coaches (primary_studio_id = studio.id)
  const [coaches, setCoaches] = useState([]);
  const [newCoachName, setNewCoachName] = useState('');
  const [newCoachIg, setNewCoachIg] = useState('');
  const [newCoachDisciplines, setNewCoachDisciplines] = useState('');
  const [newCoachVibes, setNewCoachVibes] = useState('');
  const [newCoachAvatar, setNewCoachAvatar] = useState('');
  const [newCoachPlaylist, setNewCoachPlaylist] = useState('');
  const [savingCoach, setSavingCoach] = useState(false);

  // Promociones y cupones (studio_promotions) + reclamos (promotion_claims) + Spot News
  const [promotions, setPromotions] = useState([]);
  const [recentClaims, setRecentClaims] = useState([]);
  const [studioSpotNews, setStudioSpotNews] = useState([]);
  const [promoType, setPromoType] = useState('promo');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDiscountLabel, setPromoDiscountLabel] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoDescription, setPromoDescription] = useState('');
  const [promoTerms, setPromoTerms] = useState('');
  const [promoValidUntil, setPromoValidUntil] = useState('');
  const [promoMaxRedemptions, setPromoMaxRedemptions] = useState('');
  const [savingPromo, setSavingPromo] = useState(false);

  // Gestión Last Minute (exclusivo Orza Demo Studio + demo/admin)
  const [lmDiscountDraft, setLmDiscountDraft] = useState('25% OFF');
  const [lmCodeDraft, setLmCodeDraft] = useState('ORZALAST25');
  const [lmMaxDraft, setLmMaxDraft] = useState(
    String(LAST_MINUTE_DEFAULT_WEEKLY_CAP)
  );
  const [lmTermsDraft, setLmTermsDraft] = useState(
    'Válido al reservar directo dentro de las 4 horas previas a la clase · Expira en 4 h.'
  );
  const [lmActiveDraft, setLmActiveDraft] = useState(true);
  const [savingLastMinute, setSavingLastMinute] = useState(false);
  const [savedLastMinute, setSavedLastMinute] = useState(false);

  // Métricas REALES del mes actual (is_demo = false)
  const [monthCheckinsCount, setMonthCheckinsCount] = useState(0);
  const [monthUniqueUsersCount, setMonthUniqueUsersCount] = useState(0);
  const [monthRedemptionsCount, setMonthRedemptionsCount] = useState(0);
  const [monthPromoClaimsCount, setMonthPromoClaimsCount] = useState(0);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const activeStudio =
    ownedStudios.find((s) => s.id === selectedStudioId) || null;
  const effectivePlan = getEffectivePlanTier(activeStudio);
  const isPaidPlan = effectivePlan === 'partner' || effectivePlan === 'featured';

  async function loadStudioRelatedData(
    studioId,
    allowDemoFlag = allowDemoStudios
  ) {
    if (!studioId) {
      setMonthCheckinsCount(0);
      setMonthUniqueUsersCount(0);
      setMonthRedemptionsCount(0);
      setMonthPromoClaimsCount(0);
      setCoaches([]);
      setPromotions([]);
      setRecentClaims([]);
      setStudioSpotNews([]);
      return;
    }

    const currentMonth = getCdmxCurrentMonth();

    let spotNewsQuery = supabase
      .from('spot_news')
      .select('*')
      .eq('studio_id', studioId)
      .order('created_at', { ascending: false });

    if (!allowDemoFlag) {
      spotNewsQuery = spotNewsQuery.or('is_demo.is.null,is_demo.eq.false');
    }

    const [
      entriesRes,
      redemptionsRes,
      coachesRes,
      promosRes,
      claimsRes,
      spotNewsRes,
    ] = await Promise.all([
      // Regla AGENT_RULES.md §1.2: excluir SIEMPRE is_demo = true en métricas reales
      supabase
        .from('passport_entries')
        .select('user_id, visited_date')
        .eq('studio_id', studioId)
        .or('is_demo.is.null,is_demo.eq.false'),
      supabase
        .from('reward_redemptions')
        .select('id, reward_month')
        .eq('studio_id', studioId)
        .eq('reward_month', currentMonth),
      supabase
        .from('coaches')
        .select('*')
        .eq('primary_studio_id', studioId)
        .order('is_active', { ascending: false })
        .order('name', { ascending: true }),
      supabase
        .from('studio_promotions')
        .select('*')
        .eq('studio_id', studioId)
        .order('created_at', { ascending: false }),
      supabase
        .from('promotion_claims')
        .select(
          'id, promotion_id, user_id, claimed_at, redeemed_at, expires_at, status'
        )
        .eq('studio_id', studioId)
        .order('claimed_at', { ascending: false })
        .limit(200),
      spotNewsQuery,
    ]);

    const monthEntries = (entriesRes.data || []).filter(
      (e) =>
        typeof e.visited_date === 'string' &&
        e.visited_date.startsWith(currentMonth)
    );
    const uniqueUsers = new Set(
      monthEntries.map((e) => e.user_id).filter(Boolean)
    );

    const claimsList = claimsRes.data || [];
    const monthClaims = claimsList.filter(
      (c) =>
        typeof c.claimed_at === 'string' && c.claimed_at.startsWith(currentMonth)
    );

    setMonthCheckinsCount(monthEntries.length);
    setMonthUniqueUsersCount(uniqueUsers.size);
    setMonthRedemptionsCount((redemptionsRes.data || []).length);
    setMonthPromoClaimsCount(monthClaims.length);

    const loadedPromos = promosRes.data || [];
    setCoaches(coachesRes.data || []);
    setPromotions(loadedPromos);
    setRecentClaims(claimsList);
    setStudioSpotNews(
      (spotNewsRes.data || []).filter((item) => allowDemoFlag || !item.is_demo)
    );

    const existingLm =
      loadedPromos.find((p) => p.type === 'last_minute') || null;
    if (existingLm) {
      setLmDiscountDraft(existingLm.discount_label || '25% OFF');
      setLmCodeDraft(existingLm.coupon_code || 'ORZALAST25');
      setLmMaxDraft(
        String(
          Math.min(
            LAST_MINUTE_MAX_WEEKLY_CAP,
            Math.max(
              1,
              Number(existingLm.max_redemptions) || LAST_MINUTE_DEFAULT_WEEKLY_CAP
            )
          )
        )
      );
      setLmTermsDraft(
        normalizeLastMinuteTerms(
          existingLm.terms,
          'Válido al reservar directo dentro de las 4 horas previas a la clase · Expira en 4 h.'
        )
      );
      setLmActiveDraft(Boolean(existingLm.is_active));
    } else {
      setLmDiscountDraft('25% OFF');
      setLmCodeDraft('ORZALAST25');
      setLmMaxDraft(String(LAST_MINUTE_DEFAULT_WEEKLY_CAP));
      setLmTermsDraft(
        'Válido al reservar directo dentro de las 4 horas previas a la clase · Expira en 4 h.'
      );
      setLmActiveDraft(true);
    }
  }

  function syncDraftsFromStudio(studio) {
    if (!studio) {
      setRewardDrafts([]);
      setStyleVibeDraft('');
      return;
    }

    const list = Array.isArray(studio.monthly_rewards)
      ? studio.monthly_rewards.map((item) => ({
          checkins: Number(item.checkins) || 10,
          reward: String(item.reward || ''),
        }))
      : [];

    setRewardDrafts(list);
    setStyleVibeDraft(studio.style_vibe || '');
    setImageUrlDraft(studio.image_url || '');
    setLogoUrlDraft(studio.logo_url || '');
    setWebsiteUrlDraft(studio.website_url || '');
    setBookingWindowDraft(studio.booking_window || '');
    setCancellationPolicyDraft(studio.cancellation_policy || '');
    setEquipmentRequiredDraft(Boolean(studio.equipment_required));
    setEquipmentDetailsDraft(studio.equipment_details || '');
    setPetFriendlyDraft(Boolean(studio.pet_friendly));

    setDisciplinesDraft(
      Array.isArray(studio.disciplines)
        ? studio.disciplines.map((d) => String(d || '').trim()).filter(Boolean)
        : []
    );
    setCustomDisciplineInput('');
    setClassesDraft(
      Array.isArray(studio.classes) ? studio.classes.join(', ') : ''
    );
    setAmenitiesDraft(
      Array.isArray(studio.amenities)
        ? studio.amenities.map((a) => String(a || '').trim()).filter(Boolean)
        : []
    );
    setCustomAmenityInput('');

    setWellhubTierDraft(studio.wellhub_tier || 'No');
    setWellhubRulesDraft(studio.wellhub_rules || '');
    setTotalpassTierDraft(studio.totalpass_tier || 'No');
    setTotalpassRulesDraft(studio.totalpass_rules || '');
    setFitpassSelectDraft(
      studio.fitpass_accepted ? studio.fitpass_tier || 'Incluido' : 'No'
    );
    setFitpassRulesDraft(studio.fitpass_rules || '');

    setDropinPriceDraft(
      studio.dropin_price !== null && studio.dropin_price !== undefined
        ? String(studio.dropin_price)
        : ''
    );
    setDropinCurrencyDraft(studio.dropin_currency || 'MXN');
    setDropinUrlDraft(studio.dropin_url || '');
    setDropinNotesDraft(studio.dropin_notes || '');

    setRewardEnabledDraft(studio.reward_enabled === true);
    setRewardCheckinsRequiredDraft(
      String(normalizeStudioRewardRequired(studio.reward_checkins_required))
    );
    setRewardTitleDraft(studio.reward_title || '');
  }

  async function loadOwnerPortal() {
    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      setUserId(null);
      setOwnedStudios([]);
      setLoading(false);
      return;
    }

    setUserId(session.user.id);

    const STUDIO_PORTAL_COLUMNS = '*';

    const [profileRes, ownedStudiosRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, role')
        .eq('id', session.user.id)
        .single(),
      supabase
        .from('studios')
        .select(STUDIO_PORTAL_COLUMNS)
        .eq('owner_id', session.user.id)
        .order('name', { ascending: true }),
    ]);

    const profile = profileRes.data || null;
    const role = String(profile?.role || '').trim().toLowerCase();
    const isAdmin = role === 'admin_1' || role === 'admin';
    setIsAdminUser(isAdmin);

    const allowDemo = canSeeDemoStudios(session.user, profile);
    setAllowDemoStudios(allowDemo);
    const email = String(session.user.email || profile?.email || '')
      .trim()
      .toLowerCase();
    const canManageDemoStudio =
      allowDemo &&
      (isAdmin ||
        role === 'demo_studio' ||
        email === 'demo.studio@orzaguide.com' ||
        session.user.id === 'd8ce60fb-33ff-400b-99e8-16fbd782a5b3');

    let list = (ownedStudiosRes.data || []).filter(
      (s) => allowDemo || !s.is_demo
    );

    if (
      canManageDemoStudio &&
      !list.some((s) => s.slug === DEMO_STUDIO_SLUG || s.is_demo)
    ) {
      const { data: demoStudio } = await supabase
        .from('studios')
        .select(STUDIO_PORTAL_COLUMNS)
        .eq('slug', DEMO_STUDIO_SLUG)
        .maybeSingle();

      if (demoStudio) {
        list = [...list, demoStudio];
      }
    }

    setOwnedStudios(list);

    if (list.length > 0) {
      const first = list[0];
      setSelectedStudioId(first.id);
      syncDraftsFromStudio(first);
      await loadStudioRelatedData(first.id, allowDemo);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadOwnerPortal();
  }, []);

  async function handleSelectStudio(nextId) {
    setSelectedStudioId(nextId);
    setSavedNotice(false);
    const st = ownedStudios.find((item) => item.id === nextId) || null;
    syncDraftsFromStudio(st);
    await loadStudioRelatedData(nextId);
  }

  function handleAddRewardTier(e) {
    e.preventDefault();
    const parsedCheckins = parseInt(newCheckins, 10);
    const trimmedReward = newRewardTitle.trim();

    if (!parsedCheckins || parsedCheckins < 1 || !trimmedReward) {
      alert('Indica un número válido de check-ins y el nombre de la recompensa.');
      return;
    }

    const updated = [
      ...rewardDrafts,
      { checkins: parsedCheckins, reward: trimmedReward },
    ].sort((a, b) => Number(a.checkins) - Number(b.checkins));

    setRewardDrafts(updated);
    setNewRewardTitle('');
  }

  function handleUpdateTierField(index, field, value) {
    setRewardDrafts((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? {
              ...item,
              [field]:
                field === 'checkins'
                  ? Math.max(1, parseInt(value || '1', 10))
                  : value,
            }
          : item
      )
    );
  }

  function handleRemoveTier(index) {
    setRewardDrafts((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleToggleDiscipline(item) {
    setDisciplinesDraft((prev) =>
      prev.includes(item) ? prev.filter((d) => d !== item) : [...prev, item]
    );
  }

  function handleAddCustomDiscipline() {
    const clean = customDisciplineInput.trim();
    if (!clean) return;
    setDisciplinesDraft((prev) =>
      prev.some((d) => d.toLowerCase() === clean.toLowerCase())
        ? prev
        : [...prev, clean]
    );
    setCustomDisciplineInput('');
  }

  function handleToggleAmenity(item) {
    setAmenitiesDraft((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  }

  function handleAddCustomAmenity() {
    const clean = customAmenityInput.trim();
    if (!clean) return;
    setAmenitiesDraft((prev) =>
      prev.some((a) => a.toLowerCase() === clean.toLowerCase())
        ? prev
        : [...prev, clean]
    );
    setCustomAmenityInput('');
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/perfil');
  }

  async function handleSaveStudioConfig() {
    if (!activeStudio || !userId) return;

    const parsedDropin =
      dropinPriceDraft.trim() === '' ? null : Number(dropinPriceDraft);
    if (
      parsedDropin !== null &&
      (Number.isNaN(parsedDropin) || parsedDropin < 0)
    ) {
      alert('El precio de clase suelta debe ser un número válido mayor o igual a 0.');
      return;
    }

    const cleanedRewards = rewardDrafts
      .map((item) => ({
        checkins: Math.max(1, Number(item.checkins) || 1),
        reward: String(item.reward || '').trim(),
      }))
      .filter((item) => item.reward.length > 0)
      .sort((a, b) => a.checkins - b.checkins);

    const cleanedDisciplines = Array.from(
      new Set(disciplinesDraft.map((d) => String(d || '').trim()).filter(Boolean))
    );
    const cleanedClasses = Array.from(
      new Set(
        classesDraft
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
      )
    );
    const cleanedAmenities = Array.from(
      new Set(amenitiesDraft.map((a) => String(a || '').trim()).filter(Boolean))
    );

    const isFitpassAccepted = fitpassSelectDraft !== 'No';
    const resolvedFitpassTier =
      !isFitpassAccepted || fitpassSelectDraft === 'Incluido'
        ? null
        : fitpassSelectDraft;

    const payload = {
      monthly_rewards: cleanedRewards,
      style_vibe: styleVibeDraft.trim() || null,
      disciplines: cleanedDisciplines,
      classes: cleanedClasses,
      amenities: cleanedAmenities,
      image_url: imageUrlDraft.trim() || null,
      logo_url: logoUrlDraft.trim() || null,
      website_url: websiteUrlDraft.trim() || null,
      booking_window: bookingWindowDraft.trim() || null,
      cancellation_policy: cancellationPolicyDraft.trim() || null,
      equipment_required: Boolean(equipmentRequiredDraft),
      equipment_details: equipmentDetailsDraft.trim() || null,
      pet_friendly: Boolean(petFriendlyDraft),
      wellhub_tier: wellhubTierDraft || 'No',
      wellhub_rules: wellhubRulesDraft.trim() || null,
      totalpass_tier: totalpassTierDraft || 'No',
      totalpass_rules: totalpassRulesDraft.trim() || null,
      fitpass_accepted: isFitpassAccepted,
      fitpass_tier: resolvedFitpassTier,
      fitpass_rules: fitpassRulesDraft.trim() || null,
      dropin_price: parsedDropin,
      dropin_currency: (dropinCurrencyDraft || 'MXN').trim().toUpperCase(),
      dropin_url: dropinUrlDraft.trim() || null,
      dropin_notes: dropinNotesDraft.trim() || null,
    };

    setSaving(true);
    setSavedNotice(false);

    let updateQuery = supabase
      .from('studios')
      .update(payload)
      .eq('id', activeStudio.id);

    if (!isAdminUser) {
      updateQuery = updateQuery.eq('owner_id', userId);
    }

    const { error } = await updateQuery;

    setSaving(false);

    if (error) {
      alert('No se pudieron guardar los cambios: ' + error.message);
      return;
    }

    setRewardDrafts(cleanedRewards);
    setOwnedStudios((prev) =>
      prev.map((s) => (s.id === activeStudio.id ? { ...s, ...payload } : s))
    );
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  }

  async function handleSavePassportPerk(e) {
    e.preventDefault();
    if (!activeStudio || !userId) return;

    const parsedCheckins = parseInt(rewardCheckinsRequiredDraft, 10);
    if (
      Number.isNaN(parsedCheckins) ||
      parsedCheckins < PASSPORT_REWARD_MIN_CHECKINS ||
      parsedCheckins > PASSPORT_REWARD_MAX_CHECKINS
    ) {
      alert(t.passportPerkInvalidCheckins);
      return;
    }

    const cleanTitle = rewardTitleDraft.trim();
    if (rewardEnabledDraft && !cleanTitle) {
      alert(t.passportPerkMissingTitle);
      return;
    }

    const perkPayload = {
      reward_enabled: Boolean(rewardEnabledDraft),
      reward_checkins_required: parsedCheckins,
      reward_title: cleanTitle || null,
    };

    setSavingPassportPerk(true);
    setSavedPassportPerk(false);

    let updateQuery = supabase
      .from('studios')
      .update(perkPayload)
      .eq('id', activeStudio.id);

    if (!isAdminUser) {
      updateQuery = updateQuery.eq('owner_id', userId);
    }

    const { error } = await updateQuery;
    setSavingPassportPerk(false);

    if (error) {
      alert(t.passportPerkSaveError + error.message);
      return;
    }

    setRewardCheckinsRequiredDraft(String(parsedCheckins));
    setOwnedStudios((prev) =>
      prev.map((s) =>
        s.id === activeStudio.id ? { ...s, ...perkPayload } : s
      )
    );
    setSavedPassportPerk(true);
    setTimeout(() => setSavedPassportPerk(false), 2500);
  }

  async function handleAddCoach(e) {
    e.preventDefault();
    if (!activeStudio || !newCoachName.trim()) return;

    const disciplinesArr = newCoachDisciplines
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);
    const vibesArr = newCoachVibes
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    const cleanIg = normalizeInstagramHandle(newCoachIg);
    const trimmedPlaylist = newCoachPlaylist.trim();
    const cleanPlaylistUrl = trimmedPlaylist
      ? normalizeExternalUrl(trimmedPlaylist)
      : null;

    if (trimmedPlaylist && !cleanPlaylistUrl) {
      alert(
        'Ingresa una URL válida de playlist (Spotify o Apple Music, ej. https://open.spotify.com/...).'
      );
      return;
    }

    const basePayload = {
      primary_studio_id: activeStudio.id,
      name: newCoachName.trim(),
      instagram_handle: cleanIg || null,
      disciplines: disciplinesArr,
      vibes: vibesArr,
      avatar_url: newCoachAvatar.trim() || null,
      is_active: true,
    };

    setSavingCoach(true);
    let insertPayload = cleanPlaylistUrl
      ? { ...basePayload, playlist_url: cleanPlaylistUrl }
      : basePayload;

    let { data: created, error } = await supabase
      .from('coaches')
      .insert(insertPayload)
      .select('*')
      .single();

    // Fallback seguro si la columna playlist_url aún no existe en BD
    if (
      error &&
      cleanPlaylistUrl &&
      (error.code === '42703' ||
        error.code === 'PGRST204' ||
        /playlist_url/i.test(String(error.message || '')))
    ) {
      const retryRes = await supabase
        .from('coaches')
        .insert(basePayload)
        .select('*')
        .single();
      created = retryRes.data;
      error = retryRes.error;
    }

    setSavingCoach(false);

    if (error) {
      alert('No se pudo agregar el coach: ' + error.message);
      return;
    }

    if (created) {
      setCoaches((prev) => [created, ...prev]);
    }
    setNewCoachName('');
    setNewCoachIg('');
    setNewCoachDisciplines('');
    setNewCoachVibes('');
    setNewCoachAvatar('');
    setNewCoachPlaylist('');
  }

  async function handleToggleCoachActive(coach) {
    if (!activeStudio) return;
    const nextActive = !coach.is_active;
    const { error } = await supabase
      .from('coaches')
      .update({ is_active: nextActive })
      .eq('id', coach.id)
      .eq('primary_studio_id', activeStudio.id);

    if (error) {
      alert('No se pudo actualizar el estado del coach: ' + error.message);
      return;
    }

    setCoaches((prev) =>
      prev.map((c) => (c.id === coach.id ? { ...c, is_active: nextActive } : c))
    );
  }

  async function handleDeleteCoach(coach) {
    if (!activeStudio) return;
    const ok = window.confirm(
      `¿Eliminar a ${coach.name} del catálogo de coaches? Las reseñas existentes de la comunidad se conservarán intactas.`
    );
    if (!ok) return;

    const { error } = await supabase
      .from('coaches')
      .delete()
      .eq('id', coach.id)
      .eq('primary_studio_id', activeStudio.id);

    if (error) {
      alert('No se pudo eliminar el coach: ' + error.message);
      return;
    }

    setCoaches((prev) => prev.filter((c) => c.id !== coach.id));
  }

  async function handleCreatePromotion(e) {
    e.preventDefault();
    if (!activeStudio || !promoTitle.trim()) return;

    const activePromosCount = promotions.filter((p) => p.is_active).length;

    // Gating por plan B2B: Free permite hasta 1 promoción básica; Partner/Featured habilitan cupones e ilimitadas
    if (!isPaidPlan && activePromosCount >= 1) {
      alert(
        'El plan Free permite hasta 1 promoción activa. Sube a Partner o Featured para publicar promociones y cupones ilimitados.'
      );
      return;
    }
    if (!isPaidPlan && promoType !== 'promo') {
      alert(
        'Los cupones con código y ofertas de Primera Clase están disponibles en planes Partner y Featured.'
      );
      return;
    }

    const parsedMax =
      promoMaxRedemptions.trim() === ''
        ? null
        : parseInt(promoMaxRedemptions, 10);
    if (parsedMax !== null && (Number.isNaN(parsedMax) || parsedMax < 1)) {
      alert('El límite máximo de canjes debe ser un entero positivo.');
      return;
    }
    if (
      promoType === 'last_minute' &&
      parsedMax !== null &&
      parsedMax > LAST_MINUTE_MAX_WEEKLY_CAP
    ) {
      alert(
        `El cupo semanal de Last Minute tiene un tope máximo de ${LAST_MINUTE_MAX_WEEKLY_CAP} spots por semana.`
      );
      return;
    }

    const effectiveMaxRedemptions =
      promoType === 'last_minute'
        ? Math.min(
            LAST_MINUTE_MAX_WEEKLY_CAP,
            parsedMax || LAST_MINUTE_DEFAULT_WEEKLY_CAP
          )
        : isPaidPlan
        ? parsedMax
        : null;

    const validUntilIso = promoValidUntil
      ? new Date(`${promoValidUntil}T23:59:59-06:00`).toISOString()
      : null;

    setSavingPromo(true);
    const { data: created, error } = await supabase
      .from('studio_promotions')
      .insert({
        studio_id: activeStudio.id,
        type: isPaidPlan ? promoType : 'promo',
        title: promoTitle.trim(),
        discount_label: promoDiscountLabel.trim() || null,
        coupon_code: isPaidPlan && promoCode.trim() ? promoCode.trim().toUpperCase() : null,
        description: promoDescription.trim() || null,
        terms: promoTerms.trim() || null,
        valid_until: validUntilIso,
        max_redemptions: effectiveMaxRedemptions,
        is_active: true,
      })
      .select('*')
      .single();

    setSavingPromo(false);

    if (error) {
      alert('No se pudo crear la promoción: ' + error.message);
      return;
    }

    if (created) {
      setPromotions((prev) => [created, ...prev]);
    }
    setPromoTitle('');
    setPromoDiscountLabel('');
    setPromoCode('');
    setPromoDescription('');
    setPromoTerms('');
    setPromoValidUntil('');
    setPromoMaxRedemptions('');
  }

  async function handleTogglePromotionActive(promo) {
    if (!activeStudio) return;
    const nextActive = !promo.is_active;

    if (!nextActive) {
      const ok = window.confirm(
        `¿Dar de baja / cancelar la promoción "${promo.title}"? Dejará de mostrarse como activa en tu ficha pública.`
      );
      if (!ok) return;
    }

    if (nextActive && !isPaidPlan) {
      const otherActiveCount = promotions.filter(
        (p) => p.is_active && p.id !== promo.id
      ).length;
      if (otherActiveCount >= 1) {
        alert(
          'Tu plan Free solo permite 1 promoción activa a la vez. Da de baja la anterior o sube a Partner.'
        );
        return;
      }
    }

    const { error } = await supabase
      .from('studio_promotions')
      .update({ is_active: nextActive })
      .eq('id', promo.id)
      .eq('studio_id', activeStudio.id);

    if (error) {
      alert('No se pudo actualizar la promoción: ' + error.message);
      return;
    }

    setPromotions((prev) =>
      prev.map((p) => (p.id === promo.id ? { ...p, is_active: nextActive } : p))
    );
    if (promo.type === 'last_minute') {
      setLmActiveDraft(nextActive);
    }
  }

  async function handleSaveLastMinute(e) {
    e.preventDefault();
    if (!activeStudio || !(allowDemoStudios && isOrzaDemoStudio(activeStudio))) {
      return;
    }

    const parsedCap = parseInt(lmMaxDraft, 10);
    if (
      Number.isNaN(parsedCap) ||
      parsedCap < 1 ||
      parsedCap > LAST_MINUTE_MAX_WEEKLY_CAP
    ) {
      alert(
        `El cupo semanal debe ser un número entre 1 y ${LAST_MINUTE_MAX_WEEKLY_CAP} spots por semana.`
      );
      return;
    }

    const cleanCode = lmCodeDraft.trim().toUpperCase() || 'ORZALAST25';
    const cleanDiscount = lmDiscountDraft.trim() || '25% OFF';
    const cleanTerms =
      lmTermsDraft.trim() ||
      'Válido al reservar directo dentro de las 4 horas previas a la clase · Expira en 4 h.';

    const existingLm =
      promotions.find((p) => p.type === 'last_minute') || null;

    setSavingLastMinute(true);
    setSavedLastMinute(false);

    if (existingLm) {
      const { data: updated, error } = await supabase
        .from('studio_promotions')
        .update({
          discount_label: cleanDiscount,
          coupon_code: cleanCode,
          max_redemptions: parsedCap,
          terms: cleanTerms,
          is_active: Boolean(lmActiveDraft),
        })
        .eq('id', existingLm.id)
        .eq('studio_id', activeStudio.id)
        .select('*')
        .single();

      setSavingLastMinute(false);

      if (error) {
        alert('No se pudo actualizar Last Minute: ' + error.message);
        return;
      }

      if (updated) {
        setPromotions((prev) =>
          prev.map((p) => (p.id === updated.id ? updated : p))
        );
      }
    } else {
      const { data: created, error } = await supabase
        .from('studio_promotions')
        .insert({
          studio_id: activeStudio.id,
          type: 'last_minute',
          title: 'Last Minute · Reserva directa',
          discount_label: cleanDiscount,
          coupon_code: cleanCode,
          max_redemptions: parsedCap,
          terms: cleanTerms,
          is_active: Boolean(lmActiveDraft),
        })
        .select('*')
        .single();

      setSavingLastMinute(false);

      if (error) {
        alert('No se pudo crear Last Minute: ' + error.message);
        return;
      }

      if (created) {
        setPromotions((prev) => [created, ...prev]);
      }
    }

    setSavedLastMinute(true);
    setTimeout(() => setSavedLastMinute(false), 2500);
  }

  async function handleDeletePromotion(promo) {
    if (!activeStudio) return;
    const ok = window.confirm(`¿Eliminar la promoción "${promo.title}"?`);
    if (!ok) return;

    const { error } = await supabase
      .from('studio_promotions')
      .delete()
      .eq('id', promo.id)
      .eq('studio_id', activeStudio.id);

    if (error) {
      alert('No se pudo eliminar la promoción: ' + error.message);
      return;
    }

    setPromotions((prev) => prev.filter((p) => p.id !== promo.id));
  }

  if (loading) {
    return (
      <main className="max-w-md mx-auto min-h-screen px-4 py-16 text-center text-sm text-navy/50">
        {t.loading}
      </main>
    );
  }

  if (!userId || ownedStudios.length === 0) {
    return (
      <main className="max-w-md md:max-w-4xl mx-auto min-h-screen px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
        <div className="flex md:hidden items-center justify-between gap-2 mb-10">
          <OrzaBrandLink variant="compact" />
          <LangToggle />
        </div>
        <div className="text-center">
          <AlertTriangle className="w-10 h-10 text-coral mx-auto mb-3" />
          <h1
            className="text-2xl font-semibold text-navy mb-2"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.gateTitle}
          </h1>
          <p className="text-xs text-navy/65 max-w-xs mx-auto leading-relaxed mb-6">
            {!userId ? t.gateGuestDesc : t.gateNoStudioDesc}
          </p>
          <Link
            href="/perfil"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-navy text-cream text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {t.goToProfile}
          </Link>
        </div>
        <BottomNav />
      </main>
    );
  }

  const currentMonthLabel = getCdmxCurrentMonth();
  const planMeta = PLAN_TIERS[effectivePlan] || PLAN_TIERS.free;
  const promosById = promotions.reduce((acc, p) => {
    acc[p.id] = p;
    return acc;
  }, {});
  const allDisciplineChips = Array.from(
    new Set([...PRESET_DISCIPLINES, ...disciplinesDraft])
  );
  const allAmenityChips = Array.from(
    new Set([...PRESET_AMENITIES, ...amenitiesDraft])
  );

  const upgradeMailto = `mailto:${SITE_EMAILS.studios}?subject=${encodeURIComponent(
    `Activar Plan Partner/Featured: ${activeStudio?.name || 'Mi Estudio'}`
  )}&body=${encodeURIComponent(
    `Hola equipo de Orza,\n\nMe interesa activar el plan Partner o Featured para ${activeStudio?.name || ''} (${activeStudio?.zone || ''}).\n\n¡Gracias!`
  )}`;

  const spotNewsFeatureMailto = `mailto:${SITE_EMAILS.studios}?subject=${encodeURIComponent(
    `Solicitar feature en Spot News: ${activeStudio?.name || 'Mi Estudio'}`
  )}&body=${encodeURIComponent(
    `Hola equipo editorial de Orza,\n\nSomos ${activeStudio?.name || ''} (${activeStudio?.zone || ''}) y nos gustaría proponer una aparición en Spot News (Promos & Drops o Recovery & Salud).\n\nDetalles de nuestra propuesta:\n- \n\n¡Gracias!`
  )}`;

  return (
    <main className="max-w-md md:max-w-4xl mx-auto min-h-screen px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:pb-12 space-y-5">
      {/* Header */}
      <header>
        <div className="flex md:hidden items-center justify-between gap-2 mb-3">
          <OrzaBrandLink variant="compact" />
          <div className="flex items-center gap-2.5">
            <LangToggle />
            {isAdminUser && (
              <Link
                href="/perfil"
                className="inline-flex items-center gap-1 text-xs font-medium text-navy/60 hover:text-navy transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> {t.profileLink}
              </Link>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 text-xs font-medium text-navy/55 hover:text-coral transition"
            >
              <LogOut className="w-3.5 h-3.5" /> {t.signOut}
            </button>
          </div>
        </div>
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-coral text-[10px] font-bold uppercase tracking-[0.2em] mb-1">
              <Building2 className="w-3.5 h-3.5" /> {t.portalEyebrow} ·{' '}
              {currentMonthLabel}
            </div>
            <h1
              className="text-3xl md:text-4xl font-semibold text-navy leading-none"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              {t.pageTitle}
            </h1>
          </div>
          <div className="hidden md:flex items-center gap-2.5">
            {isAdminUser && (
              <Link
                href="/perfil"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-navy/10 text-xs font-medium text-navy/70 hover:text-navy transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> {t.profileLink}
              </Link>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-navy/10 text-xs font-medium text-navy/65 hover:text-coral hover:border-coral/40 transition"
            >
              <LogOut className="w-3.5 h-3.5" /> {t.signOut}
            </button>
          </div>
        </div>
      </header>

      {/* Selector de sucursal si el dueño administra más de un estudio */}
      {ownedStudios.length > 1 && (
        <div className="bg-white rounded-2xl p-3.5 border border-navy/10 shadow-xs">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/50 mb-1.5">
            {t.managedBranch}
          </label>
          <select
            value={selectedStudioId}
            onChange={(e) => handleSelectStudio(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-cream/70 border border-navy/10 text-xs font-semibold text-navy outline-none"
          >
            {ownedStudios.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name} — {st.zone}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Encabezado de sede activa + Plan B2B actual */}
      {activeStudio && (
        <div className="bg-navy text-cream rounded-2xl p-4 space-y-3 shadow-sm">
          <div className="flex items-center gap-3">
            <StudioLogo
              studio={{
                ...activeStudio,
                logo_url: logoUrlDraft.trim() || activeStudio.logo_url,
              }}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-[0.16em] text-cream/60 truncate">
                {activeStudio.zone}
              </p>
              <p className="text-base font-semibold truncate mt-0.5">
                {activeStudio.name}
              </p>
            </div>
          </div>

          <Link
            href={`/studio/${activeStudio.slug}`}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-cream text-navy text-xs font-semibold hover:opacity-95 transition"
          >
            {t.viewPublicListing} <ExternalLink className="w-3.5 h-3.5 text-coral" />
          </Link>

          <div className="pt-3 border-t border-cream/15 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    effectivePlan === 'featured'
                      ? 'bg-coral text-white'
                      : effectivePlan === 'partner'
                      ? 'bg-sky text-navy'
                      : 'bg-cream/15 text-cream'
                  }`}
                >
                  {effectivePlan === 'featured' ? (
                    <Award className="w-3 h-3" />
                  ) : effectivePlan === 'partner' ? (
                    <BadgeCheck className="w-3 h-3" />
                  ) : null}
                  {t.planPrefix} {planMeta.label}
                </span>
                {activeStudio.featured_until && effectivePlan === 'featured' && (
                  <span className="text-[10px] text-cream/70">
                    {t.untilPrefix}{' '}
                    {new Date(activeStudio.featured_until).toLocaleDateString(
                      dateLocale,
                      { day: 'numeric', month: 'short', year: 'numeric' }
                    )}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-cream/75 mt-1 leading-snug">
                {lang === 'en' ? planMeta.summaryEn || planMeta.summary : planMeta.summary}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowPlanDetails((prev) => !prev)}
              className="text-[11px] font-semibold text-cream/90 underline shrink-0"
            >
              {showPlanDetails ? t.hidePlans : t.viewPlans}
            </button>
          </div>

          {showPlanDetails && (
            <div className="pt-2 space-y-2">
              {['free', 'partner', 'featured'].map((tierKey) => {
                const info = PLAN_TIERS[tierKey];
                const isCurrent = effectivePlan === tierKey;
                const benefitsList =
                  lang === 'en' ? info.benefitsEn || info.benefits : info.benefits;
                return (
                  <div
                    key={tierKey}
                    className={`p-3 rounded-xl border text-xs ${
                      isCurrent
                        ? 'bg-cream/15 border-coral/60'
                        : 'bg-white/5 border-cream/10'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-cream">
                        {info.label}
                      </span>
                      {isCurrent && (
                        <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-coral text-white">
                          {t.currentPlanBadge}
                        </span>
                      )}
                    </div>
                    <ul className="space-y-1 text-[11px] text-cream/80">
                      {benefitsList.map((b) => (
                        <li key={b} className="flex items-start gap-1.5">
                          <Check className="w-3 h-3 text-coral shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}

              {effectivePlan !== 'featured' && (
                <a
                  href={upgradeMailto}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-coral text-white text-xs font-semibold hover:opacity-95 transition"
                >
                  <Mail className="w-3.5 h-3.5" /> {t.requestUpgrade}
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Métricas reales del mes en curso (siempre is_demo = false) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-white rounded-2xl p-3 border border-navy/5 shadow-sm">
          <p className="text-xl font-bold text-navy leading-none">
            {monthCheckinsCount}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-navy/55 mt-1.5">
            {t.metricCheckins}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-3 border border-navy/5 shadow-sm">
          <p className="text-xl font-bold text-navy leading-none">
            {monthUniqueUsersCount}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-navy/55 mt-1.5">
            {t.metricAthletes}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-3 border border-navy/5 shadow-sm">
          <p className="text-xl font-bold text-coral leading-none">
            {monthRedemptionsCount}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-navy/55 mt-1.5">
            {t.metricRedemptions}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-3 border border-navy/5 shadow-sm">
          <p className="text-xl font-bold text-navy leading-none">
            {monthPromoClaimsCount}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-navy/55 mt-1.5">
            {t.metricCoupons}
          </p>
        </div>
      </section>

      {/* Selector de pestaña del Portal B2B */}
      <div className="grid grid-cols-3 rounded-xl bg-white p-1 border border-navy/10 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('operacion')}
          className={`py-2 rounded-lg text-[11px] font-semibold transition flex items-center justify-center gap-1 ${
            activeTab === 'operacion' ? 'bg-navy text-cream' : 'text-navy/60'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" /> {t.tabOperation}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('coaches')}
          className={`py-2 rounded-lg text-[11px] font-semibold transition flex items-center justify-center gap-1 ${
            activeTab === 'coaches' ? 'bg-navy text-cream' : 'text-navy/60'
          }`}
        >
          <Users className="w-3.5 h-3.5" /> {t.tabCoaches} ({coaches.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('promociones')}
          className={`py-2 rounded-lg text-[11px] font-semibold transition flex items-center justify-center gap-1 ${
            activeTab === 'promociones' ? 'bg-navy text-cream' : 'text-navy/60'
          }`}
        >
          <Ticket className="w-3.5 h-3.5" /> {t.tabPromos} ({promotions.length})
        </button>
      </div>

      {/* PESTAÑA 1: DATOS OPERATIVOS + DROP-IN + MEMBRESÍAS */}
      {activeTab === 'operacion' && (
        <div className="space-y-4">
          {/* Bloque Drop-in */}
          <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-navy">
                <Tag className="w-4 h-4 text-coral shrink-0" />
                <h2
                  className="text-xl font-semibold leading-none"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {t.dropinTitle}
                </h2>
              </div>
              {isPaidPlan && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-coral/15 text-coral">
                  {t.featuredBadge}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.dropinPriceLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={dropinPriceDraft}
                  onChange={(e) => setDropinPriceDraft(e.target.value)}
                  placeholder={t.dropinPricePlaceholder}
                  className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.currencyLabel}
                </label>
                <select
                  value={dropinCurrencyDraft}
                  onChange={(e) => setDropinCurrencyDraft(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs font-semibold text-navy outline-none"
                >
                  <option value="MXN">MXN</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                {t.dropinUrlLabel}
              </label>
              <input
                type="url"
                value={dropinUrlDraft}
                onChange={(e) => setDropinUrlDraft(e.target.value)}
                placeholder={t.dropinUrlPlaceholder}
                className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                {t.dropinNotesLabel}
              </label>
              <textarea
                rows={2}
                value={dropinNotesDraft}
                onChange={(e) => setDropinNotesDraft(e.target.value)}
                placeholder={t.dropinNotesPlaceholder}
                className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none resize-none"
              />
            </div>
          </section>

          {/* Identidad, fotos y Vibe */}
          <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3">
            <div className="flex items-center gap-1.5 text-navy">
              <Sparkles className="w-4 h-4 text-coral shrink-0" />
              <h2
                className="text-xl font-semibold leading-none"
                style={{ fontFamily: 'var(--font-serif), serif' }}
              >
                {t.profilePhotosTitle}
              </h2>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                {t.vibeLabel}
              </label>
              <textarea
                rows={3}
                value={styleVibeDraft}
                onChange={(e) => setStyleVibeDraft(e.target.value)}
                placeholder={t.vibePlaceholder}
                className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                {t.coverUrlLabel}
              </label>
              <input
                type="url"
                value={imageUrlDraft}
                onChange={(e) => setImageUrlDraft(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.logoUrlLabel}
                </label>
                <input
                  type="url"
                  value={logoUrlDraft}
                  onChange={(e) => setLogoUrlDraft(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.websiteUrlLabel}
                </label>
                <input
                  type="url"
                  value={websiteUrlDraft}
                  onChange={(e) => setWebsiteUrlDraft(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.bookingWindowLabel}
                </label>
                <input
                  type="text"
                  value={bookingWindowDraft}
                  onChange={(e) => setBookingWindowDraft(e.target.value)}
                  placeholder={t.bookingWindowPlaceholder}
                  className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.cancellationLabel}
                </label>
                <input
                  type="text"
                  value={cancellationPolicyDraft}
                  onChange={(e) => setCancellationPolicyDraft(e.target.value)}
                  placeholder={t.cancellationPlaceholder}
                  className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between bg-cream/60 px-3 py-2.5 rounded-xl">
              <span className="text-xs font-medium text-navy">
                {t.equipmentQuestion}
              </span>
              <input
                type="checkbox"
                checked={equipmentRequiredDraft}
                onChange={(e) => setEquipmentRequiredDraft(e.target.checked)}
                className="w-4 h-4 accent-coral"
              />
            </div>

            <input
              type="text"
              value={equipmentDetailsDraft}
              onChange={(e) => setEquipmentDetailsDraft(e.target.value)}
              placeholder={t.equipmentPlaceholder}
              className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
            />
          </section>

          {/* Disciplinas y Clases disponibles */}
          <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3">
            <div className="flex items-center gap-1.5 text-navy">
              <Dumbbell className="w-4 h-4 text-coral shrink-0" />
              <h2
                className="text-xl font-semibold leading-none"
                style={{ fontFamily: 'var(--font-serif), serif' }}
              >
                {t.disciplinesTitle}
              </h2>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1.5">
                {t.mainDisciplinesLabel}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {allDisciplineChips.map((item) => {
                  const active = disciplinesDraft.includes(item);
                  return (
                    <button
                      type="button"
                      key={item}
                      onClick={() => handleToggleDiscipline(item)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition border ${
                        active
                          ? 'bg-navy text-cream border-navy'
                          : 'bg-cream/60 text-navy/75 border-navy/10 hover:border-navy/30'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={customDisciplineInput}
                onChange={(e) => setCustomDisciplineInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomDiscipline();
                  }
                }}
                placeholder={t.addDisciplinePlaceholder}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomDiscipline}
                className="px-3 py-2 rounded-xl bg-navy/10 text-navy text-xs font-semibold hover:bg-navy hover:text-cream transition shrink-0"
              >
                {t.addBtn}
              </button>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                {t.classesLabel}
              </label>
              <input
                type="text"
                value={classesDraft}
                onChange={(e) => setClassesDraft(e.target.value)}
                placeholder={t.classesPlaceholder}
                className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
              />
            </div>
          </section>

          {/* Amenities */}
          <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3">
            <div className="flex items-center gap-1.5 text-navy">
              <Sparkles className="w-4 h-4 text-coral shrink-0" />
              <h2
                className="text-xl font-semibold leading-none"
                style={{ fontFamily: 'var(--font-serif), serif' }}
              >
                {t.amenitiesTitle}
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {allAmenityChips.map((item) => {
                const active = amenitiesDraft.includes(item);
                return (
                  <button
                    type="button"
                    key={item}
                    onClick={() => handleToggleAmenity(item)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition border ${
                      active
                        ? 'bg-navy text-cream border-navy'
                        : 'bg-cream/60 text-navy/75 border-navy/10 hover:border-navy/30'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setPetFriendlyDraft((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold transition border ${
                  petFriendlyDraft
                    ? 'bg-coral text-white border-coral'
                    : 'bg-cream/60 text-navy/75 border-navy/10 hover:border-coral/40'
                }`}
              >
                <PawPrint className="w-3 h-3" /> Pet Friendly
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={customAmenityInput}
                onChange={(e) => setCustomAmenityInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomAmenity();
                  }
                }}
                placeholder={t.addAmenityPlaceholder}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomAmenity}
                className="px-3 py-2 rounded-xl bg-navy/10 text-navy text-xs font-semibold hover:bg-navy hover:text-cream transition shrink-0"
              >
                {t.addBtn}
              </button>
            </div>
          </section>

          {/* Reglas de Membresías (interfaz simétrica para Wellhub, TotalPass y Fitpass) */}
          <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3">
            <h2
              className="text-xl font-semibold text-navy leading-none"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              {t.membershipsTitle}
            </h2>

            <div className="p-3 rounded-xl bg-cream/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-navy">Wellhub</span>
                <select
                  value={wellhubTierDraft}
                  onChange={(e) => setWellhubTierDraft(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-navy/10 text-xs font-semibold text-navy outline-none"
                >
                  {WELLHUB_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === 'No' ? t.notAvailableOption : opt}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={wellhubRulesDraft}
                onChange={(e) => setWellhubRulesDraft(e.target.value)}
                placeholder={t.wellhubRulesPlaceholder}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-navy/10 text-xs text-navy outline-none"
              />
            </div>

            <div className="p-3 rounded-xl bg-cream/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-navy">TotalPass</span>
                <select
                  value={totalpassTierDraft}
                  onChange={(e) => setTotalpassTierDraft(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-navy/10 text-xs font-semibold text-navy outline-none"
                >
                  {TOTALPASS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === 'No' ? t.notAvailableOption : opt}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={totalpassRulesDraft}
                onChange={(e) => setTotalpassRulesDraft(e.target.value)}
                placeholder={t.totalpassRulesPlaceholder}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-navy/10 text-xs text-navy outline-none"
              />
            </div>

            <div className="p-3 rounded-xl bg-cream/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-navy">Fitpass</span>
                <select
                  value={fitpassSelectDraft}
                  onChange={(e) => setFitpassSelectDraft(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-navy/10 text-xs font-semibold text-navy outline-none"
                >
                  {FITPASS_SELECT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === 'No'
                        ? t.notAvailableOption
                        : opt === 'Incluido'
                        ? t.includedOption
                        : opt}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={fitpassRulesDraft}
                onChange={(e) => setFitpassRulesDraft(e.target.value)}
                placeholder={t.fitpassRulesPlaceholder}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-navy/10 text-xs text-navy outline-none"
              />
            </div>
          </section>

          <button
            type="button"
            onClick={handleSaveStudioConfig}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-coral text-white text-xs font-semibold shadow-sm hover:opacity-95 transition disabled:opacity-50"
          >
            {savedNotice ? (
              <>
                <Check className="w-4 h-4" /> {t.changesSavedBtn}
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />{' '}
                {saving ? t.saving : t.saveOperationBtn}
              </>
            )}
          </button>
        </div>
      )}

      {/* PESTAÑA 2: GESTIÓN DE COACHES (primary_studio_id = studio.id) */}
      {activeTab === 'coaches' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddCoach}
            className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3"
          >
            <div className="flex items-center gap-1.5 text-navy">
              <Users className="w-4 h-4 text-coral shrink-0" />
              <h2
                className="text-xl font-semibold leading-none"
                style={{ fontFamily: 'var(--font-serif), serif' }}
              >
                {t.addCoachTitle}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={newCoachName}
                onChange={(e) => setNewCoachName(e.target.value)}
                placeholder={t.coachNamePlaceholder}
                className="px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
              />
              <input
                type="text"
                value={newCoachIg}
                onChange={(e) => setNewCoachIg(e.target.value)}
                placeholder={t.coachIgPlaceholder}
                className="px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
              />
            </div>

            <input
              type="text"
              value={newCoachDisciplines}
              onChange={(e) => setNewCoachDisciplines(e.target.value)}
              placeholder={t.coachDisciplinesPlaceholder}
              className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
            />

            <input
              type="text"
              value={newCoachVibes}
              onChange={(e) => setNewCoachVibes(e.target.value)}
              placeholder={t.coachVibesPlaceholder}
              className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
            />

            <input
              type="url"
              value={newCoachAvatar}
              onChange={(e) => setNewCoachAvatar(e.target.value)}
              placeholder={t.coachAvatarPlaceholder}
              className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
            />

            <input
              type="url"
              value={newCoachPlaylist}
              onChange={(e) => setNewCoachPlaylist(e.target.value)}
              placeholder={t.coachPlaylistPlaceholder}
              className="w-full px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
            />

            <button
              type="submit"
              disabled={savingCoach}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-navy text-cream text-xs font-semibold hover:opacity-95 transition disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              {savingCoach ? t.saving : t.addCoachBtn}
            </button>
          </form>

          <section className="space-y-2.5">
            {coaches.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center border border-navy/5">
                <p className="text-xs text-navy/60">{t.emptyCoaches}</p>
              </div>
            ) : (
              coaches.map((coach) => {
                const ig = normalizeInstagramHandle(coach.instagram_handle);
                const playlistUrl = normalizeExternalUrl(coach.playlist_url);
                const vibesList = normalizeVibesList(coach.vibes);
                return (
                  <div
                    key={coach.id}
                    className={`bg-white rounded-2xl p-3.5 border shadow-sm space-y-2 ${
                      coach.is_active
                        ? 'border-navy/10'
                        : 'border-navy/5 opacity-65'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-navy truncate">
                            {coach.name}
                          </p>
                          <span
                            className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              coach.is_active
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-navy/10 text-navy/60'
                            }`}
                          >
                            {coach.is_active ? t.statusActive : t.statusPaused}
                          </span>
                        </div>
                        <div className="flex items-center flex-wrap gap-2 mt-0.5">
                          <p className="text-[11px] text-navy/55">
                            {ig ? `@${ig}` : t.noInstagram}
                            {coach.avg_rating && Number(coach.avg_rating) > 0
                              ? ` · ★ ${Number(coach.avg_rating).toFixed(1)}`
                              : ''}
                          </p>
                          {playlistUrl && (
                            <a
                              href={playlistUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-coral hover:underline"
                            >
                              <Music className="w-3 h-3 shrink-0" />{' '}
                              {t.playlistLabel}
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleCoachActive(coach)}
                          className="p-1.5 rounded-lg bg-cream text-navy/70 hover:text-navy transition"
                          title={
                            coach.is_active
                              ? t.pauseCoachTitle
                              : t.activateCoachTitle
                          }
                        >
                          {coach.is_active ? (
                            <PauseCircle className="w-4 h-4" />
                          ) : (
                            <PlayCircle className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoach(coach)}
                          className="p-1.5 rounded-lg bg-coral/10 text-coral hover:bg-coral hover:text-white transition"
                          title={t.deleteCoachTitle}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {(Array.isArray(coach.disciplines) &&
                      coach.disciplines.length > 0) ||
                    vibesList.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {(coach.disciplines || []).map((d) => (
                          <span
                            key={`d-${d}`}
                            className="text-[10px] px-2 py-0.5 rounded-md bg-navy/5 text-navy font-medium"
                          >
                            {d}
                          </span>
                        ))}
                        {vibesList.map((v) => (
                          <span
                            key={`v-${v}`}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-cream text-navy/70 border border-navy/10"
                          >
                            {v}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* PESTAÑA 3: PROMOCIONES / CUPONES + RECOMPENSAS MENSUALES */}
      {activeTab === 'promociones' && (
        <div className="space-y-5">
          {/* Bloque dedicado Last Minute (exclusivo Orza Demo Studio + demo/admin) */}
          {allowDemoStudios && isOrzaDemoStudio(activeStudio) && (() => {
            const lmPromo =
              promotions.find((p) => p.type === 'last_minute') || null;
            const lmStats = getLastMinuteSpotsInfo(
              lmPromo || { max_redemptions: Number(lmMaxDraft) || 10 },
              lmPromo ? recentClaims : []
            );

            return (
              <form
                onSubmit={handleSaveLastMinute}
                className="bg-navy text-cream rounded-2xl p-4 border border-coral/40 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-coral font-bold flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" /> Last Minute · Demo Control
                    </p>
                    <h2
                      className="text-xl font-semibold leading-tight mt-0.5"
                      style={{ fontFamily: 'var(--font-serif), serif' }}
                    >
                      {t.lmTitle}
                    </h2>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                    <input
                      type="checkbox"
                      checked={lmActiveDraft}
                      onChange={(e) => setLmActiveDraft(e.target.checked)}
                      className="w-4 h-4 accent-coral"
                    />
                    {t.activeLabel}
                  </label>
                </div>

                {/* Conteo en vivo de spots de la semana */}
                <div
                  className={`grid grid-cols-2 gap-2 rounded-xl p-3 ${
                    lmStats.isSoldOut
                      ? 'bg-coral/20 border border-coral/40'
                      : 'bg-cream/10'
                  }`}
                >
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-cream/65">
                      {t.lmClaimedWeek}
                    </p>
                    <p className="text-lg font-bold leading-tight mt-0.5">
                      {lmStats.claimedCount}{' '}
                      <span className="text-xs font-normal text-cream/65">
                        / {lmStats.weeklyCap}
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-cream/65">
                      {t.lmSpotsAvailable}
                    </p>
                    {lmStats.isSoldOut ? (
                      <p className="text-xs font-bold text-coral leading-snug mt-1">
                        {t.lmSoldOut}
                      </p>
                    ) : (
                      <p className="text-lg font-bold text-coral leading-tight mt-0.5">
                        {lmStats.remainingSpots}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[9px] uppercase font-bold text-cream/65 mb-1">
                      {t.lmCapLabel.replace(
                        '{max}',
                        String(LAST_MINUTE_MAX_WEEKLY_CAP)
                      )}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={LAST_MINUTE_MAX_WEEKLY_CAP}
                      value={lmMaxDraft}
                      onChange={(e) => setLmMaxDraft(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-white/10 border border-cream/20 text-xs font-semibold text-cream outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] uppercase font-bold text-cream/65 mb-1">
                      {t.lmDiscountLabel}
                    </label>
                    <input
                      type="text"
                      value={lmDiscountDraft}
                      onChange={(e) => setLmDiscountDraft(e.target.value)}
                      placeholder="25% OFF"
                      className="w-full px-2.5 py-2 rounded-xl bg-white/10 border border-cream/20 text-xs text-cream outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] uppercase font-bold text-cream/65 mb-1">
                      {t.lmCodeLabel}
                    </label>
                    <input
                      type="text"
                      value={lmCodeDraft}
                      onChange={(e) =>
                        setLmCodeDraft(e.target.value.toUpperCase())
                      }
                      placeholder="ORZALAST25"
                      className="w-full px-2.5 py-2 rounded-xl bg-white/10 border border-cream/20 text-xs font-mono uppercase text-cream outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] uppercase font-bold text-cream/65 mb-1">
                    {t.lmRuleLabel}
                  </label>
                  <input
                    type="text"
                    value={lmTermsDraft}
                    onChange={(e) => setLmTermsDraft(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white/10 border border-cream/20 text-xs text-cream outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingLastMinute}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-coral text-white text-xs font-semibold hover:opacity-95 transition disabled:opacity-50"
                >
                  {savedLastMinute ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> {t.lmSavedBtn}
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />{' '}
                      {savingLastMinute ? t.saving : t.lmSaveBtn}
                    </>
                  )}
                </button>

                {lmPromo && lmPromo.is_active && (
                  <button
                    type="button"
                    onClick={() => handleTogglePromotionActive(lmPromo)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/10 border border-cream/20 text-cream/90 text-[11px] font-semibold hover:bg-coral/20 hover:border-coral/40 transition"
                  >
                    <Ban className="w-3.5 h-3.5 text-coral" /> {t.lmCancelBtn}
                  </button>
                )}
              </form>
            );
          })()}

          {/* Crear promoción / cupón */}
          <form
            onSubmit={handleCreatePromotion}
            className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-navy">
                <Ticket className="w-4 h-4 text-coral shrink-0" />
                <h2
                  className="text-xl font-semibold leading-none"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {t.newPromoTitle}
                </h2>
              </div>
              {!isPaidPlan && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  <Lock className="w-3 h-3" /> {t.freePlanBadge}
                </span>
              )}
            </div>

            {!isPaidPlan && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
                {t.freePlanNote}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 items-end">
              <div className="min-w-0">
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.promoTypeLabel}
                </label>
                <select
                  value={promoType}
                  onChange={(e) => setPromoType(e.target.value)}
                  className="w-full min-w-0 h-11 px-3 rounded-xl bg-cream/60 border border-navy/10 text-xs font-semibold text-navy outline-none box-border"
                >
                  <option value="promo">{t.promoTypeGeneral}</option>
                  <option value="coupon" disabled={!isPaidPlan}>
                    {t.promoTypeCoupon} {!isPaidPlan ? '(Partner)' : ''}
                  </option>
                  <option value="first_class" disabled={!isPaidPlan}>
                    {t.promoTypeFirstClass} {!isPaidPlan ? '(Partner)' : ''}
                  </option>
                  {allowDemoStudios && isOrzaDemoStudio(activeStudio) && (
                    <option value="last_minute">{t.promoTypeLastMinute}</option>
                  )}
                </select>
              </div>
              <div className="min-w-0">
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.discountTagLabel}
                </label>
                <input
                  type="text"
                  value={promoDiscountLabel}
                  onChange={(e) => setPromoDiscountLabel(e.target.value)}
                  placeholder={t.discountTagPlaceholder}
                  className="w-full min-w-0 h-11 px-3 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none box-border"
                />
              </div>
            </div>

            <input
              type="text"
              required
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              placeholder={t.promoTitlePlaceholder}
              className="w-full h-11 px-3 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none box-border"
            />

            {isPaidPlan && (
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder={t.promoCodePlaceholder}
                  className="w-full min-w-0 h-11 px-3 rounded-xl bg-cream/60 border border-navy/10 text-xs font-mono uppercase text-navy outline-none box-border"
                />
                <input
                  type="number"
                  min={1}
                  max={
                    promoType === 'last_minute'
                      ? LAST_MINUTE_MAX_WEEKLY_CAP
                      : undefined
                  }
                  value={promoMaxRedemptions}
                  onChange={(e) => setPromoMaxRedemptions(e.target.value)}
                  placeholder={
                    promoType === 'last_minute'
                      ? t.promoMaxLmPlaceholder.replace(
                          '{max}',
                          String(LAST_MINUTE_MAX_WEEKLY_CAP)
                        )
                      : t.promoMaxPlaceholder
                  }
                  className="w-full min-w-0 h-11 px-3 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none box-border"
                />
              </div>
            )}

            <textarea
              rows={2}
              value={promoDescription}
              onChange={(e) => setPromoDescription(e.target.value)}
              placeholder={t.promoDescPlaceholder}
              className="w-full px-3 py-2.5 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none resize-none box-border"
            />

            <div className="grid grid-cols-2 gap-2.5 items-end">
              <div className="min-w-0 overflow-hidden">
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.validUntilLabel}
                </label>
                <input
                  type="date"
                  value={promoValidUntil}
                  onChange={(e) => setPromoValidUntil(e.target.value)}
                  className="w-full min-w-0 max-w-full h-11 px-2.5 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none appearance-none box-border"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.termsLabel}
                </label>
                <input
                  type="text"
                  value={promoTerms}
                  onChange={(e) => setPromoTerms(e.target.value)}
                  placeholder={t.termsPlaceholder}
                  className="w-full min-w-0 h-11 px-3 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none box-border"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPromo}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-navy text-cream text-xs font-semibold hover:opacity-95 transition disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              {savingPromo ? t.publishingPromo : t.publishPromoBtn}
            </button>
          </form>

          {/* Lista de promociones del estudio */}
          <section className="space-y-2.5">
            {promotions.length === 0 ? (
              <div className="bg-white rounded-2xl p-5 text-center border border-navy/5">
                <p className="text-xs text-navy/60">{t.emptyPromos}</p>
              </div>
            ) : (
              promotions.map((promo) => (
                <div
                  key={promo.id}
                  className={`bg-white rounded-2xl p-3.5 border shadow-sm space-y-2 ${
                    promo.is_active
                      ? 'border-navy/10'
                      : 'border-navy/5 opacity-65'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            promo.is_active
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-navy/10 text-navy/60'
                          }`}
                        >
                          {promo.is_active
                            ? t.promoActiveBadge
                            : t.promoInactiveBadge}
                        </span>
                        {promo.discount_label && (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-coral text-white">
                            {promo.discount_label}
                          </span>
                        )}
                        {promo.coupon_code && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cream text-navy">
                            {promo.coupon_code}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-navy mt-1">
                        {promo.title}
                      </p>
                      {promo.valid_until && (
                        <p className="text-[10px] text-navy/55 mt-0.5">
                          {t.expiresLabel}{' '}
                          {new Date(promo.valid_until).toLocaleDateString(
                            dateLocale,
                            {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            }
                          )}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-navy/5 flex items-center justify-end gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleTogglePromotionActive(promo)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                        promo.is_active
                          ? 'bg-cream text-navy hover:bg-amber-100 hover:text-amber-900'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {promo.is_active ? (
                        <>
                          <Ban className="w-3.5 h-3.5" /> {t.deactivatePromoBtn}
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5" />{' '}
                          {t.reactivatePromoBtn}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePromotion(promo)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-coral/10 text-coral text-[11px] font-semibold hover:bg-coral hover:text-white transition"
                      title={t.deletePromoBtn}
                    >
                      <Trash2 className="w-3.5 h-3.5" /> {t.deletePromoBtn}
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>

          {/* Últimos reclamos de cupones (solo lectura para validación en recepción) */}
          {recentClaims.length > 0 && (
            <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-2.5">
              <div className="flex items-center gap-1.5 text-navy">
                <CheckCircle2 className="w-4 h-4 text-coral shrink-0" />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  {t.recentClaimsTitle}
                </h3>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {recentClaims.map((claim) => {
                  const promo = promosById[claim.promotion_id];
                  return (
                    <div
                      key={claim.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-cream/60 text-[11px]"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-navy truncate">
                          {promo?.title || t.promoFallbackTitle}
                          {promo?.coupon_code ? ` (${promo.coupon_code})` : ''}
                        </p>
                        <p className="text-[10px] text-navy/55">
                          ID: {claim.user_id?.slice(0, 8)} ·{' '}
                          {new Date(claim.claimed_at).toLocaleDateString(
                            dateLocale,
                            {
                              day: 'numeric',
                              month: 'short',
                            }
                          )}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-navy/10 text-navy shrink-0">
                        {claim.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Configuración de Cortesía en Passport (public.studios: reward_enabled, reward_checkins_required, reward_title) */}
          <form
            onSubmit={handleSavePassportPerk}
            className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3.5"
          >
            <div>
              <div className="flex items-center gap-1.5 text-navy">
                <Gift className="w-4 h-4 text-coral shrink-0" />
                <h2
                  className="text-xl font-semibold leading-none"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {t.passportPerkTitle}
                </h2>
              </div>
              <p className="text-xs text-navy/60 mt-1.5 leading-relaxed">
                {t.passportPerkDesc}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 bg-cream/70 px-3.5 py-2.5 rounded-xl border border-navy/8">
              <span className="text-xs font-semibold text-navy">
                {t.passportPerkToggleLabel}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={rewardEnabledDraft}
                onClick={() => setRewardEnabledDraft((prev) => !prev)}
                className={`w-11 h-6 rounded-full transition relative shrink-0 ${
                  rewardEnabledDraft ? 'bg-coral' : 'bg-navy/20'
                }`}
              >
                <span
                  className={`block w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${
                    rewardEnabledDraft ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.passportPerkCheckinsLabel}
                </label>
                <input
                  type="number"
                  min={PASSPORT_REWARD_MIN_CHECKINS}
                  max={PASSPORT_REWARD_MAX_CHECKINS}
                  value={rewardCheckinsRequiredDraft}
                  onChange={(e) => setRewardCheckinsRequiredDraft(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-cream/60 border border-navy/10 text-xs font-semibold text-navy outline-none box-border"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase font-bold text-navy/50 mb-1">
                  {t.passportPerkTitleLabel}
                </label>
                <input
                  type="text"
                  value={rewardTitleDraft}
                  onChange={(e) => setRewardTitleDraft(e.target.value)}
                  placeholder={t.passportPerkTitlePlaceholder}
                  className="w-full h-11 px-3 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none box-border"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPassportPerk}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-navy text-cream text-xs font-semibold shadow-sm hover:opacity-95 transition disabled:opacity-50"
            >
              {savedPassportPerk ? (
                <>
                  <Check className="w-4 h-4 text-coral" />{' '}
                  {t.passportPerkSavedBtn}
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />{' '}
                  {savingPassportPerk ? t.saving : t.passportPerkSaveBtn}
                </>
              )}
            </button>
          </form>

          {/* Diseñador de Recompensas Mensuales por Check-in (monthly_rewards) */}
          <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-4">
            <div>
              <div className="flex items-center gap-1.5 text-navy">
                <Gift className="w-4 h-4 text-coral shrink-0" />
                <h2
                  className="text-xl font-semibold leading-none"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {t.monthlyRewardsTitle}
                </h2>
              </div>
              <p className="text-xs text-navy/60 mt-1.5 leading-relaxed">
                {t.monthlyRewardsDesc}
              </p>
            </div>

            {rewardDrafts.length === 0 ? (
              <div className="p-4 rounded-xl bg-cream/60 text-center text-xs text-navy/60">
                {t.emptyRewards}
              </div>
            ) : (
              <div className="space-y-2.5">
                {rewardDrafts.map((tier, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-cream/70 border border-navy/5 flex items-center gap-2"
                  >
                    <div className="w-20 shrink-0">
                      <label className="block text-[9px] uppercase font-bold text-navy/45 mb-0.5">
                        Check-ins
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={tier.checkins}
                        onChange={(e) =>
                          handleUpdateTierField(idx, 'checkins', e.target.value)
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-navy/10 text-xs font-semibold text-navy outline-none"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <label className="block text-[9px] uppercase font-bold text-navy/45 mb-0.5">
                        {t.monthlyRewardsTitle}
                      </label>
                      <input
                        type="text"
                        value={tier.reward}
                        onChange={(e) =>
                          handleUpdateTierField(idx, 'reward', e.target.value)
                        }
                        placeholder={t.rewardTitlePlaceholder}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-navy/10 text-xs font-medium text-navy outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveTier(idx)}
                      className="p-2 rounded-lg text-navy/40 hover:text-coral hover:bg-coral/10 transition mt-3.5 shrink-0"
                      title={t.deletePromoBtn}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddRewardTier}
              className="pt-3 border-t border-navy/10 space-y-2.5"
            >
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={newCheckins}
                  onChange={(e) => setNewCheckins(e.target.value)}
                  placeholder={t.visitsPlaceholder}
                  className="w-20 px-2.5 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs font-semibold text-navy outline-none"
                />
                <input
                  type="text"
                  value={newRewardTitle}
                  onChange={(e) => setNewRewardTitle(e.target.value)}
                  placeholder={t.rewardTitlePlaceholder}
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-cream/60 border border-navy/10 text-xs text-navy outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-navy text-cream text-xs font-semibold shrink-0 hover:opacity-95 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> {t.addRewardBtn}
                </button>
              </div>
            </form>

            <button
              type="button"
              onClick={handleSaveStudioConfig}
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-coral text-white text-xs font-semibold shadow-sm hover:opacity-95 transition disabled:opacity-50"
            >
              {savedNotice ? (
                <>
                  <Check className="w-4 h-4" /> {t.rewardsSavedBtn}
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />{' '}
                  {saving ? t.saving : t.saveRewardsBtn}
                </>
              )}
            </button>
          </section>

          {/* Apariciones en Spot News (Promos & Recovery) */}
          <section className="bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-navy">
                <Newspaper className="w-4 h-4 text-coral shrink-0" />
                <h2
                  className="text-xl font-semibold leading-tight"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {t.spotNewsTitle}
                </h2>
              </div>
              <Link
                href="/spot-news"
                className="text-[11px] font-semibold text-coral underline shrink-0 mt-0.5"
              >
                {t.openFeedLink}
              </Link>
            </div>

            {studioSpotNews.length === 0 ? (
              <div className="p-3.5 rounded-xl bg-cream/60 text-xs text-navy/65 leading-relaxed">
                {t.emptySpotNews}
              </div>
            ) : (
              <div className="space-y-2.5">
                {studioSpotNews.map((item) => {
                  const rawCat = String(
                    item.category || item.type || item.section || item.kind || ''
                  )
                    .trim()
                    .toLowerCase();
                  const isRecovery =
                    rawCat === 'recovery_blog' ||
                    rawCat.includes('recovery') ||
                    rawCat.includes('salud');
                  const isPublished = item.is_published !== false;
                  const authorLabel = [
                    item.author_name || item.author,
                    item.author_role || item.specialist_role || item.author_title,
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-cream/70 border border-navy/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-coral/15 text-coral">
                          {isRecovery ? (
                            <HeartPulse className="w-3 h-3" />
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                          {isRecovery
                            ? t.spotNewsCatRecovery
                            : t.spotNewsCatPromos}
                        </span>
                        <span
                          className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            isPublished
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-navy/10 text-navy/60'
                          }`}
                        >
                          {isPublished ? t.statusPublished : t.statusDraft}
                        </span>
                      </div>

                      <p className="text-xs font-bold text-navy leading-snug">
                        {item.title}
                      </p>

                      {authorLabel && (
                        <p className="text-[11px] text-navy/60 leading-snug">
                          {authorLabel}
                        </p>
                      )}

                      <div className="pt-1.5 border-t border-navy/5 flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[10px] text-navy/45">
                          {item.published_at || item.created_at
                            ? new Date(
                                item.published_at || item.created_at
                              ).toLocaleDateString(dateLocale, {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })
                            : ''}
                        </span>
                        <div className="flex items-center gap-3">
                          <a
                            href={`mailto:${SITE_EMAILS.studios}?subject=${encodeURIComponent(
                              `Solicitar baja Spot News: ${activeStudio.name} — ${item.title || 'Mención'}`
                            )}&body=${encodeURIComponent(
                              `Hola equipo de Orza,\n\nSolicitamos dar de baja o actualizar nuestra mención en Spot News:\n- Estudio: ${activeStudio.name}\n- Publicación: ${item.title || item.id}\n\nMotivo:\n\n¡Gracias!`
                            )}`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-coral hover:underline"
                          >
                            <Mail className="w-3 h-3 shrink-0" />{' '}
                            {t.requestTakedown}
                          </a>
                          <Link
                            href="/spot-news"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy hover:text-coral transition"
                          >
                            {t.viewInSpotNews}{' '}
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="text-[11px] text-navy/60 leading-relaxed bg-cream/55 p-3 rounded-xl border border-navy/5">
              {t.spotNewsCuratorialNote}
            </p>

            <a
              href={spotNewsFeatureMailto}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-navy text-cream text-xs font-semibold hover:opacity-95 transition"
            >
              <Mail className="w-3.5 h-3.5 text-coral" /> {t.requestFeatureBtn}
            </a>
          </section>
        </div>
      )}

      <BottomNav />
    </main>
  );
}
