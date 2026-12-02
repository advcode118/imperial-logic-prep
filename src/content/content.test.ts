import { describe, expect, it } from 'vitest';
import { verifyProof } from '../logic/fitch';
import {
  formulaEquals,
  hasExplicitBracketing,
  parseFormulaOrThrow,
} from '../logic/parser';
import {
  classify,
  entails,
  equivalent,
  evaluate,
  isCNF,
  isDNF,
} from '../logic/semantics';
import { DRILLS, getDrillsForModule } from './drills';
import { MODULES } from './modules';
import { PROVER_PRESETS } from './presets';

describe('content machine-verification', () => {
  it('has 5 modules, each with at least 3 original drills, and 8+ prover presets', () => {
    expect(MODULES).toHaveLength(5);
    for (const mod of MODULES) {
      const modDrills = getDrillsForModule(mod.id);
      expect(modDrills.length).toBeGreaterThanOrEqual(3);
    }
    expect(DRILLS.length).toBeGreaterThanOrEqual(15);
    expect(PROVER_PRESETS.length).toBeGreaterThanOrEqual(8);
  });

  it('verifies every lesson Fitch example with the Fitch verifier', () => {
    for (const mod of MODULES) {
      for (const sec of mod.sections) {
        for (const block of sec.blocks) {
          if (block.type === 'fitch') {
            const res = verifyProof(block.lines);
            expect(res.allLinesOk, `Lesson example in ${mod.id}: ${res.summary}`).toBe(true);
            expect(res.complete, `Lesson example complete in ${mod.id}: ${res.summary}`).toBe(true);
          }
        }
      }
    }
  });

  it('machine-verifies every drill reference answer', () => {
    for (const drill of DRILLS) {
      switch (drill.kind) {
        case 'mc':
          expect(drill.correctIndex).toBeGreaterThanOrEqual(0);
          expect(drill.correctIndex).toBeLessThan(drill.options.length);
          break;

        case 'translate': {
          const ref = parseFormulaOrThrow(drill.reference);
          expect(ref).toBeTruthy();
          if (drill.id === 'm2-d4') {
            // Sheffer stroke disjunction equivalence check
            expect(equivalent(ref, parseFormulaOrThrow('p ∨ q')).equivalent).toBe(true);
          }
          break;
        }

        case 'bracket': {
          const opts = { allBinaryRightAssoc: drill.allBinaryRightAssoc };
          const src = parseFormulaOrThrow(drill.sourceFormula, opts);
          const ref = parseFormulaOrThrow(drill.reference, opts);
          expect(hasExplicitBracketing(drill.reference)).toBe(true);
          expect(formulaEquals(src, ref)).toBe(true);
          break;
        }

        case 'truthtable': {
          const parsed = drill.formulas.map((f) => parseFormulaOrThrow(f));
          if (drill.classifyTarget) {
            expect(classify(parsed[0]!)).toBe(drill.classifyTarget);
          }
          break;
        }

        case 'countermodel': {
          const premises = drill.premises.map((p) => parseFormulaOrThrow(p));
          const conc = parseFormulaOrThrow(drill.conclusion);
          expect(entails(premises, conc).valid).toBe(false);
          expect(premises.every((p) => evaluate(p, drill.referenceValuation))).toBe(true);
          expect(evaluate(conc, drill.referenceValuation)).toBe(false);
          break;
        }

        case 'equivalence': {
          const src = parseFormulaOrThrow(drill.sourceFormula);
          const ref = parseFormulaOrThrow(drill.reference);
          expect(equivalent(src, ref).equivalent).toBe(true);
          if (drill.targetForm === 'cnf') expect(isCNF(ref)).toBe(true);
          if (drill.targetForm === 'dnf') expect(isDNF(ref)).toBe(true);
          break;
        }

        case 'proof': {
          const res = verifyProof(drill.referenceProof, drill.sequent, {
            primitiveOnly: drill.primitiveOnly,
          });
          expect(res.allLinesOk, `Proof drill ${drill.id}: ${res.summary}`).toBe(true);
          expect(res.complete, `Proof drill ${drill.id}: ${res.summary}`).toBe(true);
          break;
        }

        case 'justify': {
          const res = verifyProof(drill.referenceProof, drill.sequent);
          expect(res.allLinesOk, `Justify drill ${drill.id}: ${res.summary}`).toBe(true);
          expect(res.complete, `Justify drill ${drill.id}: ${res.summary}`).toBe(true);
          expect(drill.lines.length).toBe(drill.referenceProof.length);
          break;
        }

        case 'spot-bug': {
          const res = verifyProof(drill.lines, drill.sequent);
          expect(res.allLinesOk).toBe(false);
          expect(res.lines[drill.bugLine - 1]?.ok).toBe(false);
          // All lines strictly before bugLine should be ok
          for (let i = 0; i < drill.bugLine - 1; i++) {
            expect(res.lines[i]?.ok, `Line ${i + 1} in ${drill.id}`).toBe(true);
          }
          break;
        }
      }
    }
  });

  it('machine-verifies every prover sandbox preset reference proof', () => {
    for (const preset of PROVER_PRESETS) {
      const res = verifyProof(preset.referenceProof, preset.sequent);
      expect(res.allLinesOk, `Preset ${preset.id}: ${res.summary}`).toBe(true);
      expect(res.complete, `Preset ${preset.id}: ${res.summary}`).toBe(true);
    }
  });

  it('contains none of the Exercise 3 PMT banned sequents', () => {
    const serialized = JSON.stringify({ MODULES, DRILLS, PROVER_PRESETS });
    const bannedPatterns = [
      'p → q ⊢ q → p',
      'p ↔ ¬q ⊢ ¬(p ↔ q)',
      'p → (q ∨ r), ¬q ⊢ p → r',
      '¬(φ → ψ) ⊢ φ',
      '¬(p → q) ⊢ p',
      '¬(p → q) ⊣⊢ p ∧ ¬q',
      '¬(p → q) ⊢ ¬q',
    ];
    for (const banned of bannedPatterns) {
      expect(serialized).not.toContain(banned);
    }
  });
});
