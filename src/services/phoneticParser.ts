import { PHONETIC_LEXICON, HINGLISH_LEXICON, OCR_TYPO_REPLACEMENTS, findHindiMeaning } from '../data/phoneticLexicon.js';

export { findHindiMeaning };

// Calculate Levenshtein distance for fuzzy typo correction
function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

function findClosestLexiconMatch(word: string): string | null {
  const lower = word.toLowerCase();
  // Avoid aggressive fuzzy matching on short/medium words to prevent false collisions
  // (e.g. "class"->"clash", "store"->"score", "plane"->"place", "repeat"->"report")
  if (lower.length < 7) return null;

  // Check direct matches first
  if (PHONETIC_LEXICON[lower]) return PHONETIC_LEXICON[lower];
  if (HINGLISH_LEXICON[lower]) return HINGLISH_LEXICON[lower];

  // Only allow distance 1 with matching first and last characters
  const maxDist = 1;
  let bestMatch: string | null = null;
  let minDistance = maxDist + 1;

  for (const dictKey of Object.keys(PHONETIC_LEXICON)) {
    if (Math.abs(dictKey.length - lower.length) > maxDist) continue;
    if (dictKey[0] !== lower[0]) continue;
    if (dictKey[dictKey.length - 1] !== lower[lower.length - 1]) continue;

    const dist = levenshteinDistance(lower, dictKey);
    if (dist <= maxDist && dist < minDistance) {
      minDistance = dist;
      bestMatch = PHONETIC_LEXICON[dictKey];
      if (dist === 1) break;
    }
  }

  return bestMatch;
}

export function fixDevanagariOrphanMatras(text: string): string {
  // Strip out Unicode dotted circle placeholder U+25CC if rendered
  let s = text.replace(/\u25CC/g, '');

  const matraToVowel: Record<string, string> = {
    'ा': 'आ',
    'ि': 'इ',
    'ी': 'ई',
    'ु': 'उ',
    'ू': 'ऊ',
    'े': 'ए',
    'ै': 'ऐ',
    'ो': 'ओ',
    'ौ': 'औ',
    'ॉ': 'ऑ',
    'ं': 'अं',
    'ँ': 'अँ',
    'ः': 'अः',
  };

  // Fix invalid halant directly before a vowel matra (e.g. "क्े" -> "के")
  s = s.replace(/्([ािीुूेैोौॉ])/g, '$1');

  // Fix stray halant at word start or after whitespace/punctuation
  s = s.replace(/(^|[\s\p{P}\p{S}])्+/gu, '$1');

  // Fix duplicate halants
  s = s.replace(/्{2,}/g, '्');

  // Fix reph incorrectly placed before anusvara/matra artifacts
  s = s.replace(/र्([ािीुूेैोौॉ])/g, 'र$1');

  // Convert orphaned matras at start of word or after whitespace/punctuation into independent vowels
  s = s.replace(/(^|[\s\p{P}\p{S}])([ािीुूेैोौॉंँः])/gu, (_, prefix, matra) => {
    return prefix + (matraToVowel[matra] || matra);
  });

  // Convert duplicate/stacked vowel matras following another vowel or matra
  s = s.replace(/([अ-औऑा-ौॉ])([ािीुूेैोौॉ])/g, (_, prev, matra) => {
    return prev + (matraToVowel[matra] || matra);
  });

  return s;
}

/**
 * Phonetic Transliteration Engine with Indian-English Syllable & Conjunct Processing
 */
export function advancedPhoneticTransliterate(text: string): string {
  let normalized = text;

  // Apply OCR Typo fixes first
  for (const [pattern, replacement] of OCR_TYPO_REPLACEMENTS) {
    normalized = normalized.replace(pattern, replacement);
  }

  const lines = normalized.split('\n');
  const processedLines = lines.map((line) => {
    // Match URLs, emails, Devanagari words, alphanumeric words, punctuation, and whitespace in priority order
    const tokens = line
      .split(/(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|[\u0900-\u097F]+|[a-zA-Z0-9]+|[^\s\w\u0900-\u097F]+|\s+)/g)
      .filter(Boolean);

    return tokens
      .map((tok, idx) => {
        // Preserve URLs, emails, purely numeric strings, punctuation, spaces, and existing Devanagari
        if (/^(https?:\/\/|www\.|[a-zA-Z0-9._%+-]+@)/i.test(tok)) return tok;
        if (/^\d+$/.test(tok)) return tok;
        if (/[\u0900-\u097F]/.test(tok)) return tok;
        if (/^[\s\p{P}\p{S}]+$/u.test(tok)) return tok;

        const lower = tok.toLowerCase();

        // Contextual Hinglish check for ambiguous short words (e.g. "Main hoon Rahul" -> "मैं हूँ राहुल")
        if (lower === 'main') {
          const neighbors = tokens
            .slice(Math.max(0, idx - 4), idx + 5)
            .filter((t, j) => /^[a-zA-Z]+$/.test(t) && Math.max(0, idx - 4) + j !== idx)
            .map((t) => t.toLowerCase());
          const hasHinglishNeighbor = neighbors.some((n) =>
            ['hoon', 'hun', 'hai', 'hain', 'hu', 'kya', 'kaise', 'kaisi', 'kahan', 'mera', 'meri', 'mere', 'theek', 'thik', 'raha', 'rahi', 'kar', 'ja', 'aa', 'nahi', 'nahin', 'bhi', 'ko', 'se', 'mein', 'aur', 'par', 'toh', 'aap', 'tum'].includes(n)
          );
          if (hasHinglishNeighbor) return 'मैं';
        }

        // 1. Direct dictionary match
        if (PHONETIC_LEXICON[lower]) return PHONETIC_LEXICON[lower];
        if (HINGLISH_LEXICON[lower]) return HINGLISH_LEXICON[lower];

        // 2. Check exact inflectional forms of known lexicon words BEFORE fuzzy matching
        // (prevents valid inflected words like "verifying" or "planets" from colliding with a different word)
        const inflected = tryInflectedLexiconMatch(lower);
        if (inflected) return inflected;

        // 3. Conservative fuzzy spelling match for real typos (e.g. "compluter", "perfctly", "engneering")
        const fuzzyMatch = findClosestLexiconMatch(lower);
        if (fuzzyMatch) return fuzzyMatch;

        // 4. Fallback to Indian-English orthographic & syllable transliteration
        return transcribeSyllables(lower);
      })
      .join('');
  });

  return fixDevanagariOrphanMatras(processedLines.join('\n'));
}

