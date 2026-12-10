'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import {
  USER_SELECTABLE_TIERS_BY_APP,
  canSeeDemoStudios,
  isClaimExpired,
  getClaimCooldownInfo,
  normalizeLastMinuteTerms,
  formatExpirationCountdown,
  getEffectivePlanTier,
} from '../../lib/monetization';
import {
  generatePassportStoryBlob,
  generateTop4StoryBlob,
  shareOrDownloadStoryBlob,
} from '../../lib/storyCard';
import { useOrzaLang, UI_COPY } from '../../lib/i18n';
import { SITE_EMAILS } from '../../lib/constants';
import {
  sanitizeInternalRedirectPath,
  readLocalStorageArray,
} from '../../lib/security';
import OrzaBrandLink from '../../components/OrzaBrandLink';
import LangToggle from '../../components/LangToggle';
import BottomNav from '../../components/BottomNav';
import {
  CreditCard,
  MapPin,
  Check,
  ChevronRight,
  Shield,
  LogOut,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Building2,
  Ticket,
  Copy,
  Sparkles,
  Stamp,
  Share2,
  Loader2,
  Layers,
  Tag,
  Clock,
  Zap,
  Newspaper,
  Trash2,
  AlertTriangle,
  X,
} from 'lucide-react';

const MEMBERSHIPS = ['Wellhub', 'TotalPass', 'Fitpass', 'Directo / Varias'];
const ZONES = [
  'Polanco',
  'Roma / Condesa',
  'Santa Fe',
  'Pedregal / Sur',
  'Del Valle / Nápoles',
  'Interlomas / Bosques',
  'Lomas / Reforma',
  'Otra zona',
];

const CLAIM_STATUS_STYLES = {
  claimed: 'bg-emerald-50 text-emerald-700',
  redeemed: 'bg-navy/10 text-navy/70',
  expired: 'bg-coral/15 text-coral',
  canceled: 'bg-navy/10 text-navy/50',
};

