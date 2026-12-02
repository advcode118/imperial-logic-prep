# Phase 1 Status — imperial-logic-prep

**Status:** Complete and green (`npm run check` passes cleanly).

## What Shipped

### 1. Stack, Routing & Design System
- Vite 6 + React 19 + TypeScript (strict) + React Router 7 `HashRouter`, configured with `base: '/imperial-logic-prep/'`.
- Self-hosted variable fonts via `@fontsource-variable/source-serif-4`, `@fontsource-variable/inter`, and `@fontsource-variable/jetbrains-mono` (zero runtime network calls).
- Warm paper/ink editorial tokens copied from `docs/design-tokens.css` into `src/styles/tokens.css` and styled in `src/styles/app.css`.
- Light / Dark / Auto (`system`) theme toggle, skip-to-content link, visible focus rings, and non-colour-only status indicators (`✓` / `✗` / text badges).
- Local browser persistence (`localStorage` prefix `ilp:`) tracking solved/attempted drills, module mastery percentages, and smart "Continue" routing.
- Routes: `#/` (Home), `#/m/:moduleId` (Module quick lesson + drill index), `#/m/:moduleId/d/:drillId` (Single drill with `[` / `]` keyboard navigation), `#/prover` (Fitch Prover Sandbox), `#/rules` (Full Rules Cheat Sheet), and `*` (404).

### 2. Client-Side Logic Engine (`src/logic/`)
- `parser.ts`: Tokenizer + Pratt parser supporting Unicode (`¬ ∧ ∨ → ↔ ⊥ ⊤ ↑`) and ASCII aliases (`~ ! -`, `& /\ ^`, `| \/ v`, `-> =>`, `<-> <=>`, `F bot _|_`, `T top`, `NAND ~&`), standard Imperial precedence (`¬ > ↑ > ∧ > ∨ > → > ↔`), optional exam-style all-binary right-associativity, minimal-bracket and fully-bracketed pretty printers, explicit-bracketing checker, sequent parser, formation tree builder, subformula extractor, and principal connective identifier.
- `semantics.ts`: Formula evaluator, truth table generator in Imperial `T`→`F` row order (with optional intermediate subformula columns), classifier (`valid` / `satisfiable` / `contradiction`), entailment checker with countermodels, semantic equivalence checker, canonical `fullDNF` / `fullCNF` generators, and `isCNF` / `isDNF` shape validators.
- `fitch.ts`: Full Imperial COMP40018 Fitch natural deduction verifier with strict closed-box scoping, side-by-side `∨E` box tracking, all 12 primitive rules (`∧I`, `∧E`, `→I`, `→E`, `∨I`, `∨E`, `¬I`, `¬E`/`⊥I`, `¬¬E`, `⊥E`, `⊤I`, `✓`) and all 6 Exercise 3 derived rules (`¬¬I`, `MT`, `PC`, `↔I`, `↔E`, `LEM`/`Lemma`), all official citation formats (`2–5`, `2-5`, `2, 5`) + ASCII rule aliases, optional `primitiveOnly` mode, human-specific error messages, and `parseTextProof` for pasting plain-text proofs.

### 3. Interactive Components (`src/components/`)
- `FormulaInput`: Symbol toolbar (`¬ ∧ ∨ → ↔ ⊥ ⊤ ⊢`, optional `↑`), cursor insertion, live parse/pretty preview and syntax diagnostics.
- `TruthTableBuilder`: Interactive T/F cell cycling, optional subformula column toggle, classification selector, per-cell `✓`/`✗` checking.
- `FitchProver`: Nested bordered Fitch box editor with gutter line numbers, `Enter` (new line), `Tab` (open box with `asm`), `Shift+Tab` (outdent/close box), row move/delete/indent controls, symbol insertion toolbar, plain-text proof paste drawer, and live per-line + goal verification.
- `RulesCheatSheet`: Collapsible and full-page reference for all 18 Imperial rules (12 primitive + 6 derived) with mini Fitch schemas, citations, and ASCII aliases.
- `DrillRunner`: Supports all 9 drill types (`mc`, `translate`, `bracket`, `truthtable`, `countermodel`, `equivalence`, `proof`, `justify`, `spot-bug`) with progressive hints, reference answer reveal, and automatic progress tracking.

### 4. Content & Banned-Content Compliance (`src/content/`)
- **5 module quick lessons** (Propositional Logic only — zero Discrete Maths, zero First-Order Logic):
  1. `m1-syntax` — Syntax, Binding & Translation (4 drills)
  2. `m2-semantics` — Truth Tables, Semantics & Validity (4 drills)
  3. `m3-equivalences` — Direct Arguments, Equivalences & Normal Forms (3 drills)
  4. `m4-nd-core` — Natural Deduction I: Primitive Rules & Boxes (4 drills)
  5. `m5-nd-derived` — Natural Deduction II: Derived Rules & Strategy (3 drills)
- **18 original drills** covering all 9 drill types, every reference answer machine-verified by Vitest.
- **9 original Prover Sandbox presets** (Warm-up, Standard, Exam-level), every reference proof machine-verified by Vitest.
- **Zero banned content**: Verified by automated test that none of the Exercise 3 PMT parts (Q2a, Q3d, Q3f, Q4b, Q5b, Q4c) or verbatim coursework/exam items appear.

### 5. CI & Automated Checks
- `.github/workflows/deploy.yml`: Node 22, `npm ci`, Playwright Chromium install, `npm run check`, and GitHub Pages artifact upload + deploy on `main`.
- **Counts verified by `npm run check`:**
  - TypeScript: 0 errors (`tsc --noEmit`)
  - Vitest: 4 test files, **35 tests passed** (`parser.test.ts`: 12, `semantics.test.ts`: 6, `fitch.test.ts`: 12, `content.test.ts`: 5)
  - Playwright E2E + Axe: **12 tests passed** (8 axe-core checks across Home, Module 4, Prover, Rules in both light and dark themes with 0 serious/critical violations + 4 interactive smoke tests)

## Leftovers / Ideas for Phase 2
- Expand drill bank from 18 drills up to the Phase 2 target of 35–42 drills (including more exam-style direct arguments, multi-step equivalence chains, `⊣⊢` two-direction equivalence drills, and Sheffer stroke exercises).
- Add a visual SVG/HTML formation-tree explorer widget in Module 1 (data generator `toFormationTree()` is already built and tested in `src/logic/parser.ts`).
- Add optional step-by-step interactive equivalence chain grader (checking each law name per line, complementing the current CNF/DNF equivalence drill).
- Visual polish pass on side-by-side `∨E` box rendering and mobile prover ergonomics.