function isVowelChar(ch: string | undefined): boolean {
  return !!ch && 'aeiouy'.includes(ch);
}

function isConsonantChar(ch: string | undefined): boolean {
  return !!ch && ch >= 'a' && ch <= 'z' && !isVowelChar(ch);
}

function hasDevanagariVowelMatra(s: string): boolean {
  return /[ािीुूेैोौॉअ-औऑ]$/.test(s);
}

function hasTrailingHalant(s: string): boolean {
  return s.endsWith('्');
}

function isSingleVowel(ch: string | undefined): boolean {
  return !!ch && 'aeiou'.includes(ch);
}

/**
 * Strip common English suffixes and attach Devanagari endings cleanly
 * when the base word exists in PHONETIC_LEXICON.
 */
function tryInflectedLexiconMatch(word: string): string | null {
  if (word.length < 4) return null;

  // -ing (e.g. "remembering", "creating", "hosting")
  if (word.endsWith('ing') && word.length > 4) {
    const stem = word.slice(0, -3);
    const candidates = [stem, stem + 'e'];
    if (stem.length >= 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      candidates.push(stem.slice(0, -1));
    }
    for (const c of candidates) {
      const base = PHONETIC_LEXICON[c];
      if (base && !base.endsWith('ंग')) {
        if (hasDevanagariVowelMatra(base)) {
          return base + 'इंग';
        }
        return base + 'िंग';
      }
    }
  }

  // -ed (e.g. "remembered", "created", "updated", "played", "wanted")
  if (word.endsWith('ed') && word.length > 4) {
    const stem = word.slice(0, -2);
    const candidates = [stem, stem + 'e'];
    if (stem.length >= 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      candidates.push(stem.slice(0, -1));
    }
    for (const c of candidates) {
      const base = PHONETIC_LEXICON[c];
      if (!base) continue;
      if (/[टड]$/.test(base)) return base + 'ेड';
      if (/[ािीुूेैोौॉअ-औऑ]$/.test(base)) return base + 'ड';
      return base + '्ड';
    }
  }

  // -ly (e.g. "clearly", "safely", "smoothly")
  if (word.endsWith('ly') && word.length > 4) {
    const stem = word.slice(0, -2);
    const base = PHONETIC_LEXICON[stem];
    if (base) return base + 'ली';
  }

  // -ies plural / 3rd person (e.g. "cities", "stories", "families", "verifies")
  if (word.endsWith('ies') && word.length > 4) {
    const stem = word.slice(0, -3) + 'y';
    const base = PHONETIC_LEXICON[stem];
    if (base) return base + 'ज़';
  }

  // -es plural (e.g. "notices", "tables", "watches", "classes")
  if (word.endsWith('es') && word.length > 4) {
    const stem = word.slice(0, -2);
    const base = PHONETIC_LEXICON[stem] || PHONETIC_LEXICON[stem + 'e'];
    if (base) {
      if (/[सशचजज़]$/.test(base)) return base + 'ेज़';
      return base + '्स';
    }
  }

  // -s plural (e.g. "planets", "computers", "students", "flowers")
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 3) {
    const stem = word.slice(0, -1);
    const base = PHONETIC_LEXICON[stem];
    if (base) {
      if (/[ािीुूेैोौॉअ-औऑय]$/.test(base)) return base + 'ज़';
      return base + '्स';
    }
  }

  // -er / -est (e.g. "faster", "slower", "helper", "highest")
  if (word.endsWith('er') && word.length > 4) {
    const stem = word.slice(0, -2);
    const candidates = [stem, stem + 'e'];
    if (stem.length >= 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      candidates.push(stem.slice(0, -1));
    }
    for (const c of candidates) {
      const base = PHONETIC_LEXICON[c];
      if (base && !base.endsWith('र') && !hasDevanagariVowelMatra(base)) {
        return base + 'र';
      }
    }
  }
  if (word.endsWith('est') && word.length > 5) {
    const stem = word.slice(0, -3);
    const base = PHONETIC_LEXICON[stem];
    if (base && !hasDevanagariVowelMatra(base)) {
      return base + 'ेस्ट';
    }
  }

  return null;
}

interface VowelMapping {
  independent: string;
  matra: string;
}

const VOWEL_MAP: Record<string, VowelMapping> = {
  aa: { independent: 'आ', matra: 'ा' },
  ee: { independent: 'ई', matra: 'ी' },
  oo: { independent: 'ऊ', matra: 'ू' },
  ea: { independent: 'ई', matra: 'ी' },
  ai: { independent: 'ए', matra: 'े' },
  ay: { independent: 'ए', matra: 'े' },
  au: { independent: 'ऑ', matra: 'ॉ' },
  aw: { independent: 'ऑ', matra: 'ॉ' },
  oa: { independent: 'ओ', matra: 'ो' },
  ow: { independent: 'ओ', matra: 'ो' },
  oi: { independent: 'ऑइ', matra: 'ॉइ' },
  oy: { independent: 'ऑय', matra: 'ॉय' },
  ou: { independent: 'आउ', matra: 'ाउ' },
  ei: { independent: 'ए', matra: 'े' },
  ey: { independent: 'ए', matra: 'े' },
  ie: { independent: 'ई', matra: 'ी' },
  ue: { independent: 'ऊ', matra: 'ू' },
  ui: { independent: 'ुइ', matra: 'ुइ' },
  a: { independent: 'अ', matra: 'ा' },
  e: { independent: 'ए', matra: 'े' },
  i: { independent: 'इ', matra: 'ि' },
  o: { independent: 'ओ', matra: 'ो' },
  u: { independent: 'अ', matra: '' },
};

