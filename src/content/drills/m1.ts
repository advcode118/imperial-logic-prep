import { Drill } from '../types';

const M = 'm1-syntax';

export const M1_DRILLS: Drill[] = [
  {
    id: 'm1-d1',
    moduleId: M,
    kind: 'bracket',
    title: 'Full bracketing under the exam convention',
    prompt:
      'Exam convention: standard binding (¬ > ∧ > ∨ > → > ↔) and ALL binary connectives right-associative. Fully bracket the formula.',
    sourceFormula: '¬a ∧ b ∨ c → d → e ↔ f',
    reference: '((((¬a ∧ b) ∨ c) → (d → e)) ↔ f)',
    allBinaryRightAssoc: true,
    hints: [
      'Bind tightest first: ¬a, then (¬a ∧ b), then ((¬a ∧ b) ∨ c).',
      '→ is right-associative, so d → e groups first; ↔ is weakest and goes last.',
    ],
    explanation:
      'Build up: (¬a ∧ b), then ((¬a ∧ b) ∨ c), then (d → e); the → joins those two, and ↔ f is the principal connective.',
  },
  {
    id: 'm1-bracket-std',
    moduleId: M,
    kind: 'bracket',
    title: 'Bracket with standard precedence',
    prompt: 'Using standard binding (¬ > ∧ > ∨ > → > ↔), fully bracket the formula. Every binary connective gets its own pair of brackets.',
    sourceFormula: 'p ∨ q ∧ ¬r → s ↔ ¬t',
    reference: '(((p ∨ (q ∧ ¬r)) → s) ↔ ¬t)',
    hints: ['∧ binds tighter than ∨: q ∧ ¬r groups first.', 'Then ∨, then →, and ↔ last.'],
    explanation: '∧ before ∨ before → before ↔. ¬ attaches to the single atom after it, so ¬t stays unbracketed.',
  },
  {
    id: 'm1-formation',
    moduleId: M,
    kind: 'mc',
    title: 'Formation tree of ¬(p → q) ∨ ¬¬r',
    prompt:
      'Draw the formation tree of ¬(p → q) ∨ ¬¬r (one node per connective or atom occurrence). How many nodes does it have, and what is the principal connective?',
    options: [
      '8 nodes; principal connective ∨',
      '7 nodes; principal connective ∨',
      '8 nodes; principal connective ¬',
      '6 nodes; principal connective →',
    ],
    correctIndex: 0,
    hints: ['The root is the last connective applied.', 'Count every ¬ separately: ¬¬r contributes three nodes.'],
    explanation:
      'Root ∨ has children ¬(p → q) and ¬¬r. Left: ¬ → → → p, q (4 nodes). Right: ¬ → ¬ → r (3 nodes). 1 + 4 + 3 = 8.',
  },
  {
    id: 'm1-d4',
    moduleId: M,
    kind: 'mc',
    title: 'Principal connective and a valuation',
    prompt: 'φ = ¬(p → q) ∨ (r ∧ ¬p). Give its principal connective and its value when p = T, q = T, r = F.',
    options: ['∨; value F', '∨; value T', '¬; value F', '→; value T'],
    correctIndex: 0,
    hints: ['The two bracketed parts are joined by ∨.', 'p → q = T, so ¬(p → q) = F; r = F, so r ∧ ¬p = F.'],
    explanation: 'Principal connective ∨. F ∨ F = F.',
  },
  {
    id: 'm1-d2',
    moduleId: M,
    kind: 'translate',
    title: 'Translate “only if”',
    prompt: 'Translate: “The release deploys only if the tests pass and the branch is not stale.”',
    atomsLegend: [
      { atom: 'd', meaning: 'the release deploys' },
      { atom: 't', meaning: 'the tests pass' },
      { atom: 's', meaning: 'the branch is stale' },
    ],
    reference: 'd → (t ∧ ¬s)',
    hints: ['“A only if B” is A → B: B is necessary for A.', 'Here B is “t and not s”.'],
    explanation: '“only if” keeps the order: d → (t ∧ ¬s). Any equivalent formula is accepted.',
  },
  {
    id: 'm1-necessary',
    moduleId: M,
    kind: 'translate',
    title: 'Necessary vs sufficient',
    prompt:
      'Translate: “Passing the exam is necessary for graduating, and revising is sufficient for passing the exam.”',
    atomsLegend: [
      { atom: 'p', meaning: 'you pass the exam' },
      { atom: 'g', meaning: 'you graduate' },
      { atom: 'r', meaning: 'you revise' },
    ],
    reference: '(g → p) ∧ (r → p)',
    hints: ['“A is necessary for B” means B → A.', '“A is sufficient for B” means A → B.'],
    explanation: 'Necessary goes on the right of the arrow, sufficient on the left: (g → p) ∧ (r → p).',
  },
  {
    id: 'm1-d3',
    moduleId: M,
    kind: 'translate',
    title: 'Translate “unless” and “neither…nor”',
    prompt:
      'Translate: “The alarm stays silent unless the sensor triggers, and neither the window nor the door is open.”',
    atomsLegend: [
      { atom: 'a', meaning: 'the alarm stays silent' },
      { atom: 't', meaning: 'the sensor triggers' },
      { atom: 'w', meaning: 'the window is open' },
      { atom: 'd', meaning: 'the door is open' },
    ],
    reference: '(¬t → a) ∧ ¬(w ∨ d)',
    hints: ['“a unless t” is ¬t → a (≡ a ∨ t).', '“neither w nor d” is ¬(w ∨ d) (≡ ¬w ∧ ¬d).'],
    explanation: '(¬t → a) ∧ ¬(w ∨ d). Writing a ∨ t or ¬w ∧ ¬d is equally correct.',
  },
  {
    id: 'm1-comma',
    moduleId: M,
    kind: 'translate',
    title: 'Comma grouping',
    prompt: 'Translate, respecting the comma: “Either the server is down or the cache is stale, and the user retries.”',
    atomsLegend: [
      { atom: 'd', meaning: 'the server is down' },
      { atom: 's', meaning: 'the cache is stale' },
      { atom: 'u', meaning: 'the user retries' },
    ],
    reference: '(d ∨ s) ∧ u',
    hints: ['The comma closes the “either … or …” group.', 'Without brackets, d ∨ s ∧ u would parse as d ∨ (s ∧ u).'],
    explanation: 'The comma groups the disjunction first: (d ∨ s) ∧ u. d ∨ (s ∧ u) is a different formula (try d = T, u = F).',
  },
];
