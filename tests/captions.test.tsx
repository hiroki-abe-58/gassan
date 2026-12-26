/**
 * 字幕の編集（U-73）と、字幕のファイルの読み書き（parseCaptions・formatCaptions）。
 *
 * 見た目（行の格子・狭い器での段・いま出ている行の枠）と、本物のキーでの動きは、ヘッドレス Chrome で確かめる。
 * ここでは、役割・名前・知らせる値・フォーカスの行き先・ファイルの中身を確かめる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CaptionEditor, GassanProvider, englishLabels, formatCaptions, parseCaptions, type CaptionChange, type CaptionCue, type CaptionEditorProps } from '../src';
import { parseClock } from '../src/internal/media';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const forced = css.slice(css.indexOf('@media (forced-colors: active)'));

const CUES: CaptionCue[] = [
  { id: 'c1', start: 0, end: 2.5, text: 'こんにちは' },
  { id: 'c2', start: 3, end: 5, text: '今日は字幕の話です' },
  { id: 'c3', start: 6, end: 8, text: 'おしまい' },
];

/** 知らせを受けて、cues を入れ替える（利用側の役）。 */
function Desk({ initial = CUES, onChange, ...rest }: { initial?: readonly CaptionCue[]; onChange?: (next: CaptionCue[], change: CaptionChange) => void } & Partial<CaptionEditorProps>): ReactNode {
  const [cues, setCues] = useState(initial);
  return (
    <CaptionEditor
      label="字幕"
      {...rest}
      cues={cues}
      onCuesChange={(next, change) => {
        onChange?.(next, change);
        setCues(next);
      }}
    />
  );
}

