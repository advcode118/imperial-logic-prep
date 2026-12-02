import { Drill } from './types';

export const DRILLS: Drill[] = [
  // ===================== MODULE 1: Syntax, Binding & Translation =====================
  {
    id: 'm1-d1',
    moduleId: 'm1-syntax',
    kind: 'bracket',
    title: 'Full bracketing under exam conventions',
    prompt:
      'Assume all binary connectives are right-associative and use standard Imperial binding precedence (¬ > ∧ > ∨ > → > ↔). Add explicit brackets to show how the formula below is grouped.',
    sourceFormula: '¬a ∧ b ∨ c → d → e ↔ f',
    reference: '((((¬a ∧ b) ∨ c) → (d → e)) ↔ f)',
    allBinaryRightAssoc: true,
    hints: [
      'Bind tightly first: ¬ binds only to a, then ∧ binds (¬a ∧ b), then ∨ binds ((¬a ∧ b) ∨ c).',
      '→ is right-associative, so d → e groups together before joining with the left side, and ↔ is the weakest connective.',
    ],
    explanation:
      'Following ¬ > ∧ > ∨ > → > ↔ with right-associative →: first (¬a ∧ b), then ((¬a ∧ b) ∨ c), then (d → e), then (((¬a ∧ b) ∨ c) → (d → e)), and finally ↔ f at the top level.',
  },
  {
    id: 'm1-d2',
    moduleId: 'm1-syntax',
    kind: 'translate',
    title: 'Translate "only if" with negation',
    prompt:
      'Translate into propositional logic: "The release deploys only if the tests pass and the branch is not stale."',
    atomsLegend: [
      { atom: 'd', meaning: 'the release deploys' },
      { atom: 't', meaning: 'the tests pass' },
      { atom: 's', meaning: 'the branch is stale' },
    ],
    reference: 'd → (t ∧ ¬s)',
    hints: [
      '"A only if B" translates as A → B (B is necessary for A).',
      'Here A is d, and B is the conjunction "t and not s".',
    ],
    explanation:
      '"p only if q" always puts p on the left of →. So deploying (d) requires both tests passing (t) and the branch not being stale (¬s): d → (t ∧ ¬s).',
  },
  {
    id: 'm1-d3',
    moduleId: 'm1-syntax',
    kind: 'translate',
    title: 'Translate "unless" and "neither…nor"',
    prompt:
      'Translate into propositional logic: "The alarm stays silent unless the sensor triggers, and neither the window nor the door is open."',
    atomsLegend: [
      { atom: 'a', meaning: 'the alarm stays silent' },
      { atom: 't', meaning: 'the sensor triggers' },
      { atom: 'w', meaning: 'the window is open' },
      { atom: 'd', meaning: 'the door is open' },
    ],
    reference: '(¬t → a) ∧ ¬(w ∨ d)',
    hints: [
      '"a unless t" means "if not t, then a" (¬t → a, which is equivalent to a ∨ t).',
      '"neither w nor d" means ¬(w ∨ d) (equivalently ¬w ∧ ¬d).',
    ],
    explanation:
      '"a unless t" is ¬t → a (or a ∨ t), and "neither w nor d" is ¬(w ∨ d) (or ¬w ∧ ¬d). Any logically equivalent form passes.',
  },
  {
    id: 'm1-d4',
    moduleId: 'm1-syntax',
    kind: 'mc',
    title: 'Principal connective & valuation',
    prompt:
      'Consider φ = ¬(p → q) ∨ (r ∧ ¬p). What is its principal connective, and what is its truth value under v(p) = T, v(q) = T, v(r) = F?',
    options: [
      'Principal connective: ∨; value under v: F',
      'Principal connective: ∨; value under v: T',
      'Principal connective: ¬; value under v: F',
      'Principal connective: →; value under v: T',
    ],
    correctIndex: 0,
    hints: [
      'Both ¬(p → q) and (r ∧ ¬p) are joined by ∨ at the top level.',
      'Evaluate each side under p=T, q=T, r=F: p → q is T, so ¬(p → q) is F; r is F, so r ∧ ¬p is F.',
    ],
    explanation:
      'The outer connective joining the two bracketed subformulas is ∨. Under v, p → q = T so ¬(p → q) = F, and r ∧ ¬p = F ∧ F = F, giving F ∨ F = F.',
  },

  // ===================== MODULE 2: Truth Tables, Semantics & Validity =====================
  {
    id: 'm2-d1',
    moduleId: 'm2-semantics',
    kind: 'truthtable',
    title: 'Truth table & classification: Modus Tollens tautology',
    prompt:
      'Complete the truth table for ((p → q) ∧ ¬q) → ¬p (toggle sub-formula columns if helpful) and classify the formula.',
    formulas: ['((p → q) ∧ ¬q) → ¬p'],
    includeSubformulas: false,
    classifyTarget: 'valid',
    hints: [
      'First check when the antecedent (p → q) ∧ ¬q is T: that only happens when q is F and p is F.',
      'In that row (p=F, q=F), the consequent ¬p is T, so the implication is T in every row.',
    ],
    explanation:
      'Every row evaluates to T, so ((p → q) ∧ ¬q) → ¬p is valid (a tautology). By Theorem 1.12, this confirms p → q, ¬q ⊨ ¬p.',
  },
  {
    id: 'm2-d2',
    moduleId: 'm2-semantics',
    kind: 'truthtable',
    title: 'Truth table & classification: contingent formula',
    prompt:
      'Complete the truth table for (p ∨ q) → (p ∧ ¬q) and classify whether it is valid, satisfiable (not valid), or a contradiction.',
    formulas: ['(p ∨ q) → (p ∧ ¬q)'],
    includeSubformulas: false,
    classifyTarget: 'satisfiable',
    hints: [
      'When p=F and q=F, the antecedent p ∨ q is F, so the whole implication is vacuously T.',
      'When p=T and q=T, p ∨ q is T while p ∧ ¬q is F, making the implication F.',
    ],
    explanation:
      'The column reads F, T, F, T (from T,T down to F,F). Because it has at least one T and at least one F, it is satisfiable but not valid.',
  },
  {
    id: 'm2-d3',
    moduleId: 'm2-semantics',
    kind: 'countermodel',
    title: 'Construct a falsifying countermodel',
    prompt:
      'Show that the argument p → (q ∨ r), r ⊨ q is INVALID by choosing a valuation that makes every premise T and the conclusion F.',
    premises: ['p → (q ∨ r)', 'r'],
    conclusion: 'q',
    referenceValuation: { p: true, q: false, r: true },
    hints: [
      'To falsify the conclusion q, you MUST set q = F. To satisfy the second premise r, you MUST set r = T.',
      'With r = T, q ∨ r is already T, so p → (q ∨ r) is T regardless of p!',
    ],
    explanation:
      'Setting q = F and r = T (with either p = T or p = F) makes both premises true while the conclusion q is false.',
  },
  {
    id: 'm2-d4',
    moduleId: 'm2-semantics',
    kind: 'translate',
    title: 'Express disjunction using the Sheffer stroke (↑)',
    prompt:
      'Write a formula logically equivalent to p ∨ q using ONLY the Sheffer stroke ↑ (NAND) and the atoms p, q.',
    reference: '(p ↑ p) ↑ (q ↑ q)',
    allowNand: true,
    hints: [
      'Recall that p ↑ p is equivalent to ¬p, and a ↑ b is equivalent to ¬(a ∧ b).',
      'By De Morgan, p ∨ q ≡ ¬(¬p ∧ ¬q). Replace each ¬x with x ↑ x and outer ¬(· ∧ ·) with ↑.',
    ],
    explanation:
      'Since p ↑ p ≡ ¬p and a ↑ b ≡ ¬(a ∧ b), (p ↑ p) ↑ (q ↑ q) ≡ ¬(¬p ∧ ¬q) ≡ p ∨ q.',
  },

  // ===================== MODULE 3: Direct Arguments, Equivalences & Normal Forms =====================
  {
    id: 'm3-d1',
    moduleId: 'm3-equivalences',
    kind: 'mc',
    title: 'Direct semantic argument without a truth table',
    prompt:
      'Which direct argument validly proves p ∨ (q ∧ r), ¬p ⊨ r?',
    options: [
      'Assume v(p ∨ (q ∧ r)) = T and v(¬p) = T. From v(¬p) = T we get v(p) = F. Since p ∨ (q ∧ r) is T and p is F, v(q ∧ r) = T, hence v(r) = T.',
      'Set v(p) = F, v(q) = T, v(r) = T. Both premises are T and r is T, so the argument is valid.',
      'Assume v(r) = T. Then q ∧ r is T, so p ∨ (q ∧ r) is T, hence the argument is valid.',
      'Because ¬p appears as a premise, the premises are contradictory and entail any formula.',
    ],
    correctIndex: 0,
    hints: [
      'A single satisfying valuation never proves validity — you must argue for an ARBITRARY valuation making all premises true.',
      'Start by assuming all premises are T under an arbitrary valuation v, then deduce v(r) = T.',
    ],
    explanation:
      'Option A considers an arbitrary valuation satisfying every premise and deduces v(r) = T step by step. Option B only checks one row; Option C reasons backwards from the conclusion.',
  },
  {
    id: 'm3-d2',
    moduleId: 'm3-equivalences',
    kind: 'equivalence',
    title: 'Rewrite into simplified CNF',
    prompt:
      'Use equivalence laws to rewrite (p → q) ∧ ¬(q ∧ ¬r) into a simplified Conjunctive Normal Form (CNF).',
    sourceFormula: '(p → q) ∧ ¬(q ∧ ¬r)',
    targetForm: 'cnf',
    reference: '(¬p ∨ q) ∧ (¬q ∨ r)',
    stepsExplanation: [
      '(p → q) ∧ ¬(q ∧ ¬r)  [original]',
      '≡ (¬p ∨ q) ∧ ¬(q ∧ ¬r)  [Implication: φ → ψ ≡ ¬φ ∨ ψ]',
      '≡ (¬p ∨ q) ∧ (¬q ∨ ¬¬r)  [De Morgan: ¬(φ ∧ ψ) ≡ ¬φ ∨ ¬ψ]',
      '≡ (¬p ∨ q) ∧ (¬q ∨ r)  [Double Negation: ¬¬φ ≡ φ]',
    ],
    hints: [
      'Replace p → q using Implication (¬p ∨ q).',
      'Push ¬ into ¬(q ∧ ¬r) using De Morgan, then cancel ¬¬r with Double Negation.',
    ],
    explanation:
      'Eliminating → gives (¬p ∨ q) and applying De Morgan + Double Negation to the right conjunct gives (¬q ∨ r), which is already a simplified two-clause CNF.',
  },
  {
    id: 'm3-d3',
    moduleId: 'm3-equivalences',
    kind: 'equivalence',
    title: 'Rewrite into simplified DNF',
    prompt:
      'Use equivalence laws to rewrite ¬(p ∨ ¬q) ∨ (p ∧ ¬r) into Disjunctive Normal Form (DNF).',
    sourceFormula: '¬(p ∨ ¬q) ∨ (p ∧ ¬r)',
    targetForm: 'dnf',
    reference: '(¬p ∧ q) ∨ (p ∧ ¬r)',
    stepsExplanation: [
      '¬(p ∨ ¬q) ∨ (p ∧ ¬r)  [original]',
      '≡ (¬p ∧ ¬¬q) ∨ (p ∧ ¬r)  [De Morgan: ¬(φ ∨ ψ) ≡ ¬φ ∧ ¬ψ]',
      '≡ (¬p ∧ q) ∨ (p ∧ ¬r)  [Double Negation: ¬¬φ ≡ φ]',
    ],
    hints: [
      'The right disjunct (p ∧ ¬r) is already a conjunction of literals.',
      'Apply De Morgan to ¬(p ∨ ¬q), then simplify ¬¬q.',
    ],
    explanation:
      'Pushing the negation through ∨ flips it to ∧, yielding (¬p ∧ q) ∨ (p ∧ ¬r) — a disjunction of two literal conjunctions.',
  },

  // ===================== MODULE 4: Natural Deduction I (Primitive Rules & Boxes) =====================
  {
    id: 'm4-d1',
    moduleId: 'm4-nd-core',
    kind: 'justify',
    title: 'Fill missing justifications: De Morgan (¬(p ∨ q) ⊢ ¬p ∧ ¬q)',
    prompt:
      'Complete the missing rule citations in this primitive-rule Fitch proof of ¬(p ∨ q) ⊢ ¬p ∧ ¬q.',
    sequent: { premises: ['¬(p ∨ q)'], conclusion: '¬p ∧ ¬q' },
    lines: [
      { depth: 0, formula: '¬(p ∨ q)', justification: 'premise' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'p ∨ q', justification: '', editable: true },
      { depth: 1, formula: '⊥', justification: '', editable: true },
      { depth: 0, formula: '¬p', justification: '', editable: true },
      { depth: 1, formula: 'q', justification: 'asm' },
      { depth: 1, formula: 'p ∨ q', justification: '', editable: true },
      { depth: 1, formula: '⊥', justification: '', editable: true },
      { depth: 0, formula: '¬q', justification: '', editable: true },
      { depth: 0, formula: '¬p ∧ ¬q', justification: '', editable: true },
    ],
    referenceProof: [
      { depth: 0, formula: '¬(p ∨ q)', justification: 'premise' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'p ∨ q', justification: '∨I(2)' },
      { depth: 1, formula: '⊥', justification: '¬E(3, 1)' },
      { depth: 0, formula: '¬p', justification: '¬I(2–4)' },
      { depth: 1, formula: 'q', justification: 'asm' },
      { depth: 1, formula: 'p ∨ q', justification: '∨I(6)' },
      { depth: 1, formula: '⊥', justification: '¬E(7, 1)' },
      { depth: 0, formula: '¬q', justification: '¬I(6–8)' },
      { depth: 0, formula: '¬p ∧ ¬q', justification: '∧I(5, 9)' },
    ],
    hints: [
      'Lines 3 and 7 build p ∨ q from a single disjunct using ∨I.',
      'Lines 4 and 8 contradict line 1 using ¬E (or ⊥I), and lines 5 and 9 close their boxes with ¬I.',
    ],
    explanation:
      'Each box assumes one disjunct, introduces p ∨ q via ∨I, contradicts premise 1 via ¬E, and closes with ¬I. Finally ∧I(5, 9) combines ¬p and ¬q.',
  },
  {
    id: 'm4-d2',
    moduleId: 'm4-nd-core',
    kind: 'spot-bug',
    title: 'Spot the closed-box scoping bug',
    prompt:
      'The attempted proof of p ∨ q, p → r ⊢ r below is invalid (indeed the sequent itself is not valid when p=F, q=T, r=F). Identify the illegal line and why it breaks Fitch rules.',
    sequent: { premises: ['p ∨ q', 'p → r'], conclusion: 'r' },
    lines: [
      { depth: 0, formula: 'p ∨ q', justification: 'premise' },
      { depth: 0, formula: 'p → r', justification: 'premise' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'r', justification: '→E(2, 3)' },
      { depth: 1, formula: 'q', justification: 'asm' },
      { depth: 1, formula: 'r', justification: '✓(4)' },
      { depth: 0, formula: 'r', justification: '∨E(1, 3–4, 5–6)' },
    ],
    bugLine: 6,
    options: [
      'Line 4 is inside box 3–4, which closed before line 5 — nothing inside a closed box can be cited in the second ∨E branch.',
      'Line 4 cannot cite premise 2 from inside an assumption box.',
      'Line 5 cannot start a new box at depth 1 immediately after line 4.',
      'Line 7 uses ∨E in the wrong argument order.',
    ],
    correctIndex: 0,
    hints: [
      'Check which boxes are open when line 6 is written.',
      'Box 3–4 (assuming p) closed when box 5–6 (assuming q) opened — they are separate cases!',
    ],
    explanation:
      'Line 6 tries to tick-copy line 4 (r) across sibling boxes. Box 3–4 closed at line 4, so line 4 is out of scope inside box 5–6. In fact, p=F, q=T, r=F is a countermodel.',
  },
  {
    id: 'm4-d3',
    moduleId: 'm4-nd-core',
    kind: 'proof',
    title: 'Fitch proof: ¬(p ∧ q) ⊢ p → ¬q',
    prompt:
      'Prove ¬(p ∧ q) ⊢ p → ¬q using primitive rules (nested boxes: →I wrapping ¬I).',
    sequent: { premises: ['¬(p ∧ q)'], conclusion: 'p → ¬q' },
    primitiveOnly: true,
    referenceProof: [
      { depth: 0, formula: '¬(p ∧ q)', justification: 'premise' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 2, formula: 'q', justification: 'asm' },
      { depth: 2, formula: 'p ∧ q', justification: '∧I(2, 3)' },
      { depth: 2, formula: '⊥', justification: '¬E(4, 1)' },
      { depth: 1, formula: '¬q', justification: '¬I(3–5)' },
      { depth: 0, formula: 'p → ¬q', justification: '→I(2–6)' },
    ],
    hints: [
      'The goal is an implication p → ¬q, so open a depth-1 box assuming p (line 2).',
      'Inside that box your subgoal is ¬q, so open a depth-2 box assuming q, build p ∧ q with ∧I, contradict line 1, close with ¬I, then close the outer box with →I.',
    ],
    explanation:
      'Nested boxes match the shape of the goal: outer box for →I (assuming p), inner box for ¬I (assuming q to reach ⊥ against ¬(p ∧ q)).',
  },
  {
    id: 'm4-d4',
    moduleId: 'm4-nd-core',
    kind: 'proof',
    title: 'Fitch proof with ∨E inside ¬I',
    prompt:
      'Prove p → (q ∨ r), ¬q, ¬r ⊢ ¬p using primitive rules (combine →E, ∨E, and ¬I).',
    sequent: { premises: ['p → (q ∨ r)', '¬q', '¬r'], conclusion: '¬p' },
    primitiveOnly: true,
    referenceProof: [
      { depth: 0, formula: 'p → (q ∨ r)', justification: 'premise' },
      { depth: 0, formula: '¬q', justification: 'premise' },
      { depth: 0, formula: '¬r', justification: 'premise' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'q ∨ r', justification: '→E(1, 4)' },
      { depth: 2, formula: 'q', justification: 'asm' },
      { depth: 2, formula: '⊥', justification: '¬E(6, 2)' },
      { depth: 2, formula: 'r', justification: 'asm' },
      { depth: 2, formula: '⊥', justification: '¬E(8, 3)' },
      { depth: 1, formula: '⊥', justification: '∨E(5, 6–7, 8–9)' },
      { depth: 0, formula: '¬p', justification: '¬I(4–10)' },
    ],
    hints: [
      'Goal is ¬p: open a depth-1 box assuming p, then apply →E(1, 4) to get q ∨ r.',
      'Use ∨E on q ∨ r with two depth-2 boxes (assuming q, then assuming r), each deriving ⊥ against premises 2 and 3.',
    ],
    explanation:
      'Assuming p yields q ∨ r. Both disjuncts immediately contradict ¬q and ¬r in side-by-side boxes, giving ⊥ by ∨E and finally ¬p by ¬I.',
  },

  // ===================== MODULE 5: Natural Deduction II (Derived Rules & Strategy) =====================
  {
    id: 'm5-d1',
    moduleId: 'm5-nd-derived',
    kind: 'proof',
    title: 'Biconditional contraposition: p ↔ q ⊢ ¬p ↔ ¬q',
    prompt:
      'Prove p ↔ q ⊢ ¬p ↔ ¬q using ↔E, ¬I, →I, and ↔I.',
    sequent: { premises: ['p ↔ q'], conclusion: '¬p ↔ ¬q' },
    referenceProof: [
      { depth: 0, formula: 'p ↔ q', justification: 'premise' },
      { depth: 1, formula: '¬p', justification: 'asm' },
      { depth: 2, formula: 'q', justification: 'asm' },
      { depth: 2, formula: 'p', justification: '↔E(1, 3)' },
      { depth: 2, formula: '⊥', justification: '¬E(4, 2)' },
      { depth: 1, formula: '¬q', justification: '¬I(3–5)' },
      { depth: 0, formula: '¬p → ¬q', justification: '→I(2–6)' },
      { depth: 1, formula: '¬q', justification: 'asm' },
      { depth: 2, formula: 'p', justification: 'asm' },
      { depth: 2, formula: 'q', justification: '↔E(1, 9)' },
      { depth: 2, formula: '⊥', justification: '¬E(10, 8)' },
      { depth: 1, formula: '¬p', justification: '¬I(9–11)' },
      { depth: 0, formula: '¬q → ¬p', justification: '→I(8–12)' },
      { depth: 0, formula: '¬p ↔ ¬q', justification: '↔I(7, 13)' },
    ],
    hints: [
      'To build ¬p ↔ ¬q with ↔I, first prove ¬p → ¬q, then symmetrically prove ¬q → ¬p.',
      'To prove ¬p → ¬q: assume ¬p, then inside assume q, derive p via ↔E(1, 3), get ⊥, close with ¬I then →I.',
    ],
    explanation:
      '↔I decomposes the goal into two symmetric implications, each proved cleanly by combining ↔E with ¬I.',
  },
  {
    id: 'm5-d2',
    moduleId: 'm5-nd-derived',
    kind: 'proof',
    title: 'Chained Modus Tollens (MT)',
    prompt:
      'Prove p → q, q → r, ¬r ⊢ ¬p cleanly using the derived rule MT (no boxes needed!).',
    sequent: { premises: ['p → q', 'q → r', '¬r'], conclusion: '¬p' },
    referenceProof: [
      { depth: 0, formula: 'p → q', justification: 'premise' },
      { depth: 0, formula: 'q → r', justification: 'premise' },
      { depth: 0, formula: '¬r', justification: 'premise' },
      { depth: 0, formula: '¬q', justification: 'MT(2, 3)' },
      { depth: 0, formula: '¬p', justification: 'MT(1, 4)' },
    ],
    hints: [
      'Apply MT to lines 2 (q → r) and 3 (¬r) to derive ¬q.',
      'Apply MT a second time to line 1 (p → q) and your new ¬q line.',
    ],
    explanation:
      'Two applications of Modus Tollens replace two nested ¬I boxes, cutting the proof down to just 5 lines.',
  },
  {
    id: 'm5-d3',
    moduleId: 'm5-nd-derived',
    kind: 'proof',
    title: 'Classical strategy: LEM or PC on ¬p → q ⊢ p ∨ q',
    prompt:
      'Prove ¬p → q ⊢ p ∨ q. Use Lemma (p ∨ ¬p) with ∨E, or use Proof by Contradiction (PC).',
    sequent: { premises: ['¬p → q'], conclusion: 'p ∨ q' },
    referenceProof: [
      { depth: 0, formula: '¬p → q', justification: 'premise' },
      { depth: 0, formula: 'p ∨ ¬p', justification: 'Lemma' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'p ∨ q', justification: '∨I(3)' },
      { depth: 1, formula: '¬p', justification: 'asm' },
      { depth: 1, formula: 'q', justification: '→E(1, 5)' },
      { depth: 1, formula: 'p ∨ q', justification: '∨I(6)' },
      { depth: 0, formula: 'p ∨ q', justification: '∨E(2, 3–4, 5–7)' },
    ],
    hints: [
      'Trying to build p ∨ q directly gets stuck because we have neither p nor q. Introduce p ∨ ¬p with Lemma!',
      'Split cases on p ∨ ¬p via ∨E: from p use ∨I; from ¬p use →E with premise 1 to get q, then ∨I.',
    ],
    explanation:
      'Quoting Lemma (p ∨ ¬p) turns a classical disjunction goal into two effortless cases via ∨E.',
  },
];

export function getDrillsForModule(moduleId: string): Drill[] {
  return DRILLS.filter((d) => d.moduleId === moduleId);
}

export function getDrillById(moduleId: string, drillId: string): Drill | undefined {
  return DRILLS.find((d) => d.moduleId === moduleId && d.id === drillId);
}
