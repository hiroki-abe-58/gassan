/**
 * 入力部品②（I-38〜I-41）: いくつも選べるセレクト・日時の欄・その場の編集・支払いのカードの欄。
 *
 * ここで固定するのは、キー操作・値の持ち方・読み上げの名前と、カードの番号と有効期限の関数。
 * 候補の窓の位置と見た目は jsdom では確かめられない（実機は VERIFICATION.md）。
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  GassanProvider,
  InlineEdit,
  Modal,
  PaymentCardFields,
  cardBrand,
  cardCodeLength,
  englishLabels,
  formatCardExpiry,
  formatCardNumber,
  isCardExpiry,
  isCardNumber,
  type PaymentCard,
} from '../src';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/* ========================================================================== */
/* I-38 いくつも選べるセレクト                                                 */
/* ========================================================================== */

describe('いくつも選べるセレクト / I-38', () => {
  const TEAM = [
    { value: 'sato', label: '佐藤', keywords: ['さとう'] },
    { value: 'suzuki', label: '鈴木', keywords: ['すずき'] },
    { value: 'takahashi', label: '高橋', keywords: ['たかはし'], disabled: true },
    { value: 'tanaka', label: '田中', keywords: ['たなか'] },
  ];
  const input = (): HTMLElement => screen.getByRole('combobox', { name: '担当' });
  const option = (name: string): HTMLElement => screen.getByRole('option', { name });
  const chips = (): string[] => screen.queryAllByRole('listitem').map((item) => item.textContent ?? '');

  it('↓ で開き、Enter で選んでも一覧は開いたまま。もう一度決めると外れる', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.MultiSelect aria-label="担当" options={TEAM} onValueChange={onValueChange} />);
    input().focus();
    expect(input()).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
    expect(input()).toHaveAttribute('aria-activedescendant', option('佐藤').id);
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['sato']);
    expect(input()).toHaveAttribute('aria-expanded', 'true');
    expect(option('佐藤')).toHaveAttribute('aria-selected', 'true');
    // 選べない候補（高橋）は飛ばす
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(input()).toHaveAttribute('aria-activedescendant', option('田中').id);
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['sato', 'tanaka']);
    expect(chips()).toEqual(['佐藤', '田中']);
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['sato']);
    expect(option('田中')).toHaveAttribute('aria-selected', 'false');
    expect(input()).toHaveFocus();
  });

  it('打って絞り込み、決めたら欄を空に戻して続けて選べる', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.MultiSelect aria-label="担当" options={TEAM} onValueChange={onValueChange} />);
    await user.type(input(), 'すず');
    expect(screen.getAllByRole('option').map((item) => item.textContent)).toEqual(['鈴木']);
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['suzuki']);
    expect(input()).toHaveValue('');
    // 絞り込みを解いても、決めた候補を指したまま
    expect(screen.getAllByRole('option')).toHaveLength(4);
    expect(input()).toHaveAttribute('aria-activedescendant', option('鈴木').id);
    await user.type(input(), 'タナカ{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['suzuki', 'tanaka']);
  });

  it('欄を押すと候補が開く。候補を押しても、フォーカスは入力欄に残る', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.MultiSelect aria-label="担当" options={TEAM} defaultValue={['sato']} onValueChange={onValueChange} />);
    await user.click(input());
    expect(input()).toHaveAttribute('aria-expanded', 'true');
    await user.click(option('鈴木'));
    expect(onValueChange).toHaveBeenLastCalledWith(['sato', 'suzuki']);
    expect(input()).toHaveAttribute('aria-expanded', 'true');
    expect(input()).toHaveFocus();
    // 選べない候補は押しても選ばない
    await user.click(option('高橋'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('何も打っていないときの Backspace は最後に選んだものを外し、タグの × はそのタグを外す', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.MultiSelect aria-label="担当" options={TEAM} defaultValue={['sato', 'suzuki', 'tanaka']} onValueChange={onValueChange} />);
    input().focus();
    await user.keyboard('{Backspace}');
    expect(onValueChange).toHaveBeenLastCalledWith(['sato', 'suzuki']);
    await user.click(screen.getByRole('button', { name: '佐藤 を取り除く' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['suzuki']);
    expect(input()).toHaveFocus();
    // 打ちかけの文字があるときの Backspace は、文字を消すだけ
    await user.type(input(), 'た{Backspace}');
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(chips()).toEqual(['鈴木']);
  });

  it('選んだ・外したを role="status" で伝える', async () => {
    const user = userEvent.setup();
    const { container } = render(<Modal.MultiSelect aria-label="担当" options={TEAM} />);
    const status = container.querySelector('.g-multi > [role="status"]');
    input().focus();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(status).toHaveTextContent('佐藤 を追加しました');
    await user.keyboard('{Enter}');
    expect(status).toHaveTextContent('佐藤 を取り除きました');
  });

  it('I-38 非制御の選択は form の reset で初めの値に戻り、打ちかけの文字も消える', async () => {
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <Modal.MultiSelect aria-label="担当" name="team" options={TEAM} defaultValue={['sato']} />
        <button type="reset">戻す</button>
      </form>,
    );
    await user.click(screen.getByRole('button', { name: '佐藤 を取り除く' }));
    await user.type(input(), 'た');
    expect(chips()).toEqual([]);
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('team')).toEqual(['sato']);
    expect(chips()).toEqual(['佐藤']);
    expect(input()).toHaveValue('');
  });

  it('I-38 Backspace の押しっぱなし（キーの繰り返し）では、選んだものを外さない', () => {
    const onValueChange = vi.fn();
    render(<Modal.MultiSelect aria-label="担当" options={TEAM} defaultValue={['sato', 'suzuki']} onValueChange={onValueChange} />);
    // 打った文字を押しっぱなしで消し終えた後も、繰り返しの keydown は続く
    fireEvent.keyDown(input(), { key: 'Backspace', repeat: true });
    fireEvent.keyDown(input(), { key: 'Backspace', repeat: true });
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: 'Backspace' });
    expect(onValueChange).toHaveBeenLastCalledWith(['sato']);
  });

  it('I-38 利用側が変更を受け取らなかった（制御の値が変わらない）ら、選んだ・外したと読み上げない', async () => {
    const user = userEvent.setup();
    const { container } = render(<Modal.MultiSelect aria-label="担当" options={TEAM} value={['sato']} onValueChange={() => undefined} />);
    const status = container.querySelector('.g-multi > [role="status"]');
    await user.click(screen.getByRole('button', { name: '佐藤 を取り除く' }));
    expect(chips()).toEqual(['佐藤']);
    expect(status?.textContent).toBe('');
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(chips()).toEqual(['佐藤']);
    expect(status?.textContent).toBe('');
  });

  it('Esc は一覧だけを閉じてモーダルに届かせず、離れると打ちかけの文字を消す', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.MultiSelect aria-label="担当" options={TEAM} onValueChange={onValueChange} />);
    await user.type(input(), 'ほっかいどう');
    expect(screen.getByText('一致する候補がありません')).toBeInTheDocument();
    const notPrevented = fireEvent.keyDown(input(), { key: 'Escape' });
    expect(notPrevented).toBe(false);
    expect(input()).toHaveAttribute('aria-expanded', 'false');
    await user.tab();
    expect(input()).toHaveValue('');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('いくつも選べるセレクトも、IME の変換中の Enter では決めない', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.MultiSelect aria-label="担当" options={TEAM} onValueChange={onValueChange} />);
    await user.type(input(), 'さ');
    fireEvent.keyDown(input(), { key: 'Enter', keyCode: 229 });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('Field のラベルが名前になり、name を渡すと選んだ value ごとに hidden input を置く', () => {
    const { container } = render(
      <form>
        <Modal.Field label="担当" help="何人でも" required>
          {(control) => <Modal.MultiSelect {...control} name="assignees" options={TEAM} defaultValue={['sato', 'tanaka']} />}
        </Modal.Field>
      </form>,
    );
    const field = screen.getByRole('combobox', { name: /担当/ });
    expect(field).toHaveAccessibleDescription('何人でも');
    expect(field).toHaveAttribute('aria-required', 'true');
    const form = container.querySelector('form');
    expect(form ? new FormData(form).getAll('assignees') : null).toEqual(['sato', 'tanaka']);
  });

  it('制御された value に従い、disabled の間はタグも外せない', async () => {
    const user = userEvent.setup();
    function Controlled(): React.ReactNode {
      const [value, setValue] = useState<string[]>(['sato']);
      return (
        <>
          <Modal.MultiSelect aria-label="担当" options={TEAM} value={value} onValueChange={setValue} />
          <output>{value.join(',')}</output>
        </>
      );
    }
    const { unmount } = render(<Controlled />);
    input().focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(document.querySelector('output')).toHaveTextContent('sato,suzuki');
    unmount();

    render(<Modal.MultiSelect aria-label="担当" options={TEAM} defaultValue={['sato']} disabled />);
    expect(input()).toBeDisabled();
    expect(screen.getByRole('button', { name: '佐藤 を取り除く' })).toBeDisabled();
  });
});

