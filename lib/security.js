/**
 * Utilidades defensivas de seguridad compartidas (cliente y servidor).
 */

const ALLOWED_PROD_HOSTS = new Set(['orzaguide.com', 'www.orzaguide.com']);

/**
 * Valida estrictamente rutas de redirección internas para prevenir Open Redirects
 * (bloquea "//evil.com", "/\\evil.com", URLs absolutas y caracteres de control).
 */
export function sanitizeInternalRedirectPath(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/')) return null;
  if (trimmed.startsWith('//')) return null;
  if (trimmed.includes('\\') || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return null;
  }

  try {
    const base = 'https://orzaguide.internal';
    const parsed = new URL(trimmed, base);
    if (parsed.origin !== base) return null;
    if (!parsed.pathname.startsWith('/') || parsed.pathname.startsWith('//')) {
      return null;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

/**
 * Sanitiza un término de búsqueda antes de interpolarlo en filtros PostgREST `.or(...)`
 * evitando inyección de operadores (comas, paréntesis, comodines).
 */
export function sanitizePostgrestSearchTerm(rawTerm, maxLength = 80) {
  if (!rawTerm || typeof rawTerm !== 'string') return '';
  return rawTerm
    .trim()
    .slice(0, maxLength)
    .replace(/[(),*"'\\;]/g, ' ')
    .replace(/[%_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Lee un arreglo desde localStorage sin lanzar excepciones ante JSON corrupto o manipulado.
 */
export function readLocalStorageArray(key) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Valida que las peticiones mutadoras a `/api/*` provengan del mismo sitio o de dominios autorizados.
 */
export function isAllowedRequestOrigin(request) {
  const originHeader = request.headers.get('origin');
  const hostHeader = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (!originHeader) {
    // Peticiones same-origin sin header Origin en algunos clientes/entornos
    const secFetchSite = (request.headers.get('sec-fetch-site') || '').toLowerCase();
    if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
      return false;
    }
    return true;
  }

  try {
    const parsed = new URL(originHeader);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const originHost = parsed.host.toLowerCase();
    const originHostname = parsed.hostname.toLowerCase();

    if (hostHeader && originHost === hostHeader) {
      return true;
    }
    if (ALLOWED_PROD_HOSTS.has(originHostname)) {
      return true;
    }
    if (originHostname.endsWith('.vercel.app')) {
      return true;
    }
    if (originHostname === 'localhost' || originHostname === '127.0.0.1') {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Extrae la IP del cliente desde headers estándar de proxy (Vercel / Cloudflare).
 */
export function getClientIp(request) {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp && cfIp.trim()) return cfIp.trim();

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0].trim();
    if (first) return first;
  }

  const realIp = request.headers.get('x-real-ip');
  if (realIp && realIp.trim()) return realIp.trim();

  return 'unknown';
}

const rateLimitStores = new Map();
const MAX_KEYS_PER_BUCKET = 2000;

/**
 * Rate limiter en memoria con ventana deslizante y limpieza automática para endpoints `/api/*`.
 */
export function checkRateLimit(bucketName, key, { limit = 5, windowMs = 600000 } = {}) {
  const now = Date.now();
  let store = rateLimitStores.get(bucketName);
  if (!store) {
    store = new Map();
    rateLimitStores.set(bucketName, store);
  }

  if (store.size > MAX_KEYS_PER_BUCKET) {
    for (const [k, timestamps] of store.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) {
        store.delete(k);
      } else {
        store.set(k, fresh);
      }
    }
  }

  const existing = store.get(key) || [];
  const recent = existing.filter((ts) => now - ts < windowMs);

  if (recent.length >= limit) {
    store.set(key, recent);
    const oldest = recent[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  recent.push(now);
  store.set(key, recent);
  return {
    allowed: true,
    remaining: Math.max(0, limit - recent.length),
    retryAfterSec: 0,
  };
}
