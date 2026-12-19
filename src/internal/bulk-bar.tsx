import type { ReactNode } from 'react';

import { Button } from '../button';
import { useLabels } from '../labels';
import { usePhrase } from '../phrase';

/**
 * 選んだ数と、選んだものへの操作の帯（データの表・ファイルの一覧）。「選択を解除」で空にする。
 * 数の読み上げは、いつも置いてある role="status" の領域で別に行う（出し入れする帯では読まれないことがある）。
 */
export function BulkBar({ count, actions, onClear }: { count: number; actions?: ReactNode; onClear: () => void }): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  return (
    <div className="g-data-table-bulk">
      <p className="g-data-table-count">{phrase(labels.selectedCount(count))}</p>
      {actions ? <div className="g-data-table-bulk-actions">{actions}</div> : null}
      <Button variant="tertiary" size="sm" onClick={onClear}>
        {labels.clearSelection}
      </Button>
    </div>
  );
}
