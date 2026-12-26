/**
 * 入力部品（I-01〜I-15）。
 *
 * 中身はネイティブの要素なので、ここで固定するのは gassan が足した約束だけ:
 * 配線（名前・説明・エラー）、値の持ち方（制御／非制御）、キー操作、ポップアップの閉じ方。
 * top layer への描画と見た目は jsdom では確かめられない（実機は VERIFICATION.md）。
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { useState, type ReactNode } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GassanProvider, Modal, englishLabels } from '../src';
import { addMonths, monthGrid } from '../src/date-picker';
import { acceptsFile } from '../src/file-drop';
import { clampToStep } from '../src/internal/controllable';
import { normalizeForMatch } from '../src/select';
import { renderModal } from './utils';

const FRUITS = [
  { value: 'apple', label: 'りんご' },
  { value: 'banana', label: 'バナナ', disabled: true },
  { value: 'cherry', label: 'さくらんぼ' },
  { value: 'grape', label: 'ぶどう' },
];

const listbox = (): HTMLElement | null => screen.queryByRole('listbox');

/* ========================================================================== */
/* I-01 配線の受け口                                                           */
/* ========================================================================== */

describe('配線 / I-01', () => {
  it('Field の配線を広げて渡すと、名前・説明・エラーの状態が部品に届く', () => {
    render(
      <Modal.Field label="果物" help="1 つ選ぶ" error="選んでください" required>
        {(control) => <Modal.Select {...control} options={FRUITS} />}
      </Modal.Field>,
    );
    const select = screen.getByRole('combobox', { name: /果物/ });
    expect(select).toHaveAccessibleDescription('1 つ選ぶ 選んでください');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAttribute('aria-required', 'true');
  });

  it('値を見せるだけの欄（readOnly）には「必須 / 任意」の印を出さない', () => {
    render(
      <>
        <Modal.Field label="招待のリンク" help="このリンクを知っている人は参加できます" readOnly>
          {(control) => <Modal.Input {...control} readOnly value="https://example.com/join/4f2a" />}
        </Modal.Field>
        <Modal.Field label="会社名">{(control) => <Modal.Input {...control} />}</Modal.Field>
      </>,
    );
    const link = screen.getByRole('textbox', { name: '招待のリンク' });
    expect(link).toHaveAttribute('readonly');
    expect(link).toHaveAccessibleDescription('このリンクを知っている人は参加できます');
    expect(link).not.toHaveAttribute('aria-required');
    // 入力する欄は、これまでどおり「任意」を出す
    expect(screen.getByText('会社名').closest('label')).toHaveTextContent('任意');
  });

  it('ボタンで開く部品（日付・期間・時刻）は、いまの値をボタンの説明として読む（ラベルで名前を付けると、ボタンの中の文字は名前にならないため）', () => {
    render(
      <>
        <Modal.Field label="期限" help="締め切りの日">
          {(control) => <Modal.DatePicker {...control} defaultValue="2026-10-24" />}
        </Modal.Field>
        <Modal.Field label="対象の期間">{(control) => <Modal.DateRangePicker {...control} />}</Modal.Field>
        <Modal.Field label="開始時刻">{(control) => <Modal.TimePicker {...control} defaultValue="09:05" />}</Modal.Field>
      </>,
    );
    expect(screen.getByRole('button', { name: /期限/ })).toHaveAccessibleDescription('2026年10月24日(土) 締め切りの日');
    expect(screen.getByRole('button', { name: /対象の期間/ })).toHaveAccessibleDescription('期間を選ぶ');
    expect(screen.getByRole('button', { name: /開始時刻/ })).toHaveAccessibleDescription('09:05');
  });

  it('value を渡さなければ部品が自分で値を持つ（非制御）', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.NumberField aria-label="人数" defaultValue={2} onValueChange={onValueChange} />);
    await user.click(screen.getByRole('button', { name: '増やす' }));
    expect(screen.getByRole('spinbutton', { name: '人数' })).toHaveValue(3);
    expect(onValueChange).toHaveBeenLastCalledWith(3);
  });

  it('value を渡すと外の値に従う（制御）', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.NumberField aria-label="人数" value={2} onValueChange={onValueChange} />);
    await user.click(screen.getByRole('button', { name: '増やす' }));
    expect(onValueChange).toHaveBeenLastCalledWith(3);
    expect(screen.getByRole('spinbutton', { name: '人数' })).toHaveValue(2);
  });
});

/* ========================================================================== */
/* I-02 ポップアップ                                                           */
/* ========================================================================== */

describe('ポップアップ / I-02', () => {
  it('一覧は開いている間だけ描き、popover="manual" で出す', async () => {
    const user = userEvent.setup();
    render(<Modal.Select aria-label="果物" options={FRUITS} />);
    expect(listbox()).toBeNull();
    await user.click(screen.getByRole('combobox', { name: '果物' }));
    const popup = listbox()?.closest('.g-popup');
    expect(popup).toHaveAttribute('popover', 'manual');
  });

  it('Esc はポップアップだけを閉じ、keydown を止めてモーダルを閉じさせない', async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderModal({
      children: (
        <Modal.Body>
          <Modal.Select aria-label="果物" options={FRUITS} />
        </Modal.Body>
      ),
    });
    const select = screen.getByRole('combobox', { name: '果物' });
    await user.click(select);
    expect(listbox()).not.toBeNull();
    const notPrevented = fireEvent.keyDown(select, { key: 'Escape' });
    expect(notPrevented).toBe(false);
    expect(listbox()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('外を押すと閉じる', async () => {
    const user = userEvent.setup();
    render(
      <>
        <p>外</p>
        <Modal.Select aria-label="果物" options={FRUITS} />
      </>,
    );
    await user.click(screen.getByRole('combobox', { name: '果物' }));
    fireEvent.pointerDown(screen.getByText('外'));
    expect(listbox()).toBeNull();
  });
});

/* ========================================================================== */
/* I-03〜I-08 テキスト系                                                        */
/* ========================================================================== */

describe('テキスト入力 / I-03', () => {
  it('枠の前後に飾りを置き、input の属性と ref はそのまま input に届く', () => {
    let node: HTMLInputElement | null = null;
    render(
      <Modal.Input
        aria-label="金額"
        start="¥"
        end="円"
        inputMode="numeric"
        className="extra"
        ref={(el) => {
          node = el;
        }}
      />,
    );
    const input = screen.getByRole('textbox', { name: '金額' });
    expect(node).toBe(input);
    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(input.closest('.g-input')).toHaveClass('extra');
    expect(input.closest('.g-input')).toHaveTextContent('¥円');
  });
});

describe('パスワード / I-04', () => {
  it('表示の切り替えは aria-pressed で状態を伝え、type を入れ替える', async () => {
    const user = userEvent.setup();
    render(<Modal.PasswordInput aria-label="パスワード" defaultValue="secret" />);
    const input = screen.getByLabelText('パスワード');
    const toggle = screen.getByRole('button', { name: 'パスワードを表示' });
    expect(input).toHaveAttribute('type', 'password');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggle);
    expect(input).toHaveAttribute('type', 'text');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });

  it('I-04 表示中（type="text"）は、頭文字の大文字化と自動修正を止める（autocapitalize="none"・autocorrect="off"）', async () => {
    const user = userEvent.setup();
    render(<Modal.PasswordInput aria-label="パスワード" />);
    const input = screen.getByLabelText('パスワード');
    expect(input).not.toHaveAttribute('autocapitalize');
    await user.click(screen.getByRole('button', { name: 'パスワードを表示' }));
    expect(input).toHaveAttribute('autocapitalize', 'none');
    expect(input).toHaveAttribute('autocorrect', 'off');
  });
});

describe('検索 / I-05', () => {
  it('I-05 読み取り専用（readOnly）の検索欄は、消すボタンでも値を消せない', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Modal.SearchInput aria-label="検索" value="東京" readOnly onChange={onChange} />);
    const clear = screen.getByRole('button', { name: '入力を消す' });
    expect(clear).toBeDisabled();
    await user.click(clear);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('消すボタンで値が空になり、利用側の onChange が呼ばれ、フォーカスが入力欄に戻る', async () => {
    const user = userEvent.setup();
    function Search(): ReactNode {
      const [query, setQuery] = useState('東京');
      return <Modal.SearchInput aria-label="検索" value={query} onChange={(event) => setQuery(event.target.value)} />;
    }
    render(<Search />);
    await user.click(screen.getByRole('button', { name: '入力を消す' }));
    const input = screen.getByRole('searchbox', { name: '検索' });
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });
});

describe('テキストエリア / I-06', () => {
  it('I-06 非制御の欄を form の reset で戻したら、文字数も初めの数に戻る', async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Modal.Textarea aria-label="本文" maxLength={20} defaultValue="下書き" />
        <button type="reset">戻す</button>
      </form>,
    );
    await user.type(screen.getByRole('textbox', { name: '本文' }), 'です');
    expect(document.querySelector('.g-counter')).toHaveTextContent('5 / 20');
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(screen.getByRole('textbox', { name: '本文' })).toHaveValue('下書き');
    expect(document.querySelector('.g-counter')).toHaveTextContent('3 / 20');
  });

  it('maxLength を渡すと文字数を出し、aria-describedby に足す', async () => {
    const user = userEvent.setup();
    render(<Modal.Textarea aria-label="メモ" aria-describedby="help" maxLength={10} />);
    const textarea = screen.getByRole('textbox', { name: 'メモ' });
    await user.type(textarea, 'こんにちは');
    const counter = document.querySelector('.g-counter');
    expect(counter).toHaveTextContent('5 / 10');
    expect(textarea.getAttribute('aria-describedby')).toBe(`help ${counter?.id ?? ''}`);
    expect(counter).not.toHaveAttribute('aria-live');
  });
});

