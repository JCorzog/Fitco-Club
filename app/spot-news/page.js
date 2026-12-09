'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import {
  canSeeDemoStudios,
  normalizeExternalUrl,
} from '../../lib/monetization';
import { useOrzaLang, UI_COPY } from '../../lib/i18n';
import OrzaBrandLink from '../../components/OrzaBrandLink';
import LangToggle from '../../components/LangToggle';
import BottomNav from '../../components/BottomNav';
import {
  Newspaper,
  Sparkles,
  HeartPulse,
  Building2,
  UserCheck,
  Copy,
  Check,
  ExternalLink,
  Tag,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';

function resolveNewsCategory(item) {
  const raw = String(
    item?.category || item?.type || item?.section || item?.kind || ''
  )
    .trim()
    .toLowerCase();
  if (raw === 'recovery_blog' || raw.includes('recovery') || raw.includes('salud')) {
    return 'recovery_blog';
  }
  return 'promo_drop';
}

export default function SpotNewsPage() {
  const { lang } = useOrzaLang();
  const t = UI_COPY[lang]?.spotNews || UI_COPY.es.spotNews;

  const [items, setItems] = useState([]);
  const [studiosById, setStudiosById] = useState({});
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState('promo_drop'); // 'promo_drop' | 'recovery_blog'
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);
  const [revealedCodes, setRevealedCodes] = useState({});

  function toggleRevealCode(itemId) {
    setRevealedCodes((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  }

  useEffect(() => {
    async function loadSpotNews() {
      setLoading(true);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      setIsAuthenticated(Boolean(session?.user));

      let profile = null;
      if (session?.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('id, email, role')
          .eq('id', session.user.id)
          .single();
        profile = profileData || null;
      }

      const allowDemo = canSeeDemoStudios(session?.user, profile);

      let queryWithStudio = supabase
        .from('spot_news')
        .select('*, studios(id, name, slug, zone)')
        .order('created_at', { ascending: false });

      if (!allowDemo) {
        queryWithStudio = queryWithStudio.or('is_demo.is.null,is_demo.eq.false');
      }

      let { data, error } = await queryWithStudio;

      // Fallback si spot_news no tiene relación FK explícita con studios
      if (error) {
        let fallbackQuery = supabase
          .from('spot_news')
          .select('*')
          .order('created_at', { ascending: false });
        if (!allowDemo) {
          fallbackQuery = fallbackQuery.or('is_demo.is.null,is_demo.eq.false');
        }
        const fallbackRes = await fallbackQuery;
        data = fallbackRes.data || [];
      }

      const filtered = (data || []).filter((entry) => {
        if (entry.is_published === false) return false;
        if (!allowDemo && entry.is_demo) return false;
        return true;
      });

      // Resolver estudios referenciados por studio_id si no vinieron anidados
      const missingStudioIds = Array.from(
        new Set(
          filtered
            .filter((entry) => entry.studio_id && !entry.studios)
            .map((entry) => entry.studio_id)
        )
      );

      if (missingStudioIds.length > 0) {
        let studiosQuery = supabase
          .from('studios')
          .select('id, name, slug, zone, is_demo')
          .in('id', missingStudioIds);
        if (!allowDemo) {
          studiosQuery = studiosQuery.or('is_demo.is.null,is_demo.eq.false');
        }
        const { data: studioRows } = await studiosQuery;
        const map = {};
        (studioRows || []).forEach((st) => {
          map[st.id] = st;
        });
        setStudiosById(map);
      } else {
        setStudiosById({});
      }

      setItems(filtered);
      setLoading(false);
    }

    loadSpotNews();
  }, []);

  function handleCopyCode(code) {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  const promoDrops = items.filter(
    (item) => resolveNewsCategory(item) === 'promo_drop'
  );
  const recoveryArticles = items.filter(
    (item) => resolveNewsCategory(item) === 'recovery_blog'
  );

  const visibleItems =
    activeTab === 'promo_drop' ? promoDrops : recoveryArticles;

  return (
    <main className="max-w-md md:max-w-6xl mx-auto min-h-screen px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
      {/* Header Editorial + Selector ES / EN */}
      <header className="mb-5">
        <div className="flex md:hidden items-center justify-between gap-2 mb-3">
          <OrzaBrandLink variant="compact" />
          <LangToggle />
        </div>

        <div className="bg-navy text-cream rounded-3xl p-5 md:p-7 shadow-sm space-y-2">
          <p className="text-[10px] uppercase tracking-[0.2em] text-coral font-bold flex items-center gap-1.5">
            <Newspaper className="w-3.5 h-3.5" /> {t.eyebrow}
          </p>
          <h1
            className="text-3xl md:text-4xl font-semibold leading-tight"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.title}
          </h1>
          <p className="text-xs md:text-sm text-cream/80 leading-relaxed max-w-2xl">
            {t.subtitle}
          </p>
        </div>
      </header>

      {/* Selector de pestañas: Promos & Drops / Recovery & Salud */}
      <div className="grid grid-cols-2 rounded-2xl bg-white p-1 border border-navy/10 gap-1 mb-5 shadow-2xs md:max-w-md">
        <button
          type="button"
          onClick={() => setActiveTab('promo_drop')}
          className={`py-2.5 px-2 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'promo_drop'
              ? 'bg-navy text-cream shadow-xs'
              : 'text-navy/65 hover:text-navy'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-coral shrink-0" />
          <span className="truncate">{t.tabPromos}</span>
          <span className="text-[10px] opacity-75">({promoDrops.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('recovery_blog')}
          className={`py-2.5 px-2 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'recovery_blog'
              ? 'bg-navy text-cream shadow-xs'
              : 'text-navy/65 hover:text-navy'
          }`}
        >
          <HeartPulse className="w-3.5 h-3.5 text-coral shrink-0" />
          <span className="truncate">{t.tabRecovery}</span>
          <span className="text-[10px] opacity-75">
            ({recoveryArticles.length})
          </span>
        </button>
      </div>

      {/* Feed Editorial */}
      {loading ? (
        <p className="text-center text-sm text-navy/50 py-14">{t.loading}</p>
      ) : visibleItems.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center border border-navy/5 shadow-sm max-w-md">
          <p className="text-xs text-navy/65">
            {activeTab === 'promo_drop' ? t.emptyPromos : t.emptyRecovery}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 items-start">
          {visibleItems.map((item) => {
            const linkedStudio =
              item.studios ||
              (item.studio_id ? studiosById[item.studio_id] : null);
            const studioName = linkedStudio?.name || item.studio_name || null;
            const studioSlug = linkedStudio?.slug || item.studio_slug || null;
            const authorName = item.author_name || item.author || null;
            const authorRole =
              (lang === 'en' && item.author_role_en) ||
              item.author_role ||
              item.specialist_role ||
              item.author_title ||
              null;
            const promoCode =
              item.promo_code || item.coupon_code || item.code || null;
            const ctaUrl = normalizeExternalUrl(item.cta_url);
            const rawCtaLabel =
              (lang === 'en' && item.cta_label_en) || item.cta_label || '';
            const normalizedRawCta = rawCtaLabel.trim().toLowerCase();
            const ctaLabel =
              !rawCtaLabel ||
              (lang === 'en' && normalizedRawCta === 'aprovechar')
                ? t.openCta
                : lang === 'en' && normalizedRawCta === 'ver estudio'
                ? t.viewStudio
                : rawCtaLabel;
            const titleText =
              (lang === 'en' && item.title_en) || item.title || '';
            const summaryText =
              (lang === 'en' && (item.summary_en || item.excerpt_en)) ||
              item.summary ||
              item.excerpt ||
              item.description ||
              null;
            const bodyText =
              (lang === 'en' && (item.body_en || item.content_en)) ||
              item.body ||
              item.content ||
              null;
            const rawTag = (lang === 'en' && item.tag_en) || item.tag || '';
            const tagLabel =
              !rawTag ||
              (lang === 'en' &&
                rawTag.trim().toLowerCase() === 'recovery & salud')
                ? activeTab === 'promo_drop'
                  ? t.tabPromos
                  : t.tabRecovery
                : rawTag;
            const coverSrc = item.image_url || item.cover_url || null;
            const dateStr = item.published_at || item.created_at || null;

            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl overflow-hidden border border-navy/10 shadow-sm"
              >
                {coverSrc && (
                  <div className="relative h-40 w-full bg-navy">
                    <img
                      src={coverSrc}
                      alt={titleText || 'Spot News'}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/60 via-transparent to-transparent" />
                  </div>
                )}

                <div className="p-4 space-y-3">
                  {/* Badges superiores + fecha */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-coral/15 text-coral">
                        {activeTab === 'promo_drop' ? (
                          <Tag className="w-3 h-3" />
                        ) : (
                          <HeartPulse className="w-3 h-3" />
                        )}
                        {tagLabel}
                      </span>
                      {item.is_demo && (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-navy/10 text-navy/70">
                          {t.demoBadge}
                        </span>
                      )}
                    </div>

                    {dateStr && (
                      <span className="text-[10px] text-navy/45">
                        {new Date(dateStr).toLocaleDateString(
                          lang === 'en' ? 'en-US' : 'es-MX',
                          { day: 'numeric', month: 'short', year: 'numeric' }
                        )}
                      </span>
                    )}
                  </div>

                  {/* Título + contenido */}
                  <div className="space-y-1.5">
                    <h2
                      className="text-xl font-semibold text-navy leading-snug"
                      style={{ fontFamily: 'var(--font-serif), serif' }}
                    >
                      {titleText}
                    </h2>

                    {summaryText && (
                      <p className="text-xs text-navy/80 leading-relaxed font-medium">
                        {summaryText}
                      </p>
                    )}

                    {bodyText && bodyText !== summaryText && (
                      <p className="text-xs text-navy/70 leading-relaxed whitespace-pre-line">
                        {bodyText}
                      </p>
                    )}
                  </div>

                  {/* Autor y rol de especialista */}
                  {(authorName || authorRole) && (
                    <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-cream/75 border border-navy/5">
                      <div className="w-8 h-8 rounded-full bg-navy text-cream flex items-center justify-center shrink-0">
                        <UserCheck className="w-4 h-4 text-coral" />
                      </div>
                      <div className="min-w-0">
                        {authorName && (
                          <p className="text-xs font-bold text-navy truncate">
                            {authorName}
                          </p>
                        )}
                        {authorRole && (
                          <p className="text-[11px] text-navy/60 leading-snug">
                            {authorRole}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Estudio aliado */}
                  {studioName && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-navy/5 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <Building2 className="w-3.5 h-3.5 text-coral shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[10px] uppercase tracking-wider text-navy/50 block leading-none">
                            {t.partnerStudio}
                          </span>
                          <span className="font-semibold text-navy truncate block mt-0.5">
                            {studioName}
                            {linkedStudio?.zone ? ` · ${linkedStudio.zone}` : ''}
                          </span>
                        </div>
                      </div>
                      {studioSlug && (
                        <Link
                          href={`/studio/${studioSlug}`}
                          className="text-[11px] font-bold text-coral underline shrink-0"
                        >
                          {t.viewStudio}
                        </Link>
                      )}
                    </div>
                  )}

                  {/* Código promocional (oculto por defecto con botón Mostrar/Ocultar para miembros; candado para visitantes) */}
                  {promoCode &&
                    (isAuthenticated ? (() => {
                      const isRevealed = Boolean(revealedCodes[item.id]);
                      const maskedCode = '•'.repeat(
                        Math.min(10, Math.max(6, promoCode.length))
                      );
                      return (
                        <div className="flex items-center justify-between gap-2 bg-cream px-3 py-2 rounded-xl border border-coral/25">
                          <div className="min-w-0">
                            <p className="text-[9px] uppercase tracking-wider text-navy/50 font-bold">
                              {t.codeLabel}
                            </p>
                            <p className="text-xs font-mono font-bold text-navy tracking-wider truncate">
                              {isRevealed ? promoCode : maskedCode}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleRevealCode(item.id)}
                              aria-label={isRevealed ? t.hideCode : t.showCode}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-navy/15 text-navy text-[11px] font-semibold hover:border-navy/40 transition shrink-0"
                            >
                              {isRevealed ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" /> {t.hideCode}
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" /> {t.showCode}
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyCode(promoCode)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-navy text-cream text-[11px] font-semibold hover:bg-coral transition shrink-0"
                            >
                              {copiedCode === promoCode ? (
                                <>
                                  <Check className="w-3.5 h-3.5" /> {t.copied}
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" /> {t.copy}
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })() : (
                      <div className="bg-navy text-cream px-3.5 py-3 rounded-xl border border-coral/35 space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-cream/15 text-coral flex items-center justify-center shrink-0">
                            <Lock className="w-3.5 h-3.5" />
                          </div>
                          <p className="text-xs font-semibold leading-snug">
                            {t.memberCodeTitle}
                          </p>
                        </div>
                        <Link
                          href="/perfil?next=/spot-news"
                          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-coral text-white text-[11px] font-semibold hover:opacity-95 transition"
                        >
                          <Lock className="w-3 h-3" /> {t.signInToUnlock}
                        </Link>
                      </div>
                    ))}

                  {/* CTA externo o hacia el estudio */}
                  {(ctaUrl || studioSlug) && (
                    <div className="pt-1 flex gap-2">
                      {ctaUrl ? (
                        <a
                          href={ctaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-coral text-white text-xs font-semibold hover:opacity-95 transition"
                        >
                          {ctaLabel} <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : studioSlug ? (
                        <Link
                          href={`/studio/${studioSlug}`}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-navy text-cream text-xs font-semibold hover:opacity-95 transition"
                        >
                          {ctaLabel}
                        </Link>
                      ) : null}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Barra de Navegación Móvil */}
      <BottomNav />
    </main>
  );
}
