/**
 * Removes Vietnamese diacritics, normalizes 'đ'/'Đ', lowercases, and collapses whitespace.
 */
export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Removes spaces and common separators so codes like "CS 303" match "cs303".
 */
export function compactToken(input: string): string {
  return normalizeVietnamese(input).replace(/[\s\-_]+/g, '');
}

/**
 * Builds a single searchable string combining normalized text and compact code forms.
 */
export function buildSearchIndex(fields: string[]): string {
  const normalized = fields.map((field) => normalizeVietnamese(field)).filter(Boolean);
  const compactCodes = fields[0] ? [compactToken(fields[0])] : [];
  return [...normalized, ...compactCodes].join(' ');
}

/**
 * Checks whether all space-separated tokens in the query appear in the search index.
 */
export function matchesSearchQuery(searchIndex: string, query: string): boolean {
  const normalizedQuery = normalizeVietnamese(query);
  if (!normalizedQuery) {
    return true;
  }

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  return tokens.every((token) => {
    if (searchIndex.includes(token)) {
      return true;
    }
    const compact = compactToken(token);
    return compact.length >= 3 && searchIndex.includes(compact);
  });
}
