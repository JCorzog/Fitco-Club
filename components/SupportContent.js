'use client';

import Link from 'next/link';
import { Mail, Building2, HelpCircle } from 'lucide-react';
import { SITE_EMAILS } from '../lib/constants';
import { useOrzaLang, UI_COPY } from '../lib/i18n';
import LangToggle from './LangToggle';

export default function SupportContent() {
  const { lang } = useOrzaLang();
  const t = UI_COPY[lang]?.support || UI_COPY.es.support;

  const faqs = [
    { q: t.faq1Q, a: t.faq1A },
    { q: t.faq2Q, a: t.faq2A },
    { q: t.faq3Q, a: t.faq3A },
    { q: t.faq4Q, a: t.faq4A, includeGeneralEmail: true },
  ];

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
          <p className="text-xs sm:text-sm text-navy/65 leading-relaxed max-w-2xl">
            {t.subtitle}
          </p>
        </header>
      </div>

      {/* Canales de contacto directo */}
      <section className="space-y-3">
        <h2
          className="text-xl sm:text-2xl font-semibold text-navy"
          style={{ fontFamily: 'var(--font-serif), serif' }}
        >
          {t.contactTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-navy/10 shadow-sm p-5 space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-navy/5 text-navy flex items-center justify-center">
              <Mail className="w-4 h-4 text-coral" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-navy/50">
                {t.usersCardEyebrow}
              </p>
              <h3 className="text-base font-semibold text-navy mt-0.5">
                {t.usersCardTitle}
              </h3>
            </div>
            <p className="text-xs text-navy/65 leading-relaxed">
              {t.usersCardDesc}
            </p>
            <a
              href={`mailto:${SITE_EMAILS.general}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-coral hover:underline pt-1 break-all"
            >
              {SITE_EMAILS.general}
            </a>
          </div>

          <div className="bg-white rounded-2xl border border-navy/10 shadow-sm p-5 space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-navy/5 text-navy flex items-center justify-center">
              <Building2 className="w-4 h-4 text-coral" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-navy/50">
                {t.studiosCardEyebrow}
              </p>
              <h3 className="text-base font-semibold text-navy mt-0.5">
                {t.studiosCardTitle}
              </h3>
            </div>
            <p className="text-xs text-navy/65 leading-relaxed">
              {t.studiosCardDesc}
            </p>
            <a
              href={`mailto:${SITE_EMAILS.studios}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-coral hover:underline pt-1 break-all"
            >
              {SITE_EMAILS.studios}
            </a>
          </div>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section className="bg-white rounded-2xl border border-navy/10 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-coral shrink-0" />
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            {t.faqTitle}
          </h2>
        </div>

        <div className="divide-y divide-navy/10">
          {faqs.map((item) => (
            <div key={item.q} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
              <h3 className="text-sm font-semibold text-navy">{item.q}</h3>
              <p className="text-xs sm:text-sm text-navy/75 leading-relaxed">
                {item.a}
                {item.includeGeneralEmail && (
                  <>
                    {' '}
                    <a
                      href={`mailto:${SITE_EMAILS.general}`}
                      className="font-semibold text-coral hover:underline"
                    >
                      {SITE_EMAILS.general}
                    </a>
                    .
                  </>
                )}
              </p>
            </div>
          ))}
        </div>

        <p className="pt-4 border-t border-navy/10 text-xs text-navy/60">
          {t.legalNote}{' '}
          <Link href="/privacidad" className="font-semibold text-navy hover:text-coral underline">
            {t.privacyLinkLabel}
          </Link>{' '}
          {t.and}{' '}
          <Link href="/terminos" className="font-semibold text-navy hover:text-coral underline">
            {t.termsLinkLabel}
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
