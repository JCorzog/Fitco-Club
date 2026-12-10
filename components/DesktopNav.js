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
import OrzaBrandLink from './OrzaBrandLink';
import LangToggle from './LangToggle';

export default function DesktopNav() {
  const pathname = usePathname();
  const { lang } = useOrzaLang();
  const navCopy = UI_COPY[lang]?.nav || UI_COPY.es.nav;

  const navItems = [
    {
      href: '/',
      label: navCopy.explore,
      icon: Compass,
      active: pathname === '/' || pathname === '/visitantes',
    },
    {
      href: '/passport',
      label: navCopy.passport,
      icon: BookOpen,
      active: pathname === '/passport',
    },
    {
      href: '/spot-news',
      label: navCopy.spotNews,
      icon: Newspaper,
      active: pathname === '/spot-news',
      highlight: true,
    },
    {
      href: '/top4',
      label: navCopy.top4,
      icon: Trophy,
      active: pathname === '/top4',
    },
    {
      href: '/perfil',
      label: navCopy.profile,
      icon: User,
      active: pathname === '/perfil' || pathname === '/mi-estudio',
    },
  ];

  return (
    <header
      className="hidden md:block sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-navy/10"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
        <OrzaBrandLink variant="compact" />

        <nav
          aria-label={navCopy.ariaLabel}
          className="flex items-center gap-1 lg:gap-2"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition ${
                  item.active
                    ? item.highlight
                      ? 'bg-coral text-white shadow-2xs'
                      : 'bg-navy text-cream shadow-2xs'
                    : item.highlight
                    ? 'text-navy hover:bg-coral/10 hover:text-coral'
                    : 'text-navy/70 hover:text-navy hover:bg-navy/5'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    item.highlight && !item.active ? 'text-coral' : ''
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <LangToggle />
      </div>
    </header>
  );
}