describe('数値ステッパー / I-07', () => {
  it('− と + は step の桁で丸め、範囲の端で押せなくなる', async () => {
    const user = userEvent.setup();
    render(<Modal.NumberField aria-label="濃度" defaultValue={0.2} step={0.1} min={0} max={0.3} />);
    await user.click(screen.getByRole('button', { name: '増やす' }));
    expect(screen.getByRole('spinbutton')).toHaveValue(0.3);
    expect(screen.getByRole('button', { name: '増やす' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '減らす' })).toHaveAttribute('tabindex', '-1');
  });

  it('離れたときに範囲の外なら端へ戻す', async () => {
    const user = userEvent.setup();
    render(<Modal.NumberField aria-label="人数" min={1} max={10} />);
    const input = screen.getByRole('spinbutton', { name: '人数' });
    await user.type(input, '42');
    await user.tab();
    expect(input).toHaveValue(10);
  });

  it('I-07 非制御の数値は form の reset で初めの値に戻り、止められた（preventDefault）reset では戻さない', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <form>
        <Modal.NumberField aria-label="数" name="n" defaultValue={1} />
        <button type="reset">戻す</button>
      </form>,
    );
    await user.click(screen.getByRole('button', { name: '増やす' }));
    await user.click(screen.getByRole('button', { name: '増やす' }));
    expect(screen.getByRole('spinbutton', { name: '数' })).toHaveValue(3);
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(screen.getByRole('spinbutton', { name: '数' })).toHaveValue(1);
    // 戻した後の + は、初めの値から数える
    await user.click(screen.getByRole('button', { name: '増やす' }));
    expect(screen.getByRole('spinbutton', { name: '数' })).toHaveValue(2);
    unmount();

    render(
      <form onReset={(event) => event.preventDefault()}>
        <Modal.NumberField aria-label="数" name="n" defaultValue={1} />
        <button type="reset">戻す</button>
      </form>,
    );
    await user.click(screen.getByRole('button', { name: '増やす' }));
    await user.click(screen.getByRole('button', { name: '戻す' }));
    await user.click(screen.getByRole('button', { name: '増やす' }));
    expect(screen.getByRole('spinbutton', { name: '数' })).toHaveValue(3);
  });

  it('I-07 step が範囲を割り切らないときも、+ は格子の上（検証に通る値）で止まり、それ以上は押せない', async () => {
    const user = userEvent.setup();
    render(<Modal.NumberField aria-label="個数" min={0} max={10} step={3} defaultValue={6} />);
    const input = screen.getByRole<HTMLInputElement>('spinbutton', { name: '個数' });
    await user.click(screen.getByRole('button', { name: '増やす' }));
    expect(input).toHaveValue(9);
    // 次の格子（12）は範囲の外。10 に寄せると、step に合わない値としてブラウザの検証に止められる
    expect(screen.getByRole('button', { name: '増やす' })).toBeDisabled();
    expect(input.validity.stepMismatch).toBe(false);
    expect(clampToStep(12, 0, 10, 3)).toBe(9);
  });

  it('I-07 min が step より細かい・値が格子に乗らない・step がとても小さいときも、+ と − は隣の格子へ動く', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Modal.NumberField aria-label="長さ" min={0.5} max={5} step={1} />);
    await user.click(screen.getByRole('button', { name: '増やす' }));
    expect(screen.getByRole('spinbutton')).toHaveValue(0.5);
    await user.click(screen.getByRole('button', { name: '増やす' }));
    expect(screen.getByRole('spinbutton')).toHaveValue(1.5);
    unmount();

    render(<Modal.NumberField aria-label="点" min={0} max={100} step={5} defaultValue={3} />);
    await user.click(screen.getByRole('button', { name: '増やす' }));
    expect(screen.getByRole('spinbutton')).toHaveValue(5);
    await user.clear(screen.getByRole('spinbutton'));
    await user.type(screen.getByRole('spinbutton'), '3');
    await user.click(screen.getByRole('button', { name: '減らす' }));
    expect(screen.getByRole('spinbutton')).toHaveValue(0);
    expect(clampToStep(3e-7, 0, 1, 1e-7)).toBe(3e-7);
    // 割り算の誤差（0.7999… / 0.1）で、+ が同じ値に留まらない
    expect(clampToStep(0.7 + 0.1, 0, 1, 0.1, Math.floor)).toBe(0.8);
  });

  it('clampToStep は min を起点に格子へ乗せ、浮動小数の誤差を残さない', () => {
    expect(clampToStep(0.1 + 0.2, 0, 1, 0.1)).toBe(0.3);
    expect(clampToStep(7, 1, 10, 3)).toBe(7);
    expect(clampToStep(8, 1, 10, 3)).toBe(7);
    expect(clampToStep(5, -Infinity, Infinity, 2)).toBe(6);
  });
});

describe('確認コード / I-08', () => {
  it('入力欄は 1 つで、桁の箱は読み上げに出さない', () => {
    render(<Modal.CodeInput aria-label="確認コード" />);
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.getByRole('textbox')).toHaveAttribute('autocomplete', 'one-time-code');
    expect(document.querySelector('.g-code-cells')).toHaveAttribute('aria-hidden', 'true');
  });

  it('全角数字は半角に直し、数字以外は落とす', () => {
    render(<Modal.CodeInput aria-label="確認コード" />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: '１２a３' } });
    expect(input).toHaveValue('123');
  });

  it('全桁そろうと onComplete を呼ぶ', () => {
    const onComplete = vi.fn();
    render(<Modal.CodeInput aria-label="確認コード" length={4} onComplete={onComplete} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '4821' } });
    expect(onComplete).toHaveBeenCalledWith('4821');
  });

  it('I-08 form の reset で入力欄が空に戻ったら、桁の箱も空に戻る', async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Modal.CodeInput aria-label="確認コード" length={4} />
        <button type="reset">戻す</button>
      </form>,
    );
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '48' } });
    expect(document.querySelectorAll('.g-code-cell[data-filled]')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(screen.getByRole('textbox')).toHaveValue('');
    expect(document.querySelectorAll('.g-code-cell[data-filled]')).toHaveLength(0);
  });

  it('貼り付けは全体の置き換え（埋まった後でも新しいコードが入る）', () => {
    render(<Modal.CodeInput aria-label="確認コード" length={4} defaultValue="1111" />);
    const input = screen.getByRole('textbox');
    fireEvent.paste(input, { clipboardData: { getData: () => '98-76' } });
    expect(input).toHaveValue('9876');
  });
});

