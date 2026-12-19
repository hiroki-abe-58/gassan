import { useId, type ReactNode } from 'react';

import { warnDuplicateKeys } from './internal/dom';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { placeOf, ReorderGripMark, useReorder } from './reorder';
import { ScrollArea } from './scroll-area';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface KanbanColumn<T> {
  /** 列を見分ける値。一意にする。 */
  id: string;
  /** 列の名前（「未着手」「進行中」）。 */
  label: string;
  items: readonly T[];
}

export interface KanbanMove {
  /** 動かしたカードの itemKey。 */
  id: string;
  /** 動かす前と後の列と位置（0 から）。 */
  from: { column: string; index: number };
  to: { column: string; index: number };
}

export interface KanbanBoardProps<T> extends DataAttributes {
  /** 板の名前（読み上げ）。 */
  label: string;
  columns: readonly KanbanColumn<T>[];
  /** カードを見分ける値。板の全体で一意にする。 */
  itemKey: (item: T) => string;
  /** カードの名前。つまみの名前（「〜を並べ替える」）と、動かした後の読み上げに使う。 */
  itemLabel: (item: T) => string;
  /** カードの中身。つまみは部品が前に置く。 */
  renderItem: (item: T) => ReactNode;
  /** カードを動かしたとき。next は動かした後の列。受け取って columns を更新する（部品は並びを持たない）。 */
  onMove: (next: KanbanColumn<T>[], move: KanbanMove) => void;
  /** 列の下に置く操作（「カードを足す」など）。 */
  columnFooter?: (column: KanbanColumn<T>) => ReactNode;
  /** 動かすのを止める（つまみを押せなくする）。 */
  disabled?: boolean;
  className?: string;
}

/**
 * かんばん。U-41。
 *
 * 列（名前のあるまとまり）を横に並べ、カードを列の中と列の間で動かす。動かし方は並べ替えられる一覧（U-40）と同じで、
 * つまみを掴んで引く・つまみのメニュー（列の中の前後と、ほかの列へ）・つまみの上の Alt + 矢印（←→ は隣の列へ）。
 * 列が入りきらないときは、板を横に送る（バーは U-35）。空の列にも置ける。仕組みは reorder.tsx。
 */
export function KanbanBoard<T>({
  label,
  columns,
  itemKey,
  itemLabel,
  renderItem,
  onMove,
  columnFooter,
  disabled = false,
  className,
  ...rest
}: KanbanBoardProps<T>): ReactNode {
  const base = useId();
  const byId = new Map<string, T>();
  for (const column of columns) for (const item of column.items) byId.set(itemKey(item), item);
  const groups = columns.map((column) => ({ id: column.id, label: column.label, ids: column.items.map(itemKey) }));
  warnDuplicateKeys(
    'KanbanBoard',
    'columns の id',
    columns.map((column) => column.id),
  );
  warnDuplicateKeys(
    'KanbanBoard',
    'itemKey',
    groups.flatMap((group) => group.ids),
  );
  const card = (id: string): ReactNode => {
    const item = byId.get(id);
    return item === undefined ? null : renderItem(item);
  };

  const reorder = useReorder({
    groups,
    orientation: 'vertical',
    disabled,
    nameOf: (id) => {
      const item = byId.get(id);
      return item === undefined ? '' : itemLabel(item);
    },
    renderGhost: (id) => (
      <div className="g-kanban-card" data-ghost="">
        <ReorderGripMark />
        <div className="g-kanban-card-body">{card(id)}</div>
      </div>
    ),
    onMove: (move, next) =>
      onMove(
        columns.map((column) => ({
          ...column,
          items: (next.find((group) => group.id === column.id)?.ids ?? []).flatMap((id) => {
            const item = byId.get(id);
            return item === undefined ? [] : [item];
          }),
        })),
        { id: move.id, from: { column: move.from.group, index: move.from.index }, to: { column: move.to.group, index: move.to.index } },
      ),
  });
  const over = reorder.draggingId === null ? null : (placeOf(reorder.groups, reorder.draggingId)?.group ?? null);

  return (
    <div
      {...domPassthrough(rest, 'KanbanBoard')}
      ref={reorder.rootRef}
      className={cx('g-kanban', className)}
      role="group"
      aria-label={label}
      data-dragging={reorder.draggingId === null ? undefined : ''}
    >
      <ScrollArea orientation="horizontal" className="g-kanban-scroll" viewportClassName="g-kanban-columns">
        {reorder.groups.map((group, at) => {
          const titleId = `${base}-${at}`;
          const column = columns[at];
          return (
            <div
              key={group.id}
              className="g-kanban-column"
              role="group"
              aria-labelledby={titleId}
              data-reorder-zone={group.id}
              data-over={over === group.id ? '' : undefined}
            >
              <div className="g-kanban-head">
                <span id={titleId} className="g-kanban-title">
                  {group.label}
                </span>
                <span className="g-kanban-count">{group.ids.length}</span>
              </div>
              <ol className="g-kanban-list" role="list" aria-labelledby={titleId} data-reorder-list="">
                {group.ids.map((id) => (
                  <li key={id} className="g-kanban-card" data-reorder-item={id} data-dragging={reorder.draggingId === id ? '' : undefined}>
                    {reorder.handle(id)}
                    <div className="g-kanban-card-body">{card(id)}</div>
                  </li>
                ))}
              </ol>
              {columnFooter && column ? <div className="g-kanban-foot">{columnFooter(column)}</div> : null}
            </div>
          );
        })}
      </ScrollArea>
      {reorder.overlay}
    </div>
  );
}
