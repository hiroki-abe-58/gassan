import { useState, type ReactNode } from 'react';

import { Phrase, SortableList } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

export default function SortableSteps(): ReactNode {
  const t = useDemoText('sortableSteps');
  const titles = t.titles;
  const notes = t.notes;
  // 並びは手順の番号で持つ
  const [order, setOrder] = useState(() => titles.map((_, index) => index));
  const [last, setLast] = useState<{ step: number; to: number } | null>(null);
  const titleOf = (step: number): string => titles[step] ?? '';

  return (
    <div className="s-sortable-demo">
      {/* t:items */}
      <SortableList
        label={t.label}
        items={order}
        itemKey={(step) => String(step)}
        itemLabel={titleOf}
        renderItem={(step, index) => (
          <div className="s-sortable-step">
            <span className="s-sortable-number">{index + 1}</span>
            <span className="s-sortable-text">
              <strong>
                <Phrase>{titleOf(step)}</Phrase>
              </strong>
              <span>
                <Phrase>{notes[step] ?? ''}</Phrase>
              </span>
            </span>
          </div>
        )}
        onReorder={(next, move) => {
          setOrder(next);
          setLast({ step: Number(move.id), to: move.to });
        }}
      />
      <p className="s-demo-note">
        <Phrase>{last ? fmt(t.moved, titleOf(last.step), String(last.to + 1)) : t.hint}</Phrase>
      </p>
    </div>
  );
}
