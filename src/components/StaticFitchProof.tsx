import React from 'react';
import { parseJustification, ProofLine } from '../logic/fitch';

export interface StaticFitchProofProps {
  lines: ProofLine[];
  sequent?: string;
  caption?: string;
  highlightLine?: number;
  highlightTone?: 'bad' | 'good' | 'accent';
  compact?: boolean;
}

export interface BoxEdge {
  opensAtDepth: number | null;
  closesAtDepths: number[];
  isAsmLine: boolean;
}

/** One horizontal slice of every enclosing assumption box, stacked to form nested bordered boxes. */
export const FitchBoxSegments: React.FC<{ depth: number; edge: BoxEdge }> = ({ depth, edge }) => (
  <>
    {Array.from({ length: depth }, (_, k) => k + 1).map((d) => (
      <span
        key={d}
        aria-hidden="true"
        className={`fitch-box-seg ${edge.opensAtDepth === d ? 'seg-open' : ''} ${edge.closesAtDepths.includes(d) ? 'seg-close' : ''} ${d === depth && edge.isAsmLine ? 'seg-asm' : ''}`}
        style={{ '--d': d } as React.CSSProperties}
      />
    ))}
  </>
);

export function computeBoxEdges(lines: ProofLine[]): Array<{
  opensAtDepth: number | null;
  closesAtDepths: number[];
  isAsmLine: boolean;
}> {
  return lines.map((line, i) => {
    const prev = lines[i - 1];
    const next = lines[i + 1];
    const parsed = parseJustification(line.justification);
    const isAsm = parsed.ok && parsed.value.rule === 'asm';
    const nextParsed = next ? parseJustification(next.justification) : null;
    const nextIsAsm = Boolean(nextParsed?.ok && nextParsed.value.rule === 'asm');

    const prevDepth = prev ? prev.depth : 0;
    const opensAtDepth =
      line.depth > prevDepth || (isAsm && line.depth >= 1 && line.depth === prevDepth)
        ? line.depth
        : null;

    const closesAtDepths: number[] = [];
    const nextDepth = next ? next.depth : 0;
    if (line.depth > nextDepth) {
      for (let d = line.depth; d > nextDepth; d--) {
        closesAtDepths.push(d);
      }
    } else if (next && nextIsAsm && next.depth === line.depth && line.depth >= 1) {
      closesAtDepths.push(line.depth);
    }

    return { opensAtDepth, closesAtDepths, isAsmLine: isAsm };
  });
}

export const StaticFitchProof: React.FC<StaticFitchProofProps> = ({
  lines,
  sequent,
  caption,
  highlightLine,
  highlightTone = 'bad',
  compact = false,
}) => {
  const edges = computeBoxEdges(lines);

  return (
    <figure className={`fitch-static ${compact ? 'is-compact' : ''}`}>
      {(sequent || caption) && (
        <figcaption className="fitch-caption">
          {caption && <span className="fitch-caption-text">{caption}</span>}
          {sequent && <code className="mono fitch-sequent">{sequent}</code>}
        </figcaption>
      )}
      <div className="fitch-lines" role="list" aria-label={caption ?? 'Fitch natural deduction proof'}>
        {lines.map((line, idx) => {
          const lineNo = idx + 1;
          const edge = edges[idx]!;
          const isHighlighted = highlightLine === lineNo;

          return (
            <div
              key={lineNo}
              role="listitem"
              className={`fitch-row ${isHighlighted ? `is-hl-${highlightTone}` : ''}`}
            >
              <span className="fitch-gutter mono" aria-label={`Line ${lineNo}`}>
                {lineNo}.
              </span>
              <div className="fitch-body" style={{ '--depth': line.depth } as React.CSSProperties}>
                <FitchBoxSegments depth={line.depth} edge={edge} />
                <span className="fitch-formula mono">{line.formula}</span>
              </div>
              <span className="fitch-just mono">{line.justification}</span>
            </div>
          );
        })}
      </div>
    </figure>
  );
};
