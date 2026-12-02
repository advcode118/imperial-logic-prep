import { Formula, formatFormula, formatFullyBracketed, getAtoms, getSubformulas } from './parser';

export type Valuation = Record<string, boolean>;

export type Classification = 'valid' | 'satisfiable' | 'contradiction';

export interface TruthTableColumn {
  formula: Formula;
  label: string;
  isAtom: boolean;
  isTarget: boolean;
}

export interface TruthTableRow {
  valuation: Valuation;
  values: boolean[];
}

export interface TruthTableData {
  atoms: string[];
  columns: TruthTableColumn[];
  rows: TruthTableRow[];
}

export interface EntailmentResult {
  valid: boolean;
  countermodels: Valuation[];
}

export interface EquivalenceResult {
  equivalent: boolean;
  countermodels: Valuation[];
}

export function evaluate(f: Formula, val: Valuation): boolean {
  switch (f.kind) {
    case 'atom':
      return Boolean(val[f.name]);
    case 'const':
      return f.value;
    case 'not':
      return !evaluate(f.operand, val);
    case 'bin': {
      const l = evaluate(f.left, val);
      const r = evaluate(f.right, val);
      switch (f.op) {
        case 'and':
          return l && r;
        case 'or':
          return l || r;
        case 'imp':
          return !l || r;
        case 'iff':
          return l === r;
        case 'nand':
          return !(l && r);
      }
    }
  }
}

/**
 * Generates all 2^n valuations in Imperial lecture order:
 * all-true (tt, ..., tt) down to all-false (ff, ..., ff).
 */
export function allValuations(atoms: string[]): Valuation[] {
  const n = atoms.length;
  const count = 1 << n;
  const result: Valuation[] = [];
  for (let i = 0; i < count; i++) {
    const val: Valuation = {};
    for (let j = 0; j < n; j++) {
      // Bit (n - 1 - j) = 0 -> true, 1 -> false so row 0 is all true
      const bit = (i >> (n - 1 - j)) & 1;
      val[atoms[j]!] = bit === 0;
    }
    result.push(val);
  }
  return result;
}

export function collectAtoms(formulas: Formula[]): string[] {
  const set = new Set<string>();
  for (const f of formulas) {
    for (const a of getAtoms(f)) {
      set.add(a);
    }
  }
  return Array.from(set).sort();
}

export function truthTable(formulas: Formula[], includeSubformulas = false): TruthTableData {
  const atoms = collectAtoms(formulas);
  const columns: TruthTableColumn[] = [];
  const seenKeys = new Set<string>();
  const targetKeys = new Set(formulas.map((f) => formatFullyBracketed(f)));

  for (const atom of atoms) {
    const f: Formula = { kind: 'atom', name: atom };
    const key = formatFullyBracketed(f);
    seenKeys.add(key);
    columns.push({
      formula: f,
      label: atom,
      isAtom: true,
      isTarget: targetKeys.has(key),
    });
  }

  if (includeSubformulas) {
    for (const target of formulas) {
      for (const sub of getSubformulas(target)) {
        const key = formatFullyBracketed(sub);
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          columns.push({
            formula: sub,
            label: formatFormula(sub),
            isAtom: false,
            isTarget: targetKeys.has(key),
          });
        }
      }
    }
  } else {
    for (const target of formulas) {
      const key = formatFullyBracketed(target);
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        columns.push({
          formula: target,
          label: formatFormula(target),
          isAtom: false,
          isTarget: true,
        });
      }
    }
  }

  const valuations = allValuations(atoms);
  const rows: TruthTableRow[] = valuations.map((valuation) => ({
    valuation,
    values: columns.map((col) => evaluate(col.formula, valuation)),
  }));

  return { atoms, columns, rows };
}

/**
 * Classifies a formula into Imperial's three disjoint categories:
 * - 'valid': true in every valuation (tautology)
 * - 'satisfiable': true in at least one valuation, false in at least one (satisfiable, not valid)
 * - 'contradiction': false in every valuation (unsatisfiable)
 */
export function classify(f: Formula): Classification {
  const atoms = getAtoms(f);
  const vals = allValuations(atoms);
  let sawTrue = false;
  let sawFalse = false;
  for (const v of vals) {
    if (evaluate(f, v)) sawTrue = true;
    else sawFalse = true;
    if (sawTrue && sawFalse) return 'satisfiable';
  }
  return sawTrue ? 'valid' : 'contradiction';
}

export function isValid(f: Formula): boolean {
  return classify(f) === 'valid';
}

export function isSatisfiable(f: Formula): boolean {
  return classify(f) !== 'contradiction';
}

export function isContradiction(f: Formula): boolean {
  return classify(f) === 'contradiction';
}

export function entails(premises: Formula[], conclusion: Formula): EntailmentResult {
  const atoms = collectAtoms([...premises, conclusion]);
  const vals = allValuations(atoms);
  const countermodels: Valuation[] = [];

  for (const v of vals) {
    const premisesHold = premises.every((p) => evaluate(p, v));
    if (premisesHold && !evaluate(conclusion, v)) {
      countermodels.push(v);
    }
  }

  return { valid: countermodels.length === 0, countermodels };
}

export function equivalent(a: Formula, b: Formula): EquivalenceResult {
  const atoms = collectAtoms([a, b]);
  const vals = allValuations(atoms);
  const countermodels: Valuation[] = [];

  for (const v of vals) {
    if (evaluate(a, v) !== evaluate(b, v)) {
      countermodels.push(v);
    }
  }

  return { equivalent: countermodels.length === 0, countermodels };
}

