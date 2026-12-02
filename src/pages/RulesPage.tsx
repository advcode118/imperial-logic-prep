import React from 'react';
import { Link } from 'react-router-dom';
import { RulesCheatSheet } from '../components/RulesCheatSheet';

export const RulesPage: React.FC = () => {
  return (
    <div className="page-rules">
      <header className="page-header">
        <p className="eyebrow">Reference</p>
        <h1 className="page-title">Imperial COMP40018 Natural Deduction Rules</h1>
        <p className="page-lead">
          Every primitive and derived Fitch rule accepted on Exercise 3 and exams, with exact
          Imperial citation syntax and ASCII aliases accepted by the prover.
        </p>
        <div className="hero-actions">
          <Link to="/prover" className="btn btn-primary">
            Try them in the Prover Sandbox →
          </Link>
        </div>
      </header>

      <section className="citation-guide callout callout-note" aria-label="Citation formats">
        <p className="callout-title">
          <strong>Accepted citation formats</strong>
        </p>
        <p className="callout-body">
          Box ranges accept hyphens (<code>→I(2-5)</code>), en-dashes (<code>→I(2–5)</code>), and
          the lecture slides&apos; comma form (<code>→I(2, 5)</code>, <code>¬I(1, 3)</code>,{' '}
          <code>PC(1, 3)</code>). Tick accepts <code>✓(3)</code>, <code>tick(3)</code>,{' '}
          <code>R(3)</code>, or <code>reit(3)</code>. Do NOT use semantic equivalence laws to
          rewrite formulas inside natural deduction proofs.
        </p>
      </section>

      <RulesCheatSheet collapsible={false} />
    </div>
  );
};
