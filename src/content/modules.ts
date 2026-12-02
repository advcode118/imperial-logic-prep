import { ModuleDef } from './types';

export const MODULES: ModuleDef[] = [
  {
    id: 'm1-syntax',
    number: 1,
    title: 'Syntax, Binding & Translation',
    shortTitle: 'Syntax & Translation',
    tagline: 'Precedence, formation trees, principal connectives, and English-to-PL traps.',
    estimatedMinutes: 6,
    objectives: [
      'Parse and fully bracket formulas using Imperial binding conventions',
      'Identify the principal connective and build formation trees',
      'Translate tricky English phrasing ("only if", "unless", "necessary/sufficient") cleanly',
    ],
    sections: [
      {
        heading: 'Connectives & Binding Precedence',
        blocks: [
          {
            type: 'p',
            text: 'Propositional logic (PL) builds formulas from lowercase atoms (p, q, r, …), the constants ⊤ (verum, always true) and ⊥ (contradiction, always false), and five core connectives. To avoid drowning in brackets, Imperial lectures fix a strict binding order from strongest to weakest:',
          },
          {
            type: 'table',
            table: {
              caption: 'Imperial 40018 binding precedence (strongest → weakest)',
              headers: ['Rank', 'Symbol', 'Name', 'ASCII input', 'Associativity'],
              rows: [
                ['1 (tightest)', '¬', 'Negation', '~  !  -', 'Prefix'],
                ['2', '∧', 'Conjunction', '&  /\\  ^', 'Left (or right in exam Q1)'],
                ['3', '∨', 'Disjunction', '|  \\/', 'Left (or right in exam Q1)'],
                ['4', '→', 'Implication', '->  =>', 'Right: p → q → r = p → (q → r)'],
                ['5 (weakest)', '↔', 'Biconditional', '<->  <=>', 'Right'],
              ],
            },
          },
          {
            type: 'callout',
            tone: 'tip',
            title: 'Principal connective & formation trees',
            text: 'The principal connective is the LAST connective applied when building the formula — the root of its formation tree. For ¬a ∧ b → c, ¬ binds a, ∧ binds ¬a and b, and → joins (¬a ∧ b) to c, so → is the principal connective (overall form: implication).',
          },
        ],
      },
      {
        heading: 'English ↔ PL Translation Traps',
        blocks: [
          {
            type: 'p',
            text: 'Exam translation marks are lost on direction of implication and phrasing of negation. Memorise these five patterns:',
          },
          {
            type: 'table',
            table: {
              headers: ['English phrasing', 'PL form', 'Common mistake to avoid'],
              rows: [
                ['p if q', 'q → p', 'Writing p → q (reversed!)'],
                ['p only if q', 'p → q', 'Writing q → p — "only if" gives a necessary condition'],
                ['p is sufficient for q', 'p → q', 'Confusing sufficient (left) with necessary (right)'],
                ['p unless q', '¬q → p  (≡ p ∨ q)', 'Dropping the negation and writing q → p'],
                ['neither p nor q', '¬(p ∨ q)  (≡ ¬p ∧ ¬q)', 'Writing ¬p ∨ ¬q (that means "not both")'],
              ],
            },
          },
          {
            type: 'callout',
            tone: 'warn',
            title: 'Ambiguous English? State your reading',
            text: 'When English mixes "and" / "or" without commas, state which grouping you chose before writing the formula. Always check your translation by testing one edge-case truth assignment in your head.',
          },
        ],
      },
    ],
  },
  {
    id: 'm2-semantics',
    number: 2,
    title: 'Truth Tables, Semantics & Validity',
    shortTitle: 'Truth Tables & Validity',
    tagline: 'Valuations, semantic entailment ⊨, countermodels, and the Sheffer stroke ↑.',
    estimatedMinutes: 7,
    objectives: [
      'Classify any formula as valid (tautology), satisfiable (not valid), or contradiction',
      'Check semantic entailment ω₁, …, ωₙ ⊨ ε and construct falsifying countermodels',
      'Use the Sheffer stroke (↑ / NAND) to demonstrate functional completeness',
    ],
    sections: [
      {
        heading: 'Valuations & Three Semantic Categories',
        blocks: [
          {
            type: 'p',
            text: 'A valuation (situation) assigns T or F (written tt / ff in Imperial slides) to every atom. With n distinct atoms there are 2ⁿ rows, ordered from all-T at the top down to all-F at the bottom.',
          },
          {
            type: 'bullets',
            items: [
              'Valid (tautology, ⊨ φ): true in EVERY valuation (final column all T).',
              'Satisfiable: true in AT LEAST ONE valuation. (In exam classification questions, specify "satisfiable, not valid" when it has both T and F rows.)',
              'Contradiction (unsatisfiable): false in EVERY valuation (final column all F).',
            ],
          },
          {
            type: 'callout',
            tone: 'note',
            title: 'Implication truth table reminder',
            text: 'φ → ψ is false ONLY when φ is T and ψ is F. Whenever φ is F, φ → ψ is automatically T.',
          },
        ],
      },
      {
        heading: 'Entailment ⊨ & Countermodels',
        blocks: [
          {
            type: 'p',
            text: 'The double turnstile ω₁, …, ωₙ ⊨ ε means: in EVERY valuation where all premises ω₁, …, ωₙ are true, the conclusion ε is also true. Equivalently, the corresponding implication (ω₁ ∧ … ∧ ωₙ) → ε is valid.',
          },
          {
            type: 'p',
            text: 'To prove an argument is INVALID (ω₁, …, ωₙ ⊭ ε), you never need a full truth table — just exhibit ONE countermodel: a valuation making every premise T and the conclusion F.',
          },
        ],
      },
      {
        heading: 'Sheffer Stroke (↑) & Functional Completeness',
        blocks: [
          {
            type: 'p',
            text: 'A set of connectives is functionally complete if it can express every truth function. We already know {¬, ∧} (and {¬, ∨}) are functionally complete. The Sheffer stroke φ ↑ ψ (NAND) is false ONLY when both φ and ψ are T.',
          },
          {
            type: 'table',
            table: {
              headers: ['Target', 'Using only ↑', 'Why it works'],
              rows: [
                ['¬p', 'p ↑ p', 'T ↑ T = F and F ↑ F = T'],
                ['p ∧ q', '(p ↑ q) ↑ (p ↑ q)', 'Negate p ↑ q by NANDing it with itself'],
                ['p ∨ q', '(p ↑ p) ↑ (q ↑ q)', 'De Morgan: ¬(¬p ∧ ¬q)'],
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: 'm3-equivalences',
    number: 3,
    title: 'Direct Arguments, Equivalences & Normal Forms',
    shortTitle: 'Equivalences & CNF/DNF',
    tagline: 'Fast semantic arguments, named law rewrites, and full vs simplified CNF/DNF.',
    estimatedMinutes: 7,
    objectives: [
      'Write concise direct semantic arguments without drawing a 2ⁿ-row table',
      'Rewrite formulas step-by-step naming one equivalence law per line',
      'Convert formulas to full or simplified CNF and DNF cleanly',
    ],
    sections: [
      {
        heading: 'Direct Semantic Arguments',
        blocks: [
          {
            type: 'p',
            text: 'When there are 3+ atoms, truth tables get slow. Instead, prove ω₁, …, ωₙ ⊨ ε by direct argument: "Suppose v is any valuation making ω₁, …, ωₙ true." Then chase forced truth values (e.g., if ¬p is T then p is F; if p ∨ q is T and p is F then q must be T) until ε is forced to be T.',
          },
          {
            type: 'callout',
            tone: 'tip',
            title: 'Exam habit for direct arguments',
            text: 'To show a formula φ is "satisfiable, not valid", give TWO explicit valuations: one where φ evaluates to T (witnessing satisfiability) and one where φ evaluates to F (witnessing non-validity).',
          },
        ],
      },
      {
        heading: 'Core Equivalence Laws (One Law Per Step)',
        blocks: [
          {
            type: 'p',
            text: 'In equivalence chains, apply ONE law at a time and name it on the right (consecutive applications of associativity or commutativity may be grouped):',
          },
          {
            type: 'table',
            table: {
              headers: ['Law', 'Equivalence'],
              rows: [
                ['Implication', 'φ → ψ ≡ ¬φ ∨ ψ   (and ¬(φ → ψ) ≡ φ ∧ ¬ψ)'],
                ['Biconditional', 'φ ↔ ψ ≡ (φ → ψ) ∧ (ψ → φ) ≡ (φ ∧ ψ) ∨ (¬φ ∧ ¬ψ)'],
                ['De Morgan', '¬(φ ∧ ψ) ≡ ¬φ ∨ ¬ψ   and   ¬(φ ∨ ψ) ≡ ¬φ ∧ ¬ψ'],
                ['Double Negation', '¬¬φ ≡ φ'],
                ['Distributivity', 'φ ∧ (ψ ∨ χ) ≡ (φ ∧ ψ) ∨ (φ ∧ χ)   (and dual with ∨ over ∧)'],
                ['Absorption', 'φ ∨ (φ ∧ ψ) ≡ φ   and   φ ∧ (φ ∨ ψ) ≡ φ'],
                ['Identity / Domination', 'φ ∧ ⊤ ≡ φ,  φ ∨ ⊥ ≡ φ,  φ ∧ ⊥ ≡ ⊥,  φ ∨ ⊤ ≡ ⊤'],
                ['Complement / Idempotence', 'φ ∧ ¬φ ≡ ⊥,  φ ∨ ¬φ ≡ ⊤,  φ ∧ φ ≡ φ,  φ ∨ φ ≡ φ'],
              ],
            },
          },
        ],
      },
      {
        heading: 'CNF & DNF: Full vs Simplified',
        blocks: [
          {
            type: 'bullets',
            items: [
              'DNF (Disjunctive Normal Form): disjunction (∨) of conjunctions (∧) of literals (atoms or negated atoms). From a truth table: take every T row, build a conjunction matching that row, and join with ∨.',
              'CNF (Conjunctive Normal Form): conjunction (∧) of clauses (∨ of literals). From a truth table: take every F row, negate its literals into a disjunction (completion), and join with ∧.',
              '4-step algebraic recipe: (1) eliminate → and ↔, (2) push ¬ inward with De Morgan + ¬¬, (3) distribute into target form, (4) simplify (duplicates, φ ∧ ¬φ, absorption).',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'm4-nd-core',
    number: 4,
    title: 'Natural Deduction I: Primitive Rules & Boxes',
    shortTitle: 'ND I: Primitive Rules',
    tagline: 'Fitch proofs with single turnstile ⊢, core intro/elim rules, and strict box scoping.',
    estimatedMinutes: 8,
    objectives: [
      'Distinguish syntactic provability (⊢) from semantic entailment (⊨)',
      'Apply all 12 primitive Fitch rules with exact Imperial citations',
      'Respect closed-box scoping and side-by-side ∨E case splits',
    ],
    sections: [
      {
        heading: 'Sequents & Fitch Box Scoping',
        blocks: [
          {
            type: 'p',
            text: 'Natural deduction proves a sequent ω₁, …, ωₙ ⊢ ε using purely syntactic rules — no truth tables, no semantic equivalences. Each line has a number, a formula, and a justification. Premises come first at depth 0 labelled premise. Temporary assumptions open a nested box labelled asm.',
          },
          {
            type: 'callout',
            tone: 'warn',
            title: 'The Golden Box Scoping Rule',
            text: 'You may ONLY cite earlier lines at top level or inside boxes that are STILL OPEN. Once a box closes, EVERY line inside it is dead forever — you cannot even copy it with ✓(n). Furthermore, the line immediately after a closed box must apply the rule that closes it (→I, ¬I, PC, or ∨E for two back-to-back boxes).',
          },
        ],
      },
      {
        heading: 'Worked Example: Nested Boxes & →I',
        blocks: [
          {
            type: 'p',
            text: 'To prove an implication φ → ψ, always plan backwards: open a box assuming φ, derive ψ inside it, then close the box with →I(m–n). Here is a clean proof of p → (q → r) ⊢ (p ∧ q) → r:',
          },
          {
            type: 'fitch',
            caption: 'Uncurrying with ∧E, →E, and →I',
            sequent: 'p → (q → r) ⊢ (p ∧ q) → r',
            lines: [
              { depth: 0, formula: 'p → (q → r)', justification: 'premise' },
              { depth: 1, formula: 'p ∧ q', justification: 'asm' },
              { depth: 1, formula: 'p', justification: '∧E(2)' },
              { depth: 1, formula: 'q', justification: '∧E(2)' },
              { depth: 1, formula: 'q → r', justification: '→E(1, 3)' },
              { depth: 1, formula: 'r', justification: '→E(5, 4)' },
              { depth: 0, formula: '(p ∧ q) → r', justification: '→I(2–6)' },
            ],
          },
        ],
      },
      {
        heading: 'Using ∨E (Case Split) & Negation',
        blocks: [
          {
            type: 'bullets',
            items: [
              '∨E(k, m–n, p–q): requires a disjunction φ ∨ ψ at line k and TWO back-to-back boxes assuming φ and ψ respectively, BOTH ending in the exact same formula χ.',
              '¬I(m–n): to prove ¬φ, open a box assuming φ, derive ⊥ (via ¬E / ⊥I on any formula and its negation), and conclude ¬φ right after.',
              '⊥E(m): once you have ⊥ inside a branch, you can derive ANY formula χ you need so that branch matches your goal!',
              '✓(n): copies an available line — handy when a box needs to end with a formula you already proved earlier.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'm5-nd-derived',
    number: 5,
    title: 'Natural Deduction II: Derived Rules & Strategy',
    shortTitle: 'ND II: Derived & Strategy',
    tagline: 'Using ¬¬I, MT, PC, ↔I/E, LEM, provable equivalence ⊣⊢, and exam tactics.',
    estimatedMinutes: 7,
    objectives: [
      'Speed up proofs using the 6 Exercise 3 derived rules (¬¬I, MT, PC, ↔I, ↔E, LEM)',
      'Prove provable equivalence φ ⊣⊢ ψ by proving both directions',
      'Unstick hard proofs with PC (proof by contradiction) or LEM case splits',
    ],
    sections: [
      {
        heading: 'The 6 Derived Rules Allowed on Coursework & Exams',
        blocks: [
          {
            type: 'p',
            text: 'Derived rules are shortcuts that could be expanded into primitive steps. On Exercise 3 and Imperial exams, you may cite these six directly (but NEVER rewrite formulas with semantic equivalence laws inside an ND proof!):',
          },
          {
            type: 'table',
            table: {
              headers: ['Rule', 'Citation', 'What it does'],
              rows: [
                ['¬¬I', '¬¬I(m)', 'From φ derive ¬¬φ'],
                ['MT', 'MT(m, n)', 'From φ → ψ and ¬ψ derive ¬φ'],
                ['PC', 'PC(m–n)', 'Assume ¬φ in a box, derive ⊥, conclude φ (saves ¬I + ¬¬E)'],
                ['↔I', '↔I(m, n)', 'From φ → ψ and ψ → φ derive φ ↔ ψ'],
                ['↔E', '↔E(m, n)', 'From φ ↔ ψ and φ derive ψ (or from ψ derive φ)'],
                ['LEM', 'Lemma or LEM', 'Introduce φ ∨ ¬φ for any formula φ you choose'],
              ],
            },
          },
        ],
      },
      {
        heading: 'Provable Equivalence (⊣⊢) & Proof Strategy',
        blocks: [
          {
            type: 'p',
            text: 'Two formulas are provably equivalent (φ ⊣⊢ ψ) iff BOTH sequents φ ⊢ ψ and ψ ⊢ φ have natural deduction proofs. Likewise, a theorem ⊢ φ is a proof with zero premises.',
          },
          {
            type: 'bullets',
            items: [
              'Work from BOTH ends: unpack ∧ / → / ↔ premises forwards, and match the goal\'s principal connective backwards (→ calls for →I; ¬ calls for ¬I; ↔ calls for ↔I; ∧ calls for ∧I).',
              'Have a disjunction φ ∨ ψ in your premises? Plan a ∨E case split targeting your current goal.',
              'Stuck proving a positive formula (especially a disjunction like p ∨ q)? Open a PC box assuming ¬goal and chase ⊥, OR quote Lemma (p ∨ ¬p) for a strategic atom and split cases with ∨E.',
            ],
          },
          {
            type: 'fitch',
            caption: 'Classic classical-logic move: PC to prove a disjunction without premises',
            sequent: '⊢ p ∨ ¬p',
            lines: [
              { depth: 1, formula: '¬(p ∨ ¬p)', justification: 'asm' },
              { depth: 2, formula: 'p', justification: 'asm' },
              { depth: 2, formula: 'p ∨ ¬p', justification: '∨I(2)' },
              { depth: 2, formula: '⊥', justification: '¬E(3, 1)' },
              { depth: 1, formula: '¬p', justification: '¬I(2–4)' },
              { depth: 1, formula: 'p ∨ ¬p', justification: '∨I(5)' },
              { depth: 1, formula: '⊥', justification: '¬E(6, 1)' },
              { depth: 0, formula: 'p ∨ ¬p', justification: 'PC(1–7)' },
            ],
          },
        ],
      },
    ],
  },
];

export function getModuleById(id: string): ModuleDef | undefined {
  return MODULES.find((m) => m.id === id);
}
