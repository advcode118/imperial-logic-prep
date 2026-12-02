import { describe, expect, it } from 'vitest';
import { ProofLine, ProofSequent, rulesUsed, verifyProof } from '../logic/fitch';
import { formulaEquals, getAtoms, hasExplicitBracketing, parseFormulaOrThrow } from '../logic/parser';
import {
  classify,
  countLeaves,
  entails,
  equivalent,
  evaluate,
  isCNF,
  isDNF,
  isFullNormalForm,
  usesOnlyNand,
} from '../logic/semantics';
import {
  collectStrings,
  DISCRETE_MATHS_PATTERNS,
  extractSequents,
  matchesBanned,
  ScannedSequent,
} from './contentScan';
import { DRILLS, getDrillsForModule } from './drills';
import { MODULES } from './modules';
import { PROVER_PRESETS } from './presets';
import { Drill, ExamPartDrill } from './types';

const allDrillsWithParts = (): Array<Drill | ExamPartDrill> =>
  DRILLS.flatMap((d): Array<Drill | ExamPartDrill> => (d.kind === 'exam' ? [d, ...d.parts.map((p) => p.drill)] : [d]));

/** Premise lines at depth 0 must be exactly the sequent's premises (as a multiset), last line its conclusion. */
function expectProvesExactly(lines: ProofLine[], sequent: ProofSequent, label: string) {
  const premiseLines = lines.filter((l) => l.justification.trim().toLowerCase() === 'premise');
  expect(premiseLines.every((l) => l.depth === 0), `${label}: premises at depth 0`).toBe(true);
  const got = premiseLines.map((l) => parseFormulaOrThrow(l.formula));
  const want = sequent.premises.map((p) => parseFormulaOrThrow(p));
  expect(got.length, `${label}: premise count`).toBe(want.length);
  for (const w of want) expect(got.some((g) => formulaEquals(g, w)), `${label}: premise ${w}`).toBe(true);
  const last = lines[lines.length - 1]!;
  expect(last.depth, `${label}: last line at depth 0`).toBe(0);
  expect(formulaEquals(parseFormulaOrThrow(last.formula), parseFormulaOrThrow(sequent.conclusion)), `${label}: conclusion`).toBe(true);
  // Soundness sanity check: the sequent is semantically valid.
  expect(entails(want, parseFormulaOrThrow(sequent.conclusion)).valid, `${label}: sequent valid`).toBe(true);
}

function expectVerifiedProof(lines: ProofLine[], sequent: ProofSequent, label: string, primitiveOnly?: boolean) {
  const res = verifyProof(lines, sequent, { primitiveOnly });
  expect(res.allLinesOk, `${label}: ${res.summary} ${res.lines.filter((l) => !l.ok).map((l) => `L${l.lineNumber}: ${l.message}`).join('; ')}`).toBe(true);
  expect(res.complete, `${label}: ${res.summary}`).toBe(true);
  expectProvesExactly(lines, sequent, label);
}

function parseStep(step: string) {
  const body = step.replace(/^≡\s*/, '').replace(/\s*\[[^\]]*\]\s*$/, '');
  return parseFormulaOrThrow(body);
}

