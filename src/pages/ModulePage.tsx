import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StaticFitchProof } from '../components/StaticFitchProof';
import { getDrillsForModule } from '../content/drills';
import { getModuleById, MODULES } from '../content/modules';
import { LessonBlock } from '../content/types';
import { useAppState } from '../state/progress';
import { NotFoundPage } from './NotFoundPage';

const renderBlock = (block: LessonBlock, idx: number) => {
  switch (block.type) {
    case 'p':
      return (
        <p key={idx} className="lesson-p">
          {block.text}
        </p>
      );
    case 'bullets':
      return (
        <ul key={idx} className="lesson-list">
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    case 'callout':
      return (
        <aside key={idx} className={`callout callout-${block.tone}`}>
          <p className="callout-title">
            <strong>{block.title}</strong>
          </p>
          <p className="callout-body">{block.text}</p>
        </aside>
      );
    case 'table':
      return (
        <div key={idx} className="table-scroll">
          <table className="lesson-table">
            {block.table.caption && <caption>{block.table.caption}</caption>}
            <thead>
              <tr>
                {block.table.headers.map((h, i) => (
                  <th key={i} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.table.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'fitch':
      return (
        <StaticFitchProof
          key={idx}
          caption={block.caption}
          sequent={block.sequent}
          lines={block.lines}
        />
      );
    case 'code':
      return (
        <figure key={idx} className="lesson-code-figure">
          {block.caption && <figcaption className="lesson-code-caption mono">{block.caption}</figcaption>}
          <pre className="lesson-code mono">
            <code>{block.content}</code>
          </pre>
        </figure>
      );
  }
};

export const ModulePage: React.FC = () => {
  const { moduleId } = useParams<{ moduleId: string }>();
  const { progress, recordVisit } = useAppState();
  const mod = moduleId ? getModuleById(moduleId) : undefined;

  useEffect(() => {
    if (mod) recordVisit(mod.id);
  }, [mod, recordVisit]);

  if (!mod) return <NotFoundPage />;

  const drills = getDrillsForModule(mod.id);
  const solvedCount = drills.filter((d) => progress.solved[d.id]).length;
  const pct = drills.length > 0 ? Math.round((solvedCount / drills.length) * 100) : 0;
  const firstUnsolved = drills.find((d) => !progress.solved[d.id]) ?? drills[0];

  const modIndex = MODULES.findIndex((m) => m.id === mod.id);
  const prevMod = modIndex > 0 ? MODULES[modIndex - 1] : undefined;
  const nextMod = modIndex < MODULES.length - 1 ? MODULES[modIndex + 1] : undefined;

  return (
    <div className="page-module">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Modules</Link>
        <span aria-hidden="true">/</span>
        <span>Module {mod.number}</span>
      </nav>

      <header className="module-header">
        <div className="module-header-meta">
          <span className="pill-tag mono">Module {mod.number}</span>
          <span className="module-time">~{mod.estimatedMinutes} min read</span>
          <span className={`status-badge ${solvedCount === drills.length ? 'status-good' : 'status-neutral'}`}>
            {solvedCount}/{drills.length} drills solved ({pct}%)
          </span>
        </div>
        <h1 className="page-title">{mod.title}</h1>
        <p className="page-lead">{mod.tagline}</p>

        <div className="objectives-box">
          <h2 className="objectives-title">What you will master</h2>
          <ul className="objectives-list">
            {mod.objectives.map((obj, i) => (
              <li key={i}>{obj}</li>
            ))}
          </ul>
        </div>
      </header>

      <article className="lesson-article">
        {mod.sections.map((section, sIdx) => (
          <section key={sIdx} className="lesson-section">
            <h2 className="lesson-heading">{section.heading}</h2>
            {section.blocks.map((block, bIdx) => renderBlock(block, bIdx))}
          </section>
        ))}
      </article>

      <section className="module-drills" aria-labelledby="module-drills-heading">
        <div className="module-drills-head">
          <div>
            <h2 id="module-drills-heading" className="section-heading">
              Practice Drills ({solvedCount}/{drills.length} solved)
            </h2>
            <p className="muted-text">
              Every drill is machine-graded right here in your browser.
            </p>
          </div>
          {firstUnsolved && (
            <Link to={`/m/${mod.id}/d/${firstUnsolved.id}`} className="btn btn-primary">
              {solvedCount === 0 ? 'Start drills' : 'Continue drills'} →
            </Link>
          )}
        </div>

        <ol className="drill-index-list">
          {drills.map((drill, idx) => {
            const solved = Boolean(progress.solved[drill.id]);
            const attempted = Boolean(progress.attempted[drill.id]);
            return (
              <li key={drill.id} className="drill-index-item">
                <Link to={`/m/${mod.id}/d/${drill.id}`} className="drill-index-link">
                  <span className="drill-index-num mono">{idx + 1}.</span>
                  <span className="drill-index-title">{drill.title}</span>
                  <span className="drill-index-kind pill-tag">{drill.kind}</span>
                  <span
                    className={`status-badge ${solved ? 'status-good' : attempted ? 'status-warn' : 'status-neutral'}`}
                  >
                    {solved ? '✓ Solved' : attempted ? 'Attempted' : 'Start'}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <nav className="pager-nav" aria-label="Module navigation">
        {prevMod ? (
          <Link to={`/m/${prevMod.id}`} className="btn btn-ghost">
            ← Module {prevMod.number}: {prevMod.shortTitle}
          </Link>
        ) : (
          <span />
        )}
        {nextMod && (
          <Link to={`/m/${nextMod.id}`} className="btn btn-secondary">
            Module {nextMod.number}: {nextMod.shortTitle} →
          </Link>
        )}
      </nav>
    </div>
  );
};
