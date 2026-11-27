import type { Customer, ParsedVoiceCommand, PaymentMethod } from '../types/ledger.ts';
import { matchCustomerName } from './fuzzyMatch.ts';

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const HINDI_TO_HINGLISH: Array<[RegExp, string]> = [
  [/उधार/g, 'udhaar'],
  [/रुपये|रुपए|रुपया/g, 'rupaye'],
  [/बाकी/g, 'baaki'],
  [/दिए|दिये|दी/g, 'diye'],
  [/दिया/g, 'diya'],
  [/लिखो|लिखना/g, 'likho'],
  [/लिख\s*दो/g, 'likh do'],
  [/किलो/g, 'kilo'],
  [/लीटर/g, 'litre'],
  [/ग्राम/g, 'gram'],
  [/चावल/g, 'chawal'],
  [/आटा/g, 'aata'],
  [/तेल/g, 'tel'],
  [/दूध/g, 'doodh'],
  [/चीनी/g, 'cheeni'],
  [/दाल/g, 'daal'],
  [/नमक/g, 'namak'],
  [/गलत/g, 'galat'],
  [/हटाओ/g, 'hatao'],
  [/कितना/g, 'kitna'],
  [/नहीं/g, 'nahi'],
  [/करो/g, 'karo'],
  [/भाई/g, 'bhai'],
  [/जी/g, 'ji'],
  [/ने/g, 'ne'],
  [/को/g, 'ko'],
  [/का/g, 'ka'],
  [/के\s*नाम/g, 'ke naam'],
  [/सब/g, 'sab'],
  [/भेज\s*दो/g, 'bhej do'],
];

const SINGLE_NUMBER_WORDS: Record<string, number> = {
  ek: 1,
  do: 2,
  teen: 3,
  chaar: 4,
  char: 4,
  paanch: 5,
  panch: 5,
  chhe: 6,
  che: 6,
  saat: 7,
  aath: 8,
  ath: 8,
  nau: 9,
  das: 10,
  gyarah: 11,
  barah: 12,
  terah: 13,
  chaudah: 14,
  pandrah: 15,
  bees: 20,
  pachis: 25,
  pachees: 25,
  tees: 30,
  chalis: 40,
  pachas: 50,
  saath: 60,
  sattar: 70,
  assi: 80,
  nabbe: 90,
};

