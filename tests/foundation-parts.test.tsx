/**
 * 土台の部品（U-36 ツールバー・U-37 大きさを変えられる面・U-38 下の案内・U-39 見えている項目だけを描く一覧）。
 *
 * 見た目はヘッドレス Chrome で確かめる。ここでは役割と名前・キー操作・ポインタでの操作・呼び出しを見る。
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BottomNav, IconButton, SearchInput, SplitPane, Toolbar, ToolbarGroup, VirtualList, type VirtualListHandle } from '../src';
import { resetWarnings } from '../src/internal/dom';
import { mockDirection } from './utils';

afterEach(() => {
  vi.restoreAllMocks();
  resetWarnings();
});

const button = (name: string): HTMLElement => screen.getByRole('button', { name });
const stops = (root: HTMLElement): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('[tabindex="0"]')];

describe('ツールバー / U-36', () => {
  it('U-36 ツールバーは名前のある toolbar で、Tab で止まるのは 1 つ。←→ と Home / End で操作の間を移り、端で回る', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Toolbar label="書式" data-testid="bar">
          <IconButton label="太字">B</IconButton>
          <IconButton label="斜体">I</IconButton>
          <IconButton label="下線">U</IconButton>
        </Toolbar>
        <button type="button">次の操作</button>
      </>,
    );
    const bar = screen.getByRole('toolbar', { name: '書式' });
    expect(screen.getByTestId('bar')).toBe(bar);
    expect(bar).not.toHaveAttribute('aria-orientation');
    expect(stops(bar)).toEqual([button('太字')]);

    await user.tab();
    expect(document.activeElement).toBe(button('太字'));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(button('斜体'));
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(button('下線'));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(button('太字'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(button('下線'));
    await user.keyboard('{Home}{ArrowRight}');
    expect(document.activeElement).toBe(button('斜体'));

    // Tab は外へ出て、戻ると前にいた操作に止まる
    await user.tab();
    expect(document.activeElement).toBe(button('次の操作'));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(button('斜体'));
    expect(stops(bar)).toEqual([button('斜体')]);
  });

  it('U-36 縦のツールバーは ↑↓ で移り、右から左の文書では ←→ の向きを返す', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <Toolbar label="道具" orientation="vertical">
        <IconButton label="選択">V</IconButton>
        <IconButton label="切り抜き">C</IconButton>
      </Toolbar>,
    );
    expect(screen.getByRole('toolbar', { name: '道具' })).toHaveAttribute('aria-orientation', 'vertical');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(button('選択'));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(button('切り抜き'));
    await user.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(button('選択'));
    unmount();

    // 操作を 3 つにする（2 つだと、端で回るので向きを取り違えていても通る）
    mockDirection();
    render(
      <div dir="rtl">
        <Toolbar label="書式">
          <IconButton label="太字">B</IconButton>
          <IconButton label="斜体">I</IconButton>
          <IconButton label="下線">U</IconButton>
        </Toolbar>
      </div>,
    );
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(button('斜体'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(button('下線'));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(button('斜体'));
  });

  it('U-36 使えない操作は飛ばし、aria-disabled の操作には止まる。文字の欄の上では矢印を奪わない', async () => {
    const user = userEvent.setup();
    render(
      <Toolbar label="一覧の操作">
        <IconButton label="更新">R</IconButton>
        <IconButton label="削除" disabled>
          D
        </IconButton>
        <IconButton label="共有" aria-disabled="true">
          S
        </IconButton>
        <SearchInput aria-label="検索" defaultValue="abc" />
      </Toolbar>,
    );
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(button('共有'));
    await user.keyboard('{ArrowRight}');
    const search = screen.getByRole('searchbox', { name: '検索' });
    expect(document.activeElement).toBe(search);
    // 欄の中の ←→ と Home は入力位置を動かすキーなので、ツールバーは受けない
    await user.keyboard('{ArrowLeft}{Home}{ArrowRight}');
    expect(document.activeElement).toBe(search);
  });

  it('U-36 まとまりは名前のある group。同じ名前のラジオは 1 つの止まり先にまとめ、中に開いたポップアップの中身は数えない', async () => {
    const user = userEvent.setup();
    render(
      <Toolbar label="表示">
        <ToolbarGroup label="並べ方">
          <label>
            <input type="radio" name="view" value="list" />
            一覧
          </label>
          <label>
            <input type="radio" name="view" value="grid" defaultChecked />
            格子
          </label>
        </ToolbarGroup>
        <ToolbarGroup label="そのほか" align="end">
          <IconButton label="絞り込み">F</IconButton>
          <div popover="auto">
            <button type="button">ポップアップの中の操作</button>
          </div>
        </ToolbarGroup>
      </Toolbar>,
    );
    const bar = screen.getByRole('toolbar', { name: '表示' });
    expect(within(bar).getByRole('group', { name: '並べ方' })).toContainElement(screen.getByRole('radio', { name: '格子' }));
    expect(within(bar).getByRole('group', { name: 'そのほか' })).toHaveAttribute('data-align', 'end');
    // 止まり先は選んでいるラジオ。選んでいないラジオとポップアップの中のボタンには tabindex を書かない
    expect(stops(bar)).toEqual([screen.getByRole('radio', { name: '格子' })]);
    expect(screen.getByRole('radio', { name: '一覧' })).not.toHaveAttribute('tabindex');
    expect(screen.getByText('ポップアップの中の操作')).not.toHaveAttribute('tabindex');
    button('絞り込み').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: '格子' }));
  });

  it('U-36 止まり先の操作が自分の状態で使えなくなっても、止まり先を残す。選び直したラジオは次の止まり先になり、中の部品が書いた tabindex には触らない', async () => {
    const user = userEvent.setup();
    // 取り消すものが無くなると、自分で使えなくなる（ツールバーは描き直されない）
    function Undo(): ReactNode {
      const [left, setLeft] = useState(1);
      return (
        <button type="button" disabled={left === 0} onClick={() => setLeft(0)}>
          取り消す
        </button>
      );
    }
    render(
      <Toolbar label="編集">
        <Undo />
        <IconButton label="やり直す">R</IconButton>
        <label>
          <input type="radio" name="tool" defaultChecked />
          選ぶ
        </label>
        <label>
          <input type="radio" name="tool" />
          描く
        </label>
        <div popover="auto">
          <button type="button" tabIndex={-1}>
            メニューの項目
          </button>
        </div>
      </Toolbar>,
    );
    const bar = screen.getByRole('toolbar', { name: '編集' });
    expect(stops(bar)).toEqual([button('取り消す')]);
    await user.click(button('取り消す'));
    await waitFor(() => expect(stops(bar)).toEqual([button('やり直す')]));
    expect(button('取り消す')).not.toHaveAttribute('tabindex');

    await user.click(screen.getByRole('radio', { name: '描く' }));
    expect(stops(bar)).toEqual([screen.getByRole('radio', { name: '描く' })]);
    expect(screen.getByRole('radio', { name: '選ぶ' })).not.toHaveAttribute('tabindex');
    expect(button('やり直す')).toHaveAttribute('tabindex', '-1');
    // ポップアップの中の操作は止まり先に数えず、その部品が自分で書いた tabindex も消さない
    expect(screen.getByText('メニューの項目')).toHaveAttribute('tabindex', '-1');
  });
});

function mockBox(element: HTMLElement, width: number, height: number): void {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  });
}

describe('大きさを変えられる面 / U-37', () => {
  const bar = (name = 'サイドバー'): HTMLElement => screen.getByRole('separator', { name });

  it('U-37 仕切りはフォーカスできる separator で、大きさを持つ面を指し、いまの大きさを値として読む', () => {
    render(<SplitPane label="サイドバー" start={<p>フォルダ</p>} end={<p>中身</p>} defaultSize={240} min={160} max={400} data-testid="split" />);
    const root = screen.getByTestId('split');
    expect(root.style.getPropertyValue('--g-splitter-size')).toBe('240px');
    expect(bar()).toHaveAttribute('tabindex', '0');
    expect(bar()).toHaveAttribute('aria-orientation', 'vertical');
    expect(bar()).toHaveAttribute('aria-valuenow', '240');
    expect(bar()).toHaveAttribute('aria-valuemin', '160');
    expect(bar()).toHaveAttribute('aria-valuemax', '400');
    expect(bar()).toHaveAttribute('aria-valuetext', '240 ピクセル');
    const pane = document.getElementById(bar().getAttribute('aria-controls') ?? '');
    expect(pane).toHaveTextContent('フォルダ');
    // DOM の順は 始めの面 → 仕切り → 終わりの面（Tab と読み上げの順が見た目と同じ）
    expect([...root.children].map((child) => child.textContent)).toEqual(['フォルダ', '', '中身']);
  });

  it('U-37 矢印キーで step ずつ動かし、Home / End で下限と上限へ。端で止まり、onSizeChange に知らせる', async () => {
    const user = userEvent.setup();
    const onSizeChange = vi.fn();
    const { unmount } = render(<SplitPane label="サイドバー" start="左" end="右" defaultSize={240} min={160} max={400} onSizeChange={onSizeChange} />);
    bar().focus();
    await user.keyboard('{ArrowRight}');
    expect(bar()).toHaveAttribute('aria-valuenow', '256');
    expect(onSizeChange).toHaveBeenLastCalledWith(256);
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(bar()).toHaveAttribute('aria-valuenow', '224');
    await user.keyboard('{Home}');
    expect(bar()).toHaveAttribute('aria-valuenow', '160');
    onSizeChange.mockClear();
    await user.keyboard('{ArrowLeft}');
    expect(bar()).toHaveAttribute('aria-valuenow', '160');
    expect(onSizeChange).not.toHaveBeenCalled();
    await user.keyboard('{End}{ArrowRight}');
    expect(bar()).toHaveAttribute('aria-valuenow', '400');
    unmount();

    // 終わりの側が大きさを持つなら、仕切りを始めの側へ動かすと広がる。上下に積むと ↑↓ で動かす
    const inspector = render(<SplitPane label="プロパティ" primary="end" start="絵" end="設定" defaultSize={240} />);
    bar('プロパティ').focus();
    await user.keyboard('{ArrowLeft}');
    expect(bar('プロパティ')).toHaveAttribute('aria-valuenow', '256');
    inspector.unmount();
    render(<SplitPane label="タイムライン" orientation="vertical" primary="end" start="画面" end="トラック" defaultSize={240} step={8} />);
    expect(bar('タイムライン')).toHaveAttribute('aria-orientation', 'horizontal');
    bar('タイムライン').focus();
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}');
    expect(bar('タイムライン')).toHaveAttribute('aria-valuenow', '248');
  });

  it('U-37 右から左の言語では、仕切りの動く向きに合わせて ←→ を返す。ポインタの位置も右の端から測る', () => {
    mockDirection();
    render(
      <div dir="rtl">
        <SplitPane label="サイドバー" start="右" end="左" defaultSize={240} min={160} max={400} data-testid="split" />
      </div>,
    );
    // 始めの側の面は右にある。仕切りを左へ動かすと広がる
    fireEvent.keyDown(bar(), { key: 'ArrowLeft' });
    expect(bar()).toHaveAttribute('aria-valuenow', '256');
    fireEvent.keyDown(bar(), { key: 'ArrowRight' });
    fireEvent.keyDown(bar(), { key: 'ArrowRight' });
    expect(bar()).toHaveAttribute('aria-valuenow', '224');
    mockBox(screen.getByTestId('split'), 800, 600);
    // 器の右の端（800）から 224px の所が仕切り。そこから左へ 60px 引く
    fireEvent.pointerDown(bar(), { pointerId: 1, button: 0, clientX: 576 });
    fireEvent.pointerMove(bar(), { pointerId: 1, clientX: 516 });
    expect(bar()).toHaveAttribute('aria-valuenow', '284');
    fireEvent.pointerUp(bar(), { pointerId: 1 });
  });

  it('U-37 collapsible なら Enter で畳み、もう一度で元の大きさに戻す。畳んだ面は hidden で、値は 0 と「たたんでいます」', async () => {
    const user = userEvent.setup();
    const onCollapsedChange = vi.fn();
    render(<SplitPane label="サイドバー" start={<p>フォルダ</p>} end="右" defaultSize={240} min={160} collapsible onCollapsedChange={onCollapsedChange} />);
    const pane = document.getElementById(bar().getAttribute('aria-controls') ?? '') as HTMLElement;
    expect(bar()).toHaveAttribute('aria-valuemin', '0');
    bar().focus();
    await user.keyboard('{Enter}');
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(pane).toHaveAttribute('hidden');
    expect(bar()).toHaveAttribute('aria-valuenow', '0');
    expect(bar()).toHaveAttribute('aria-valuetext', 'たたんでいます');
    await user.keyboard('{Enter}');
    expect(pane).not.toHaveAttribute('hidden');
    expect(bar()).toHaveAttribute('aria-valuenow', '240');

    // 下限からさらに狭めると畳み、畳んだ所から広げると下限で開く
    await user.keyboard('{Home}{ArrowLeft}');
    expect(pane).toHaveAttribute('hidden');
    await user.keyboard('{ArrowLeft}');
    expect(pane).toHaveAttribute('hidden');
    await user.keyboard('{ArrowRight}');
    expect(pane).not.toHaveAttribute('hidden');
    expect(bar()).toHaveAttribute('aria-valuenow', '160');
  });

  it('U-37 仕切りを掴んで引くと、指の動いた分だけ大きさが変わる。器に収まる所で止まり、下限の半分より先まで引くと畳む', () => {
    render(<SplitPane label="サイドバー" start="左" end="右" defaultSize={240} min={160} max={900} collapsible data-testid="split" />);
    const root = screen.getByTestId('split');
    mockBox(root, 800, 600);
    // 線の少し右（仕切りから 3px）を掴んでも、仕切りは飛ばない
    fireEvent.pointerDown(bar(), { pointerId: 1, button: 0, clientX: 243 });
    expect(root).toHaveAttribute('data-dragging');
    expect(bar()).toHaveAttribute('aria-valuenow', '240');
    fireEvent.pointerMove(bar(), { pointerId: 1, clientX: 303 });
    expect(bar()).toHaveAttribute('aria-valuenow', '300');
    // 上限（900）より器（800）が狭いので、仕切りの 1px を残した 799 で止まる
    fireEvent.pointerMove(bar(), { pointerId: 1, clientX: 2000 });
    expect(bar()).toHaveAttribute('aria-valuenow', '799');
    fireEvent.pointerMove(bar(), { pointerId: 1, clientX: 100 });
    expect(bar()).toHaveAttribute('aria-valuenow', '160');
    fireEvent.pointerMove(bar(), { pointerId: 1, clientX: 60 });
    expect(bar()).toHaveAttribute('aria-valuenow', '0');
    fireEvent.pointerMove(bar(), { pointerId: 1, clientX: 200 });
    expect(bar()).toHaveAttribute('aria-valuenow', '197');
    fireEvent.pointerUp(bar(), { pointerId: 1 });
    expect(root).not.toHaveAttribute('data-dragging');
    // 離した後の動きでは変わらない。終わりの面の端の当たり（飾り）からも掴める
    fireEvent.pointerMove(bar(), { pointerId: 1, clientX: 400 });
    expect(bar()).toHaveAttribute('aria-valuenow', '197');
    const grab = root.querySelector('.g-splitter-grab') as HTMLElement;
    expect(grab).toHaveAttribute('aria-hidden', 'true');
    fireEvent.pointerDown(grab, { pointerId: 2, button: 0, clientX: 199 });
    fireEvent.pointerMove(grab, { pointerId: 2, clientX: 259 });
    expect(bar()).toHaveAttribute('aria-valuenow', '257');
    // 右ボタンでは掴まない
    fireEvent.pointerUp(grab, { pointerId: 2 });
    fireEvent.pointerDown(bar(), { pointerId: 3, button: 2, clientX: 257 });
    expect(root).not.toHaveAttribute('data-dragging');
    // 引いて畳んだ後に開くと、掴む前の大きさに戻る（畳む途中で通った下限の 160 ではない）
    fireEvent.pointerDown(bar(), { pointerId: 4, button: 0, clientX: 257 });
    fireEvent.pointerMove(bar(), { pointerId: 4, clientX: 120 });
    expect(bar()).toHaveAttribute('aria-valuenow', '160');
    fireEvent.pointerMove(bar(), { pointerId: 4, clientX: 10 });
    fireEvent.pointerUp(bar(), { pointerId: 4 });
    expect(bar()).toHaveAttribute('aria-valuenow', '0');
    fireEvent.keyDown(bar(), { key: 'Enter' });
    expect(bar()).toHaveAttribute('aria-valuenow', '257');
  });
});

const ICON = <svg aria-hidden="true" />;

describe('下の案内 / U-38', () => {
  it('U-38 下の案内は名前のある navigation で、いまの画面に aria-current。行き先があればリンク、無ければボタンで、押すと onSelect を呼ぶ', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <BottomNav
        label="メイン"
        current="home"
        onSelect={onSelect}
        data-testid="nav"
        items={[
          { id: 'home', label: 'ホーム', icon: ICON, href: '#/home' },
          { id: 'search', label: 'さがす', icon: ICON, href: '#/search' },
          { id: 'new', label: '作る', icon: ICON },
        ]}
      />,
    );
    const nav = screen.getByRole('navigation', { name: 'メイン' });
    expect(screen.getByTestId('nav')).toBe(nav);
    expect(nav).not.toHaveAttribute('data-position');
    expect(within(nav).getAllByRole('listitem')).toHaveLength(3);
    const home = within(nav).getByRole('link', { name: 'ホーム' });
    expect(home).toHaveAttribute('href', '#/home');
    expect(home).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'さがす' })).not.toHaveAttribute('aria-current');
    await user.click(within(nav).getByRole('button', { name: '作る' }));
    expect(onSelect).toHaveBeenLastCalledWith('new');
    await user.click(within(nav).getByRole('link', { name: 'さがす' }));
    expect(onSelect).toHaveBeenLastCalledWith('search');
  });

  it('U-38 件数の印は飾りで、読み上げ名に添える。0 は出さない。fixed で下の端に固定し、項目が 6 個以上・id の重複は開発時に警告する', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <BottomNav
        label="メイン"
        fixed
        items={[
          { id: 'home', label: 'ホーム', icon: ICON, badge: 0 },
          { id: 'inbox', label: '受信箱', icon: ICON, badge: 12, badgeLabel: '未読 12件' },
          { id: 'cart', label: 'カート', icon: ICON, badge: '9+' },
          { id: 'a', label: 'A', icon: ICON },
          { id: 'a', label: 'B', icon: ICON },
          { id: 'c', label: 'C', icon: ICON },
        ]}
      />,
    );
    const nav = screen.getByRole('navigation', { name: 'メイン' });
    expect(nav).toHaveAttribute('data-position', 'fixed');
    const inbox = within(nav).getByRole('button', { name: '受信箱 未読 12件' });
    expect(inbox.querySelector('.g-bottomnav-badge')).toHaveTextContent('12');
    expect(inbox.querySelector('.g-bottomnav-icon')).toHaveAttribute('aria-hidden', 'true');
    expect(within(nav).getByRole('button', { name: 'カート 9+' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'ホーム' }).querySelector('.g-bottomnav-badge')).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('items[].id'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('5 個まで'));
  });
});

describe('見えている項目だけを描く一覧 / U-39', () => {
  const viewportOf = (name: string): HTMLElement => screen.getByRole('group', { name });
  const positions = (): number[] => screen.getAllByRole('listitem').map((item) => Number(item.getAttribute('aria-posinset')));

  it('U-39 窓に見えている行とその前後だけを描き、項目は全体の数と位置を持つ。窓は名前のあるまとまりで Tab で止まる', () => {
    render(<VirtualList label="ログ" count={1000} itemSize={20} height={200} overscan={2} renderItem={(index) => `行 ${String(index + 1)}`} data-testid="list" />);
    const viewport = viewportOf('ログ');
    expect(viewport).toHaveAttribute('tabindex', '0');
    expect(screen.getByTestId('list')).toContainElement(viewport);
    expect(screen.getByTestId('list').style.blockSize).toBe('200px');
    const list = within(viewport).getByRole('list');
    expect(list.style.blockSize).toBe('20000px');
    // 高さ 200px に 20px の行が 10 行（下の端に接するだけの 11 行目は見えていない）、その後ろに 2 行
    expect(positions()).toEqual(Array.from({ length: 12 }, (_, index) => index + 1));
    const first = screen.getAllByRole('listitem')[0] as HTMLElement;
    expect(first).toHaveAttribute('aria-setsize', '1000');
    expect(first).toHaveTextContent('行 1');
  });

  it('U-39 スクロールすると描く行を入れ替え、見えている範囲を onRangeChange に知らせる', () => {
    const onRangeChange = vi.fn();
    render(<VirtualList label="ログ" count={1000} itemSize={20} height={200} overscan={2} renderItem={(index) => `行 ${String(index + 1)}`} onRangeChange={onRangeChange} />);
    expect(onRangeChange).toHaveBeenLastCalledWith(0, 9);
    const viewport = viewportOf('ログ');
    viewport.scrollTop = 2000;
    fireEvent.scroll(viewport);
    expect(positions()).toEqual(Array.from({ length: 14 }, (_, index) => index + 99));
    expect(onRangeChange).toHaveBeenLastCalledWith(100, 109);
    // 行の途中まで送ると、下の端にかかった行も見えている範囲に入る
    viewport.scrollTop = 2005;
    fireEvent.scroll(viewport);
    expect(onRangeChange).toHaveBeenLastCalledWith(100, 110);
    viewport.scrollTop = 2000;
    fireEvent.scroll(viewport);
    const row = (screen.getAllByRole('listitem')[2] as HTMLElement).parentElement as HTMLElement;
    expect(row.style.insetBlockStart).toBe('2000px');
    expect(row.style.blockSize).toBe('20px');
    // 最後まで送っても、無い行は描かない
    viewport.scrollTop = 19800;
    fireEvent.scroll(viewport);
    expect(positions().at(-1)).toBe(1000);
    expect(onRangeChange).toHaveBeenLastCalledWith(990, 999);
  });

  it('U-39 見えている行が変わらない間は、スクロールしても描き直さない', () => {
    const renderItem = vi.fn((index: number) => `行 ${String(index + 1)}`);
    render(<VirtualList label="ログ" count={1000} itemSize={20} height={200} overscan={2} renderItem={renderItem} />);
    const viewport = viewportOf('ログ');
    const scrollTo = (top: number): void => {
      viewport.scrollTop = top;
      fireEvent.scroll(viewport);
    };
    // 1px でも送ると、下の端に 11 行目がかかる
    scrollTo(1);
    const before = renderItem.mock.calls.length;
    // 同じ行の中（1〜19px）を送っている間は、見えている行は 1〜11 行目のまま
    for (const top of [4, 11, 19]) scrollTo(top);
    expect(renderItem.mock.calls.length).toBe(before);
    // 1 行目が上へ出きると、見えている行は 2〜11 行目
    scrollTo(20);
    expect(renderItem.mock.calls.length).toBeGreaterThan(before);
    expect(positions()).toEqual(Array.from({ length: 13 }, (_, index) => index + 1));
  });

  it('U-39 高さが項目ごとに違えば位置を足し上げて置き、columns で格子にする（行の高さはその行でいちばん高い項目）', () => {
    const sizeOf = (index: number): number => (index % 2 === 1 ? 40 : 20);
    const { unmount } = render(<VirtualList label="メモ" count={6} itemSize={sizeOf} gap={4} height={400} renderItem={(index) => `メモ ${String(index + 1)}`} />);
    const rows = screen.getAllByRole('listitem').map((item) => (item.parentElement as HTMLElement).style);
    expect(rows.map((style) => [style.insetBlockStart, style.blockSize])).toEqual([
      ['0px', '20px'],
      ['24px', '40px'],
      ['68px', '20px'],
      ['92px', '40px'],
      ['136px', '20px'],
      ['160px', '40px'],
    ]);
    expect(within(viewportOf('メモ')).getByRole('list').style.blockSize).toBe('200px');
    unmount();

    render(<VirtualList label="写真" count={10} columns={3} itemSize={sizeOf} gap={8} height={400} renderItem={(index) => `写真 ${String(index + 1)}`} />);
    const cells = screen.getAllByRole('listitem');
    expect(cells).toHaveLength(10);
    expect(cells[9]).toHaveAttribute('aria-posinset', '10');
    const gridRows = [...new Set(cells.map((cell) => cell.parentElement as HTMLElement))];
    expect(gridRows.map((row) => row.children.length)).toEqual([3, 3, 3, 1]);
    expect(gridRows[0]).toHaveAttribute('role', 'presentation');
    expect(gridRows[0]?.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))');
    expect(gridRows[0]?.style.columnGap).toBe('8px');
    // 1 行目は 20・40・20 のうち 40、4 行目は 40（10 個目）だけ
    expect(gridRows.map((row) => [row.style.insetBlockStart, row.style.blockSize])).toEqual([
      ['0px', '40px'],
      ['48px', '40px'],
      ['96px', '40px'],
      ['144px', '40px'],
    ]);
  });

  it('U-39 scrollToIndex はその項目が見える所まで送り、フォーカスのある行は窓の外へ送っても描いたままにする', () => {
    const ref = createRef<VirtualListHandle>();
    render(
      <VirtualList
        ref={ref}
        label="メンバー"
        count={500}
        itemSize={40}
        height={200}
        overscan={1}
        renderItem={(index) => <button type="button">{`メンバー ${String(index + 1)}`}</button>}
      />,
    );
    const viewport = viewportOf('メンバー');
    Object.defineProperty(viewport, 'clientHeight', { configurable: true, value: 200 });
    const send = (index: number, align?: 'nearest' | 'start' | 'center' | 'end'): number => {
      ref.current?.scrollToIndex(index, align);
      fireEvent.scroll(viewport);
      return viewport.scrollTop;
    };
    // 見えている項目は動かさない。下に外れていれば下の端に、上に外れていれば上の端にそろえる
    expect(send(2)).toBe(0);
    expect(send(10)).toBe(240);
    expect(send(3)).toBe(120);
    expect(send(100, 'start')).toBe(4000);
    expect(send(100, 'center')).toBe(3920);
    expect(send(100, 'end')).toBe(3840);
    expect(send(9999)).toBe(19800);

    send(0, 'start');
    const first = screen.getByRole('button', { name: 'メンバー 1' });
    first.focus();
    send(300, 'start');
    expect(screen.getByRole('button', { name: 'メンバー 301' })).toBeInTheDocument();
    expect(first).toBeInTheDocument();
    expect(document.activeElement).toBe(first);
    // 残した行は、文書の順（Tab の順）のとおりに、見えている行の前に置く
    expect(screen.getAllByRole('listitem')[0]).toContainElement(first);
    // フォーカスが外れたら、窓の外の行は外す
    fireEvent.blur(first);
    expect(screen.queryByRole('button', { name: 'メンバー 1' })).toBeNull();
  });
});