/* ========================================================================== */
/* I-09 選択肢の束                                                             */
/* ========================================================================== */

describe('選択肢の束 / I-09', () => {
  it('Fieldset は legend で束に名前を付け、ヘルプとエラーを束の説明にする', () => {
    render(
      <Modal.Fieldset label="プラン" help="あとで変えられる" error="選んでください" required>
        <Modal.RadioGroup options={[{ value: 'free', label: '無料' }]} />
      </Modal.Fieldset>,
    );
    const group = screen.getByRole('group', { name: /プラン/ });
    expect(group).toHaveAccessibleDescription('あとで変えられる 選んでください');
    expect(group).toHaveAttribute('data-invalid');
  });

  it('ラジオは同じ name で並び、選ぶと onValueChange が呼ばれる', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Modal.RadioGroup
        aria-label="プラン"
        onValueChange={onValueChange}
        options={[
          { value: 'free', label: '無料', description: '3 人まで' },
          { value: 'pro', label: 'Pro' },
        ]}
      />,
    );
    const radios = within(screen.getByRole('radiogroup', { name: 'プラン' })).getAllByRole('radio');
    expect(new Set(radios.map((radio) => radio.getAttribute('name'))).size).toBe(1);
    // 補足は名前に混ざらず、説明になる
    expect(radios[0]).toHaveAccessibleName('無料');
    expect(radios[0]).toHaveAccessibleDescription('3 人まで');
    await user.click(screen.getByRole('radio', { name: 'Pro' }));
    expect(onValueChange).toHaveBeenCalledWith('pro');
    expect(screen.getByRole('radio', { name: 'Pro' })).toBeChecked();
  });

  it('チェックボックスの束は同じ name で並び、選んだ値を options の順の配列で渡す。補足は説明になる', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    function Purposes() {
      const [value, setValue] = useState<string[]>([]);
      return (
        <Modal.Fieldset label="取引を行う目的" required>
          <Modal.CheckboxGroup
            value={value}
            onValueChange={(next) => {
              setValue(next);
              onValueChange(next);
            }}
            options={[
              { value: 'living', label: '生計費の決済' },
              { value: 'savings', label: '貯蓄・資産運用', description: '投資信託・株式など' },
              { value: 'salary', label: '給与・年金の受け取り' },
            ]}
          />
        </Modal.Fieldset>
      );
    }
    render(<Purposes />);
    const group = screen.getByRole('group', { name: /取引を行う目的/ });
    const boxes = within(group).getAllByRole('checkbox');
    expect(new Set(boxes.map((box) => box.getAttribute('name'))).size).toBe(1);
    expect(boxes[1]).toHaveAccessibleName('貯蓄・資産運用');
    expect(boxes[1]).toHaveAccessibleDescription('投資信託・株式など');
    // 押した順ではなく options の順で渡す
    await user.click(screen.getByRole('checkbox', { name: '給与・年金の受け取り' }));
    await user.click(screen.getByRole('checkbox', { name: '生計費の決済' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['living', 'salary']);
    await user.click(screen.getByRole('checkbox', { name: '生計費の決済' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['salary']);
    expect(screen.getByRole('checkbox', { name: '給与・年金の受け取り' })).toBeChecked();
  });

  it('チェックボックスの束は aria-label を渡したときだけ group の役割で名前を持つ', () => {
    const { rerender } = render(<Modal.CheckboxGroup aria-label="関心のある分野" options={[{ value: 'a', label: 'A' }]} />);
    expect(screen.getByRole('group', { name: '関心のある分野' })).toBeInTheDocument();
    rerender(<Modal.CheckboxGroup options={[{ value: 'a', label: 'A' }]} />);
    expect(screen.queryByRole('group')).toBeNull();
  });

  it('名前を渡さなければ radiogroup の役割を重ねない（Fieldset の中で名前の無い束を作らない）', () => {
    render(<Modal.Segmented options={[{ value: 'a', label: 'A' }]} />);
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });

  it('I-09 非制御の束（チェックボックス・ラジオ・セグメント・評価）は form の reset で初めの選択に戻り、次に選んだときに消した選択が戻らない', async () => {
    const user = userEvent.setup();
    const onColors = vi.fn();
    const colors = [
      { value: 'red', label: '赤' },
      { value: 'blue', label: '青' },
    ];
    const sizes = [
      { value: 's', label: '小' },
      { value: 'l', label: '大' },
    ];
    const form = (disabled: boolean): ReactNode => (
      <form data-testid="form">
        <Modal.CheckboxGroup aria-label="色" name="color" options={colors} onValueChange={onColors} />
        <Modal.RadioGroup aria-label="大きさ" name="size" options={sizes} defaultValue="s" disabled={disabled} />
        <Modal.Segmented aria-label="並び" name="view" options={[{ value: 'list', label: '一覧' }, { value: 'grid', label: '格子' }]} defaultValue="list" disabled={disabled} />
        <Modal.Rating aria-label="評価" name="stars" />
        <button type="reset">条件を消す</button>
      </form>
    );
    const { rerender } = render(form(false));
    await user.click(screen.getByRole('checkbox', { name: '赤' }));
    await user.click(screen.getByRole('radio', { name: '大' }));
    await user.click(screen.getByRole('radio', { name: '格子' }));
    await user.click(screen.getByRole('radio', { name: '5段階中4' }));
    await user.click(screen.getByRole('button', { name: '条件を消す' }));
    expect(document.querySelectorAll('.g-star[data-on]')).toHaveLength(0);
    // reset の後に 1 つ選ぶ: 消した「赤」が一緒に戻らない
    await user.click(screen.getByRole('checkbox', { name: '青' }));
    expect(onColors).toHaveBeenLastCalledWith(['blue']);
    // ほかの理由で描き直しても、reset の前の選択へ戻らない
    rerender(form(true));
    const sent = new FormData(screen.getByTestId<HTMLFormElement>('form'));
    expect(sent.getAll('color')).toEqual(['blue']);
    expect(screen.getByRole('radio', { name: '小' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '一覧' })).toBeChecked();
  });

  it('I-09 非制御の単体のチェックボックスは form の reset で初めの状態に戻り、描き直しても reset の前の状態へ戻らない', async () => {
    const user = userEvent.setup();
    const form = (disabled: boolean): ReactNode => (
      <form data-testid="form">
        <Modal.Checkbox name="agree" value="yes" disabled={disabled}>
          同意する
        </Modal.Checkbox>
        <button type="reset">戻す</button>
      </form>
    );
    const { rerender } = render(form(false));
    await user.click(screen.getByRole('checkbox', { name: '同意する' }));
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(screen.getByRole('checkbox', { name: '同意する' })).not.toBeChecked();
    // ほかの理由（ここでは disabled）で描き直しても、消したチェックが戻らない
    rerender(form(true));
    rerender(form(false));
    expect(screen.getByRole('checkbox', { name: '同意する' })).not.toBeChecked();
    expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).get('agree')).toBeNull();
  });

  it('I-09 indeterminate のチェックボックスを押しても、利用側が indeterminate を外さなければ mixed のまま（印と状態を食い違わせない）', async () => {
    const user = userEvent.setup();
    render(
      <Modal.Checkbox indeterminate checked={false} onCheckedChange={() => undefined}>
        すべて選択
      </Modal.Checkbox>,
    );
    const box = screen.getByRole<HTMLInputElement>('checkbox', { name: 'すべて選択' });
    await user.click(box);
    expect(box.indeterminate).toBe(true);
    expect(box).not.toBeChecked();
  });

  it('チェックボックスの indeterminate は mixed として伝わり、補足は説明になる', () => {
    render(
      <Modal.Checkbox indeterminate description="一部だけ選択中">
        すべて選択
      </Modal.Checkbox>,
    );
    const box = screen.getByRole('checkbox', { name: 'すべて選択' });
    expect((box as HTMLInputElement).indeterminate).toBe(true);
    expect(box).toHaveAccessibleDescription('一部だけ選択中');
  });

  it('セグメントはラジオで、選んだものだけが checked になる', async () => {
    const user = userEvent.setup();
    render(
      <Modal.Segmented
        aria-label="表示"
        defaultValue="list"
        options={[
          { value: 'list', label: '一覧' },
          { value: 'grid', label: 'タイル' },
        ]}
      />,
    );
    await user.click(screen.getByRole('radio', { name: 'タイル' }));
    expect(screen.getByRole('radio', { name: 'タイル' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '一覧' })).not.toBeChecked();
  });

  it('評価の各星は「5段階中3」の名前を持ち、選んだ星までが点く', async () => {
    const user = userEvent.setup();
    render(<Modal.Rating aria-label="満足度" />);
    await user.click(screen.getByRole('radio', { name: '5段階中3' }));
    expect(document.querySelectorAll('.g-star[data-on]')).toHaveLength(3);
  });
});

