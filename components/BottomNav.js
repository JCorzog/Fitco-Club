'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  BookOpen,
  Newspaper,
  Trophy,
  User,
} from 'lucide-react';
import { useOrzaLang, UI_COPY } from '../lib/i18n';

export default function BottomNav() {
  const pathname = usePathname();
  const { lang } = useOrzaLang();
  const navCopy = UI_COPY[lang]?.nav || UI_COPY.es.nav;

  const isExplore = pathname === '/';
  const isPassport = pathname === '/passport';
  const isSpotNews = pathname === '/spot-news';
  const isTop4 = pathname === '/top4';
  const isProfile = pathname === '/perfil' || pathname === '/mi-estudio';

  return (
    <nav
      aria-label={navCopy.ariaLabel}
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-navy/10"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="max-w-md mx-auto grid grid-cols-5 items-end px-1 pt-2 pb-2.5 text-[10px] font-medium text-navy/50">
        <Link
          href="/"
          className={`flex flex-col items-center gap-1 py-0.5 transition ${
            isExplore ? 'text-navy font-semibold' : 'hover:text-navy/80'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="truncate max-w-full">{navCopy.explore}</span>
        </Link>

        <Link
          href="/passport"
          className={`flex flex-col items-center gap-1 py-0.5 transition ${
            isPassport ? 'text-navy font-semibold' : 'hover:text-navy/80'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          <span className="truncate max-w-full">{navCopy.passport}</span>
        </Link>

        {/* Pestaña central destacada: Spot News */}
        <Link
          href="/spot-news"
          className="flex flex-col items-center gap-1 -mt-4 group"
        >
          <span
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-md border-2 border-cream transition ${
              isSpotNews
                ? 'bg-coral text-white scale-105'
                : 'bg-navy text-cream group-hover:bg-coral group-hover:text-white'
            }`}
          >
            <Newspaper className="w-5 h-5" />
          </span>
          <span
            className={`truncate max-w-full leading-none ${
              isSpotNews ? 'text-coral font-bold' : 'text-navy font-semibold'
            }`}
          >
            {navCopy.spotNews}
          </span>
        </Link>

        <Link
          href="/top4"
          className={`flex flex-col items-center gap-1 py-0.5 transition ${
            isTop4 ? 'text-navy font-semibold' : 'hover:text-navy/80'
          }`}
        >
          <Trophy className="w-5 h-5" />
          <span className="truncate max-w-full">{navCopy.top4}</span>
        </Link>

        <Link
          href="/perfil"
          className={`flex flex-col items-center gap-1 py-0.5 transition ${
            isProfile ? 'text-navy font-semibold' : 'hover:text-navy/80'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="truncate max-w-full">{navCopy.profile}</span>
        </Link>
      </div>
    </nav>
  );
}
