'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useOrzaLang, UI_COPY } from '../lib/i18n';
import { X, CheckCircle2, Send, Sparkles } from 'lucide-react';

export default function StudioRequestModal({
  isOpen,
  onClose,
  initialStudioName = '',
  userId = null,
}) {
  const { lang } = useOrzaLang();
  const t = UI_COPY[lang]?.home || UI_COPY.es.home;

  const [studioName, setStudioName] = useState('');
  const [zone, setZone] = useState('');
  const [instagramOrLink, setInstagramOrLink] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;
    setStudioName(String(initialStudioName || '').trim());
    setZone('');
    setInstagramOrLink('');
    setContactEmail('');
    setErrorMsg('');
    setSubmitted(false);
    setSubmitting(false);

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!cancelled && data?.session?.user?.email) {
          setContactEmail(data.session.user.email);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isOpen, initialStudioName]);

  useEffect(() => {
    if (!submitted) return undefined;
    const timer = setTimeout(() => {
      onClose();
    }, 1800);
    return () => clearTimeout(timer);
  }, [submitted, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanName = studioName.trim();
    const cleanZone = zone.trim();
    const cleanLink = instagramOrLink.trim();
    const cleanEmail = contactEmail.trim();

    if (!cleanName || !cleanZone || submitting) return;

    setSubmitting(true);
    setErrorMsg('');

    try {
      let activeUserId = userId || null;
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        activeUserId = sessionData?.session?.user?.id || null;
      } catch {
        activeUserId = userId || null;
      }

      const basePayload = {
        studio_name: cleanName,
        zone: cleanZone,
        instagram_or_link: cleanLink || null,
        contact_email: cleanEmail || null,
      };

      const insertPayload = activeUserId
        ? { ...basePayload, user_id: activeUserId }
        : basePayload;

      // IMPORTANTE: No encadenar .select() ni .single() porque usuarios anónimos/no-admin
      // solo tienen permiso de INSERT por RLS (no de SELECT).
      let { error } = await supabase
        .from('studio_requests')
        .insert(insertPayload);

      if (error && activeUserId) {
        const retryRes = await supabase
          .from('studio_requests')
          .insert(basePayload);
        error = retryRes.error;
      }

      setSubmitting(false);

      if (error) {
        console.error('Error al insertar en studio_requests:', error);
        setErrorMsg(t.requestErrorGeneric);
        return;
      }

      setSubmitted(true);
    } catch (err) {
      console.error('Error inesperado al enviar solicitud de estudio:', err);
      setSubmitting(false);
      setErrorMsg(t.requestErrorGeneric);
      return;
    }

    // Notificación por correo en try/catch independiente: aunque falle, la solicitud ya quedó confirmada.
    try {
      await fetch('/api/studio-requests/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studio_name: cleanName,
          zone: cleanZone,
          instagram_or_link: cleanLink || null,
          contact_email: cleanEmail || null,
        }),
      });
    } catch {
      // Silencioso para no afectar la experiencia del usuario
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-navy/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-cream w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-xl border border-navy/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coral flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> {t.requestModalEyebrow}
            </p>
            <h2
              className="text-2xl font-semibold text-navy leading-tight mt-0.5"
              style={{ fontFamily: 'var(--font-serif), serif' }}
            >
              {t.requestModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.requestModalClose}
            className="p-1.5 rounded-full bg-navy/5 text-navy hover:bg-navy/10 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="bg-white rounded-2xl p-6 text-center border border-navy/10 space-y-2.5">
            <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-navy">
              {t.requestSuccessTitle}
            </p>
            <p className="text-xs text-navy/60 leading-relaxed">
              {t.requestSuccessSub}
            </p>
          </div>
        ) : (
          <>
            <p className="text-xs text-navy/65 leading-relaxed mb-4">
              {t.requestModalSubtitle}
            </p>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1">
                  {t.requestStudioNameLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={studioName}
                  onChange={(e) => setStudioName(e.target.value)}
                  placeholder={t.requestStudioNamePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1">
                  {t.requestZoneLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  placeholder={t.requestZonePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1">
                  {t.requestLinkLabel}
                </label>
                <input
                  type="text"
                  value={instagramOrLink}
                  onChange={(e) => setInstagramOrLink(e.target.value)}
                  placeholder={t.requestLinkPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-navy/55 mb-1">
                  {t.requestEmailLabel}
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder={t.requestEmailPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-navy/10 text-sm text-navy focus:outline-none focus:border-navy"
                />
              </div>

              {errorMsg && (
                <p className="text-xs text-coral bg-coral/10 px-3 py-2 rounded-xl">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-navy text-cream text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? t.requestSubmitting : t.requestSubmitBtn}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
