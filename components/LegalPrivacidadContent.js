'use client';

import Link from 'next/link';
import { SITE_EMAILS } from '../lib/constants';
import { useOrzaLang, UI_COPY } from '../lib/i18n';
import LangToggle from './LangToggle';

export default function LegalPrivacidadContent() {
  const { lang } = useOrzaLang();
  const t = UI_COPY[lang]?.legalPrivacy || UI_COPY.es.legalPrivacy;

  return (
    <main className="max-w-3xl mx-auto px-5 sm:px-6 pt-8 pb-12 space-y-8">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy/65 hover:text-coral transition"
          >
            {t.backLink}
          </Link>
          <LangToggle className="md:hidden" />
        </div>

        <header className="space-y-2 border-b border-navy/10 pb-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-coral">
            {t.eyebrow}
          </p>
          <h1
            className="text-3xl sm:text-4xl font-semibold text-navy leading-tight"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.title}
          </h1>
          <p className="text-xs text-navy/55">{t.lastUpdated}</p>
        </header>
      </div>

      <article className="bg-white rounded-2xl border border-navy/10 shadow-sm p-6 sm:p-8 space-y-7 text-sm text-navy/80 leading-relaxed">
        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s1Title}
          </h2>
          <p>
            <strong>Orza Guide</strong> ({t.s1AvailableAt}{' '}
            <span className="font-medium text-navy">orzaguide.com</span>){' '}
            {t.s1BodyBeforeEmail}{' '}
            <a
              href={`mailto:${SITE_EMAILS.privacy}`}
              className="font-semibold text-coral hover:underline"
            >
              {SITE_EMAILS.privacy}
            </a>
            .
          </p>
        </section>

        <section className="space-y-2.5">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s2Title}
          </h2>
          <p>{t.s2Intro}</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>{t.s2AccountLabel}</strong> {t.s2AccountText}
            </li>
            <li>
              <strong>{t.s2ContentLabel}</strong> {t.s2ContentText}
            </li>
            <li>
              <strong>{t.s2LocationLabel}</strong> {t.s2LocationTextBefore}{' '}
              <strong>{t.s2LocationNoBold}</strong> {t.s2LocationTextAfter}
            </li>
            <li>
              <strong>{t.s2CookiesLabel}</strong> {t.s2CookiesText}
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s3Title}
          </h2>
          <p>{t.s3Intro}</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>{t.s3Item1}</li>
            <li>{t.s3Item2}</li>
            <li>{t.s3Item3}</li>
            <li>{t.s3Item4}</li>
          </ul>
          <p className="font-medium text-navy bg-cream/70 border border-navy/10 rounded-xl p-3.5">
            {t.s3NoSellNotice}
          </p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s4Title}
          </h2>
          <p>
            {t.s4BodyBefore} <strong>Supabase</strong> {t.s4And}{' '}
            <strong>Cloudflare</strong>. {t.s4BodyAfter}
          </p>
        </section>

        <section className="space-y-2.5">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s5Title}
          </h2>
          <p>{t.s5Body1}</p>
          <p className="bg-cream/70 border border-navy/10 rounded-xl p-3.5 text-navy">
            {t.s5SelfServiceBeforeLink}{' '}
            <Link
              href="/perfil"
              className="font-semibold text-coral hover:underline"
            >
              {t.s5SelfServiceLinkLabel}
            </Link>
            {t.s5SelfServiceAfterLink}
          </p>
          <p>
            {t.s5Body2BeforeEmail}{' '}
            <a
              href={`mailto:${SITE_EMAILS.general}`}
              className="font-semibold text-coral hover:underline"
            >
              {SITE_EMAILS.general}
            </a>{' '}
            {t.s5Or}{' '}
            <a
              href={`mailto:${SITE_EMAILS.privacy}`}
              className="font-semibold text-coral hover:underline"
            >
              {SITE_EMAILS.privacy}
            </a>{' '}
            {t.s5Body2AfterEmail}
          </p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s6Title}
          </h2>
          <p>{t.s6Body}</p>
        </section>
      </article>
    </main>
  );
}