export function normalizeScript(input: string): string {
  let out = input.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
  for (const [pattern, replacement] of HINDI_TO_HINGLISH) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function normalizeHinglishNumbers(text: string): string {
  let s = text.toLowerCase();

  // Compound fractions & hundreds/thousands
  const compoundRules: Array<[RegExp, string]> = [
    [/\bdedh\s+hazaar\b|\bdedh\s+hazar\b/g, '1500'],
    [/\bdhai\s+hazaar\b|\bdhai\s+hazar\b/g, '2500'],
    [/\bdedh\s+sau\b/g, '150'],
    [/\bdhai\s+sau\b/g, '250'],
    [/\bsawa\s+sau\b/g, '125'],
    [/\bpaune\s+sau\b/g, '75'],
    [/\bsaade\s+teen\s+sau\b/g, '350'],
    [/\bsaade\s+chaar\s+sau\b/g, '450'],
    [/\bsaade\s+paanch\s+sau\b/g, '550'],
  ];
  for (const [re, rep] of compoundRules) {
    s = s.replace(re, rep);
  }

  // "<num/word> hazaar" -> N * 1000
  s = s.replace(
    /\b(\d+|ek|do|teen|chaar|char|paanch|panch|chhe|saat|aath|nau|das)\s+(?:hazaar|hazar|thousand)\b/g,
    (_, numPart: string) => {
      const n = /^\d+$/.test(numPart)
        ? parseInt(numPart, 10)
        : SINGLE_NUMBER_WORDS[numPart] ?? 1;
      return String(n * 1000);
    }
  );

  // "<num/word> sau" -> N * 100
  s = s.replace(
    /\b(\d+|ek|do|teen|chaar|char|paanch|panch|chhe|che|saat|aath|ath|nau)\s+(?:sau|hundred)\b/g,
    (_, numPart: string) => {
      const n = /^\d+$/.test(numPart)
        ? parseInt(numPart, 10)
        : SINGLE_NUMBER_WORDS[numPart] ?? 1;
      return String(n * 100);
    }
  );

  s = s.replace(/\bhazaar\b|\bhazar\b/g, '1000');
  s = s.replace(/\bsau\b/g, '100');

  // Replace standalone number words, protecting imperative "likh do", "bhej do", "kar do", "de do"
  const tokens = s.split(/\s+/);
  const converted = tokens.map((tok, idx) => {
    const clean = tok.replace(/[.,?!₹]/g, '');
    if (clean === 'do') {
      const prev = idx > 0 ? tokens[idx - 1].replace(/[.,?!]/g, '') : '';
      if (['likh', 'bhej', 'kar', 'de', 'jama', 'hata'].includes(prev)) {
        return tok; // Keep imperative verb "do"
      }
    }
    if (clean in SINGLE_NUMBER_WORDS) {
      return tok.replace(clean, String(SINGLE_NUMBER_WORDS[clean]));
    }
    return tok;
  });

  return converted.join(' ');
}

const UNIT_MAP: Record<string, string> = {
  kilo: 'kg',
  kg: 'kg',
  kgs: 'kg',
  kilogram: 'kg',
  litre: 'L',
  liter: 'L',
  litres: 'L',
  liters: 'L',
  l: 'L',
  gram: 'g',
  grams: 'g',
  gm: 'g',
  g: 'g',
  packet: 'pkt',
  packets: 'pkt',
  pkt: 'pkt',
  bottle: 'btl',
  bottles: 'btl',
  dabba: 'dabba',
  bori: 'bori',
  darjan: 'dz',
  dozen: 'dz',
  piece: 'pcs',
  pieces: 'pcs',
  pcs: 'pcs',
};

const KNOWN_ITEMS = new Set([
  'aata',
  'atta',
  'chawal',
  'rice',
  'tel',
  'oil',
  'doodh',
  'milk',
  'cheeni',
  'sugar',
  'daal',
  'dal',
  'namak',
  'salt',
  'chai',
  'coffee',
  'biscuit',
  'bread',
  'anda',
  'eggs',
  'paneer',
  'dahi',
  'ghee',
  'besan',
  'maida',
  'suji',
  'sabun',
  'soap',
  'surf',
  'detergent',
  'masala',
  'haldi',
  'mirchi',
  'jeera',
  'maggi',
  'noodles',
  'chips',
  'coldrink',
  'pepsi',
  'coke',
  'pani',
  'water',
  'shampoo',
  'paste',
  'toothpaste',
]);

const STOPWORDS = new Set([
  'bhai',
  'bhaiya',
  'ji',
  'didi',
  'uncle',
  'aunty',
  'ke',
  'ka',
  'ki',
  'ko',
  'ne',
  'se',
  'par',
  'pe',
  'naam',
  'udhaar',
  'udhar',
  'likh',
  'likho',
  'likhna',
  'do',
  'de',
  'diya',
  'diye',
  'kar',
  'karo',
  'rupaye',
  'rupees',
  'rs',
  'inr',
  'aur',
  'and',
  'gpay',
  'upi',
  'phonepe',
  'paytm',
  'cash',
  'jama',
  'paid',
  'gave',
  'kitna',
  'baaki',
  'baki',
  'hai',
  'balance',
  'check',
  'sab',
  'waalon',
  'walo',
  'whatsapp',
  'reminder',
  'bhej',
  'galat',
  'pichla',
  'entry',
  'hatao',
  'nahi',
  'kilo',
  'kg',
  'litre',
  'l',
  'gram',
  'g',
  'packet',
  'pkt',
  ...Array.from(KNOWN_ITEMS),
]);

function capitalizeWords(s: string): string {
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function extractItems(normalized: string): {
  items: string[];
  consumedNumberIndices: Set<number>;
} {
  const items: string[] = [];
  const consumedNumbers = new Set<number>();

  // Match "<qty> <unit> <item>" or "<qty><unit> <item>"
  const qtyUnitItemRe =
    /\b(\d+(?:\.\d+)?)\s*(kilo|kgs?|kilogram|litres?|liters?|l|grams?|gm|g|packets?|pkt|bottles?|dabba|bori|darjan|dozen|pieces?|pcs)\s+([a-z]+)/gi;

  let match: RegExpExecArray | null;
  const matchedWords = new Set<string>();

  while ((match = qtyUnitItemRe.exec(normalized)) !== null) {
    const qty = match[1];
    const unitRaw = match[2].toLowerCase();
    const itemWord = match[3].toLowerCase();
    // Skip if itemWord is actually a currency or action word
    if (['rupaye', 'rupees', 'rs', 'udhaar', 'udhar', 'likh', 'likho', 'ka'].includes(itemWord)) {
      continue;
    }
    const unit = UNIT_MAP[unitRaw] ?? unitRaw;
    items.push(`${qty}${unit} ${capitalizeWords(itemWord)}`);
    matchedWords.add(itemWord);
    consumedNumbers.add(parseFloat(qty));
  }

  // Also capture standalone known kirana items not already captured
  const tokens = normalized.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
  for (const tok of tokens) {
    if (KNOWN_ITEMS.has(tok) && !matchedWords.has(tok)) {
      items.push(capitalizeWords(tok));
      matchedWords.add(tok);
    }
  }

  return { items, consumedNumberIndices: consumedNumbers };
}

function extractAmount(
  normalized: string,
  consumedQtyNumbers: Set<number>
): number | undefined {
  // 1. Explicit currency marker: "₹180", "rs 180", "180 rupaye"
  const explicitAfter = normalized.match(
    /\b(\d+(?:\.\d+)?)\s*(?:rupaye|rupees|rs|inr|ka\s+udhaar|udhaar|udhar|gpay|upi|phonepe|paytm|cash|diye|diya|jama|paid)\b/i
  );
  if (explicitAfter) {
    return Math.round(parseFloat(explicitAfter[1]));
  }

  const explicitBefore = normalized.match(
    /(?:₹|rs\.?|inr|gave|paid)\s*(\d+(?:\.\d+)?)/i
  );
  if (explicitBefore) {
    return Math.round(parseFloat(explicitBefore[1]));
  }

  // 2. Fallback: find all numbers in string that weren't consumed as item quantities
  const allNums = Array.from(normalized.matchAll(/\b(\d+(?:\.\d+)?)\b/g)).map(
    (m) => parseFloat(m[1])
  );

  // Filter out numbers that were part of "<qty> <unit>"
  const candidates = allNums.filter((n) => !consumedQtyNumbers.has(n));
  if (candidates.length > 0) {
    // Usually the amount is the last standalone number
    return Math.round(candidates[candidates.length - 1]);
  }

  return undefined;
}

function detectPaymentMethod(normalized: string): PaymentMethod | undefined {
  if (/\bgpay\b|\bgoogle\s*pay\b/i.test(normalized)) return 'gpay';
  if (/\bphonepe\b/i.test(normalized)) return 'phonepe';
  if (/\bpaytm\b/i.test(normalized)) return 'paytm';
  if (/\bupi\b/i.test(normalized)) return 'upi';
  if (/\bcash\b|\bnagad\b/i.test(normalized)) return 'cash';
  return undefined;
}

function findCustomerInTranscript(
  normalized: string,
  customers: Customer[]
): {
  matchedCustomer?: Customer;
  customerQuery?: string;
  isNewCustomer: boolean;
} {
  const cleanTokens = normalized
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 0);

  // 1. Try 2-word and 1-word windows against existing customers (skip stopwords & numbers)
  let bestExact: Customer | undefined;
  let bestFuzzy: { customer: Customer; distance: number } | undefined;

  for (let i = 0; i < cleanTokens.length; i++) {
    const t1 = cleanTokens[i];
    if (STOPWORDS.has(t1) || /^\d+$/.test(t1)) continue;

    // 2-word window
    if (i + 1 < cleanTokens.length) {
      const t2 = cleanTokens[i + 1];
      if (!STOPWORDS.has(t2) && !/^\d+$/.test(t2)) {
        const twoWord = `${t1} ${t2}`;
        const res2 = matchCustomerName(twoWord, customers);
        if (res2.confidence === 'exact' && res2.customer) {
          return {
            matchedCustomer: res2.customer,
            customerQuery: twoWord,
            isNewCustomer: false,
          };
        }
        if (
          res2.confidence === 'fuzzy' &&
          res2.customer &&
          (!bestFuzzy || res2.distance < bestFuzzy.distance)
        ) {
          bestFuzzy = { customer: res2.customer, distance: res2.distance };
        }
      }
    }

    // 1-word window
    const res1 = matchCustomerName(t1, customers);
    if (res1.confidence === 'exact' && res1.customer && !bestExact) {
      bestExact = res1.customer;
    } else if (
      res1.confidence === 'fuzzy' &&
      res1.customer &&
      (!bestFuzzy || res1.distance < bestFuzzy.distance)
    ) {
      bestFuzzy = { customer: res1.customer, distance: res1.distance };
    }
  }

  if (bestExact) {
    return {
      matchedCustomer: bestExact,
      customerQuery: bestExact.name,
      isNewCustomer: false,
    };
  }
  if (bestFuzzy) {
    return {
      matchedCustomer: bestFuzzy.customer,
      customerQuery: bestFuzzy.customer.name,
      isNewCustomer: false,
    };
  }

  // 2. Check for explicit new customer pattern: "<Name> bhai/ji/ne/ko/ka/ke naam"
  const newCustMatch = normalized.match(
    /^([a-z]{3,15})\s+(?:bhai|bhaiya|ji|didi|uncle|aunty|ne|ko|ka|ke\s+naam|gave|paid)\b/i
  );
  if (newCustMatch) {
    const candidate = newCustMatch[1].toLowerCase();
    if (!STOPWORDS.has(candidate) && !/^\d+$/.test(candidate)) {
      return {
        customerQuery: capitalizeWords(candidate),
        isNewCustomer: true,
      };
    }
  }

  return { isNewCustomer: false };
}

export function parseVoiceCommand(
  rawTranscript: string,
  customers: Customer[]
): ParsedVoiceCommand {
  const trimmed = rawTranscript.trim();
  if (
    trimmed.toLowerCase() === 'simulate noisy shop' ||
    trimmed === '__NOISE__'
  ) {
    return {
      intent: 'SIMULATE_NOISE',
      rawTranscript: trimmed,
      items: [],
      missingFields: [],
      confidence: 'low',
    };
  }

  const scriptNormalized = normalizeScript(trimmed);
  const normalized = normalizeHinglishNumbers(scriptNormalized);

  // 1. Check UNDO_LAST
  if (
    /\b(galat|hatao|undo|pichla\s+entry|pichli\s+entry|delete\s+last|cancel\s+last|wapas\s+lo)\b/i.test(
      normalized
    )
  ) {
    return {
      intent: 'UNDO_LAST',
      rawTranscript: trimmed,
      items: [],
      missingFields: [],
      confidence: 'high',
    };
  }

  // 2. Check EDIT_AMOUNT ("180 nahi 280 karo")
  const editMatch = normalized.match(
    /\b(\d+)\s*(?:nahi|nhi|not)\s*(\d+)\b/i
  );
  if (editMatch) {
    return {
      intent: 'EDIT_AMOUNT',
      rawTranscript: trimmed,
      oldAmount: parseInt(editMatch[1], 10),
      amount: parseInt(editMatch[2], 10),
      items: [],
      missingFields: [],
      confidence: 'high',
    };
  }

  // 3. Check SEND_REMINDERS
  if (
    /\b(whatsapp|reminder|bhej\s+do|yaad\s+dila|message\s+bhej)\b/i.test(
      normalized
    )
  ) {
    return {
      intent: 'SEND_REMINDERS',
      rawTranscript: trimmed,
      items: [],
      missingFields: [],
      confidence: 'high',
    };
  }

  const { matchedCustomer, customerQuery, isNewCustomer } =
    findCustomerInTranscript(normalized, customers);

  // 4. Check QUERY_BALANCE
  if (
    /\b(kitna\s+baaki|kitna\s+baki|balance|kitne\s+paise|hisab|batao)\b/i.test(
      normalized
    ) &&
    !/\b(likh|likho|jama|diye|diya|gpay|upi|cash)\b/i.test(normalized)
  ) {
    const missingFields: ('customer' | 'amount')[] = [];
    if (!matchedCustomer) missingFields.push('customer');
    return {
      intent: 'QUERY_BALANCE',
      rawTranscript: trimmed,
      matchedCustomer,
      customerQuery,
      isNewCustomer,
      items: [],
      missingFields,
      confidence: matchedCustomer ? 'high' : 'low',
    };
  }

  // 5. Distinguish RECORD_PAYMENT vs ADD_UDHAAR
  const isPayment =
    /\b(gpay|google\s*pay|upi|phonepe|paytm|cash|nagad|jama|paid|gave|diya|diye|de\s+diya|de\s+diye|mil\s+gaya|mile|chukaya|settled)\b/i.test(
      normalized
    );

  const intent = isPayment ? 'RECORD_PAYMENT' : 'ADD_UDHAAR';
  const paymentMethod = isPayment
    ? detectPaymentMethod(normalized) ?? 'cash'
    : undefined;

  const { items, consumedNumberIndices } = extractItems(normalized);
  const amount = extractAmount(normalized, consumedNumberIndices);

  const missingFields: ('customer' | 'amount')[] = [];
  if (!matchedCustomer && !customerQuery) {
    missingFields.push('customer');
  }
  if (amount === undefined || amount <= 0) {
    missingFields.push('amount');
  }

  return {
    intent,
    rawTranscript: trimmed,
    matchedCustomer,
    customerQuery,
    isNewCustomer,
    amount,
    items,
    paymentMethod,
    missingFields,
    confidence: missingFields.length === 0 ? 'high' : 'medium',
  };
}
