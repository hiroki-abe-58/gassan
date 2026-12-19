import { useState, type ReactNode } from 'react';

import { Badge, KanbanBoard, Phrase, type KanbanColumn } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

/** 列ごとの、はじめのカード（カードの番号）。 */
const START: readonly (readonly number[])[] = [[0, 1, 2], [3, 4], [5], []];
/** 急ぎのカード（カードの番号）。印の色を変える。 */
const URGENT: ReadonlySet<number> = new Set([1, 4]);

export default function KanbanTasks(): ReactNode {
  const t = useDemoText('kanbanTasks');
  const names = t.columns;
  const titles = t.titles;
  const tags = t.tags;
  const owners = t.owners;
  // 並びはカードの番号で持つ
  const [cards, setCards] = useState(START);
  const [last, setLast] = useState<{ card: number; column: number } | null>(null);
  const columns: KanbanColumn<number>[] = names.map((label, index) => ({ id: String(index), label, items: cards[index] ?? [] }));
  const titleOf = (card: number): string => titles[card] ?? '';

  return (
    <div className="s-kanban-demo">
      <KanbanBoard
        label={t.label}
        columns={columns}
        itemKey={(card) => String(card)}
        itemLabel={titleOf}
        renderItem={(card) => (
          <div className="s-kanban-task">
            <strong>
              <Phrase>{titleOf(card)}</Phrase>
            </strong>
            <span className="s-kanban-meta">
              <Badge tone={URGENT.has(card) ? 'warning' : 'neutral'}>{tags[card]}</Badge>
              <span>{owners[card]}</span>
            </span>
          </div>
        )}
        onMove={(next, move) => {
          setCards(next.map((column) => column.items));
          setLast({ card: Number(move.id), column: Number(move.to.column) });
        }}
      />
      <p className="s-demo-note">
        <Phrase>{last ? fmt(t.moved, titleOf(last.card), names[last.column] ?? '') : t.hint}</Phrase>
      </p>
    </div>
  );
}
