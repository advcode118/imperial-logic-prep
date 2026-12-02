import React from 'react';
import { Link } from 'react-router-dom';
import { DRILLS, getDrillsForModule } from '../content/drills';
import { MODULES } from '../content/modules';
import { useAppState } from '../state/progress';

export const HomePage: React.FC = () => {
  const { progress, resetProgress } = useAppState();

  const totalDrills = DRILLS.length;
  const totalSolved = DRILLS.filter((d) => progress.solved[d.id]).length;
  const overallPct = totalDrills > 0 ? Math.round((totalSolved / totalDrills) * 100) : 0;

  // Smart "Continue" target: last visited, or first unsolved drill, or Module 1
  let continueTo = `/m/${MODULES[0]!.id}`;
  let continueLabel = 'Start Module 1';

  if (progress.lastVisited?.moduleId) {
    if (progress.lastVisited.drillId) {
      continueTo = `/m/${progress.lastVisited.moduleId}/d/${progress.lastVisited.drillId}`;
      continueLabel = 'Continue where you left off';
    } else {
      continueTo = `/m/${progress.lastVisited.moduleId}`;
      continueLabel = 'Continue last module';
    }
  } else {
    const firstUnsolved = DRILLS.find((d) => !progress.solved[d.id]);
    if (firstUnsolved && totalSolved > 0) {
      continueTo = `/m/${firstUnsolved.moduleId}/d/${firstUnsolved.id}`;
      continueLabel = `Next unsolved: ${firstUnsolved.title}`;
    }
  }

  return (
    <div className="page-home">
      <section className="hero">
        <p className="eyebrow">Imperial COMP40018 · Autumn Term · Propositional Logic</p>
        <h1 className="hero-title">Quick lessons &amp; drills for Propositional Logic.</h1>
        <p className="hero-lead">
          Crisp summaries and machine-checked drills covering Imperial syntax, truth tables,
          equivalences, CNF/DNF, and Fitch natural deduction. Zero fluff, zero backend.
        </p>

        <div className="hero-actions">
          <Link to={continueTo} className="btn btn-primary">
            {continueLabel} →
          </Link>
          <Link to="/prover" className="btn btn-secondary">
            Open Fitch Prover Sandbox
          </Link>
          <Link to="/rules" className="btn btn-ghost">
            Rules Cheat Sheet
          </Link>
        </div>

        <div className="overall-progress" aria-label="Overall drill progress">
          <div className="progress-row">
            <span>
              <strong>{totalSolved}</strong> of <strong>{totalDrills}</strong> drills solved (
              {overallPct}%)
            </span>
            {totalSolved > 0 && (
              <button
                type="button"
                className="link-reset"
                onClick={() => {
                  if (window.confirm('Reset all saved drill progress on this browser?')) {
                    resetProgress();
                  }
                }}
              >
                Reset progress
              </button>
            )}
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={overallPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall mastery percentage"
          >
            <div className="progress-fill" style={{ width: `${overallPct}%` }} />
          </div>
        </div>
      </section>

      <section className="modules-section" aria-labelledby="modules-heading">
        <h2 id="modules-heading" className="section-heading">
          5 Modules
        </h2>
        <div className="module-grid">
          {MODULES.map((mod) => {
            const drills = getDrillsForModule(mod.id);
            const solved = drills.filter((d) => progress.solved[d.id]).length;
            const pct = drills.length > 0 ? Math.round((solved / drills.length) * 100) : 0;
            const complete = drills.length > 0 && solved === drills.length;

            return (
              <article key={mod.id} className="module-card">
                <div className="module-card-top">
                  <span className="module-num mono">Module {mod.number}</span>
                  <span className="module-time">~{mod.estimatedMinutes} min</span>
                </div>
                <h3 className="module-card-title">
                  <Link to={`/m/${mod.id}`} className="module-card-link">
                    {mod.title}
                  </Link>
                </h3>
                <p className="module-card-tagline">{mod.tagline}</p>

                <div className="module-card-footer">
                  <div className="module-mastery">
                    <span className={`status-badge ${complete ? 'status-good' : solved > 0 ? 'status-warn' : 'status-neutral'}`}>
                      {complete ? '✓ Mastered' : `${solved}/${drills.length} solved (${pct}%)`}
                    </span>
                  </div>
                  <div className="progress-track progress-track-sm" aria-hidden="true">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="how-to-use" aria-labelledby="how-heading">
        <h2 id="how-heading" className="section-heading">
          How to use this guide
        </h2>
        <ol className="how-list">
          <li>
            <strong>Read fast:</strong> each module lesson takes 6–8 minutes and sticks strictly to
            Imperial COMP40018 notation (<code>¬ ∧ ∨ → ↔ ⊥ ⊤ ⊨ ⊢</code>) and Fitch boxes.
          </li>
          <li>
            <strong>Drill immediately:</strong> every answer is checked live in your browser — ASCII
            shortcuts like <code>-&gt;</code>, <code>~</code>, <code>&amp;</code>, and{' '}
            <code>impI(2-5)</code> work everywhere.
          </li>
          <li>
            <strong>Navigate by keyboard:</strong> inside drills, press <kbd>[</kbd> and{' '}
            <kbd>]</kbd> for previous/next; in the Fitch prover, press <kbd>Enter</kbd> for a new
            line and <kbd>Tab</kbd> / <kbd>Shift+Tab</kbd> to open or close boxes.
          </li>
        </ol>
      </section>
    </div>
  );
};
