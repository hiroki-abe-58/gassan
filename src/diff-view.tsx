import { useMemo, useState, type ReactNode } from 'react';

import { Button } from './button';
import { diffLines, type DiffLine } from './internal/diff';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface DiffViewProps extends DataAttributes {
  /** 変更前の文字列。 */
  before: string;
  /** 変更後の文字列。 */
  after: string;
  /** 何の差分か（読み上げる名前。「利用規約の変更」など）。 */
  label: string;
  /** 変わった行の前後に残す、変わらない行の数。既定 3。`Infinity` で、はじめから全部の行を出す。 */
  context?: number;
  className?: string;
}

/** 表の 1 行。行そのものか、省いた行の数。 */
type Row = DiffLine | { skipped: number };

/** 変わった行から context 行より離れた、変わらない行を省く。 */
function rowsOf(lines: readonly DiffLine[], context: number): Row[] {
  // それぞれの行から、いちばん近い変わった行までの行数
  const distance = lines.map(() => Infinity);
  let last = -Infinity;
  lines.forEach((line, index) => {
    if (line.type !== 'same') last = index;
    distance[index] = index - last;
  });
  last = Infinity;
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (lines[index]?.type !== 'same') last = index;
    distance[index] = Math.min(distance[index] ?? Infinity, last - index);
  }
  const rows: Row[] = [];
  let skipped = 0;
  lines.forEach((line, index) => {
    if ((distance[index] ?? Infinity) > context) {
      skipped += 1;
      return;
    }
    if (skipped > 0) rows.push({ skipped });
    skipped = 0;
    rows.push(line);
  });
  if (skipped > 0) rows.push({ skipped });
  return rows;
}

/** 行の内容。足した所は ins、消した所は del（行の中の違いがあればそこだけ、無ければ行の全部）。 */
function content(line: DiffLine): ReactNode {
  if (line.type === 'same') return line.text;
  const Mark = line.type === 'added' ? 'ins' : 'del';
  if (!line.spans) return <Mark>{line.text}</Mark>;
  return line.spans.map((span, index) =>
    span.changed ? (
      <Mark key={index} className="g-diff-mark">
        {span.text}
      </Mark>
    ) : (
      span.text
    ),
  );
}

/**
 * 2 つの文字列の違いを、行ごとに見せる。U-79。
 *
 * 行番号（変更前・変更後）・印（+ / −）・内容の表。足した行と消した行は、地の色と印の両方で示し（色だけにしない）、
 * 読み上げには「追加」「削除」と伝える。消した行と足した行が組になる所は、行の中の違う語も塗る。変わった所から離れた行は
 * 省き、行数だけを出す（ボタンで、全部の行を出せる）。内容は折り返す（横にスクロールさせない）。
 */
export function DiffView({ before, after, label, context = 3, className, ...rest }: DiffViewProps): ReactNode {
  const labels = useLabels();
  const [all, setAll] = useState(false);
  const lines = useMemo(() => diffLines(before, after), [before, after]);
  const short = useMemo(() => rowsOf(lines, context), [lines, context]);
  const added = lines.filter((line) => line.type === 'added').length;
  const removed = lines.filter((line) => line.type === 'removed').length;
  const changed = added + removed > 0;
  const hasSkipped = short.some((row) => 'skipped' in row);
  const rows: readonly Row[] = all ? lines : short;

  return (
    <div {...domPassthrough(rest, 'DiffView')} className={cx('g-diff', className)} role="group" aria-label={label}>
      <div className="g-diff-bar">
        <p className="g-diff-summary">{changed ? labels.diffSummary(added, removed) : labels.diffNone}</p>
        {changed && hasSkipped ? (
          <Button size="sm" variant="tertiary" onClick={() => setAll((value) => !value)}>
            {all ? labels.diffShowChanges : labels.diffShowAll}
          </Button>
        ) : null}
      </div>
      {changed ? (
        <table className="g-diff-table">
          <thead className="g-sr-only">
            <tr>
              <th scope="col">{labels.diffBeforeLine}</th>
              <th scope="col">{labels.diffAfterLine}</th>
              <th scope="col">{labels.diffChange}</th>
              <th scope="col">{labels.diffContent}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) =>
              'skipped' in row ? (
                <tr key={index} className="g-diff-gap">
                  <td colSpan={4}>{labels.diffSkipped(row.skipped)}</td>
                </tr>
              ) : (
                <tr key={index} data-kind={row.type}>
                  <td className="g-diff-num">{row.before}</td>
                  <td className="g-diff-num">{row.after}</td>
                  <td className="g-diff-sign">
                    {row.type === 'same' ? null : (
                      <>
                        <span aria-hidden="true">{row.type === 'added' ? '+' : '−'}</span>
                        <span className="g-sr-only">{row.type === 'added' ? labels.diffAdded : labels.diffRemoved}</span>
                      </>
                    )}
                  </td>
                  <td className="g-diff-text">{content(row)}</td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      ) : null}
    </div>
  );
}
