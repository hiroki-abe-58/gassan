import { useState, type ReactNode } from 'react';

import { Phrase, ScrollArea, SortableList } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

export default function SortableColumns(): ReactNode {
  const t = useDemoText('sortableColumns');
  const names = t.columns;
  // 並びは列の番号で持つ
  const [order, setOrder] = useState(() => names.map((_, index) => index));
  const nameOf = (column: number): string => names[column] ?? '';

  return (
    <div className="s-sortable-demo">
      {/* t:scroll */}
      <ScrollArea orientation="horizontal" className="s-sortable-strip">
        <SortableList
          label={t.label}
          orientation="horizontal"
          items={order}
          itemKey={(column) => String(column)}
          itemLabel={nameOf}
          renderItem={(column) => <span className="s-sortable-chip">{nameOf(column)}</span>}
          onReorder={(next) => setOrder(next)}
        />
      </ScrollArea>
      <p className="s-demo-note">
        <Phrase>{fmt(t.order, order.map(nameOf).join(' → '))}</Phrase>
      </p>
    </div>
  );
}