/* ========================================================================== */
/* I-10 スライダー                                                             */
/* ========================================================================== */

describe('スライダー / I-10', () => {
  it('塗りは値の位置まで（--g-fill-end）で、formatValue は aria-valuetext にも使う', () => {
    render(<Modal.Slider aria-label="席数" min={0} max={20} defaultValue={5} formatValue={(v) => `${String(v)} 席`} showValue />);
    const slider = screen.getByRole('slider', { name: '席数' });
    expect(slider).toHaveAttribute('aria-valuetext', '5 席');
    expect(document.querySelector<HTMLElement>('.g-slider-track')?.style.getPropertyValue('--g-fill-end')).toBe('25%');
    fireEvent.change(slider, { target: { value: '10' } });
    expect(document.querySelector<HTMLElement>('.g-slider-track')?.style.getPropertyValue('--g-fill-end')).toBe('50%');
  });

  it('I-10 非制御のスライダーと 2 つ摘みは form の reset で初めの値に戻る（摘みの値と塗りの両方）', async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Modal.Slider aria-label="席数" name="seats" min={0} max={20} defaultValue={5} />
        <Modal.RangeSlider aria-label="価格" defaultValue={[20, 60]} />
        <button type="reset">戻す</button>
      </form>,
    );
    const fills = (): string[] => [...document.querySelectorAll<HTMLElement>('.g-slider-track')].map((track) => track.style.cssText);
    const before = fills();
    fireEvent.change(screen.getByRole('slider', { name: '席数' }), { target: { value: '10' } });
    fireEvent.change(screen.getByRole('slider', { name: '下限' }), { target: { value: '40' } });
    expect(fills()).not.toEqual(before);
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(screen.getByRole('slider', { name: '席数' })).toHaveValue('5');
    expect(screen.getByRole('slider', { name: '下限' })).toHaveValue('20');
    expect(fills()).toEqual(before);
  });

  it('2 つ摘みの名前は下限・上限で、下限は上限を越えない', () => {
    const onValueChange = vi.fn();
    render(<Modal.RangeSlider aria-label="価格" defaultValue={[20, 60]} onValueChange={onValueChange} />);
    const low = screen.getByRole('slider', { name: '下限' });
    fireEvent.change(low, { target: { value: '80' } });
    expect(onValueChange).toHaveBeenLastCalledWith([60, 60]);
    expect(screen.getByRole('group', { name: '価格' })).toBeInTheDocument();
  });

  it('摘みと塗りはテーマのアクセント色（--g-accent）で描く', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    const thumb = css.slice(css.indexOf('.g-range::-webkit-slider-thumb {'));
    expect(thumb.slice(0, thumb.indexOf('}'))).toContain('background: var(--g-accent)');
    const track = css.slice(css.indexOf('.g-slider-track::before {'));
    expect(track.slice(0, track.indexOf('}'))).toContain('var(--g-accent) var(--g-fill-start) var(--g-fill-end)');
  });
});

/* ========================================================================== */
/* I-11 セレクト                                                               */
/* ========================================================================== */