describe('content inventory', () => {
  it('has 5 modules and 35–42 drills with unique ids, every module ≥ 6 drills', () => {
    expect(MODULES).toHaveLength(5);
    expect(DRILLS.length).toBeGreaterThanOrEqual(35);
    expect(DRILLS.length).toBeLessThanOrEqual(42);
    const ids = allDrillsWithParts().map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const mod of MODULES) expect(getDrillsForModule(mod.id).length).toBeGreaterThanOrEqual(6);
    for (const d of allDrillsWithParts()) expect(MODULES.some((m) => m.id === d.moduleId), d.id).toBe(true);
    expect(PROVER_PRESETS.length).toBeGreaterThanOrEqual(8);
  });

  it('each lesson is short: roughly 280–600 prose words', () => {
    for (const mod of MODULES) {
      const words = collectStrings(mod.sections).join(' ').split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;
      expect(words, mod.id).toBeGreaterThanOrEqual(280);
      expect(words, mod.id).toBeLessThanOrEqual(600);
    }
  });

  it('M5 has exactly two exam-style multi-part questions whose marks add up', () => {
    const exams = DRILLS.filter((d) => d.kind === 'exam');
    expect(exams).toHaveLength(2);
    for (const e of exams) {
      if (e.kind !== 'exam') continue;
      expect(e.moduleId).toBe('m5-nd-derived');
      expect(e.parts.length).toBeGreaterThanOrEqual(3);
      expect(e.parts.reduce((s, p) => s + p.marks, 0)).toBe(e.totalMarks);
      const kinds = new Set(e.parts.map((p) => p.drill.kind));
      expect(kinds.has('proof'), `${e.id} has an ND part`).toBe(true);
      expect(kinds.size).toBeGreaterThanOrEqual(3);
    }
  });

  it('M4 proof drills exercise every primitive rule; M5 every derived rule', () => {
    const justs = (mod: string) =>
      allDrillsWithParts()
        .filter((d) => d.moduleId === mod)
        .flatMap((d) => (d.kind === 'proof' || d.kind === 'justify' ? d.referenceProof : d.kind === 'spot-bug' ? d.lines : []))
        .map((l) => l.justification)
        .join(' ');
    const m4 = justs('m4-nd-core');
    for (const r of ['∧I', '∧E', '→I', '→E', '∨I', '∨E', '¬I', '¬E', '¬¬E', '⊥E', '⊤I', '✓']) expect(m4, r).toContain(r);
    const m5 = justs('m5-nd-derived');
    for (const r of ['¬¬I', 'MT', 'PC', '↔I', '↔E', 'Lemma']) expect(m5, r).toContain(r);
  });
});

