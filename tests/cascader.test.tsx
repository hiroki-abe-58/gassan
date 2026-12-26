/**
 * 階層のセレクト（I-47）。
 *
 * 列の並び・横への送り・輪の見え方と、本物のキーでの動きは、ヘッドレス Chrome で確かめる。
 * ここでは、役割・名前・階層の伝え方・キーとポインターでの動き・知らせる値を確かめる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Cascader, GassanProvider, Modal, englishLabels, type CascaderOption, type CascaderProps } from '../src';
import { cascadeColumns, cascadeIsLeaf, cascadeStart, cascadeTrail } from '../src/internal/cascade';
import { resetWarnings } from '../src/internal/dom';
import { mockDirection } from './utils';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const forced = css.slice(css.lastIndexOf('.g-cascader-column > .g-option[aria-expanded="true"] { outline'));

const CATEGORIES: CascaderOption[] = [
  {
    value: 'appliance',
    label: '家電',
    children: [
      {
        value: 'kitchen',
        label: 'キッチン',
        children: [
          { value: 'rice', label: '炊飯器' },
          { value: 'oven', label: 'オーブン', disabled: true },
          { value: 'kettle', label: '電気ケトル' },
        ],
      },
      { value: 'cleaner', label: '掃除機' },
    ],
  },
  { value: 'gift', label: 'ギフト券' },
  { value: 'closed', label: '取扱終了', disabled: true, children: [{ value: 'old', label: '旧型' }] },
  {
    value: 'book',
    label: '本',
    children: [
      { value: 'comic', label: 'コミック' },
      { value: 'kitchen', label: '料理' },
    ],
  },
];

/** 知らせを受けて、value を入れ替える（利用側の役）。 */
function Desk({ initial = [], onChange, ...rest }: { initial?: readonly string[]; onChange?: (value: string[]) => void } & Partial<CascaderProps>): ReactNode {
  const [value, setValue] = useState<readonly string[]>(initial);
  return (
    <Cascader
      aria-label="カテゴリ"
      options={CATEGORIES}
      {...rest}
      value={value}
      onValueChange={(next) => {
        onChange?.(next);
        setValue(next);
      }}
    />
  );
}

const trigger = (): HTMLElement => screen.getByRole('combobox', { name: 'カテゴリ' });
const item = (name: string): HTMLElement => screen.getByRole('treeitem', { name });
const columns = (): string[][] => screen.getAllByRole('group').map((group) => within(group).getAllByRole('treeitem').map((node) => node.textContent));
const pointed = (): string => document.getElementById(trigger().getAttribute('aria-activedescendant') ?? '')?.textContent ?? '';
const key = (name: string, init: KeyboardEventInit = {}): void => {
  fireEvent.keyDown(trigger(), { key: name, ...init });
};

beforeEach(() => {
  resetWarnings();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  vi.restoreAllMocks();
});

describe('階層のセレクトの計算 / I-47', () => {
  it('I-47 cascadeTrail は、根から path をたどった選択肢を返し、見つからない所で止まる', () => {
    expect(cascadeTrail(CATEGORIES, ['appliance', 'kitchen', 'rice']).map((option) => option.label)).toEqual(['家電', 'キッチン', '炊飯器']);
    expect(cascadeTrail(CATEGORIES, ['appliance', 'garden', 'rice']).map((option) => option.label)).toEqual(['家電']);
    expect(cascadeTrail(CATEGORIES, [])).toEqual([]);
    // 同じ value でも、親が違えば別の選択肢
    expect(cascadeTrail(CATEGORIES, ['book', 'kitchen']).map((option) => option.label)).toEqual(['本', '料理']);
  });

  it('I-47 cascadeColumns は、根の列と、たどった選択肢の下の階層の列を返す（末端の先に列は無い）', () => {
    const labels = (path: string[]): string[][] => cascadeColumns(CATEGORIES, path).map((column) => column.map((option) => option.label));
    expect(labels([])).toEqual([['家電', 'ギフト券', '取扱終了', '本']]);
    expect(labels(['appliance'])).toEqual([
      ['家電', 'ギフト券', '取扱終了', '本'],
      ['キッチン', '掃除機'],
    ]);
    expect(labels(['appliance', 'kitchen', 'rice'])).toHaveLength(3);
    expect(labels(['gift'])).toHaveLength(1);
  });

  it('I-47 cascadeIsLeaf は、下の階層が無いか空の選択肢を末端とする。cascadeStart は、選んだ末端か、根の初めの使える選択肢', () => {
    expect(cascadeIsLeaf({ value: 'a', label: 'A' })).toBe(true);
    expect(cascadeIsLeaf({ value: 'a', label: 'A', children: [] })).toBe(true);
    expect(cascadeIsLeaf({ value: 'a', label: 'A', children: [{ value: 'b', label: 'B' }] })).toBe(false);
    expect(cascadeStart(CATEGORIES, ['appliance', 'cleaner'])).toEqual(['appliance', 'cleaner']);
    // 途中までの値・無くなった値は、未選択と同じ
    expect(cascadeStart(CATEGORIES, ['appliance', 'kitchen'])).toEqual(['appliance']);
    expect(cascadeStart(CATEGORIES, ['garden'])).toEqual(['appliance']);
    expect(cascadeStart([{ value: 'x', label: 'X', disabled: true }, ...CATEGORIES.slice(1)], [])).toEqual(['gift']);
    expect(cascadeStart([], [])).toEqual([]);
  });
});