describe('セレクト / I-11', () => {
  /** aria-activedescendant が指している選択肢（指していない・無い要素を指しているなら null）。 */
  const pointed = (combo: HTMLElement): HTMLElement | null => document.getElementById(combo.getAttribute('aria-activedescendant') ?? '');

  it('I-11 PageDown / PageUp は端の無効な選択肢を指さず、選べる選択肢が無ければ End で開いても何も指さない', async () => {
    const user = userEvent.setup();
    const edges = [
      { value: 'a', label: 'あ', disabled: true },
      { value: 'b', label: 'い' },
      { value: 'c', label: 'う' },
      { value: 'd', label: 'え', disabled: true },
    ];
    const { unmount } = render(<Modal.Select aria-label="字" options={edges} />);
    const select = screen.getByRole('combobox', { name: '字' });
    select.focus();
    await user.keyboard('{ArrowDown}{PageDown}');
    expect(pointed(select)).toHaveTextContent('う');
    await user.keyboard('{PageUp}');
    expect(pointed(select)).toHaveTextContent('い');
    unmount();

    render(<Modal.Select aria-label="無効" options={edges.map((option) => ({ ...option, disabled: true }))} />);
    const none = screen.getByRole('combobox', { name: '無効' });
    none.focus();
    await user.keyboard('{End}');
    expect(none).toHaveAttribute('aria-expanded', 'true');
    expect(none).not.toHaveAttribute('aria-activedescendant');
  });

  it('I-11 開いている間に選択肢が減っても、消えた選択肢を指したままにせず、矢印で動ける', async () => {
    const user = userEvent.setup();
    const many = ['a', 'b', 'c', 'd', 'e'].map((value) => ({ value, label: value }));
    const { rerender } = render(<Modal.Select aria-label="字" options={many} defaultValue="e" />);
    const select = screen.getByRole('combobox', { name: '字' });
    select.focus();
    await user.keyboard('{ArrowDown}');
    expect(pointed(select)).toHaveTextContent('e');
    rerender(<Modal.Select aria-label="字" options={many.slice(0, 2)} defaultValue="e" />);
    expect(select).not.toHaveAttribute('aria-activedescendant');
    await user.keyboard('{ArrowUp}');
    expect(pointed(select)).toHaveTextContent('b');
  });

  it('I-11 選択肢が減って指す先が無くなった直後の ↓ は、残った最後の選択肢へ移る（↑ と同じ所から動ける）', async () => {
    const user = userEvent.setup();
    const many = ['a', 'b', 'c', 'd', 'e'].map((value) => ({ value, label: value }));
    const { rerender } = render(<Modal.Select aria-label="字" options={many} defaultValue="e" />);
    const select = screen.getByRole('combobox', { name: '字' });
    select.focus();
    await user.keyboard('{ArrowDown}');
    expect(pointed(select)).toHaveTextContent('e');
    rerender(<Modal.Select aria-label="字" options={many.slice(0, 2)} defaultValue="e" />);
    // 指していた所は一覧の外。↓ で何も起きないままにしない
    await user.keyboard('{ArrowDown}');
    expect(pointed(select)).toHaveTextContent('b');
    await user.keyboard('{ArrowUp}');
    expect(pointed(select)).toHaveTextContent('a');
  });

  it('I-11 非制御のセレクトは form の reset で初めの値に戻る（送られる値・見えている値の両方）', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <form data-testid="form">
        <Modal.Select aria-label="果物" name="fruit" options={FRUITS} defaultValue="apple" onValueChange={onValueChange} />
        <button type="reset">戻す</button>
      </form>,
    );
    const select = screen.getByRole('combobox', { name: '果物' });
    await user.click(select);
    await user.click(screen.getByRole('option', { name: 'ぶどう' }));
    expect(select).toHaveTextContent('ぶどう');
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).get('fruit')).toBe('apple');
    expect(select).toHaveTextContent('りんご');
    // ネイティブの reset と同じく、変更としては知らせない
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('I-11 aria-label だけで名前を付けたとき（id なし）は、一覧にも同じ名前を付ける', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Modal.Select aria-label="果物" options={FRUITS} />
        <Modal.Combobox aria-label="果物を探す" options={FRUITS} />
        <Modal.MultiSelect aria-label="果物をいくつか" options={FRUITS} />
      </>,
    );
    for (const name of ['果物', '果物を探す', '果物をいくつか']) {
      const combo = screen.getByRole('combobox', { name });
      combo.focus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('listbox')).toHaveAttribute('aria-label', name);
      await user.keyboard('{Escape}');
    }
  });

  it('<label for> で名前が付く（起点がボタンなので）', () => {
    render(
      <>
        <label htmlFor="fruit">果物</label>
        <Modal.Select id="fruit" options={FRUITS} />
      </>,
    );
    expect(screen.getByRole('combobox', { name: '果物' })).toBeInTheDocument();
  });

  it('I-11 <label for> で名前を付けたときは、一覧の名前もその label から取る（ボタンを名前にすると、いまの値が一覧の名前になる）', async () => {
    const user = userEvent.setup();
    render(
      <Modal.Field label="果物">
        {(control) => <Modal.Select {...control} options={FRUITS} defaultValue="apple" />}
      </Modal.Field>,
    );
    await user.click(screen.getByRole('combobox', { name: /^果物/ }));
    const label = document.querySelector('label');
    expect(label?.id).toBeTruthy();
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-labelledby', label?.id);
  });

  it('I-11 label が無ければ、一覧の名前は aria-labelledby か、ボタン（aria-label）から取る', async () => {
    const user = userEvent.setup();
    render(
      <>
        <span id="fruit-name">果物</span>
        <Modal.Select aria-labelledby="fruit-name" options={FRUITS} />
        <Modal.Select id="plain" aria-label="野菜" options={FRUITS} />
      </>,
    );
    await user.click(screen.getByRole('combobox', { name: '果物' }));
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-labelledby', 'fruit-name');
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('combobox', { name: '野菜' }));
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-labelledby', 'plain');
  });

  it('↓で開き、↓↑で動き（無効な選択肢は飛ばす）、Enter で決めて閉じる', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.Select aria-label="果物" options={FRUITS} onValueChange={onValueChange} />);
    const select = screen.getByRole('combobox', { name: '果物' });
    select.focus();
    await user.keyboard('{ArrowDown}');
    expect(select).toHaveAttribute('aria-expanded', 'true');
    const active = () => document.getElementById(select.getAttribute('aria-activedescendant') ?? '');
    expect(active()).toHaveTextContent('りんご');
    await user.keyboard('{ArrowDown}');
    expect(active()).toHaveTextContent('さくらんぼ');
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('cherry');
    expect(select).toHaveAttribute('aria-expanded', 'false');
    expect(select).toHaveTextContent('さくらんぼ');
    expect(select).toHaveFocus();
  });

  it('文字を打つと、その文字で始まる選択肢へ飛ぶ', async () => {
    const user = userEvent.setup();
    render(
      <Modal.Select
        aria-label="都市"
        options={[
          { value: 'osaka', label: 'Osaka' },
          { value: 'tokyo', label: 'Tokyo' },
          { value: 'toyama', label: 'Toyama' },
        ]}
      />,
    );
    const select = screen.getByRole('combobox', { name: '都市' });
    select.focus();
    await user.keyboard('toy');
    expect(document.getElementById(select.getAttribute('aria-activedescendant') ?? '')).toHaveTextContent('Toyama');
  });

  it('Tab は指している選択肢を決めて閉じる', async () => {
    const user = userEvent.setup();
    render(<Modal.Select aria-label="果物" options={FRUITS} defaultValue="apple" />);
    const select = screen.getByRole('combobox', { name: '果物' });
    select.focus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await user.tab();
    expect(select).toHaveTextContent('さくらんぼ');
    expect(listbox()).toBeNull();
  });

  it('選んでいる選択肢は aria-selected で、name を渡すと hidden input に値を載せる', async () => {
    const user = userEvent.setup();
    render(<Modal.Select aria-label="果物" name="fruit" options={FRUITS} defaultValue="grape" />);
    expect(document.querySelector('input[type="hidden"][name="fruit"]')).toHaveValue('grape');
    await user.click(screen.getByRole('combobox', { name: '果物' }));
    expect(screen.getByRole('option', { name: 'ぶどう' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: 'バナナ' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('未選択のときは labels.choose を出す', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Modal.Select aria-label="Fruit" options={FRUITS} />
      </GassanProvider>,
    );
    expect(screen.getByRole('combobox', { name: 'Fruit' })).toHaveTextContent('Choose…');
  });
});

/* ========================================================================== */
/* I-12 コンボボックス                                                         */
/* ========================================================================== */

describe('コンボボックス / I-12', () => {
  const PREFS = [
    { value: 'tokyo', label: 'トウキョウ' },
    { value: 'kyoto', label: 'キョウト' },
    { value: 'osaka', label: 'オオサカ' },
  ];

  it('I-12 非制御のコンボボックスは form の reset で初めの値に戻り、欄の文字も初めの値の名前に戻る', async () => {
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <Modal.Combobox aria-label="都道府県" name="pref" options={PREFS} defaultValue="tokyo" />
        <button type="reset">戻す</button>
      </form>,
    );
    const input = screen.getByRole('combobox', { name: '都道府県' });
    await user.clear(input);
    await user.type(input, 'きょう{ArrowDown}{Enter}');
    expect(input).toHaveValue('キョウト');
    // 選んだ後に、打ちかけの文字も残しておく
    await user.type(input, 'あ{Escape}');
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).get('pref')).toBe('tokyo');
    expect(input).toHaveValue('トウキョウ');
  });

  it('I-12 候補が無い文字を打って閉じた後に ↑ で開いても、無い候補を指さない', async () => {
    const user = userEvent.setup();
    render(<Modal.Combobox aria-label="都道府県" options={PREFS} />);
    const input = screen.getByRole('combobox', { name: '都道府県' });
    await user.type(input, 'zzz');
    await user.keyboard('{Escape}{ArrowUp}');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).not.toHaveAttribute('aria-activedescendant');
  });

  it('I-12 候補の名前を打って Esc で一覧を閉じ、Enter でフォームを送ると、打った名前の候補が選ばれて送られる', async () => {
    const user = userEvent.setup();
    const sent: (FormDataEntryValue | null)[] = [];
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          sent.push(new FormData(event.currentTarget).get('pref'));
        }}
      >
        <Modal.Combobox aria-label="都道府県" name="pref" options={PREFS} defaultValue="tokyo" />
        <button type="submit">送る</button>
      </form>,
    );
    const input = screen.getByRole('combobox', { name: '都道府県' });
    await user.clear(input);
    await user.type(input, 'おおさか');
    await user.keyboard('{Escape}{Enter}');
    expect(sent).toEqual(['osaka']);
    expect(input).toHaveValue('オオサカ');
  });

  it('打つと絞り込み、最初の候補を指して Enter で決まる', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.Combobox aria-label="都道府県" options={PREFS} onValueChange={onValueChange} />);
    const input = screen.getByRole('combobox', { name: '都道府県' });
    await user.type(input, 'きょう');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['トウキョウ', 'キョウト']);
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('kyoto');
    expect(input).toHaveValue('キョウト');
  });

  it('カタカナとひらがな、全角と半角、大文字と小文字を区別せずに当てる', () => {
    expect(normalizeForMatch('ＴｏｋｙＯ')).toBe('tokyo');
    expect(normalizeForMatch('トウキョウ')).toBe(normalizeForMatch('とうきょう'));
  });

  it('候補の keywords（読みがな・コード）にも当てる', async () => {
    const user = userEvent.setup();
    const banks = [
      { value: '0005', label: '三菱UFJ銀行', keywords: ['みつびしゆーえふじぇい', '0005'] },
      { value: '0009', label: '三井住友銀行', keywords: ['みついすみとも', '0009'] },
    ];
    render(<Modal.Combobox aria-label="金融機関" options={banks} />);
    const input = screen.getByRole('combobox', { name: '金融機関' });
    await user.type(input, 'ミツイ');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['三井住友銀行']);
    await user.clear(input);
    await user.type(input, '０００５');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['三菱UFJ銀行']);
  });

  it('一覧にない文字列は値にせず、離れると選んでいた名前に戻す', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.Combobox aria-label="都道府県" options={PREFS} defaultValue="osaka" onValueChange={onValueChange} />);
    const input = screen.getByRole('combobox', { name: '都道府県' });
    await user.clear(input);
    await user.type(input, 'ほっかいどう');
    await user.tab();
    expect(input).toHaveValue('オオサカ');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('ちょうど一致する文字列で離れると、その候補を選ぶ', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.Combobox aria-label="都道府県" options={PREFS} onValueChange={onValueChange} />);
    await user.type(screen.getByRole('combobox', { name: '都道府県' }), 'きょうと');
    await user.tab();
    expect(onValueChange).toHaveBeenCalledWith('kyoto');
  });

  it('空にして離れると選択を解く（null）', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.Combobox aria-label="都道府県" options={PREFS} defaultValue="tokyo" onValueChange={onValueChange} />);
    await user.clear(screen.getByRole('combobox', { name: '都道府県' }));
    await user.tab();
    expect(onValueChange).toHaveBeenCalledWith(null);
  });

  it('候補が無いと「一致する候補がありません」を出す', async () => {
    const user = userEvent.setup();
    render(<Modal.Combobox aria-label="都道府県" options={PREFS} />);
    await user.type(screen.getByRole('combobox', { name: '都道府県' }), 'ふくおか');
    expect(screen.getByRole('status')).toHaveTextContent('一致する候補がありません');
  });

  it('IME の変換中の Enter では決めない', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.Combobox aria-label="都道府県" options={PREFS} onValueChange={onValueChange} />);
    const input = screen.getByRole('combobox', { name: '都道府県' });
    await user.type(input, 'お');
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(listbox()).not.toBeNull();
  });
});

