import type { ReactNode } from 'react';

import { warnDuplicateKeys } from './internal/dom';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { ReorderGripMark, useReorder } from './reorder';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface SortableMove {
  /** 動かした項目の itemKey。 */
  id: string;
  /** 動かす前と後の位置（0 から）。 */
  from: number;
  to: number;
}

export interface SortableListProps<T> extends DataAttributes {
  /** 一覧の名前（読み上げ）。 */
  label: string;
  items: readonly T[];
  /** 項目を見分ける値。一意にする。 */
  itemKey: (item: T) => string;
  /** 項目の名前。つまみの名前（「〜を並べ替える」）と、動かした後の読み上げに使う。 */
  itemLabel: (item: T) => string;
  /** 項目の中身。つまみは部品が前に置く。 */
  renderItem: (item: T, index: number) => ReactNode;
  /** 並べ替えたとき。next は動かした後の並び。受け取って items を更新する（部品は並びを持たない）。 */
  onReorder: (next: T[], move: SortableMove) => void;
  /** 並べる向き。既定 'vertical'。'horizontal' は 1 行に並べる（折り返さない）。 */
  orientation?: 'vertical' | 'horizontal';
  /** 並べ替えを止める（つまみを押せなくする）。 */
  disabled?: boolean;
  className?: string;
}

/** 束が 1 つだけなので、束の id は固定でよい。 */
const GROUP = 'list';

/**
 * 並べ替えられる一覧。U-40。
 *
 * 項目の前のつまみを掴んで引くと、項目の写しがポインタに付き、元の項目は置く先へ先に動く。離すと onReorder。
 * つまみを押す（Enter・Space）と「1 つ前へ・1 つ後ろへ・先頭へ・末尾へ」のメニューが開き、つまみの上の
 * Alt + 矢印でも 1 つずつ動かせる（引く動きができなくても並べ替えられる。WCAG 2.5.7）。
 * 動かしたら、名前と新しい位置を読み上げる。仕組みは reorder.tsx（かんばんと共有）。
 */
export function SortableList<T>({
  label,
  items,
  itemKey,
  itemLabel,
  renderItem,
  onReorder,
  orientation = 'vertical',
  disabled = false,
  className,
  ...rest
}: SortableListProps<T>): ReactNode {
  const ids = items.map(itemKey);
  warnDuplicateKeys('SortableList', 'itemKey', ids);
  const byId = new Map(items.map((item, index) => [ids[index] ?? '', item]));
  const itemOf = (id: string): T | undefined => byId.get(id);
  const content = (id: string, index: number): ReactNode => {
    const item = itemOf(id);
    return item === undefined ? null : renderItem(item, index);
  };

  const reorder = useReorder({
    groups: [{ id: GROUP, label, ids }],
    orientation,
    disabled,
    nameOf: (id) => {
      const item = itemOf(id);
      return item === undefined ? '' : itemLabel(item);
    },
    // 写しの番号は、置こうとしている位置に合わせる（元の項目と同じ番号を見せる）
    renderGhost: (id, index) => (
      <div className="g-sortable-item" data-ghost="">
        <ReorderGripMark />
        <div className="g-sortable-content">{content(id, index)}</div>
      </div>
    ),
    onMove: (move, next) => {
      const order = next[0]?.ids ?? [];
      onReorder(
        order.flatMap((id) => {
          const item = itemOf(id);
          return item === undefined ? [] : [item];
        }),
        { id: move.id, from: move.from.index, to: move.to.index },
      );
    },
  });

  return (
    <div
      {...domPassthrough(rest, 'SortableList')}
      ref={reorder.rootRef}
      className={cx('g-sortable', className)}
      data-orientation={orientation}
      data-dragging={reorder.draggingId === null ? undefined : ''}
    >
      <ol className="g-sortable-list" role="list" aria-label={label} data-reorder-zone={GROUP} data-reorder-list="">
        {(reorder.groups[0]?.ids ?? []).map((id, index) => (
          <li key={id} className="g-sortable-item" data-reorder-item={id} data-dragging={reorder.draggingId === id ? '' : undefined}>
            {reorder.handle(id)}
            <div className="g-sortable-content">{content(id, index)}</div>
          </li>
        ))}
      </ol>
      {reorder.overlay}
    </div>
  );
}
