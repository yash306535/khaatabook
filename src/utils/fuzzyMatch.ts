import type { Customer } from '../types/ledger.ts';

const HONORIFICS = new Set([
  'bhai',
  'bhaiya',
  'ji',
  'didi',
  'behen',
  'uncle',
  'aunty',
  'sahab',
  'saheb',
  'sir',
  'madam',
]);

export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 0 && !HONORIFICS.has(token))
    .join(' ')
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) {
      prev[j] = curr[j];
    }
  }

  return prev[n];
}

export interface FuzzyMatchResult {
  customer?: Customer;
  distance: number;
  confidence: 'exact' | 'fuzzy' | 'none';
}

export function matchCustomerName(
  query: string,
  customers: Customer[]
): FuzzyMatchResult {
  const cleanQuery = normalizeName(query);
  if (!cleanQuery || cleanQuery.length < 2) {
    return { distance: Infinity, confidence: 'none' };
  }

  let bestCustomer: Customer | undefined;
  let bestScore = Infinity;
  let bestConfidence: 'exact' | 'fuzzy' | 'none' = 'none';

  for (const customer of customers) {
    const fullNorm = normalizeName(customer.name);
    const tokens = fullNorm.split(' ').filter(Boolean);

    // 1. Exact full match or exact first-name / token match
    if (fullNorm === cleanQuery || tokens.includes(cleanQuery)) {
      return { customer, distance: 0, confidence: 'exact' };
    }

    // 2. Prefix match (e.g. "rames" -> "ramesh")
    if (
      cleanQuery.length >= 3 &&
      (fullNorm.startsWith(cleanQuery) ||
        tokens.some((t) => t.startsWith(cleanQuery)))
    ) {
      if (0.5 < bestScore) {
        bestScore = 0.5;
        bestCustomer = customer;
        bestConfidence = 'fuzzy';
      }
      continue;
    }

    // 3. Levenshtein distance on full name and individual tokens
    const fullDist = levenshteinDistance(cleanQuery, fullNorm);
    const minTokenDist = Math.min(
      ...tokens.map((t) => levenshteinDistance(cleanQuery, t))
    );
    const dist = Math.min(fullDist, minTokenDist);

    const maxAllowed = cleanQuery.length <= 3 ? 1 : 2;
    if (dist <= maxAllowed && dist < bestScore) {
      bestScore = dist;
      bestCustomer = customer;
      bestConfidence = 'fuzzy';
    }
  }

  return {
    customer: bestCustomer,
    distance: bestScore,
    confidence: bestConfidence,
  };
}
