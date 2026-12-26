/**
 * 並べ替え（U-40 並べ替えられる一覧・U-41 かんばん）。
 *
 * 見た目と実際のドラッグはヘッドレス Chrome で確かめる。ここでは役割と名前・メニュー・キー・ポインタの流れ・
 * 呼び出しと読み上げを見る。jsdom はレイアウトを持たないので、項目の位置は「上から 50px ごと」に見立てる。
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { KanbanBoard, SortableList, type KanbanColumn, type KanbanMove, type SortableMove } from '../src';
import { resetWarnings } from '../src/internal/dom';
import { mockDirection } from './utils';

afterEach(() => {
  vi.restoreAllMocks();
  resetWarnings();
});

interface Task {
  id: string;
  title: string;
}

const TASKS: Task[] = [
  { id: 'a', title: '設計' },
  { id: 'b', title: '実装' },
  { id: 'c', title: '検証' },
  { id: 'd', title: '公開' },
];

const rect = (left: number, top: number, width: number, height: number): DOMRect => ({
  x: left,
  y: top,
  left,
  top,
  right: left + width,
  bottom: top + height,
  width,
  height,
  toJSON: () => ({}),
});

/**
 * 項目は上から 50px ごと（高さ 40px）。横の一覧は左から 100px ごと（幅 80px）。
 * かんばんの列は左から 300px ごと（幅 280px・高さ 400px）で、一覧は列の見出しの下（40px）から始まる。
 */
function mockLayout(horizontal = false): void {
  const indexOf = (el: Element): number => [...(el.parentElement?.children ?? [])].indexOf(el);
  const columnOf = (el: Element): Element | null => el.closest('.g-kanban-column');
  const left = (el: Element): number => {
    const column = columnOf(el);
    return column ? indexOf(column) * 300 : 0;
  };
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
    return horizontal ? 0 : indexOf(this) * 50;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40);
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return horizontal ? indexOf(this) * 100 : 0;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(80);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (!(this instanceof HTMLElement)) return rect(0, 0, 0, 0);
    const top = columnOf(this) ? 40 : 0;
    if (this.dataset.reorderItem !== undefined) return horizontal ? rect(indexOf(this) * 100, 0, 80, 40) : rect(left(this), top + indexOf(this) * 50, 280, 40);
    if (this.dataset.reorderZone !== undefined) return rect(left(this), 0, horizontal ? 800 : 280, 400);
    if (this.dataset.reorderList !== undefined) return rect(left(this), top, 280, 360);
    return rect(0, 0, 0, 0);
  });
}

const handle = (name: string): HTMLElement => screen.getByRole('button', { name: `「${name}」を並べ替える` });
const status = (): string => document.querySelector('.g-sortable [role="status"], .g-kanban [role="status"]')?.textContent ?? '';
/** 引く。押した点から 6px 動かして引き始め、to まで動かす（離さない）。 */
function dragTo(element: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }): void {
  fireEvent.pointerDown(element, { pointerId: 1, button: 0, clientX: from.x, clientY: from.y });
  fireEvent.pointerMove(element, { pointerId: 1, clientX: from.x, clientY: from.y + 6 });
  fireEvent.pointerMove(element, { pointerId: 1, clientX: to.x, clientY: to.y });
}

function Tasks({
  onReorder,
  ...props
}: {
  onReorder?: (next: Task[], move: SortableMove) => void;
  orientation?: 'vertical' | 'horizontal';
  disabled?: boolean;
}): ReactNode {
  const [items, setItems] = useState(TASKS);
  return (
    <SortableList
      label="作業の順"
      items={items}
      itemKey={(task) => task.id}
      itemLabel={(task) => task.title}
      renderItem={(task, index) => <span data-position={index + 1}>{task.title}</span>}
      onReorder={(next, move) => {
        setItems(next);
        onReorder?.(next, move);
      }}
      {...props}
    />
  );
}

const order = (): string[] => within(screen.getByRole('list', { name: '作業の順' })).getAllByRole('listitem').map((item) => item.dataset.reorderItem ?? '');

