import { ModuleDef } from './types';

export const MODULES: ModuleDef[] = [
  {
    id: 'm1-syntax',
    number: 1,
    title: 'Syntax, Binding & Translation',
    shortTitle: 'Syntax & Translation',
    tagline: 'Precedence, full bracketing, formation trees, and the English-to-PL traps.',
    estimatedMinutes: 6,
    objectives: [
      'Fully bracket any formula under standard and exam conventions',
      'Find the principal connective and draw the formation tree',
      'Translate “only if”, “unless”, necessary/sufficient, and commas without flipping arrows',
    ],
    sections: [
      {
        heading: 'Binding order',
        blocks: [
          {
            type: 'p',
            text: 'Formulas are built from atoms (p, q, r, …), the constants ⊤ and ⊥, and connectives. Brackets are dropped using a fixed binding order — tightest first:',
          },
          {
            type: 'table',
            table: {
              caption: 'Binding precedence (strongest → weakest)',
              headers: ['Rank', 'Symbol', 'Name', 'Type in the prover', 'Grouping'],
              rows: [
                ['1', '¬', 'negation', '~  !', 'prefix'],
                ['2', '∧', 'conjunction', '&', 'left'],
                ['3', '∨', 'disjunction', '|', 'left'],
                ['4', '→', 'implication', '->', 'right: p → q → r is p → (q → r)'],
                ['5', '↔', 'biconditional', '<->', 'weakest'],
              ],
            },
          },
          {
            type: 'p',
            text: 'Full bracketing puts one pair of brackets around every binary connective. So p ∨ q ∧ ¬r → s becomes ((p ∨ (q ∧ ¬r)) → s). ¬ never needs its own brackets: it grabs the smallest formula to its right.',
          },
        ],
      },
      {
        heading: 'Formation trees & the principal connective',
        blocks: [
          {
            type: 'p',
            text: 'The formation tree shows how a formula is built: atoms are leaves, each connective is a node whose children are its immediate subformulas. The root is the principal connective — the last connective applied, and the one that decides which rule you use first in a proof.',
          },
          {
            type: 'code',
            caption: 'Formation tree of ¬(p → q) ∨ r — principal connective ∨',
            content: '        ∨\n       / \\\n      ¬   r\n      |\n      →\n     / \\\n    p   q',
          },
        ],
      },
      {
        heading: 'English → PL',
        blocks: [
          {
            type: 'table',
            table: {
              headers: ['English', 'PL', 'Why'],
              rows: [
                ['p if q', 'q → p', 'the condition follows “if”'],
                ['p only if q', 'p → q', 'q is necessary for p'],
                ['p is sufficient for q', 'p → q', 'sufficient goes on the left'],
                ['p is necessary for q', 'q → p', 'necessary goes on the right'],
                ['p unless q', '¬q → p  (≡ p ∨ q)', 'if not q, then p'],
                ['neither p nor q', '¬(p ∨ q)  (≡ ¬p ∧ ¬q)', 'not either one'],
                ['p if and only if q', 'p ↔ q', 'both directions'],
              ],
            },
          },
          {
            type: 'p',
            text: 'Commas group. “Either p or q, and r” is (p ∨ q) ∧ r; “either p, or q and r” is p ∨ (q ∧ r). “But”, “although” and “whereas” are all ∧.',
          },
          {
            type: 'callout',
            tone: 'warn',
            title: 'Exam traps',
            text: '“Only if” keeps the order: p only if q is p → q, never q → p. “Unless” is not ↔: p unless q leaves the case where both hold open. Under the exam’s “all binary connectives right-associative” convention, p ∧ q ∧ r is p ∧ (q ∧ r) — read the question’s convention before bracketing.',
          },
        ],
      },
    ],
  },
  {
    id: 'm2-semantics',
    number: 2,
    title: 'Truth Tables, Semantics & Validity',
    shortTitle: 'Semantics & Validity',
    tagline: 'Valuations, ⊨, valid/satisfiable/contradiction, countermodels and the Sheffer stroke ↑.',
    estimatedMinutes: 7,
    objectives: [
      'Evaluate a formula under a valuation and build full truth tables',
      'Classify formulas as valid, satisfiable or contradictory',
      'Refute an argument with a countermodel; express any connective with ↑',
    ],
    sections: [
      {
        heading: 'Valuations and truth tables',
        blocks: [
          {
            type: 'p',
            text: 'A valuation v assigns T or F to each atom. The connectives then fix the value of every formula. With n atoms there are 2ⁿ rows; list them in binary order, p changing slowest.',
          },
          {
            type: 'table',
            table: {
              caption: 'The connectives',
              headers: ['p', 'q', '¬p', 'p ∧ q', 'p ∨ q', 'p → q', 'p ↔ q', 'p ↑ q'],
              rows: [
                ['T', 'T', 'F', 'T', 'T', 'T', 'T', 'F'],
                ['T', 'F', 'F', 'F', 'T', 'F', 'F', 'T'],
                ['F', 'T', 'T', 'F', 'T', 'T', 'F', 'T'],
                ['F', 'F', 'T', 'F', 'F', 'T', 'T', 'T'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Validity, satisfiability, entailment',
        blocks: [
          {
            type: 'bullets',
            items: [
              'Valid (⊨ φ): T under every valuation.',
              'Satisfiable: T under at least one valuation.',
              'Contradiction: F under every valuation — exactly when ¬φ is valid.',
              'Entailment φ₁, …, φₙ ⊨ ψ: every valuation making all premises T makes ψ T.',
            ],
          },
          {
            type: 'p',
            text: 'φ ⊨ ψ holds exactly when φ → ψ is valid. To show an argument is invalid, give a countermodel: one valuation with every premise T and the conclusion F. Work backwards — the conclusion must be F, so start there and force the atoms.',
          },
          {
            type: 'callout',
            tone: 'tip',
            title: 'Countermodel recipe',
            text: 'For p → (q ∨ r), r ⊭ q: the conclusion forces q = F; premise r forces r = T; then q ∨ r = T, so the first premise is T whatever p is. Write the valuation and check every premise explicitly.',
          },
        ],
      },
      {
        heading: 'Functional completeness and ↑',
        blocks: [
          {
            type: 'p',
            text: 'A collection of connectives is functionally complete if it can express every possible truth table. ¬ with ∧ is complete, and so is ¬ with ∨. The Sheffer stroke p ↑ q (NAND, ≡ ¬(p ∧ q)) is complete on its own, because it can build both ¬ and ∧:',
          },
          {
            type: 'table',
            table: {
              headers: ['Target', 'Using only ↑'],
              rows: [
                ['¬p', 'p ↑ p'],
                ['p ∧ q', '(p ↑ q) ↑ (p ↑ q)'],
                ['p ∨ q', '(p ↑ p) ↑ (q ↑ q)'],
                ['p → q', 'p ↑ (q ↑ q)'],
              ],
            },
          },
          {
            type: 'callout',
            tone: 'warn',
            title: 'Exam traps',
            text: 'One satisfying row never proves validity. An implication with a F antecedent is T. “Satisfiable” includes valid formulas — if asked for “satisfiable but not valid”, show one T row AND one F row. ⊥ entails every formula.',
          },
        ],
      },
    ],
  },
  {
    id: 'm3-equivalences',
    number: 3,
    title: 'Direct Arguments, Equivalences & Normal Forms',
    shortTitle: 'Equivalences & Normal Forms',
    tagline: 'Direct semantic arguments, one law per step, and full vs simplified CNF/DNF.',
    estimatedMinutes: 7,
    objectives: [
      'Write a direct semantic argument for an entailment',
      'Rewrite formulas with named equivalence laws, one law per line',
      'Read full DNF/CNF off a truth table and simplify normal forms',
    ],
    sections: [
      {
        heading: 'Direct semantic arguments',
        blocks: [
          {
            type: 'p',
            text: 'To show Γ ⊨ ψ without a table: “Let v be any valuation making every premise T.” Then derive, step by step, that v(ψ) = T. Each step cites a premise or a truth-table fact. Never pick a particular row — the argument must work for an arbitrary v. For a non-entailment, the opposite: one well-chosen row (a countermodel) is all you need.',
          },
          {
            type: 'code',
            caption: 'p ∨ q, ¬p ∨ r, ¬q ⊨ r',
            content:
              'Let v make all premises T.\nv(¬q) = T, so v(q) = F.\nv(p ∨ q) = T and v(q) = F, so v(p) = T.\nThen v(¬p) = F, and v(¬p ∨ r) = T, so v(r) = T.  ∎',
          },
        ],
      },
      {
        heading: 'Equivalence laws',
        blocks: [
          {
            type: 'table',
            table: {
              caption: 'Name the law on every line',
              headers: ['Law', 'Equivalence'],
              rows: [
                ['Implication', 'φ → ψ ≡ ¬φ ∨ ψ'],
                ['Biconditional', 'φ ↔ ψ ≡ (φ → ψ) ∧ (ψ → φ)'],
                ['De Morgan', '¬(φ ∧ ψ) ≡ ¬φ ∨ ¬ψ,  ¬(φ ∨ ψ) ≡ ¬φ ∧ ¬ψ'],
                ['Double negation', '¬¬φ ≡ φ'],
                ['Distributivity', 'φ ∨ (ψ ∧ χ) ≡ (φ ∨ ψ) ∧ (φ ∨ χ), and dually'],
                ['Commutativity, Associativity', 'swap or regroup ∧, ∨'],
                ['Absorption', 'φ ∧ (φ ∨ ψ) ≡ φ,  φ ∨ (φ ∧ ψ) ≡ φ'],
                ['Identity / Zero', 'φ ∧ ⊤ ≡ φ,  φ ∨ ⊥ ≡ φ,  φ ∧ ⊥ ≡ ⊥,  φ ∨ ⊤ ≡ ⊤'],
                ['Excluded middle / Contradiction', 'φ ∨ ¬φ ≡ ⊤,  φ ∧ ¬φ ≡ ⊥'],
              ],
            },
          },
          {
            type: 'code',
            caption: 'One law per step',
            content:
              '(q → p) ∧ (¬q → p)\n≡ (¬q ∨ p) ∧ (¬¬q ∨ p)   [Implication ×2]\n≡ (¬q ∨ p) ∧ (q ∨ p)     [Double negation]\n≡ p ∨ (¬q ∧ q)           [Comm., Distributivity]\n≡ p ∨ ⊥                  [Contradiction]\n≡ p                      [Identity]',
          },
        ],
      },
      {
        heading: 'CNF and DNF',
        blocks: [
          {
            type: 'p',
            text: 'A literal is an atom or a negated atom. DNF is an ∨ of terms (∧ of literals); CNF is an ∧ of clauses (∨ of literals). The recipe: remove ↔ and →, push ¬ inwards with De Morgan, cancel ¬¬, then distribute.',
          },
          {
            type: 'p',
            text: 'Full forms come straight from the table. Full DNF: one term per T row, each atom appearing once (positive if T in that row). Full CNF: one clause per F row, each literal negating that row. For p ↔ ¬q the T rows are (T, F) and (F, T), giving (p ∧ ¬q) ∨ (¬p ∧ q).',
          },
          {
            type: 'callout',
            tone: 'warn',
            title: 'Exam traps',
            text: 'De Morgan flips the connective AND negates both sides — ¬(p ∧ q) is not ¬p ∧ ¬q. Do one law per line and name it; bundled steps lose marks. A full form must mention every atom in every clause or term, even when a simplified form is shorter.',
          },
        ],
      },
    ],
  },
  {
    id: 'm4-nd-core',
    number: 4,
    title: 'Natural Deduction I: Primitive Rules & Boxes',
    shortTitle: 'ND: Primitive Rules',
    tagline: 'Fitch boxes, strict scoping, and every primitive intro/elim rule with exact citations.',
    estimatedMinutes: 8,
    objectives: [
      'Separate provability ⊢ from entailment ⊨',
      'Apply all 12 primitive rules with Imperial citation formats',
      'Respect box scoping, including back-to-back ∨E boxes',
    ],
    sections: [
      {
        heading: 'Lines, boxes and scope',
        blocks: [
          {
            type: 'p',
            text: 'A Fitch proof of Γ ⊢ ψ is a numbered list of lines: formula plus justification. Premises come first. An assumption (asm) opens a box; the box closes when a rule such as →I or ¬I discharges it. The last line must be ψ, outside every box.',
          },
          {
            type: 'callout',
            tone: 'note',
            title: 'The scoping rule',
            text: 'You may cite a line only if it is outside every box, or inside a box that is still open. Once a box closes, nothing inside it can ever be cited again — only the whole box, as a range like 2–5.',
          },
          {
            type: 'fitch',
            caption: 'p → (q → r) ⊢ (p ∧ q) → r — one box, two →E',
            lines: [
              { depth: 0, formula: 'p → (q → r)', justification: 'premise' },
              { depth: 1, formula: 'p ∧ q', justification: 'asm' },
              { depth: 1, formula: 'p', justification: '∧E(2)' },
              { depth: 1, formula: 'q → r', justification: '→E(1, 3)' },
              { depth: 1, formula: 'q', justification: '∧E(2)' },
              { depth: 1, formula: 'r', justification: '→E(4, 5)' },
              { depth: 0, formula: '(p ∧ q) → r', justification: '→I(2–6)' },
            ],
          },
        ],
      },
      {
        heading: 'The primitive rules',
        blocks: [
          {
            type: 'table',
            table: {
              headers: ['Rule', 'From', 'Infer', 'Cite as'],
              rows: [
                ['∧I', 'φ and ψ', 'φ ∧ ψ', '∧I(i, j)'],
                ['∧E', 'φ ∧ ψ', 'φ (or ψ)', '∧E(i)'],
                ['→I', 'box: asm φ … ψ', 'φ → ψ', '→I(i–j)'],
                ['→E', 'φ → ψ and φ', 'ψ', '→E(i, j)'],
                ['∨I', 'φ', 'φ ∨ ψ (or ψ ∨ φ)', '∨I(i)'],
                ['∨E', 'φ ∨ ψ, box φ … χ, box ψ … χ', 'χ', '∨E(i, j–k, l–m)'],
                ['¬I', 'box: asm φ … ⊥', '¬φ', '¬I(i–j)'],
                ['¬E / ⊥I', 'φ and ¬φ', '⊥', '¬E(i, j)'],
                ['¬¬E', '¬¬φ', 'φ', '¬¬E(i)'],
                ['⊥E', '⊥', 'any φ', '⊥E(i)'],
                ['⊤I', 'nothing', '⊤', '⊤I'],
                ['✓', 'φ (in scope)', 'φ again', '✓(i)'],
              ],
            },
          },
          {
            type: 'p',
            text: '∨E needs two boxes side by side: a new asm at the same depth closes the first box and opens the second. Both must end in the same χ. The verifier also accepts the comma forms →I(2, 5) and ¬I(1, 3) from the slides.',
          },
          {
            type: 'fitch',
            caption: 'p ∨ q, ¬p ⊢ q — sibling ∨E boxes',
            lines: [
              { depth: 0, formula: 'p ∨ q', justification: 'premise' },
              { depth: 0, formula: '¬p', justification: 'premise' },
              { depth: 1, formula: 'p', justification: 'asm' },
              { depth: 1, formula: '⊥', justification: '¬E(3, 2)' },
              { depth: 1, formula: 'q', justification: '⊥E(4)' },
              { depth: 1, formula: 'q', justification: 'asm' },
              { depth: 1, formula: 'q', justification: '✓(6)' },
              { depth: 0, formula: 'q', justification: '∨E(1, 3–5, 6–7)' },
            ],
          },
          {
            type: 'callout',
            tone: 'warn',
            title: 'Exam traps',
            text: 'Citing a line from a closed box — including the first ∨E box once the second has opened. Closing ¬I on something other than ⊥. Ending the proof inside a box. Forgetting that ✓ obeys scoping too. Plan from the goal: its principal connective tells you which intro rule (and which box) to set up.',
          },
        ],
      },
    ],
  },
  {
    id: 'm5-nd-derived',
    number: 5,
    title: 'Natural Deduction II: Derived Rules & Exam Practice',
    shortTitle: 'ND: Derived Rules',
    tagline: '¬¬I, MT, PC, ↔I/↔E, Lemma, ⊣⊢, proof strategy, and two exam-style questions.',
    estimatedMinutes: 8,
    objectives: [
      'Use ¬¬I, MT, PC, ↔I, ↔E and Lemma to shorten proofs',
      'Prove provable equivalence ⊣⊢ as two sequents',
      'Choose a strategy: direct, then PC, then a Lemma case split',
    ],
    sections: [
      {
        heading: 'Derived rules',
        blocks: [
          {
            type: 'table',
            table: {
              headers: ['Rule', 'From', 'Infer', 'Cite as'],
              rows: [
                ['¬¬I', 'φ', '¬¬φ', '¬¬I(i)'],
                ['MT', 'φ → ψ and ¬ψ', '¬φ', 'MT(i, j)'],
                ['PC', 'box: asm ¬φ … ⊥', 'φ', 'PC(i–j)'],
                ['↔I', 'φ → ψ and ψ → φ', 'φ ↔ ψ', '↔I(i, j)'],
                ['↔E', 'φ ↔ ψ and φ (or ψ)', 'ψ (or φ)', '↔E(i, j)'],
                ['Lemma / LEM', 'nothing', 'φ ∨ ¬φ', 'Lemma'],
              ],
            },
          },
          {
            type: 'p',
            text: 'Derived rules are shortcuts: each could be replaced by primitive steps. If a question says “primitive rules only”, they are banned. φ ⊣⊢ ψ (provably equivalent) means two proofs: φ ⊢ ψ and ψ ⊢ φ.',
          },
          {
            type: 'fitch',
            caption: 'p → q, ¬q ∨ r, ¬r ⊢ ¬p — derived rules in action',
            lines: [
              { depth: 0, formula: 'p → q', justification: 'premise' },
              { depth: 0, formula: '¬q ∨ r', justification: 'premise' },
              { depth: 0, formula: '¬r', justification: 'premise' },
              { depth: 1, formula: '¬q', justification: 'asm' },
              { depth: 1, formula: '¬q', justification: '✓(4)' },
              { depth: 1, formula: 'r', justification: 'asm' },
              { depth: 1, formula: '⊥', justification: '¬E(6, 3)' },
              { depth: 1, formula: '¬q', justification: '⊥E(7)' },
              { depth: 0, formula: '¬q', justification: '∨E(2, 4–5, 6–8)' },
              { depth: 0, formula: '¬p', justification: 'MT(1, 9)' },
            ],
          },
        ],
      },
      {
        heading: 'PC on a disjunction',
        blocks: [
          {
            type: 'p',
            text: 'Disjunctive goals are where direct proofs stall: ∨I commits you to one side too early. PC lets you assume the negated goal and use it as a weapon — each time you derive a disjunct, it clashes with that assumption. The pattern below is worth memorising; it is the classical half of a De Morgan equivalence, and the other direction is a short primitive proof, so together they give ¬(¬p ∧ ¬q) ⊣⊢ p ∨ q.',
          },
          {
            type: 'fitch',
            caption: '¬(¬p ∧ ¬q) ⊢ p ∨ q — assume the negated goal',
            lines: [
              { depth: 0, formula: '¬(¬p ∧ ¬q)', justification: 'premise' },
              { depth: 1, formula: '¬(p ∨ q)', justification: 'asm' },
              { depth: 2, formula: 'p', justification: 'asm' },
              { depth: 2, formula: 'p ∨ q', justification: '∨I(3)' },
              { depth: 2, formula: '⊥', justification: '¬E(4, 2)' },
              { depth: 1, formula: '¬p', justification: '¬I(3–5)' },
              { depth: 2, formula: 'q', justification: 'asm' },
              { depth: 2, formula: 'p ∨ q', justification: '∨I(7)' },
              { depth: 2, formula: '⊥', justification: '¬E(8, 2)' },
              { depth: 1, formula: '¬q', justification: '¬I(7–9)' },
              { depth: 1, formula: '¬p ∧ ¬q', justification: '∧I(6, 10)' },
              { depth: 1, formula: '⊥', justification: '¬E(11, 1)' },
              { depth: 0, formula: 'p ∨ q', justification: 'PC(2–12)' },
            ],
          },
        ],
      },
      {
        heading: 'Strategy',
        blocks: [
          {
            type: 'bullets',
            items: [
              'Direct first: use the goal’s principal connective (→ means box + →I, ¬ means box + ¬I, ∧ means two subgoals, ↔ means ↔I).',
              'Use premises forwards: ∧E, →E, MT, ∨E on any disjunction you hold.',
              'Stuck on an atom or a disjunction? PC: assume its negation and hunt for ⊥.',
              'Still stuck? Lemma φ ∨ ¬φ on a well-chosen atom, then ∨E with one box per case.',
            ],
          },
          {
            type: 'callout',
            tone: 'warn',
            title: 'Exam traps',
            text: 'MT needs the negated consequent, not the antecedent. PC concludes φ from a box assuming ¬φ; ¬I concludes ¬φ from a box assuming φ — do not swap them. ↔E needs one side of the biconditional on its own line. Marks are given per correct line, so justify every line exactly. In multi-part questions, an earlier part often hands you the plan: a truth table showing validity guarantees a proof exists, while a countermodel shows no proof can.',
          },
        ],
      },
    ],
  },
];

export function getModuleById(id: string): ModuleDef | undefined {
  return MODULES.find((m) => m.id === id);
}