function foldBin(op: 'and' | 'or', items: Formula[]): Formula {
  return items.reduce((acc, item) => ({ kind: 'bin', op, left: acc, right: item }));
}

/**
 * Full (canonical) DNF from the truth table:
 * disjunction of conjunctions for each valuation where f evaluates to true.
 * Returns ⊥ for contradictions and ⊤ for atom-free tautologies.
 */
export function fullDNF(f: Formula): Formula {
  const atoms = getAtoms(f);
  if (atoms.length === 0) {
    return { kind: 'const', value: evaluate(f, {}) };
  }
  const vals = allValuations(atoms);
  const terms: Formula[] = [];

  for (const v of vals) {
    if (evaluate(f, v)) {
      const lits: Formula[] = atoms.map((a) =>
        v[a] ? { kind: 'atom', name: a } : { kind: 'not', operand: { kind: 'atom', name: a } },
      );
      terms.push(foldBin('and', lits));
    }
  }

  if (terms.length === 0) {
    return { kind: 'const', value: false };
  }
  return foldBin('or', terms);
}

/**
 * Full (canonical) CNF from the truth table:
 * conjunction of clauses (completions) for each valuation where f evaluates to false.
 * Returns ⊤ for tautologies and ⊥ for atom-free contradictions.
 */
export function fullCNF(f: Formula): Formula {
  const atoms = getAtoms(f);
  if (atoms.length === 0) {
    return { kind: 'const', value: evaluate(f, {}) };
  }
  const vals = allValuations(atoms);
  const clauses: Formula[] = [];

  for (const v of vals) {
    if (!evaluate(f, v)) {
      const lits: Formula[] = atoms.map((a) =>
        v[a] ? { kind: 'not', operand: { kind: 'atom', name: a } } : { kind: 'atom', name: a },
      );
      clauses.push(foldBin('or', lits));
    }
  }

  if (clauses.length === 0) {
    return { kind: 'const', value: true };
  }
  return foldBin('and', clauses);
}

export function isLiteral(f: Formula): boolean {
  if (f.kind === 'atom' || f.kind === 'const') return true;
  if (f.kind === 'not' && (f.operand.kind === 'atom' || f.operand.kind === 'const')) return true;
  return false;
}

function isConjunctionOfLiterals(f: Formula): boolean {
  if (isLiteral(f)) return true;
  if (f.kind === 'bin' && f.op === 'and') {
    return isConjunctionOfLiterals(f.left) && isConjunctionOfLiterals(f.right);
  }
  return false;
}

function isDisjunctionOfLiterals(f: Formula): boolean {
  if (isLiteral(f)) return true;
  if (f.kind === 'bin' && f.op === 'or') {
    return isDisjunctionOfLiterals(f.left) && isDisjunctionOfLiterals(f.right);
  }
  return false;
}

/**
 * True iff f is in Disjunctive Normal Form (disjunction of 1+ conjunctions of 1+ literals).
 */
export function isDNF(f: Formula): boolean {
  if (isConjunctionOfLiterals(f)) return true;
  if (f.kind === 'bin' && f.op === 'or') {
    return isDNF(f.left) && isDNF(f.right);
  }
  return false;
}

/**
 * True iff f is in Conjunctive Normal Form (conjunction of 1+ disjunctions of 1+ literals).
 */
export function isCNF(f: Formula): boolean {
  if (isDisjunctionOfLiterals(f)) return true;
  if (f.kind === 'bin' && f.op === 'and') {
    return isCNF(f.left) && isCNF(f.right);
  }
  return false;
}

export function formatValuation(val: Valuation): string {
  return Object.entries(val)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v ? 'T' : 'F'}`)
    .join(', ');
}

function flatten(f: Formula, op: 'and' | 'or'): Formula[] {
  return f.kind === 'bin' && f.op === op ? [...flatten(f.left, op), ...flatten(f.right, op)] : [f];
}

/**
 * True iff f is a FULL (canonical) CNF/DNF over `atoms`: every clause (CNF) or term (DNF)
 * mentions each atom exactly once, and no clause/term is repeated.
 */
export function isFullNormalForm(f: Formula, form: 'cnf' | 'dnf', atoms: string[]): boolean {
  if (form === 'cnf' ? !isCNF(f) : !isDNF(f)) return false;
  const outer = form === 'cnf' ? 'and' : 'or';
  const inner = form === 'cnf' ? 'or' : 'and';
  const seen = new Set<string>();
  for (const part of flatten(f, outer)) {
    const lits = flatten(part, inner);
    const names = lits.map((lit) => (lit.kind === 'not' ? lit.operand : lit)).map((a) => (a.kind === 'atom' ? a.name : '?'));
    if (names.length !== atoms.length || new Set(names).size !== atoms.length) return false;
    if (!atoms.every((a) => names.includes(a))) return false;
    const key = lits
      .map((lit) => (lit.kind === 'not' && lit.operand.kind === 'atom' ? `¬${lit.operand.name}` : lit.kind === 'atom' ? lit.name : '?'))
      .sort()
      .join(',');
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

/** True iff the only connective in f is the Sheffer stroke ↑ (atoms allowed, no constants). */
export function usesOnlyNand(f: Formula): boolean {
  if (f.kind === 'atom') return true;
  if (f.kind === 'bin' && f.op === 'nand') return usesOnlyNand(f.left) && usesOnlyNand(f.right);
  return false;
}

/** Number of atom and constant occurrences (leaves) in a formula. */
export function countLeaves(f: Formula): number {
  if (f.kind === 'atom' || f.kind === 'const') return 1;
  if (f.kind === 'not') return countLeaves(f.operand);
  return countLeaves(f.left) + countLeaves(f.right);
}
