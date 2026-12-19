import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode } from 'react';

import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { ScrollArea, type ScrollbarVisibility } from './scroll-area';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface VirtualListHandle {
  /**
   * その項目が見える所まで送る。既定の 'nearest' は、見えていれば動かさず、外れていれば近い側の端にそろえる。
   */
  scrollToIndex: (index: number, align?: 'nearest' | 'start' | 'center' | 'end') => void;
}

export interface VirtualListProps extends DataAttributes {
  /** 一覧の名前（読み上げ）。窓は名前のあるまとまりで、Tab で止まってキーで送れる。 */
  label: string;
  /** 項目の数（描いていない項目も含めた全体）。 */
  count: number;
  /** 項目の高さ（px）。項目ごとに違うなら、位置を受けて高さを返す関数（描くたびに作り直さず、同じ関数を渡す）。 */
  itemSize: number | ((index: number) => number);
  /** 項目の中身。位置（0 始まり）を受ける。 */
  renderItem: (index: number) => ReactNode;
  /** 項目の key。並べ替えや差し込みがあるなら、位置ではなくデータの id を返す。 */
  itemKey?: (index: number) => string | number;
  /** 1 行に並べる数。2 以上で格子にする（行の高さは、その行でいちばん高い項目）。既定 1。 */
  columns?: number;
  /** 項目の間（px）。既定 0。 */
  gap?: number;
  /** 見えている範囲の前後に、余分に描く行の数。既定 4。 */
  overscan?: number;
  /** 窓の高さ。数は px。省くと親の高さいっぱい（親が高さを持つこと）。 */
  height?: number | string;
  /** 見えている範囲（最初と最後の項目の位置）が変わったとき。続きを読み込む合図に使う。 */
  onRangeChange?: (first: number, last: number) => void;
  /** スクロールバーの出し方。省くと外側の設定（U-35）。 */
  visibility?: ScrollbarVisibility;
  className?: string;
}

/** 窓の高さをまだ測れないとき（サーバーと初回の描画）に仮に置く高さ（px）。 */
const FALLBACK_VIEWPORT = 600;

interface Layout {
  rows: number;
  /** 全体の高さ。 */
  total: number;
  offsetOf: (row: number) => number;
  sizeOf: (row: number) => number;
  /** その位置（px）にある行。行の間なら前の行、範囲の外なら端の行。 */
  rowAt: (offset: number) => number;
}

/** 行の位置と高さを決める。高さが同じなら掛け算で、違うなら先頭からの和を 1 度だけ作って二分探索する。 */
export function layoutOf(count: number, columns: number, itemSize: number | ((index: number) => number), gap: number): Layout {
  const rows = Math.ceil(Math.max(0, count) / columns);
  const clampRow = (row: number): number => Math.min(rows - 1, Math.max(0, row));
  if (typeof itemSize === 'number') {
    const pitch = itemSize + gap;
    return {
      rows,
      total: rows === 0 ? 0 : rows * pitch - gap,
      offsetOf: (row) => row * pitch,
      sizeOf: () => itemSize,
      rowAt: (offset) => clampRow(pitch > 0 ? Math.floor(offset / pitch) : 0),
    };
  }
  const offsets: number[] = [];
  const sizes: number[] = [];
  let top = 0;
  for (let row = 0; row < rows; row += 1) {
    let size = 0;
    for (let index = row * columns; index < Math.min(count, (row + 1) * columns); index += 1) size = Math.max(size, itemSize(index));
    offsets.push(top);
    sizes.push(size);
    top += size + gap;
  }
  return {
    rows,
    total: rows === 0 ? 0 : top - gap,
    offsetOf: (row) => offsets[row] ?? 0,
    sizeOf: (row) => sizes[row] ?? 0,
    rowAt: (offset) => {
      let low = 0;
      let high = rows - 1;
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if ((offsets[middle] ?? 0) <= offset) low = middle;
        else high = middle - 1;
      }
      return clampRow(low);
    },
  };
}

interface View {
  scroll: number;
  size: number;
}

/** その窓に見えている最初と最後の行。下の端にちょうど接するだけの行（1px も見えていない）は数えない。 */
const rowsIn = (layout: Layout, view: View): readonly [first: number, last: number] => [
  layout.rowAt(view.scroll),
  layout.rowAt(view.scroll + Math.max(0, view.size - 1)),
];

/** 2 つの窓の位置で、見えている行（最初と最後）が同じか。 */
const sameRows = (layout: Layout, a: View, b: View): boolean => rowsIn(layout, a).join() === rowsIn(layout, b).join();

/**
 * 見えている項目だけを描く一覧。U-39。
 *
 * 何千件あっても、DOM に置くのは窓に見えている行とその前後だけ。全体の高さの器を置いて、スクロールはブラウザに任せる
 * （バーは U-35 の自前のバー）。一覧は `role="list"`、項目は全体の数と位置（`aria-setsize` / `aria-posinset`）を持つ
 * `listitem` なので、描いていない項目があっても「10,000 件中 42 件目」と読める。フォーカスのある行は、窓の外へ送っても外さない。
 * 高さは先に決まっている必要がある（数か、位置から高さを返す関数）。`ref` の `scrollToIndex` で、その項目まで送る。
 */
