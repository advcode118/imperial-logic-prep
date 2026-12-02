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
          const rails = Array.from({ length: line.depth }, (_, k) => k + 1);

          return (
            <div
              key={lineNo}
              role="listitem"
              className={`fitch-row ${isHighlighted ? `is-hl-${highlightTone}` : ''}`}
            >
              <span className="fitch-gutter mono" aria-label={`Line ${lineNo}`}>
                {lineNo}.
              </span>
              <div className="fitch-body">
                {rails.map((d) => {
                  const isInnermost = d === line.depth;
                  const opens = edge.opensAtDepth === d;
                  const closes = edge.closesAtDepths.includes(d);
                  return (
                    <span
                      key={d}
                      className={`fitch-rail ${opens ? 'rail-open' : ''} ${closes ? 'rail-close' : ''} ${isInnermost ? 'rail-inner' : ''}`}
                      aria-hidden="true"
                    />
                  );
                })}
                <div
                  className={`fitch-cell ${line.depth > 0 ? 'in-box' : ''} ${edge.opensAtDepth === line.depth ? 'box-top' : ''} ${edge.closesAtDepths.includes(line.depth) ? 'box-bottom' : ''} ${edge.isAsmLine ? 'is-asm' : ''}`}
                >
                  <span className="fitch-formula mono">{line.formula}</span>
                  <span className="fitch-just mono">{line.justification}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </figure>
  );
};
