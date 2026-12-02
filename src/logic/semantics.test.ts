import { describe, expect, it } from 'vitest';
import { parseFormulaOrThrow } from './parser';
import {
  classify,
  entails,
  equivalent,
  evaluate,
  fullCNF,
  fullDNF,
  isCNF,
  isContradiction,
  isDNF,
  isSatisfiable,
  isValid,
  truthTable,
} from './semantics';

describe('semantics', () => {
  it('evaluates connectives including Sheffer stroke ↑', () => {
    const f = parseFormulaOrThrow('(p ↑ q) ↑ (p ↑ q)');
    expect(evaluate(f, { p: true, q: true })).toBe(true);
    expect(evaluate(f, { p: true, q: false })).toBe(false);
    expect(evaluate(f, { p: false, q: true })).toBe(false);
    expect(evaluate(f, { p: false, q: false })).toBe(false);

    // NAND encodes negation and conjunction
    expect(equivalent(parseFormulaOrThrow('p ↑ p'), parseFormulaOrThrow('¬p')).equivalent).toBe(true);
    expect(equivalent(f, parseFormulaOrThrow('p ∧ q')).equivalent).toBe(true);
  });

  it('orders truth table rows from all-true to all-false (Imperial convention)', () => {
    const tt = truthTable([parseFormulaOrThrow('p → q')]);
    expect(tt.atoms).toEqual(['p', 'q']);
    expect(tt.rows.map((r) => [r.valuation['p'], r.valuation['q'], r.values[2]])).toEqual([
      [true, true, true],
      [true, false, false],
      [false, true, true],
      [false, false, true],
    ]);
  });

  it('classifies valid, satisfiable (not valid), and contradiction', () => {
    const taut = parseFormulaOrThrow('(p → q) ∨ (q → p)');
    const sat = parseFormulaOrThrow('p → q');
    const contra = parseFormulaOrThrow('p ∧ ¬p');

    expect(classify(taut)).toBe('valid');
    expect(isValid(taut)).toBe(true);
    expect(isSatisfiable(taut)).toBe(true);

    expect(classify(sat)).toBe('satisfiable');
    expect(isValid(sat)).toBe(false);
    expect(isSatisfiable(sat)).toBe(true);
    expect(isContradiction(sat)).toBe(false);

    expect(classify(contra)).toBe('contradiction');
    expect(isContradiction(contra)).toBe(true);
    expect(isSatisfiable(contra)).toBe(false);
  });

  it('checks semantic entailment and finds countermodels', () => {
    const validArg = entails(
      [parseFormulaOrThrow('p → q'), parseFormulaOrThrow('¬q')],
      parseFormulaOrThrow('¬p'),
    );
    expect(validArg.valid).toBe(true);
    expect(validArg.countermodels).toHaveLength(0);

    const invalidArg = entails(
      [parseFormulaOrThrow('p → q'), parseFormulaOrThrow('q')],
      parseFormulaOrThrow('p'),
    );
    expect(invalidArg.valid).toBe(false);
    expect(invalidArg.countermodels).toEqual([{ p: false, q: true }]);
  });

  it('computes equivalent full DNF and full CNF and validates CNF/DNF shape', () => {
    const f = parseFormulaOrThrow('(p → q) ∧ (r ∨ ¬p)');
    const dnf = fullDNF(f);
    const cnf = fullCNF(f);

    expect(isDNF(dnf)).toBe(true);
    expect(isCNF(cnf)).toBe(true);
    expect(equivalent(f, dnf).equivalent).toBe(true);
    expect(equivalent(f, cnf).equivalent).toBe(true);

    expect(isDNF(parseFormulaOrThrow('p ∧ (q ∨ r)'))).toBe(false);
    expect(isCNF(parseFormulaOrThrow('p ∧ (q ∨ r)'))).toBe(true);
    expect(isDNF(parseFormulaOrThrow('(p ∧ ¬q) ∨ r'))).toBe(true);
    expect(isCNF(parseFormulaOrThrow('(p ∧ ¬q) ∨ r'))).toBe(false);
    expect(isCNF(parseFormulaOrThrow('¬(p ∨ q)'))).toBe(false);
    expect(isDNF(parseFormulaOrThrow('p → q'))).toBe(false);
  });

  it('handles tautologies and contradictions in fullDNF/fullCNF', () => {
    expect(equivalent(fullDNF(parseFormulaOrThrow('p ∧ ¬p')), parseFormulaOrThrow('⊥')).equivalent).toBe(true);
    expect(equivalent(fullCNF(parseFormulaOrThrow('p ∨ ¬p')), parseFormulaOrThrow('⊤')).equivalent).toBe(true);
  });
});
