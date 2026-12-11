import { diffLines } from '../../lib/diffLines.ts';

interface DiffViewProps {
  before: string;
  after: string;
}

const MARK: Record<'same' | 'add' | 'del', string> = {
  same: ' ',
  add: '+',
  del: '−',
};

const LABEL: Record<'same' | 'add' | 'del', string> = {
  same: 'unchanged',
  add: 'added',
  del: 'removed',
};

/** Inline diff. A side-by-side diff does not fit a phone, which is where sessions happen. */
export function DiffView({ before, after }: DiffViewProps) {
  const rows = diffLines(before, after);

  return (
    <div className="diff-wrap">
      <p className="diff-legend">
        <span className="legend-del">− removed</span>
        <span className="legend-add">+ added</span>
      </p>
      <div className="diff" role="table" aria-label="Change, removed lines then added lines">
        {rows.map((row, index) => (
          <div key={index} className={`diff-row diff-${row.kind}`} role="row">
            <span className="diff-mark" aria-hidden="true">
              {MARK[row.kind]}
            </span>
            <span className="diff-text" role="cell">
              <span className="sr-only">{LABEL[row.kind]}: </span>
              {row.text === '' ? ' ' : row.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
