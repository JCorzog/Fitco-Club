'use client';

import Link from 'next/link';
import { useOrzaLang, UI_COPY } from '../lib/i18n';
import { SITE_EMAILS } from '../lib/constants';

export default function Footer() {
  const { lang } = useOrzaLang();
  const t = UI_COPY[lang]?.footer || UI_COPY.es.footer;
  const currentYear = new Date().getFullYear();

  const studioMailto = `mailto:${SITE_EMAILS.studios}?subject=${encodeURIComponent(
    t.ownStudioSubject
  )}`;

  return (
    <footer className="border-t border-navy/10 bg-white/75 text-navy mt-10 pt-10 pb-24 md:pb-10">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Marca (2 cols en desktop) */}
          <div className="md:col-span-2 space-y-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 group"
              aria-label={t.brandName}
            >
              <img
                src="/orza-logo.png"
                alt={t.brandName}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-7 h-7 object-contain shrink-0 grayscale contrast-200 brightness-50 opacity-90 group-hover:opacity-100 transition"
              />
              <span
                className="text-2xl font-semibold tracking-tight text-navy leading-none group-hover:text-coral transition"
                style={{ fontFamily: 'var(--font-serif), serif' }}
              >
                {t.brandName}
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-navy/65 leading-relaxed max-w-md">
              {t.brandTagline}
            </p>
          </div>

          {/* Plataforma */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-navy/50">
              {t.platformTitle}
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-navy/80">
              <li>
                <Link
                  href="/"
                  className="hover:text-coral transition"
                >
                  {t.explore}
                </Link>
              </li>
              <li>
                <Link
                  href="/passport"
                  className="hover:text-coral transition"
                >
                  {t.passport}
                </Link>
              </li>
              <li>
                <a
                  href={studioMailto}
                  className="hover:text-coral transition font-medium text-navy"
                >
                  {t.ownStudio}
                </a>
              </li>
            </ul>
          </div>

          {/* Legal y Contacto */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-navy/50">
              {t.legalContactTitle}
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-navy/80">
              <li>
                <Link
                  href="/privacidad"
                  className="hover:text-coral transition"
                >
                  {t.privacyPolicy}
                </Link>
              </li>
              <li>
                <Link
                  href="/terminos"
                  className="hover:text-coral transition"
                >
                  {t.termsOfUse}
                </Link>
              </li>
              <li>
                <Link
                  href="/soporte"
                  className="hover:text-coral transition"
                >
                  {t.supportLink}
                </Link>
              </li>
              <li>
                <a
                  href={`mailto:${SITE_EMAILS.general}`}
                  className="hover:text-coral transition break-all"
                >
                  {SITE_EMAILS.general}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Línea inferior */}
        <div className="mt-8 pt-5 border-t border-navy/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-navy/55">
          <p>
            © {currentYear} {t.rightsReserved}
          </p>
          <p>{t.madeInCdmx}</p>
        </div>
      </div>
    </footer>
  );
}