const row = (index: number): HTMLElement => screen.getByRole('group', { name: `字幕 ${String(index)}` });
const field = (index: number, name: string): HTMLInputElement => within(row(index)).getByRole('textbox', { name });
/** 時間の欄に打って、フォーカスを外す。 */
const type = (input: HTMLElement, text: string): void => {
  fireEvent.change(input, { target: { value: text } });
  fireEvent.blur(input);
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('時間の表記の読み取り / U-73', () => {
  it('U-73 parseClock は、秒・分:秒・時:分:秒と、コンマの小数を読み、読めないものは null を返す', () => {
    expect(parseClock('83.4')).toBe(83.4);
    expect(parseClock('1:23.4')).toBe(83.4);
    expect(parseClock(' 0:01:23.4 ')).toBe(83.4);
    expect(parseClock('00:01:23,400')).toBe(83.4);
    expect(parseClock('1:00:00')).toBe(3600);
    expect(parseClock('90')).toBe(90);
    for (const text of ['', 'abc', '1:60', '1:75.5', '1:60:00', '-3', '1:2:3:4', '1:', '1.2.3']) expect(parseClock(text), text).toBeNull();
  });
});

describe('字幕のファイル / U-73', () => {
  it('U-73 parseCaptions は、WebVTT の見出しと注釈を飛ばし、時間の後ろの設定を捨て、複数行の文とタグを残す', () => {
    const vtt = ['\uFEFFWEBVTT - 見本', '', 'NOTE ここは注釈', '', 'intro', '00:00:01.000 --> 00:00:03.500 position:10% align:start', '<v 司会>こんにちは', '2 行目', '', '00:05.250 --> 00:07.000', '短い形の時間'].join('\r\n');
    expect(parseCaptions(vtt)).toEqual([
      { id: 'c1', start: 1, end: 3.5, text: '<v 司会>こんにちは\n2 行目' },
      { id: 'c2', start: 5.25, end: 7, text: '短い形の時間' },
    ]);
  });

  it('U-73 parseCaptions は、SRT（番号の行・コンマの小数）も読み、時間を読めない塊は飛ばす', () => {
    const srt = '1\n00:00:01,000 --> 00:00:02,500\n一行目\n\n\n2\nxx --> yy\n壊れた塊\n\n3\n01:00:00,000 --> 01:00:01,000\n一時間後\n';
    expect(parseCaptions(srt)).toEqual([
      { id: 'c1', start: 1, end: 2.5, text: '一行目' },
      { id: 'c2', start: 3600, end: 3601, text: '一時間後' },
    ]);
    expect(parseCaptions('')).toEqual([]);
  });

  it('U-73 formatCaptions は、既定で WebVTT を書く。開始の順に並べ、空の行を捨て、文の中の空行と「-->」を直す', () => {
    const cues: CaptionCue[] = [
      { id: 'b', start: 3661.5, end: 3663, text: '後の行' },
      { id: 'a', start: 1, end: 2.25, text: '前の行\n\n続き --> ここ' },
      { id: 'empty', start: 4, end: 5, text: '  \n ' },
    ];
    expect(formatCaptions(cues)).toBe('WEBVTT\n\n00:00:01.000 --> 00:00:02.250\n前の行\n続き --&gt; ここ\n\n01:01:01.500 --> 01:01:03.000\n後の行\n');
    // 渡した並びは変えない
    expect(cues.map((cue) => cue.id)).toEqual(['b', 'a', 'empty']);
    expect(formatCaptions([])).toBe('WEBVTT\n');
  });

  it('U-73 formatCaptions は、SRT では番号を振り、小数をコンマで書く。書いたものは、読み戻せる', () => {
    const srt = formatCaptions(CUES, 'srt');
    expect(srt).toBe('1\n00:00:00,000 --> 00:00:02,500\nこんにちは\n\n2\n00:00:03,000 --> 00:00:05,000\n今日は字幕の話です\n\n3\n00:00:06,000 --> 00:00:08,000\nおしまい\n');
    expect(parseCaptions(srt)).toEqual(CUES);
    expect(parseCaptions(formatCaptions(CUES))).toEqual(CUES);
  });
});

describe('字幕の編集 / U-73', () => {
  it('U-73 名前のあるまとまりの中に、行ごとの名前のあるまとまりを並べ、欄を「開始 → 終了 → 本文 → 削除」の順に置く', () => {
    render(<Desk />);
    const editor = screen.getByRole('group', { name: '字幕' });
    expect(editor).toHaveClass('g-captions');
    expect(within(editor).getAllByRole('listitem')).toHaveLength(3);
    const order = [...row(2).querySelectorAll('input, textarea, button')].map((element) => (element as HTMLInputElement).labels?.[0]?.textContent ?? element.textContent);
    expect(order).toEqual(['開始', '終了', '本文', '削除']);
    expect(field(2, '開始')).toHaveValue('0:03.0');
    expect(field(2, '終了')).toHaveValue('0:05.0');
    expect(field(2, '本文')).toHaveValue('今日は字幕の話です');
    // 目に見える番号は飾り（名前はまとまりが持つ）
    expect(row(2).querySelector('.g-caption-index')).toHaveAttribute('aria-hidden', 'true');
    expect(within(editor).getByRole('button', { name: '字幕を足す' })).toBeInTheDocument();
  });

  it('U-73 時間は、フォーカスを外すか Enter で読み取り、変えた後の並びと、何を変えたかを知らせる', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} />);
    type(field(2, '開始'), '3.5');
    expect(onChange).toHaveBeenLastCalledWith([CUES[0], { ...CUES[1], start: 3.5 }, CUES[2]], { id: 'c2', kind: 'start' });
    expect(field(2, '開始')).toHaveValue('0:03.5');
    fireEvent.change(field(2, '終了'), { target: { value: '0:00:05,750' } });
    // 打っている間は、知らせない
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(field(2, '終了'), { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(expect.anything(), { id: 'c2', kind: 'end' });
    expect((onChange.mock.lastCall?.[0] as CaptionCue[])[1]?.end).toBe(5.75);
    // 表記は刻み（0.1）の桁まで。値は、そのまま持っている
    expect(field(2, '終了')).toHaveValue('0:05.7');
  });

  it('U-73 読めない時間は、打っている間は誤りの印を付け、フォーカスを外すと元に戻す。同じ値なら知らせない', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} />);
    const start = field(1, '開始');
    fireEvent.change(start, { target: { value: 'abc' } });
    expect(start).toHaveAttribute('aria-invalid', 'true');
    fireEvent.blur(start);
    expect(start).toHaveValue('0:00.0');
    expect(start).not.toHaveAttribute('aria-invalid');
    type(field(1, '終了'), '2.5');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('U-73 時間の欄の ↑↓ は、刻み 1 つぶん動かす。0 より前と、長さの外へは出ない', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} duration={8} />);
    fireEvent.keyDown(field(1, '終了'), { key: 'ArrowUp' });
    expect(field(1, '終了')).toHaveValue('0:02.6');
    fireEvent.keyDown(field(1, '終了'), { key: 'ArrowDown' });
    fireEvent.keyDown(field(1, '終了'), { key: 'ArrowDown' });
    expect(field(1, '終了')).toHaveValue('0:02.4');
    onChange.mockClear();
    fireEvent.keyDown(field(1, '開始'), { key: 'ArrowDown' });
    fireEvent.keyDown(field(3, '終了'), { key: 'ArrowUp' });
    expect(onChange).not.toHaveBeenCalled();
    type(field(3, '終了'), '99');
    expect(field(3, '終了')).toHaveValue('0:08.0');
    expect(field(3, '終了')).not.toHaveAttribute('aria-invalid');
  });

  it('U-73 本文は、打つたびに知らせる', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} />);
    fireEvent.change(field(1, '本文'), { target: { value: 'こんにちは。\n皆さん' } });
    expect(onChange).toHaveBeenLastCalledWith([{ ...CUES[0], text: 'こんにちは。\n皆さん' }, CUES[1], CUES[2]], { id: 'c1', kind: 'text' });
    expect(field(1, '本文')).toHaveValue('こんにちは。\n皆さん');
  });

  it('U-73 終了が開始より後でない行は、時間の欄に誤りの印を付け、行の下の知らせを説明にする', () => {
    render(<Desk initial={[{ id: 'c1', start: 4, end: 4, text: '長さが無い' }]} />);
    const note = within(row(1)).getByText('終了は、開始より後にしてください');
    expect(note).toHaveClass('g-error');
    for (const name of ['開始', '終了']) {
      expect(field(1, name)).toHaveAttribute('aria-invalid', 'true');
      expect(field(1, name)).toHaveAttribute('aria-describedby', note.id);
    }
    // 直すと、消える
    type(field(1, '終了'), '5');
    expect(within(row(1)).queryByText('終了は、開始より後にしてください')).toBeNull();
    expect(field(1, '開始')).not.toHaveAttribute('aria-invalid');
    expect(field(1, '開始')).not.toHaveAttribute('aria-describedby');
  });

  it('U-73 前の行に重なる行には、知らせを出す（誤りにはしない）。部品は、値を直さない', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} />);
    type(field(2, '開始'), '2');
    const note = within(row(2)).getByText('前の字幕と重なっています');
    expect(note).toHaveClass('g-help');
    expect(field(2, '開始')).toHaveAttribute('aria-describedby', note.id);
    expect(field(2, '開始')).not.toHaveAttribute('aria-invalid');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(within(row(1)).queryByText('前の字幕と重なっています')).toBeNull();
  });

  it('U-73 「字幕を足す」は、最後の行の後ろに 2 秒の行を作り、新しい行の本文へフォーカスを移して、読み上げる', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: '字幕を足す' }));
    expect(onChange).toHaveBeenLastCalledWith([...CUES, { id: 'c4', start: 8, end: 10, text: '' }], { id: 'c4', kind: 'add' });
    expect(field(4, '本文')).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('字幕 4 を足しました');
  });

  it('U-73 再生位置を渡すと、その位置に、時間の順に合う所へ足す。id は、使っていないものを選び、時間は長さの中に収める', () => {
    const onChange = vi.fn();
    const taken: CaptionCue[] = [
      { id: 'c3', start: 0, end: 1, text: '一' },
      { id: 'c1', start: 5, end: 6, text: '二' },
    ];
    render(<Desk initial={taken} onChange={onChange} currentTime={2.3456} duration={4} />);
    fireEvent.click(screen.getByRole('button', { name: '字幕を足す' }));
    expect(onChange).toHaveBeenLastCalledWith([taken[0], { id: 'c4', start: 2.346, end: 4, text: '' }, taken[1]], { id: 'c4', kind: 'add' });
    expect(field(2, '本文')).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('字幕 2 を足しました');
  });

  it('U-73 「削除」は、行を消して、次の行（無ければ前の行、それも無ければ「足す」）の本文へフォーカスを移し、読み上げる', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} />);
    fireEvent.click(within(row(2)).getByRole('button', { name: '削除' }));
    expect(onChange).toHaveBeenLastCalledWith([CUES[0], CUES[2]], { id: 'c2', kind: 'remove' });
    expect(screen.getByRole('status')).toHaveTextContent('字幕 2 を削除しました');
    // 次の行（おしまい）が 2 行目に上がって、そこにいる
    expect(field(2, '本文')).toHaveValue('おしまい');
    expect(field(2, '本文')).toHaveFocus();
    fireEvent.click(within(row(2)).getByRole('button', { name: '削除' }));
    expect(field(1, '本文')).toHaveFocus();
    fireEvent.click(within(row(1)).getByRole('button', { name: '削除' }));
    expect(screen.getByRole('button', { name: '字幕を足す' })).toHaveFocus();
    expect(screen.getByText('字幕はまだありません')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('U-73 利用側が削除や追加を受け入れなかったら、読み上げず、後で並びが変わっても、フォーカスを動かさない', () => {
    function Stubborn(): ReactNode {
      const [cues, setCues] = useState<readonly CaptionCue[]>(CUES);
      // 本文の変更だけを受け入れる（行の数は変えさせない）
      return <CaptionEditor label="字幕" cues={cues} onCuesChange={(next, change) => (change.kind === 'text' ? setCues(next) : undefined)} />;
    }
    render(<Stubborn />);
    fireEvent.click(within(row(1)).getByRole('button', { name: '削除' }));
    fireEvent.click(screen.getByRole('button', { name: '字幕を足す' }));
    expect(screen.getAllByRole('group', { name: /^字幕 \d+$/ })).toHaveLength(3);
    expect(screen.getByRole('status')).toHaveTextContent('');
    const third = field(3, '本文');
    third.focus();
    fireEvent.change(third, { target: { value: 'おしまい。' } });
    expect(field(3, '本文')).toHaveValue('おしまい。');
    expect(field(3, '本文')).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('U-73 同じ文の知らせが続いても、読み上げの節を作り直して、変化として伝える（先頭の行を続けて消す）', () => {
    render(<Desk />);
    fireEvent.click(within(row(1)).getByRole('button', { name: '削除' }));
    const first = screen.getByRole('status').firstElementChild;
    expect(first).toHaveTextContent('字幕 1 を削除しました');
    fireEvent.click(within(row(1)).getByRole('button', { name: '削除' }));
    const second = screen.getByRole('status').firstElementChild;
    expect(second).toHaveTextContent('字幕 1 を削除しました');
    expect(second).not.toBe(first);
  });

  it('U-73 再生位置が終わりにあっても、長さ 0 の行は作らない（終わりの手前に 2 秒の行を置く）', () => {
    const onChange = vi.fn();
    render(<Desk onChange={onChange} currentTime={10} duration={10} />);
    fireEvent.click(screen.getByRole('button', { name: '字幕を足す' }));
    expect(onChange).toHaveBeenLastCalledWith([...CUES, { id: 'c4', start: 8, end: 10, text: '' }], { id: 'c4', kind: 'add' });
    expect(within(row(4)).queryByText(/終了は/)).toBeNull();
  });

  it('U-73 「-->」を含む文は、WebVTT に書いて読み戻すと、元の文に戻る', () => {
    const cues: CaptionCue[] = [{ id: 'c1', start: 1, end: 2, text: 'a --> b' }];
    expect(parseCaptions(formatCaptions(cues))).toEqual(cues);
  });

  it('U-73 再生位置を渡すと、その時間に出ている行に印を付ける（終了の時間ちょうどは、もう出ていない）', () => {
    const { rerender } = render(<CaptionEditor label="字幕" cues={CUES} onCuesChange={() => undefined} currentTime={3} />);
    expect(row(2)).toHaveAttribute('aria-current', 'true');
    expect(row(1)).not.toHaveAttribute('aria-current');
    rerender(<CaptionEditor label="字幕" cues={CUES} onCuesChange={() => undefined} currentTime={5} />);
    expect(screen.getAllByRole('group').filter((group) => group.hasAttribute('aria-current'))).toHaveLength(0);
    rerender(<CaptionEditor label="字幕" cues={CUES} onCuesChange={() => undefined} />);
    expect(row(1)).not.toHaveAttribute('aria-current');
  });

  it('U-73 onSeek を渡すと、行に「ここへ移動」が出て、行の開始の時間を知らせる。渡さなければ出ない', () => {
    const onSeek = vi.fn();
    const { rerender } = render(<CaptionEditor label="字幕" cues={CUES} onCuesChange={() => undefined} onSeek={onSeek} />);
    fireEvent.click(within(row(3)).getByRole('button', { name: 'ここへ移動' }));
    expect(onSeek).toHaveBeenCalledWith(6);
    rerender(<CaptionEditor label="字幕" cues={CUES} onCuesChange={() => undefined} />);
    expect(screen.queryByRole('button', { name: 'ここへ移動' })).toBeNull();
  });

  it('U-73 刻みで小数の桁が決まり、1 時間を越えると「時:分:秒」で見せる', () => {
    const long: CaptionCue[] = [{ id: 'c1', start: 3723.456, end: 3725, text: '長い動画' }];
    const { rerender } = render(<CaptionEditor label="字幕" cues={long} onCuesChange={() => undefined} step={0.001} />);
    expect(field(1, '開始')).toHaveValue('1:02:03.456');
    rerender(<CaptionEditor label="字幕" cues={long} onCuesChange={() => undefined} step={1} />);
    expect(field(1, '開始')).toHaveValue('1:02:03');
    // 行が短くても、全体の長さが 1 時間を越えていれば、時から見せる
    rerender(<CaptionEditor label="字幕" cues={CUES} onCuesChange={() => undefined} duration={4000} />);
    expect(field(1, '終了')).toHaveValue('0:00:02.5');
  });

  it('U-73 行の id の重複は、開発時に知らせる。data-* と className を渡せる', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const twice: CaptionCue[] = [
      { id: 'same', start: 0, end: 1, text: '一' },
      { id: 'same', start: 1, end: 2, text: '二' },
    ];
    render(<CaptionEditor label="重複" cues={twice} onCuesChange={() => undefined} data-testid="captions" className="mine" />);
    expect(warn.mock.calls.some(([message]) => String(message).includes('CaptionEditor') && String(message).includes('same'))).toBe(true);
    expect(screen.getByTestId('captions')).toHaveClass('g-captions', 'mine');
  });

  it('U-73 字幕の編集の文言は、英語にできる', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Desk label="Captions" initial={[{ id: 'c1', start: 2, end: 1, text: 'Hello' }]} onSeek={() => undefined} />
      </GassanProvider>,
    );
    const first = screen.getByRole('group', { name: 'Caption 1' });
    for (const name of ['Start', 'End', 'Text']) expect(within(first).getByRole('textbox', { name })).toBeInTheDocument();
    for (const name of ['Go to', 'Delete']) expect(within(first).getByRole('button', { name })).toBeInTheDocument();
    expect(within(first).getByText('The end must be after the start')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add caption' }));
    expect(screen.getByRole('status')).toHaveTextContent('Added caption 2');
    expect(englishLabels.captionRemoved(3)).toBe('Deleted caption 3');
    expect(englishLabels.captionOverlap).toBe('Overlaps the previous caption');
    expect(englishLabels.captionEmpty).toBe('No captions yet');
  });

  it('U-73 行は格子で、狭い器では本文とボタンを下の段に置く。いま出ている行は、地と枠の色を変え、番号を太くする', () => {
    expect(css).toMatch(/\.g-captions \{[^}]*container-type: inline-size;/);
    expect(css).toMatch(/\.g-caption \{[^}]*grid-template-columns: 1\.5rem 7\.5rem 7\.5rem minmax\(0, 1fr\) auto;/);
    expect(css).toMatch(/@container \(max-width: 36rem\) \{\s*\.g-caption \{ grid-template-columns: 1\.5rem minmax\(0, 1fr\) minmax\(0, 1fr\); \}\s*\.g-caption-body,\s*\.g-caption-actions \{ grid-column: 2 \/ -1; \}/);
    // 色だけに頼らない（番号が太くなる）。太い横の線は使わない
    expect(css).toMatch(/\.g-caption\[aria-current="true"\] \{ border-color: var\(--g-accent\); background: color-mix\(in srgb, var\(--g-accent\) 9%, var\(--g-surface\)\); \}/);
    expect(css).toMatch(/\.g-caption\[aria-current="true"\] > \.g-caption-index \{ color: var\(--g-fg\); font-weight: 650; \}/);
    expect(forced).toMatch(/\.g-caption\[aria-current="true"\] \{ border-color: Highlight; \}/);
    expect(css).toMatch(/\.g-caption-body \.g-textarea > \.g-bare \{ min-block-size: 4rem; \}/);
  });
});