/* ========================================================================== */
/* I-39 日時の欄                                                               */
/* ========================================================================== */

describe('日時の欄 / I-39', () => {
  beforeEach(() => {
    // 何も選んでいないカレンダーは「今日」を開くので、日付を止める（時間は進める）
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 9, 18, 10, 0));
  });

  const dateTrigger = (): HTMLElement => screen.getByRole('button', { name: '開始' });
  const timeTrigger = (): HTMLElement => screen.getByRole('button', { name: '時刻' });

  it('I-39 非制御の日時は form の reset で初めの値（ここでは空）に戻り、片方だけ選んだ分も消える', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <form>
        <Modal.DateTimePicker aria-label="開始" name="startsAt" />
        <button type="reset">戻す</button>
      </form>,
    );
    const hidden = container.querySelector('input[type="hidden"][name="startsAt"]');
    const before = [dateTrigger().textContent, timeTrigger().textContent];
    await user.click(dateTrigger());
    await user.keyboard('{ArrowRight}{Enter}');
    await user.click(timeTrigger());
    await user.keyboard('14{ArrowRight}30{Enter}');
    expect(hidden).toHaveValue('2026-10-19T14:30');
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(hidden).toHaveValue('');
    expect([dateTrigger().textContent, timeTrigger().textContent]).toEqual(before);
    // 片方だけ選んだ状態（値にはなっていない）も、reset で消える
    await user.click(dateTrigger());
    await user.keyboard('{Enter}');
    expect(dateTrigger().textContent).not.toBe(before[0]);
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(dateTrigger().textContent).toBe(before[0]);
  });

  it('日付と時刻がそろったときに、YYYY-MM-DDTHH:mm を渡す', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(<Modal.DateTimePicker aria-label="開始" name="startsAt" onValueChange={onValueChange} />);
    const hidden = container.querySelector('input[type="hidden"][name="startsAt"]');
    await user.click(dateTrigger());
    await user.keyboard('{ArrowRight}{Enter}');
    expect(dateTrigger()).toHaveTextContent('2026年10月19日(月)');
    // 片方だけでは値にしない
    expect(onValueChange).not.toHaveBeenCalled();
    expect(hidden).toHaveValue('');
    await user.click(timeTrigger());
    await user.keyboard('14{ArrowRight}30{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('2026-10-19T14:30');
    expect(hidden).toHaveValue('2026-10-19T14:30');
  });

  it('値を日付と時刻の欄に分けて出し、片方を変えると合わせた値を渡す', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.DateTimePicker aria-label="開始" defaultValue="2026-10-18T09:30" onValueChange={onValueChange} />);
    expect(screen.getByRole('group', { name: '開始' })).toContainElement(timeTrigger());
    expect(dateTrigger()).toHaveTextContent('2026年10月18日(日)');
    expect(timeTrigger()).toHaveTextContent('09:30');
    await user.click(timeTrigger());
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('2026-10-18T10:30');
    await user.click(dateTrigger());
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('2026-10-25T10:30');
  });

  it('defaultTime を渡すと、日付を選んだだけで値になる', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Modal.DateTimePicker aria-label="開始" defaultTime="09:00" onValueChange={onValueChange} />);
    await user.click(dateTrigger());
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('2026-10-18T09:00');
    expect(timeTrigger()).toHaveTextContent('09:00');
  });

  it('min / max は端の日を選んでいる間だけ時刻を絞り、外に出た日時は端へ寄せる', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Modal.DateTimePicker
        aria-label="開始"
        defaultValue="2026-10-20T08:00"
        min="2026-10-19T10:00"
        max="2026-10-21T17:00"
        step={30}
        onValueChange={onValueChange}
      />,
    );
    // 端でない日は、どの時刻も選べる
    await user.click(timeTrigger());
    expect(within(screen.getByRole('listbox', { name: '時' })).getByRole('option', { name: '08' })).not.toHaveAttribute('aria-disabled');
    await user.keyboard('{Escape}');
    // 最初の日へ動かすと、8 時は外になるので 10 時へ寄せる
    await user.click(dateTrigger());
    expect(screen.getByRole('button', { name: '2026年10月18日日曜日' })).toHaveAttribute('aria-disabled', 'true');
    await user.keyboard('{ArrowLeft}{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('2026-10-19T10:00');
    await user.click(timeTrigger());
    expect(within(screen.getByRole('listbox', { name: '時' })).getByRole('option', { name: '09' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('Field の名前は日付の欄に付き、時刻の欄は labels.time を名前にする', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Modal.Field label="Starts" error="Choose a start time" required>
          {(control) => <Modal.DateTimePicker {...control} defaultValue="2026-10-18T09:30" />}
        </Modal.Field>
      </GassanProvider>,
    );
    const date = screen.getByRole('button', { name: /Starts/ });
    const time = screen.getByRole('button', { name: 'Time' });
    for (const trigger of [date, time]) {
      // 説明には、選んでいる値の読み上げも入る（日付と時刻の欄の作り）
      expect(trigger).toHaveAccessibleDescription(/Choose a start time/);
      expect(trigger).toHaveAttribute('aria-invalid', 'true');
    }
  });

  it('制御された value が null に戻ると、2 つの欄も空に戻る', async () => {
    const user = userEvent.setup();
    function Controlled(): React.ReactNode {
      const [value, setValue] = useState<string | null>('2026-10-18T09:30');
      return (
        <>
          <Modal.DateTimePicker aria-label="開始" value={value} onValueChange={setValue} />
          <button type="button" onClick={() => setValue(null)}>
            消す
          </button>
        </>
      );
    }
    render(<Controlled />);
    expect(timeTrigger()).toHaveTextContent('09:30');
    await user.click(screen.getByRole('button', { name: '消す' }));
    expect(timeTrigger()).not.toHaveTextContent('09:30');
    expect(dateTrigger()).not.toHaveTextContent('2026年');
  });
});