describe('階層のセレクト / I-47', () => {
  it('I-47 閉じている間は、木を持つコンボボックスのボタンだけ。未選択なら案内の字を出す', () => {
    render(<Cascader aria-label="カテゴリ" options={CATEGORIES} placeholder="カテゴリを選ぶ" />);
    expect(trigger().tagName).toBe('BUTTON');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'tree');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).not.toHaveAttribute('aria-controls');
    expect(trigger()).not.toHaveAttribute('aria-activedescendant');
    expect(trigger()).toHaveTextContent('カテゴリを選ぶ');
    expect(trigger().querySelector('.g-select-value')).toHaveAttribute('data-placeholder');
    expect(screen.queryByRole('tree')).toBeNull();
  });

  it('I-47 ↓ で開くと、木の中に列（まとまり）が並び、選択肢は階層・順番・数を持つ。指しているのは、根の初めの選択肢', () => {
    render(<Desk />);
    trigger().focus();
    key('ArrowDown');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    const tree = screen.getByRole('tree');
    expect(trigger()).toHaveAttribute('aria-controls', tree.id);
    // 指している「家電」は下の階層を持つので、その列も出る
    expect(columns()).toEqual([
      ['家電', 'ギフト券', '取扱終了', '本'],
      ['キッチン', '掃除機'],
    ]);
    expect(pointed()).toBe('家電');
    expect(item('家電')).toHaveAttribute('aria-level', '1');
    expect(item('家電')).toHaveAttribute('aria-posinset', '1');
    expect(item('家電')).toHaveAttribute('aria-setsize', '4');
    expect(item('家電')).toHaveAttribute('aria-expanded', 'true');
    expect(item('家電')).not.toHaveAttribute('aria-selected');
    expect(item('本')).toHaveAttribute('aria-expanded', 'false');
    expect(item('ギフト券')).not.toHaveAttribute('aria-expanded');
    expect(item('ギフト券')).toHaveAttribute('aria-selected', 'false');
    expect(item('取扱終了')).toHaveAttribute('aria-disabled', 'true');
    expect(item('掃除機')).toHaveAttribute('aria-level', '2');
    expect(item('掃除機')).toHaveAttribute('aria-posinset', '2');
    expect(item('掃除機')).toHaveAttribute('aria-setsize', '2');
    // 2 つ目からの列は、親の名前を持つ
    expect(screen.getByRole('group', { name: '家電' })).toContainElement(item('掃除機'));
    expect(trigger()).toHaveFocus();
  });

  it('I-47 ↑↓ Home End は同じ列の中を動き、使えない選択肢を飛ばす。指す先に合わせて、隣の列が替わる', () => {
    render(<Desk />);
    trigger().focus();
    key('Enter');
    key('ArrowDown');
    expect(pointed()).toBe('ギフト券');
    expect(columns()).toHaveLength(1);
    key('ArrowDown');
    expect(pointed()).toBe('本');
    expect(columns()[1]).toEqual(['コミック', '料理']);
    key('ArrowDown');
    expect(pointed()).toBe('本');
    key('Home');
    expect(pointed()).toBe('家電');
    key('End');
    expect(pointed()).toBe('本');
    key('ArrowUp');
    expect(pointed()).toBe('ギフト券');
  });

  it('I-47 → で下の階層へ入り、← で親へ戻る。末端の → と、根の ← は動かない。Alt・Ctrl・⌘ つきの矢印は受け取らない', () => {
    render(<Desk />);
    trigger().focus();
    key(' ');
    key('ArrowRight');
    expect(pointed()).toBe('キッチン');
    expect(columns()).toHaveLength(3);
    key('ArrowRight');
    expect(pointed()).toBe('炊飯器');
    key('ArrowRight');
    expect(pointed()).toBe('炊飯器');
    // 使えない「オーブン」を飛ばす
    key('ArrowDown');
    expect(pointed()).toBe('電気ケトル');
    key('ArrowLeft');
    expect(pointed()).toBe('キッチン');
    expect(columns()).toHaveLength(3);
    key('ArrowLeft');
    expect(pointed()).toBe('家電');
    key('ArrowLeft');
    expect(pointed()).toBe('家電');
    const browser = fireEvent.keyDown(trigger(), { key: 'ArrowRight', altKey: true });
    expect(browser).toBe(true);
    expect(pointed()).toBe('家電');
    expect(fireEvent.keyDown(trigger(), { key: 'ArrowRight', metaKey: true })).toBe(true);
    expect(fireEvent.keyDown(trigger(), { key: 'ArrowRight' })).toBe(false);
  });

  it('I-47 非制御の値は form の reset で初めの値に戻る（送られる値・ボタンの道筋の両方）', () => {
    render(
      <form>
        <Cascader aria-label="カテゴリ" options={CATEGORIES} name="category" defaultValue={['appliance', 'kitchen', 'rice']} />
        <button type="reset">戻す</button>
      </form>,
    );
    const sent = (): string[] => [...document.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="category"]')].map((input) => input.value);
    trigger().focus();
    key('ArrowDown');
    key('ArrowDown');
    key('Enter');
    expect(sent()).toEqual(['appliance', 'kitchen', 'kettle']);
    fireEvent.click(screen.getByRole('button', { name: '戻す' }));
    expect(sent()).toEqual(['appliance', 'kitchen', 'rice']);
    expect(trigger()).toHaveTextContent('家電 / キッチン / 炊飯器');
  });

  it('I-47 Enter は、下の階層があれば入り、末端なら決めて閉じる。根から順の value を知らせ、ボタンに道筋を出す', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} name="category" />);
    trigger().focus();
    key('ArrowDown');
    key('Enter');
    expect(pointed()).toBe('キッチン');
    key('Enter');
    expect(pointed()).toBe('炊飯器');
    expect(onChange).not.toHaveBeenCalled();
    key('ArrowDown');
    key('Enter');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(['appliance', 'kitchen', 'kettle']);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveTextContent('家電 / キッチン / 電気ケトル');
    expect(trigger().querySelector('.g-select-value')).not.toHaveAttribute('data-placeholder');
    expect(trigger()).toHaveFocus();
    // name を渡すと、階層ごとに hidden input を置く
    expect([...document.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="category"]')].map((input) => input.value)).toEqual(['appliance', 'kitchen', 'kettle']);
  });

  it('I-47 Enter / Space を押しっぱなしにしても、下の階層へ入ったり決めたりしない（開いて、そのまま止まる）', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} />);
    trigger().focus();
    key('Enter');
    for (let n = 0; n < 4; n += 1) expect(fireEvent.keyDown(trigger(), { key: 'Enter', repeat: true })).toBe(false);
    expect(pointed()).toBe('家電');
    for (let n = 0; n < 4; n += 1) expect(fireEvent.keyDown(trigger(), { key: ' ', repeat: true })).toBe(false);
    expect(pointed()).toBe('家電');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(onChange).not.toHaveBeenCalled();
    // 押し直せば、入る
    key('Enter');
    expect(pointed()).toBe('キッチン');
  });

  it('I-47 選んだ値があれば、開いたときに、その末端を指して道筋の列を出す。選んでいるのは末端だけ（同じ value の別の選択肢は、選んでいない）', () => {
    render(<Desk initial={['book', 'kitchen']} />);
    expect(trigger()).toHaveTextContent('本 / 料理');
    trigger().focus();
    key('ArrowDown');
    expect(pointed()).toBe('料理');
    expect(columns()).toEqual([
      ['家電', 'ギフト券', '取扱終了', '本'],
      ['コミック', '料理'],
    ]);
    expect(item('料理')).toHaveAttribute('aria-selected', 'true');
    expect(item('コミック')).toHaveAttribute('aria-selected', 'false');
    // 家電の下の「キッチン」も value は kitchen だが、別の選択肢
    key('ArrowLeft');
    key('Home');
    key('ArrowRight');
    expect(pointed()).toBe('キッチン');
    expect(item('キッチン')).not.toHaveAttribute('aria-selected');
    expect(item('掃除機')).toHaveAttribute('aria-selected', 'false');
    // 同じ末端を決め直しても、知らせない
  });

  it('I-47 押すと、下の階層があれば列を出し、末端なら決める。使えない選択肢は押せない。フォーカスはボタンに残る', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} />);
    fireEvent.click(trigger());
    expect(screen.getByRole('tree')).toBeInTheDocument();
    fireEvent.click(item('本'));
    expect(pointed()).toBe('本');
    expect(columns()[1]).toEqual(['コミック', '料理']);
    fireEvent.click(item('取扱終了'));
    expect(pointed()).toBe('本');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(item('コミック'));
    expect(onChange).toHaveBeenLastCalledWith(['book', 'comic']);
    expect(screen.queryByRole('tree')).toBeNull();
    // もう一度押すと閉じる
    fireEvent.click(trigger());
    fireEvent.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    // 同じ末端を決め直しても、知らせない
    fireEvent.click(trigger());
    fireEvent.click(item('コミック'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('I-47 Esc は変えずに閉じる。Tab は、末端を指していれば決め、途中の階層なら変えずに閉じる。フォーカスが外れても閉じる', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} />);
    trigger().focus();
    key('ArrowDown');
    key('ArrowDown');
    const escape = fireEvent.keyDown(trigger(), { key: 'Escape' });
    // Esc は、外のモーダルへ届かせない
    expect(escape).toBe(false);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(onChange).not.toHaveBeenCalled();
    key('ArrowDown');
    // 途中の階層（家電）での Tab
    expect(fireEvent.keyDown(trigger(), { key: 'Tab' })).toBe(true);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(onChange).not.toHaveBeenCalled();
    key('ArrowDown');
    key('ArrowDown');
    expect(pointed()).toBe('ギフト券');
    key('Tab');
    expect(onChange).toHaveBeenLastCalledWith(['gift']);
    key('ArrowDown');
    fireEvent.blur(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('I-47 文字を打つと、いまの列の中の、その文字で始まる選択肢へ飛ぶ（語を打っている途中の空白では決めない）', () => {
    const options: CascaderOption[] = [
      { value: 'jp', label: 'Japan', children: [{ value: 'tokyo', label: 'Tokyo' }, { value: 'new', label: 'New Chitose' }, { value: 'naha', label: 'Naha' }] },
      { value: 'nz', label: 'New Zealand' },
    ];
    const onChange = vi.fn();
    render(<Desk options={options} onChange={onChange} />);
    trigger().focus();
    key('ArrowDown');
    key('ArrowRight');
    key('n');
    expect(pointed()).toBe('New Chitose');
    key('e');
    key('w');
    key(' ');
    expect(onChange).not.toHaveBeenCalled();
    expect(pointed()).toBe('New Chitose');
  });

  it('I-47 右から左の文書では、← で下の階層へ入り、→ で戻る', () => {
    mockDirection();
    render(
      <div dir="rtl">
        <Desk />
      </div>,
    );
    trigger().focus();
    key('ArrowDown');
    key('ArrowLeft');
    expect(pointed()).toBe('キッチン');
    key('ArrowRight');
    expect(pointed()).toBe('家電');
  });

  it('I-47 たどれない値（途中まで・無くなった選択肢）は、未選択として見せる。開いている間に選択肢が変わっても、たどれる所まで戻る', () => {
    const { rerender } = render(<Cascader aria-label="カテゴリ" options={CATEGORIES} value={['appliance', 'kitchen']} name="category" />);
    expect(trigger()).toHaveTextContent('選んでください');
    // 値は、渡されたまま送る（直すのは利用側）
    expect(document.querySelectorAll('input[type="hidden"][name="category"]')).toHaveLength(2);
    trigger().focus();
    key('ArrowDown');
    key('ArrowRight');
    key('ArrowRight');
    expect(pointed()).toBe('炊飯器');
    // 「キッチン」が無くなった
    rerender(<Cascader aria-label="カテゴリ" options={[{ value: 'appliance', label: '家電', children: [{ value: 'cleaner', label: '掃除機' }] }]} value={['appliance', 'kitchen']} name="category" />);
    expect(pointed()).toBe('家電');
    expect(columns()).toEqual([['家電'], ['掃除機']]);
    // 選択肢が空になっても落ちない
    rerender(<Cascader aria-label="カテゴリ" options={[]} value={['appliance', 'kitchen']} name="category" />);
    expect(trigger()).not.toHaveAttribute('aria-activedescendant');
    key('ArrowDown');
    key('Enter');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('I-47 利用側が値を変えなければ、ボタンの字は変わらない（部品は、制御の値を持たない）', () => {
    const onValueChange = vi.fn();
    render(<Cascader aria-label="カテゴリ" options={CATEGORIES} value={['gift']} onValueChange={onValueChange} />);
    fireEvent.click(trigger());
    expect(item('ギフト券')).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(item('本'));
    fireEvent.click(item('コミック'));
    expect(onValueChange).toHaveBeenLastCalledWith(['book', 'comic']);
    expect(trigger()).toHaveTextContent('ギフト券');
  });

  it('I-47 Field の中で、ラベルが名前になり、説明と誤りを受け取る。disabled では開かない', () => {
    render(
      <Modal.Field label="カテゴリ" help="末端まで選ぶ" error="カテゴリを選んでください" required>
        {(control) => <Cascader {...control} options={CATEGORIES} disabled />}
      </Modal.Field>,
    );
    const field = screen.getByRole('combobox', { name: /^カテゴリ/ });
    expect(field).toHaveAccessibleDescription(/末端まで選ぶ/);
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toBeDisabled();
    fireEvent.click(field);
    expect(screen.queryByRole('tree')).toBeNull();
  });

  it('I-47 Field の中では、木の名前もラベルから取る（ボタンを名前にすると、いまの値が木の名前になる）', () => {
    render(
      <Modal.Field label="カテゴリ">
        {(control) => <Cascader {...control} options={CATEGORIES} defaultValue={['gift']} />}
      </Modal.Field>,
    );
    const field = screen.getByRole('combobox', { name: /^カテゴリ/ });
    fireEvent.click(field);
    const label = document.querySelector('label');
    expect(label?.id).toBeTruthy();
    expect(screen.getByRole('tree')).toHaveAttribute('aria-labelledby', label?.id);
    expect(screen.getByRole('tree', { name: /^カテゴリ/ })).toBeInTheDocument();
  });

  it('I-47 同じ階層の value の重複は、開いたときに開発時に知らせる。data-* と className を渡せ、案内の字は英語にできる', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const twice: CascaderOption[] = [
      { value: 'a', label: 'A' },
      { value: 'a', label: 'B' },
    ];
    render(
      <GassanProvider labels={englishLabels}>
        <Cascader aria-label="カテゴリ" options={twice} className="wide" data-testid="pick" />
      </GassanProvider>,
    );
    expect(warn).not.toHaveBeenCalled();
    expect(trigger()).toHaveTextContent(englishLabels.choose);
    expect(screen.getByTestId('pick')).toHaveClass('g-select', 'g-cascader', 'wide');
    fireEvent.click(trigger());
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('Cascader: options の同じ階層の value が重複している（a）');
    warn.mockRestore();
  });

  it('I-47 CSS: 列は中身の幅（下限と上限つき）で横に並べ、それぞれ縦に送る。道筋は地で、指している選択肢はキーのときだけ輪で示す。強制カラーでも残す', () => {
    expect(css).toMatch(/\.g-cascader-tree \{ display: flex;/);
    expect(css).toMatch(/\.g-cascader-column \{[^}]*position: relative;[^}]*flex: none;[^}]*inline-size: max-content;[^}]*min-inline-size: 9rem;[^}]*max-inline-size: min\(16rem, calc\(100vw - 26px\)\);[^}]*overflow-y: auto;/);
    expect(css).toMatch(/\.g-popup\.g-cascader-popup \{ max-inline-size: calc\(100vw - 16px\); \}/);
    expect(css).toMatch(/\.g-cascader-column > \.g-option\[aria-expanded="true"\] \{ background: var\(--g-hover\); \}/);
    expect(css).toMatch(/\.g-cascader:has\(> \.g-select-trigger:focus-visible\) \.g-cascader-column > \.g-option\[data-active\] \{ outline: 2px solid var\(--g-focus\);/);
    expect(css).toMatch(/\.g-cascader-more:dir\(rtl\) \{ scale: -1 1; \}/);
    expect(forced).toMatch(/\.g-cascader-column > \.g-option\[aria-selected="true"\] \{ forced-color-adjust: none; background: Highlight; color: HighlightText; \}/);
    expect(forced).toMatch(/\.g-option\[data-active\] \{ outline: 2px solid CanvasText; \}/);
  });
});
