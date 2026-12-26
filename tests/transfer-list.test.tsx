/**
 * 振り分けの一覧（U-85）。
 *
 * 2 つの一覧に項目が分かれること、印を付けて移す流れ（キー・押す操作・間のボタン）、
 * 移した後の値の並びと知らせ、動かせない項目の扱いを見る。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { GassanProvider, TransferList, englishLabels, type TransferItem } from '../src';
import { transferMove } from '../src/internal/transfer';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const ITEMS: TransferItem[] = [
  { value: 'read', label: '閲覧', description: '記事を読める' },
  { value: 'write', label: '編集' },
  { value: 'publish', label: '公開' },
  { value: 'billing', label: '請求', disabled: true },
  { value: 'admin', label: '管理' },
];

const source = (): HTMLElement => screen.getByRole('listbox', { name: '選べる項目' });
const target = (): HTMLElement => screen.getByRole('listbox', { name: '選んだ項目' });
const names = (list: HTMLElement): string[] => within(list).queryAllByRole('option').map((option) => option.querySelector('.g-option-label')?.firstChild?.textContent ?? '');
const markedNames = (list: HTMLElement): string[] => within(list).queryAllByRole('option', { selected: true }).map((option) => option.querySelector('.g-option-label')?.firstChild?.textContent ?? '');
const activeOption = (list: HTMLElement): HTMLElement | null => document.getElementById(list.getAttribute('aria-activedescendant') ?? '');
const status = (container: HTMLElement): string => container.querySelector('[role="status"]')?.textContent ?? '';

function Controlled({ initial = [], onChange }: { initial?: string[]; onChange?: (value: string[]) => void }): ReactNode {
  const [value, setValue] = useState(initial);
  return (
    <TransferList
      label="権限"
      items={ITEMS}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

describe('振り分けの一覧 / U-85', () => {
  it('U-85 transferMove は、足した値を items の順に並べ、使えない項目とすでにある項目は動かさない', () => {
    expect(transferMove(ITEMS, ['admin'], ['write', 'read'], true)).toEqual(['read', 'write', 'admin']);
    expect(transferMove(ITEMS, [], ['billing', 'publish'], true)).toEqual(['publish']);
    expect(transferMove(ITEMS, ['read'], ['read'], true)).toEqual(['read']);
  });

  it('U-85 transferMove は、外した値だけを除く。使えない項目は残し、items に無い値も消さない', () => {
    expect(transferMove(ITEMS, ['read', 'billing', 'admin'], ['read', 'billing'], false)).toEqual(['billing', 'admin']);
    expect(transferMove(ITEMS, ['read', 'legacy'], ['read'], false)).toEqual(['legacy']);
    expect(transferMove(ITEMS, ['legacy', 'admin'], ['read'], true)).toEqual(['read', 'admin', 'legacy']);
  });

  it('U-85 TransferList は、名前のある束の中に 2 つの一覧を出し、選んだ値で項目を分ける', () => {
    render(<TransferList label="権限" items={ITEMS} defaultValue={['publish', 'read']} />);
    const group = screen.getByRole('group', { name: '権限' });
    expect(within(group).getAllByRole('listbox')).toHaveLength(2);
    expect(names(source())).toEqual(['編集', '請求', '管理']);
    expect(names(target())).toEqual(['閲覧', '公開']);
    expect(source()).toHaveAttribute('aria-multiselectable', 'true');
    expect(source()).toHaveAccessibleDescription('3 件');
    expect(target()).toHaveAccessibleDescription('2 件');
    // 補足は、項目の名前に続けて読まれる（補足は次の行の箱なので、ブラウザは間に区切りを入れる。実機で確かめる）
    expect(within(target()).getByRole('option', { name: /^閲覧\s?記事を読める$/ })).toBeInTheDocument();
  });

  it('U-85 一覧は Tab で 1 回ずつ止まり、項目には止まらない。指している項目は aria-activedescendant で伝える', async () => {
    const user = userEvent.setup();
    render(<TransferList label="権限" items={ITEMS} defaultValue={['admin']} />);
    await user.tab();
    expect(source()).toHaveFocus();
    expect(activeOption(source())).toHaveTextContent('閲覧');
    expect(activeOption(source())).toHaveAttribute('data-active');
    for (const option of screen.getAllByRole('option')) expect(option).not.toHaveAttribute('tabindex');
    // 向かいの一覧の項目には、フォーカスが無い間は印（data-active）を付けない
    expect(within(target()).getByRole('option', { name: '管理' })).not.toHaveAttribute('data-active');
  });

  it('U-85 上下・Home・End で指す項目を移し、使えない項目は飛ばす。端では止まる', async () => {
    const user = userEvent.setup();
    render(<TransferList label="権限" items={ITEMS} />);
    await user.tab();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(activeOption(source())).toHaveTextContent('公開');
    await user.keyboard('{ArrowDown}');
    expect(activeOption(source())).toHaveTextContent('管理');
    await user.keyboard('{ArrowDown}');
    expect(activeOption(source())).toHaveTextContent('管理');
    await user.keyboard('{ArrowUp}');
    expect(activeOption(source())).toHaveTextContent('公開');
    await user.keyboard('{Home}');
    expect(activeOption(source())).toHaveTextContent('閲覧');
    await user.keyboard('{End}');
    expect(activeOption(source())).toHaveTextContent('管理');
  });

  it('U-85 Space で印を付け・外し、付けた数を一覧の説明に出す', async () => {
    const user = userEvent.setup();
    render(<TransferList label="権限" items={ITEMS} />);
    await user.tab();
    await user.keyboard(' {ArrowDown} ');
    expect(markedNames(source())).toEqual(['閲覧', '編集']);
    expect(source()).toHaveAccessibleDescription('5 件中 2 件を選択中');
    await user.keyboard(' ');
    expect(markedNames(source())).toEqual(['閲覧']);
    expect(names(target())).toEqual([]);
  });

  it('U-85 Enter で、印を付けた項目を向かいの側へ移し、値を items の順で知らせ、読み上げる', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(<Controlled onChange={onChange} />);
    await user.tab();
    await user.keyboard('{End} {Home} {Enter}');
    expect(onChange).toHaveBeenLastCalledWith(['read', 'admin']);
    expect(names(target())).toEqual(['閲覧', '管理']);
    expect(names(source())).toEqual(['編集', '公開', '請求']);
    expect(status(container)).toBe('2 件を追加しました');
    expect(markedNames(target())).toEqual([]);
    // フォーカスは一覧に残り、指す項目は残っている項目へ
    expect(source()).toHaveFocus();
    expect(activeOption(source())).toHaveTextContent('編集');
  });

  it('U-85 印が無いときの Enter は、指している項目だけを移す。空の一覧では何もしない', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    await user.tab();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(['write']);
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(target()).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(names(target())).toEqual([]);
    onChange.mockClear();
    await user.keyboard('{Enter} ');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('U-85 Ctrl + A で、その一覧の動かせる項目すべてに印を付け、もう一度で外す', async () => {
    const user = userEvent.setup();
    render(<TransferList label="権限" items={ITEMS} defaultValue={['admin']} />);
    await user.tab();
    await user.keyboard('{Control>}a{/Control}');
    expect(markedNames(source())).toEqual(['閲覧', '編集', '公開']);
    expect(markedNames(target())).toEqual([]);
    await user.keyboard('{Control>}a{/Control}');
    expect(markedNames(source())).toEqual([]);
  });

  it('U-85 文字を打つと、その文字で始まる項目へ移る', async () => {
    const user = userEvent.setup();
    render(
      <TransferList
        label="列"
        items={[
          { value: 'a', label: 'Amount' },
          { value: 'c', label: 'Created' },
          { value: 'cu', label: 'Customer' },
        ]}
      />,
    );
    await user.tab();
    await user.keyboard('cu');
    expect(activeOption(source())).toHaveTextContent('Customer');
  });

  it('U-85 押すと印が付き、「追加」「外す」で移す。印が無い間は、ボタンは aria-disabled で、押しても動かない', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(<Controlled onChange={onChange} />);
    const add = screen.getByRole('button', { name: '追加' });
    const remove = screen.getByRole('button', { name: '外す' });
    expect(add).toHaveAttribute('aria-disabled', 'true');
    expect(add).not.toBeDisabled();
    await user.click(add);
    expect(onChange).not.toHaveBeenCalled();
    await user.click(within(source()).getByRole('option', { name: '公開' }));
    expect(markedNames(source())).toEqual(['公開']);
    expect(add).not.toHaveAttribute('aria-disabled');
    expect(remove).toHaveAttribute('aria-disabled', 'true');
    await user.click(add);
    expect(onChange).toHaveBeenLastCalledWith(['publish']);
    expect(add).toHaveFocus();
    await user.click(within(target()).getByRole('option', { name: '公開' }));
    await user.click(remove);
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(status(container)).toBe('1 件を外しました');
  });

  it('U-85 非制御の値は form の reset で初めの値に戻る（送られる値・2 つの一覧の両方）', async () => {
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <TransferList label="権限" items={ITEMS} name="roles" defaultValue={['read']} />
        <button type="reset">戻す</button>
      </form>,
    );
    await user.click(screen.getByRole('button', { name: 'すべて追加' }));
    expect(names(target())).toEqual(['閲覧', '編集', '公開', '管理']);
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('roles')).toEqual(['read']);
    expect(names(target())).toEqual(['閲覧']);
  });

  it('U-85 「すべて追加」「すべて外す」は、動かせる項目をすべて移す', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(<Controlled onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'すべて追加' }));
    expect(onChange).toHaveBeenLastCalledWith(['read', 'write', 'publish', 'admin']);
    expect(names(source())).toEqual(['請求']);
    expect(status(container)).toBe('4 件を追加しました');
    expect(screen.getByRole('button', { name: 'すべて追加' })).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('button', { name: 'すべて外す' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('U-85 同じ知らせが続いても、読み上げの節を作り直して、変化として伝える', async () => {
    const user = userEvent.setup();
    const { container } = render(<Controlled />);
    await user.dblClick(within(source()).getByRole('option', { name: '編集' }));
    const first = container.querySelector('[role="status"]')?.firstElementChild;
    expect(first).toHaveTextContent('1 件を追加しました');
    await user.dblClick(within(source()).getByRole('option', { name: '公開' }));
    const second = container.querySelector('[role="status"]')?.firstElementChild;
    expect(second).toHaveTextContent('1 件を追加しました');
    expect(second).not.toBe(first);
  });

  it('U-85 ダブルクリックで、その項目だけを移す（ほかの印は残す）', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    await user.click(within(source()).getByRole('option', { name: '編集' }));
    await user.dblClick(within(source()).getByRole('option', { name: '管理' }));
    expect(onChange).toHaveBeenLastCalledWith(['admin']);
    expect(markedNames(source())).toEqual(['編集']);
  });

  it('U-85 動かせない項目（disabled）は、印を付けられず、移らない。選んだ側にあれば残る', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled initial={['billing', 'read']} onChange={onChange} />);
    const billing = within(target()).getByRole('option', { name: '請求' });
    expect(billing).toHaveAttribute('aria-disabled', 'true');
    await user.click(billing);
    expect(markedNames(target())).toEqual([]);
    fireEvent.doubleClick(billing);
    expect(onChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'すべて外す' }));
    expect(onChange).toHaveBeenLastCalledWith(['billing']);
  });

  it('U-85 空の一覧には「項目はありません」と出し、説明は 0 件', () => {
    const { container } = render(<TransferList label="権限" items={ITEMS} />);
    expect(target()).toHaveAccessibleDescription('0 件');
    expect(target()).not.toHaveAttribute('aria-activedescendant');
    expect(container.querySelectorAll('.g-transfer-empty')).toHaveLength(1);
    expect(container.querySelector('.g-transfer-empty')).toHaveTextContent('項目はありません');
  });

  it('U-85 見出しを差し替えられ、一覧の名前になる', () => {
    render(<TransferList label="列" items={ITEMS} sourceLabel="隠す列" targetLabel="表示する列" />);
    expect(screen.getByRole('listbox', { name: '隠す列' })).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: '表示する列' })).toBeInTheDocument();
  });

  it('U-85 name を渡すと、選んだ値をフォームで送る', () => {
    const { container } = render(
      <form>
        <TransferList label="権限" items={ITEMS} defaultValue={['admin', 'read']} name="roles" />
      </form>,
    );
    const form = container.querySelector('form') as HTMLFormElement;
    expect(new FormData(form).getAll('roles')).toEqual(['admin', 'read']);
  });

  it('U-85 Enter と Space は、ページやフォームを動かさない（既定の動きを止める）。Tab は止めない', () => {
    render(<TransferList label="権限" items={ITEMS} />);
    source().focus();
    expect(fireEvent.keyDown(source(), { key: 'Enter' })).toBe(false);
    expect(fireEvent.keyDown(source(), { key: ' ' })).toBe(false);
    expect(fireEvent.keyDown(source(), { key: 'ArrowDown' })).toBe(false);
    expect(fireEvent.keyDown(source(), { key: 'Tab' })).toBe(true);
  });

  it('U-85 className と data-* を根に渡す。同じ value が重なっていたら警告する', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <TransferList
        label="権限"
        className="mine"
        data-testid="transfer"
        items={[
          { value: 'a', label: 'A' },
          { value: 'a', label: 'B' },
        ]}
      />,
    );
    expect(screen.getByTestId('transfer')).toHaveClass('g-transfer', 'mine');
    expect(screen.getByTestId('transfer').querySelector(':scope > .g-transfer-body > .g-transfer-actions')).not.toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('U-85 利用側が受け入れなかった移動は、読み上げず、印も残す', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(<TransferList label="権限" items={ITEMS} value={[]} onValueChange={onValueChange} />);
    await user.tab();
    await user.keyboard(' {Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['read']);
    expect(names(target())).toEqual([]);
    expect(status(container)).toBe('');
    expect(markedNames(source())).toEqual(['閲覧']);
  });

  it('U-85 印を付けた項目が後から動かせなくなったら、印を外して数えない', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<TransferList label="権限" items={ITEMS} />);
    await user.tab();
    await user.keyboard(' ');
    expect(markedNames(source())).toEqual(['閲覧']);
    rerender(<TransferList label="権限" items={ITEMS.map((item) => (item.value === 'read' ? { ...item, disabled: true } : item))} />);
    expect(markedNames(source())).toEqual([]);
    expect(source()).toHaveAccessibleDescription('5 件');
    expect(screen.getByRole('button', { name: '追加' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('U-85 印を付けた項目を利用側が向かいへ移したら、向かいでは印が付いていない', async () => {
    const user = userEvent.setup();
    function Host(): ReactNode {
      const [value, setValue] = useState<string[]>([]);
      return (
        <>
          <TransferList label="権限" items={ITEMS} value={value} onValueChange={setValue} />
          <button type="button" onClick={() => setValue(['read'])}>
            外から移す
          </button>
        </>
      );
    }
    render(<Host />);
    await user.click(within(source()).getByRole('option', { name: /^閲覧/ }));
    expect(markedNames(source())).toEqual(['閲覧']);
    await user.click(screen.getByRole('button', { name: '外から移す' }));
    expect(names(target())).toEqual(['閲覧']);
    expect(markedNames(target())).toEqual([]);
    expect(target()).toHaveAccessibleDescription('1 件');
    expect(screen.getByRole('button', { name: '外す' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('U-85 文字を打って移るキーは、既定の動きを止める（途中の空白で一覧を送らせない）', () => {
    render(
      <TransferList
        label="都市"
        items={[
          { value: 'ny', label: 'new york' },
          { value: 'nd', label: 'new delhi' },
        ]}
      />,
    );
    source().focus();
    expect(fireEvent.keyDown(source(), { key: 'n' })).toBe(false);
    expect(fireEvent.keyDown(source(), { key: ' ' })).toBe(false);
    // 途中の空白は語の一部で、印は付けない
    expect(markedNames(source())).toEqual([]);
    // 修飾キーつきの字（ブラウザの操作）は取らない
    expect(fireEvent.keyDown(source(), { key: 'r', ctrlKey: true })).toBe(true);
  });

  it('U-85 value に同じ値が重なっていても、移した数は、実際に動かした項目から数える', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(<TransferList label="権限" items={ITEMS} defaultValue={['read', 'read']} onValueChange={onValueChange} />);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['read', 'write']);
    expect(names(target())).toEqual(['閲覧', '編集']);
    expect(status(container)).toBe('1 件を追加しました');
  });

  it('U-85 Enter と Space の押しっぱなし（repeat）では、移さず、印も変えない', () => {
    const onValueChange = vi.fn();
    render(<TransferList label="権限" items={ITEMS} onValueChange={onValueChange} />);
    source().focus();
    fireEvent.keyDown(source(), { key: 'Enter' });
    expect(fireEvent.keyDown(source(), { key: 'Enter', repeat: true })).toBe(false);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(names(target())).toEqual(['閲覧']);
    fireEvent.keyDown(source(), { key: ' ' });
    expect(fireEvent.keyDown(source(), { key: ' ', repeat: true })).toBe(false);
    expect(markedNames(source())).toEqual(['編集']);
  });

  it('U-85 指している項目は、向かいから戻った項目が前に入っても変わらない', async () => {
    const user = userEvent.setup();
    render(<TransferList label="権限" items={ITEMS} defaultValue={['read']} />);
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(activeOption(source())).toHaveTextContent('公開');
    target().focus();
    await user.keyboard('{Enter}');
    expect(names(source())).toEqual(['閲覧', '編集', '公開', '請求', '管理']);
    expect(activeOption(source())).toHaveTextContent('公開');
  });

  it('U-85 英語では、見出し・ボタン・説明・知らせを英語にする', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <GassanProvider labels={englishLabels}>
        <TransferList label="Roles" items={ITEMS} />
      </GassanProvider>,
    );
    const available = screen.getByRole('listbox', { name: 'Available' });
    expect(available).toHaveAccessibleDescription('5 items');
    expect(screen.getByRole('listbox', { name: 'Chosen' })).toHaveAccessibleDescription('0 items');
    await user.click(within(available).getByRole('option', { name: '編集' }));
    expect(available).toHaveAccessibleDescription('1 of 5 selected');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(status(container)).toBe('1 item added');
    expect(screen.getByRole('button', { name: 'Remove all' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add all' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
  });

  it('U-85 形（2 つの一覧と間のボタン・狭い器では縦・指している項目の枠・強制カラー）を CSS が持つ', () => {
    // @container は器そのものには当たらない。器（.g-transfer）と並び（.g-transfer-body）を分ける
    expect(css).toMatch(/\.g-transfer\s*\{\s*container-type:\s*inline-size;\s*\}/);
    expect(css).toMatch(/\.g-transfer-body\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) auto minmax\(0, 1fr\);/);
    expect(css).toMatch(/\.g-transfer-list\s*\{[^}]*position:\s*relative;[^}]*block-size:\s*var\(--g-transfer-size, 15rem\);[^}]*overflow-y:\s*auto;/);
    expect(css).toMatch(/\.g-transfer-list:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--g-focus\);/);
    expect(css).toMatch(/\.g-transfer-list > \.g-option\[data-active\]\s*\{[^}]*outline:\s*2px solid var\(--g-focus\);/);
    expect(css).toMatch(/@container \(max-width: 34rem\) \{\s*\.g-transfer-body \{ grid-template-columns: minmax\(0, 1fr\); \}[^@]*\.g-transfer-arrow \{ rotate: 90deg; \}/);
    expect(css).toMatch(/@container \(max-width: 20rem\) \{\s*\.g-transfer-actions \{ grid-template-columns: minmax\(0, 1fr\); \}/);
    expect(css).toMatch(/@media \(forced-colors: active\) \{\s*\.g-transfer-list > \.g-option\[aria-selected="true"\] \{ forced-color-adjust: none; background: Highlight; color: HighlightText; \}/);
  });
});
