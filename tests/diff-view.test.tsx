/**
 * 差分の表示（U-79 DiffView・diffLines）。
 *
 * 計算（行の差分がいちばん短いこと・行の中の違い）と、表の形（行番号・印・読み上げ・省いた行・切り替え）を見る。
 * 色と折り返しは styles.css。
 */
import { readFileSync } from 'node:fs';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { DiffView, GassanProvider, diffLines, englishLabels, type DiffLine } from '../src';

const css = readFileSync('src/styles.css', 'utf8');

/** 行を「種類:内容」に。行の中の違いは [ ] で囲む。 */
const brief = (lines: readonly DiffLine[]): string[] =>
  lines.map((line) => `${line.type}:${line.spans ? line.spans.map((span) => (span.changed ? `[${span.text}]` : span.text)).join('') : line.text}`);

/** いちばん長い共通の並びの長さ（素直な表で求める。部品とは別の書き方）。 */
function longestCommon(a: readonly string[], b: readonly string[]): number {
  let previous = new Array<number>(b.length + 1).fill(0);
  for (const left of a) {
    const current = [0];
    b.forEach((right, j) => current.push(left === right ? (previous[j] ?? 0) + 1 : Math.max(previous[j + 1] ?? 0, current[j] ?? 0)));
    previous = current;
  }
  return previous[b.length] ?? 0;
}

const BEFORE = ['# 料金', '', '月額 1,200 円です。', '解約はいつでもできます。', '', '## 支払い', 'カードで払えます。', '請求は月の初めです。', '', '## 問い合わせ', 'メールで受け付けます。', '返事は 3 日以内です。'].join('\n');
const AFTER = ['# 料金', '', '月額 1,500 円です。', '解約はいつでもできます。', '', '## 支払い', 'カードで払えます。', '請求は月の初めです。', '', '## 問い合わせ', 'メールで受け付けます。', '返事は 3 日以内です。', '電話でも受け付けます。'].join('\n');