// Initial 'a' prefixes that sound like 'ए' (æ) rather than schwa 'अ' in Indian English
const INITIAL_A_AS_AE = /^(act|add|adv|adm|amp|ang|ank|ant|app|alb|acc|abs|ax|at[a-z]|ad[a-z]{2}|am[bp]|an[ai]|an[cegt])/i;

// Words where short 'u' sounds like 'ु' (ʊ) rather than 'अ' (ʌ)
const U_AS_SHORT_OO = /^(put|push|pull|full|bull|bush|sugar|bullet|pulley|cushion|butcher|pudding)/;

// Words where 'oo' sounds short like 'ु' (ʊ)
const OO_AS_SHORT = /^(good|book|look|cook|hook|took|shook|wood|foot|hood|stood|wool|cookie|football)/;

/**
 * Check if a word follows a silent trailing 'e' pattern
 * (e.g. "make", "time", "home", "note", "cute", "whale", "gentle", "sparkle", "surface")
 */
function hasSilentTrailingE(w: string): boolean {
  if (w.length < 3 || !w.endsWith('e')) return false;
  if (w.endsWith('ee') || w.endsWith('ye') || w.endsWith('oe') || w.endsWith('ue')) return false;
  if (w.endsWith('le')) return true;
  const before = w[w.length - 2];
  const before2 = w[w.length - 3];
  return (
    !isVowelChar(before) &&
    (isVowelChar(before2) || before === 'c' || before === 'g' || before === 'v' || before === 's' || before === 'z' || before === 't' || before === 'd' || before === 'r')
  );
}

/**
 * Check whether index `pos` is a stressed CVCe vowel right before a single consonant + silent 'e'
 */
function isCVCeLongVowel(w: string, limit: number, pos: number, silentE: boolean): boolean {
  if (!silentE) return false;
  if (pos !== limit - 2) return false;
  const ch = w[pos];
  const next = w[pos + 1];
  const prev = pos > 0 ? w[pos - 1] : '';
  return isSingleVowel(ch) && isConsonantChar(next) && !isVowelChar(prev);
}

/**
 * Check if vowel at `i` is followed by a single consonant + another consonant (or word end),
 * i.e. a closed syllable.
 */
function isClosedSyllable(w: string, limit: number, i: number): boolean {
  const c1 = w[i + 1];
  if (!isConsonantChar(c1)) return false;
  const c2 = w[i + 2];
  // Either at end of stem (i + 2 >= limit) or followed by another consonant (closed syllable)
  if (i + 2 >= limit) return true;
  if (isConsonantChar(c2)) return true;
  return false;
}

/**
 * Indian-English Orthography & Syllable Transliterator for unmapped words.
 * Uses context-sensitive vowel rules (short a->ै, short o->ॉ, short u->अ),
 * anusvara (ं) for pre-consonant n/m, reph (र्) for pre-consonant r,
 * and accurate suffix rules (-ation->ेशन, -action->ैक्शन, -ify->िफाई, -al->ल, -ous->स).
 */
