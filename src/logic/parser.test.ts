import { describe, expect, it } from 'vitest';
import {
  formatFormula,
  formatFullyBracketed,
  formulaEquals,
  getAtoms,
  getSubformulas,
  hasExplicitBracketing,
  parseFormula,
  parseFormulaOrThrow,
  parseSequent,
  principalConnective,
  toFormationTree,
} from './parser';

describe('parser', () => {
  it('parses Unicode and ASCII connectives identically', () => {
    const unicode = parseFormulaOrThrow('¬p ∧ q ∨ r → s ↔ ⊥ ∨ ⊤');
    const ascii1 = parseFormulaOrThrow('~p & q | r -> s <-> F \\/ T');
    const ascii2 = parseFormulaOrThrow('!p /\\ q || r => s <=> _|_ | top');
    const ascii3 = parseFormulaOrThrow('-p ^ q v r -> s <-> bot | true');

    expect(formulaEquals(unicode, ascii1)).toBe(true);
    expect(formulaEquals(unicode, ascii2)).toBe(true);
    expect(formulaEquals(unicode, ascii3)).toBe(true);
  });

  it('respects Imperial precedence ¬ > ∧ > ∨ > → > ↔', () => {
    const f = parseFormulaOrThrow('¬p ∧ q ∨ r → s ↔ p');
    expect(formatFullyBracketed(f)).toBe('((((¬p ∧ q) ∨ r) → s) ↔ p)');
    expect(principalConnective(f).symbol).toBe('↔');
  });

  it('handles default associativity (→ and ↔ right, ∧ and ∨ left)', () => {
    expect(formatFullyBracketed(parseFormulaOrThrow('p → q → r'))).toBe('(p → (q → r))');
    expect(formatFullyBracketed(parseFormulaOrThrow('p ↔ q ↔ r'))).toBe('(p ↔ (q ↔ r))');
    expect(formatFullyBracketed(parseFormulaOrThrow('p ∧ q ∧ r'))).toBe('((p ∧ q) ∧ r)');
    expect(formatFullyBracketed(parseFormulaOrThrow('p ∨ q ∨ r'))).toBe('((p ∨ q) ∨ r)');
  });

  it('supports exam all-binary right-associative convention', () => {
    const f = parseFormulaOrThrow('p ∧ q ∧ r ∨ s ∨ t → u → v', { allBinaryRightAssoc: true });
    expect(formatFullyBracketed(f)).toBe('(((p ∧ (q ∧ r)) ∨ (s ∨ t)) → (u → v))');
  });

  it('allows atom v in prefix position and v as disjunction in infix position', () => {
    const atomV = parseFormulaOrThrow('v → ¬v');
    expect(getAtoms(atomV)).toEqual(['v']);
    const infixV = parseFormulaOrThrow('p v q');
    expect(formatFormula(infixV)).toBe('p ∨ q');
    const mixed = parseFormulaOrThrow('v v p');
    expect(formatFormula(mixed)).toBe('v ∨ p');
  });

  it('parses Sheffer stroke ↑ and NAND', () => {
    const f1 = parseFormulaOrThrow('(p ↑ q) ↑ (p ↑ q)');
    const f2 = parseFormulaOrThrow('(p NAND q) ~& (p nand q)');
    expect(formulaEquals(f1, f2)).toBe(true);
    expect(formatFormula(f1)).toBe('(p ↑ q) ↑ (p ↑ q)');
    expect(principalConnective(f1).symbol).toBe('↑');
  });

  it('supports atoms with digits and primes', () => {
    const f = parseFormulaOrThrow("p1 ∧ q' → r_2");
    expect(getAtoms(f)).toEqual(['p1', "q'", 'r_2']);
  });

  it('pretty prints with minimal brackets and round-trips', () => {
    const samples = [
      'p → q → r',
      '(p → q) → r',
      '¬(p ∧ q)',
      '¬p ∧ q',
      '(p ∨ q) ∧ r',
      'p ∨ q ∧ r',
      'p ∧ (q ∧ r)',
      '(p ↔ q) ↔ r',
    ];
    for (const s of samples) {
      const f = parseFormulaOrThrow(s);
      const pretty = formatFormula(f);
      expect(pretty).toBe(s);
      expect(formulaEquals(parseFormulaOrThrow(pretty), f)).toBe(true);
    }
  });

  it('builds formation tree and subformulas', () => {
    const f = parseFormulaOrThrow('¬p → (q ∧ r)');
    const tree = toFormationTree(f);
    expect(tree.label).toBe('→');
    expect(tree.children).toHaveLength(2);
    expect(tree.children[0]?.label).toBe('¬');
    expect(tree.children[1]?.label).toBe('∧');
    expect(getSubformulas(f).map((s) => formatFormula(s))).toEqual([
      'p',
      '¬p',
      'q',
      'r',
      'q ∧ r',
      '¬p → q ∧ r',
    ]);
  });

  it('detects explicit bracketing', () => {
    expect(hasExplicitBracketing('((p → (q ∧ r)) ↔ ¬s)')).toBe(true);
    expect(hasExplicitBracketing('(p → (q ∧ r))')).toBe(true);
    expect(hasExplicitBracketing('p → (q ∧ r)')).toBe(true);
    expect(hasExplicitBracketing('p → q → r')).toBe(false);
    expect(hasExplicitBracketing('p ∧ q ∨ r')).toBe(false);
    expect(hasExplicitBracketing('(p ∧ q ∨ r)')).toBe(false);
  });

  it('parses sequents with 0, 1, or many premises', () => {
    const s0 = parseSequent('⊢ p ∨ ¬p');
    expect(s0.ok).toBe(true);
    if (s0.ok) {
      expect(s0.premises).toHaveLength(0);
      expect(formatFormula(s0.conclusion)).toBe('p ∨ ¬p');
    }

    const s2 = parseSequent('p -> q, ~q |- ~p');
    expect(s2.ok).toBe(true);
    if (s2.ok) {
      expect(s2.premises).toHaveLength(2);
      expect(formatFormula(s2.conclusion)).toBe('¬p');
    }
  });

  it('returns clear errors on malformed formulas', () => {
    expect(parseFormula('').ok).toBe(false);
    expect(parseFormula('p ∧').ok).toBe(false);
    expect(parseFormula('(p ∧ q').ok).toBe(false);
    expect(parseFormula('p q').ok).toBe(false);
    expect(parseFormula('()').ok).toBe(false);
    expect(parseFormula('Foo ∧ p').ok).toBe(false);
    expect(parseFormula('(p ∧ q]').ok).toBe(false);
  });
});