/* ========================================================================== */
/* I-13 カレンダー                                                             */
/* ========================================================================== */

describe('カレンダー / I-13', () => {
  const dayButton = (name: string) => screen.getByRole('button', { name });

  it('開くと選んでいる日にフォーカスが入り、月名は labels.locale で出す', async () => {
    const user = userEvent.setup();
    render(<Modal.DatePicker aria-label="日付" defaultValue="2026-10-18" />);
    await user.click(screen.getByRole('button', { name: '日付' }));
    expect(screen.getByRole('dialog')).toHaveAccessibleName('2026年10月');
    expect(dayButton('2026年10月18日日曜日')).toHaveFocus();
    expect(dayButton('2026年10月18日日曜日').closest('td')).toHaveAttribute('aria-selected', 'true');
  });

  it('←→↑↓ で日と週、PageDown で月、Shift+PageDown で年を動かす', async () => {
    const user = userEvent.setup();
    render(<Modal.DatePicker aria-label="日付" defaultValue="2026-01-31" />);
    await user.click(screen.getByRole('button', { name: '日付' }));
    await user.keyboard('{ArrowRight}');
    expect(dayButton('2026年2月1日日曜日')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(dayButton('2026年1月25日日曜日')).toHaveFocus();
    await user.keyboard('{PageDown}');
    expect(dayButton('2026年2月25日水曜日')).toHaveFocus();
    await user.keyboard('{Shift>}{PageDown}{/Shift}');
    expect(dayButton('2027年2月25日木曜日')).toHaveFocus();
  });

  it('Enter で決めて閉じ、ボタンへ戻る。Esc は決めずに閉じ、モーダルに届かせない', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.DatePicker aria-label="日付" defaultValue="2026-10-18" onValueChange={onValueChange} />);
    const trigger = screen.getByRole('button', { name: '日付' });
    await user.click(trigger);
    await user.keyboard('{ArrowRight}{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('2026-10-19');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveTextContent('2026年10月19日(月)');

    await user.click(trigger);
    const notPrevented = fireEvent.keyDown(document.activeElement ?? trigger, { key: 'Escape' });
    expect(notPrevented).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('min / max の外へは動けず、外の日は選べない', async () => {
    const user = userEvent.setup();
    render(<Modal.DatePicker aria-label="日付" defaultValue="2026-10-30" max="2026-10-31" />);
    await user.click(screen.getByRole('button', { name: '日付' }));
    await user.keyboard('{ArrowDown}');
    expect(dayButton('2026年10月31日土曜日')).toHaveFocus();
    expect(dayButton('2026年11月1日日曜日')).toHaveAttribute('aria-disabled', 'true');
  });

  it('月を足すと月末は寄せ、表は週の始まりから 42 日', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-03-31', -1)).toBe('2024-02-29');
    const grid = monthGrid('2026-10-18', 1);
    expect(grid).toHaveLength(42);
    expect(grid[0]).toBe('2026-09-28');
  });

  it('I-13 非制御の日付は form の reset で初めの値に戻る（送られる値・見えている値の両方）', async () => {
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <Modal.DatePicker aria-label="日付" name="date" defaultValue="2026-03-10" />
        <button type="reset">戻す</button>
      </form>,
    );
    const date = screen.getByRole('button', { name: '日付' });
    const before = date.textContent;
    await user.click(date);
    await user.click(dayButton('2026年3月19日木曜日'));
    expect(date.textContent).not.toBe(before);
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).get('date')).toBe('2026-03-10');
    expect(date.textContent).toBe(before);
  });

  it('I-13 指していない日をポインタで押して決めても、フォーカスは起点のボタンへ戻る', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Modal.DatePicker aria-label="日付" defaultValue="2026-03-10" />
        <Modal.DateRangePicker aria-label="期間" months={1} defaultValue={{ start: '2026-03-10', end: '2026-03-12' }} />
      </>,
    );
    const date = screen.getByRole('button', { name: '日付' });
    await user.click(date);
    await user.click(dayButton('2026年3月19日木曜日'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(date).toHaveFocus();

    const range = screen.getByRole('button', { name: '期間' });
    await user.click(range);
    await user.click(dayButton('2026年3月16日月曜日'));
    await user.click(dayButton('2026年3月19日木曜日'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(range).toHaveFocus();
  });

  it('I-13 値が空文字や YYYY-MM-DD でない文字列でも落とさず、未選択として描いて開く', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <>
        <Modal.DatePicker aria-label="空" value="" />
        <Modal.DatePicker aria-label="日時" value="2026-03-10T00:00:00Z" />
        <Modal.DatePicker aria-label="斜線" value="2026/03/10" />
      </>,
    );
    for (const name of ['空', '日時', '斜線']) {
      expect(screen.getByRole('button', { name }).querySelector('.g-select-value')).toHaveAttribute('data-placeholder');
    }
    await user.click(screen.getByRole('button', { name: '空' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelectorAll('.g-day[tabindex="0"]')).toHaveLength(1);
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    unmount();

    render(
      <>
        <Modal.Calendar aria-label="空の表" value="" />
        <Modal.Calendar aria-label="斜線の表" value="2026/03/10" />
      </>,
    );
    expect(document.querySelectorAll('.g-day[tabindex="0"]')).toHaveLength(2);
    expect(document.querySelector('[aria-selected="true"]')).toBeNull();
  });

  it('I-13 制御の値が外から別の月に変わったら、表もその月へ移る。同じ値のままの描き直しでは、利用者が送った月を戻さない', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Modal.Calendar aria-label="予約日" value="2026-03-10" />);
    rerender(<Modal.Calendar aria-label="予約日" value="2026-07-22" />);
    expect(dayButton('2026年7月22日水曜日')).toHaveAttribute('tabindex', '0');
    await user.click(screen.getByRole('button', { name: '次の月' }));
    rerender(<Modal.Calendar aria-label="予約日" value="2026-07-22" />);
    expect(screen.getByRole('button', { name: '2026年8月22日土曜日' })).toHaveAttribute('tabindex', '0');
  });
});

