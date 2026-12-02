'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import {
  Compass,
  BookOpen,
  Trophy,
  User,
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

export default function PerfilPage() {
  const router = useRouter();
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
  const [homeZone, setHomeZone] = useState('Polanco');
  const [role, setRole] = useState('user');
  const [ownedStudiosCount, setOwnedStudiosCount] = useState(0);
  const [passportCount, setPassportCount] = useState(0);
  const [top4Count, setTop4Count] = useState(0);
  const [saved, setSaved] = useState(false);

  // Estado Embajador (Vouchers descubiertos)
  const [vouchers, setVouchers] = useState([]);
  const [copiedCode, setCopiedCode] = useState(null);

  // Estado Demo User (Check-in simulado is_demo = true)
  const [demoStudios, setDemoStudios] = useState([]);
  const [selectedDemoStudio, setSelectedDemoStudio] = useState('');
  const [simulatingCheckin, setSimulatingCheckin] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get('redirect');
    if (next && next.startsWith('/') && !next.startsWith('//')) {
      setRedirectTo(next);
    }
  }, []);

  async function loadUserAndProfile() {
    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const top4 = JSON.parse(localStorage.getItem('fitco_top4') || '[]');
    setTop4Count(top4.length);

    if (session?.user) {
      setUser(session.user);

      const [profileRes, entriesRes, ownedRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single(),
        supabase
          .from('passport_entries')
          .select('studio_id')
          .eq('user_id', session.user.id),
        supabase
          .from('studios')
          .select('id', { count: 'exact', head: true })
          .eq('owner_id', session.user.id),
      ]);

      const currentRole = profileRes.data?.role || 'user';

      if (profileRes.data) {
        setName(profileRes.data.name || '');
        setMembership(profileRes.data.membership || 'Wellhub');
        setHomeZone(profileRes.data.home_zone || 'Polanco');
        setRole(currentRole);
        if (Array.isArray(profileRes.data.top4)) {
          const mergedTop4 = Array.from(
            new Set([...profileRes.data.top4, ...top4])
          ).slice(0, 4);
          setTop4Count(mergedTop4.length);
        }
      }

      if (entriesRes.data) {
        const uniqueStudios = new Set(
          entriesRes.data.map((e) => e.studio_id).filter(Boolean)
        );
        setPassportCount(uniqueStudios.size);
      } else {
        setPassportCount(0);
      }

      setOwnedStudiosCount(ownedRes.count || 0);

      // Cortesías descubiertas si es Embajador o Admin 1
      if (currentRole === 'ambassador' || currentRole === 'admin_1') {
        const { data: vouchersData } = await supabase
          .from('ambassador_vouchers')
          .select('*, studios(name)')
          .eq('ambassador_id', session.user.id)
          .order('expires_at', { ascending: true });

        if (vouchersData) setVouchers(vouchersData);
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
      setUser(null);
      setPassportCount(0);
      setOwnedStudiosCount(0);
      setVouchers([]);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadUserAndProfile();
  }, []);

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
          data: { name: authName.trim() || 'Miembro Orza' },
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
          setAuthError('Correo en uso');
        } else {
          setAuthError(error.message);
        }
      } else if (
        data?.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setEmailInUse(true);
        setAuthError('Correo en uso');
      } else if (data?.session && redirectTo) {
        setAuthLoading(false);
        router.push(redirectTo);
        return;
      } else {
        await loadUserAndProfile();
        if (!data?.session) {
          setResetMessage(
            '¡Cuenta creada! Revisa tu correo para confirmarla y luego inicia sesión.'
          );
        }
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError('Correo o contraseña incorrectos.');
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
      setAuthError('Escribe tu correo electrónico arriba para enviarte el enlace.');
      return;
    }

    setAuthLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setAuthLoading(false);

    if (error) {
      setAuthError(
        'No pudimos enviar el correo. Intenta de nuevo en unos minutos.'
      );
    } else {
      setResetMessage(
        '¡Listo! Revisa tu correo (o spam) para restablecer tu contraseña.'
      );
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!user) return;

    const { error } = await supabase
      .from('profiles')
      .update({
        name: name.trim() || 'Miembro Orza',
        membership,
        home_zone: homeZone,
      })
      .eq('id', user.id);

    if (!error) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setUser(null);
    setRole('user');
    setOwnedStudiosCount(0);
    setPassportCount(0);
    setVouchers([]);
  }

  function handleCopyCode(code) {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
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
      alert('Error en simulación: ' + error.message);
      return;
    }

    await loadUserAndProfile();
    alert('¡Check-in Demo registrado! (Marcado como is_demo = true)');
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

  return (
    <main className="max-w-md mx-auto min-h-screen px-4 pt-6 pb-24">
      <header className="mb-6 flex items-end justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-navy/50 mb-1">
            Member Card
          </p>
          <h1
            className="text-3xl font-semibold text-navy leading-none"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            Tu Perfil
          </h1>
        </div>

        {user && (
          <button
            onClick={handleSignOut}
            className="flex items-center gap-1.5 text-xs font-medium text-navy/55 hover:text-coral transition pb-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Salir
          </button>
        )}
      </header>

      {loading ? (
        <p className="text-center text-sm text-navy/50 py-16">Cargando perfil...</p>
      ) : !user ? (
        <div className="bg-white rounded-2xl p-5 border border-navy/5 shadow-sm">
          {redirectTo === '/top4' && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-cream border border-navy/10 text-[11px] text-navy/80">
              Inicia sesión o crea tu cuenta para volver a tu <strong>Top 4</strong> y
              compartirlo en Stories.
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
              Iniciar sesión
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
              Crear cuenta
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3.5">
            {isSignUp && (
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1">
                  Nombre o apodo
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Alex"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                />
              </div>
            )}

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1">
                <Mail className="w-3.5 h-3.5" /> Correo electrónico
              </label>
              <input
                type="email"
                required
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1">
                <Lock className="w-3.5 h-3.5" /> Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  placeholder="Mínimo 8 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-cream/60 border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-navy/45 hover:text-navy transition"
                  aria-label={
                    showPassword ? 'Ocultar contraseña' : 'Ver contraseña'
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
                    Iniciar sesión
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
                ? 'Procesando...'
                : isSignUp
                ? 'Unirme a Orza'
                : 'Entrar'}
            </button>

            {!isSignUp && (
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={authLoading}
                className="w-full text-center text-xs font-medium text-navy/60 hover:text-navy transition pt-1"
              >
                ¿Olvidaste tu contraseña?
              </button>
            )}
          </form>
        </div>
      ) : (
        <>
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
                    Panel Maestro (
                    {role === 'auditor'
                      ? 'Auditor'
                      : role === 'admin_2'
                      ? 'Admin 2'
                      : 'Admin 1'}
                    )
                  </p>
                  <p className="text-[11px] text-white/85">
                    {role === 'auditor'
                      ? 'Auditoría Reales vs. Fake y bitácora'
                      : 'Estadísticas, estudios, firmas y moderación'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5" />
            </Link>
          )}

          {(ownedStudiosCount > 0 || role === 'demo_studio') && (
            <Link
              href="/mi-estudio"
              className="mb-4 flex items-center justify-between p-4 rounded-2xl bg-white border border-navy/15 text-navy shadow-sm hover:border-navy transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-navy/10 text-navy flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider">
                    {role === 'demo_studio'
                      ? 'Portal Estudio (Modo Demo)'
                      : 'Administrar mi Estudio'}
                  </p>
                  <p className="text-[11px] text-navy/60">
                    {role === 'demo_studio'
                      ? 'Simular promociones y estadísticas para ventas'
                      : 'Configurar promociones mensuales y métricas'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-navy/50" />
            </Link>
          )}

          {role === 'demo_user' && (
            <div className="mb-4 bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> Entorno Demo User (Check-in
                Fake)
              </div>
              <p className="text-[11px] text-amber-900/80">
                Simula visitas en vivo sin alterar los contadores reales ni el GPS.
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
                  {simulatingCheckin ? '...' : 'Simular'}
                </button>
              </div>
            </div>
          )}

          {(role === 'ambassador' || vouchers.length > 0) && (
            <div className="mb-5 bg-white rounded-2xl p-4 border border-coral/25 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-coral text-[10px] font-bold uppercase tracking-wider">
                  <Ticket className="w-3.5 h-3.5" /> Cortesías Embajador
                </div>
                <span className="text-[10px] font-semibold text-navy/50">
                  {vouchers.filter((v) => !v.is_redeemed).length} disponibles
                </span>
              </div>

              {vouchers.length === 0 ? (
                <p className="text-xs text-navy/55">
                  Aún no tienes códigos descubiertos asignados este mes.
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
                              Canjeado
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-navy/80 mt-0.5">
                          {v.benefit_description}
                        </p>
                        <p className="text-[10px] text-navy/50">
                          {v.studios?.name || 'Cualquier estudio aliado'} · Vence{' '}
                          {new Date(v.expires_at).toLocaleDateString('es-MX', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </p>
                      </div>

                      {!v.is_redeemed && (
                        <button
                          type="button"
                          onClick={() => handleCopyCode(v.code)}
                          className="p-2 rounded-xl bg-navy text-cream hover:bg-coral transition shrink-0"
                          title="Copiar código"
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

          <div className="bg-navy text-cream rounded-2xl p-5 mb-5 shadow-sm">
            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-12 h-12 rounded-full bg-cream/15 border border-cream/20 flex items-center justify-center text-sm font-semibold tracking-wider">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2
                    className="text-xl font-semibold leading-tight truncate"
                    style={{ fontFamily: 'var(--font-serif), serif' }}
                  >
                    {name.trim() || 'Miembro Orza'}
                  </h2>
                  {role === 'ambassador' && (
                    <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-coral text-white">
                      Embajador
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-cream/65 mt-0.5 truncate">
                  {user.email}
                </p>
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
                  {passportCount}{' '}
                  <span className="text-xs font-normal text-cream/55">/ 208</span>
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
          </div>

          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl p-4 border border-navy/5 shadow-sm space-y-4 mb-5"
          >
            <h3
              className="text-xl font-semibold text-navy"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              Tus preferencias
            </h3>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1.5">
                Nombre o apodo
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
                <CreditCard className="w-3.5 h-3.5" /> Membresía principal
              </label>
              <div className="grid grid-cols-2 gap-2">
                {MEMBERSHIPS.map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setMembership(m)}
                    className={`py-2 px-3 rounded-xl text-xs font-medium transition border ${
                      membership === m
                        ? 'bg-navy text-cream border-navy'
                        : 'bg-white text-navy/75 border-navy/10'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-navy/55 mb-1.5">
                <MapPin className="w-3.5 h-3.5" /> Zona principal en CDMX
              </label>
              <select
                value={homeZone}
                onChange={(e) => setHomeZone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
              >
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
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
                  <Check className="w-4 h-4" /> Cambios guardados
                </>
              ) : (
                'Guardar cambios'
              )}
            </button>
          </form>
        </>
      )}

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
          <Link href="/top4" className="flex flex-col items-center gap-1">
            <Trophy className="w-5 h-5" />
            Top 4
          </Link>
          <Link href="/perfil" className="flex flex-col items-center gap-1 text-navy">
            <User className="w-5 h-5" />
            Perfil
          </Link>
        </div>
      </nav>
    </main>
  );
}
