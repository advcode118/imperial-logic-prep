import React, { useState } from 'react';
import { ProofLine } from '../logic/fitch';
import { StaticFitchProof } from './StaticFitchProof';

export interface RuleDoc {
  name: string;
  title: string;
  citation: string;
  aliases: string;
  note: string;
  lines: ProofLine[];
}

export const PRIMITIVE_RULES: RuleDoc[] = [
  {
    name: '∧I',
    title: 'Conjunction Introduction',
    citation: '∧I(m, n)',
    aliases: 'andI, &I, ^I',
    note: 'Combine any two available lines φ and ψ into φ ∧ ψ.',
    lines: [
      { depth: 0, formula: 'φ', justification: '…' },
      { depth: 0, formula: 'ψ', justification: '…' },
      { depth: 0, formula: 'φ ∧ ψ', justification: '∧I(1, 2)' },
    ],
  },
  {
    name: '∧E',
    title: 'Conjunction Elimination',
    citation: '∧E(m)',
    aliases: 'andE, &E, ^E',
    note: 'Extract either conjunct (φ or ψ) from φ ∧ ψ.',
    lines: [
      { depth: 0, formula: 'φ ∧ ψ', justification: '…' },
      { depth: 0, formula: 'φ', justification: '∧E(1)' },
    ],
  },
  {
    name: '→I',
    title: 'Implication Introduction',
    citation: '→I(m–n) or →I(m, n)',
    aliases: 'impI, ->I',
    note: 'Open a box assuming φ, derive ψ, close box immediately before φ → ψ.',
    lines: [
      { depth: 1, formula: 'φ', justification: 'asm' },
      { depth: 1, formula: 'ψ', justification: '…' },
      { depth: 0, formula: 'φ → ψ', justification: '→I(1–2)' },
    ],
  },
  {
    name: '→E',
    title: 'Implication Elimination (Modus Ponens)',
    citation: '→E(m, n)',
    aliases: 'impE, ->E, MP',
    note: 'From φ → ψ and φ (in either order), derive ψ.',
    lines: [
      { depth: 0, formula: 'φ → ψ', justification: '…' },
      { depth: 0, formula: 'φ', justification: '…' },
      { depth: 0, formula: 'ψ', justification: '→E(1, 2)' },
    ],
  },
  {
    name: '∨I',
    title: 'Disjunction Introduction',
    citation: '∨I(m)',
    aliases: 'orI, |I, \\/I',
    note: 'From φ, derive φ ∨ ψ or ψ ∨ φ for any formula ψ.',
    lines: [
      { depth: 0, formula: 'φ', justification: '…' },
      { depth: 0, formula: 'φ ∨ ψ', justification: '∨I(1)' },
    ],
  },
  {
    name: '∨E',
    title: 'Disjunction Elimination (Case Split)',
    citation: '∨E(k, m–n, p–q)',
    aliases: 'orE, |E, \\/E',
    note: 'From φ ∨ ψ and two boxes assuming φ and ψ that both end in χ, derive χ.',
    lines: [
      { depth: 0, formula: 'φ ∨ ψ', justification: '…' },
      { depth: 1, formula: 'φ', justification: 'asm' },
      { depth: 1, formula: 'χ', justification: '…' },
      { depth: 1, formula: 'ψ', justification: 'asm' },
      { depth: 1, formula: 'χ', justification: '…' },
      { depth: 0, formula: 'χ', justification: '∨E(1, 2–3, 4–5)' },
    ],
  },
  {
    name: '¬I',
    title: 'Negation Introduction',
    citation: '¬I(m–n) or ¬I(m, n)',
    aliases: 'notI, ~I, !I',
    note: 'Assume φ in a box and derive ⊥; conclude ¬φ right after the box.',
    lines: [
      { depth: 1, formula: 'φ', justification: 'asm' },
      { depth: 1, formula: '⊥', justification: '…' },
      { depth: 0, formula: '¬φ', justification: '¬I(1–2)' },
    ],
  },
  {
    name: '¬E / ⊥I',
    title: 'Negation Elimination / Contradiction Intro',
    citation: '¬E(m, n) or ⊥I(m, n)',
    aliases: 'notE, ~E, botI',
    note: 'From φ and ¬φ (in either order), derive ⊥.',
    lines: [
      { depth: 0, formula: 'φ', justification: '…' },
      { depth: 0, formula: '¬φ', justification: '…' },
      { depth: 0, formula: '⊥', justification: '¬E(1, 2)' },
    ],
  },
  {
    name: '¬¬E',
    title: 'Double Negation Elimination',
    citation: '¬¬E(m)',
    aliases: 'notnotE, ~~E, DNE',
    note: 'Strip a double negation: from ¬¬φ derive φ.',
    lines: [
      { depth: 0, formula: '¬¬φ', justification: '…' },
      { depth: 0, formula: 'φ', justification: '¬¬E(1)' },
    ],
  },
  {
    name: '⊥E',
    title: 'Contradiction Elimination (Ex Falso)',
    citation: '⊥E(m)',
    aliases: 'botE, _|_E, EFQ',
    note: 'From ⊥, derive any formula φ you need.',
    lines: [
      { depth: 0, formula: '⊥', justification: '…' },
      { depth: 0, formula: 'φ', justification: '⊥E(1)' },
    ],
  },
  {
    name: '⊤I',
    title: 'Verum Introduction',
    citation: '⊤I',
    aliases: 'topI, TI',
    note: 'Introduce ⊤ on any line with no premises needed.',
    lines: [{ depth: 0, formula: '⊤', justification: '⊤I' }],
  },
  {
    name: '✓',
    title: 'Tick (Reiteration)',
    citation: '✓(n)',
    aliases: 'tick(n), R(n), reit(n)',
    note: 'Copy an available earlier line (NEVER from a closed box!).',
    lines: [
      { depth: 0, formula: 'φ', justification: '…' },
      { depth: 1, formula: 'ψ', justification: 'asm' },
      { depth: 1, formula: 'φ', justification: '✓(1)' },
    ],
  },
];

