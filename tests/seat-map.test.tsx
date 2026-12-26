/**
 * 座席の表（U-83 SeatMap）。
 *
 * 見本の表は 3 行。A と B は、3 席・通路・2 席。C は、通路の後ろに 2 席だけ（手前の 3 席ぶんは空き）。
 * A-2 は埋まっている。A と B は S 席、C は A 席。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { GassanProvider, SeatMap, englishLabels, type SeatMapRow, type SeatMapZone } from '../src';
import { seatFirst, seatMove, seatToggle } from '../src/internal/seats';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const seat = (row: string, number: number, zone: string, taken = false): { id: string; label: string; zone: string; taken: boolean } => ({
  id: `${row}-${String(number)}`,
  label: String(number),
  zone,
  taken,
});
const ROWS: SeatMapRow[] = [
  { label: 'A', seats: [seat('A', 1, 's'), seat('A', 2, 's', true), seat('A', 3, 's'), null, seat('A', 4, 's'), seat('A', 5, 's')] },
  { label: 'B', seats: [seat('B', 1, 's'), seat('B', 2, 's'), seat('B', 3, 's'), null, seat('B', 4, 's'), seat('B', 5, 's')] },
  { label: 'C', seats: [null, null, null, null, seat('C', 4, 'a'), seat('C', 5, 'a')] },
];
const ZONES: SeatMapZone[] = [
  { id: 's', label: 'S 席 8,000 円' },
  { id: 'a', label: 'A 席 5,000 円', color: 'rebeccapurple' },
];
const GRID = ROWS.map((row) => row.seats);

const root = (): HTMLElement => {
  const found = document.querySelector<HTMLElement>('.g-seats');
  if (!found) throw new Error('部品が無い');
  return found;
};
const cell = (name: string): HTMLElement => screen.getByRole('gridcell', { name });
const stops = (): string[] => screen.getAllByRole('gridcell').flatMap((node) => (node.tabIndex === 0 ? [node.getAttribute('aria-label') ?? ''] : []));
const selectedNames = (): string[] =>
  screen.getAllByRole('gridcell').flatMap((node) => (node.getAttribute('aria-selected') === 'true' ? [node.getAttribute('aria-label') ?? ''] : []));
const readout = (): string => root().querySelector('.g-seats-readout')?.textContent ?? '';
const press = (node: HTMLElement, key: string, init: { ctrlKey?: boolean } = {}): void => {
  fireEvent.keyDown(node, { key, ...init });
};

describe('seats（U-83 の計算）', () => {
  it('U-83 seatFirst は、表の初めの席。席が無ければ null', () => {
    expect(seatFirst(GRID)).toEqual({ row: 0, column: 0 });
    expect(seatFirst([[null, null], [null, {}]])).toEqual({ row: 1, column: 1 });
    expect(seatFirst([[null], []])).toBeNull();
  });

  it('U-83 seatMove: 左右は隣の席へ移り、通路を飛ばす。端では動かない', () => {
    expect(seatMove(GRID, { row: 0, column: 0 }, 'ArrowRight')).toEqual({ row: 0, column: 1 });
    expect(seatMove(GRID, { row: 0, column: 2 }, 'ArrowRight')).toEqual({ row: 0, column: 4 });
    expect(seatMove(GRID, { row: 0, column: 4 }, 'ArrowLeft')).toEqual({ row: 0, column: 2 });
    expect(seatMove(GRID, { row: 0, column: 5 }, 'ArrowRight')).toBeNull();
    expect(seatMove(GRID, { row: 2, column: 4 }, 'ArrowLeft')).toBeNull();
  });

  it('U-83 seatMove: 上下は、隣の行のいちばん近い列の席へ。席の無い行は飛ばす', () => {
    expect(seatMove(GRID, { row: 0, column: 1 }, 'ArrowDown')).toEqual({ row: 1, column: 1 });
    expect(seatMove(GRID, { row: 1, column: 1 }, 'ArrowDown')).toEqual({ row: 2, column: 4 });
    expect(seatMove(GRID, { row: 2, column: 5 }, 'ArrowUp')).toEqual({ row: 1, column: 5 });
    expect(seatMove(GRID, { row: 0, column: 0 }, 'ArrowUp')).toBeNull();
    // 通路の真下からは、同じ近さなら手前の席
    expect(seatMove([[null, {}, null], [{}, null, {}]], { row: 0, column: 1 }, 'ArrowDown')).toEqual({ row: 1, column: 0 });
    expect(seatMove([[{}], [null], [{}]], { row: 0, column: 0 }, 'ArrowDown')).toEqual({ row: 2, column: 0 });
  });

  it('U-83 seatMove: Home / End は行の端、Ctrl つきは表の端。ほかのキーは null', () => {
    expect(seatMove(GRID, { row: 1, column: 2 }, 'Home')).toEqual({ row: 1, column: 0 });
    expect(seatMove(GRID, { row: 1, column: 2 }, 'End')).toEqual({ row: 1, column: 5 });
    expect(seatMove(GRID, { row: 2, column: 5 }, 'Home')).toEqual({ row: 2, column: 4 });
    expect(seatMove(GRID, { row: 1, column: 2 }, 'Home', true)).toEqual({ row: 0, column: 0 });
    expect(seatMove(GRID, { row: 0, column: 0 }, 'End', true)).toEqual({ row: 2, column: 5 });
    expect(seatMove(GRID, { row: 0, column: 0 }, 'PageDown')).toBeNull();
  });

  it('U-83 seatToggle: 選ぶ・外す。上限が 1 なら選び替え、2 以上なら上限で null', () => {
    expect(seatToggle([], 'A-1')).toEqual(['A-1']);
    expect(seatToggle(['A-1', 'A-3'], 'A-1')).toEqual(['A-3']);
    expect(seatToggle(['A-1'], 'A-3', 1)).toEqual(['A-3']);
    expect(seatToggle(['A-1'], 'A-3', 2)).toEqual(['A-1', 'A-3']);
    expect(seatToggle(['A-1', 'A-3'], 'B-1', 2)).toBeNull();
    // 上限に達していても、外すことはできる
    expect(seatToggle(['A-1', 'A-3'], 'A-3', 2)).toEqual(['A-1']);
  });
});

describe('SeatMap（U-83）', () => {
  it('U-83 SeatMap は、名前のある格子（role="grid"）。席は行ごとに並び、通路と行の名前は読み上げから外す', () => {
    render(<SeatMap label="座席" rows={ROWS} zones={ZONES} />);
    const grid = screen.getByRole('grid', { name: '座席' });
    expect(grid.getAttribute('aria-multiselectable')).toBe('true');
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.querySelectorAll('[role="gridcell"]').length)).toEqual([5, 5, 2]);
    // 列の数は、いちばん長い行に合わせる。通路は、空の升で場所だけ取る
    expect(grid.style.getPropertyValue('--g-seats-columns')).toBe('6');
    expect(rows.map((row) => row.children.length)).toEqual([7, 7, 7]);
    expect(rows[0]?.children[4]?.getAttribute('aria-hidden')).toBe('true');
    expect(rows[0]?.children[4]?.textContent).toBe('');
    const head = rows[1]?.querySelector('.g-seats-row-label');
    expect(head?.textContent).toBe('B');
    expect(head?.getAttribute('aria-hidden')).toBe('true');
    // 席の中には、番号だけを出す
    expect(cell('B 列 3 番、S 席 8,000 円').textContent).toBe('3');
  });

  it('U-83 席の名前は、行と番号・区分・予約済み。区分が無ければ、行と番号だけ', () => {
    const { unmount } = render(<SeatMap label="座席" rows={ROWS} zones={ZONES} />);
    expect(cell('A 列 1 番、S 席 8,000 円')).toBeTruthy();
    expect(cell('A 列 2 番、S 席 8,000 円、予約済み').getAttribute('aria-disabled')).toBe('true');
    expect(cell('C 列 5 番、A 席 5,000 円')).toBeTruthy();
    unmount();
    render(<SeatMap label="座席" rows={ROWS} />);
    expect(cell('A 列 1 番')).toBeTruthy();
    expect(cell('A 列 2 番、予約済み')).toBeTruthy();
  });

  it('U-83 Tab で止まるのは 1 席だけ。初めは表の初めの席、選んでいる席があれば、その初めの席', () => {
    const { unmount } = render(<SeatMap label="座席" rows={ROWS} />);
    expect(stops()).toEqual(['A 列 1 番']);
    unmount();
    render(<SeatMap label="座席" rows={ROWS} defaultValue={['C-4', 'B-2']} />);
    expect(stops()).toEqual(['B 列 2 番']);
  });

  it('U-83 矢印で隣の席へ移り、通路を飛ばす。移った席が、Tab で止まる席になる', () => {
    render(<SeatMap label="座席" rows={ROWS} />);
    cell('A 列 1 番').focus();
    press(cell('A 列 1 番'), 'ArrowRight');
    expect(document.activeElement).toBe(cell('A 列 2 番、予約済み'));
    press(cell('A 列 2 番、予約済み'), 'ArrowRight');
    press(cell('A 列 3 番'), 'ArrowRight');
    expect(document.activeElement).toBe(cell('A 列 4 番'));
    expect(stops()).toEqual(['A 列 4 番']);
    press(cell('A 列 4 番'), 'ArrowDown');
    press(cell('B 列 4 番'), 'ArrowDown');
    expect(document.activeElement).toBe(cell('C 列 4 番'));
    press(cell('C 列 4 番'), 'ArrowLeft');
    expect(document.activeElement).toBe(cell('C 列 4 番'));
    press(cell('C 列 4 番'), 'Home', { ctrlKey: true });
    expect(document.activeElement).toBe(cell('A 列 1 番'));
    press(cell('A 列 1 番'), 'End');
    expect(document.activeElement).toBe(cell('A 列 5 番'));
  });

  it('U-83 キーで移った席は、見える所まで送る（行の名前の下に隠れない）。動かなければ送らない', () => {
    const scrollIntoView = vi.fn();
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      render(<SeatMap label="座席" rows={ROWS} />);
      press(cell('A 列 5 番'), 'ArrowLeft');
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.instances[0]).toBe(cell('A 列 4 番'));
      expect(scrollIntoView).toHaveBeenLastCalledWith({ block: 'nearest', inline: 'nearest' });
      press(cell('A 列 5 番'), 'ArrowRight');
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    } finally {
      if (original) Object.defineProperty(Element.prototype, 'scrollIntoView', original);
      else Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    }
    expect(css).toMatch(/\.g-seats-seat\s*\{[^}]*scroll-margin-inline:\s*3rem 4px;/);
  });

  it('U-83 矢印・Home・End・Space・Enter は、ページを動かさない（既定の動きを止める）。ほかのキーは止めない', () => {
    render(<SeatMap label="座席" rows={ROWS} />);
    const first = cell('A 列 1 番');
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End', ' ', 'Enter']) {
      expect(fireEvent.keyDown(first, { key }), key).toBe(false);
    }
    expect(fireEvent.keyDown(first, { key: 'Tab' })).toBe(true);
    expect(fireEvent.keyDown(first, { key: 'a' })).toBe(true);
  });

  it('U-83 Space・Enter・クリックで選び、もう一度で外す（onValueChange に id の配列）', () => {
    const onValueChange = vi.fn();
    render(<SeatMap label="座席" rows={ROWS} onValueChange={onValueChange} />);
    press(cell('A 列 1 番'), ' ');
    expect(onValueChange).toHaveBeenLastCalledWith(['A-1']);
    press(cell('B 列 3 番'), 'Enter');
    expect(onValueChange).toHaveBeenLastCalledWith(['A-1', 'B-3']);
    fireEvent.click(cell('C 列 5 番'));
    expect(onValueChange).toHaveBeenLastCalledWith(['A-1', 'B-3', 'C-5']);
    expect(selectedNames()).toEqual(['A 列 1 番', 'B 列 3 番', 'C 列 5 番']);
    fireEvent.click(cell('B 列 3 番'));
    expect(onValueChange).toHaveBeenLastCalledWith(['A-1', 'C-5']);
    expect(cell('B 列 3 番').getAttribute('aria-selected')).toBe('false');
  });

  it('U-83 埋まっている席は、移れるが選べない（aria-disabled。aria-selected は付けない）', () => {
    const onValueChange = vi.fn();
    render(<SeatMap label="座席" rows={ROWS} onValueChange={onValueChange} />);
    const taken = cell('A 列 2 番、予約済み');
    expect(taken.getAttribute('aria-disabled')).toBe('true');
    expect(taken.hasAttribute('aria-selected')).toBe(false);
    expect(taken.tabIndex).toBe(-1);
    fireEvent.click(taken);
    press(taken, ' ');
    press(taken, 'Enter');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('U-83 上限（max）で止めて、知らせる。ほかの席へ移ると、知らせは消える。外すことはできる', () => {
    const onValueChange = vi.fn();
    render(<SeatMap label="座席" rows={ROWS} max={2} defaultValue={['A-1', 'A-3']} onValueChange={onValueChange} />);
    fireEvent.click(cell('B 列 1 番'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(selectedNames()).toEqual(['A 列 1 番', 'A 列 3 番']);
    expect(screen.getByRole('status').textContent).toBe('選べるのは 2 席までです');
    expect(readout()).toBe('選べるのは 2 席までです');
    fireEvent.focus(cell('B 列 2 番'));
    expect(screen.getByRole('status').textContent).toBe('');
    expect(readout()).toBe('B 列 2 番');
    fireEvent.click(cell('A 列 3 番'));
    expect(onValueChange).toHaveBeenLastCalledWith(['A-1']);
    fireEvent.click(cell('B 列 1 番'));
    expect(onValueChange).toHaveBeenLastCalledWith(['A-1', 'B-1']);
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('U-83 選んでいた席が埋まったら、上限の数に数えず、次に知らせる値からも落とす。この表に無い id は残す', () => {
    const onValueChange = vi.fn();
    // A-2 は埋まっている席。other-1 は、この表に無い id（ほかの階の席など）
    render(<SeatMap label="座席" rows={ROWS} max={2} defaultValue={['A-1', 'A-2']} onValueChange={onValueChange} />);
    expect(selectedNames()).toEqual(['A 列 1 番']);
    fireEvent.click(cell('A 列 3 番'));
    expect(screen.getByRole('status').textContent).toBe('');
    expect(onValueChange).toHaveBeenLastCalledWith(['A-1', 'A-3']);
    cleanup();
    render(<SeatMap label="座席" rows={ROWS} max={2} defaultValue={['A-1', 'other-1']} onValueChange={onValueChange} />);
    fireEvent.click(cell('A 列 3 番'));
    expect(screen.getByRole('status').textContent).toBe('選べるのは 2 席までです');
    fireEvent.click(cell('A 列 1 番'));
    expect(onValueChange).toHaveBeenLastCalledWith(['other-1']);
  });

  it('U-83 Alt・Ctrl・⌘ を押しながらの矢印は、ブラウザに任せる（戻る・進むを塞がない）。Ctrl + Home / End は表の端へ', () => {
    render(<SeatMap label="座席" rows={ROWS} />);
    const from = cell('B 列 2 番');
    from.focus();
    expect(fireEvent.keyDown(from, { key: 'ArrowLeft', altKey: true })).toBe(true);
    expect(fireEvent.keyDown(from, { key: 'ArrowLeft', metaKey: true })).toBe(true);
    expect(fireEvent.keyDown(from, { key: 'ArrowRight', ctrlKey: true })).toBe(true);
    expect(from).toHaveFocus();
    expect(fireEvent.keyDown(from, { key: 'End', ctrlKey: true })).toBe(false);
    expect(cell('C 列 5 番')).toHaveFocus();
  });

  it('U-83 居た席が通路に変わっても、指した席を読み出しに出す（消えた席のフォーカスを覚えたままにしない）', () => {
    const { rerender } = render(<SeatMap label="座席" rows={ROWS} />);
    fireEvent.focus(cell('B 列 2 番'));
    expect(readout()).toBe('B 列 2 番');
    const changed = ROWS.map((row, index) => (index === 1 ? { ...row, seats: row.seats.map((entry, column) => (column === 1 ? null : entry)) } : row));
    rerender(<SeatMap label="座席" rows={changed} />);
    fireEvent.pointerEnter(cell('A 列 1 番'));
    expect(readout()).toBe('A 列 1 番');
  });

  it('U-83 max が 1 のときは、選び替える（aria-multiselectable は付けない）', () => {
    const onValueChange = vi.fn();
    render(<SeatMap label="座席" rows={ROWS} max={1} onValueChange={onValueChange} />);
    expect(screen.getByRole('grid').hasAttribute('aria-multiselectable')).toBe(false);
    fireEvent.click(cell('A 列 1 番'));
    fireEvent.click(cell('B 列 4 番'));
    expect(onValueChange).toHaveBeenLastCalledWith(['B-4']);
    expect(selectedNames()).toEqual(['B 列 4 番']);
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('U-83 value を渡すと、渡した値のまま（制御）。変えたい値は onValueChange に届く', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<SeatMap label="座席" rows={ROWS} value={['A-1']} onValueChange={onValueChange} />);
    fireEvent.click(cell('B 列 1 番'));
    expect(onValueChange).toHaveBeenLastCalledWith(['A-1', 'B-1']);
    expect(selectedNames()).toEqual(['A 列 1 番']);
    rerender(<SeatMap label="座席" rows={ROWS} value={['A-1', 'B-1']} onValueChange={onValueChange} />);
    expect(selectedNames()).toEqual(['A 列 1 番', 'B 列 1 番']);
  });

  it('U-83 選んでいた席が埋まったら、選んでいる扱いにしない（埋まっている席として出す）', () => {
    render(<SeatMap label="座席" rows={ROWS} value={['A-2', 'B-2']} />);
    expect(selectedNames()).toEqual(['B 列 2 番']);
    expect(cell('A 列 2 番、予約済み').hasAttribute('aria-selected')).toBe(false);
    expect(stops()).toEqual(['B 列 2 番']);
  });

  it('U-83 凡例は、区分（無ければ「空席」）・選択中・予約済み。区分の色は、席と凡例に付く', () => {
    const { unmount } = render(<SeatMap label="座席" rows={ROWS} zones={ZONES} />);
    const items = (): string[] => [...root().querySelectorAll('.g-seats-legend > li')].map((item) => item.textContent ?? '');
    expect(items()).toEqual(['S 席 8,000 円', 'A 席 5,000 円', '選択中', '予約済み']);
    const swatches = [...root().querySelectorAll<HTMLElement>('.g-seats-swatch')];
    expect(swatches.every((swatch) => swatch.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(swatches.map((swatch) => swatch.style.getPropertyValue('--g-seat-color'))).toEqual(['var(--g-chart-1)', 'rebeccapurple', '', '']);
    expect(swatches.map((swatch) => swatch.getAttribute('data-state'))).toEqual([null, null, 'selected', 'taken']);
    expect(cell('B 列 1 番、S 席 8,000 円').style.getPropertyValue('--g-seat-color')).toBe('var(--g-chart-1)');
    expect(cell('C 列 4 番、A 席 5,000 円').style.getPropertyValue('--g-seat-color')).toBe('rebeccapurple');
    unmount();
    render(<SeatMap label="座席" rows={ROWS} />);
    expect(items()).toEqual(['空席', '選択中', '予約済み']);
    expect(cell('B 列 1 番').style.getPropertyValue('--g-seat-color')).toBe('');
  });

  it('U-83 指している席（フォーカスか、ポインター）を、字でも出す。色だけに頼らない', () => {
    render(<SeatMap label="座席" rows={ROWS} zones={ZONES} />);
    expect(readout()).toBe('');
    expect(root().querySelector('.g-seats-readout')?.getAttribute('aria-hidden')).toBe('true');
    fireEvent.pointerEnter(cell('C 列 4 番、A 席 5,000 円'));
    expect(readout()).toBe('C 列 4 番、A 席 5,000 円');
    expect(cell('C 列 4 番、A 席 5,000 円').hasAttribute('data-active')).toBe(true);
    // フォーカスのある席を優先する
    fireEvent.focus(cell('A 列 2 番、S 席 8,000 円、予約済み'));
    expect(readout()).toBe('A 列 2 番、S 席 8,000 円、予約済み');
    fireEvent.blur(cell('A 列 2 番、S 席 8,000 円、予約済み'));
    expect(readout()).toBe('C 列 4 番、A 席 5,000 円');
    fireEvent.pointerLeave(screen.getByRole('grid'));
    expect(readout()).toBe('');
  });

  it('U-83 front（スクリーン・ステージ）を、表の上に出す。省けば出さない', () => {
    const { unmount } = render(<SeatMap label="座席" rows={ROWS} front="スクリーン" />);
    const front = root().querySelector('.g-seats-front');
    expect(front?.textContent).toBe('スクリーン');
    expect(front?.nextElementSibling).toBe(screen.getByRole('grid'));
    unmount();
    render(<SeatMap label="座席" rows={ROWS} />);
    expect(root().querySelector('.g-seats-front')).toBeNull();
  });

  it('U-83 行が変わって、居た席が無くなったら、Tab で止まる席を選び直す', () => {
    const { rerender } = render(<SeatMap label="座席" rows={ROWS} />);
    fireEvent.focus(cell('C 列 5 番'));
    expect(stops()).toEqual(['C 列 5 番']);
    rerender(<SeatMap label="座席" rows={ROWS.slice(0, 2)} />);
    expect(stops()).toEqual(['A 列 1 番']);
  });

  it('U-83 英語では、席の名前・凡例・知らせが英語', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <SeatMap label="Seats" rows={ROWS} zones={[{ id: 's', label: 'Stalls' }]} max={2} defaultValue={['A-1', 'A-3']} />
      </GassanProvider>,
    );
    expect(cell('Row A, seat 2, Stalls, Taken')).toBeTruthy();
    expect(cell('Row C, seat 4')).toBeTruthy();
    expect([...root().querySelectorAll('.g-seats-legend > li')].map((item) => item.textContent)).toEqual(['Stalls', 'Selected', 'Taken']);
    fireEvent.click(cell('Row B, seat 1, Stalls'));
    expect(screen.getByRole('status').textContent).toBe('You can select up to 2 seats');
    expect(englishLabels.seatMapAvailable).toBe('Available');
  });

  it('U-83 サーバーでも描ける（格子・席・凡例。Tab で止まる席は 1 つ）', () => {
    const html = renderToString(<SeatMap label="座席" rows={ROWS} zones={ZONES} front="スクリーン" defaultValue={['B-2']} />);
    expect(html).toContain('role="grid"');
    expect(html).toContain('aria-label="B 列 2 番、S 席 8,000 円"');
    expect(html.match(/role="gridcell"/g)).toHaveLength(12);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html).toContain('スクリーン');
  });

  it('U-83 SeatMap に data-* と className を渡せる', () => {
    render(<SeatMap label="座席" rows={ROWS} className="mine" data-testid="seats" />);
    expect(screen.getByTestId('seats')).toBe(root());
    expect(root().className).toBe('g-seats mine');
  });

  it('U-83 CSS: 広い表は器の中で横に送り、席は 2rem（--g-seat-size）。選んだ席はアクセント、強制カラーでは Highlight', () => {
    expect(css).toMatch(/\.g-seats-scroll\s*\{[^}]*overflow-x:\s*auto;/);
    expect(css).toMatch(/\.g-seats-plan\s*\{[^}]*inline-size:\s*max-content;/);
    expect(css).toMatch(/\.g-seats-grid\s*\{[^}]*grid-template-columns:\s*auto repeat\(var\(--g-seats-columns, 1\), var\(--g-seat-size, 2rem\)\);/);
    expect(css).toMatch(/\.g-seats-row\s*\{[^}]*grid-template-columns:\s*subgrid;/);
    // 横に送っても、行の名前は手前に残る
    expect(css).toMatch(/\.g-seats-row-label\s*\{[^}]*position:\s*sticky;[^}]*inset-inline-start:\s*0;[^}]*background:\s*var\(--g-surface\);/);
    expect(css).toMatch(/:is\(\.g-seats-seat\[aria-selected="true"\], \.g-seats-swatch\[data-state="selected"\]\)\s*\{[^}]*background:\s*var\(--g-accent\);[^}]*color:\s*var\(--g-on-accent\);/);
    expect(css).toMatch(/\.g-seats-seat:focus-visible\s*\{\s*outline:\s*2px solid var\(--g-focus\);/);
    const forced = css.slice(css.indexOf('.g-seats-readout'));
    expect(forced).toMatch(/@media \(forced-colors: active\)\s*\{\s*:is\(\.g-seats-seat\[aria-selected="true"\][^{]*\{[^}]*forced-color-adjust:\s*none;[^}]*background:\s*Highlight;[^}]*color:\s*HighlightText;/);
  });
});
