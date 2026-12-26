/**
 * 投票（U-84）。
 *
 * 投票の前は選択肢の束、送れたら同じ器が結果に替わってフォーカスを受け取る、の流れと、
 * 結果を字で出すこと（名前・票の数・割合・自分の投票）、割合の計算を見る。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { GassanProvider, Poll, englishLabels, type PollOption } from '../src';
import { pollShares, pollTotal } from '../src/internal/poll';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const QUESTION = '次の勉強会のテーマは？';
const OPTIONS: PollOption[] = [
  { id: 'a11y', label: 'アクセシビリティ', votes: 30 },
  { id: 'perf', label: 'パフォーマンス', votes: 50 },
  { id: 'test', label: 'テスト', votes: 20 },
];

const results = (): string[] => within(screen.getByRole('list')).getAllByRole('listitem').map((item) => item.textContent ?? '');
const bars = (container: HTMLElement): string[] => [...container.querySelectorAll<HTMLElement>('.g-poll-bar')].map((bar) => bar.style.getPropertyValue('--g-poll-share'));

describe('投票 / U-84', () => {
  it('U-84 pollTotal は票を足し、負の数と数でない値を 0 と数える', () => {
    expect(pollTotal([30, 50, 20])).toBe(100);
    expect(pollTotal([3, -2, Number.NaN, Number.POSITIVE_INFINITY])).toBe(3);
    expect(pollTotal([])).toBe(0);
  });

  it('U-84 pollShares は票の合計を分母にし、票が無ければ 0 を返す', () => {
    expect(pollShares([30, 50, 20])).toEqual([0.3, 0.5, 0.2]);
    expect(pollShares([0, 0])).toEqual([0, 0]);
    expect(pollShares([1, -5])).toEqual([1, 0]);
  });

  it('U-84 pollShares に人の数を渡すと、人の数を分母にする（合計は 1 を超えてよいが、1 つは 1 を超えない）', () => {
    expect(pollShares([8, 6, 2], 10)).toEqual([0.8, 0.6, 0.2]);
    expect(pollShares([12, 5], 10)).toEqual([1, 0.5]);
    expect(pollShares([3, 1], 0)).toEqual([0, 0]);
  });

  it('U-84 Poll は、問いを名前にした束にラジオを渡した順で出し、初めはどれも選ばず、結果を見せない', () => {
    const { container } = render(<Poll question={QUESTION} options={OPTIONS} />);
    const group = screen.getByRole('group', { name: QUESTION });
    const radios = within(group).getAllByRole('radio');
    expect(radios.map((node) => (node as HTMLInputElement).value)).toEqual(['a11y', 'perf', 'test']);
    expect(radios.some((node) => (node as HTMLInputElement).checked)).toBe(false);
    expect(screen.getByRole('button', { name: '投票する' })).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
    expect(container.querySelector('.g-poll-bar')).toBeNull();
    expect(container).not.toHaveTextContent('%');
    // 票の合計は出す（数だけでは、答えは寄らない）
    expect(container.querySelector('.g-poll-foot')).toHaveTextContent('100 票');
  });

  it('U-84 選ばずに送ると、理由を出して、最初の選択肢へフォーカスを移す', async () => {
    const user = userEvent.setup();
    const onVote = vi.fn();
    render(<Poll question={QUESTION} options={OPTIONS} onVote={onVote} />);
    await user.click(screen.getByRole('button', { name: '投票する' }));
    expect(onVote).not.toHaveBeenCalled();
    const group = screen.getByRole('group', { name: QUESTION });
    expect(group).toHaveAttribute('data-invalid');
    expect(group).toHaveAccessibleDescription(expect.stringContaining('選択肢を選んでください'));
    expect(screen.getByRole('radio', { name: 'アクセシビリティ' })).toHaveFocus();
    await user.click(screen.getByRole('radio', { name: 'テスト' }));
    expect(group).not.toHaveAttribute('data-invalid');
  });

  it('U-84 投票すると id を知らせ、同じ器が結果に替わって、フォーカスを受け取る', async () => {
    const user = userEvent.setup();
    const onVote = vi.fn();
    const { container } = render(<Poll question={QUESTION} options={OPTIONS} onVote={onVote} />);
    await user.click(screen.getByRole('radio', { name: 'パフォーマンス' }));
    await user.click(screen.getByRole('button', { name: '投票する' }));
    expect(onVote).toHaveBeenCalledWith(['perf']);
    const done = await waitFor(() => {
      const node = container.querySelector('.g-poll[data-state="done"]');
      expect(node).not.toBeNull();
      return node as HTMLElement;
    });
    expect(done).toHaveFocus();
    expect(done).toHaveAccessibleName(QUESTION);
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button', { name: '投票する' })).toBeNull();
    expect(results()).toHaveLength(3);
  });

  it('U-84 結果は、渡した順の一覧に、名前・票の数・割合を字で出す。帯は飾りで、長さは割合', () => {
    const { container } = render(<Poll question={QUESTION} options={OPTIONS} voted={['test']} />);
    expect(results()).toEqual(['アクセシビリティ30 票30%', 'パフォーマンス50 票50%', 'テスト あなたの投票20 票20%']);
    expect(bars(container)).toEqual(['0.3', '0.5', '0.2']);
    for (const bar of container.querySelectorAll('.g-poll-bar')) expect(bar).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.g-poll-foot')).toHaveTextContent('100 票');
  });

  it('U-84 自分が投票した選択肢は、印と言葉で示す（色だけにしない）', () => {
    const { container } = render(<Poll question={QUESTION} options={OPTIONS} voted={['perf']} />);
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((item) => item.hasAttribute('data-active'))).toEqual([false, true, false]);
    expect(items[1]?.querySelector('svg.g-poll-check')).not.toBeNull();
    expect(within(items[1] as HTMLElement).getByText('あなたの投票', { exact: false })).toHaveClass('g-sr-only');
    expect(container.querySelectorAll('.g-poll-check')).toHaveLength(1);
    expect(css).toMatch(/\.g-poll-result\[data-active\] > \.g-poll-label\s*\{[^}]*font-weight:\s*700;/);
    expect(css).toMatch(/\.g-poll-result\[data-active\] > \.g-poll-bar::before\s*\{[^}]*background:\s*var\(--g-accent\);/);
  });

  it('U-84 送れなかったら、理由を出して、選んだ選択肢を残す。もう一度送れる', async () => {
    const user = userEvent.setup();
    const onVote = vi.fn().mockReturnValueOnce({ error: '投票できませんでした。' }).mockReturnValueOnce(undefined);
    const { container } = render(<Poll question={QUESTION} options={OPTIONS} onVote={onVote} />);
    await user.click(screen.getByRole('radio', { name: 'テスト' }));
    await user.click(screen.getByRole('button', { name: '投票する' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('投票できませんでした。');
    expect(screen.getByRole('radio', { name: 'テスト' })).toBeChecked();
    expect(container.querySelector('.g-poll[data-state="done"]')).toBeNull();
    await user.click(screen.getByRole('button', { name: '投票する' }));
    await waitFor(() => expect(container.querySelector('.g-poll[data-state="done"]')).not.toBeNull());
    expect(onVote).toHaveBeenCalledTimes(2);
  });

  it('U-84 送っている間は、ボタンを処理中にして、二重に送らない', async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    const onVote = vi.fn(() => new Promise<void>((done) => (finish = done)));
    const { container } = render(<Poll question={QUESTION} options={OPTIONS} onVote={onVote} />);
    await user.click(screen.getByRole('radio', { name: 'テスト' }));
    const button = screen.getByRole('button', { name: /投票する/ });
    await user.click(button);
    expect(button).toHaveAttribute('aria-busy', 'true');
    await user.click(button);
    expect(onVote).toHaveBeenCalledTimes(1);
    finish();
    await waitFor(() => expect(container.querySelector('.g-poll[data-state="done"]')).not.toBeNull());
  });

  it('U-84 multiple では、チェックボックスでいくつでも選べて、選んだ id を渡した順で知らせる', async () => {
    const user = userEvent.setup();
    const onVote = vi.fn();
    render(<Poll question={QUESTION} options={OPTIONS} multiple onVote={onVote} />);
    expect(screen.queryByRole('radio')).toBeNull();
    await user.click(screen.getByRole('checkbox', { name: 'テスト' }));
    await user.click(screen.getByRole('checkbox', { name: 'アクセシビリティ' }));
    await user.click(screen.getByRole('button', { name: '投票する' }));
    expect(onVote).toHaveBeenCalledWith(['a11y', 'test']);
    await waitFor(() => expect(results().filter((text) => text.includes('あなたの投票'))).toHaveLength(2));
  });

  it('U-84 voters を渡すと、割合の分母を人の数にする（票の数はそのまま出す）', () => {
    const { container } = render(<Poll question={QUESTION} options={OPTIONS} multiple voted={['a11y', 'perf']} voters={50} />);
    expect(results()).toEqual(['アクセシビリティ あなたの投票30 票60%', 'パフォーマンス あなたの投票50 票100%', 'テスト20 票40%']);
    expect(bars(container)).toEqual(['0.6', '1', '0.4']);
  });

  it('U-84 closed では、投票していなくても結果だけを出し、終了したことを字で出す', () => {
    const { container } = render(<Poll question={QUESTION} options={OPTIONS} closed />);
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(results()).toEqual(['アクセシビリティ30 票30%', 'パフォーマンス50 票50%', 'テスト20 票20%']);
    expect(container.querySelector('.g-poll-foot')).toHaveTextContent('投票は終了しました');
    expect(container.querySelector('.g-poll-check')).toBeNull();
  });

  it('U-84 票が無いときは、どの選択肢も 0% にする（0 で割らない）', () => {
    const { container } = render(<Poll question={QUESTION} options={OPTIONS.map((option) => ({ ...option, votes: 0 }))} closed />);
    expect(results()).toEqual(['アクセシビリティ0 票0%', 'パフォーマンス0 票0%', 'テスト0 票0%']);
    expect(bars(container)).toEqual(['0', '0', '0']);
  });

  it('U-84 voted を渡して始めた結果は、フォーカスを奪わない。票の数が変われば、結果も変わる', () => {
    const { container, rerender } = render(<Poll question={QUESTION} options={OPTIONS} voted={['perf']} />);
    expect(container.querySelector('.g-poll')).not.toHaveFocus();
    expect(document.body).toHaveFocus();
    rerender(<Poll question={QUESTION} options={[{ id: 'a11y', label: 'アクセシビリティ', votes: 30 }, { id: 'perf', label: 'パフォーマンス', votes: 150 }, { id: 'test', label: 'テスト', votes: 20 }]} voted={['perf']} />);
    expect(results()[1]).toBe('パフォーマンス あなたの投票150 票75%');
    expect(bars(container)[1]).toBe('0.75');
  });

  it('U-84 選んだ選択肢が無くなったら、選んでいないものとして扱う（消えた id を送らない）', async () => {
    const user = userEvent.setup();
    const onVote = vi.fn();
    const { rerender } = render(<Poll question={QUESTION} options={OPTIONS} onVote={onVote} />);
    await user.click(screen.getByRole('radio', { name: 'アクセシビリティ' }));
    rerender(<Poll question={QUESTION} options={OPTIONS.slice(1)} onVote={onVote} />);
    await user.click(screen.getByRole('button', { name: '投票する' }));
    expect(onVote).not.toHaveBeenCalled();
    expect(screen.getByRole('group', { name: new RegExp(QUESTION) })).toHaveAccessibleDescription('選択肢を選んでください');
    await user.click(screen.getByRole('radio', { name: 'テスト' }));
    await user.click(screen.getByRole('button', { name: '投票する' }));
    await waitFor(() => expect(onVote).toHaveBeenCalledWith(['test']));
  });

  it('U-84 票の数が負の数や数でない値でも、0 票と出す（合計と食い違わせない）', () => {
    const odd: PollOption[] = [
      { id: 'a', label: '朝', votes: Number.NaN },
      { id: 'b', label: '夜', votes: -3 },
      { id: 'c', label: '昼', votes: 4 },
    ];
    render(<Poll question={QUESTION} options={odd} voted={['c']} />);
    expect(results()).toEqual(['朝0 票0%', '夜0 票0%', '昼 あなたの投票4 票100%']);
  });

  it('U-84 footer を、票の数の横に出す（投票の前も、結果も）', () => {
    const { rerender, container } = render(<Poll question={QUESTION} options={OPTIONS} footer="あと 2 日" />);
    expect(container.querySelector('.g-poll-foot')).toHaveTextContent('100 票あと 2 日');
    rerender(<Poll question={QUESTION} options={OPTIONS} voted={['perf']} footer="あと 2 日" />);
    expect(container.querySelector('.g-poll-foot')).toHaveTextContent('100 票あと 2 日');
  });

  it('U-84 className と data-* を、投票の前の器にも結果の器にも渡す', () => {
    const { container, rerender } = render(<Poll question={QUESTION} options={OPTIONS} className="mine" data-testid="poll" />);
    expect(screen.getByTestId('poll').tagName).toBe('FORM');
    expect(container.querySelector('.g-poll')).toHaveClass('mine');
    rerender(<Poll question={QUESTION} options={OPTIONS} voted={['perf']} className="mine" data-testid="poll" />);
    expect(screen.getByTestId('poll').tagName).toBe('DIV');
    expect(screen.getByTestId('poll')).toHaveClass('g-poll', 'mine');
  });

  it('U-84 英語では、文言と数の書き方を英語にする（1 票は単数）', async () => {
    const user = userEvent.setup();
    const options: PollOption[] = [
      { id: 'a', label: 'Accessibility', votes: 1 },
      { id: 'b', label: 'Performance', votes: 1499 },
    ];
    const { rerender, container } = render(
      <GassanProvider labels={englishLabels}>
        <Poll question="Next topic?" options={options} />
      </GassanProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Vote' }));
    expect(screen.getByRole('group', { name: 'Next topic?' })).toHaveAccessibleDescription(expect.stringContaining('Choose an option'));
    rerender(
      <GassanProvider labels={englishLabels}>
        <Poll question="Next topic?" options={options} voted={['a']} closed />
      </GassanProvider>,
    );
    expect(results()).toEqual(['Accessibility Your vote1 vote0%', 'Performance1,499 votes100%']);
    expect(container.querySelector('.g-poll-foot')).toHaveTextContent('1,500 votesVoting has closed');
  });

  it('U-84 形（字の下の帯・帯の長さ・強制カラー）を CSS が持つ', () => {
    expect(css).toMatch(/\.g-poll-result\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) auto auto;/);
    expect(css).toMatch(/\.g-poll-bar\s*\{[^}]*grid-column:\s*1 \/ -1;[^}]*background:\s*var\(--g-hover\);/);
    expect(css).toMatch(/\.g-poll-bar::before\s*\{[^}]*inline-size:\s*calc\(var\(--g-poll-share, 0\) \* 100%\);/);
    expect(css).toMatch(/\.g-poll-share\s*\{[^}]*font-variant-numeric:\s*tabular-nums;/);
    // 名前が折れても、票の数と割合は 1 行目にそろう。フォーカスの枠は、字から離す
    expect(css).toMatch(/\.g-poll-result\s*\{[^}]*align-items:\s*baseline;/);
    expect(css).toMatch(/\.g-poll-label\s*\{[^}]*align-items:\s*baseline;/);
    expect(css).toMatch(/:is\(\.g-helpful, \.g-nps, \.g-poll\)\[data-state="done"\]:focus-visible\s*\{[^}]*outline-offset:\s*6px;/);
    // 長い名前は、器の中で折る。狭い器では、名前を 1 行目いっぱいに置き、票の数と割合をその下に並べる
    expect(css).toMatch(/\.g-poll-name\s*\{[^}]*min-inline-size:\s*0;[^}]*overflow-wrap:\s*break-word;/);
    expect(css).toMatch(/\.g-poll\s*\{[^}]*container-type:\s*inline-size;/);
    expect(css).toMatch(/@container \(max-width: 22rem\) \{\s*\.g-poll-result \{ grid-template-columns: minmax\(0, 1fr\) auto; \}\s*\.g-poll-label \{ grid-column: 1 \/ -1; \}\s*\}/);
    expect(css).toMatch(/@media \(forced-colors: active\) \{\s*\.g-poll-bar \{ border: 1px solid CanvasText; \}\s*\.g-poll-bar::before \{ forced-color-adjust: none; background: CanvasText; \}\s*\.g-poll-result\[data-active\] > \.g-poll-bar::before \{ background: Highlight; \}/);
  });
});
