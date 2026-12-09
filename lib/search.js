export function normalizeSearchText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // quita acentos
    .replace(/[^a-z0-9\s]/g, ' ') // cambia guiones, barras y signos por espacio
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesSearchTokens(query, fields = []) {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) return true;

  const haystack = normalizeSearchText(
    (fields || [])
      .flatMap((field) => (Array.isArray(field) ? field : [field]))
      .filter(Boolean)
      .join(' ')
  );

  return tokens.every((token) => haystack.includes(token));
}