describe('カレンダーの「今日」とサーバーでの描画 / I-13', () => {
  const zone = process.env.TZ;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
    // UTC では 3 月 9 日の夜、日本時間では 3 月 10 日の朝 5 時
    vi.setSystemTime(new Date('2026-03-09T20:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  it('I-13 サーバー（UTC）と見ている人（日本時間）で今日が違っても hydration で食い違わず、今日の印と Tab の止まる日は端末の今日に揃う', async () => {
    process.env.TZ = 'UTC';
    const html = renderToString(<Modal.Calendar aria-label="予約日" />);
    process.env.TZ = 'Asia/Tokyo';
    const container = document.createElement('div');
    let root: Root | undefined;
    try {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const recoverable: unknown[] = [];
      container.innerHTML = html;
      document.body.append(container);
      await act(async () => {
        root = hydrateRoot(container, <Modal.Calendar aria-label="予約日" />, { onRecoverableError: (cause) => recoverable.push(cause) });
      });
      expect(recoverable).toEqual([]);
      expect(error).not.toHaveBeenCalled();
      const labelsOf = (selector: string): (string | null)[] => [...container.querySelectorAll(selector)].map((node) => node.getAttribute('aria-label'));
      expect(labelsOf('[aria-current="date"]')).toEqual(['2026年3月10日火曜日']);
      expect(labelsOf('.g-day[tabindex="0"]')).toEqual(['2026年3月10日火曜日']);
    } finally {
      act(() => root?.unmount());
      container.remove();
    }
    // 今日の印は、端末の時間帯が分かってから出す（サーバーの HTML には入れない）
    expect(html).not.toContain('aria-current');
  });
});

/* ========================================================================== */
/* I-14 ファイル                                                               */
/* ========================================================================== */

describe('ファイル / I-14', () => {
  const png = new File(['x'], 'photo.png', { type: 'image/png' });
  const pdf = new File(['y'], 'memo.pdf', { type: 'application/pdf' });

  it('accept の規則（拡張子・ワイルドカード・型）', () => {
    expect(acceptsFile(png, 'image/*')).toBe(true);
    expect(acceptsFile(pdf, 'image/*')).toBe(false);
    expect(acceptsFile(pdf, '.PDF, image/png')).toBe(true);
    expect(acceptsFile(pdf, undefined)).toBe(true);
  });

  it('ドロップにも accept を当て、合わないものは onReject へ回す', () => {
    const onValueChange = vi.fn();
    const onReject = vi.fn();
    render(
      <Modal.FileDrop aria-label="写真" accept="image/*" multiple onValueChange={onValueChange} onReject={onReject} />,
    );
    fireEvent.drop(document.querySelector('.g-dropzone') as Element, { dataTransfer: { files: [png, pdf] } });
    expect(onValueChange).toHaveBeenCalledWith([png]);
    expect(onReject).toHaveBeenCalledWith([pdf]);
  });

  it('I-14 非制御のファイルの一覧は form の reset で初めの値（空）に戻る（input の中身が空になるのに、一覧だけ残さない）', async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Modal.FileDrop aria-label="写真" multiple />
        <button type="reset">戻す</button>
      </form>,
    );
    fireEvent.drop(document.querySelector('.g-dropzone') as Element, { dataTransfer: { files: [png, pdf] } });
    expect(screen.getByText('photo.png')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(screen.queryByText('photo.png')).toBeNull();
    expect(screen.queryByText('memo.pdf')).toBeNull();
  });

  it('選んだファイルは名前と大きさの一覧に出し、名前付きのボタンで取り除ける', async () => {
    const user = userEvent.setup();
    render(<Modal.FileDrop aria-label="写真" />);
    await user.upload(screen.getByLabelText('写真'), png);
    expect(screen.getByText('photo.png')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'photo.png を取り除く' }));
    expect(screen.queryByText('photo.png')).toBeNull();
  });

  it('multiple でなければ 1 つに置き換える', () => {
    const onValueChange = vi.fn();
    render(<Modal.FileDrop aria-label="写真" defaultValue={[png]} onValueChange={onValueChange} />);
    fireEvent.drop(document.querySelector('.g-dropzone') as Element, { dataTransfer: { files: [pdf] } });
    expect(onValueChange).toHaveBeenLastCalledWith([pdf]);
  });

  it('I-14 accept で弾いたファイルと、利用側が受け取らなかったファイルを、input（フォームで送る中身）に残さない', () => {
    // jsdom には DataTransfer が無く、input.files は本物の FileList しか受けないので、部品が使う分だけ置く
    class FakeDataTransfer {
      files: File[] = [];
      items = { add: (file: File) => void this.files.push(file) };
    }
    vi.stubGlobal('DataTransfer', FakeDataTransfer);
    const original = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files');
    const held = new WeakMap<HTMLInputElement, File[]>();
    Object.defineProperty(HTMLInputElement.prototype, 'files', {
      configurable: true,
      get(this: HTMLInputElement) {
        return held.get(this) ?? [];
      },
      set(this: HTMLInputElement, next: File[]) {
        held.set(this, next);
      },
    });
    /** ファイルの選択（ネイティブの選択は input の中身を置き換える）。 */
    const choose = (name: string, files: File[]): string[] => {
      const input = screen.getByLabelText(name) as HTMLInputElement;
      held.set(input, files);
      fireEvent.change(input);
      return [...(input.files ?? [])].map((file) => file.name);
    };
    try {
      render(
        <>
          <Modal.FileDrop aria-label="書類" name="doc" accept=".pdf" multiple />
          <Modal.FileDrop aria-label="受け取らない" name="none" value={[]} onValueChange={() => undefined} />
        </>,
      );
      expect(choose('書類', [pdf])).toEqual(['memo.pdf']);
      // 「すべてのファイル」に切り替えて選ぶと、accept に合わないファイルも届く
      expect(choose('書類', [png])).toEqual(['memo.pdf']);
      expect(choose('受け取らない', [pdf])).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
      if (original) Object.defineProperty(HTMLInputElement.prototype, 'files', original);
    }
  });
});

/* ========================================================================== */
/* I-15 ネイティブ入力の明暗                                                    */
/* ========================================================================== */