describe('content machine-verification', () => {
  it('verifies every lesson Fitch example', () => {
    for (const mod of MODULES) {
      for (const sec of mod.sections) {
        for (const block of sec.blocks) {
          if (block.type !== 'fitch') continue;
          const res = verifyProof(block.lines);
          expect(res.allLinesOk, `${mod.id}: ${res.summary}`).toBe(true);
          expect(res.complete, `${mod.id}: ${res.summary}`).toBe(true);
        }
      }
    }
  });

  it.each(allDrillsWithParts().map((d) => [d.id, d] as const))('verifies reference answer of %s', (_id, drill) => {
    switch (drill.kind) {
      case 'mc':
        expect(drill.correctIndex).toBeGreaterThanOrEqual(0);
        expect(drill.correctIndex).toBeLessThan(drill.options.length);
        expect(new Set(drill.options).size).toBe(drill.options.length);
        break;
      case 'translate': {
        const ref = parseFormulaOrThrow(drill.reference);
        if (drill.atomsLegend) {
          const legend = drill.atomsLegend.map((a) => a.atom);
          for (const a of getAtoms(ref)) expect(legend, `${drill.id} atom ${a}`).toContain(a);
        }
        if (drill.allowNand) {
          expect(usesOnlyNand(ref), `${drill.id} uses only ↑`).toBe(true);
          expect(drill.equivalentTo, `${drill.id} needs equivalentTo`).toBeTruthy();
          expect(equivalent(ref, parseFormulaOrThrow(drill.equivalentTo!)).equivalent).toBe(true);
        }
        break;
      }
      case 'bracket': {
        const opts = { allBinaryRightAssoc: drill.allBinaryRightAssoc };
        expect(hasExplicitBracketing(drill.reference)).toBe(true);
        expect(formulaEquals(parseFormulaOrThrow(drill.sourceFormula, opts), parseFormulaOrThrow(drill.reference, opts))).toBe(true);
        break;
      }
      case 'truthtable': {
        if (drill.classifyTarget) expect(classify(parseFormulaOrThrow(drill.formulas[0]!))).toBe(drill.classifyTarget);
        break;
      }
      case 'countermodel': {
        const premises = drill.premises.map((p) => parseFormulaOrThrow(p));
        const conc = parseFormulaOrThrow(drill.conclusion);
        expect(entails(premises, conc).valid).toBe(false);
        expect(premises.every((p) => evaluate(p, drill.referenceValuation))).toBe(true);
        expect(evaluate(conc, drill.referenceValuation)).toBe(false);
        const atoms = new Set([...premises, conc].flatMap(getAtoms));
        expect(Object.keys(drill.referenceValuation).sort()).toEqual([...atoms].sort());
        break;
      }
      case 'equivalence': {
        const src = parseFormulaOrThrow(drill.sourceFormula);
        const ref = parseFormulaOrThrow(drill.reference);
        expect(equivalent(src, ref).equivalent).toBe(true);
        expect(drill.targetForm === 'cnf' ? isCNF(ref) : isDNF(ref)).toBe(true);
        if (drill.full) expect(isFullNormalForm(ref, drill.targetForm, getAtoms(src))).toBe(true);
        // Each step of the worked equivalence chain is checked by the semantic engine.
        const steps = drill.stepsExplanation.map(parseStep);
        expect(steps.length).toBeGreaterThanOrEqual(2);
        expect(formulaEquals(steps[0]!, src), `${drill.id}: chain starts at source`).toBe(true);
        expect(formulaEquals(steps[steps.length - 1]!, ref), `${drill.id}: chain ends at reference`).toBe(true);
        for (let i = 1; i < steps.length; i++) {
          expect(equivalent(steps[i - 1]!, steps[i]!).equivalent, `${drill.id}: step ${i}`).toBe(true);
        }
        break;
      }
      case 'proof':
        expectVerifiedProof(drill.referenceProof, drill.sequent, drill.id, drill.primitiveOnly);
        if (drill.initialLines) expect(verifyProof(drill.initialLines, drill.sequent).complete).toBe(false);
        break;
      case 'justify': {
        expectVerifiedProof(drill.referenceProof, drill.sequent, drill.id);
        expect(drill.lines.length).toBe(drill.referenceProof.length);
        drill.lines.forEach((line, i) => {
          const ref = drill.referenceProof[i]!;
          expect(line.depth, `${drill.id} line ${i + 1} depth`).toBe(ref.depth);
          expect(line.formula).toBe(ref.formula);
          if (!line.editable) expect(line.justification).toBe(ref.justification);
        });
        expect(drill.lines.some((l) => l.editable)).toBe(true);
        break;
      }
      case 'spot-bug': {
        const res = verifyProof(drill.lines, drill.sequent);
        expect(res.complete).toBe(false);
        const bug = res.lines[drill.bugLine - 1]!;
        expect(bug.ok, `${drill.id}: claimed bug line ${drill.bugLine} must be rejected`).toBe(false);
        expect(bug.message).toContain(drill.verifierMessageIncludes);
        for (let i = 0; i < drill.bugLine - 1; i++) expect(res.lines[i]?.ok, `${drill.id} line ${i + 1}`).toBe(true);
        expect(drill.options[drill.correctIndex]).toContain(`Line ${drill.bugLine}`);
        break;
      }
      case 'exam':
        expect(drill.parts.length).toBeGreaterThan(0);
        break;
    }
  });

  it('verifies every prover preset reference proof', () => {
    for (const preset of PROVER_PRESETS) expectVerifiedProof(preset.referenceProof, preset.sequent, preset.id);
  });
});