export const DERIVED_RULES_LIST: RuleDoc[] = [
  {
    name: '¬¬I',
    title: 'Double Negation Introduction',
    citation: '¬¬I(m)',
    aliases: 'notnotI, ~~I, DNI',
    note: 'From φ, derive ¬¬φ.',
    lines: [
      { depth: 0, formula: 'φ', justification: '…' },
      { depth: 0, formula: '¬¬φ', justification: '¬¬I(1)' },
    ],
  },
  {
    name: 'MT',
    title: 'Modus Tollens',
    citation: 'MT(m, n)',
    aliases: 'mt',
    note: 'From φ → ψ and ¬ψ (in either order), derive ¬φ.',
    lines: [
      { depth: 0, formula: 'φ → ψ', justification: '…' },
      { depth: 0, formula: '¬ψ', justification: '…' },
      { depth: 0, formula: '¬φ', justification: 'MT(1, 2)' },
    ],
  },
  {
    name: 'PC',
    title: 'Proof by Contradiction',
    citation: 'PC(m–n) or PC(m, n)',
    aliases: 'pc, RAA, PBC',
    note: 'Assume ¬φ in a box, derive ⊥, conclude φ (combines ¬I + ¬¬E).',
    lines: [
      { depth: 1, formula: '¬φ', justification: 'asm' },
      { depth: 1, formula: '⊥', justification: '…' },
      { depth: 0, formula: 'φ', justification: 'PC(1–2)' },
    ],
  },
  {
    name: '↔I',
    title: 'Biconditional Introduction',
    citation: '↔I(m, n)',
    aliases: 'iffI, <->I',
    note: 'From φ → ψ and ψ → φ, derive φ ↔ ψ.',
    lines: [
      { depth: 0, formula: 'φ → ψ', justification: '…' },
      { depth: 0, formula: 'ψ → φ', justification: '…' },
      { depth: 0, formula: 'φ ↔ ψ', justification: '↔I(1, 2)' },
    ],
  },
  {
    name: '↔E',
    title: 'Biconditional Elimination',
    citation: '↔E(m, n)',
    aliases: 'iffE, <->E',
    note: 'From φ ↔ ψ and φ derive ψ (or from φ ↔ ψ and ψ derive φ).',
    lines: [
      { depth: 0, formula: 'φ ↔ ψ', justification: '…' },
      { depth: 0, formula: 'φ', justification: '…' },
      { depth: 0, formula: 'ψ', justification: '↔E(1, 2)' },
    ],
  },
  {
    name: 'LEM / Lemma',
    title: 'Law of Excluded Middle',
    citation: 'Lemma or LEM',
    aliases: 'lemma, lem, TND',
    note: 'Quote φ ∨ ¬φ for any chosen formula φ — great before a ∨E case split.',
    lines: [{ depth: 0, formula: 'φ ∨ ¬φ', justification: 'Lemma' }],
  },
];

