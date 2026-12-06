'use client';

import { useEffect, useState } from 'react';

export function getStudioInitials(name = '') {
  const cleaned = String(name || '')
    .trim()
    .replace(/^[^a-zA-Z0-9À-ÿ]+/, '');

  if (!cleaned) return 'OZ';

  const words = cleaned
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z0-9À-ÿ]+/, ''))
    .filter(Boolean);

  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  return words[0].slice(0, 2).toUpperCase();
}

function getValidLogoUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith('/') ||
    /^data:image\//i.test(trimmed)
  ) {
    return trimmed;
  }
  return '';
}

export default function StudioLogo({ studio, size = 'sm' }) {
  const logoSrc = getValidLogoUrl(studio?.logo_url);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [logoSrc]);

  const initials = getStudioInitials(studio?.name);

  const boxClasses =
    size === 'md' ? 'w-12 h-12 rounded-2xl' : 'w-11 h-11 rounded-xl';
  const monogramTextClass = size === 'md' ? 'text-base' : 'text-sm';
  const paddingClass = size === 'md' ? 'p-1.5' : 'p-1';

  if (!logoSrc || imgError) {
    return (
      <div
        aria-label={studio?.name || 'Orza Studio'}
        className={`${boxClasses} ${monogramTextClass} bg-navy text-cream border-2 border-cream/90 shadow-md flex items-center justify-center font-semibold tracking-wider shrink-0 select-none`}
        style={{ fontFamily: 'var(--font-serif), serif' }}
      >
        {initials}
      </div>
    );
  }

  return (
    <div
      className={`${boxClasses} bg-white border-2 border-white shadow-md overflow-hidden flex items-center justify-center ${paddingClass} shrink-0`}
    >
      <img
        src={logoSrc}
        alt={`Logo ${studio?.name || 'Estudio'}`}
        onError={() => setImgError(true)}
        onLoad={(e) => {
          if (e.currentTarget.naturalWidth === 0) {
            setImgError(true);
          }
        }}
        className="w-full h-full object-contain"
      />
    </div>
  );
}
