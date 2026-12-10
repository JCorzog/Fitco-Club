'use client';

import Link from 'next/link';
import { SITE_EMAILS } from '../lib/constants';
import { useOrzaLang, UI_COPY } from '../lib/i18n';
import LangToggle from './LangToggle';

export default function LegalTerminosContent() {
  const { lang } = useOrzaLang();
  const t = UI_COPY[lang]?.legalTerms || UI_COPY.es.legalTerms;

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
        <section className="space-y-2.5">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s1Title}
          </h2>
          <p>
            <strong>Orza Guide</strong> ({t.s1AvailableAt}{' '}
            <span className="font-medium text-navy">orzaguide.com</span>){' '}
            {t.s1Body}
          </p>
          <p className="font-medium text-navy bg-cream/70 border border-navy/10 rounded-xl p-3.5">
            {t.s1FreeNotice}
          </p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s2Title}
          </h2>
          <p>{t.s2Body}</p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s3Title}
          </h2>
          <p>{t.s3Body}</p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s4Title}
          </h2>
          <p>{t.s4Body}</p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s5Title}
          </h2>
          <p>{t.s5Body}</p>
        </section>

        <section className="space-y-2.5">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.s6Title}
          </h2>
          <p>{t.s6Intro}</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>{t.s6StudiosLabel}</strong> {t.s6StudiosDesc}{' '}
              <a
                href={`mailto:${SITE_EMAILS.studios}`}
                className="font-semibold text-coral hover:underline"
              >
                {SITE_EMAILS.studios}
              </a>
            </li>
            <li>
              <strong>{t.s6PrivacyLabel}</strong> {t.s6PrivacyDesc}{' '}
              <a
                href={`mailto:${SITE_EMAILS.privacy}`}
                className="font-semibold text-coral hover:underline"
              >
                {SITE_EMAILS.privacy}
              </a>
            </li>
            <li>
              <strong>{t.s6GeneralLabel}</strong>{' '}
              <a
                href={`mailto:${SITE_EMAILS.general}`}
                className="font-semibold text-coral hover:underline"
              >
                {SITE_EMAILS.general}
              </a>
            </li>
          </ul>
        </section>
      </article>
    </main>
  );
}
