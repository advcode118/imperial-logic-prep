import { Formula, formulaEquals, getAtoms, parseFormula } from '../logic/parser';

/** Exercise 3 PMT sequents (docs/scientia-and-ed.md). ⊣⊢ entries are banned in both directions. */
export const BANNED_SEQUENTS: string[] = [
  'p → q ⊢ q → p',
  'p ↔ ¬q ⊢ ¬(p ↔ q)',
  'p → (q ∨ r), ¬q ⊢ p → r',
  '¬(p → q) ⊢ p',
  '¬(p → q) ⊢ ¬q',
  '¬(p → q) ⊣⊢ p ∧ ¬q',
];

/** Discrete Maths / First-Order Logic vocabulary that must not appear in content. */
export const DISCRETE_MATHS_PATTERNS: RegExp[] = [
  /\bsubsets?\b/i,
  /\bpower ?sets?\b/i,
  /\bcardinality\b/i,
  /\b(bi|in|sur)jecti(ve|on)/i,
  /\brelations?\b/i,
  /\bfunctions?\b/i,
  /\bgraphs?\b/i,
  /\bcombinatori/i,
  /\binduction\b/i,
  /\bpigeonhole\b/i,
  /\bpermutations?\b/i,
  /\bbinomial\b/i,
  /\bfactorial\b/i,
  /\bpredicates?\b/i,
  /\bquantifiers?\b/i,
  /\bfirst[- ]order\b/i,
  /[∀∃∈∉⊆⊂∪∩]/,
];

export interface ScannedSequent {
  premises: Formula[];
  conclusion: Formula;
}

/** Collect every string reachable from a value (objects, arrays). */
export function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => collectStrings(v, out));
  return out;
}

// A token is formula-ish if it is a single-letter atom, a connective, bracket, comma, or space.
const FORMULA_TOKEN = /^(?:[a-zA-Zφψχ]|[¬~!∧∨→↔↑⊥⊤()\s,]|->|<->)$/u;

function tokenize(s: string): string[] {
  return s.match(/[a-zA-Zφψχ]+|<->|->|./gu) ?? [];
}

function parseGreek(text: string): Formula | null {
  const res = parseFormula(text.replace(/φ/g, 'p').replace(/ψ/g, 'q').replace(/χ/g, 'r'));
  return res.ok ? res.formula : null;
}

/** Longest parseable premise list ending just before the turnstile. */
function parseLeft(tokens: string[]): Formula[] | null {
  let start = tokens.length;
  while (start > 0 && FORMULA_TOKEN.test(tokens[start - 1]!)) start--;
  for (let i = start; i <= tokens.length; i++) {
    const text = tokens.slice(i).join('').trim();
    if (text === '') return [];
    const parts = text.split(',').map((p) => parseGreek(p.trim()));
    if (parts.every((p) => p !== null)) return parts as Formula[];
  }
  return [];
}

/** Longest parseable formula starting just after the turnstile. */
function parseRight(tokens: string[]): Formula | null {
  let end = 0;
  while (end < tokens.length && FORMULA_TOKEN.test(tokens[end]!) && tokens[end] !== ',') end++;
  for (let j = end; j > 0; j--) {
    const f = parseGreek(tokens.slice(0, j).join('').trim());
    if (f) return f;
  }
  return null;
}

/** Extract every sequent-like claim (Γ ⊢ φ, Γ ⊨ φ, φ ⊣⊢ ψ, φ ≡ ψ) written in free text. */
export function extractSequents(text: string): ScannedSequent[] {
  const found: ScannedSequent[] = [];
  const pieces = text.split(/(⊣⊢|⊢|⊨|≡)/);
  for (let k = 1; k < pieces.length; k += 2) {
    const left = parseLeft(tokenize(pieces[k - 1]!));
    const right = parseRight(tokenize(pieces[k + 1]!));
    if (!left || !right) continue;
    found.push({ premises: left, conclusion: right });
    if ((pieces[k] === '⊣⊢' || pieces[k] === '≡') && left.length === 1) {
      found.push({ premises: [right], conclusion: left[0]! });
    }
  }
  return found;
}

function rename(f: Formula, map: Record<string, string>): Formula {
  switch (f.kind) {
    case 'atom':
      return { kind: 'atom', name: map[f.name] ?? f.name };
    case 'const':
      return f;
    case 'not':
      return { kind: 'not', operand: rename(f.operand, map) };
    case 'bin':
      return { ...f, left: rename(f.left, map), right: rename(f.right, map) };
  }
}

function permutations<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((rest) => [x, ...rest]));
}

/**
 * Same sequent up to bracketing/notation, premise order, and consistent renaming of atoms.
 */
export function sameSequentUpToRenaming(a: ScannedSequent, b: ScannedSequent): boolean {
  if (a.premises.length !== b.premises.length) return false;
  const atomsA = [...new Set([...a.premises, a.conclusion].flatMap(getAtoms))].sort();
  const atomsB = [...new Set([...b.premises, b.conclusion].flatMap(getAtoms))].sort();
  if (atomsA.length !== atomsB.length || atomsA.length > 6) return false;
  return permutations(atomsB).some((perm) => {
    const map = Object.fromEntries(atomsA.map((x, i) => [x, perm[i]!]));
    const ra = a.premises.map((p) => rename(p, map));
    if (!formulaEquals(rename(a.conclusion, map), b.conclusion)) return false;
    const unused = [...b.premises];
    return ra.every((p) => {
      const idx = unused.findIndex((q) => formulaEquals(p, q));
      if (idx < 0) return false;
      unused.splice(idx, 1);
      return true;
    });
  });
}

export function bannedSequents(): ScannedSequent[] {
  return BANNED_SEQUENTS.flatMap((s) => {
    const seqs = extractSequents(s);
    if (seqs.length === 0) throw new Error(`Banned sequent did not parse: ${s}`);
    return seqs;
  });
}

/** Returns the banned sequent strings matched by a candidate, if any. */
export function matchesBanned(candidate: ScannedSequent): boolean {
  return bannedSequents().some((b) => sameSequentUpToRenaming(candidate, b));
}