describe('並べ替えられる一覧 / U-40', () => {
  it('U-40 並べ替えられる一覧は名前のある list。項目の前のつまみは「〜を並べ替える」という名前のボタンで、押すと前後・先頭・末尾へ移すメニューが開く', async () => {
    const user = userEvent.setup();
    render(<Tasks />);
    const list = screen.getByRole('list', { name: '作業の順' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(4);
    for (const task of TASKS) expect(handle(task.title)).toHaveAttribute('aria-haspopup', 'menu');
    // つまみは項目の中身より前
    const first = within(list).getAllByRole('listitem')[0] as HTMLElement;
    expect(first.firstElementChild?.contains(handle('設計'))).toBe(true);

    await user.click(handle('設計'));
    const menu = screen.getByRole('menu', { name: '「設計」を並べ替える' });
    const items = within(menu).getAllByRole('menuitem');
    expect(items.map((item) => item.querySelector('.g-menu-label')?.textContent)).toEqual(['1 つ前へ移す', '1 つ後ろへ移す', '先頭へ移す', '末尾へ移す']);
    // 先頭の項目は、前と先頭へは移せない。縦の一覧では、キーの組み合わせを添える
    expect(items.map((item) => item.getAttribute('aria-disabled'))).toEqual(['true', null, 'true', null]);
    expect(items.map((item) => item.querySelector('.g-menu-shortcut')?.textContent ?? null)).toEqual(['Alt+↑', 'Alt+↓', null, null]);
  });

  it('U-40 メニューから動かすと onReorder に動かした後の並びと位置を渡し、名前と新しい位置を読み上げて、フォーカスをつまみへ戻す', async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();
    render(<Tasks onReorder={onReorder} />);
    await user.click(handle('設計'));
    await user.click(screen.getByRole('menuitem', { name: '1 つ後ろへ移す' }));
    expect(order()).toEqual(['b', 'a', 'c', 'd']);
    expect(onReorder).toHaveBeenLastCalledWith([TASKS[1], TASKS[0], TASKS[2], TASKS[3]], { id: 'a', from: 0, to: 1 });
    expect(status()).toBe('「設計」を 4 個のうち 2 番目へ移しました');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(handle('設計'));

    await user.click(handle('設計'));
    await user.click(screen.getByRole('menuitem', { name: '末尾へ移す' }));
    expect(order()).toEqual(['b', 'c', 'd', 'a']);
    expect(status()).toBe('「設計」を 4 個のうち 4 番目へ移しました');
    expect(document.activeElement).toBe(handle('設計'));
    await user.click(handle('公開'));
    await user.click(screen.getByRole('menuitem', { name: '先頭へ移す' }));
    expect(order()).toEqual(['d', 'b', 'c', 'a']);
    expect(onReorder).toHaveBeenCalledTimes(3);
  });

  it('U-40 つまみの上の Alt + ↓ / ↑ で 1 つずつ動かす（メニューは開かない）。端では動かさない。横の一覧では ←→ で、右から左の言語では逆', () => {
    const onReorder = vi.fn();
    const { unmount } = render(<Tasks onReorder={onReorder} />);
    handle('設計').focus();
    fireEvent.keyDown(handle('設計'), { key: 'ArrowDown', altKey: true });
    expect(order()).toEqual(['b', 'a', 'c', 'd']);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(handle('設計'));
    expect(status()).toBe('「設計」を 4 個のうち 2 番目へ移しました');
    fireEvent.keyDown(handle('設計'), { key: 'ArrowUp', altKey: true });
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
    // 先頭からは前へ動かない。横の矢印は、縦の一覧（束が 1 つ）では何もしない
    fireEvent.keyDown(handle('設計'), { key: 'ArrowUp', altKey: true });
    fireEvent.keyDown(handle('設計'), { key: 'ArrowRight', altKey: true });
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
    expect(onReorder).toHaveBeenCalledTimes(2);
    unmount();

    const horizontal = render(<Tasks orientation="horizontal" />);
    expect(document.querySelector('.g-sortable')).toHaveAttribute('data-orientation', 'horizontal');
    fireEvent.keyDown(handle('設計'), { key: 'ArrowRight', altKey: true });
    expect(order()).toEqual(['b', 'a', 'c', 'd']);
    fireEvent.keyDown(handle('設計'), { key: 'ArrowLeft', altKey: true });
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
    horizontal.unmount();

    mockDirection();
    render(
      <div dir="rtl">
        <Tasks orientation="horizontal" />
      </div>,
    );
    fireEvent.keyDown(handle('設計'), { key: 'ArrowLeft', altKey: true });
    expect(order()).toEqual(['b', 'a', 'c', 'd']);
    fireEvent.keyDown(handle('設計'), { key: 'ArrowRight', altKey: true });
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('U-40 つまみを掴んで引くと、項目の写しを出し、元の項目は置く先へ先に動かす。離すと onReorder を 1 度だけ呼び、直後の click ではメニューを開かない', async () => {
    mockLayout();
    const onReorder = vi.fn();
    render(<Tasks onReorder={onReorder} />);
    const root = document.querySelector('.g-sortable') as HTMLElement;
    // 押しただけ（4px より小さい動き）では引き始めない
    fireEvent.pointerDown(handle('設計'), { pointerId: 1, button: 0, clientX: 10, clientY: 20 });
    fireEvent.pointerMove(handle('設計'), { pointerId: 1, clientX: 11, clientY: 22 });
    expect(root).not.toHaveAttribute('data-dragging');
    fireEvent.pointerUp(handle('設計'), { pointerId: 1, clientX: 11, clientY: 22 });

    dragTo(handle('設計'), { x: 10, y: 20 }, { x: 10, y: 130 });
    expect(root).toHaveAttribute('data-dragging');
    const ghost = root.querySelector('.g-reorder-ghost') as HTMLElement;
    expect(ghost).toHaveAttribute('aria-hidden', 'true');
    expect(ghost).toHaveAttribute('popover', 'manual');
    expect(ghost).toHaveTextContent('設計');
    // 写しは掴んだ位置を保ってポインタに付く（項目の左上から 10px・20px の所を掴んだ）
    expect(ghost.style.translate).toBe('0px 110px');
    expect(ghost.style.inlineSize).toBe('280px');
    // 「検証」の真ん中（120px）を越えたので、その後ろへ。離すまでは呼ばない
    expect(order()).toEqual(['b', 'c', 'a', 'd']);
    expect(root.querySelector('[data-reorder-item="a"]')).toHaveAttribute('data-dragging');
    // 写しに渡す位置も、置こうとしている位置（3 番目）
    expect(ghost.querySelector('[data-position]')).toHaveAttribute('data-position', '3');
    expect(onReorder).not.toHaveBeenCalled();

    fireEvent.pointerUp(handle('設計'), { pointerId: 1, clientX: 10, clientY: 130 });
    expect(root).not.toHaveAttribute('data-dragging');
    expect(root.querySelector('.g-reorder-ghost')).toBeNull();
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenLastCalledWith([TASKS[1], TASKS[2], TASKS[0], TASKS[3]], { id: 'a', from: 0, to: 2 });
    expect(status()).toBe('「設計」を 4 個のうち 3 番目へ移しました');
    fireEvent.click(handle('設計'));
    expect(screen.queryByRole('menu')).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fireEvent.click(handle('設計'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('U-40 利用側が受け入れなかった並べ替え（キー・引く）は、読み上げない。受け入れられた後は、いまの位置を読み上げる', () => {
    mockLayout();
    // 「検証」（c）は動かさせない利用側
    function Guarded(): ReactNode {
      const [items, setItems] = useState(TASKS);
      return (
        <SortableList
          label="作業の順"
          items={items}
          itemKey={(task) => task.id}
          itemLabel={(task) => task.title}
          renderItem={(task) => <span>{task.title}</span>}
          onReorder={(next, move) => {
            if (move.id !== 'c') setItems(next);
          }}
        />
      );
    }
    render(<Guarded />);
    handle('検証').focus();
    fireEvent.keyDown(handle('検証'), { key: 'ArrowUp', altKey: true });
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
    expect(status()).toBe('');
    dragTo(handle('検証'), { x: 10, y: 120 }, { x: 10, y: 10 });
    fireEvent.pointerUp(handle('検証'), { pointerId: 1, clientX: 10, clientY: 10 });
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
    expect(status()).toBe('');
    // 受け入れられる移動は、読み上げる
    fireEvent.keyDown(handle('設計'), { key: 'ArrowDown', altKey: true });
    expect(order()).toEqual(['b', 'a', 'c', 'd']);
    expect(status()).toBe('「設計」を 4 個のうち 2 番目へ移しました');
  });

  it('U-40 利用側が受け入れなかった並べ替えの後、隣の欄で打っている間に、つまみへフォーカスを奪わない', async () => {
    const user = userEvent.setup();
    function Page(): ReactNode {
      const [note, setNote] = useState('');
      return (
        <>
          <SortableList label="作業の順" items={TASKS} itemKey={(task) => task.id} itemLabel={(task) => task.title} renderItem={(task) => <span>{task.title}</span>} onReorder={() => undefined} />
          <input aria-label="メモ" value={note} onChange={(event) => setNote(event.target.value)} />
        </>
      );
    }
    render(<Page />);
    handle('実装').focus();
    fireEvent.keyDown(handle('実装'), { key: 'ArrowUp', altKey: true });
    const memo = screen.getByRole('textbox', { name: 'メモ' });
    await user.click(memo);
    await user.keyboard('ab');
    expect(memo).toHaveFocus();
    expect(memo).toHaveValue('ab');
  });

  it('U-40 利用側が遅れて反映した並べ替え（保存中の印を出してから、返事の後で並びを替える）も、反映した時に読み上げる', () => {
    let apply = (): void => undefined;
    function Saved(): ReactNode {
      const [items, setItems] = useState(TASKS);
      const [saving, setSaving] = useState(false);
      return (
        <div aria-busy={saving}>
          <SortableList
            label="作業の順"
            items={items}
            itemKey={(task) => task.id}
            itemLabel={(task) => task.title}
            renderItem={(task) => <span>{task.title}</span>}
            onReorder={(next) => {
              setSaving(true);
              apply = () => {
                setItems(next);
                setSaving(false);
              };
            }}
          />
        </div>
      );
    }
    render(<Saved />);
    handle('設計').focus();
    fireEvent.keyDown(handle('設計'), { key: 'ArrowDown', altKey: true });
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
    expect(status()).toBe('');
    act(() => apply());
    expect(order()).toEqual(['b', 'a', 'c', 'd']);
    expect(status()).toBe('「設計」を 4 個のうち 2 番目へ移しました');
  });

  it('U-40 受け入れなかった並べ替えの後、ほかの項目が消えて位置の数字が変わっても、動かしていない項目を「移しました」と読まない', () => {
    function Guarded(): ReactNode {
      const [items, setItems] = useState(TASKS);
      return (
        <>
          <SortableList label="作業の順" items={items} itemKey={(task) => task.id} itemLabel={(task) => task.title} renderItem={(task) => <span>{task.title}</span>} onReorder={() => undefined} />
          <button type="button" onClick={() => setItems((current) => current.filter((task) => task.id !== 'a'))}>
            設計を消す
          </button>
        </>
      );
    }
    render(<Guarded />);
    handle('検証').focus();
    fireEvent.keyDown(handle('検証'), { key: 'ArrowUp', altKey: true });
    expect(status()).toBe('');
    fireEvent.click(screen.getByRole('button', { name: '設計を消す' }));
    expect(order()).toEqual(['b', 'c', 'd']);
    expect(status()).toBe('');
  });

  it('U-40 引いている間の動きと離す合図は window で受ける（並べ替えで項目の DOM が動き、つまみに合図が届かなくなっても続く）。窓を離れたらやめる', () => {
    mockLayout();
    const onReorder = vi.fn();
    render(<Tasks onReorder={onReorder} />);
    const root = document.querySelector('.g-sortable') as HTMLElement;
    fireEvent.pointerDown(handle('設計'), { pointerId: 1, button: 0, clientX: 10, clientY: 20 });
    // この後の合図は、つまみではなく、ポインタの下にある別の要素に届く
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: 10, clientY: 26 });
    expect(root).toHaveAttribute('data-dragging');
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: 10, clientY: 130 });
    expect(order()).toEqual(['b', 'c', 'a', 'd']);
    // ほかのポインタの合図では終わらない
    fireEvent.pointerUp(document.body, { pointerId: 2, clientX: 10, clientY: 130 });
    expect(root).toHaveAttribute('data-dragging');
    fireEvent.pointerUp(document.body, { pointerId: 1, clientX: 10, clientY: 130 });
    expect(root).not.toHaveAttribute('data-dragging');
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenLastCalledWith([TASKS[1], TASKS[2], TASKS[0], TASKS[3]], { id: 'a', from: 0, to: 2 });

    // 窓を離れると離す合図が届かないことがあるので、やめて元の並びに戻す
    dragTo(handle('公開'), { x: 10, y: 170 }, { x: 10, y: 10 });
    expect(order()).toEqual(['d', 'b', 'c', 'a']);
    fireEvent.blur(window);
    expect(root).not.toHaveAttribute('data-dragging');
    expect(order()).toEqual(['b', 'c', 'a', 'd']);
    expect(onReorder).toHaveBeenCalledTimes(1);
  });

  it('U-40 引いている間に Esc を押すと元の並びに戻し、onReorder は呼ばない。元の位置で離しても呼ばない。右ボタンでは掴まない', () => {
    mockLayout();
    const onReorder = vi.fn();
    render(<Tasks onReorder={onReorder} />);
    const root = document.querySelector('.g-sortable') as HTMLElement;
    dragTo(handle('公開'), { x: 10, y: 170 }, { x: 10, y: 10 });
    expect(order()).toEqual(['d', 'a', 'b', 'c']);
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    fireEvent(document.body, escape);
    // 外のモーダルまで閉じない
    expect(escape.defaultPrevented).toBe(true);
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
    expect(root).not.toHaveAttribute('data-dragging');
    fireEvent.pointerUp(handle('公開'), { pointerId: 1, clientX: 10, clientY: 10 });
    expect(onReorder).not.toHaveBeenCalled();

    dragTo(handle('実装'), { x: 10, y: 70 }, { x: 10, y: 130 });
    expect(order()).toEqual(['a', 'c', 'b', 'd']);
    fireEvent.pointerMove(handle('実装'), { pointerId: 1, clientX: 10, clientY: 60 });
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
    fireEvent.pointerUp(handle('実装'), { pointerId: 1, clientX: 10, clientY: 60 });
    expect(onReorder).not.toHaveBeenCalled();

    fireEvent.pointerDown(handle('設計'), { pointerId: 2, button: 2, clientX: 10, clientY: 20 });
    fireEvent.pointerMove(handle('設計'), { pointerId: 2, clientX: 10, clientY: 130 });
    expect(root).not.toHaveAttribute('data-dragging');
  });

  it('U-40 disabled ではつまみを押せない。itemKey が重複していたら開発時に警告する（D-13）', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockLayout();
    const { unmount } = render(<Tasks disabled />);
    for (const task of TASKS) expect(handle(task.title)).toBeDisabled();
    unmount();
    expect(warn).not.toHaveBeenCalled();
    render(
      <SortableList
        label="作業の順"
        items={[TASKS[0] as Task, TASKS[0] as Task]}
        itemKey={(task) => task.id}
        itemLabel={(task) => task.title}
        renderItem={(task) => task.title}
        onReorder={() => undefined}
      />,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('SortableList: itemKey が重複している（a）');
  });
});

const COLUMNS: KanbanColumn<Task>[] = [
  { id: 'todo', label: '未着手', items: [TASKS[0] as Task, TASKS[1] as Task, TASKS[2] as Task] },
  { id: 'doing', label: '進行中', items: [TASKS[3] as Task] },
  { id: 'done', label: '完了', items: [] },
];

function Board({ onMove, footer = false, disabled }: { onMove?: (next: KanbanColumn<Task>[], move: KanbanMove) => void; footer?: boolean; disabled?: boolean }): ReactNode {
  const [columns, setColumns] = useState(COLUMNS);
  return (
    <KanbanBoard
      label="開発の板"
      columns={columns}
      itemKey={(task) => task.id}
      itemLabel={(task) => task.title}
      renderItem={(task) => <span>{task.title}</span>}
      onMove={(next, move) => {
        setColumns(next);
        onMove?.(next, move);
      }}
      columnFooter={footer ? (column) => <button type="button">{`${column.label}に足す`}</button> : undefined}
      disabled={disabled}
      data-testid="board"
    />
  );
}

const cards = (column: string): string[] =>
  within(screen.getByRole('list', { name: column }))
    .queryAllByRole('listitem')
    .map((item) => item.dataset.reorderItem ?? '');

describe('かんばん / U-41', () => {
  it('U-41 かんばんは名前のあるまとまりで、列は名前のあるまとまりと一覧。カードの数を列の名前の隣に出し、列の下に操作を置ける', () => {
    render(<Board footer />);
    const board = screen.getByRole('group', { name: '開発の板' });
    expect(screen.getByTestId('board')).toBe(board);
    for (const column of COLUMNS) {
      const group = within(board).getByRole('group', { name: column.label });
      expect(within(group).getByRole('list', { name: column.label })).toBeInTheDocument();
      expect(group.querySelector('.g-kanban-count')).toHaveTextContent(String(column.items.length));
      expect(within(group).getByRole('button', { name: `${column.label}に足す` })).toBeInTheDocument();
    }
    expect(cards('未着手')).toEqual(['a', 'b', 'c']);
    expect(cards('完了')).toEqual([]);
    // 列は横に送れる窓の中に並ぶ
    expect(board.querySelector('.g-scroll .g-kanban-columns')?.children).toHaveLength(3);
  });

  it('U-41 つまみのメニューには、列の中の移動に続けてほかの列へ移す項目が並ぶ。選ぶとその列の先頭へ移し、列の名前と位置を読み上げて、移した先のつまみへフォーカスを戻す', async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    await user.click(handle('実装'));
    const menu = screen.getByRole('menu', { name: '「実装」を並べ替える' });
    expect(within(menu).getAllByRole('menuitem').map((item) => item.querySelector('.g-menu-label')?.textContent)).toEqual([
      '1 つ前へ移す',
      '1 つ後ろへ移す',
      '先頭へ移す',
      '末尾へ移す',
      '「進行中」へ移す',
      '「完了」へ移す',
    ]);
    expect(within(menu).getAllByRole('separator')).toHaveLength(1);
    await user.click(within(menu).getByRole('menuitem', { name: '「進行中」へ移す' }));
    expect(cards('未着手')).toEqual(['a', 'c']);
    expect(cards('進行中')).toEqual(['b', 'd']);
    expect(onMove).toHaveBeenCalledTimes(1);
    const [next, move] = onMove.mock.calls[0] as [KanbanColumn<Task>[], KanbanMove];
    expect(next.map((column) => column.items.map((task) => task.id))).toEqual([['a', 'c'], ['b', 'd'], []]);
    expect(next.map((column) => column.label)).toEqual(['未着手', '進行中', '完了']);
    expect(move).toEqual({ id: 'b', from: { column: 'todo', index: 1 }, to: { column: 'doing', index: 0 } });
    expect(status()).toBe('「実装」を「進行中」の 2 個のうち 1 番目へ移しました');
    expect(document.activeElement).toBe(handle('実装'));
    expect(screen.getByRole('group', { name: '未着手' }).querySelector('.g-kanban-count')).toHaveTextContent('2');
  });

  it('U-41 つまみの上の Alt + →／← で隣の列の同じ位置（無ければ末尾）へ、Alt + ↑／↓ で列の中を動かす。端の列からは外へ動かさない', () => {
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    handle('検証').focus();
    fireEvent.keyDown(handle('検証'), { key: 'ArrowRight', altKey: true });
    // 3 番目にいたが、隣の列は 1 枚なので末尾（2 番目）
    expect(cards('進行中')).toEqual(['d', 'c']);
    expect(document.activeElement).toBe(handle('検証'));
    expect(status()).toBe('「検証」を「進行中」の 2 個のうち 2 番目へ移しました');
    fireEvent.keyDown(handle('検証'), { key: 'ArrowUp', altKey: true });
    expect(cards('進行中')).toEqual(['c', 'd']);
    fireEvent.keyDown(handle('検証'), { key: 'ArrowRight', altKey: true });
    expect(cards('完了')).toEqual(['c']);
    fireEvent.keyDown(handle('検証'), { key: 'ArrowRight', altKey: true });
    expect(cards('完了')).toEqual(['c']);
    expect(onMove).toHaveBeenCalledTimes(3);
    fireEvent.keyDown(handle('設計'), { key: 'ArrowLeft', altKey: true });
    expect(cards('未着手')).toEqual(['a', 'b']);
    expect(onMove).toHaveBeenCalledTimes(3);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('U-41 カードを引いて、ほかの列の途中にも空の列にも置ける。引いている間は、カードが上にある列に印を付ける', () => {
    mockLayout();
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    const board = screen.getByRole('group', { name: '開発の板' });
    const column = (name: string): HTMLElement => within(board).getByRole('group', { name });
    // 「未着手」の 1 枚目を、「進行中」（x: 300〜580）の 1 枚目の真ん中（y: 60）より下へ
    dragTo(handle('設計'), { x: 10, y: 60 }, { x: 320, y: 100 });
    expect(cards('未着手')).toEqual(['b', 'c']);
    expect(cards('進行中')).toEqual(['d', 'a']);
    expect(column('進行中')).toHaveAttribute('data-over');
    expect(column('未着手')).not.toHaveAttribute('data-over');
    expect(board.querySelector('.g-reorder-ghost .g-kanban-card')).toHaveTextContent('設計');
    // そのまま空の列（x: 600〜880）へ
    fireEvent.pointerMove(handle('設計'), { pointerId: 1, clientX: 700, clientY: 200 });
    expect(cards('進行中')).toEqual(['d']);
    expect(cards('完了')).toEqual(['a']);
    expect(column('完了')).toHaveAttribute('data-over');
    expect(onMove).not.toHaveBeenCalled();
    fireEvent.pointerUp(handle('設計'), { pointerId: 1, clientX: 700, clientY: 200 });
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0]?.[1]).toEqual({ id: 'a', from: { column: 'todo', index: 0 }, to: { column: 'done', index: 0 } });
    expect(status()).toBe('「設計」を「完了」の 1 個のうち 1 番目へ移しました');
    expect(column('完了')).not.toHaveAttribute('data-over');
    expect(board).not.toHaveAttribute('data-dragging');
    // 列をまたぐとカードは作り直される。フォーカスがどこにも無ければ、置いたカードのつまみへ戻す
    expect(handle('設計')).toHaveFocus();

    // ほかの所にフォーカスがあるなら奪わない（「未着手」の 1 枚目を「進行中」へ）
    handle('公開').focus();
    dragTo(handle('実装'), { x: 10, y: 60 }, { x: 320, y: 100 });
    fireEvent.pointerUp(document.body, { pointerId: 1, clientX: 320, clientY: 100 });
    expect(cards('進行中')).toEqual(['d', 'b']);
    expect(handle('公開')).toHaveFocus();
  });

  it('U-41 disabled ではつまみを押せない。列の id とカードの itemKey の重複は開発時に警告する（D-13）', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { unmount } = render(<Board disabled />);
    for (const task of TASKS) expect(handle(task.title)).toBeDisabled();
    unmount();
    expect(warn).not.toHaveBeenCalled();
    render(
      <KanbanBoard
        label="開発の板"
        columns={[
          { id: 'todo', label: '未着手', items: [TASKS[0] as Task] },
          { id: 'todo', label: '進行中', items: [TASKS[0] as Task] },
        ]}
        itemKey={(task) => task.id}
        itemLabel={(task) => task.title}
        renderItem={(task) => task.title}
        onMove={() => undefined}
      />,
    );
    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages.some((message) => message.includes('KanbanBoard: columns の id が重複している（todo）'))).toBe(true);
    expect(messages.some((message) => message.includes('KanbanBoard: itemKey が重複している（a）'))).toBe(true);
  });
});