describe('ネイティブ入力の明暗 / I-15', () => {
  it('日付・時刻・色の入力は枠に収め、--g-color-scheme で明暗を面に合わせる', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    expect(css).toContain('--g-color-scheme: light;');
    expect(css).toContain('--g-color-scheme: dark;');
    expect(css).toContain('.g-bare::-webkit-calendar-picker-indicator');
    const frame = css.slice(css.indexOf('  .g-input {'));
    expect(frame.slice(0, frame.indexOf('}'))).toContain('color-scheme: var(--g-color-scheme)');
    render(<Modal.Input aria-label="日付" type="date" />);
    expect(screen.getByLabelText('日付').closest('.g-input')).not.toBeNull();
  });
});

/* ========================================================================== */
/* I-21 タグ                                                                   */
/* ========================================================================== */

describe('タグ / I-21', () => {
  /** 付いているタグ（× の名前から読む）。 */
  const tags = (): string[] => [...document.querySelectorAll('.g-tag-label')].map((tag) => tag.textContent ?? '');

  it('Enter で付けて読み上げ、空の Enter は止めない（フォームを送れる）', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.TagInput aria-label="タグ" onValueChange={onValueChange} />);
    const input = screen.getByRole('textbox', { name: 'タグ' });
    await user.type(input, '  請求   書 {Enter}');
    expect(tags()).toEqual(['請求 書']);
    expect(onValueChange).toHaveBeenLastCalledWith(['請求 書']);
    expect(screen.getByRole('status')).toHaveTextContent('請求 書 を追加しました');
    expect(input).toHaveValue('');
    expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(true);
  });

  it('区切り（カンマ・読点）を打つと手前を付け、貼り付けは全部に分ける。同じタグは 2 度付けない', async () => {
    const user = userEvent.setup();
    render(<Modal.TagInput aria-label="タグ" />);
    const input = screen.getByRole('textbox', { name: 'タグ' });
    await user.type(input, 'design、');
    expect(tags()).toEqual(['design']);
    await user.type(input, 'api,doc');
    expect(tags()).toEqual(['design', 'api']);
    expect(input).toHaveValue('doc');
    await user.clear(input);
    await user.paste('ops, design\nqa\tsales');
    expect(tags()).toEqual(['design', 'api', 'ops', 'qa', 'sales']);
  });

  it('上限と validate で弾いたタグは付けずに入力欄へ残す', async () => {
    const user = userEvent.setup();
    render(<Modal.TagInput aria-label="タグ" max={2} validate={(tag) => tag.length <= 8} defaultValue={['a']} />);
    const input = screen.getByRole('textbox', { name: 'タグ' });
    await user.type(input, 'とても長いタグの名前です{Enter}');
    expect(tags()).toEqual(['a']);
    expect(input).toHaveValue('とても長いタグの名前です');
    await user.clear(input);
    await user.type(input, 'b{Enter}c{Enter}');
    expect(tags()).toEqual(['a', 'b']);
    expect(input).toHaveValue('c');
  });

  it('I-21 非制御のタグは form の reset で初めの値に戻り、打ちかけの文字も消える', async () => {
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <Modal.TagInput aria-label="タグ" name="tag" defaultValue={['赤']} />
        <button type="reset">戻す</button>
      </form>,
    );
    const input = screen.getByRole('textbox', { name: 'タグ' });
    await user.type(input, '青{Enter}みど');
    expect(tags()).toEqual(['赤', '青']);
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('tag')).toEqual(['赤']);
    expect(tags()).toEqual(['赤']);
    expect(input).toHaveValue('');
    expect(screen.getByRole('status').textContent).not.toContain('取り除きました');
  });

  it('I-21 弾いたタグの後ろに続けて打っても、次のタグとつながらない（打った区切りを欄に残す）', async () => {
    const user = userEvent.setup();
    render(<Modal.TagInput aria-label="宛先" validate={(tag) => tag.includes('@')} />);
    const input = screen.getByRole('textbox', { name: '宛先' });
    await user.type(input, 'taro,hanako@example.com,');
    expect(tags()).toEqual(['hanako@example.com']);
    expect(input).toHaveValue('taro, ');
    await user.tab();
    expect(input).toHaveValue('taro');
  });

  it('空の入力欄の Backspace は最後のタグを入力欄へ戻し、× は名前付きで外して入力欄へ戻る', async () => {
    const user = userEvent.setup();
    render(<Modal.TagInput aria-label="タグ" defaultValue={['営業', '開発']} name="tags" />);
    const input = screen.getByRole('textbox', { name: 'タグ' });
    expect([...document.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="tags"]')].map((hidden) => hidden.value)).toEqual(['営業', '開発']);
    await user.click(input);
    await user.keyboard('{Backspace}');
    expect(tags()).toEqual(['営業']);
    expect(input).toHaveValue('開発');
    await user.click(screen.getByRole('button', { name: '営業 を取り除く' }));
    expect(screen.getByRole('status')).toHaveTextContent('営業 を取り除きました');
    expect(input).toHaveFocus();
  });

  it('I-21 利用側が変更を受け取らなかった（制御の値が変わらない）ら、付けた・外したと読み上げず、Backspace でタグの文字を欄へ写さない', async () => {
    const user = userEvent.setup();
    render(<Modal.TagInput aria-label="タグ" value={['赤']} onValueChange={() => undefined} />);
    const input = screen.getByRole('textbox', { name: 'タグ' });
    await user.click(screen.getByRole('button', { name: '赤 を取り除く' }));
    expect(tags()).toEqual(['赤']);
    expect(screen.getByRole('status').textContent).toBe('');
    await user.type(input, '青{Enter}');
    expect(tags()).toEqual(['赤']);
    expect(screen.getByRole('status').textContent).toBe('');
    await user.clear(input);
    await user.keyboard('{Backspace}');
    expect(input).toHaveValue('');
  });

  it('IME の変換中の Enter と読点では付けない（確定してから分ける）', () => {
    render(<Modal.TagInput aria-label="タグ" />);
    const input = screen.getByRole('textbox', { name: 'タグ' });
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: 'せいきゅう、' } });
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(tags()).toEqual([]);
    fireEvent.compositionEnd(input);
    expect(tags()).toEqual(['せいきゅう']);
  });
});

/* ========================================================================== */
/* I-22 パスワードの強さ                                                        */
/* ========================================================================== */

describe('パスワードの強さ / I-22', () => {
  it('既定の 4 つの条件の満ち方から強さを決め、条件ごとの状態を言葉でも添える', () => {
    const { rerender } = render(<Modal.PasswordStrength id="strength" value="" />);
    const root = document.getElementById('strength')!;
    expect(root).not.toHaveAttribute('role');
    expect(within(root).getAllByRole('listitem')).toHaveLength(4);
    expect(root).toHaveTextContent('8 文字以上');
    expect(root.querySelector('.g-strength-label')).toBeNull();
    rerender(<Modal.PasswordStrength id="strength" value="abcdefgh" />);
    expect(root).toHaveTextContent('弱い');
    expect(root).toHaveAttribute('data-tone', 'error');
    rerender(<Modal.PasswordStrength id="strength" value="Abcdefg1!" />);
    expect(root).toHaveTextContent('とても強い');
    expect(root).toHaveAttribute('data-tone', 'success');
    expect(root.querySelectorAll('[data-filled]')).toHaveLength(4);
    expect(within(root).getAllByRole('listitem')[0]).toHaveTextContent('満たしています');
  });

  it('条件は差し替えられ、強さは score で外から渡せる（長さを重く見る推定を使うとき）', () => {
    render(
      <Modal.PasswordStrength
        value="correct horse battery staple"
        rules={[{ id: 'long', label: '15 文字以上', test: (password) => password.length >= 15 }]}
        score={4}
      />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('listitem')).toHaveTextContent('15 文字以上満たしています');
    expect(document.querySelector('.g-strength-label')).toHaveTextContent('とても強い');
  });
});
