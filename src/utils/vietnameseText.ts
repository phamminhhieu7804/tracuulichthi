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
 * Builds a newline-delimited search index so phrase queries stay within field boundaries.
 */
export function buildSearchIndex(fields: string[]): string {
  const normalized = fields.map((field) => normalizeVietnamese(field)).filter(Boolean);
  const compactCodes = fields[0] ? [compactToken(fields[0])] : [];
  return [...normalized, ...compactCodes].join('\n');
}

const NON_CODE_PREFIXES = new Set([
  'thu',
  'ngay',
  'gio',
  'ca',
  'so',
  'nha',
  'toa',
  'khu',
  'tang',
  'day',
  'lop',
  'mon',
  'thi',
  'nam',
  'bac',
  'tay',
  'dong',
  'con',
]);

function splitFields(searchIndex: string): string[] {
  return searchIndex
    .split('\n')
    .map((field) => field.trim())
    .filter(Boolean);
}

function tokenizeQuery(normalizedQuery: string): string[] {
  const withJoinedCodes = normalizedQuery.replace(
    /\b([a-z]{2,4})\s+(\d{2,4}[a-z]?)\b/g,
    (full, prefix: string, num: string) =>
      NON_CODE_PREFIXES.has(prefix) ? full : `${prefix}__CODE_SP__${num}`
  );
  return withJoinedCodes
    .split(' ')
    .map((part) => part.split('__CODE_SP__').join(' ').trim())
    .filter(Boolean);
}

function fieldMatchesToken(field: string, token: string): boolean {
  if (field.includes(token)) {
    return true;
  }
  const compact = compactToken(token);
  return compact.length >= 3 && field === compact;
}

/**
 * Checks whether the full query matches contiguously within any single field.
 */
export function matchesSingleFieldPhrase(searchIndex: string, query: string): boolean {
  const normalizedQuery = normalizeVietnamese(query);
  if (!normalizedQuery) {
    return true;
  }
  const fields = splitFields(searchIndex);
  const compactQuery = compactToken(normalizedQuery);
  const isCodeLike = /^[a-z]{2,5}\d{2,4}[a-z]?$/.test(compactQuery);

  return fields.some((field) => {
    if (field.includes(normalizedQuery)) {
      return true;
    }
    return isCodeLike && compactToken(field) === compactQuery;
  });
}

/**
 * Matches a search query against a field-delimited index without cross-column false positives.
 */
export function matchesSearchQuery(searchIndex: string, query: string): boolean {
  const normalizedQuery = normalizeVietnamese(query);
  if (!normalizedQuery) {
    return true;
  }

  if (matchesSingleFieldPhrase(searchIndex, normalizedQuery)) {
    return true;
  }

  const fields = splitFields(searchIndex);
  const tokens = tokenizeQuery(normalizedQuery);
  if (tokens.length === 1 && /\s/.test(tokens[0])) {
    return false;
  }

  return tokens.every((token) => fields.some((field) => fieldMatchesToken(field, token)));
}