export interface RulesCheatSheetProps {
  collapsible?: boolean;
  defaultOpen?: boolean;
  primitiveOnly?: boolean;
}

export const RulesCheatSheet: React.FC<RulesCheatSheetProps> = ({
  collapsible = true,
  defaultOpen = false,
  primitiveOnly = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const [tab, setTab] = useState<'all' | 'primitive' | 'derived'>(primitiveOnly ? 'primitive' : 'all');

  const showPrimitive = tab === 'all' || tab === 'primitive';
  const showDerived = !primitiveOnly && (tab === 'all' || tab === 'derived');

  const content = (
    <div className="rules-sheet-body">
      <div className="rules-sheet-head">
        <p className="rules-scope-note">
          <strong>Box scoping rule:</strong> nothing inside a closed box can ever be cited
          afterwards. The line immediately after a box must apply the rule closing that box.
        </p>
        {!primitiveOnly && (
          <div className="segmented" role="tablist" aria-label="Filter rules">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'all'}
              className={`seg-btn ${tab === 'all' ? 'is-active' : ''}`}
              onClick={() => setTab('all')}
            >
              All ({PRIMITIVE_RULES.length + DERIVED_RULES_LIST.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'primitive'}
              className={`seg-btn ${tab === 'primitive' ? 'is-active' : ''}`}
              onClick={() => setTab('primitive')}
            >
              Primitive ({PRIMITIVE_RULES.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'derived'}
              className={`seg-btn ${tab === 'derived' ? 'is-active' : ''}`}
              onClick={() => setTab('derived')}
            >
              Derived ({DERIVED_RULES_LIST.length})
            </button>
          </div>
        )}
      </div>

      {showPrimitive && (
        <section className="rules-group" aria-label="Primitive rules">
          <h3 className="rules-group-title">Primitive Rules</h3>
          <div className="rules-grid">
            {PRIMITIVE_RULES.map((rule) => (
              <article key={rule.name} className="rule-card">
                <header className="rule-card-head">
                  <span className="rule-badge mono">{rule.name}</span>
                  <span className="rule-title">{rule.title}</span>
                </header>
                <StaticFitchProof lines={rule.lines} compact />
                <p className="rule-cite">
                  <strong>Cite:</strong> <code className="mono">{rule.citation}</code>
                </p>
                <p className="rule-aliases">
                  <strong>ASCII:</strong> <code className="mono">{rule.aliases}</code>
                </p>
                <p className="rule-note">{rule.note}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {showDerived && (
        <section className="rules-group" aria-label="Derived rules">
          <h3 className="rules-group-title">Derived Rules (Allowed on Exercise 3 &amp; Exams)</h3>
          <div className="rules-grid">
            {DERIVED_RULES_LIST.map((rule) => (
              <article key={rule.name} className="rule-card">
                <header className="rule-card-head">
                  <span className="rule-badge rule-badge-derived mono">{rule.name}</span>
                  <span className="rule-title">{rule.title}</span>
                </header>
                <StaticFitchProof lines={rule.lines} compact />
                <p className="rule-cite">
                  <strong>Cite:</strong> <code className="mono">{rule.citation}</code>
                </p>
                <p className="rule-aliases">
                  <strong>ASCII:</strong> <code className="mono">{rule.aliases}</code>
                </p>
                <p className="rule-note">{rule.note}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );

  if (!collapsible) {
    return <div className="rules-sheet is-expanded">{content}</div>;
  }

  return (
    <aside className="rules-sheet is-collapsible" aria-label="Natural deduction rules reference">
      <button
        type="button"
        className="rules-toggle"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span>
          <strong>Rules Cheat Sheet</strong> — Imperial primitive &amp; derived rules
        </span>
        <span className="rules-toggle-icon mono" aria-hidden="true">
          {open ? '− Hide' : '+ Show'}
        </span>
      </button>
      {open && content}
    </aside>
  );
};