function transcribeSyllables(word: string): string {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return word;

  // Handle common word-level prefixes cleanly
  const prefixes: [RegExp, string][] = [
    [/^every(.+)/, 'एवरी'],
    [/^extra(.+)/, 'एक्स्ट्रा'],
    [/^anti(.+)/, 'एंटी'],
    [/^auto(.+)/, 'ऑटो'],
    [/^over(.+)/, 'ओवर'],
    [/^inter(.+)/, 'इंटर'],
    [/^under(.+)/, 'अंडर'],
    [/^super(.+)/, 'सुपर'],
    [/^hyper(.+)/, 'हाइपर'],
    [/^micro(.+)/, 'माइक्रो'],
    [/^multi(.+)/, 'मल्टी'],
    [/^tele(.+)/, 'टेली'],
    [/^semi(.+)/, 'सेमी'],
    [/^non(.+)/, 'नॉन'],
    [/^sub(.+)/, 'सब'],
  ];

  let out = '';
  let lastWasConsonant = false;

  for (const [regex, dev] of prefixes) {
    const m = w.match(regex);
    if (m && m[1].length >= 2) {
      out += dev;
      w = m[1];
      lastWasConsonant = !hasDevanagariVowelMatra(dev);
      break;
    }
  }

  // Peel off common English suffixes with accurate Indian-English Devanagari spellings
  let suffix = '';
  const suffixRules: [RegExp, string, boolean][] = [
    // [pattern, devanagari, attachesVowelMatra]
    [/ology$/, 'ऑलॉजी', false],
    [/ologies$/, 'ऑलॉजीज़', false],
    [/graphy$/, 'ग्राफी', false],
    [/graphic$/, 'ग्राफिक', false],
    [/ation$/, 'ेशन', true],
    [/ations$/, 'ेशंस', true],
    [/ational$/, 'ेशनल', true],
    [/action$/, 'एक्शन', true],
    [/ection$/, 'ेक्शन', true],
    [/iction$/, 'िक्शन', true],
    [/uction$/, 'क्शन', false],
    [/oction$/, 'ॉक्शन', true],
    [/otion$/, 'ोशन', true],
    [/ution$/, '्यूशन', true],
    [/ition$/, 'िशन', true],
    [/itions$/, 'िशंस', true],
    [/tion$/, 'शन', false],
    [/tions$/, 'शंस', false],
    [/tional$/, 'शनल', false],
    [/sion$/, 'शन', false],
    [/sions$/, 'शन्स', false],
    [/tious$/, 'शस', false],
    [/cious$/, 'शस', false],
    [/ious$/, 'ियस', true],
    [/eous$/, 'ियस', true],
    [/ous$/, 'स', false],
    [/ified$/, 'िफाइड', true],
    [/ifying$/, 'िफाइंग', true],
    [/ifies$/, 'िफाइज़', true],
    [/ify$/, 'िफाई', true],
    [/sfy$/, 'स्फाई', false],
    [/ize$/, 'ाइज़', true],
    [/ise$/, 'ाइज़', true],
    [/ized$/, 'ाइज़्ड', true],
    [/ised$/, 'ाइज़्ड', true],
    [/ture$/, 'चर', false],
    [/tures$/, 'चर्स', false],
    [/sure$/, 'ज़र', false],
    [/ment$/, 'मेंट', false],
    [/ments$/, 'मेंट्स', false],
    [/ness$/, 'नेस', false],
    [/less$/, 'लेस', false],
    [/fully$/, 'फुली', false],
    [/ful$/, 'फुल', false],
    [/able$/, 'ेबल', true],
    [/ible$/, 'िबल', true],
    [/ical$/, 'िकल', true],
    [/ally$/, 'अली', false],
    [/ance$/, 'ांस', true],
    [/ence$/, 'ेंस', true],
    [/ant$/, 'ंट', false],
    [/ent$/, 'ंट', false],
    [/ity$/, 'िटी', true],
    [/ties$/, 'टीज़', false],
    [/ings$/, 'िंग्स', true],
    [/ing$/, 'िंग', true],
    [/age$/, 'ेज', true],
    [/ive$/, 'िव', true],
    [/ic$/, 'िक', true],
    [/al$/, 'ल', false],
    [/ayenge$/, 'ाएंगे', true],
    [/ayega$/, 'ाएगा', true],
    [/ayegi$/, 'ाएगी', true],
  ];

  // Remember exact suffix tag and original next character right after stem
  let matchedSuffixPattern = '';
  let origAfterStem = '';
  const origWordAfterPrefix = w;
  for (const [regex, dev] of suffixRules) {
    if (regex.test(w)) {
      const stripped = w.replace(regex, '');
      const isStrongStandalone = /^(action|option|object)/.test(regex.source);
      const minStem = isStrongStandalone ? 0 : /^(ation|ection|iction|uction|otion|ution|ition|ify|ize|ise)/.test(regex.source) ? 1 : 2;
      if (stripped.length >= minStem) {
        suffix = dev;
        matchedSuffixPattern = regex.source;
        origAfterStem = origWordAfterPrefix[stripped.length] || '';
        w = stripped;
        break;
      }
    }
  }
  // Exact standalone stem match for "action" -> "एक्शन"
  if (matchedSuffixPattern === 'action$' && w.length > 0) {
    suffix = 'ैक्शन';
  }

  // Handle trailing -ed separately so we keep CVCe long vowels (e.g. "baked" -> "बेक्ड")
  let edSuffix = false;
  if (!suffix && w.endsWith('ed') && w.length >= 4) {
    edSuffix = true;
    // Check if removing only 'd' yields a CVCe word (e.g. "baked" -> "bake", "saved" -> "save", "hoped" -> "hope")
    const minusD = w.slice(0, -1);
    const minusEd = w.slice(0, -2);
    if (minusEd.length >= 2 && isSingleVowel(minusEd[minusEd.length - 2]) && isConsonantChar(minusEd[minusEd.length - 1]) && !/^(ll|ss|tt|dd|pp|bb|gg|mm|nn|ff|rr)$/.test(minusEd.slice(-2)) && minusD.endsWith('e')) {
      w = minusD; // Keep trailing 'e' so hasSilentTrailingE triggers long vowel!
    } else {
      w = minusEd;
    }
  }

  // Handle trailing -ly separately
  let lySuffix = false;
  if (!suffix && !edSuffix && w.endsWith('ly') && w.length >= 4) {
    lySuffix = true;
    w = w.slice(0, -2);
  }

  // Handle trailing -s plural / 3rd person inside unmapped words
  let sSuffix = '';
  if (!suffix && !edSuffix && !lySuffix && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is') && w.length >= 4) {
    sSuffix = 's';
    w = w.slice(0, -1);
  }

  // Handle silent trailing 'e'
  const silentE = !suffix && !lySuffix && hasSilentTrailingE(w);
  const limit = silentE ? w.length - 1 : w.length;

  const emitConsonant = (dev: string) => {
    out += dev;
    lastWasConsonant = !hasTrailingHalant(dev);
  };

  const emitAnusvara = (fallbackConsonant: string) => {
    // Avoid combining ॉ + ं (ॉं renders awkwardly in many Devanagari fonts); use half-nasal (न्/म्) instead
    if (out.endsWith('ॉ')) {
      out += fallbackConsonant + '्';
    } else if (out.length > 0 && !hasTrailingHalant(out) && !out.endsWith('ं')) {
      out += 'ं';
    } else {
      out += fallbackConsonant;
    }
    lastWasConsonant = false;
  };

  const emitVowel = (v: VowelMapping) => {
    if (lastWasConsonant) {
      out += v.matra;
    } else {
      out += v.independent;
    }
    lastWasConsonant = false;
  };

  // Helper to check if current position is in the very last syllable of a multi-syllable word
  const isUnstressedTail = (pos: number, len: number): boolean => {
    return pos > 0 && pos + len === limit && limit >= 5;
  };

  const isShortOO = OO_AS_SHORT.test(word);
  const isShortUAsOO = U_AS_SHORT_OO.test(word);

  let i = 0;
  while (i < limit) {
    const rest = w.slice(i, limit);
    const ch = w[i];
    const next = w[i + 1];
    const afterNext = w[i + 2];
    const prev = i > 0 ? w[i - 1] : '';
    const isAtStart = i === 0;
    const isAtEnd = i === limit - 1;
    const pair = rest.slice(0, 2);

    // 1. Multi-character consonant / vowel patterns
    if (rest.startsWith('ight')) {
      emitVowel({ independent: 'आइ', matra: 'ाइ' });
      emitConsonant('ट');
      i += 4;
      continue;
    }
    if (rest.startsWith('igh')) {
      emitVowel({ independent: 'आइ', matra: 'ाइ' });
      i += 3;
      continue;
    }
    if (rest.startsWith('tch')) {
      emitConsonant('च');
      i += 3;
      continue;
    }
    if (rest.startsWith('dge')) {
      emitConsonant('ज');
      i += 3;
      continue;
    }
    if (rest.startsWith('sch')) {
      emitConsonant('स्क');
      i += 3;
      continue;
    }
    if (rest.startsWith('chr')) {
      emitConsonant('क्र');
      i += 3;
      continue;
    }
    if (rest.startsWith('str')) {
      emitConsonant('स्ट्र');
      i += 3;
      continue;
    }
    if (rest.startsWith('spr')) {
      emitConsonant('स्प्र');
      i += 3;
      continue;
    }
    if (rest.startsWith('scr')) {
      emitConsonant('स्क्र');
      i += 3;
      continue;
    }
    if (rest.startsWith('spl')) {
      emitConsonant('स्प्ल');
      i += 3;
      continue;
    }
    if (rest.startsWith('squ')) {
      emitConsonant('स्क्व');
      i += 3;
      continue;
    }
    if (rest.startsWith('all') && (i + 3 >= limit || isConsonantChar(w[i + 3]))) {
      emitVowel({ independent: 'ऑ', matra: 'ॉ' });
      emitConsonant('ल');
      i += 3;
      continue;
    }
    if (rest.startsWith('alk') && (i + 3 >= limit || isConsonantChar(w[i + 3]))) {
      emitVowel({ independent: 'ऑ', matra: 'ॉ' });
      emitConsonant('क');
      i += 3;
      continue;
    }
    if (rest.startsWith('alt') && (i + 3 >= limit || isConsonantChar(w[i + 3]))) {
      emitVowel({ independent: 'ऑ', matra: 'ॉ' });
      emitConsonant('ल्ट');
      i += 3;
      continue;
    }
    if (rest.startsWith('air') && i + 3 >= limit) {
      emitVowel({ independent: 'ए', matra: 'े' });
      emitConsonant('यर');
      i += 3;
      continue;
    }
    if (rest.startsWith('ear') && i + 3 >= limit) {
      emitVowel({ independent: 'इ', matra: 'ि' });
      emitConsonant('यर');
      i += 3;
      continue;
    }

    // 2. Doubled consonants (English gemination reduction)
    if (next === ch && isConsonantChar(ch)) {
      const doubleMap: Record<string, string> = {
        s: 'स', t: 'ट', p: 'प', l: 'ल', m: 'म', n: 'न',
        d: 'ड', b: 'ब', f: 'फ', g: 'ग', r: 'र', z: 'ज़',
      };
      if (ch === 'c') {
        emitConsonant(afterNext === 'e' || afterNext === 'i' || afterNext === 'y' ? 'क्स' : 'क');
        i += 2;
        continue;
      }
      if (doubleMap[ch]) {
        emitConsonant(doubleMap[ch]);
        i += 2;
        continue;
      }
    }

    // 3. Silent-letter pairs & nasal/reph consonant rules
    if (isAtStart && (rest.startsWith('kn') || rest.startsWith('gn'))) {
      emitConsonant('न');
      i += 2;
      continue;
    }
    if (isAtStart && rest.startsWith('wr')) {
      emitConsonant('र');
      i += 2;
      continue;
    }
    if (rest.length === 2 && rest === 'mb') {
      emitConsonant('म');
      i += 2;
      continue;
    }
    // Pre-consonant 'n' (e.g. gentle->जेंटल, splendid->स्प्लेंडिड, sprint->स्प्रिंट, lantern->लैंटर्न, bank->बैंक, ring->रिंग)
    if (ch === 'n' && !isAtStart && out.length > 0 && !hasTrailingHalant(out) && isConsonantChar(next) && next !== 'n' && next !== 'r' && next !== 'l' && next !== 'w' && next !== 'h') {
      emitAnusvara('न');
      i += 1;
      continue;
    }
    // Pre-consonant 'm' before p/b (e.g. jump->जंप, simple->सिंपल, number->नंबर, thumb->थम)
    if (ch === 'm' && !isAtStart && out.length > 0 && !hasTrailingHalant(out) && (next === 'p' || next === 'b')) {
      // Final -mb (like comb, thumb, bomb) drops 'b'
      if (next === 'b' && i + 2 >= limit) {
        emitConsonant('म');
        i += 2;
        continue;
      }
      emitAnusvara('म');
      i += 1;
      continue;
    }
    // Pre-consonant 'r' after a vowel -> Devanagari reph 'र्' (e.g. sparkle->स्पार्कल, marvelous->मार्वलस, lantern->लैंटर्न, market->मार्केट)
    if (ch === 'r' && !isAtStart && out.length > 0 && !hasTrailingHalant(out) && isConsonantChar(next) && next !== 'r' && next !== 'h') {
      // Don't emit reph before soft vowel-like clusters if prev was consonant
      if (isVowelChar(prev)) {
        out += 'र्';
        lastWasConsonant = false;
        i += 1;
        continue;
      }
    }

    // 4. Two-letter consonant digraphs
    if (rest.startsWith('qu')) {
      emitConsonant('क्व');
      i += 2;
      continue;
    }
    if (rest.startsWith('wh')) {
      emitConsonant('व');
      i += 2;
      continue;
    }
    if (rest.startsWith('ph')) {
      emitConsonant('फ');
      i += 2;
      continue;
    }
    if (rest.startsWith('th')) {
      emitConsonant('थ');
      i += 2;
      continue;
    }
    if (rest.startsWith('sh')) {
      emitConsonant('श');
      i += 2;
      continue;
    }
    if (rest.startsWith('ch')) {
      emitConsonant('च');
      i += 2;
      continue;
    }
    if (rest.startsWith('kh')) {
      emitConsonant('ख');
      i += 2;
      continue;
    }
    if (rest.startsWith('gh')) {
      if (!isAtEnd && i + 2 < limit) {
        emitConsonant('घ');
      }
      i += 2;
      continue;
    }
    if (rest.startsWith('jh')) {
      emitConsonant('झ');
      i += 2;
      continue;
    }
    if (rest.startsWith('bh')) {
      emitConsonant('भ');
      i += 2;
      continue;
    }
    if (rest.startsWith('dh')) {
      emitConsonant('ध');
      i += 2;
      continue;
    }
    if (rest.startsWith('ck')) {
      emitConsonant('क');
      i += 2;
      continue;
    }

    // Common onset consonant clusters (only when followed by a vowel OR at start of word, NOT in final C-le like "jungle", "temple", "simple")
    const twoClusterMap: Record<string, string> = {
      tr: 'ट्र', dr: 'ड्र', cr: 'क्र', gr: 'ग्र', pr: 'प्र', br: 'ब्र', fr: 'फ्र',
      pl: 'प्ल', bl: 'ब्ल', fl: 'फ्ल', gl: 'ग्ल', cl: 'क्ल',
      st: 'स्ट', sp: 'स्प', sk: 'स्क', sm: 'स्म', sn: 'स्न', sl: 'स्ल', sw: 'स्व',
    };
    if (twoClusterMap[pair]) {
      const isRorLCluster = pair[1] === 'r' || pair[1] === 'l';
      const isStSpSk = pair === 'st' || pair === 'sp' || pair === 'sk';
      const isFinalCle = silentE && w.endsWith('le') && i + 2 === limit;
      if (!isFinalCle && (isAtStart || isStSpSk || !isRorLCluster || !isVowelChar(prev) || (isVowelChar(afterNext) && !['pl', 'bl', 'fl', 'gl', 'cl'].includes(pair)))) {
        emitConsonant(twoClusterMap[pair]);
        i += 2;
        continue;
      }
    }
    if (pair === 'sc') {
      emitConsonant(afterNext === 'e' || afterNext === 'i' || afterNext === 'y' ? 'स' : 'स्क');
      i += 2;
      continue;
    }

    // 5. Two-letter vowel digraphs
    if (pair === 'oo') {
      emitVowel(isShortOO ? { independent: 'उ', matra: 'ु' } : VOWEL_MAP.oo);
      i += 2;
      continue;
    }
    if (pair.length === 2 && VOWEL_MAP[pair] && isVowelChar(pair[0]) && (isVowelChar(pair[1]) || pair[1] === 'w')) {
      // Avoid treating "io" / "ia" / "iu" / "ua" as a single vowel
      if (!['io', 'ia', 'iu', 'ua', 'uo', 'eo', 'ea'].includes(pair)) {
        emitVowel(VOWEL_MAP[pair]);
        i += 2;
        continue;
      }
      if (pair === 'ea') {
        emitVowel(VOWEL_MAP.ea);
        i += 2;
        continue;
      }
    }

    // 6. R-controlled vowel pairs (ar, er, ir, or, ur) — check original char after stem so "verify"/"clarify" stay open!
    const nextAfterPair = i + 2 < limit ? afterNext : origAfterStem;
    const isRFollowedByConsOrEnd = !nextAfterPair || isConsonantChar(nextAfterPair);
    if (pair === 'ar' && isRFollowedByConsOrEnd) {
      emitVowel({ independent: 'आ', matra: 'ा' });
      if (i + 2 < limit && isConsonantChar(afterNext) && afterNext !== 'r') {
        out += 'र्';
        lastWasConsonant = false;
      } else {
        emitConsonant('र');
      }
      i += 2;
      continue;
    }
    if ((pair === 'er' || pair === 'ir' || pair === 'ur') && isRFollowedByConsOrEnd) {
      if (!lastWasConsonant) {
        out += 'अ';
      }
      if (i + 2 < limit && isConsonantChar(afterNext) && afterNext !== 'r') {
        out += 'र्';
        lastWasConsonant = false;
      } else {
        emitConsonant('र');
      }
      i += 2;
      continue;
    }
    if (pair === 'or' && isRFollowedByConsOrEnd) {
      // Unstressed word-final -or sounds like inherent 'अ' + 'र' (e.g. "doctor", "actor", "sector")
      if (isUnstressedTail(i, 2) && !origAfterStem) {
        if (!lastWasConsonant) out += 'अ';
        emitConsonant('र');
      } else {
        emitVowel({ independent: 'ऑ', matra: 'ॉ' });
        if (i + 2 < limit && isConsonantChar(afterNext) && afterNext !== 'r') {
          out += 'र्';
          lastWasConsonant = false;
        } else {
          emitConsonant('र');
        }
      }
      i += 2;
      continue;
    }

    // 7. CVCe long vowel right before single consonant + silent 'e'
    if (isCVCeLongVowel(w, limit, i, silentE)) {
      if (ch === 'a') { emitVowel({ independent: 'ए', matra: 'े' }); i += 1; continue; }
      if (ch === 'e') { emitVowel({ independent: 'ई', matra: 'ी' }); i += 1; continue; }
      if (ch === 'i') { emitVowel({ independent: 'आइ', matra: 'ाइ' }); i += 1; continue; }
      if (ch === 'o') { emitVowel({ independent: 'ओ', matra: 'ो' }); i += 1; continue; }
      if (ch === 'u') { emitVowel({ independent: 'यू', matra: '्यू' }); i += 1; continue; }
    }

    // 8. Context-sensitive single vowels (Indian-English phonology)
    if (ch === 'a') {
      if (isAtStart) {
        if (INITIAL_A_AS_AE.test(w)) {
          emitVowel({ independent: 'ए', matra: 'े' });
        } else {
          emitVowel({ independent: 'अ', matra: '' });
        }
      } else if (isAtEnd && !origAfterStem) {
        emitVowel({ independent: 'आ', matra: 'ा' });
      } else if (prev === 'w' || prev === 'q') {
        // watch, wash, want, warm, swap
        emitVowel({ independent: 'ऑ', matra: 'ॉ' });
      } else if (
        // Indian/British English broad 'a' before st/sk/ss/ft/th/nt/nc/ch/lm/lf
        /^(st|sk|ss|ft|th|lm|lf|ch|nc|nt)/.test(rest.slice(1)) &&
        !/(stic|stan|stal|stat|ntic|ntas|nter|ntin|ntri|nth)/.test(rest.slice(1))
      ) {
        emitVowel({ independent: 'आ', matra: 'ा' });
      } else if (isUnstressedTail(i, 2) && (next === 'n' || next === 'l')) {
        // unstressed -an/-al (human, crystal, urban, local) -> inherent 'अ'
        if (!lastWasConsonant) out += 'अ';
        lastWasConsonant = false;
      } else if (
        // Open-syllable 'a' before -ous/-ure/-ive (famous, nature, native, creative) -> 'े'
        ((matchedSuffixPattern === 'ous$' || matchedSuffixPattern === 'ive$') &&
          i + 2 === limit &&
          isConsonantChar(next) &&
          !isVowelChar(prev) &&
          prev !== 'c' &&
          !/^(act|cap|mac|pac|tac|fac|rad|sad|mad|bad)$/.test(w)) ||
        (matchedSuffixPattern === 'ture$' && i + 1 === limit && isConsonantChar(origAfterStem) && !isVowelChar(prev))
      ) {
        emitVowel({ independent: 'ए', matra: 'े' });
      } else if (isClosedSyllable(w, limit, i) || (limit >= 5 && isConsonantChar(next) && isVowelChar(afterNext) && i <= 2)) {
        // Closed syllable short 'a' (magic, planet, fantastic, lantern, cat, map, wrap, happy, blank, tank, active) -> 'ै'
        emitVowel({ independent: 'ऐ', matra: 'ै' });
      } else {
        emitVowel({ independent: 'आ', matra: 'ा' });
      }
      i += 1;
      continue;
    }

    if (ch === 'o') {
      if (isAtEnd) {
        emitVowel({ independent: 'ओ', matra: 'ो' });
      } else if (isUnstressedTail(i, 2) && (next === 'n' || next === 'm')) {
        // unstressed -on / -om (blossom, person, lesson, cotton, horizon, random) -> inherent 'अ'
        if (!lastWasConsonant) out += 'अ';
        lastWasConsonant = false;
      } else if (isClosedSyllable(w, limit, i) || (next === 'l' && afterNext === 'p') || (next === 'l' && afterNext === 'l') || (next === 's' && afterNext === 's')) {
        // Short 'o' (dolphin, blossom, knock, clock, block, hot, box, drop, stop, college, coffee, cotton) -> 'ॉ'
        emitVowel({ independent: 'ऑ', matra: 'ॉ' });
      } else {
        emitVowel({ independent: 'ओ', matra: 'ो' });
      }
      i += 1;
      continue;
    }

    if (ch === 'u') {
      if (isAtStart) {
        if (isClosedSyllable(w, limit, i) && !/^un(i|u)/.test(w)) {
          // under, uncle, up, us, umbrella -> 'अ'
          emitVowel({ independent: 'अ', matra: '' });
        } else {
          emitVowel({ independent: 'यू', matra: '्यू' });
        }
      } else if (isAtEnd) {
        emitVowel({ independent: 'ऊ', matra: 'ू' });
      } else if (isShortUAsOO) {
        emitVowel({ independent: 'उ', matra: 'ु' });
      } else if (isClosedSyllable(w, limit, i)) {
        // Short 'u' in closed syllable (jump, thumb, luck, duck, sun, run, bus, cup, mud, dust, lunch, number, summer, humble, public) -> inherent 'अ' (NO 'ु' matra!)
        if (!lastWasConsonant) out += 'अ';
        lastWasConsonant = false;
      } else {
        emitVowel({ independent: 'उ', matra: 'ु' });
      }
      i += 1;
      continue;
    }

    if (ch === 'e') {
      if (isAtStart) {
        emitVowel({ independent: 'ए', matra: 'े' });
      } else if (isAtEnd) {
        emitVowel({ independent: 'ए', matra: 'े' });
      } else if (isUnstressedTail(i, 2) && (next === 'n' || next === 'l')) {
        // unstressed -en / -el (garden, golden, broken, citizen, hotel exception) -> inherent 'अ'
        if (!lastWasConsonant) out += 'अ';
        lastWasConsonant = false;
      } else {
        emitVowel(VOWEL_MAP.e);
      }
      i += 1;
      continue;
    }

    if (ch === 'i') {
      if (isAtStart) {
        emitVowel({ independent: 'इ', matra: 'ि' });
      } else if (isAtEnd) {
        emitVowel({ independent: 'ई', matra: 'ी' });
      } else if (next === 'a' && i + 2 < limit && isConsonantChar(afterNext)) {
        // e.g. giant -> जायंट, dial -> डायल, lion -> लायन
        emitVowel({ independent: 'आय', matra: 'ाय' });
        lastWasConsonant = true;
        i += 2;
        continue;
      } else if (i === 1 && prev === 's' && next === 'g' && afterNext === 'n') {
        emitVowel({ independent: 'आइ', matra: 'ाइ' });
      } else {
        emitVowel(VOWEL_MAP.i);
      }
      i += 1;
      continue;
    }

    if (ch === 'y') {
      if (isAtStart) {
        emitConsonant('य');
      } else if (isAtEnd) {
        // Short 2-3 letter words like fly, cry, try, dry, sky, spy, fry -> 'ाई'
        if (limit <= 3) {
          emitVowel({ independent: 'आइ', matra: 'ाई' });
        } else {
          emitVowel({ independent: 'ई', matra: 'ी' });
        }
      } else {
        emitVowel({ independent: 'इ', matra: 'ि' });
      }
      i += 1;
      continue;
    }

    // 9. Context-sensitive single consonants (soft c / soft g — check silent-e w[i+1] AND origAfterStem for stripped suffixes like "magic" -> mag + ic!)
    if (ch === 'c') {
      const lookahead = i + 1 < w.length ? w[i + 1] : origAfterStem;
      const isSoftC = lookahead === 'e' || lookahead === 'i' || lookahead === 'y';
      const needsHalant = !isSoftC && !isAtStart && (lookahead === 't' || (i + 1 === limit && origAfterStem === 't'));
      emitConsonant(isSoftC ? 'स' : needsHalant ? 'क्' : 'क');
      i += 1;
      continue;
    }
    if (ch === 'g') {
      const lookahead = i + 1 < w.length ? w[i + 1] : origAfterStem;
      const isHardGWord =
        (isAtStart && (w.startsWith('get') || w.startsWith('giv') || w.startsWith('gir') || w.startsWith('gig'))) ||
        (prev === 'n' && origAfterStem === 'i' && /^(sing|bring|ring|wing|swing|hang|bang|cling|sting|fling|spring|long|strong|wrong|belong|pong|song)/.test(w)) ||
        (prev === 'n' && /^(finger|singer|longer|stronger|hunger|anger)/.test(w)) ||
        (prev === 'r' && /^(target|forget|burger|eager|bigger|tiger)/.test(w)) ||
        (prev === 'g');
      emitConsonant(!isHardGWord && (lookahead === 'e' || lookahead === 'i' || lookahead === 'y') ? 'ज' : 'ग');
      i += 1;
      continue;
    }

    // 10. Single consonants (with natural Devanagari halants for common medial clusters like -lf-, -lv-, -lc-, -pt-, -pc-)
    const nextCharOrSuffix = i + 1 < limit ? w[i + 1] : origAfterStem;
    if (!isAtStart && ch === 'l' && (nextCharOrSuffix === 'f' || nextCharOrSuffix === 'v' || nextCharOrSuffix === 'p' || nextCharOrSuffix === 'm' || (matchedSuffixPattern === 'ture$' && origAfterStem === 't'))) {
      emitConsonant('ल्');
      i += 1;
      continue;
    }
    if (!isAtStart && ch === 'p' && (nextCharOrSuffix === 't' || (matchedSuffixPattern === 'ture$' && origAfterStem === 't'))) {
      emitConsonant('प्');
      i += 1;
      continue;
    }
    if (!isAtStart && ch === 'k' && nextCharOrSuffix === 't') {
      emitConsonant('क्');
      i += 1;
      continue;
    }
    const consonantMap: Record<string, string> = {
      k: 'क', j: 'ज', t: 'ट', d: 'ड', n: 'न', p: 'प', b: 'ब',
      m: 'म', r: 'र', l: 'ल', v: 'व', w: 'व', s: 'स', h: 'ह',
      f: 'फ', z: 'ज़', q: 'क', x: 'क्स',
    };
    if (consonantMap[ch]) {
      emitConsonant(consonantMap[ch]);
    }
    i += 1;
  }

  // Attach suffixes cleanly respecting consonant vs vowel boundary
  if (suffix) {
    const matraStartToIndep: Record<string, string> = {
      'ा': 'आ', 'ि': 'इ', 'ी': 'ई', 'ु': 'उ', 'ू': 'ऊ',
      'े': 'ए', 'ै': 'ऐ', 'ो': 'ओ', 'ौ': 'औ', 'ॉ': 'ऑ',
    };
    const firstChar = suffix[0];
    if (matraStartToIndep[firstChar]) {
      if (lastWasConsonant) {
        out += suffix;
      } else {
        out += matraStartToIndep[firstChar] + suffix.slice(1);
      }
    } else if (matchedSuffixPattern === 'ant$' || matchedSuffixPattern === 'ent$') {
      out += 'ंट';
    } else {
      out += suffix;
    }
  } else if (edSuffix) {
    if (/[टड]$/.test(out)) {
      out += 'ेड';
    } else if (hasDevanagariVowelMatra(out)) {
      out += 'ड';
    } else {
      out += '्ड';
    }
  } else if (lySuffix) {
    out += 'ली';
  }

  if (sSuffix) {
    if (/[सशचजज़]$/.test(out)) {
      out += 'ेज़';
    } else if (hasDevanagariVowelMatra(out)) {
      out += 'ज़';
    } else {
      out += '्स';
    }
  }

  return fixDevanagariOrphanMatras(out) || word;
}
