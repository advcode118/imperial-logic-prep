# AGENTS.md — imperial-logic-prep

Static GitHub Pages revision site for a first-year Imperial JMC student taking
COMP40018 **Logic & Reasoning (Propositional Logic only)**. Live at
https://advcode118.github.io/imperial-logic-prep/ (base `/imperial-logic-prep/`).

Read first: `docs/scientia-and-ed.md` (topics, exact notation, rule names, BANNED content),
`docs/design-tokens.css` (visual system), `docs/PHASE1.md` (current scope).

## Product tone
Quick lessons + drills. Concise, crisp, punchy. NOT long. The student wants to get
through it fast and be good at it. **Zero Discrete Maths** (no sets, relations,
functions, graphs, combinatorics, induction). No First-Order Logic (Spring term).

## Design
Same family as imperial-kotlin-prep / imperial-haskell-prep: warm editorial paper/ink
study guide, ink-blue accent, Source Serif 4 (reading), Inter (UI), JetBrains Mono
(formulas/proofs), light + dark, axe contrast clean, status never colour-only,
responsive, keyboard friendly. Fitch boxes must render crisply as nested bordered
boxes with a left rule and line numbers in a gutter.

## Engineering rules
- Vite + React 19 + TypeScript (strict) + React Router 7 `HashRouter`, base `/imperial-logic-prep/`.
- No backend, no network calls at runtime. Everything (parser, truth tables, Fitch verifier) client-side.
- Logic engine in `src/logic/` with Vitest unit tests. Content in typed TS or YAML.
- Every drill's reference answer must be machine-verified by tests (proofs by the
  verifier, truth tables/equivalences/CNF/DNF by the semantic engine).
- `npm run check` = typecheck + vitest + build + playwright(axe). CI runs it.
- Don't commit node_modules / dist. Don't force-push main.
