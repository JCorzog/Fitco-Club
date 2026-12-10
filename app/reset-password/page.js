'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { useOrzaLang, UI_COPY } from '../../lib/i18n';
import OrzaBrandLink from '../../components/OrzaBrandLink';
import LangToggle from '../../components/LangToggle';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { lang } = useOrzaLang();
  const t = UI_COPY[lang]?.resetPassword || UI_COPY.es.resetPassword;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const { data: authSub } = supabase.auth.onAuthStateChange((event) => {
      if (active && event === 'PASSWORD_RECOVERY') {
        setError('');
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const hasRecoveryHash =
        typeof window !== 'undefined' &&
        (window.location.hash.includes('access_token=') ||
          window.location.search.includes('code='));
      if (!data?.session && !hasRecoveryHash) {
        setError(t.expiredError);
      }
    });

    return () => {
      active = false;
      authSub?.subscription?.unsubscribe();
    };
  }, [t.expiredError]);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setError('');

    if (password.trim().length < 8) {
      setError(t.minLenError);
      return;
    }

    if (password !== confirmPassword) {
      setError(t.mismatchError);
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) {
      setError(t.expiredError);
    } else {
      setSuccess(true);
      setTimeout(() => router.push('/perfil'), 2500);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form
        onSubmit={handleUpdatePassword}
        className="w-full max-w-md bg-white p-6 rounded-2xl border border-navy/10 shadow-sm space-y-4"
      >
        <div className="flex md:hidden items-center justify-between gap-2">
          <OrzaBrandLink variant="compact" />
          <LangToggle />
        </div>
        <h1
          className="text-2xl font-semibold text-navy"
          style={{ fontFamily: 'var(--font-serif), serif' }}
        >
          {t.title}
        </h1>

        {success ? (
          <p className="text-emerald-700 text-sm">{t.successMsg}</p>
        ) : (
          <>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60 mb-1">
                {t.newPasswordLabel}
              </label>
              <input
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-navy/15 bg-cream/50 rounded-xl p-2.5 text-sm text-navy outline-none focus:border-navy"
                placeholder="••••••••"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60 mb-1">
                {t.confirmPasswordLabel}
              </label>
              <input
                type="password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full border border-navy/15 bg-cream/50 rounded-xl p-2.5 text-sm text-navy outline-none focus:border-navy"
                placeholder="••••••••"
              />
            </div>

            {error && <p className="text-coral text-xs font-medium">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-navy text-cream py-3 rounded-xl text-xs font-semibold disabled:opacity-50 hover:opacity-95 transition"
            >
              {loading ? t.saving : t.saveBtn}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