// forwardRef の前の PURE の注釈は、使わないアプリの束から部品ごと外せるようにするため（src/japanese.ts の先頭の注を参照）
export const VirtualList = /* @__PURE__ */ forwardRef<VirtualListHandle, VirtualListProps>(function VirtualList(
  { label, count, itemSize, renderItem, itemKey, columns = 1, gap = 0, overscan = 4, height, onRangeChange, visibility, className, ...rest },
  ref,
) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const perRow = Math.max(1, Math.floor(columns));
  const layout = useMemo(() => layoutOf(count, perRow, itemSize, gap), [count, perRow, itemSize, gap]);
  const fallback = typeof height === 'number' ? height : FALLBACK_VIEWPORT;
  /** 窓の位置と高さ。見えている行が入れ替わるときだけ取り直す（スクロールのたびに描き直さない）。 */
  const [view, setView] = useState<View>({ scroll: 0, size: fallback });
  /** フォーカスのある行。窓の外へ送っても描いたままにする（外すとフォーカスが文書の先頭へ落ちる）。 */
  const [focused, setFocused] = useState<number | null>(null);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return undefined;
    const read = (): void => {
      const next = { scroll: element.scrollTop, size: element.clientHeight > 0 ? element.clientHeight : fallback };
      setView((previous) => (sameRows(layout, previous, next) ? previous : next));
    };
    read();
    element.addEventListener('scroll', read, { passive: true });
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(read) : null;
    observer?.observe(element);
    return () => {
      element.removeEventListener('scroll', read);
      observer?.disconnect();
    };
  }, [layout, fallback]);

  useImperativeHandle(
    ref,
    () => ({
      scrollToIndex: (index, align = 'nearest') => {
        const element = viewportRef.current;
        if (!element || layout.rows === 0) return;
        const row = Math.min(layout.rows - 1, Math.max(0, Math.floor(index / perRow)));
        const top = layout.offsetOf(row);
        const size = layout.sizeOf(row);
        const view = element.clientHeight;
        let next = element.scrollTop;
        if (align === 'start') next = top;
        else if (align === 'end') next = top + size - view;
        else if (align === 'center') next = top + size / 2 - view / 2;
        else if (top < next) next = top;
        else if (top + size > next + view) next = top + size - view;
        element.scrollTop = Math.max(0, next);
      },
    }),
    [layout, perRow],
  );

  const [firstRow, lastRow] = layout.rows === 0 ? [0, -1] : rowsIn(layout, view);
  const firstIndex = firstRow * perRow;
  const lastIndex = Math.min(count, (lastRow + 1) * perRow) - 1;

  const notify = useRef(onRangeChange);
  useEffect(() => {
    notify.current = onRangeChange;
  });
  useEffect(() => {
    if (lastIndex >= firstIndex) notify.current?.(firstIndex, lastIndex);
  }, [firstIndex, lastIndex]);

  const rows: number[] = [];
  for (let row = Math.max(0, firstRow - overscan); row <= Math.min(layout.rows - 1, lastRow + overscan); row += 1) rows.push(row);
  if (focused !== null && focused < layout.rows && !rows.includes(focused)) {
    // 文書の順（Tab の順）を保つため、見えている行の前か後ろの、あるべき側に足す
    if (focused < (rows[0] ?? 0)) rows.unshift(focused);
    else rows.push(focused);
  }

  const item = (index: number): ReactNode => (
    <div key={itemKey ? itemKey(index) : index} role="listitem" aria-setsize={count} aria-posinset={index + 1} className="g-vlist-cell">
      {renderItem(index)}
    </div>
  );

  return (
    <ScrollArea
      {...domPassthrough(rest, 'VirtualList')}
      ref={viewportRef}
      label={label}
      visibility={visibility}
      className={cx('g-vlist', className)}
      style={height === undefined ? undefined : { blockSize: height }}
    >
      <div role="list" className="g-vlist-items" style={{ blockSize: `${String(layout.total)}px` }} onBlur={() => setFocused(null)}>
        {rows.map((row) => {
          const place = { insetBlockStart: `${String(layout.offsetOf(row))}px`, blockSize: `${String(layout.sizeOf(row))}px` };
          const indices: number[] = [];
          for (let index = row * perRow; index < Math.min(count, (row + 1) * perRow); index += 1) indices.push(index);
          return (
            <div
              key={itemKey && perRow === 1 ? itemKey(row) : row}
              role="presentation"
              className="g-vlist-row"
              style={perRow === 1 ? place : { ...place, gridTemplateColumns: `repeat(${String(perRow)}, minmax(0, 1fr))`, columnGap: `${String(gap)}px` }}
              onFocus={() => setFocused(row)}
            >
              {indices.map(item)}
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
});