describe('差分の計算 / U-79', () => {
  it('U-79 diffLines は、変わらない行・消した行・足した行を読む順に返し、行番号を付ける（消した行が先、足した行が後）', () => {
    const lines = diffLines('a\nb\nc\nd', 'a\nx\ny\nd\ne');
    expect(lines.map((line) => [line.type, line.text, line.before, line.after])).toEqual([
      ['same', 'a', 1, 1],
      ['removed', 'b', 2, undefined],
      ['removed', 'c', 3, undefined],
      ['added', 'x', undefined, 2],
      ['added', 'y', undefined, 3],
      ['same', 'd', 4, 4],
      ['added', 'e', undefined, 5],
    ]);
  });

  it('U-79 差分は、いちばん短い（変わらない行の数が、いちばん長い共通の並びと同じ）。元の 2 つを作り直せる', () => {
    let seed = 20261226;
    const random = (): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    for (let round = 0; round < 400; round += 1) {
      const letters = 2 + Math.floor(random() * 5);
      const make = (): string[] => Array.from({ length: Math.floor(random() * 12) }, () => String.fromCharCode(97 + Math.floor(random() * letters)));
      const a = make();
      const b = make();
      const lines = diffLines(a.join('\n'), b.join('\n'));
      expect(lines.filter((line) => line.type !== 'added').map((line) => line.text)).toEqual(a);
      expect(lines.filter((line) => line.type !== 'removed').map((line) => line.text)).toEqual(b);
      expect(lines.filter((line) => line.type === 'same')).toHaveLength(longestCommon(a, b));
    }
  });

  it('U-79 末尾の改行は行を増やさず、空の文字列は 0 行。改行の種類（CRLF）は違いにしない', () => {
    expect(diffLines('a\n', 'a')).toEqual([{ type: 'same', text: 'a', before: 1, after: 1 }]);
    expect(diffLines('', '')).toEqual([]);
    expect(brief(diffLines('', 'a\nb'))).toEqual(['added:a', 'added:b']);
    expect(brief(diffLines('a\r\nb', 'a\nb'))).toEqual(['same:a', 'same:b']);
    // 空の行は、行として数える
    expect(brief(diffLines('a\n\nb', 'a\nb'))).toEqual(['same:a', 'removed:', 'same:b']);
  });

  it('U-79 消した行と足した行が組になる所は、行の中の違う語も返す（数字は桁区切りごと 1 語、漢字とかなは 1 文字ずつ）', () => {
    expect(brief(diffLines('月額 1,200 円です。', '月額 1,500 円です。'))).toEqual(['removed:月額 [1,200] 円です。', 'added:月額 [1,500] 円です。']);
    expect(brief(diffLines('The quick brown fox', 'The slow brown fox jumps'))).toEqual(['removed:The [quick] brown fox', 'added:The [slow] brown fox[ jumps]']);
    expect(brief(diffLines('return items.slice(0, limit);', 'return items.slice(0, limit).reverse();'))).toEqual([
      'removed:return items.slice(0, limit);',
      'added:return items.slice(0, limit)[.reverse()];',
    ]);
    expect(brief(diffLines('東京で開きます', '大阪で開きます'))).toEqual(['removed:[東京]で開きます', 'added:[大阪]で開きます']);
    // つなぐと、元の行になる
    for (const line of diffLines('café au lait, s’il vous plaît', 'café con leche, por favor')) {
      expect(line.spans?.map((span) => span.text).join('') ?? line.text).toBe(line.text);
    }
  });

  it('U-79 似ていない行の組は、行の中を塗らない（別の文に入れ替わっただけ）。組にならない行にも付けない', () => {
    expect(diffLines('まったく違う文です', 'completely different')).toEqual([
      { type: 'removed', text: 'まったく違う文です', before: 1 },
      { type: 'added', text: 'completely different', after: 1 },
    ]);
    const lines = diffLines('a b c\nsame', 'a b d\nextra line\nsame');
    expect(brief(lines)).toEqual(['removed:a b [c]', 'added:a b [d]', 'added:extra line', 'same:same']);
    expect(lines[2]?.spans).toBeUndefined();
  });

  it('U-79 行が多くても、違いが少なければすぐ終わる。違いが多すぎるときは、細かく比べずに全部を消して足したものにする', () => {
    const big = Array.from({ length: 5000 }, (_, index) => `line ${String(index)}`);
    const few = diffLines(big.join('\n'), big.map((line, index) => (index % 1000 === 0 ? `${line}!` : line)).join('\n'));
    expect(few.filter((line) => line.type === 'removed')).toHaveLength(5);
    expect(few.filter((line) => line.type === 'added')).toHaveLength(5);
    const reversed = diffLines(big.slice(0, 2500).join('\n'), big.slice(0, 2500).reverse().join('\n'));
    expect(reversed.filter((line) => line.type !== 'added').map((line) => line.text)).toEqual(big.slice(0, 2500));
    expect(reversed.filter((line) => line.type !== 'removed').map((line) => line.text)).toEqual(big.slice(0, 2500).reverse());
  });

  it('U-79 全部の行が書き換わった大きな差分でも、行の中の比べ方に上限があって固まらない（似ていない長い行の組が続いても）', () => {
    // 1 行 1,000 字（漢字は 1 字が 1 語）を、行ごとに違う字で埋める。上限が無いと、1 組に数十ミリ秒かかる
    const line = (seed: number): string => Array.from({ length: 1000 }, (_, index) => String.fromCodePoint(0x4e00 + ((seed * 7919 + index * 31) % 20000))).join('');
    const before = Array.from({ length: 300 }, (_, index) => line(index));
    const after = Array.from({ length: 300 }, (_, index) => line(index + 1000));
    const started = performance.now();
    const lines = diffLines(before.join('\n'), after.join('\n'));
    const took = performance.now() - started;
    expect(lines.filter((entry) => entry.type === 'removed').map((entry) => entry.text)).toEqual(before);
    expect(lines.filter((entry) => entry.type === 'added').map((entry) => entry.text)).toEqual(after);
    expect(lines.every((entry) => entry.spans === undefined)).toBe(true);
    expect(took).toBeLessThan(3000);
  });

  it('U-79 行の中を比べる語の数にも上限がある。上限の中の組には行の中の違いを付け、先の組は行ごと変わったものとして返す', () => {
    // 1 行 1,000 字で、1 字だけ違う組が 400。1 組で 2,000 語を使うので、行の中を比べるのは初めの 100 組
    const base = Array.from({ length: 999 }, (_, index) => String.fromCodePoint(0x4e00 + index)).join('');
    const before = Array.from({ length: 400 }, (_, index) => `${String.fromCodePoint(0x3041 + (index % 80))}${base}`);
    const after = before.map((text) => `${text.slice(0, 500)}変${text.slice(501)}`);
    const lines = diffLines(before.join('\n'), after.join('\n'));
    const removed = lines.filter((entry) => entry.type === 'removed');
    expect(removed).toHaveLength(400);
    expect(removed.filter((entry) => entry.spans !== undefined)).toHaveLength(100);
    expect(removed[0]?.spans?.filter((span) => span.changed).map((span) => span.text)).toEqual([before[0]?.charAt(500)]);
    expect(removed[399]?.spans).toBeUndefined();
    expect(removed.map((entry) => entry.text)).toEqual(before);
  });
});