/* ========================================================================== */
/* I-40 その場の編集                                                           */
/* ========================================================================== */

describe('その場の編集 / I-40', () => {
  const view = (value: string): HTMLElement => screen.getByRole('button', { name: `タイトル「${value}」を編集` });
  const field = (): HTMLInputElement => screen.getByRole('textbox', { name: 'タイトル' });

  it('表示は「〜を編集」という名前のボタンで、押すと欄に変わり、中身を全部選んでフォーカスする', async () => {
    const user = userEvent.setup();
    render(<InlineEdit label="タイトル" defaultValue="四半期の計画" />);
    expect(view('四半期の計画')).toHaveTextContent('四半期の計画');
    await user.click(view('四半期の計画'));
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue('四半期の計画');
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 6]);
    expect(screen.getByRole('button', { name: '保存' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'キャンセル' })).toBeInTheDocument();
  });

  it('Enter で保存して表示に戻り、フォーカスは表示のボタンへ戻る', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<InlineEdit label="タイトル" defaultValue="四半期の計画" onSave={onSave} />);
    await user.click(view('四半期の計画'));
    await user.keyboard('年間の計画{Enter}');
    expect(await screen.findByRole('button', { name: 'タイトル「年間の計画」を編集' })).toHaveFocus();
    expect(onSave).toHaveBeenCalledWith('年間の計画');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('Esc はやめて打った文字を捨て、モーダルに届かせない。「キャンセル」でも同じ', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<InlineEdit label="タイトル" defaultValue="四半期の計画" onSave={onSave} />);
    await user.click(view('四半期の計画'));
    await user.keyboard('書きかけ');
    const notPrevented = fireEvent.keyDown(field(), { key: 'Escape' });
    expect(notPrevented).toBe(false);
    expect(view('四半期の計画')).toHaveFocus();
    await user.click(view('四半期の計画'));
    expect(field()).toHaveValue('四半期の計画');
    await user.keyboard('書きかけ');
    await user.click(screen.getByRole('button', { name: 'キャンセル' }));
    expect(view('四半期の計画')).toHaveFocus();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('値が変わっていなければ onSave を呼ばずに閉じ、欄を離れただけでは保存もやめもしない', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(
      <>
        <InlineEdit label="タイトル" defaultValue="四半期の計画" onSave={onSave} />
        <button type="button">ほか</button>
      </>,
    );
    await user.click(view('四半期の計画'));
    await user.keyboard('{Enter}');
    expect(view('四半期の計画')).toHaveFocus();
    expect(onSave).not.toHaveBeenCalled();

    await user.click(view('四半期の計画'));
    await user.keyboard('書きかけ');
    await user.click(screen.getByRole('button', { name: 'ほか' }));
    expect(field()).toHaveValue('書きかけ');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('保存に失敗したら文を role="alert" と欄の説明で伝え、打った文字を残して編集を続ける', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValueOnce({ error: '同じ名前のページがあります' }).mockResolvedValueOnce(undefined);
    render(<InlineEdit label="タイトル" defaultValue="四半期の計画" onSave={onSave} />);
    await user.click(view('四半期の計画'));
    await user.keyboard('年間の計画');
    await user.click(screen.getByRole('button', { name: '保存' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('同じ名前のページがあります');
    expect(field()).toHaveValue('年間の計画');
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    expect(field()).toHaveAccessibleDescription('同じ名前のページがあります');
    expect(field()).toHaveFocus();
    await user.keyboard('（改）{Enter}');
    expect(await screen.findByRole('button', { name: 'タイトル「年間の計画（改）」を編集' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('投げられた例外は既定の文にし、保存している間は二重に送らない', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let reject: (reason: Error) => void = () => undefined;
    const onSave = vi.fn(
      () =>
        new Promise<void>((_resolve, fail) => {
          reject = fail;
        }),
    );
    render(<InlineEdit label="タイトル" defaultValue="四半期の計画" onSave={onSave} />);
    await user.click(view('四半期の計画'));
    await user.keyboard('年間の計画{Enter}');
    expect(field()).toHaveAttribute('aria-busy', 'true');
    expect(field()).toHaveAttribute('readonly');
    await user.keyboard('{Enter}');
    await user.click(screen.getByRole('button', { name: '保存' }));
    // 保存している間は、やめることもできない（結果が分からないまま表示に戻さない）
    await user.click(screen.getByRole('button', { name: 'キャンセル' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(field()).toBeInTheDocument();
    reject(new Error('network'));
    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした');
    expect(field()).not.toHaveAttribute('aria-busy');
  });

  it('multiline は Enter で改行し、Ctrl / ⌘ + Enter で保存する。IME の変換中の Enter では保存しない', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<InlineEdit label="タイトル" defaultValue="一行目" multiline onSave={onSave} />);
    await user.click(view('一行目'));
    expect(field().tagName).toBe('TEXTAREA');
    await user.keyboard('{End}{Enter}二行目');
    expect(field()).toHaveValue('一行目\n二行目');
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.keyDown(field(), { key: 'Enter', ctrlKey: true, keyCode: 229 });
    expect(onSave).not.toHaveBeenCalled();
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(onSave).toHaveBeenCalledWith('一行目\n二行目');
    expect(await screen.findByRole('button', { name: /を編集$/ })).toHaveTextContent('一行目 二行目');
  });

  it('空の値は「未設定」を出し、readOnly はボタンにせず、制御された value は利用側が変えるまで変わらない', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<InlineEdit label="タイトル" />);
    expect(view('未設定')).toHaveTextContent('未設定');
    unmount();

    const readOnly = render(<InlineEdit label="タイトル" defaultValue="四半期の計画" readOnly />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('四半期の計画')).toBeInTheDocument();
    readOnly.unmount();

    const onSave = vi.fn();
    render(<InlineEdit label="タイトル" value="四半期の計画" onSave={onSave} />);
    await user.click(view('四半期の計画'));
    await user.keyboard('年間の計画{Enter}');
    expect(await screen.findByRole('button', { name: 'タイトル「四半期の計画」を編集' })).toBeInTheDocument();
    expect(onSave).toHaveBeenCalledWith('年間の計画');
  });

  it('名前と文言は labels に従う', async () => {
    const user = userEvent.setup();
    render(
      <GassanProvider labels={englishLabels}>
        <InlineEdit label="Title" />
      </GassanProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Edit Title: Not set' }));
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });
});

/* ========================================================================== */
/* I-41 支払いのカード                                                         */
/* ========================================================================== */

describe('カードの番号と有効期限の関数 / I-41', () => {
  // どれも、決済の事業者が公開しているテスト用の番号
  const NUMBERS = {
    visa: '4242424242424242',
    mastercard: '5555555555554444',
    amex: '378282246310005',
    jcb: '3530111333300000',
    diners: '30569309025904',
    discover: '6011111111111117',
    unionpay: '6200000000000005',
  } as const;

  it('番号の頭からブランドを見分ける。打っている途中でも、頭の桁がそろえば分かる', () => {
    for (const [brand, number] of Object.entries(NUMBERS)) expect(cardBrand(number)).toBe(brand);
    expect(cardBrand('4')).toBe('visa');
    expect(cardBrand('3')).toBeNull();
    expect(cardBrand('34')).toBe('amex');
    expect(cardBrand('2221 00')).toBe('mastercard');
    expect(cardBrand('2720')).toBe('mastercard');
    expect(cardBrand('2721')).toBeNull();
    expect(cardBrand('9999 9999')).toBeNull();
    expect(cardBrand('')).toBeNull();
  });

  it('番号を 4 桁ずつに区切る。American Express は 4-6-5、Diners Club の 14 桁は 4-6-4', () => {
    expect(formatCardNumber(NUMBERS.visa)).toBe('4242 4242 4242 4242');
    expect(formatCardNumber(NUMBERS.amex)).toBe('3782 822463 10005');
    expect(formatCardNumber(NUMBERS.diners)).toBe('3056 930902 5904');
    // Diners Club の 16 桁は、4 桁ずつに戻す
    expect(formatCardNumber('3600000000000008')).toBe('3600 0000 0000 0008');
    // 打っている途中・全角・区切りの文字が混ざっていてもよい
    expect(formatCardNumber('42424')).toBe('4242 4');
    expect(formatCardNumber('４２４２-4242 42')).toBe('4242 4242 42');
    expect(formatCardNumber('')).toBe('');
    // 19 桁を越えた分は落とす
    expect(formatCardNumber('4'.repeat(24))).toBe('4444 4444 4444 4444 444');
  });

  it('桁数とチェックの数字で、番号の打ち間違いを見つける', () => {
    for (const number of Object.values(NUMBERS)) expect(isCardNumber(number)).toBe(true);
    expect(isCardNumber('4242 4242 4242 4242')).toBe(true);
    expect(isCardNumber('4242424242424241')).toBe(false); // チェックの数字が合わない
    expect(isCardNumber('424242424242')).toBe(false); // Visa の桁数ではない
    expect(isCardNumber('37828224631000')).toBe(false); // American Express は 15 桁
    expect(isCardNumber('')).toBe(false);
    // ブランドが分からない番号は、桁数とチェックの数字だけで見る
    expect(cardBrand('9000000000000001')).toBeNull();
    expect(isCardNumber('9000000000000001')).toBe(true);
    expect(isCardNumber('9000000000000002')).toBe(false);
  });

  it('セキュリティコードは American Express だけ 4 桁', () => {
    expect(cardCodeLength('amex')).toBe(4);
    expect(cardCodeLength('visa')).toBe(3);
    expect(cardCodeLength(null)).toBe(3);
  });

  it('有効期限を「月/年」にそろえる。打っている途中でも崩れない', () => {
    expect(formatCardExpiry('0829')).toBe('08/29');
    expect(formatCardExpiry('0')).toBe('0');
    expect(formatCardExpiry('1')).toBe('1');
    expect(formatCardExpiry('12')).toBe('12');
    expect(formatCardExpiry('129')).toBe('12/9');
    // 月にならない数で始めたら、頭に 0 を足す
    expect(formatCardExpiry('8')).toBe('08');
    expect(formatCardExpiry('13')).toBe('01/3');
    expect(formatCardExpiry('1/')).toBe('01');
    // 消して戻れる（「/」は 3 桁目があるときだけ出す）
    expect(formatCardExpiry('08/')).toBe('08');
    // 年が 4 桁（自動入力・手で打った 2029）
    expect(formatCardExpiry('08/2029')).toBe('08/29');
    expect(formatCardExpiry('08/20')).toBe('08/20');
    expect(formatCardExpiry('08/202')).toBe('08/202');
    expect(formatCardExpiry('2029-08'.split('-').reverse().join('/'))).toBe('08/29');
    expect(formatCardExpiry('０８／２９')).toBe('08/29');
    expect(formatCardExpiry('08/295')).toBe('08/29');
  });

  it('有効期限は、書かれた月の終わりまで通す', () => {
    const now = new Date(2026, 11, 20);
    expect(isCardExpiry('12/26', now)).toBe(true);
    expect(isCardExpiry('11/26', now)).toBe(false);
    expect(isCardExpiry('01/27', now)).toBe(true);
    expect(isCardExpiry('13/27', now)).toBe(false);
    expect(isCardExpiry('00/27', now)).toBe(false);
    expect(isCardExpiry('08/202', now)).toBe(false);
    expect(isCardExpiry('', now)).toBe(false);
  });
});

describe('カードの欄 / I-41', () => {
  const number = (): HTMLInputElement => screen.getByRole('textbox', { name: /カード番号/ });
  const expiry = (): HTMLInputElement => screen.getByRole('textbox', { name: /有効期限/ });
  const code = (): HTMLInputElement => screen.getByRole('textbox', { name: /セキュリティコード/ });
  const holder = (): HTMLInputElement => screen.getByRole('textbox', { name: /カードの名義/ });

  it('番号は 4 桁ずつ区切って見せ、値には数字だけを入れる', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<PaymentCardFields label="カード情報" onValueChange={onValueChange} />);
    expect(screen.getByRole('group', { name: /カード情報/ })).toContainElement(number());
    await user.type(number(), '4242424242424242');
    expect(number()).toHaveValue('4242 4242 4242 4242');
    expect(onValueChange).toHaveBeenLastCalledWith({ number: '4242424242424242', expiry: '', code: '', name: '' });
    // 全角の数字と、数字のほかの文字
    await user.clear(number());
    await user.type(number(), '３７８２-8224');
    expect(number()).toHaveValue('3782 8224');
  });

  it('ブランドを番号の欄の説明に名前で出し、role="status" で伝える。セキュリティコードの桁数と説明も変わる', async () => {
    const user = userEvent.setup();
    const { container } = render(<PaymentCardFields label="カード情報" />);
    const status = container.querySelector('.g-payment > [role="status"]');
    expect(status).toBeEmptyDOMElement();
    expect(code()).toHaveAccessibleDescription('カードの裏面にある 3 桁の数字');
    await user.type(number(), '37');
    expect(number()).toHaveAccessibleDescription('American Express のカード');
    expect(status).toHaveTextContent('American Express のカード');
    expect(code()).toHaveAccessibleDescription('カードの表面にある 4 桁の数字');
    await user.type(code(), '12345');
    expect(code()).toHaveValue('1234');
    await user.clear(number());
    expect(number()).not.toHaveAccessibleDescription();
    expect(status).toBeEmptyDOMElement();
  });

  it('有効期限は「月/年」にそろえ、セキュリティコードは数字だけを受ける', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<PaymentCardFields label="カード情報" onValueChange={onValueChange} />);
    await user.type(expiry(), '829');
    expect(expiry()).toHaveValue('08/29');
    await user.type(code(), '1a2b3c4');
    expect(code()).toHaveValue('123');
    await user.type(holder(), 'TARO YAMADA');
    expect(onValueChange).toHaveBeenLastCalledWith({ number: '', expiry: '08/29', code: '123', name: 'TARO YAMADA' });
  });

  it('数字のキーボードと、ブラウザのカードの自動入力に応える', () => {
    render(<PaymentCardFields label="カード情報" name="card" />);
    expect(number()).toHaveAttribute('autocomplete', 'cc-number');
    expect(expiry()).toHaveAttribute('autocomplete', 'cc-exp');
    expect(code()).toHaveAttribute('autocomplete', 'cc-csc');
    expect(holder()).toHaveAttribute('autocomplete', 'cc-name');
    for (const input of [number(), expiry(), code()]) expect(input).toHaveAttribute('inputmode', 'numeric');
    expect([number(), expiry(), code(), holder()].map((input) => input.name)).toEqual(['card.number', 'card.expiry', 'card.code', 'card.name']);
  });

  it('欄ごとのエラーを出し、showName={false} で名義の欄を出さない。disabled は全部の欄に届く', () => {
    const { unmount } = render(
      <PaymentCardFields label="カード情報" required showName={false} errors={{ number: 'カード番号を確かめてください', expiry: '有効期限が切れています' }} />,
    );
    expect(number()).toHaveAttribute('aria-invalid', 'true');
    expect(number()).toHaveAccessibleDescription('カード番号を確かめてください');
    expect(expiry()).toHaveAccessibleDescription('有効期限が切れています');
    expect(number()).toHaveAttribute('aria-required', 'true');
    expect(screen.queryByRole('textbox', { name: /カードの名義/ })).toBeNull();
    unmount();

    render(<PaymentCardFields label="カード情報" disabled />);
    for (const input of [number(), expiry(), code(), holder()]) expect(input).toBeDisabled();
  });

  it('制御された値に従い、名前と文言は labels に従う', async () => {
    const user = userEvent.setup();
    function Controlled(): React.ReactNode {
      const [card, setCard] = useState<PaymentCard>({ number: '5555555555554444', expiry: '12/30', code: '', name: '' });
      return (
        <GassanProvider labels={englishLabels}>
          <PaymentCardFields label="Card" value={card} onValueChange={setCard} />
          <output>{card.number}</output>
        </GassanProvider>
      );
    }
    const { container } = render(<Controlled />);
    const cardNumber = screen.getByRole('textbox', { name: /Card number/ });
    expect(cardNumber).toHaveValue('5555 5555 5555 4444');
    expect(container.querySelector('.g-payment > [role="status"]')).toHaveTextContent('Mastercard card');
    expect(screen.getByRole('textbox', { name: /Expiry date/ })).toHaveValue('12/30');
    expect(screen.getByRole('textbox', { name: /Security code/ })).toHaveAccessibleDescription('The 3 digits on the back of the card');
    await user.type(cardNumber, '{Backspace}');
    expect(container.querySelector('output')).toHaveTextContent('555555555555444');
  });
});
