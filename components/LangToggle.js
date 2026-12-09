'use client';

import { useOrzaLang } from '../lib/i18n';

export default function LangToggle({ className = '' }) {
  const { lang, setLang } = useOrzaLang();

  return (
    <div
      role="group"
      aria-label="Language"
      className={`inline-flex rounded-full bg-white border border-navy/15 p-0.5 text-[10px] font-bold shadow-2xs shrink-0 ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang('es')}
        aria-pressed={lang === 'es'}
        className={`px-2 py-0.5 rounded-full transition ${
          lang === 'es' ? 'bg-navy text-cream' : 'text-navy/55 hover:text-navy'
        }`}
      >
        ES
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`px-2 py-0.5 rounded-full transition ${
          lang === 'en' ? 'bg-navy text-cream' : 'text-navy/55 hover:text-navy'
        }`}
      >
        EN
      </button>
    </div>
  );
}