export default function PerfilPage() {
  const router = useRouter();
  const { lang } = useOrzaLang();
  const profileCopy = UI_COPY[lang]?.profile || UI_COPY.es.profile;
  const studioCopy = UI_COPY[lang]?.studio || UI_COPY.es.studio;

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [redirectTo, setRedirectTo] = useState(null);

  // Estado de Auth (Login / Registro)
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authName, setAuthName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [emailInUse, setEmailInUse] = useState(false);
  const [resetMessage, setResetMessage] = useState('');

  // Estado del Perfil
  const [name, setName] = useState('');
  const [membership, setMembership] = useState('Wellhub');
  const [membershipTier, setMembershipTier] = useState('');
  const [homeZone, setHomeZone] = useState('Polanco');
  const [role, setRole] = useState('user');
  const [ownedStudiosCount, setOwnedStudiosCount] = useState(0);
  const [ownedTopPlan, setOwnedTopPlan] = useState('free');

  // Contadores reales dinámicos y datos para tarjetas Stories 9:16
  const [totalRealStudios, setTotalRealStudios] = useState(0);
  const [passportCount, setPassportCount] = useState(0);
  const [totalVisitsCount, setTotalVisitsCount] = useState(0);
  const [topPassportStudios, setTopPassportStudios] = useState([]);
  const [top4Count, setTop4Count] = useState(0);
  const [top4Studios, setTop4Studios] = useState([]);
  const [exportingStory, setExportingStory] = useState(null); // null | 'passport' | 'top4'

  const [saved, setSaved] = useState(false);

  // Mis cupones (promotion_claims) + Cortesías Embajador + Acceso Spot News demo
  const [promotionClaims, setPromotionClaims] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [copiedCode, setCopiedCode] = useState(null);
  const [allowDemoAccess, setAllowDemoAccess] = useState(false);
  const [nowTick, setNowTick] = useState(() => new Date());

  // Estado Demo User (Check-in simulado is_demo = true)
  const [demoStudios, setDemoStudios] = useState([]);
  const [selectedDemoStudio, setSelectedDemoStudio] = useState('');
  const [simulatingCheckin, setSimulatingCheckin] = useState(false);

  // Estado para eliminación de cuenta (Apple 5.1.1(v) / Google Play)
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = sanitizeInternalRedirectPath(
      params.get('next') || params.get('redirect')
    );
    if (next) {
      setRedirectTo(next);
    }
  }, []);

  async function loadUserAndProfile() {
    setLoading(true);

    const sessionRes = await supabase.auth.getSession();
    const session = sessionRes?.data?.session;
    const localTop4 = readLocalStorageArray('fitco_top4');
    setTop4Count(localTop4.length);

    if (session?.user) {
      setUser(session.user);

      const [profileRes, entriesRes, ownedRes, claimsRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single(),
        supabase
          .from('passport_entries')
          .select(
            'id, studio_id, is_demo, studios ( id, name, zone, is_demo )'
          )
          .eq('user_id', session.user.id),
        supabase
          .from('studios')
          .select('id, plan_tier, plan_status, featured_until')
          .eq('owner_id', session.user.id),
        supabase
          .from('promotion_claims')
          .select(
            `
            id,
            status,
            claimed_at,
            redeemed_at,
            expires_at,
            studio_promotions (
              id,
              title,
              type,
              coupon_code,
              discount_label,
              valid_until,
              terms
            ),
            studios (
              id,
              name,
              slug,
              zone,
              is_demo
            )
          `
          )
          .eq('user_id', session.user.id)
          .order('claimed_at', { ascending: false }),
      ]);

      const currentRole = profileRes.data?.role || 'user';
      const ownedList = ownedRes.data || [];
      const isAdminRole = ['admin_1', 'admin_2', 'auditor', 'admin'].includes(
        currentRole
      );
      const isStudioAccount =
        !isAdminRole &&
        (ownedList.length > 0 ||
          currentRole === 'studio_owner' ||
          currentRole === 'demo_studio' ||
          String(session.user.email || '').trim().toLowerCase() ===
            'demo.studio@orzaguide.com' ||
          session.user.id === 'd8ce60fb-33ff-400b-99e8-16fbd782a5b3');

      if (isStudioAccount) {
        const params = new URLSearchParams(window.location.search);
        const requestedNext = sanitizeInternalRedirectPath(
          params.get('next') || params.get('redirect')
        );
        if (requestedNext) {
          router.replace(requestedNext);
          return;
        }
        router.replace('/mi-estudio');
        return;
      }

      const allowDemo = canSeeDemoStudios(session.user, profileRes.data);
      setAllowDemoAccess(allowDemo);

      let studiosCountQuery = supabase
        .from('studios')
        .select('id', { count: 'exact', head: true });
      if (!allowDemo) {
        studiosCountQuery = studiosCountQuery.or('is_demo.is.null,is_demo.eq.false');
      }
      const visibleStudiosCountRes = await studiosCountQuery;
      if (typeof visibleStudiosCountRes.count === 'number') {
        setTotalRealStudios(visibleStudiosCountRes.count);
      }

      let mergedTop4Ids = localTop4;

      if (profileRes.data) {
        setName(profileRes.data.name || '');
        setMembership(profileRes.data.membership || 'Wellhub');
        setMembershipTier(profileRes.data.membership_tier || '');
        setHomeZone(profileRes.data.home_zone || 'Polanco');
        setRole(currentRole);
        if (Array.isArray(profileRes.data.top4)) {
          mergedTop4Ids = Array.from(
            new Set([...profileRes.data.top4, ...localTop4])
          ).slice(0, 4);
          setTop4Count(mergedTop4Ids.length);
        }
      }

      // Cargar detalles de los estudios del Top 4 para tarjeta 9:16
      if (mergedTop4Ids.length > 0) {
        let top4Query = supabase
          .from('studios')
          .select('id, name, zone, disciplines, is_demo')
          .in('id', mergedTop4Ids);
        if (!allowDemo) {
          top4Query = top4Query.or('is_demo.is.null,is_demo.eq.false');
        }
        const { data: top4Data } = await top4Query;

        if (top4Data) {
          const ordered = mergedTop4Ids
            .map((id) => top4Data.find((s) => s.id === id))
            .filter(Boolean);
          setTop4Studios(ordered);
        }
      } else {
        setTop4Studios([]);
      }

      // Conteos reales de Passport (respetando is_demo = false para usuarios regulares)
      if (entriesRes.data) {
        const validEntries =
          currentRole === 'demo_user'
            ? entriesRes.data
            : allowDemo
            ? entriesRes.data.filter((e) => !e.is_demo && Boolean(e.studios))
            : entriesRes.data.filter(
                (e) => !e.is_demo && e.studios && !e.studios.is_demo
              );

        setTotalVisitsCount(validEntries.length);

        const studioCounts = validEntries.reduce((acc, entry) => {
          const st = entry.studios;
          const sid = entry.studio_id;
          if (!sid) return acc;
          if (!acc[sid]) {
            acc[sid] = {
              id: sid,
              name: st?.name || 'Estudio Orza',
              zone: st?.zone || 'CDMX',
              count: 0,
            };
          }
          acc[sid].count += 1;
          return acc;
        }, {});

        const sortedVisited = Object.values(studioCounts).sort(
          (a, b) => b.count - a.count
        );
        setPassportCount(sortedVisited.length);
        setTopPassportStudios(sortedVisited.slice(0, 4));
      } else {
        setPassportCount(0);
        setTotalVisitsCount(0);
        setTopPassportStudios([]);
      }

      setOwnedStudiosCount(ownedList.length);
      const effectiveOwnedPlans = ownedList.map((s) => getEffectivePlanTier(s));
      if (effectiveOwnedPlans.includes('featured')) {
        setOwnedTopPlan('featured');
      } else if (effectiveOwnedPlans.includes('partner')) {
        setOwnedTopPlan('partner');
      } else {
        setOwnedTopPlan('free');
      }

      const visibleClaims = (claimsRes.data || []).filter((c) => {
        if (allowDemo) return true;
        if (c.studio_promotions?.type === 'last_minute') return false;
        if (c.studios?.is_demo) return false;
        return true;
      });
      setPromotionClaims(visibleClaims);

      // Cortesías descubiertas si es Embajador o Admin 1
      if (currentRole === 'ambassador' || currentRole === 'admin_1') {
        const { data: vouchersData } = await supabase
          .from('ambassador_vouchers')
          .select('*, studios(name)')
          .eq('ambassador_id', session.user.id)
          .order('expires_at', { ascending: true });

        if (vouchersData) setVouchers(vouchersData);
      } else {
        setVouchers([]);
      }

      // Lista rápida de estudios para simulación si es Demo User
      if (currentRole === 'demo_user') {
        const { data: stList } = await supabase
          .from('studios')
          .select('id, name, zone')
          .order('name', { ascending: true })
          .limit(60);

        if (stList && stList.length > 0) {
          setDemoStudios(stList);
          setSelectedDemoStudio(stList[0].id);
        }
      }
    } else {
      const { count: realStudiosCount } = await supabase
        .from('studios')
        .select('id', { count: 'exact', head: true })
        .or('is_demo.is.null,is_demo.eq.false');

      if (typeof realStudiosCount === 'number') {
        setTotalRealStudios(realStudiosCount);
      }

      setUser(null);
      setAllowDemoAccess(false);
      setPassportCount(0);
      setTotalVisitsCount(0);
      setTopPassportStudios([]);
      setTop4Studios([]);
      setOwnedStudiosCount(0);
      setOwnedTopPlan('free');
      setPromotionClaims([]);
      setVouchers([]);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadUserAndProfile();
  }, []);

  useEffect(() => {
    const hasExpiringClaims = promotionClaims.some(
      (c) => c.status === 'claimed' && Boolean(c.expires_at)
    );
    if (!hasExpiringClaims) return undefined;
    const timer = setInterval(() => setNowTick(new Date()), 30000);
    return () => clearInterval(timer);
  }, [promotionClaims]);

  function switchToLoginFromNotice() {
    setIsSignUp(false);
    setAuthError('');
    setEmailInUse(false);
    setResetMessage('');
    setShowPassword(false);
  }

  async function handleAuth(e) {
    e.preventDefault();
    setAuthError('');
    setEmailInUse(false);
    setResetMessage('');
    setAuthLoading(true);

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { name: authName.trim() || profileCopy.memberFallbackName },
        },
      });

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (
          msg.includes('already') ||
          msg.includes('registered') ||
          msg.includes('exists')
        ) {
          setEmailInUse(true);
          setAuthError(profileCopy.emailInUseError);
        } else {
          setAuthError(error.message);
        }
      } else if (
        data?.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setEmailInUse(true);
        setAuthError(profileCopy.emailInUseError);
      } else if (data?.session && redirectTo) {
        setAuthLoading(false);
        router.push(redirectTo);
        return;
      } else {
        await loadUserAndProfile();
        if (!data?.session) {
          setResetMessage(profileCopy.signupConfirmMsg);
        }
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(profileCopy.invalidCredentialsError);
      } else if (redirectTo) {
        setAuthLoading(false);
        router.push(redirectTo);
        return;
      } else {
        await loadUserAndProfile();
      }
    }
    setAuthLoading(false);
  }

  async function handleForgotPassword() {
    setAuthError('');
    setEmailInUse(false);
    setResetMessage('');

    if (!email.trim()) {
      setAuthError(profileCopy.forgotEmailRequired);
      return;
    }

    setAuthLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setAuthLoading(false);

    if (error) {
      setAuthError(profileCopy.forgotSendError);
    } else {
      setResetMessage(profileCopy.forgotSendSuccess);
    }
  }

  function handleSelectMembership(nextMembership) {
    setMembership(nextMembership);
    const allowedTiers = USER_SELECTABLE_TIERS_BY_APP[nextMembership] || [];
    if (!allowedTiers.includes(membershipTier)) {
      setMembershipTier('');
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!user) return;

    const availableTiers = USER_SELECTABLE_TIERS_BY_APP[membership] || [];
    const normalizedTier =
      availableTiers.length > 0 && membershipTier ? membershipTier : null;

    const { error } = await supabase
      .from('profiles')
      .update({
        name: name.trim() || 'Miembro Orza',
        membership,
        membership_tier: normalizedTier,
        home_zone: homeZone,
      })
      .eq('id', user.id);

    if (!error) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } else {
      alert(profileCopy.savePrefsError + error.message);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    try {
      localStorage.removeItem('fitco_top4');
      localStorage.removeItem('fitco_passport');
    } catch {
      // Ignorar si localStorage no está disponible
    }
    setUser(null);
    setRole('user');
    setOwnedStudiosCount(0);
    setOwnedTopPlan('free');
    setAllowDemoAccess(false);
    setPassportCount(0);
    setTotalVisitsCount(0);
    setTopPassportStudios([]);
    setTop4Studios([]);
    setPromotionClaims([]);
    setVouchers([]);
  }

  function openDeleteAccountModal() {
    setDeleteConfirmInput('');
    setDeleteAccountError('');
    setDeletingAccount(false);
    setShowDeleteModal(true);
  }

  function closeDeleteAccountModal() {
    if (deletingAccount) return;
    setShowDeleteModal(false);
    setDeleteConfirmInput('');
    setDeleteAccountError('');
  }

  async function handleConfirmDeleteAccount(e) {
    e.preventDefault();
    if (!user || deletingAccount) return;

    const expectedWord = profileCopy.deleteAccountConfirmWord || 'ELIMINAR';
    if (deleteConfirmInput.trim().toUpperCase() !== expectedWord) return;

    setDeletingAccount(true);
    setDeleteAccountError('');

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        setDeletingAccount(false);
        setDeleteAccountError(
          profileCopy.deleteAccountError.replace('{email}', SITE_EMAILS.general)
        );
        return;
      }

      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) {
        setDeletingAccount(false);
        setDeleteAccountError(
          profileCopy.deleteAccountError.replace('{email}', SITE_EMAILS.general)
        );
        return;
      }

      try {
        localStorage.removeItem('fitco_top4');
        localStorage.removeItem('fitco_passport');
      } catch {
        // Ignorar si localStorage no está disponible
      }

      await supabase.auth.signOut();
      setShowDeleteModal(false);
      setUser(null);
      router.replace('/');
    } catch {
      setDeletingAccount(false);
      setDeleteAccountError(
        profileCopy.deleteAccountError.replace('{email}', SITE_EMAILS.general)
      );
    }
  }

  function handleCopyCode(code) {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  async function handleExportStory(type) {
    if (exportingStory) return;
    if (type === 'top4' && top4Studios.length === 0) {
      alert(profileCopy.needTop4Alert);
      return;
    }

    setExportingStory(type);
    try {
      if (type === 'passport') {
        const blob = await generatePassportStoryBlob({
          userName: name.trim() || profileCopy.memberFallbackName,
          uniqueCount: passportCount,
          totalRealStudios: Math.max(1, totalRealStudios),
          totalVisits: totalVisitsCount,
          homeZone,
          topStudios: topPassportStudios,
        });
        await shareOrDownloadStoryBlob(
          blob,
          'mi-pasaporte-orza.png',
          profileCopy.passportStoryTitle,
          profileCopy.passportStoryText
        );
      } else {
        const blob = await generateTop4StoryBlob({
          userName: name.trim() || '',
          studios: top4Studios,
        });
        await shareOrDownloadStoryBlob(
          blob,
          'mi-top4-orza.png',
          profileCopy.top4StoryTitle,
          profileCopy.top4StoryText
        );
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('Error al generar tarjeta 9:16:', err);
      }
    } finally {
      setExportingStory(null);
    }
  }

  async function handleSimulateDemoCheckin() {
    if (!user || role !== 'demo_user' || !selectedDemoStudio) return;
    setSimulatingCheckin(true);

    const { error } = await supabase.from('passport_entries').insert({
      user_id: user.id,
      studio_id: selectedDemoStudio,
      is_demo: true,
    });

    setSimulatingCheckin(false);

    if (error) {
      alert(profileCopy.demoCheckinError + error.message);
      return;
    }

    await loadUserAndProfile();
    alert(profileCopy.demoCheckinSuccess);
  }

  const initials = name.trim()
    ? name
        .trim()
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'OZ';

  const hasAdminAccess = ['admin_1', 'admin_2', 'auditor', 'admin'].includes(role);
  const isDemoStudioAccount =
    role === 'demo_studio' ||
    String(user?.email || '').trim().toLowerCase() === 'demo.studio@orzaguide.com' ||
    user?.id === 'd8ce60fb-33ff-400b-99e8-16fbd782a5b3';
  const selectableTiers = USER_SELECTABLE_TIERS_BY_APP[membership] || [];

  return (
    <main className="max-w-md md:max-w-6xl mx-auto min-h-screen px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
      <header className="mb-6">
        <div className="flex md:hidden items-center justify-between gap-2 mb-3">
          <OrzaBrandLink variant="compact" />
          <div className="flex items-center gap-2.5">
            <LangToggle />
            {user && (
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1.5 text-xs font-medium text-navy/55 hover:text-coral transition"
              >
                <LogOut className="w-3.5 h-3.5" /> {profileCopy.signOut}
              </button>
            )}
          </div>
        </div>
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-navy/50 mb-1">
              {profileCopy.eyebrow}
            </p>
            <h1
              className="text-3xl md:text-4xl font-semibold text-navy leading-none"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              {profileCopy.title}
            </h1>
          </div>
          {user && (
            <button
              onClick={handleSignOut}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-navy/10 text-xs font-medium text-navy/65 hover:text-coral hover:border-coral/40 transition"
            >
              <LogOut className="w-3.5 h-3.5" /> {profileCopy.signOut}
            </button>
          )}
        </div>
      </header>

      {loading ? (
        <p className="text-center text-sm text-navy/50 py-16">
          {profileCopy.loading}
        </p>
      ) : !user ? (
        <div className="bg-white rounded-2xl p-5 md:p-6 border border-navy/5 shadow-sm max-w-md mx-auto">
          {redirectTo === '/top4' && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-cream border border-navy/10 text-[11px] text-navy/80">
              {profileCopy.redirectTop4Prefix} <strong>Top 4</strong>{' '}
              {profileCopy.redirectTop4Suffix}
            </div>
          )}
          {redirectTo === '/spot-news' && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-cream border border-coral/25 text-[11px] text-navy/85">
              {profileCopy.redirectSpotNewsPrefix} <strong>Spot News</strong>.
            </div>
          )}

          <div className="flex rounded-xl bg-cream p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(false);
                setAuthError('');
                setEmailInUse(false);
                setResetMessage('');
                setShowPassword(false);
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${
                !isSignUp ? 'bg-navy text-cream shadow-sm' : 'text-navy/60'
              }`}
            >
              {profileCopy.signInTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSignUp(true);
                setAuthError('');
                setEmailInUse(false);
                setResetMessage('');
                setShowPassword(false);
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${
                isSignUp ? 'bg-navy text-cream shadow-sm' : 'text-navy/60'
              }`}
            >
              {profileCopy.signUpTab}
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3.5">
            {isSignUp && (
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1">
                  {profileCopy.nameLabel}
                </label>
                <input
                  type="text"
                  required
                  placeholder={profileCopy.namePlaceholder}
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                />
              </div>
            )}

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1">
                <Mail className="w-3.5 h-3.5" /> {profileCopy.emailLabel}
              </label>
              <input
                type="email"
                required
                placeholder={profileCopy.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1">
                <Lock className="w-3.5 h-3.5" /> {profileCopy.passwordLabel}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  placeholder={profileCopy.passwordPlaceholder}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-cream/60 border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-navy/45 hover:text-navy transition"
                  aria-label={
                    showPassword
                      ? profileCopy.hidePasswordAria
                      : profileCopy.showPasswordAria
                  }
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <div className="text-xs text-coral bg-coral/10 px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2">
                <span>{authError}</span>
                {emailInUse && (
                  <button
                    type="button"
                    onClick={switchToLoginFromNotice}
                    className="font-semibold underline text-navy whitespace-nowrap"
                  >
                    {profileCopy.signInTab}
                  </button>
                )}
              </div>
            )}

            {resetMessage && (
              <p className="text-xs text-green-700 bg-green-50 px-3 py-2 rounded-xl">
                {resetMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-navy text-cream text-xs font-semibold disabled:opacity-50 mt-2"
            >
              {authLoading
                ? profileCopy.processing
                : isSignUp
                ? profileCopy.joinOrza
                : profileCopy.enter}
            </button>

            {!isSignUp && (
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={authLoading}
                className="w-full text-center text-xs font-medium text-navy/60 hover:text-navy transition pt-1"
              >
                {profileCopy.forgotPassword}
              </button>
            )}
          </form>

          <div className="mt-5 pt-4 border-t border-navy/10 text-center space-y-1.5">
            <Link
              href="/"
              className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-xl bg-cream/70 border border-navy/15 text-navy text-xs font-semibold hover:bg-navy/5 transition"
            >
              {profileCopy.continueWithoutAccount}
            </Link>
            <p className="text-[11px] text-navy/50">
              {profileCopy.continueWithoutAccountSub}
            </p>
          </div>
        </div>
      ) : (
        <div className="lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
          <div className="lg:col-span-5">
          {hasAdminAccess && (
            <Link
              href="/admin"
              className="mb-3.5 flex items-center justify-between p-4 rounded-2xl bg-coral text-white shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider">
                    {profileCopy.adminPanelTitle} (
                    {role === 'auditor'
                      ? 'Auditor'
                      : role === 'admin_2'
                      ? 'Admin 2'
                      : 'Admin 1'}
                    )
                  </p>
                  <p className="text-[11px] text-white/85">
                    {role === 'auditor'
                      ? profileCopy.adminAuditorDesc
                      : profileCopy.adminDefaultDesc}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5" />
            </Link>
          )}

          {(ownedStudiosCount > 0 || isDemoStudioAccount) && (
            <Link
              href="/mi-estudio"
              className="mb-4 flex items-center justify-between p-4 rounded-2xl bg-white border border-navy/15 text-navy shadow-sm hover:border-navy transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-navy/10 text-navy flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider">
                      {isDemoStudioAccount
                        ? profileCopy.studioPortalDemoTitle
                        : profileCopy.studioPortalOwnerTitle}
                    </p>
                    {ownedStudiosCount > 0 && ownedTopPlan !== 'free' && (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-coral/15 text-coral">
                        {ownedTopPlan}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-navy/60">
                    {isDemoStudioAccount
                      ? profileCopy.studioPortalDemoDesc
                      : profileCopy.studioPortalOwnerDesc}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-navy/50" />
            </Link>
          )}

          {allowDemoAccess && (
            <Link
              href="/spot-news"
              className="mb-4 flex items-center justify-between p-4 rounded-2xl bg-navy text-cream shadow-sm hover:opacity-95 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cream/15 text-coral flex items-center justify-center">
                  <Newspaper className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider">
                    Spot News
                  </p>
                  <p className="text-[11px] text-cream/75">
                    {profileCopy.spotNewsBannerSub}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-cream/60" />
            </Link>
          )}

          {role === 'demo_user' && (
            <div className="mb-4 bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> {profileCopy.demoEnvTitle}
              </div>
              <p className="text-[11px] text-amber-900/80">
                {profileCopy.demoEnvDesc}
              </p>
              <div className="flex gap-2">
                <select
                  value={selectedDemoStudio}
                  onChange={(e) => setSelectedDemoStudio(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-2 rounded-xl bg-white border border-amber-300 text-xs text-navy outline-none"
                >
                  {demoStudios.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.zone})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleSimulateDemoCheckin}
                  disabled={simulatingCheckin}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-navy text-cream text-xs font-semibold shrink-0"
                >
                  <Stamp className="w-3.5 h-3.5" />
                  {simulatingCheckin ? '...' : profileCopy.simulateBtn}
                </button>
              </div>
            </div>
          )}

          {/* Member Card + Estadísticas dinámicas + Exportar 9:16 Stories */}
          <div className="bg-navy text-cream rounded-2xl p-5 mb-5 shadow-sm">
            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-12 h-12 rounded-full bg-cream/15 border border-cream/20 flex items-center justify-center text-sm font-semibold tracking-wider shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2
                    className="text-xl font-semibold leading-tight truncate"
                    style={{ fontFamily: 'var(--font-serif), serif' }}
                  >
                    {name.trim() || profileCopy.memberFallbackName}
                  </h2>
                  {role === 'ambassador' && (
                    <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-coral text-white">
                      {profileCopy.ambassadorBadge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-cream/65 mt-0.5 truncate">
                  {user.email}
                </p>
                {membership && membership !== 'Directo / Varias' && (
                  <p className="text-[10px] text-sky mt-1 font-medium">
                    {membership}
                    {membershipTier ? ` · ${membershipTier}` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-4 border-t border-cream/10">
              <Link
                href="/passport"
                className="bg-cream/10 rounded-xl p-3 hover:bg-cream/15 transition"
              >
                <p className="text-[10px] uppercase tracking-[0.15em] text-cream/60">
                  Passport
                </p>
                <p className="text-xl font-bold mt-0.5">
                  {passportCount}
                </p>
              </Link>

              <Link
                href="/top4"
                className="bg-cream/10 rounded-xl p-3 hover:bg-cream/15 transition"
              >
                <p className="text-[10px] uppercase tracking-[0.15em] text-cream/60">
                  Top 4
                </p>
                <p className="text-xl font-bold mt-0.5">
                  {top4Count}{' '}
                  <span className="text-xs font-normal text-cream/55">/ 4</span>
                </p>
              </Link>
            </div>

            {/* Tarjeta Viral Stories 9:16 (1080x1920 PNG) */}
            <div className="mt-3.5 pt-3.5 border-t border-cream/10 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.16em] text-cream/60 font-semibold">
                {profileCopy.shareStoriesTitle}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleExportStory('passport')}
                  disabled={Boolean(exportingStory)}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-cream text-navy text-[11px] font-semibold hover:opacity-95 transition disabled:opacity-60"
                >
                  {exportingStory === 'passport' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5 text-coral" />
                  )}
                  {profileCopy.passportStoryBtn}
                </button>

                <button
                  type="button"
                  onClick={() => handleExportStory('top4')}
                  disabled={Boolean(exportingStory) || top4Studios.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-coral text-white text-[11px] font-semibold hover:opacity-95 transition disabled:opacity-50"
                >
                  {exportingStory === 'top4' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  {profileCopy.top4StoryBtn}
                </button>
              </div>
            </div>
          </div>
          </div>

          <div className="lg:col-span-7">
          {/* Sección Mis Cupones (promotion_claims) */}
          <section className="mb-5 bg-white rounded-2xl p-4 border border-navy/10 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-navy">
                <Tag className="w-4 h-4 text-coral shrink-0" />
                <h3
                  className="text-xl font-semibold leading-none"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {profileCopy.myCouponsTitle}
                </h3>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cream text-navy/70">
                {promotionClaims.length}{' '}
                {promotionClaims.length === 1
                  ? profileCopy.couponSingular
                  : profileCopy.couponPlural}
              </span>
            </div>

            {promotionClaims.length === 0 ? (
              <div className="p-3.5 rounded-xl bg-cream/60 text-center space-y-2">
                <p className="text-xs text-navy/65">
                  {profileCopy.emptyCoupons}
                </p>
                <Link
                  href="/"
                  className="inline-block text-[11px] font-semibold text-coral underline"
                >
                  {profileCopy.explorePromosCta}
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {promotionClaims.map((claim) => {
                  const promo = claim.studio_promotions;
                  const st = claim.studios;
                  const isLastMinute = promo?.type === 'last_minute';
                  const expiredByTime = isClaimExpired(claim, nowTick);
                  const effectiveStatus = expiredByTime
                    ? 'expired'
                    : claim.status;
                  const statusLabelMap = {
                    claimed: profileCopy.statusClaimed,
                    redeemed: profileCopy.statusRedeemed,
                    expired: profileCopy.statusExpired,
                    canceled: profileCopy.statusCanceled,
                  };
                  const statusMeta = {
                    label:
                      statusLabelMap[effectiveStatus] ||
                      profileCopy.statusClaimed,
                    style:
                      CLAIM_STATUS_STYLES[effectiveStatus] ||
                      CLAIM_STATUS_STYLES.claimed,
                  };
                  const countdown = claim.expires_at
                    ? formatExpirationCountdown(claim.expires_at, lang, nowTick)
                    : null;
                  const cooldownInfo =
                    isLastMinute && expiredByTime
                      ? getClaimCooldownInfo(claim, nowTick)
                      : null;

                  return (
                    <div
                      key={claim.id}
                      className={`p-3 rounded-xl border space-y-2 ${
                        effectiveStatus === 'redeemed' ||
                        effectiveStatus === 'expired'
                          ? 'bg-cream/40 border-navy/5 opacity-75'
                          : isLastMinute
                          ? 'bg-coral/10 border-coral/25'
                          : 'bg-cream/80 border-navy/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isLastMinute && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-navy text-cream">
                                <Zap className="w-2.5 h-2.5 text-coral" /> Last Minute
                              </span>
                            )}
                            {promo?.discount_label && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-coral text-white">
                                {promo.discount_label}
                              </span>
                            )}
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${statusMeta.style}`}
                            >
                              {statusMeta.label}
                            </span>
                            {cooldownInfo?.active && (
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                {profileCopy.cooldownActiveBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-navy mt-1 leading-snug">
                            {promo?.title || profileCopy.studioPromoFallback}
                          </p>
                          {st && (
                            <Link
                              href={`/studio/${st.slug}`}
                              className="text-[11px] text-navy/60 hover:text-coral transition inline-block mt-0.5"
                            >
                              {st.name} · {st.zone} →
                            </Link>
                          )}
                        </div>
                      </div>

                      {countdown && effectiveStatus !== 'redeemed' && (
                        <div
                          className={`flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg ${
                            countdown.expired
                              ? 'bg-coral/15 text-coral'
                              : 'bg-white/90 text-navy border border-coral/20'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5 text-coral shrink-0" />
                          <span>
                            {countdown.expired
                              ? profileCopy.expiredAtLabel.replace(
                                  '{time}',
                                  countdown.timeLabel
                                )
                              : profileCopy.expiresInLabel
                                  .replace(
                                    '{remaining}',
                                    countdown.remainingLabel
                                  )
                                  .replace('{time}', countdown.timeLabel)}
                          </span>
                        </div>
                      )}

                      {cooldownInfo?.active && (
                        <p className="text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg leading-snug">
                          {profileCopy.cooldownActiveNote.replace(
                            '{remaining}',
                            cooldownInfo.remainingLabel
                          )}
                        </p>
                      )}

                      {promo?.coupon_code && (
                        <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-navy/10">
                          <span className="text-xs font-mono font-bold text-navy tracking-wider">
                            {promo.coupon_code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(promo.coupon_code)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy text-cream text-[11px] font-semibold hover:bg-coral transition shrink-0"
                          >
                            {copiedCode === promo.coupon_code ? (
                              <>
                                <Check className="w-3.5 h-3.5" />{' '}
                                {profileCopy.copied}
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />{' '}
                                {profileCopy.copy}
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      {isLastMinute && (
                        <p className="text-[10px] text-navy/65 leading-snug">
                          {normalizeLastMinuteTerms(
                            promo?.terms,
                            studioCopy.lastMinuteRule
                          )}
                        </p>
                      )}

                      {promo?.valid_until && !claim.expires_at && (
                        <p className="text-[10px] text-navy/50">
                          {profileCopy.validUntil}{' '}
                          {new Date(promo.valid_until).toLocaleDateString(
                            lang === 'en' ? 'en-US' : 'es-MX',
                            { day: 'numeric', month: 'short', year: 'numeric' }
                          )}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Cortesías Embajador */}
          {(role === 'ambassador' || vouchers.length > 0) && (
            <div className="mb-5 bg-white rounded-2xl p-4 border border-coral/25 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-coral text-[10px] font-bold uppercase tracking-wider">
                  <Ticket className="w-3.5 h-3.5" /> {profileCopy.vouchersTitle}
                </div>
                <span className="text-[10px] font-semibold text-navy/50">
                  {vouchers.filter((v) => !v.is_redeemed).length}{' '}
                  {profileCopy.vouchersAvailable}
                </span>
              </div>

              {vouchers.length === 0 ? (
                <p className="text-xs text-navy/55">
                  {profileCopy.vouchersEmpty}
                </p>
              ) : (
                <div className="space-y-2">
                  {vouchers.map((v) => (
                    <div
                      key={v.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                        v.is_redeemed
                          ? 'bg-cream/40 border-navy/5 opacity-60'
                          : 'bg-cream/80 border-coral/20'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-navy">
                            {v.code}
                          </span>
                          {v.is_redeemed && (
                            <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-navy/10 text-navy/60">
                              {profileCopy.voucherRedeemed}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-navy/80 mt-0.5">
                          {v.benefit_description}
                        </p>
                        <p className="text-[10px] text-navy/50">
                          {v.studios?.name || profileCopy.voucherAnyStudio} ·{' '}
                          {profileCopy.voucherExpires}{' '}
                          {new Date(v.expires_at).toLocaleDateString(
                            lang === 'en' ? 'en-US' : 'es-MX',
                            {
                              day: 'numeric',
                              month: 'short',
                            }
                          )}
                        </p>
                      </div>

                      {!v.is_redeemed && (
                        <button
                          type="button"
                          onClick={() => handleCopyCode(v.code)}
                          className="p-2 rounded-xl bg-navy text-cream hover:bg-coral transition shrink-0"
                          title={profileCopy.copyCodeTitle}
                        >
                          {copiedCode === v.code ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Preferencias (incluye membership + membership_tier) */}
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm space-y-4 mb-5"
          >
            <h3
              className="text-xl font-semibold text-navy"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              {profileCopy.preferencesTitle}
            </h3>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1.5">
                {profileCopy.nameLabel}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1.5">
                <CreditCard className="w-3.5 h-3.5" />{' '}
                {profileCopy.mainMembershipLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {MEMBERSHIPS.map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => handleSelectMembership(m)}
                    className={`py-2 px-3 rounded-xl text-xs font-medium transition border ${
                      membership === m
                        ? 'bg-navy text-cream border-navy'
                        : 'bg-white text-navy/75 border-navy/10'
                    }`}
                  >
                    {m === 'Directo / Varias'
                      ? profileCopy.directMembershipOption
                      : m}
                  </button>
                ))}
              </div>
            </div>

            {/* Selector de nivel específico (profiles.membership_tier) */}
            {selectableTiers.length > 0 && (
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1.5">
                  <Layers className="w-3.5 h-3.5" />{' '}
                  {profileCopy.yourTierOf.replace('{membership}', membership)}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {selectableTiers.map((tier) => {
                    const active = membershipTier === tier;
                    return (
                      <button
                        type="button"
                        key={tier}
                        onClick={() => setMembershipTier(active ? '' : tier)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border ${
                          active
                            ? 'bg-coral text-white border-coral'
                            : 'bg-cream/60 text-navy border-navy/10 hover:border-navy/30'
                        }`}
                      >
                        {tier}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-navy/50 mt-1.5">
                  {profileCopy.tierHint}
                </p>
              </div>
            )}

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1.5">
                <MapPin className="w-3.5 h-3.5" /> {profileCopy.mainZoneLabel}
              </label>
              <select
                value={homeZone}
                onChange={(e) => setHomeZone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
              >
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z === 'Otra zona' ? profileCopy.otherZoneOption : z}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className={`w-full py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition ${
                saved ? 'bg-coral text-white' : 'bg-navy text-cream'
              }`}
            >
              {saved ? (
                <>
                  <Check className="w-4 h-4" /> {profileCopy.changesSaved}
                </>
              ) : (
                profileCopy.saveChanges
              )}
            </button>
          </form>

          {/* Sección discreta: Eliminar cuenta (Apple 5.1.1(v) / Google Play) */}
          <section className="bg-white rounded-2xl p-4 border border-coral/20 shadow-sm space-y-2.5 mb-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-navy/70">
                  {profileCopy.deleteAccountSectionTitle}
                </h3>
                <p className="text-[11px] text-navy/55 leading-relaxed">
                  {profileCopy.deleteAccountSectionDesc}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openDeleteAccountModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-coral/35 text-coral text-xs font-semibold hover:bg-coral/5 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {profileCopy.deleteAccountOpenBtn}
            </button>
          </section>
          </div>
        </div>
      )}

      {/* Enlaces discretos legales y soporte */}
      <nav
        aria-label="Legal"
        className="mt-8 pt-4 border-t border-navy/10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-navy/55"
      >
        <Link href="/privacidad" className="hover:text-coral transition">
          {profileCopy.legalLinkPrivacy}
        </Link>
        <span aria-hidden="true" className="text-navy/25">
          ·
        </span>
        <Link href="/terminos" className="hover:text-coral transition">
          {profileCopy.legalLinkTerms}
        </Link>
        <span aria-hidden="true" className="text-navy/25">
          ·
        </span>
        <Link href="/soporte" className="hover:text-coral transition">
          {profileCopy.legalLinkSupport}
        </Link>
      </nav>

      {/* Modal de doble confirmación para eliminar cuenta */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 bg-navy/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          onClick={closeDeleteAccountModal}
        >
          <div
            className="bg-cream w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-xl border border-navy/10 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coral flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {profileCopy.deleteAccountModalEyebrow}
                </p>
                <h2
                  className="text-2xl font-semibold text-navy leading-tight"
                  style={{ fontFamily: 'var(--font-serif), serif' }}
                >
                  {profileCopy.deleteAccountModalTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDeleteAccountModal}
                disabled={deletingAccount}
                className="p-1.5 rounded-full bg-navy/5 text-navy hover:bg-navy/10 transition shrink-0"
                aria-label={profileCopy.deleteAccountCancelBtn}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-navy/75 leading-relaxed bg-white rounded-xl p-3.5 border border-coral/20">
              {profileCopy.deleteAccountModalWarning}
            </p>

            <form onSubmit={handleConfirmDeleteAccount} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/60 mb-1.5">
                  {profileCopy.deleteAccountConfirmLabel}
                </label>
                <input
                  type="text"
                  autoComplete="off"
                  value={deleteConfirmInput}
                  onChange={(e) => setDeleteConfirmInput(e.target.value)}
                  placeholder={profileCopy.deleteAccountConfirmPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/15 text-sm text-navy font-semibold tracking-wider uppercase focus:outline-none focus:border-coral"
                />
              </div>

              {deleteAccountError && (
                <p className="text-xs text-coral bg-coral/10 px-3 py-2 rounded-xl">
                  {deleteAccountError}
                </p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeDeleteAccountModal}
                  disabled={deletingAccount}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-white border border-navy/15 text-navy text-xs font-semibold hover:bg-navy/5 transition disabled:opacity-50"
                >
                  {profileCopy.deleteAccountCancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={
                    deletingAccount ||
                    deleteConfirmInput.trim().toUpperCase() !==
                      (profileCopy.deleteAccountConfirmWord || 'ELIMINAR')
                  }
                  className="flex-1 py-2.5 px-4 rounded-xl bg-coral text-white text-xs font-semibold hover:opacity-95 transition disabled:opacity-40"
                >
                  {deletingAccount
                    ? profileCopy.deleteAccountDeleting
                    : profileCopy.deleteAccountConfirmBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BottomNav />
    </main>
  );
}
