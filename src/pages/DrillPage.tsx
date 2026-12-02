import React, { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DrillRunner } from '../components/DrillRunner';
import { getDrillById, getDrillsForModule } from '../content/drills';
import { getModuleById } from '../content/modules';
import { useAppState } from '../state/progress';
import { NotFoundPage } from './NotFoundPage';

export const DrillPage: React.FC = () => {
  const { moduleId, drillId } = useParams<{ moduleId: string; drillId: string }>();
  const navigate = useNavigate();
  const { recordVisit } = useAppState();

  const mod = moduleId ? getModuleById(moduleId) : undefined;
  const drill = moduleId && drillId ? getDrillById(moduleId, drillId) : undefined;
  const moduleDrills = mod ? getDrillsForModule(mod.id) : [];
  const currentIdx = drill ? moduleDrills.findIndex((d) => d.id === drill.id) : -1;
  const prevDrill = currentIdx > 0 ? moduleDrills[currentIdx - 1] : undefined;
  const nextDrill =
    currentIdx >= 0 && currentIdx < moduleDrills.length - 1
      ? moduleDrills[currentIdx + 1]
      : undefined;

  useEffect(() => {
    if (mod && drill) {
      recordVisit(mod.id, drill.id);
    }
  }, [mod, drill, recordVisit]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '[' && prevDrill && mod) {
        e.preventDefault();
        navigate(`/m/${mod.id}/d/${prevDrill.id}`);
      } else if (e.key === ']' && nextDrill && mod) {
        e.preventDefault();
        navigate(`/m/${mod.id}/d/${nextDrill.id}`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prevDrill, nextDrill, mod, navigate]);

  if (!mod || !drill) return <NotFoundPage />;

  return (
    <div className="page-drill">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Modules</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/m/${mod.id}`}>
          Module {mod.number}: {mod.shortTitle}
        </Link>
        <span aria-hidden="true">/</span>
        <span>
          Drill {currentIdx + 1} of {moduleDrills.length}
        </span>
      </nav>

      <div className="drill-top-bar">
        <span className="muted-text">
          Keyboard: <kbd>[</kbd> previous · <kbd>]</kbd> next
        </span>
        <Link to={`/m/${mod.id}`} className="btn btn-ghost btn-sm">
          ← Back to lesson
        </Link>
      </div>

      <DrillRunner drill={drill} headingLevel="h1" />

      <nav className="pager-nav" aria-label="Drill navigation">
        {prevDrill ? (
          <Link to={`/m/${mod.id}/d/${prevDrill.id}`} className="btn btn-ghost">
            ← Prev: {prevDrill.title}
          </Link>
        ) : (
          <Link to={`/m/${mod.id}`} className="btn btn-ghost">
            ← Lesson overview
          </Link>
        )}

        {nextDrill ? (
          <Link to={`/m/${mod.id}/d/${nextDrill.id}`} className="btn btn-primary">
            Next: {nextDrill.title} →
          </Link>
        ) : (
          <Link to="/" className="btn btn-primary">
            All modules →
          </Link>
        )}
      </nav>
    </div>
  );
};