describe('差分の表示 / U-79', () => {
  it('U-79 DiffView は、名前のあるまとまりで、足した行と消した行の数を伝え、行番号・印・内容の表を出す', () => {
    render(<DiffView before={BEFORE} after={AFTER} label="料金のページの変更" data-testid="diff" />);
    const group = screen.getByRole('group', { name: '料金のページの変更' });
    expect(group).toHaveClass('g-diff');
    expect(group.querySelector('.g-diff-summary')).toHaveTextContent('2 行を追加、1 行を削除');
    const table = within(group).getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['変更前の行', '変更後の行', '変更', '内容']);
    // 列の見出しは、見せずに読み上げる
    expect(table.querySelector('thead')).toHaveClass('g-sr-only');
    const removed = table.querySelector('tr[data-kind="removed"]') as HTMLElement;
    expect([...removed.querySelectorAll('td')].map((cell) => cell.textContent)).toEqual(['3', '', '−削除', '月額 1,200 円です。']);
    const added = table.querySelector('tr[data-kind="added"]') as HTMLElement;
    expect([...added.querySelectorAll('td')].map((cell) => cell.textContent)).toEqual(['', '3', '+追加', '月額 1,500 円です。']);
    const same = table.querySelector('tr[data-kind="same"]') as HTMLElement;
    expect([...same.querySelectorAll('td')].map((cell) => cell.textContent)).toEqual(['1', '1', '', '# 料金']);
  });

  it('U-79 印（+ / −）は読み上げず、言葉（追加・削除）で伝える。行の中の違いは、ins と del で包む', () => {
    render(<DiffView before={BEFORE} after={AFTER} label="料金のページの変更" />);
    const removed = document.querySelector('tr[data-kind="removed"]') as HTMLElement;
    const sign = removed.querySelector('.g-diff-sign') as HTMLElement;
    expect(sign.querySelector('[aria-hidden="true"]')).toHaveTextContent('−');
    expect(sign.querySelector('.g-sr-only')).toHaveTextContent('削除');
    expect(removed.querySelector('.g-diff-text')?.innerHTML).toBe('月額 <del class="g-diff-mark">1,200</del> 円です。');
    const added = document.querySelector('tr[data-kind="added"]') as HTMLElement;
    expect(added.querySelector('.g-diff-sign [aria-hidden="true"]')).toHaveTextContent('+');
    expect(added.querySelector('.g-diff-text')?.innerHTML).toBe('月額 <ins class="g-diff-mark">1,500</ins> 円です。');
    // 組にならない行は、行の全部を包む
    const last = [...document.querySelectorAll('tr[data-kind="added"]')].at(-1) as HTMLElement;
    expect(last.querySelector('.g-diff-text')?.innerHTML).toBe('<ins>電話でも受け付けます。</ins>');
  });

  it('U-79 変わった所から離れた行は省き、行数だけを出す（既定は前後 3 行）。context で変えられる', () => {
    const { rerender } = render(<DiffView before={BEFORE} after={AFTER} label="料金のページの変更" />);
    const texts = (): string[] => [...document.querySelectorAll('tbody tr')].map((row) => (row.classList.contains('g-diff-gap') ? `(${row.textContent ?? ''})` : (row.querySelector('.g-diff-text')?.textContent ?? '')));
    // 1〜2 行目・3 行目の違い・4〜6 行目、7〜9 行目は省き、10〜12 行目と足した行
    expect(texts()).toEqual(['# 料金', '', '月額 1,200 円です。', '月額 1,500 円です。', '解約はいつでもできます。', '', '## 支払い', '(変わらない 3 行)', '## 問い合わせ', 'メールで受け付けます。', '返事は 3 日以内です。', '電話でも受け付けます。']);
    const gap = document.querySelector('tr.g-diff-gap > td') as HTMLElement;
    expect(gap).toHaveAttribute('colspan', '4');
    rerender(<DiffView before={BEFORE} after={AFTER} label="料金のページの変更" context={0} />);
    expect(texts()).toEqual(['(変わらない 2 行)', '月額 1,200 円です。', '月額 1,500 円です。', '(変わらない 9 行)', '電話でも受け付けます。']);
    rerender(<DiffView before={BEFORE} after={AFTER} label="料金のページの変更" context={Infinity} />);
    expect(document.querySelectorAll('tr.g-diff-gap')).toHaveLength(0);
    expect(document.querySelectorAll('tbody tr')).toHaveLength(14);
  });

  it('U-79 省いた行があるときだけ、全部の行を出すボタンを置く。押すと字が替わり、フォーカスは残る', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<DiffView before={BEFORE} after={AFTER} label="料金のページの変更" />);
    const button = screen.getByRole('button', { name: '変わらない行も表示' });
    await user.click(button);
    expect(document.querySelectorAll('tr.g-diff-gap')).toHaveLength(0);
    expect(document.querySelectorAll('tbody tr')).toHaveLength(14);
    expect(button).toHaveAccessibleName('変わった所だけ表示');
    expect(button).toHaveFocus();
    await user.click(button);
    expect(document.querySelectorAll('tr.g-diff-gap')).toHaveLength(1);
    expect(button).toHaveAccessibleName('変わらない行も表示');
    // はじめから全部を出すときは、ボタンは要らない
    rerender(<DiffView before={BEFORE} after={AFTER} label="料金のページの変更" context={Infinity} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('U-79 違いが無ければ、そう伝えて、表もボタンも出さない', () => {
    render(<DiffView before={BEFORE} after={`${BEFORE}\n`} label="料金のページの変更" />);
    expect(screen.getByRole('group', { name: '料金のページの変更' }).querySelector('.g-diff-summary')).toHaveTextContent('違いはありません');
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('U-79 文言は、言語の設定に従う（英語は、1 行と複数行で言い方を変える）', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <DiffView before={'a\nb\nc\nd\ne\nf'} after={'a\nb\nc\nd\ne\nF\ng'} label="Changes to the plan" context={1} />
      </GassanProvider>,
    );
    expect(document.querySelector('.g-diff-summary')).toHaveTextContent('2 lines added, 1 removed');
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Old line', 'New line', 'Change', 'Content']);
    expect(document.querySelector('tr.g-diff-gap')).toHaveTextContent('4 unchanged lines');
    expect(screen.getByRole('button', { name: 'Show unchanged lines' })).toBeInTheDocument();
    expect(document.querySelector('tr[data-kind="removed"] .g-sr-only')).toHaveTextContent('Removed');
    expect(englishLabels.diffSummary(1, 0)).toBe('1 line added, 0 removed');
    expect(englishLabels.diffSkipped(1)).toBe('1 unchanged line');
  });

  it('U-79 data-* と className を渡せる', () => {
    render(<DiffView before="a" after="b" label="変更" className="mine" data-testid="diff" />);
    expect(screen.getByTestId('diff')).toHaveClass('g-diff', 'mine');
  });

  it('U-79 足した行と消した行は地の色でも分け、行の中の違いは濃くする。内容は折り返し、行番号と印は選んで写さない', () => {
    expect(css).toMatch(/\.g-diff-table tr\[data-kind="added"\] \{ background: color-mix\(in srgb, var\(--g-success\) 12%, var\(--g-surface\)\); \}/);
    expect(css).toMatch(/\.g-diff-table tr\[data-kind="removed"\] \{ background: color-mix\(in srgb, var\(--g-danger\) 10%, var\(--g-surface\)\); \}/);
    expect(css).toMatch(/ins\.g-diff-mark \{ background: color-mix\(in srgb, var\(--g-success\) 32%, var\(--g-surface\)\); \}/);
    expect(css).toMatch(/del\.g-diff-mark \{ background: color-mix\(in srgb, var\(--g-danger\) 28%, var\(--g-surface\)\); \}/);
    expect(css).toMatch(/\.g-diff-text \{ white-space: pre-wrap; overflow-wrap: anywhere; \}/);
    expect(css).toMatch(/:is\(\.g-diff-num, \.g-diff-sign\) \{[^}]*user-select: none;/);
    // 既定の下線と取り消し線は外す（地の色と印で示す）
    expect(css).toMatch(/\.g-diff-text :is\(ins, del\) \{ text-decoration: none; \}/);
    // 色の付いた行の行番号は、本文の色
    expect(css).toMatch(/\.g-diff-table tr:is\(\[data-kind="added"\], \[data-kind="removed"\]\) > \.g-diff-num \{ color: var\(--g-fg\); \}/);
  });

  it('U-79 強制カラーでは地の色が消えるので、行の中の違いを下線と取り消し線で示す', () => {
    const start = css.indexOf('9.69 diff view');
    const section = css.slice(start, css.indexOf('10. charts', start));
    expect(section).toMatch(/@media \(forced-colors: active\) \{[^@]*ins\.g-diff-mark \{ text-decoration: underline; \}[^@]*del\.g-diff-mark \{ text-decoration: line-through; \}/);
  });
});