describe('banned content scan', () => {
  const content = { MODULES, DRILLS, PROVER_PRESETS };

  const structuredSequents = (): Array<[string, ScannedSequent]> => {
    const out: Array<[string, ScannedSequent]> = [];
    const add = (label: string, s: ProofSequent) =>
      out.push([label, { premises: s.premises.map((p) => parseFormulaOrThrow(p)), conclusion: parseFormulaOrThrow(s.conclusion) }]);
    for (const d of allDrillsWithParts()) {
      if (d.kind === 'proof' || d.kind === 'justify' || d.kind === 'spot-bug') add(d.id, d.sequent);
      if (d.kind === 'countermodel') add(d.id, { premises: d.premises, conclusion: d.conclusion });
      if (d.kind === 'equivalence') {
        add(d.id, { premises: [d.sourceFormula], conclusion: d.reference });
        add(d.id, { premises: [d.reference], conclusion: d.sourceFormula });
      }
    }
    for (const p of PROVER_PRESETS) add(p.id, p.sequent);
    for (const mod of MODULES)
      for (const sec of mod.sections)
        for (const block of sec.blocks)
          if (block.type === 'fitch') {
            const premises = block.lines.filter((l) => l.justification === 'premise').map((l) => l.formula);
            add(`${mod.id} lesson`, { premises, conclusion: block.lines[block.lines.length - 1]!.formula });
          }
    return out;
  };

  it('the scanner recognises banned sequents in free text, up to renaming and bracketing', () => {
    expect(extractSequents('Prove a → b ⊢ b → a now').some(matchesBanned)).toBe(true);
    expect(extractSequents('Show ¬q, (p → (q ∨ r)) ⊢ (p → r).').some(matchesBanned)).toBe(true);
    expect(extractSequents('Then x ∧ ¬y ⊣⊢ ¬(x → y) follows').some(matchesBanned)).toBe(true);
    expect(extractSequents('so ¬(φ → ψ) ⊢ φ').some(matchesBanned)).toBe(true);
    expect(extractSequents('Prove p → q, q → r ⊢ p → r').some(matchesBanned)).toBe(false);
  });

  it('no structured sequent (drills, presets, lesson proofs) is a banned PMT sequent', () => {
    for (const [label, s] of structuredSequents()) expect(matchesBanned(s), label).toBe(false);
  });

  it('no sequent written anywhere in content text is a banned PMT sequent', () => {
    const hits = collectStrings(content)
      .flatMap((text) => extractSequents(text).map((s) => [text, s] as const))
      .filter(([, s]) => matchesBanned(s))
      .map(([text]) => text);
    expect(hits).toEqual([]);
  });

  it('contains no Discrete Maths or First-Order Logic vocabulary', () => {
    const hits = collectStrings(content).filter((t) => DISCRETE_MATHS_PATTERNS.some((re) => re.test(t)));
    expect(hits).toEqual([]);
  });
});

describe('drill-specific grading constraints', () => {
  it('every reference proof uses the rules its drill requires', () => {
    for (const d of allDrillsWithParts()) {
      if (d.kind !== 'proof' || !d.requiredRules) continue;
      const used = rulesUsed(d.referenceProof);
      for (const r of d.requiredRules) expect(used.has(r), `${d.id} uses ${r}`).toBe(true);
    }
  });

  it('a valid proof that skips a required rule is detectable', () => {
    const pc = allDrillsWithParts().find((d) => d.id === 'm5-pc');
    expect(pc?.kind === 'proof' && pc.requiredRules).toEqual(['PC']);
    expect(rulesUsed([{ depth: 0, formula: 'p', justification: '¬¬E(1)' }]).has('PC')).toBe(false);
  });

  it('simplification references meet their literal budget, and an unsimplified CNF does not', () => {
    const budgeted = allDrillsWithParts().filter((d) => d.kind === 'equivalence' && d.maxLiterals !== undefined);
    expect(budgeted.length).toBeGreaterThan(0);
    for (const d of budgeted) {
      if (d.kind !== 'equivalence') continue;
      expect(countLeaves(parseFormulaOrThrow(d.reference)), d.id).toBeLessThanOrEqual(d.maxLiterals!);
    }
    expect(countLeaves(parseFormulaOrThrow('(p ∨ ¬q) ∧ (p ∨ q)'))).toBeGreaterThan(1);
  });

  it('Phase 1 drill ids are not reused for different exercises', () => {
    // Phase 1 m3-d1 was a different exercise; reusing the id would carry over stale progress.
    expect(DRILLS.some((d) => d.id === 'm3-d1')).toBe(false);
  });
});
