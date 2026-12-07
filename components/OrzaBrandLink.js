'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function OrzaBrandLink({
  variant = 'compact',
  className = '',
}) {
  const pathname = usePathname();

  function handleClick() {
    if (pathname === '/' && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  if (variant === 'full') {
    return (
      <Link
        href="/"
        onClick={handleClick}
        className={`flex items-center gap-3 min-w-0 group ${className}`}
        aria-label="Orza · Inicio"
      >
        <img
          src="/orza-logo.png"
          alt="Orza · The Fitness Guide"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="w-12 h-12 object-contain shrink-0 grayscale contrast-200 brightness-50 opacity-95 group-hover:opacity-100 transition"
        />
        <div className="min-w-0">
          <h1
            className="text-3xl font-semibold tracking-tight text-navy leading-none truncate"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            Orza
          </h1>
          <p className="text-[10px] uppercase tracking-[0.2em] text-navy/55 mt-1 truncate">
            The Fitness Guide
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href="/"
      onClick={handleClick}
      className={`inline-flex items-center gap-2 group ${className}`}
      aria-label="Orza · Inicio"
    >
      <img
        src="/orza-logo.png"
        alt="Orza"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
        className="w-6 h-6 object-contain shrink-0 grayscale contrast-200 brightness-50 opacity-90 group-hover:opacity-100 transition"
      />
      <span
        className="text-lg font-semibold tracking-tight text-navy leading-none group-hover:text-coral transition"
        style={{ fontFamily: 'var(--font-serif), serif' }}
      >
        Orza
      </span>
    </Link>
  );
}
