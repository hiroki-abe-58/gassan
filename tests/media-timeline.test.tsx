/**
 * 複数トラックのタイムライン（U-70）と、置き場所の計算。
 *
 * 見た目（クリップの位置・摘みの線・目盛り）と、本物のポインタでの引き方は、ヘッドレス Chrome で確かめる。
 * ここでは、役割・名前・読み上げる値・知らせる値と、置き場所の計算を確かめる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GassanProvider, MediaTimeline, englishLabels, type MediaClipChange, type MediaClipRemove, type MediaMarker, type MediaMarkerChange, type MediaTimelineProps, type MediaTrack } from '../src';
import { slicePeaks } from '../src/internal/peaks';
import { placeSpan, tickStep, trimBounds } from '../src/internal/timeline';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const TRACKS: MediaTrack[] = [
  {
    id: 'video',
    title: '映像',
    clips: [
      { id: 'b', title: 'インタビュー', start: 5, duration: 6 },
      { id: 'a', title: 'オープニング', start: 0, duration: 4 },
    ],
  },
  { id: 'voice', title: 'ナレーション', clips: [{ id: 'c', title: 'ナレーション 1', start: 2, duration: 3 }] },
  { id: 'music', title: '音楽', locked: true, clips: [{ id: 'd', title: 'BGM', start: 0, duration: 20 }] },
];

/** 知らせを受けて、tracks を作り直す（利用側の役）。 */
function apply(tracks: readonly MediaTrack[], change: MediaClipChange): MediaTrack[] {
  const moved = { ...change.clip, start: change.start, duration: change.duration };
  return tracks.map((track) => {
    const rest = track.clips.filter((clip) => clip.id !== change.clip.id);
    return { ...track, clips: track.id === change.trackId ? [...rest, moved] : rest };
  });
}

function Editor({ onChange, tracks: initial = TRACKS, ...props }: Partial<MediaTimelineProps> & { onChange?: (change: MediaClipChange) => void }): ReactNode {
  const [tracks, setTracks] = useState<readonly MediaTrack[]>(initial);
  return (
    <MediaTimeline
      label="紹介の動画"
      duration={20}
      tracks={tracks}
      onSelect={() => undefined}
      onClipChange={(change) => {
        onChange?.(change);
        setTracks((current) => apply(current, change));
      }}
      {...props}
    />
  );
}

const clip = (name: RegExp): HTMLElement => screen.getByRole('button', { name });
const lane = (name: string): HTMLElement => screen.getByRole('list', { name });
const stage = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>('.g-media-timeline-stage');
  if (!element) throw new Error('stage not found');
  return element;
};
const status = (): string => screen.getByRole('status').textContent;

// 面は左の端が x = 100、1 秒が 40px（既定の拡大率）。目盛りの帯が 28px、トラックは 48px ずつ
const xOf = (time: number): number => 100 + time * 40;
const yOf = (track: number): number => 28 + track * 48 + 24;

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const box = (left: number, top: number, width: number, height: number): DOMRect => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) });
    if (this.classList.contains('g-media-timeline-stage')) return box(100, 0, 800, 172);
    if (this.classList.contains('g-media-timeline-lane')) {
      const index = [...(this.parentElement?.querySelectorAll('.g-media-timeline-lane') ?? [])].indexOf(this);
      return box(100, 28 + index * 48, 800, 48);
    }
    return box(0, 0, 0, 0);
  });
});

afterEach(async () => {
  // 引いた後の click を飲むリスナーは、次のタスクで外れる。次のテストの最初の click を飲ませない
  await new Promise((resolve) => setTimeout(resolve, 0));
  vi.restoreAllMocks();
});

/** 掴んで、4px より大きく動かしてから、行き先まで引く（合図は window へ届く）。 */
const dragTo = (element: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }): void => {
  fireEvent.pointerDown(element, { pointerId: 1, button: 0, clientX: from.x, clientY: from.y });
  fireEvent.pointerMove(document.body, { pointerId: 1, clientX: from.x + 6, clientY: from.y });
  fireEvent.pointerMove(document.body, { pointerId: 1, clientX: to.x, clientY: to.y });
};
const drop = (to: { x: number; y: number }): boolean => fireEvent.pointerUp(document.body, { pointerId: 1, clientX: to.x, clientY: to.y });

describe('タイムラインの置き場所の計算（U-70）', () => {
  const others = [
    { start: 5, duration: 6 },
    { start: 14, duration: 2 },
  ];

  it('U-70 placeSpan は、空いていればそのまま、重なれば、いちばん近い空きへ寄せる', () => {
    expect(placeSpan(others, 2, 1, 20)).toBe(1);
    expect(placeSpan(others, 2, 11.5, 20)).toBe(11.5);
    // 4〜6 は 5〜11 と重なる。前の空き（3 まで）の方が近い
    expect(placeSpan(others, 2, 4, 20)).toBe(3);
    // 9〜11 も重なる。後ろの空き（11 から）の方が近い
    expect(placeSpan(others, 2, 9, 20)).toBe(11);
    // 全体の外へは置かない
    expect(placeSpan(others, 2, -3, 20)).toBe(0);
    expect(placeSpan(others, 2, 30, 20)).toBe(18);
    // 入らない隙間（11〜14 に 4 秒）は飛ばす
    expect(placeSpan(others, 4, 12, 20)).toBe(16);
    expect(placeSpan([], 4, 12, 20)).toBe(12);
  });

  it('U-70 placeSpan は、向きを渡すと隣を飛び越え、置ける所が無ければ null を返す', () => {
    // 3〜5 に居て、右へ 0.1。前の空きには戻らず、隣（5〜11）の後ろへ
    expect(placeSpan(others, 2, 3.1, 20, 1)).toBe(11);
    expect(placeSpan(others, 2, 10.9, 20, -1)).toBe(3);
    // 端では、その向きに置ける所が無い
    expect(placeSpan(others, 2, 18.1, 20, 1)).toBeNull();
    expect(placeSpan(others, 2, -0.1, 20, -1)).toBeNull();
    // どこにも入らない
    expect(placeSpan(others, 6, 0, 20)).toBeNull();
    // 足し重ねた小数の誤差で、隣に「重なった」ことにしない
    expect(placeSpan([{ start: 0.1 + 0.2, duration: 1 }], 0.3, 0, 20)).toBe(0);
  });

  it('U-70 trimBounds は、前のクリップの終わりと、次のクリップの始めで止める', () => {
    expect(trimBounds(others, { start: 11.5, duration: 1 }, 20)).toEqual({ min: 11, max: 14 });
    expect(trimBounds(others, { start: 1, duration: 2 }, 20)).toEqual({ min: 0, max: 5 });
    expect(trimBounds(others, { start: 17, duration: 1 }, 20)).toEqual({ min: 16, max: 20 });
    // 隣とぴったり接していても、止まる所は隣の端
    expect(trimBounds(others, { start: 11, duration: 3 }, 20)).toEqual({ min: 11, max: 14 });
  });

  it('U-70 tickStep は、数字が重ならない間を選び、数が多すぎるときは間を広げる', () => {
    expect(tickStep(40, 20)).toBe(2);
    expect(tickStep(80, 20)).toBe(1);
    expect(tickStep(320, 20)).toBe(0.5);
    expect(tickStep(5, 20)).toBe(15);
    // 2 時間を 320px/秒: 0.5 秒おきでは 14,400 個になる。400 個に収まる間（30 秒）まで広げる
    expect(tickStep(320, 7200)).toBe(30);
    // 候補に無いほど長いときは、時間の単位で広げる
    expect(tickStep(5, 3600 * 1000)).toBe(3600 * 3);
  });
});

describe('MediaTimeline（U-70）', () => {
  it('U-70 名前のあるまとまりで、トラックごとの一覧に、クリップを時間の順に並べる（位置と幅は、全体に対する割合）', () => {
    render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} onSelect={() => undefined} />);
    const root = screen.getByRole('group', { name: '紹介の動画' });
    expect(root).toHaveClass('g-media-timeline');
    expect(screen.getAllByRole('list').map((list) => list.getAttribute('aria-label'))).toEqual(['映像', 'ナレーション', '音楽']);
    // 渡した順ではなく、時間の順
    expect(within(lane('映像')).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['オープニング、0 秒〜4 秒', 'インタビュー、5 秒〜11 秒']);
    const opening = clip(/^オープニング/);
    expect(opening.style.getPropertyValue('--g-clip-start')).toBe('0%');
    expect(opening.style.getPropertyValue('--g-clip-size')).toBe('20%');
    expect(clip(/^インタビュー/).style.getPropertyValue('--g-clip-start')).toBe('25%');
    // 面の幅は、長さ × 拡大率（既定は 1 秒 40px）。左の見出しは、目に見せるだけ
    expect(stage().style.getPropertyValue('--g-tl-width')).toBe('800px');
    const heads = root.querySelector('.g-media-timeline-heads');
    expect(heads).toHaveAttribute('aria-hidden', 'true');
    expect(heads).toHaveTextContent('映像ナレーション音楽');
    // 再生位置を渡していないので、線も時間も出さない
    expect(root.querySelector('.g-media-timeline-playhead')).not.toBeInTheDocument();
    expect(root.querySelector('.g-media-timeline-time')).not.toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  });

  it('U-70 操作を渡さなければ、クリップはボタンにせず、窓を Tab で止める', () => {
    render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} />);
    expect(within(lane('映像')).queryByRole('button')).not.toBeInTheDocument();
    // クリップは、題と時間を読める文字として持つ
    expect(within(lane('映像')).getAllByRole('listitem')[0]).toHaveTextContent('オープニング0 秒〜4 秒');
    // 中にフォーカスできる物が無いので、横に送る窓を止まり先にする
    const view = document.querySelector('.g-media-timeline-scroll');
    expect(view).toHaveAttribute('tabindex', '0');
    expect(view).toHaveAttribute('role', 'group');
    expect(view).toHaveAttribute('aria-label', '紹介の動画');
    // 分割のボタンは、受け取るときだけ
    expect(screen.queryByRole('button', { name: '再生位置で分割' })).not.toBeInTheDocument();
  });

  it('U-70 クリップは、題と時間を名前に持つボタンで、押すと選び、もう一度押すと外す', () => {
    const onSelect = vi.fn();
    render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} onSelect={onSelect} />);
    const opening = clip(/^オープニング/);
    expect(opening).toHaveAttribute('aria-pressed', 'false');
    expect(document.querySelector('.g-media-timeline-scroll')).not.toHaveAttribute('tabindex');
    fireEvent.click(opening);
    expect(onSelect).toHaveBeenLastCalledWith('a');
    expect(opening).toHaveAttribute('aria-pressed', 'true');
    // 選べるのは 1 つ
    fireEvent.click(clip(/^インタビュー/));
    expect(onSelect).toHaveBeenLastCalledWith('b');
    expect(opening).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(clip(/^インタビュー/));
    expect(onSelect).toHaveBeenLastCalledWith(null);
    expect(clip(/^インタビュー/)).toHaveAttribute('aria-pressed', 'false');
    // 動かせない（onClipChange が無い）ので、動かし方の説明も、端の摘みも無い
    fireEvent.click(opening);
    expect(opening).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  });

  it('U-70 selectedId を渡している間は、利用側が値を変えるまで変わらない', () => {
    const onSelect = vi.fn();
    const { rerender } = render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} selectedId="a" onSelect={onSelect} />);
    fireEvent.click(clip(/^インタビュー/));
    expect(onSelect).toHaveBeenCalledWith('b');
    expect(clip(/^オープニング/)).toHaveAttribute('aria-pressed', 'true');
    rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} selectedId="b" onSelect={onSelect} />);
    expect(clip(/^インタビュー/)).toHaveAttribute('aria-pressed', 'true');
    // 無い id を渡しても、落ちない
    rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} selectedId="gone" onSelect={onSelect} />);
    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
  });

  it('U-70 onSeek を渡すと、目盛りの帯が再生位置のスライダーになり、位置の線と時間を出す', () => {
    const onSeek = vi.fn();
    render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} currentTime={5} onSeek={onSeek} />);
    const seek = screen.getByRole('slider', { name: '再生位置' });
    expect(seek).toHaveClass('g-media-timeline-seek');
    expect(seek).toHaveAttribute('max', '20');
    expect(seek).toHaveAttribute('step', '0.1');
    expect(seek).toHaveValue('5');
    expect(seek).toHaveAttribute('aria-valuetext', '20 秒のうち 5 秒');
    fireEvent.change(seek, { target: { value: '7.5' } });
    expect(onSeek).toHaveBeenCalledWith(7.5);
    expect(stage().style.getPropertyValue('--g-tl-at')).toBe('25%');
    expect(document.querySelector('.g-media-timeline-playhead')).toHaveAttribute('aria-hidden', 'true');
    const time = document.querySelector('.g-media-timeline-time');
    expect(time).toHaveTextContent('0:05.0 / 0:20.0');
    expect(time).toHaveAttribute('aria-hidden', 'true');
    // 目盛りの数字は 2 秒おき（1 秒 40px では、1 秒おきだと重なる）。目に見せるだけ
    const ticks = [...document.querySelectorAll('.g-media-timeline-tick')];
    expect(ticks.map((tick) => tick.textContent)).toEqual(['0:00', '0:02', '0:04', '0:06', '0:08', '0:10', '0:12', '0:14', '0:16', '0:18', '0:20']);
    expect(ticks.every((tick) => tick.getAttribute('aria-hidden') === 'true')).toBe(true);
    // 終わりの際の数字だけ、線の左に置く（面からはみ出さない）
    expect(ticks.map((tick) => tick.classList.contains('g-media-timeline-tick-end'))).toEqual([...Array.from({ length: 10 }, () => false), true]);
    expect(css).toMatch(/\.g-media-timeline-tick-end \{ padding-inline: 0 4px; translate: -100% 0; \}/);
    expect(stage().style.getPropertyValue('--g-tl-tick')).toBe('80px');
  });

  it('U-70 再生位置だけを渡すと、線と時間は出すが、動かせない。長さの外の位置は、中に収める', () => {
    render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} currentTime={99} />);
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(stage().style.getPropertyValue('--g-tl-at')).toBe('100%');
    expect(document.querySelector('.g-media-timeline-time')).toHaveTextContent('0:20.0 / 0:20.0');
  });

  it('U-70 Alt + ←→ で 1 刻み動かし、動かした先を読み上げる', () => {
    const onChange = vi.fn();
    render(<Editor onChange={onChange} />);
    const narration = clip(/^ナレーション 1/);
    expect(narration).toHaveAccessibleDescription('Alt と矢印キーで動かせます。選ぶと、両端の摘みで長さを変えられます');
    narration.focus();
    fireEvent.keyDown(narration, { key: 'ArrowRight', altKey: true });
    expect(onChange).toHaveBeenLastCalledWith({ clip: { id: 'c', title: 'ナレーション 1', start: 2, duration: 3 }, trackId: 'voice', start: 2.1, duration: 3, kind: 'move' });
    expect(clip(/^ナレーション 1/)).toHaveAccessibleName('ナレーション 1、2.1 秒〜5.1 秒');
    expect(status()).toBe('「ナレーション 1」を ナレーション の 2.1 秒〜5.1 秒 に変えました');
    fireEvent.keyDown(clip(/^ナレーション 1/), { key: 'ArrowLeft', altKey: true });
    fireEvent.keyDown(clip(/^ナレーション 1/), { key: 'ArrowLeft', altKey: true });
    // 足し重ねた小数の誤差を残さない
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 1.9, duration: 3 }));
    // Alt が無ければ動かさない（矢印は、ブラウザと読み上げの道具のもの）。Ctrl や ⌘ を足したものも、ほかの道具に譲る
    onChange.mockClear();
    fireEvent.keyDown(clip(/^ナレーション 1/), { key: 'ArrowRight' });
    fireEvent.keyDown(clip(/^ナレーション 1/), { key: 'ArrowRight', altKey: true, ctrlKey: true });
    fireEvent.keyDown(clip(/^ナレーション 1/), { key: 'ArrowRight', altKey: true, metaKey: true });
    fireEvent.keyDown(clip(/^ナレーション 1/), { key: 'Enter', altKey: true });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('U-70 Alt + → で隣に当たったら飛び越え、端では動かない', () => {
    const onChange = vi.fn();
    const tracks: MediaTrack[] = [
      {
        id: 'video',
        title: '映像',
        clips: [
          { id: 'a', title: 'オープニング', start: 1, duration: 4 },
          { id: 'b', title: 'インタビュー', start: 5, duration: 6 },
        ],
      },
    ];
    render(<Editor onChange={onChange} tracks={tracks} />);
    // 1〜5 は、隣（5〜11）と接している。右へ動かすと、隣の後ろ（11）へ
    fireEvent.keyDown(clip(/^オープニング/), { key: 'ArrowRight', altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ trackId: 'video', start: 11, duration: 4 }));
    expect(within(lane('映像')).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['インタビュー、5 秒〜11 秒', 'オープニング、11 秒〜15 秒']);
    // 左へ動かすと、また飛び越えて、隣の前（5 で終わる所）へ
    fireEvent.keyDown(clip(/^オープニング/), { key: 'ArrowLeft', altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 1 }));
    // インタビューを終わりまで寄せる。そこから先へは動かない
    onChange.mockClear();
    for (let press = 0; press < 95; press += 1) fireEvent.keyDown(clip(/^インタビュー/), { key: 'ArrowRight', altKey: true });
    expect(clip(/^インタビュー/)).toHaveAccessibleName('インタビュー、14 秒〜20 秒');
    expect(onChange).toHaveBeenCalledTimes(90);
  });

  it('U-70 Alt + ↑↓ で隣のトラックの、いちばん近い空きへ移し、フォーカスを置いた先へ戻す', () => {
    const onChange = vi.fn();
    render(<Editor onChange={onChange} />);
    const opening = clip(/^オープニング/);
    opening.focus();
    // 下のトラックは 2〜5 が埋まっている。0〜4 は重なるので、後ろの空き（5 から）へ
    fireEvent.keyDown(opening, { key: 'ArrowDown', altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ trackId: 'voice', start: 5, duration: 4, kind: 'move' }));
    expect(within(lane('ナレーション')).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['ナレーション 1、2 秒〜5 秒', 'オープニング、5 秒〜9 秒']);
    expect(status()).toBe('「オープニング」を ナレーション の 5 秒〜9 秒 に変えました');
    // トラックが変わると、ボタンは作り直される。フォーカスは、置いた先のボタンにある
    expect(clip(/^オープニング/)).toHaveFocus();
    // 上へ戻す。5〜9 はインタビュー（5〜11）と重なる。前の空き（1 から）の方が近い
    fireEvent.keyDown(clip(/^オープニング/), { key: 'ArrowUp', altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ trackId: 'video', start: 1 }));
    expect(clip(/^オープニング/)).toHaveFocus();
    // いちばん上では、上へ動かない
    onChange.mockClear();
    fireEvent.keyDown(clip(/^オープニング/), { key: 'ArrowUp', altKey: true });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('U-70 動かした後、フォーカスがタイムラインの外にあれば、奪わない', () => {
    render(
      <>
        <Editor />
        <button type="button">外のボタン</button>
      </>,
    );
    const outside = screen.getByRole('button', { name: '外のボタン' });
    outside.focus();
    fireEvent.keyDown(clip(/^オープニング/), { key: 'ArrowDown', altKey: true });
    expect(clip(/^オープニング/)).toHaveAccessibleName('オープニング、5 秒〜9 秒');
    expect(outside).toHaveFocus();
  });

  it('U-70 鍵の掛かったクリップとトラックは動かせず、鍵の掛かったトラックへは移せない', () => {
    const onChange = vi.fn();
    const tracks: MediaTrack[] = [
      { id: 'voice', title: 'ナレーション', clips: [{ id: 'c', title: 'ナレーション 1', start: 2, duration: 3 }, { id: 'e', title: '固定の音', start: 8, duration: 2, locked: true }] },
      { id: 'music', title: '音楽', locked: true, clips: [{ id: 'd', title: 'BGM', start: 12, duration: 4 }] },
    ];
    render(<Editor onChange={onChange} tracks={tracks} />);
    // 鍵の掛かったものには、動かし方の説明を添えない。選ぶことはできるが、端の摘みは出ない
    for (const name of [/^固定の音/, /^BGM/]) {
      const locked = clip(name);
      expect(locked).not.toHaveAttribute('aria-describedby');
      fireEvent.keyDown(locked, { key: 'ArrowRight', altKey: true });
      fireEvent.click(locked);
      expect(locked).toHaveAttribute('aria-pressed', 'true');
      expect(screen.queryByRole('slider')).not.toBeInTheDocument();
      dragTo(locked, { x: xOf(9), y: yOf(0) }, { x: xOf(1), y: yOf(0) });
      drop({ x: xOf(1), y: yOf(0) });
    }
    // 下のトラックは鍵が掛かっている。キーでも、引いても、移せない（引くと、いまのトラックの中で動く）
    fireEvent.keyDown(clip(/^ナレーション 1/), { key: 'ArrowDown', altKey: true });
    expect(onChange).not.toHaveBeenCalled();
    dragTo(clip(/^ナレーション 1/), { x: xOf(2), y: yOf(0) }, { x: xOf(4), y: yOf(1) });
    drop({ x: xOf(4), y: yOf(1) });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ trackId: 'voice', start: 4, duration: 3 }));
  });

  it('U-70 掴んで引くと、置く先を破線の枠で示し、離したときに 1 回だけ知らせる（合図は window で受ける）', () => {
    const onChange = vi.fn();
    render(<Editor onChange={onChange} />);
    const narration = clip(/^ナレーション 1/);
    // 始まりから 1 秒の所を掴んで、右へ 6 秒ぶん引く
    dragTo(narration, { x: xOf(3), y: yOf(1) }, { x: xOf(9), y: yOf(1) });
    const root = screen.getByRole('group', { name: '紹介の動画' });
    expect(root).toHaveAttribute('data-dragging');
    // 掴んだクリップは、元の場所に残して透かす
    expect(narration).toHaveAttribute('data-dragging');
    expect(narration.style.getPropertyValue('--g-clip-start')).toBe('10%');
    const ghost = lane('ナレーション').querySelector<HTMLElement>('.g-media-timeline-ghost');
    expect(ghost).toHaveAttribute('aria-hidden', 'true');
    expect(ghost?.style.getPropertyValue('--g-clip-start')).toBe('40%');
    expect(ghost?.style.getPropertyValue('--g-clip-size')).toBe('15%');
    expect(onChange).not.toHaveBeenCalled();
    // 刻み（0.1 秒）に合わせる
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: xOf(9) + 5, clientY: yOf(1) });
    expect(lane('ナレーション').querySelector<HTMLElement>('.g-media-timeline-ghost')?.style.getPropertyValue('--g-clip-start')).toBe('40.5%');
    drop({ x: xOf(9) + 5, y: yOf(1) });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({ clip: { id: 'c', title: 'ナレーション 1', start: 2, duration: 3 }, trackId: 'voice', start: 8.1, duration: 3, kind: 'move' });
    expect(root).not.toHaveAttribute('data-dragging');
    expect(document.querySelector('.g-media-timeline-ghost')).not.toBeInTheDocument();
    expect(status()).toBe('「ナレーション 1」を ナレーション の 8.1 秒〜11.1 秒 に変えました');
    // 元の場所で離したら、知らせない
    onChange.mockClear();
    dragTo(clip(/^ナレーション 1/), { x: xOf(9), y: yOf(1) }, { x: xOf(12), y: yOf(1) });
    drop({ x: xOf(9), y: yOf(1) });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('U-70 引いて別のトラックへ移せ、重なる所では空きへ寄せる', () => {
    const onChange = vi.fn();
    render(<Editor onChange={onChange} />);
    // 上のトラックの 7 秒の所へ。7〜10 はインタビュー（5〜11）と重なるので、後ろの空き（11 から）へ寄せる
    dragTo(clip(/^ナレーション 1/), { x: xOf(2), y: yOf(1) }, { x: xOf(7), y: yOf(0) });
    expect(lane('映像').querySelector<HTMLElement>('.g-media-timeline-ghost')?.style.getPropertyValue('--g-clip-start')).toBe('55%');
    expect(lane('ナレーション').querySelector('.g-media-timeline-ghost')).not.toBeInTheDocument();
    // 4 秒の所なら、4〜7 も重なる。前の空きは 4〜5 の 1 秒しか無いので、やはり後ろへ
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: xOf(4.4), clientY: yOf(0) });
    expect(lane('映像').querySelector<HTMLElement>('.g-media-timeline-ghost')?.style.getPropertyValue('--g-clip-start')).toBe('55%');
    drop({ x: xOf(4.4), y: yOf(0) });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ trackId: 'video', start: 11, duration: 3, kind: 'move' }));
    expect(within(lane('映像')).getAllByRole('button')).toHaveLength(3);
    expect(within(lane('ナレーション')).queryByRole('button')).not.toBeInTheDocument();
  });

  it('U-70 Esc でやめ、4px 動くまでは引かず、引いた直後の click では選ばない', () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    render(<Editor onChange={onChange} onSelect={onSelect} />);
    const narration = clip(/^ナレーション 1/);
    dragTo(narration, { x: xOf(3), y: yOf(1) }, { x: xOf(9), y: yOf(1) });
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(document.querySelector('.g-media-timeline-ghost')).not.toBeInTheDocument();
    drop({ x: xOf(9), y: yOf(1) });
    expect(onChange).not.toHaveBeenCalled();
    // 少し動いただけなら、押しただけ（選ぶ）
    fireEvent.pointerDown(narration, { pointerId: 1, button: 0, clientX: xOf(3), clientY: yOf(1) });
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: xOf(3) + 2, clientY: yOf(1) + 1 });
    expect(document.querySelector('.g-media-timeline-ghost')).not.toBeInTheDocument();
    drop({ x: xOf(3) + 2, y: yOf(1) + 1 });
    fireEvent.click(narration);
    expect(onSelect).toHaveBeenLastCalledWith('c');
    expect(onChange).not.toHaveBeenCalled();
    // 引いた後に届く click は飲む（選んだままで、外さない）
    onSelect.mockClear();
    dragTo(clip(/^ナレーション 1/), { x: xOf(3), y: yOf(1) }, { x: xOf(9), y: yOf(1) });
    drop({ x: xOf(9), y: yOf(1) });
    fireEvent.click(clip(/^ナレーション 1/));
    expect(onSelect).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledTimes(1);
    // 右のボタンでは掴まない
    onChange.mockClear();
    fireEvent.pointerDown(clip(/^ナレーション 1/), { pointerId: 1, button: 2, clientX: xOf(9), clientY: yOf(1) });
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: xOf(14), clientY: yOf(1) });
    drop({ x: xOf(14), y: yOf(1) });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('U-70 選んだクリップに両端の摘みを出し、時間を読み上げる', () => {
    render(<Editor />);
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    fireEvent.click(clip(/^インタビュー/));
    const start = screen.getByRole('slider', { name: '範囲の始め' });
    const end = screen.getByRole('slider', { name: '範囲の終わり' });
    expect(start).toHaveValue('5');
    expect(start).toHaveAttribute('aria-valuetext', '5 秒');
    expect(end).toHaveValue('11');
    expect(end).toHaveAttribute('aria-valuetext', '11 秒');
    // 全体の長さを幅に持つ（摘みの位置が、そのままタイムラインの上の時間になる）
    expect(start).toHaveAttribute('min', '0');
    expect(start).toHaveAttribute('max', '20');
    expect(start).toHaveAttribute('step', '0.1');
    // クリップの幅（6 秒 × 40px）を書く。細いクリップで、2 つの摘みの当たりを分けるのに使う
    expect(start.closest<HTMLElement>('.g-media-timeline-trim')?.style.getPropertyValue('--g-tl-clip')).toBe('240px');
    // 摘みは、クリップのボタンのすぐ後ろ（Tab の順は「クリップ → 始め → 終わり」）
    const item = clip(/^インタビュー/).closest('li');
    expect([...(item?.querySelectorAll('button, input') ?? [])]).toEqual([clip(/^インタビュー/), start, end]);
    // 選ぶのをやめると、消える
    fireEvent.click(clip(/^インタビュー/));
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  });

  it('U-70 端の摘みは、引いている間は知らせず、離したときに 1 回だけ知らせる', () => {
    const onChange = vi.fn();
    render(<Editor onChange={onChange} />);
    fireEvent.click(clip(/^インタビュー/));
    const start = screen.getByRole('slider', { name: '範囲の始め' });
    // 引いている間（input）は、見た目だけを変える
    fireEvent.input(start, { target: { value: '6' } });
    fireEvent.input(start, { target: { value: '7.5' } });
    expect(onChange).not.toHaveBeenCalled();
    expect(clip(/^インタビュー/).style.getPropertyValue('--g-clip-start')).toBe('37.5%');
    expect(clip(/^インタビュー/).style.getPropertyValue('--g-clip-size')).toBe('17.5%');
    expect(clip(/^インタビュー/)).toHaveAccessibleName('インタビュー、7.5 秒〜11 秒');
    expect(start).toHaveAttribute('aria-valuetext', '7.5 秒');
    // 離した（change）ときに、1 回。始めの端を引いたので、終わりは動かない
    fireEvent.change(start, { target: { value: '7.5' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({ clip: { id: 'b', title: 'インタビュー', start: 5, duration: 6 }, trackId: 'video', start: 7.5, duration: 3.5, kind: 'start' });
    expect(status()).toBe('「インタビュー」を 映像 の 7.5 秒〜11 秒 に変えました');
    // 終わりの端
    const end = screen.getByRole('slider', { name: '範囲の終わり' });
    fireEvent.input(end, { target: { value: '9.2' } });
    fireEvent.change(end, { target: { value: '9.2' } });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 7.5, duration: 1.7, kind: 'end' }));
    // 元の値へ戻して離したら、知らせない
    fireEvent.input(end, { target: { value: '12' } });
    fireEvent.input(end, { target: { value: '9.2' } });
    fireEvent.change(end, { target: { value: '9.2' } });
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('U-70 端は隣のクリップで止まり、1 刻みより短くはならない', () => {
    const onChange = vi.fn();
    render(<Editor onChange={onChange} />);
    fireEvent.click(clip(/^インタビュー/));
    const start = screen.getByRole('slider', { name: '範囲の始め' });
    const end = screen.getByRole('slider', { name: '範囲の終わり' });
    // 前のクリップ（0〜4）の終わりで止まる
    fireEvent.input(start, { target: { value: '1' } });
    fireEvent.change(start, { target: { value: '1' } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 4, duration: 7, kind: 'start' }));
    // 終わりの摘みを、始めより前へ。1 刻み（0.1 秒）だけ残る
    fireEvent.input(end, { target: { value: '2' } });
    fireEvent.change(end, { target: { value: '2' } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 4, duration: 0.1, kind: 'end' }));
    // 始めの摘みも、終わりを越えない
    fireEvent.input(end, { target: { value: '8' } });
    fireEvent.change(end, { target: { value: '8' } });
    fireEvent.input(start, { target: { value: '15' } });
    fireEvent.change(start, { target: { value: '15' } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 7.9, duration: 0.1, kind: 'start' }));
    // 終わりは、全体の長さで止まる（次のクリップが無い）
    fireEvent.input(end, { target: { value: '20' } });
    fireEvent.change(end, { target: { value: '20' } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 7.9, duration: 12.1, kind: 'end' }));
  });

  it('U-70 trimLimit を渡したクリップは、端をその長さまでしか伸ばせない（刻みの内側で止まり、短くするのは自由。省いた側は、隣か端まで）', () => {
    const onChange = vi.fn();
    const tracks: MediaTrack[] = [
      {
        id: 'video',
        title: '映像',
        clips: [
          // 素材の頭を 1.25 秒切っていて、後ろに 2 秒残っている
          { id: 'b', title: 'インタビュー', start: 5, duration: 6, trimLimit: { start: 1.25, end: 2 } },
          { id: 'e', title: 'エンディング', start: 14, duration: 2, trimLimit: { end: 0 } },
        ],
      },
    ];
    render(<Editor tracks={tracks} onChange={onChange} />);
    fireEvent.click(clip(/^インタビュー/));
    const trim = (name: string, value: string): void => {
      const range = screen.getByRole('slider', { name });
      fireEvent.input(range, { target: { value } });
      fireEvent.change(range, { target: { value } });
    };
    // 始めは 3.75 秒まで伸ばせるが、刻み（0.1 秒）の内側の 3.8 秒で止まる
    trim('範囲の始め', '1');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 3.8, duration: 7.2, kind: 'start' }));
    expect(status()).toBe('「インタビュー」を 映像 の 3.8 秒〜11 秒 に変えました');
    // 終わりは、素材の残りの 2 秒ぶんだけ（次のクリップの 14 秒までは伸びない）
    trim('範囲の終わり', '14');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 3.8, duration: 9.2, kind: 'end' }));
    // 短くするのは、止めない
    trim('範囲の終わり', '8');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ duration: 4.2, kind: 'end' }));
    // 残りが 0 なら、終わりは伸びない（知らせない）。省いた始めの側は、前のクリップまで伸びる
    onChange.mockClear();
    fireEvent.click(clip(/^エンディング/));
    trim('範囲の終わり', '20');
    expect(onChange).not.toHaveBeenCalled();
    trim('範囲の始め', '0');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 8, duration: 8, kind: 'start' }));
  });

  it('U-70 端を動かしても、動かしていない端は動かない（刻みに乗らない端のクリップでも、隣や全体の長さを越えない）', () => {
    const onChange = vi.fn();
    const tracks: MediaTrack[] = [
      {
        id: 'video',
        title: '映像',
        clips: [
          // 素材の長さや字幕の時刻から来た端は、刻み（0.1 秒）に乗らない
          { id: 'a', title: 'オープニング', start: 0, duration: 12.36, trimLimit: { end: 0 } },
          { id: 'b', title: 'インタビュー', start: 12.36, duration: 2 },
          { id: 'c', title: 'エンディング', start: 16.44, duration: 2 },
        ],
      },
    ];
    render(<Editor tracks={tracks} onChange={onChange} />);
    const trim = (name: string, value: string): void => {
      const range = screen.getByRole('slider', { name });
      fireEvent.input(range, { target: { value } });
      fireEvent.change(range, { target: { value } });
    };
    // 始めを 0.2 秒へ。終わりは 12.36 秒のまま（12.4 秒に丸めると、次のクリップと素材の終わりを越える）
    fireEvent.click(clip(/^オープニング/));
    trim('範囲の始め', '0.2');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 0.2, duration: 12.16, kind: 'start' }));
    // 終わりを全体の終わり（20 秒）へ。始めは 16.44 秒のままで、20.04 秒にはならない
    fireEvent.click(clip(/^エンディング/));
    trim('範囲の終わり', '20');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 16.44, duration: 3.56, kind: 'end' }));
    // 始めを 15.4 秒へ。終わりは 20 秒のまま
    trim('範囲の始め', '15.4');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 15.4, duration: 4.6, kind: 'start' }));
    // 終わりを 18.44 秒に戻したクリップで、始めを動かしても、終わりは 18.44 秒のまま
    fireEvent.click(clip(/^インタビュー/));
    trim('範囲の始め', '13');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 13, duration: 1.36, kind: 'start' }));
  });

  it('U-70 「再生位置で分割」は、選んだクリップの中に再生位置があるときだけ働き、位置を知らせる', () => {
    const onClipSplit = vi.fn();
    const { rerender } = render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} currentTime={8} onClipSplit={onClipSplit} />);
    const split = screen.getByRole('button', { name: '再生位置で分割' });
    // 選んでいない間は働かない（止まり先には残す）
    expect(split).toHaveAttribute('aria-disabled', 'true');
    // 印は、ボタンの中身の器に直に置く（大きさは、ボタンが決める）
    expect(split.querySelector('.g-btn-body > svg')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(split);
    expect(onClipSplit).not.toHaveBeenCalled();
    fireEvent.click(clip(/^インタビュー/));
    expect(split).not.toHaveAttribute('aria-disabled');
    fireEvent.click(split);
    expect(onClipSplit).toHaveBeenCalledWith({ clip: { id: 'b', title: 'インタビュー', start: 5, duration: 6 }, trackId: 'video', at: 8 });
    // 再生位置がクリップの端・外にあるときは、働かない
    onClipSplit.mockClear();
    for (const time of [5, 11, 2, 10.95]) {
      rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} currentTime={time} onClipSplit={onClipSplit} />);
      expect(split).toHaveAttribute('aria-disabled', 'true');
      fireEvent.click(split);
    }
    expect(onClipSplit).not.toHaveBeenCalled();
    // 鍵の掛かったトラックのクリップは、分けない
    rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} currentTime={8} onClipSplit={onClipSplit} />);
    fireEvent.click(clip(/^BGM/));
    expect(split).toHaveAttribute('aria-disabled', 'true');
  });

  it('U-70 拡大と縮小で、面の幅と目盛りの間が変わり、上限と下限で止まる', () => {
    const onZoomChange = vi.fn();
    render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} onSelect={() => undefined} onZoomChange={onZoomChange} />);
    const bar = screen.getByRole('toolbar', { name: 'タイムラインの操作' });
    const zoomIn = within(bar).getByRole('button', { name: '拡大' });
    const zoomOut = within(bar).getByRole('button', { name: '縮小' });
    expect(within(bar).getByRole('group', { name: '拡大率 100%' })).toContainElement(zoomIn);
    fireEvent.click(zoomIn);
    expect(onZoomChange).toHaveBeenLastCalledWith(80);
    expect(stage().style.getPropertyValue('--g-tl-width')).toBe('1600px');
    expect(stage().style.getPropertyValue('--g-tl-tick')).toBe('80px');
    expect(document.querySelectorAll('.g-media-timeline-tick')).toHaveLength(21);
    expect(within(bar).getByRole('group', { name: '拡大率 200%' })).toBeInTheDocument();
    // クリップの位置は割合なので、変わらない
    expect(clip(/^インタビュー/).style.getPropertyValue('--g-clip-start')).toBe('25%');
    fireEvent.click(zoomIn);
    fireEvent.click(zoomIn);
    expect(onZoomChange).toHaveBeenLastCalledWith(320);
    expect(zoomIn).toHaveAttribute('aria-disabled', 'true');
    // 0.5 秒おきの数字には、小数を付ける
    expect(document.querySelectorAll('.g-media-timeline-tick')[1]).toHaveTextContent('0:00.5');
    onZoomChange.mockClear();
    fireEvent.click(zoomIn);
    expect(onZoomChange).not.toHaveBeenCalled();
    for (let press = 0; press < 6; press += 1) fireEvent.click(zoomOut);
    expect(onZoomChange).toHaveBeenLastCalledWith(5);
    expect(stage().style.getPropertyValue('--g-tl-width')).toBe('100px');
    expect(zoomOut).toHaveAttribute('aria-disabled', 'true');
    expect(zoomIn).not.toHaveAttribute('aria-disabled');
  });

  it('U-70 zoom を渡している間は、利用側が値を変えるまで変わらず、上限と下限の外の値は中に収める', () => {
    const onZoomChange = vi.fn();
    const { rerender } = render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} zoom={20} minZoom={10} maxZoom={60} onZoomChange={onZoomChange} />);
    expect(stage().style.getPropertyValue('--g-tl-width')).toBe('400px');
    fireEvent.click(screen.getByRole('button', { name: '拡大' }));
    expect(onZoomChange).toHaveBeenLastCalledWith(40);
    expect(stage().style.getPropertyValue('--g-tl-width')).toBe('400px');
    rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} zoom={40} minZoom={10} maxZoom={60} onZoomChange={onZoomChange} />);
    // 2 倍にすると上限を越えるときは、上限まで
    fireEvent.click(screen.getByRole('button', { name: '拡大' }));
    expect(onZoomChange).toHaveBeenLastCalledWith(60);
    rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} zoom={999} minZoom={10} maxZoom={60} onZoomChange={onZoomChange} />);
    expect(stage().style.getPropertyValue('--g-tl-width')).toBe('1200px');
    expect(screen.getByRole('button', { name: '拡大' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('U-70 長さが分かるまでは、再生位置の操作も、クリップを動かす操作も出さない', () => {
    const onChange = vi.fn();
    render(<MediaTimeline label="紹介の動画" duration={0} tracks={TRACKS} currentTime={0} onSeek={() => undefined} onSelect={() => undefined} onClipChange={onChange} />);
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    const opening = clip(/^オープニング/);
    expect(opening).not.toHaveAttribute('aria-describedby');
    fireEvent.keyDown(opening, { key: 'ArrowRight', altKey: true });
    fireEvent.click(opening);
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(stage().style.getPropertyValue('--g-tl-width')).toBe('0px');
  });

  it('U-70 onClipChange だけを渡すと、開発時に、数値で変える道を促す。クリップの id の重複も知らせる', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} onClipChange={() => undefined} />);
    expect(warn.mock.calls.flat().join('\n')).toMatch(/MediaTimeline: onClipChange を渡すなら onSelect も渡し/);
    warn.mockClear();
    const twice: MediaTrack[] = [
      { id: 'one', title: '1', clips: [{ id: 'same', title: 'A', start: 0, duration: 1 }] },
      { id: 'two', title: '2', clips: [{ id: 'same', title: 'B', start: 0, duration: 1 }] },
    ];
    render(<MediaTimeline label="重複" duration={20} tracks={twice} />);
    expect(warn.mock.calls.flat().join('\n')).toMatch(/MediaTimeline.*same/s);
  });

  it('U-70 時間の向きは文の向きに従わない（窓が dir="ltr"）。data-* と className を渡せる', () => {
    render(
      <div dir="rtl">
        <Editor data-testid="timeline" className="wide" />
      </div>,
    );
    const root = screen.getByTestId('timeline');
    expect(root).toHaveClass('g-media-timeline', 'wide');
    // 向きを固定するのは、時間の面だけ（見出しの列と操作の帯は、文の向きに従う）
    expect(root).not.toHaveAttribute('dir');
    expect(root.querySelector('.g-media-timeline-scroll')).toHaveAttribute('dir', 'ltr');
    // 右から左の言語でも、→ は時間を進める
    const onChange = vi.fn();
    render(
      <div dir="rtl">
        <Editor label="もう 1 つ" onChange={onChange} />
      </div>,
    );
    fireEvent.keyDown(within(screen.getByRole('group', { name: 'もう 1 つ' })).getByRole('button', { name: /^ナレーション 1/ }), { key: 'ArrowRight', altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: 2.1 }));
  });

  it('U-70 文言は英語にできる', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Editor currentTime={8} onSeek={() => undefined} onClipSplit={() => undefined} />
      </GassanProvider>,
    );
    expect(screen.getByRole('toolbar', { name: 'Timeline tools' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Split at playhead' })).toBeInTheDocument();
    const interview = screen.getByRole('button', { name: 'インタビュー, 5 seconds – 11 seconds' });
    expect(interview).toHaveAccessibleDescription('Use Alt and the arrow keys to move. Select it to change its length with the handles at both ends.');
    fireEvent.click(interview);
    expect(screen.getByRole('slider', { name: 'Selection start' })).toHaveAttribute('aria-valuetext', '5 seconds');
    fireEvent.keyDown(interview, { key: 'ArrowRight', altKey: true });
    expect(status()).toBe('Changed インタビュー to 5.1 seconds – 11.1 seconds on 映像');
  });

  it('U-70 端の摘みだけが押せ、線はクリップの内側に描き、強制カラーでも選んだクリップと線が残る', () => {
    // 端の range は、トラックの幅いっぱいに重なる。押せるのは摘みだけ（下のクリップと、ほかの摘みを塞がない）
    expect(css).toMatch(/:is\(\.g-range-slider, \.g-waveform-selection, \.g-media-timeline-trim\) \.g-range \{ pointer-events: none; \}/);
    expect(css).toMatch(/:is\(\.g-range-slider, \.g-waveform-selection, \.g-media-timeline-trim\) \.g-range:not\(\[data-pass\]\)::-webkit-slider-thumb \{ pointer-events: auto; \}/);
    // 摘みの中心がクリップの端に来るように、器を摘みの半径ぶん外へ出し、面の外の器がそのぶんの余白を持つ
    expect(css).toMatch(/\.g-media-timeline-trim \{[^}]*inset-inline: calc\(var\(--g-thumb\) \/ -2\);[^}]*pointer-events: none;/);
    expect(css).toMatch(/\.g-media-timeline-lanes \{[^}]*padding-inline: calc\(var\(--g-thumb\) \/ 2\);/);
    // 見える線は、始めは右半分、終わりは左半分（クリップの内側）
    // 線は、余白で狭めた中身の箱を 1 色で塗る（グラデーションは、強制カラーで消える）
    expect(css).toMatch(/\.g-media-timeline-trim > \.g-range \{[^}]*--g-tl-pad: calc\(var\(--g-thumb\) \/ 2\) calc\(var\(--g-thumb\) \/ 2 - 4px\);/);
    expect(css).toMatch(/\.g-media-timeline-trim > \.g-range:last-child \{[^}]*--g-tl-pad: calc\(var\(--g-thumb\) \/ 2 - 4px\) calc\(var\(--g-thumb\) \/ 2\);/);
    expect(css).not.toMatch(/\.g-media-timeline[^{]*\{[^}]*gradient\([^}]*--g-tl-grip/);
    // 細いクリップでは、2 つの当たりを真ん中で切る（始めは右を、終わりは左を落とす）。輪は内側に描く（切り抜きで消えない）
    expect(css).toMatch(/\.g-media-timeline-trim \{ --g-tl-cut: calc\(\(var\(--g-thumb\) - min\(var\(--g-thumb\), var\(--g-tl-clip\)\)\) \/ 2\); \}/);
    expect(css).toMatch(/\.g-media-timeline-trim > \.g-range \{[^}]*--g-tl-hit: inset\(0 var\(--g-tl-cut\) 0 0\);/);
    expect(css).toMatch(/\.g-media-timeline-trim > \.g-range:last-child \{[^}]*--g-tl-hit: inset\(0 0 0 var\(--g-tl-cut\)\);/);
    for (const thumb of ['::-webkit-slider-thumb', '::-moz-range-thumb']) {
      const rule = new RegExp(`\\.g-media-timeline-trim > \\.g-range${thumb} \\{[^}]*box-sizing: border-box;[^}]*padding-inline: var\\(--g-tl-pad\\);[^}]*background: var\\(--g-tl-grip\\) content-box;[^}]*clip-path: var\\(--g-tl-hit\\);`);
      expect(css).toMatch(rule);
      expect(css).toContain(`.g-media-timeline-trim > .g-range:focus-visible${thumb} { outline-offset: -2px; }`);
    }
    // 再生位置の range は、波形と同じ作り（見えないまま帯に敷き、フォーカスの輪は帯に描く）
    expect(css).toMatch(/:is\(\.g-waveform-seek, \.g-media-timeline-seek\) \{[^}]*opacity: 0;/);
    expect(css).toMatch(/\.g-media-timeline-ruler:has\(> \.g-media-timeline-seek:focus-visible\) \{ outline: 2px solid var\(--g-focus\); outline-offset: -2px; \}/);
    // 位置の線は、下のクリップを押す邪魔をしない
    expect(css).toMatch(/\.g-media-timeline-playhead \{[^}]*pointer-events: none;/);
    // 選んだクリップは、色だけでなく、枠の太さでも示す
    expect(css).toMatch(/\.g-media-timeline-clip\[aria-pressed="true"\] \{[^}]*box-shadow: 0 0 0 1px/);
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toMatch(/\.g-media-timeline-clip\[aria-pressed="true"\] \{ forced-color-adjust: none; border-color: Highlight; background: Highlight; color: HighlightText; box-shadow: none; \}/);
    expect(forced).toMatch(/\.g-media-timeline-playhead \{ forced-color-adjust: none; background: Highlight; \}/);
    expect(forced).toMatch(/\.g-media-timeline \{ --g-tl-grip: HighlightText; \}/);
    // 強制カラーでは、range の摘みを Highlight で塗る決まりがある。端の摘みは、線だけに戻し、線を 3px 内側へ寄せる（地に溶けない）
    expect(forced).toMatch(/\.g-media-timeline-trim > \.g-range::-webkit-slider-thumb \{ border: 0; background: var\(--g-tl-grip\) content-box; \}/);
    expect(forced).toMatch(/\.g-media-timeline-trim > \.g-range \{ --g-tl-pad: calc\(var\(--g-thumb\) \/ 2 \+ 3px\) calc\(var\(--g-thumb\) \/ 2 - 7px\); \}/);
    expect(forced).toMatch(/\.g-media-timeline-trim > \.g-range:last-child \{ --g-tl-pad: calc\(var\(--g-thumb\) \/ 2 - 7px\) calc\(var\(--g-thumb\) \/ 2 \+ 3px\); \}/);
  });
});

const MARKERS: MediaMarker[] = [
  { id: 'm2', time: 12, title: 'サビ' },
  { id: 'm1', time: 3, title: 'イントロ' },
  { id: 'm3', time: 19, title: '終わり', color: '#b3261e' },
];

/** 知らせを受けて、markers を作り直す（利用側の役）。 */
function Marked({ onMove, markers: initial = MARKERS, ...props }: Partial<MediaTimelineProps> & { onMove?: (change: MediaMarkerChange) => void }): ReactNode {
  const [markers, setMarkers] = useState<readonly MediaMarker[]>(initial);
  return (
    <MediaTimeline
      label="紹介の動画"
      duration={20}
      tracks={TRACKS}
      markers={markers}
      onMarkerSelect={() => undefined}
      onMarkerChange={(change) => {
        onMove?.(change);
        setMarkers((current) => current.map((marker) => (marker.id === change.marker.id ? { ...marker, time: change.time } : marker)));
      }}
      {...props}
    />
  );
}

const markList = (): HTMLElement => screen.getByRole('list', { name: 'マーカー' });
const mark = (name: RegExp): HTMLElement => within(markList()).getByRole('button', { name });
const markLines = (): string[] => [...document.querySelectorAll<HTMLElement>('.g-media-timeline-mark-line')].map((line) => line.style.getPropertyValue('--g-clip-start'));

describe('MediaTimeline のマーカー（U-74）', () => {
  it('U-74 markers を渡すと、目盛りの下にマーカーの段を出し、時間の順に並べる（渡さなければ、段を出さない）', () => {
    const { rerender } = render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} markers={MARKERS} />);
    const items = within(markList()).getAllByRole('listitem');
    // 操作を渡さなければ、ボタンにしない。名前と時間を、読める文字として持つ
    expect(within(markList()).queryByRole('button')).not.toBeInTheDocument();
    expect(items.map((item) => item.textContent)).toEqual(['イントロ3 秒', 'サビ12 秒', '終わり19 秒']);
    const flags = items.map((item) => item.firstElementChild as HTMLElement);
    expect(flags.map((flag) => flag.style.getPropertyValue('--g-clip-start'))).toEqual(['15%', '60%', '95%']);
    expect(flags.map((flag) => flag.dataset.marker)).toEqual(['m1', 'm2', 'm3']);
    expect(flags[2]?.style.getPropertyValue('--g-mark-color')).toBe('#b3261e');
    expect(flags[0]?.style.getPropertyValue('--g-mark-color')).toBe('');
    // 段は、目盛りとトラックの間。線は、トラックの上まで引く（読み上げない）
    const stageChildren = [...stage().children].map((child) => child.className.split(' ')[0]);
    expect(stageChildren.slice(0, 3)).toEqual(['g-media-timeline-ruler', 'g-media-timeline-marks', 'g-media-timeline-lane']);
    expect(markLines()).toEqual(['15%', '60%', '95%']);
    for (const line of document.querySelectorAll('.g-media-timeline-mark-line')) expect(line).toHaveAttribute('aria-hidden', 'true');
    // 左の見出しの列にも、段の名前を出す（目に見せるだけ）
    const heads = [...document.querySelectorAll('.g-media-timeline-head')].map((head) => head.textContent);
    expect(heads).toEqual(['マーカー', '映像', 'ナレーション', '音楽']);
    // 中にフォーカスできる物は無いままなので、窓を止まり先にする
    expect(document.querySelector('.g-media-timeline-scroll')).toHaveAttribute('tabindex', '0');
    // 空でも、段は出す（付ける先が見える）。長さの外の時間は、中に収める
    rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} markers={[]} />);
    expect(within(markList()).queryByRole('listitem')).not.toBeInTheDocument();
    rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} markers={[{ id: 'far', time: 25, title: '外' }]} />);
    expect(within(markList()).getByRole('listitem')).toHaveTextContent('外20 秒');
    expect(markLines()).toEqual(['100%']);
    rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} />);
    expect(screen.queryByRole('list', { name: 'マーカー' })).not.toBeInTheDocument();
    expect(document.querySelector('.g-media-timeline-head-marks')).not.toBeInTheDocument();
    expect(document.querySelector('.g-media-timeline-mark-line')).not.toBeInTheDocument();
  });

  it('U-74 onMarkerSelect を渡すと、マーカーは名前と時間を読むボタンになり、押したマーカーを知らせる', () => {
    const onMarkerSelect = vi.fn();
    render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} markers={MARKERS} onMarkerSelect={onMarkerSelect} />);
    const buttons = within(markList()).getAllByRole('button');
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(['イントロ、3 秒', 'サビ、12 秒', '終わり、19 秒']);
    for (const button of buttons) expect(button).toHaveAttribute('type', 'button');
    // 動かせないマーカーには、動かし方の説明を添えない
    expect(mark(/^サビ/)).not.toHaveAttribute('aria-describedby');
    fireEvent.click(mark(/^サビ/));
    expect(onMarkerSelect).toHaveBeenCalledTimes(1);
    expect(onMarkerSelect).toHaveBeenLastCalledWith({ id: 'm2', time: 12, title: 'サビ' });
    // 押しても、動かさない。Alt + 矢印も働かない
    fireEvent.keyDown(mark(/^サビ/), { key: 'ArrowRight', altKey: true });
    expect(mark(/^サビ/)).toHaveAccessibleName('サビ、12 秒');
    // ボタンがあるので、窓は止まり先にしない
    const view = document.querySelector('.g-media-timeline-scroll');
    expect(view).not.toHaveAttribute('tabindex');
    expect(view).not.toHaveAttribute('role');
  });

  it('U-74 Alt + ←→ でマーカーを 1 刻み動かし、動かした先を読み上げて、フォーカスを保つ', () => {
    const onMove = vi.fn();
    render(<Marked onMove={onMove} markers={[...MARKERS, { id: 'm4', time: 11.9, title: '手前' }, { id: 'm0', time: 0, title: '頭' }, { id: 'm9', time: 20, title: '尻' }]} />);
    const intro = mark(/^イントロ/);
    expect(intro).toHaveAccessibleDescription('Alt と左右の矢印キーで動かせます');
    intro.focus();
    fireEvent.keyDown(intro, { key: 'ArrowRight', altKey: true });
    expect(onMove).toHaveBeenLastCalledWith({ marker: { id: 'm1', time: 3, title: 'イントロ' }, time: 3.1 });
    expect(mark(/^イントロ/)).toHaveAccessibleName('イントロ、3.1 秒');
    expect(status()).toBe('「イントロ」を 3.1 秒 に動かしました');
    expect(mark(/^イントロ/)).toHaveFocus();
    fireEvent.keyDown(mark(/^イントロ/), { key: 'ArrowLeft', altKey: true });
    fireEvent.keyDown(mark(/^イントロ/), { key: 'ArrowLeft', altKey: true });
    // 足し重ねた小数の誤差を残さない
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ time: 2.9 }));
    // ほかのマーカーは、飛び越えられる（並びが変わっても、フォーカスは付いていく）
    const before = mark(/^手前/);
    before.focus();
    fireEvent.keyDown(before, { key: 'ArrowRight', altKey: true });
    fireEvent.keyDown(mark(/^手前/), { key: 'ArrowRight', altKey: true });
    expect(mark(/^手前/)).toHaveAccessibleName('手前、12.1 秒');
    expect(within(markList()).getAllByRole('button').map((button) => button.dataset.marker)).toEqual(['m0', 'm1', 'm2', 'm4', 'm3', 'm9']);
    expect(mark(/^手前/)).toHaveFocus();
    // 端では動かない。Alt が無ければ動かさず、縦の矢印と、Ctrl や ⌘ を足したものは、ほかの道具に譲る
    onMove.mockClear();
    fireEvent.keyDown(mark(/^頭/), { key: 'ArrowLeft', altKey: true });
    fireEvent.keyDown(mark(/^尻/), { key: 'ArrowRight', altKey: true });
    fireEvent.keyDown(mark(/^サビ/), { key: 'ArrowRight' });
    fireEvent.keyDown(mark(/^サビ/), { key: 'ArrowUp', altKey: true });
    fireEvent.keyDown(mark(/^サビ/), { key: 'ArrowRight', altKey: true, ctrlKey: true });
    fireEvent.keyDown(mark(/^サビ/), { key: 'ArrowRight', altKey: true, metaKey: true });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('U-74 マーカーを動かした後、フォーカスがタイムラインの外にあれば、奪わない', () => {
    render(
      <>
        <Marked />
        <button type="button">外のボタン</button>
      </>,
    );
    const outside = screen.getByRole('button', { name: '外のボタン' });
    outside.focus();
    fireEvent.keyDown(mark(/^イントロ/), { key: 'ArrowRight', altKey: true });
    expect(mark(/^イントロ/)).toHaveAccessibleName('イントロ、3.1 秒');
    expect(outside).toHaveFocus();
  });

  it('U-74 マーカーを掴んで引くと、札と線が付いていき、離したときに 1 回だけ知らせる（Esc でやめる）', () => {
    const onMove = vi.fn();
    const onMarkerSelect = vi.fn();
    render(<Marked onMove={onMove} onMarkerSelect={onMarkerSelect} />);
    const root = screen.getByRole('group', { name: '紹介の動画' });
    dragTo(mark(/^イントロ/), { x: xOf(3), y: 40 }, { x: xOf(9), y: 40 });
    expect(root).toHaveAttribute('data-dragging');
    // 引いている間は、札と線だけを動かす（名前の時間も、引いた先を読む）
    expect(mark(/^イントロ/).style.getPropertyValue('--g-clip-start')).toBe('45%');
    expect(mark(/^イントロ/)).toHaveAccessibleName('イントロ、9 秒');
    expect(markLines()).toEqual(['45%', '60%', '95%']);
    expect(onMove).not.toHaveBeenCalled();
    // 刻み（0.1 秒）に合わせ、長さの外へは出さない
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: xOf(9) + 5, clientY: 40 });
    expect(mark(/^イントロ/).style.getPropertyValue('--g-clip-start')).toBe('45.5%');
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: xOf(30), clientY: 40 });
    expect(mark(/^イントロ/).style.getPropertyValue('--g-clip-start')).toBe('100%');
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: xOf(9), clientY: 200 });
    drop({ x: xOf(9), y: 200 });
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenLastCalledWith({ marker: { id: 'm1', time: 3, title: 'イントロ' }, time: 9 });
    expect(root).not.toHaveAttribute('data-dragging');
    expect(status()).toBe('「イントロ」を 9 秒 に動かしました');
    // 引いた後に届く click は飲む（押した、とは知らせない）
    fireEvent.click(mark(/^イントロ/));
    expect(onMarkerSelect).not.toHaveBeenCalled();
    // Esc でやめると、元の位置に戻り、知らせない
    onMove.mockClear();
    dragTo(mark(/^サビ/), { x: xOf(12), y: 40 }, { x: xOf(15), y: 40 });
    expect(mark(/^サビ/).style.getPropertyValue('--g-clip-start')).toBe('75%');
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(mark(/^サビ/).style.getPropertyValue('--g-clip-start')).toBe('60%');
    drop({ x: xOf(15), y: 40 });
    expect(onMove).not.toHaveBeenCalled();
    // 掴んだ点（札の中の位置）を保つ。元の場所で離したら、知らせない
    dragTo(mark(/^サビ/), { x: xOf(12) + 20, y: 40 }, { x: xOf(14) + 20, y: 40 });
    expect(mark(/^サビ/).style.getPropertyValue('--g-clip-start')).toBe('70%');
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: xOf(12) + 20, clientY: 40 });
    drop({ x: xOf(12) + 20, y: 40 });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('U-74 少し動いただけなら押しただけで、右のボタンでは掴まず、長さが分かるまでは動かせない', () => {
    const onMarkerSelect = vi.fn();
    const onMove = vi.fn();
    render(<Marked onMove={onMove} onMarkerSelect={onMarkerSelect} />);
    const intro = mark(/^イントロ/);
    fireEvent.pointerDown(intro, { pointerId: 1, button: 0, clientX: xOf(3), clientY: 40 });
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: xOf(3) + 2, clientY: 41 });
    drop({ x: xOf(3) + 2, y: 41 });
    fireEvent.click(intro);
    expect(onMarkerSelect).toHaveBeenLastCalledWith({ id: 'm1', time: 3, title: 'イントロ' });
    expect(onMove).not.toHaveBeenCalled();
    // 右のボタンでは掴まない
    fireEvent.pointerDown(intro, { pointerId: 1, button: 2, clientX: xOf(3), clientY: 40 });
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: xOf(8), clientY: 40 });
    drop({ x: xOf(8), y: 40 });
    expect(onMove).not.toHaveBeenCalled();
    // 長さが分かるまでは、動かす操作を出さない（押すことはできる）
    render(<Marked label="まだ" duration={0} onMove={onMove} />);
    const waiting = within(screen.getByRole('group', { name: 'まだ' })).getByRole('button', { name: /^イントロ/ });
    expect(waiting).not.toHaveAttribute('aria-describedby');
    fireEvent.keyDown(waiting, { key: 'ArrowRight', altKey: true });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('U-74 「マーカーを付ける」は、再生位置の秒を知らせる。再生位置が無ければ働かない', () => {
    const onMarkerAdd = vi.fn();
    const { rerender } = render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} markers={[]} currentTime={8.04} onMarkerAdd={onMarkerAdd} />);
    const add = screen.getByRole('button', { name: 'マーカーを付ける' });
    expect(within(screen.getByRole('toolbar', { name: 'タイムラインの操作' })).getByRole('button', { name: 'マーカーを付ける' })).toBe(add);
    expect(add).not.toHaveAttribute('aria-disabled');
    fireEvent.click(add);
    // 刻み（0.1 秒）に合わせる
    expect(onMarkerAdd).toHaveBeenLastCalledWith(8);
    rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} markers={[]} currentTime={30} onMarkerAdd={onMarkerAdd} />);
    fireEvent.click(screen.getByRole('button', { name: 'マーカーを付ける' }));
    expect(onMarkerAdd).toHaveBeenLastCalledWith(20);
    onMarkerAdd.mockClear();
    rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} markers={[]} onMarkerAdd={onMarkerAdd} />);
    // 押せない間も、Tab で止まり、読み上げに「使えない」と伝える（disabled にしない）
    expect(screen.getByRole('button', { name: 'マーカーを付ける' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'マーカーを付ける' })).not.toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'マーカーを付ける' }));
    expect(onMarkerAdd).not.toHaveBeenCalled();
    rerender(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} markers={[]} currentTime={8} />);
    expect(screen.queryByRole('button', { name: 'マーカーを付ける' })).not.toBeInTheDocument();
  });

  it('U-74 マーカーが付いたら、名前と時間を読み上げる（付かなければ、何も言わない）', () => {
    function Adding({ accept }: { accept: boolean }): ReactNode {
      const [markers, setMarkers] = useState<readonly MediaMarker[]>(MARKERS);
      const [, setAsked] = useState(0);
      return (
        <MediaTimeline
          label="紹介の動画"
          duration={20}
          tracks={TRACKS}
          markers={markers}
          currentTime={8}
          onMarkerAdd={(time) => {
            if (accept) setMarkers((current) => [...current, { id: `new-${String(current.length)}`, time, title: '見どころ' }]);
            else setAsked((count) => count + 1);
          }}
        />
      );
    }
    const { unmount } = render(<Adding accept />);
    expect(status()).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'マーカーを付ける' }));
    expect(within(markList()).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['イントロ3 秒', '見どころ8 秒', 'サビ12 秒', '終わり19 秒']);
    expect(status()).toBe('「見どころ」を 8 秒 に付けました');
    unmount();
    // 利用側が付けなかった（名前を聞く窓を開いた、など）ら、読み上げない。後から別の理由で増えても、言わない
    const { rerender } = render(<Adding accept={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'マーカーを付ける' }));
    expect(status()).toBe('');
    rerender(<Adding accept />);
    expect(status()).toBe('');
  });

  it('U-74 札は次のマーカーの手前で切り、終わりの際では線の左へ出す', () => {
    render(<Marked />);
    // 1 秒が 40px。イントロ（3 秒）の次はサビ（12 秒）：9 秒ぶん − 2px
    expect(mark(/^イントロ/).style.getPropertyValue('--g-mark-room')).toBe('358px');
    expect(mark(/^サビ/).style.getPropertyValue('--g-mark-room')).toBe('278px');
    expect(mark(/^サビ/)).not.toHaveClass('g-media-timeline-mark-end');
    // 終わりまで 40px しか無い札は、左へ出す（幅は切らない）
    expect(mark(/^終わり/)).toHaveClass('g-media-timeline-mark-end');
    expect(mark(/^終わり/).style.getPropertyValue('--g-mark-room')).toBe('');
    // 拡大すると、間も広がる。終わりの札も、収まるようになれば右へ出す
    fireEvent.click(screen.getByRole('button', { name: '拡大' }));
    expect(mark(/^イントロ/).style.getPropertyValue('--g-mark-room')).toBe('718px');
    fireEvent.click(screen.getByRole('button', { name: '拡大' }));
    expect(mark(/^終わり/)).not.toHaveClass('g-media-timeline-mark-end');
    // 引いている間は、引いた先で計る
    dragTo(mark(/^イントロ/), { x: 100 + 3 * 160, y: 40 }, { x: 100 + 11 * 160, y: 40 });
    expect(mark(/^イントロ/).style.getPropertyValue('--g-mark-room')).toBe('158px');
    fireEvent.keyDown(document.body, { key: 'Escape' });
  });

  it('U-74 onMarkerChange だけを渡すと、開発時に、数値で変える道を促す。マーカーの id の重複も知らせる', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} markers={MARKERS} onMarkerChange={() => undefined} />);
    expect(warn.mock.calls.flat().join('\n')).toMatch(/MediaTimeline: onMarkerChange を渡すなら onMarkerSelect も渡し/);
    // 動かせるだけのマーカーも、ボタンにして、キーで動かせる
    expect(mark(/^イントロ/)).toHaveAccessibleDescription('Alt と左右の矢印キーで動かせます');
    warn.mockClear();
    render(
      <MediaTimeline
        label="重複"
        duration={20}
        tracks={TRACKS}
        markers={[
          { id: 'twice', time: 1, title: 'A' },
          { id: 'twice', time: 2, title: 'B' },
        ]}
      />,
    );
    expect(warn.mock.calls.flat().join('\n')).toMatch(/MediaTimeline.*twice/s);
  });

  it('U-74 マーカーの文言は英語にできる', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Marked currentTime={8} onMarkerAdd={() => undefined} />
      </GassanProvider>,
    );
    expect(screen.getByRole('list', { name: 'Markers' })).toBeInTheDocument();
    expect(document.querySelector('.g-media-timeline-head-marks')).toHaveTextContent('Markers');
    expect(screen.getByRole('button', { name: 'Add marker' })).toBeInTheDocument();
    const intro = screen.getByRole('button', { name: 'イントロ, 3 seconds' });
    expect(intro).toHaveAccessibleDescription('Use Alt and the left and right arrow keys to move.');
    fireEvent.keyDown(intro, { key: 'ArrowRight', altKey: true });
    expect(status()).toBe('Moved イントロ to 3.1 seconds');
  });

  it('U-74 札は押せる大きさを割らず、線は下の操作を塞がず、強制カラーでも札と線が残る', () => {
    // 段の高さ 1.75rem（28px）から上下 2px を引いて、札は 24px。幅も 24px を割らない（WCAG 2.5.8）
    expect(css).toMatch(/\.g-media-timeline \{[^}]*--g-tl-marks: 1\.75rem;/);
    expect(css).toMatch(/\.g-media-timeline-marks \{[^}]*block-size: var\(--g-tl-marks\);/);
    expect(css).toMatch(/\.g-media-timeline-mark \{[^}]*inset-block: 2px;[^}]*min-inline-size: 24px;[^}]*max-inline-size: min\(9rem, max\(24px, var\(--g-mark-room, 9rem\)\)\);/);
    // 左の見出しの列も、段のぶんだけ行を足す
    expect(css).toMatch(/\.g-media-timeline-heads:has\(> \.g-media-timeline-head-marks\) \{ grid-template-rows: var\(--g-tl-marks\); \}/);
    // 札の左の端が、その時間。終わりの際の札は、左へ出す
    expect(css).toMatch(/\.g-media-timeline-mark \{[^}]*inset-inline-start: var\(--g-clip-start\);/);
    expect(css).toMatch(/\.g-media-timeline-mark-end \{[^}]*translate: -100% 0;/);
    // 線は、目盛りの下からトラックの下まで。下のクリップと摘みを押す邪魔をしない
    expect(css).toMatch(/\.g-media-timeline-mark-line \{[^}]*inset-block: var\(--g-tl-ruler\) 0;[^}]*pointer-events: none;/);
    // 動かせる札は、掴める形のカーソル。フォーカスの輪を持つ
    expect(css).toContain('button.g-media-timeline-mark[aria-describedby] { cursor: grab; }');
    expect(css).toContain('.g-media-timeline-mark:focus-visible { outline: 2px solid var(--g-focus); outline-offset: 1px; }');
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('.g-media-timeline-mark { border-color: CanvasText; }');
    expect(forced).toContain('.g-media-timeline-mark-line { forced-color-adjust: none; background: CanvasText; }');
  });
});

describe('MediaTimeline のクリップの削除とトラックの組（U-76）', () => {
  const GROUPED: MediaTrack[] = [
    { id: 'video-1', title: '映像 1', group: 'video', clips: [{ id: 'a', title: 'オープニング', start: 0, duration: 4 }] },
    { id: 'voice', title: 'ナレーション', group: 'audio', clips: [{ id: 'c', title: 'ナレーション 1', start: 2, duration: 3 }] },
    { id: 'video-2', title: '映像 2', group: 'video', clips: [] },
    { id: 'music', title: '音楽', group: 'audio', clips: [{ id: 'd', title: 'BGM', start: 8, duration: 4 }] },
  ];

  /** 消す知らせを受けて、tracks から外す（利用側の役）。keep を渡すと、外さない。 */
  function Remover({ onRemove, keep = false, tracks: initial = TRACKS, ...props }: Partial<MediaTimelineProps> & { onRemove?: (remove: MediaClipRemove) => void; keep?: boolean }): ReactNode {
    const [tracks, setTracks] = useState<readonly MediaTrack[]>(initial);
    return (
      <MediaTimeline
        label="紹介の動画"
        duration={20}
        tracks={tracks}
        onSelect={() => undefined}
        onClipRemove={(remove) => {
          onRemove?.(remove);
          if (!keep) setTracks((current) => current.map((track) => ({ ...track, clips: track.clips.filter((item) => item.id !== remove.clip.id) })));
        }}
        {...props}
      />
    );
  }
  const removeButton = (): HTMLElement => screen.getByRole('button', { name: 'クリップを削除' });

  it('U-76 引いて移せるのは、同じ組のトラックの間だけ（ほかの組のトラックの上では、いまのトラックに残す）', () => {
    const onChange = vi.fn();
    render(<Editor onChange={onChange} tracks={GROUPED} />);
    // 映像 1 → ナレーション（音の組）の上へ引いても、映像 1 の中で動くだけ
    dragTo(clip(/^オープニング/), { x: xOf(1), y: yOf(0) }, { x: xOf(7), y: yOf(1) });
    expect(lane('ナレーション').querySelector('.g-media-timeline-ghost')).toBeNull();
    expect(lane('映像 1').querySelector('.g-media-timeline-ghost')).not.toBeNull();
    drop({ x: xOf(7), y: yOf(1) });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ trackId: 'video-1', start: 6, kind: 'move' }));
    // 映像 2（同じ組）へは移せる
    dragTo(clip(/^オープニング/), { x: xOf(7), y: yOf(0) }, { x: xOf(7), y: yOf(2) });
    drop({ x: xOf(7), y: yOf(2) });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ trackId: 'video-2', start: 6, kind: 'move' }));
    expect(within(lane('映像 2')).getByRole('button', { name: /^オープニング/ })).toBeInTheDocument();
  });

  it('U-76 Alt + ↑↓ は、ほかの組のトラックを飛ばして、同じ組の隣のトラックへ移す（組を省いたトラックどうしは、同じ組）', () => {
    const onChange = vi.fn();
    const { unmount } = render(<Editor onChange={onChange} tracks={GROUPED} />);
    fireEvent.keyDown(clip(/^オープニング/), { key: 'ArrowDown', altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ trackId: 'video-2', start: 0 }));
    fireEvent.keyDown(clip(/^オープニング/), { key: 'ArrowDown', altKey: true });
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(clip(/^オープニング/), { key: 'ArrowUp', altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ trackId: 'video-1' }));
    // 音の組: BGM は、映像 2 を飛ばして、ナレーションへ（重なる所は、空きへ寄せる）
    fireEvent.keyDown(clip(/^BGM/), { key: 'ArrowUp', altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ trackId: 'voice', start: 8 }));
    unmount();
    // 組を省いたトラックの間は、今までどおり隣へ移る
    onChange.mockClear();
    render(<Editor onChange={onChange} />);
    fireEvent.keyDown(clip(/^ナレーション 1/), { key: 'ArrowUp', altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ trackId: 'video' }));
  });

  it('U-76 onClipRemove を渡すと「クリップを削除」が出て、選んだクリップを知らせる（渡さなければ出さない。選んでいない・鍵が掛かっている間は働かない）', () => {
    const onRemove = vi.fn();
    const { unmount } = render(<MediaTimeline label="紹介の動画" duration={20} tracks={TRACKS} onSelect={() => undefined} />);
    expect(screen.queryByRole('button', { name: 'クリップを削除' })).not.toBeInTheDocument();
    unmount();
    render(<Remover onRemove={onRemove} />);
    expect(within(screen.getByRole('toolbar', { name: 'タイムラインの操作' })).getByRole('button', { name: 'クリップを削除' })).toBe(removeButton());
    // 選んでいない
    expect(removeButton()).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(removeButton());
    // 鍵の掛かったトラックのクリップ
    fireEvent.click(clip(/^BGM/));
    expect(removeButton()).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(removeButton());
    expect(onRemove).not.toHaveBeenCalled();
    fireEvent.click(clip(/^インタビュー/));
    expect(removeButton()).not.toHaveAttribute('aria-disabled');
    fireEvent.click(removeButton());
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenLastCalledWith({ clip: expect.objectContaining({ id: 'b', title: 'インタビュー' }), trackId: 'video' });
  });

  it('U-76 消えたら、名前を読み上げ、選択を外す。ボタンで消したときは、フォーカスはボタンに残る', () => {
    const onSelect = vi.fn();
    render(<Remover onSelect={onSelect} />);
    fireEvent.click(clip(/^インタビュー/));
    expect(onSelect).toHaveBeenLastCalledWith('b');
    removeButton().focus();
    fireEvent.click(removeButton());
    expect(screen.queryByRole('button', { name: /^インタビュー/ })).not.toBeInTheDocument();
    expect(status()).toBe('「インタビュー」を削除しました');
    expect(onSelect).toHaveBeenLastCalledWith(null);
    expect(removeButton()).toHaveFocus();
    expect(removeButton()).toHaveAttribute('aria-disabled', 'true');
  });

  it('U-76 クリップの上の Delete / Backspace でも消せ、フォーカスを同じトラックの次（無ければ前、それも無ければ「クリップを削除」）へ送る', () => {
    const onRemove = vi.fn();
    render(<Remover onRemove={onRemove} />);
    // 消せるクリップには、キーの説明を添える
    expect(clip(/^オープニング/)).toHaveAccessibleDescription('Delete キーで削除できます');
    expect(clip(/^BGM/)).not.toHaveAttribute('aria-describedby');
    // 修飾キーつきは、消さない（Alt + Backspace など、ブラウザや OS の操作）
    clip(/^オープニング/).focus();
    fireEvent.keyDown(clip(/^オープニング/), { key: 'Delete', altKey: true });
    fireEvent.keyDown(clip(/^オープニング/), { key: 'Backspace', metaKey: true });
    fireEvent.keyDown(clip(/^BGM/), { key: 'Delete' });
    expect(onRemove).not.toHaveBeenCalled();
    // 次のクリップへ
    fireEvent.keyDown(clip(/^オープニング/), { key: 'Delete' });
    expect(onRemove).toHaveBeenLastCalledWith({ clip: expect.objectContaining({ id: 'a' }), trackId: 'video' });
    expect(status()).toBe('「オープニング」を削除しました');
    expect(clip(/^インタビュー/)).toHaveFocus();
    // 同じトラックにもう無ければ、ボタンへ
    fireEvent.keyDown(clip(/^インタビュー/), { key: 'Backspace' });
    expect(lane('映像').querySelectorAll('[data-clip]')).toHaveLength(0);
    expect(removeButton()).toHaveFocus();
  });

  it('U-76 Delete / Backspace を押しっぱなしにしても、消すのは 1 つだけ（キーの繰り返しでは消さない。フォーカスが次へ移るので、続けて消えてしまう）', () => {
    const onRemove = vi.fn();
    render(<Remover onRemove={onRemove} />);
    clip(/^オープニング/).focus();
    fireEvent.keyDown(clip(/^オープニング/), { key: 'Delete' });
    expect(clip(/^インタビュー/)).toHaveFocus();
    fireEvent.keyDown(clip(/^インタビュー/), { key: 'Delete', repeat: true });
    fireEvent.keyDown(clip(/^インタビュー/), { key: 'Backspace', repeat: true });
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(clip(/^インタビュー/)).toBeInTheDocument();
    // 離して押し直せば、消せる
    fireEvent.keyDown(clip(/^インタビュー/), { key: 'Delete' });
    expect(onRemove).toHaveBeenCalledTimes(2);
  });

  it('U-76 同じ名前のクリップを続けて消しても、読み上げの節を作り直して、変化として伝える', () => {
    const tracks: MediaTrack[] = [
      {
        id: 'video',
        title: '映像',
        clips: [
          { id: 'a', title: 'カット', start: 0, duration: 2 },
          { id: 'b', title: 'カット', start: 3, duration: 2 },
        ],
      },
    ];
    render(<Remover tracks={tracks} />);
    const live = (): Element | null => screen.getByRole('status').firstElementChild;
    fireEvent.keyDown(screen.getAllByRole('button', { name: /^カット/ })[0] as HTMLElement, { key: 'Delete' });
    const first = live();
    expect(first).toHaveTextContent('「カット」を削除しました');
    fireEvent.keyDown(clip(/^カット/), { key: 'Delete' });
    expect(live()).toHaveTextContent('「カット」を削除しました');
    expect(live()).not.toBe(first);
  });

  it('U-76 最後のクリップを消したら、前のクリップへフォーカスを送る。消されなければ、読み上げず、フォーカスも動かさない', () => {
    const { unmount } = render(<Remover />);
    clip(/^インタビュー/).focus();
    fireEvent.keyDown(clip(/^インタビュー/), { key: 'Delete' });
    expect(clip(/^オープニング/)).toHaveFocus();
    unmount();
    render(<Remover keep />);
    clip(/^インタビュー/).focus();
    fireEvent.keyDown(clip(/^インタビュー/), { key: 'Delete' });
    expect(clip(/^インタビュー/)).toHaveFocus();
    expect(status()).toBe('');
  });

  it('U-76 動かせるクリップには、動かし方と消し方の説明を両方添え、掴める形のカーソルは動かせるクリップにだけ出す', () => {
    const { unmount } = render(<Remover onClipChange={() => undefined} />);
    expect(clip(/^オープニング/)).toHaveAccessibleDescription('Alt と矢印キーで動かせます。選ぶと、両端の摘みで長さを変えられます Delete キーで削除できます');
    expect(clip(/^オープニング/)).toHaveAttribute('data-movable');
    unmount();
    // 消せるだけのクリップは、掴めない
    render(<Remover />);
    expect(clip(/^オープニング/)).not.toHaveAttribute('data-movable');
    expect(css).toContain('button.g-media-timeline-clip[data-movable] { cursor: grab; }');
    expect(css).not.toContain('button.g-media-timeline-clip[aria-describedby]');
  });

  it('U-76 削除の文言は英語にできる', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Remover />
      </GassanProvider>,
    );
    const opening = screen.getByRole('button', { name: /^オープニング/ });
    expect(opening).toHaveAccessibleDescription('Press Delete to remove it.');
    fireEvent.click(opening);
    fireEvent.click(screen.getByRole('button', { name: 'Delete clip' }));
    expect(status()).toBe('Deleted オープニング');
  });
});

describe('MediaTimeline のクリップの波形（U-77）', () => {
  const WAVES: MediaTrack[] = [
    {
      id: 'voice',
      title: 'ナレーション',
      clips: [
        { id: 'w', title: '語り', start: 2, duration: 4, peaks: [0, 0.5, 1, 2] },
        { id: 'p', title: '無音', start: 8, duration: 2, peaks: [] },
        { id: 'q', title: '山なし', start: 12, duration: 2 },
      ],
    },
  ];
  const wave = (name: RegExp): SVGElement | null => clip(name).querySelector<SVGElement>('.g-media-timeline-wave');

  it('U-77 peaks を渡したクリップは、名前の後ろに波形を描く（飾りなので読み上げず、クリップの名前も変えない）', () => {
    render(<Editor tracks={WAVES} />);
    const svg = wave(/^語り/);
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
    // 山 1 つが、幅 1 の升。クリップの幅いっぱいに引き伸ばす
    expect(svg).toHaveAttribute('viewBox', '0 0 4 2');
    expect(svg).toHaveAttribute('preserveAspectRatio', 'none');
    // 無音でも線が見える高さを残し、1 を越える山は 1 に切る
    expect(svg?.querySelector('path')).toHaveAttribute('d', 'M0.15 0.98h0.7v0.04h-0.7zM1.15 0.5h0.7v1h-0.7zM2.15 0h0.7v2h-0.7zM3.15 0h0.7v2h-0.7z');
    expect(svg?.previousElementSibling).toHaveClass('g-media-timeline-clip-title');
    expect(svg?.style.getPropertyValue('--g-wave-scale')).toBe('');
    expect(clip(/^語り/)).toHaveAccessibleName('語り、2 秒〜6 秒');
  });

  it('U-77 山が空のクリップ・渡していないクリップには、描かない。ボタンにしないクリップ（操作を渡さないタイムライン）にも描く', () => {
    const { unmount } = render(<Editor tracks={WAVES} />);
    expect(wave(/^無音/)).toBeNull();
    expect(wave(/^山なし/)).toBeNull();
    unmount();
    render(<MediaTimeline label="紹介の動画" duration={20} tracks={WAVES} />);
    expect(document.querySelectorAll('div.g-media-timeline-clip > .g-media-timeline-wave')).toHaveLength(1);
  });

  it('U-77 端を引いている間は、山を時間に留める（伸ばした所は空き、縮めた所は枠の外へ出る）。引き終えたら、渡された山を幅いっぱいに描く', () => {
    render(<Editor tracks={WAVES} />);
    fireEvent.click(clip(/^語り/));
    const end = screen.getByRole('slider', { name: '範囲の終わり' });
    // 2〜6 秒のクリップを、次のクリップ（8 秒）まで伸ばす: 山は、元の 4 秒ぶん（幅の 3 分の 2）に留まる
    fireEvent.input(end, { target: { value: '9' } });
    expect(wave(/^語り/)?.style.getPropertyValue('--g-wave-shift')).toBe('0');
    expect(wave(/^語り/)?.style.getPropertyValue('--g-wave-scale')).toBe('0.666667');
    fireEvent.change(end, { target: { value: '9' } });
    expect(clip(/^語り/)).toHaveAccessibleName('語り、2 秒〜8 秒');
    expect(wave(/^語り/)?.style.getPropertyValue('--g-wave-scale')).toBe('');
    // 始めの端を 5 秒へ縮める（6 秒の長さが 3 秒に）: 山は 2 倍の幅になり、前の半分が枠の外へ出る
    const start = screen.getByRole('slider', { name: '範囲の始め' });
    fireEvent.input(start, { target: { value: '5' } });
    expect(wave(/^語り/)?.style.getPropertyValue('--g-wave-shift')).toBe('-1');
    expect(wave(/^語り/)?.style.getPropertyValue('--g-wave-scale')).toBe('2');
    // 引き終えたら、置き場所を書かない
    fireEvent.change(start, { target: { value: '5' } });
    expect(wave(/^語り/)?.style.getPropertyValue('--g-wave-scale')).toBe('');
  });

  it('U-77 slicePeaks は、全体の山から、使っている所だけを切り出す（外は切り捨て、同じ所なら同じ配列を返す）', () => {
    const peaks = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
    // 8 秒の素材の、1 秒目から 4 秒ぶん
    expect(slicePeaks(peaks, 8, 1, 4)).toEqual([0.1, 0.2, 0.3, 0.4]);
    expect(slicePeaks(peaks, 8, 1, 4)).toBe(slicePeaks(peaks, 8, 1, 4));
    // 山の数と秒が合わなくても、割合で切る（16 秒の素材なら、山 1 つが 2 秒）
    expect(slicePeaks(peaks, 16, 4, 8)).toEqual([0.2, 0.3, 0.4, 0.5]);
    // 素材の外は切り捨てる。長さの分からない素材は、空
    expect(slicePeaks(peaks, 8, 6, 10)).toEqual([0.6, 0.7]);
    expect(slicePeaks(peaks, 8, -2, 3)).toEqual([0]);
    expect(slicePeaks(peaks, 8, 9, 2)).toEqual([]);
    expect(slicePeaks(peaks, 0, 0, 4)).toEqual([]);
    // 別の山の並びには、別の控え
    expect(slicePeaks([...peaks], 8, 1, 4)).not.toBe(slicePeaks(peaks, 8, 1, 4));
  });

  it('U-77 slicePeaks の控えは、素材ごとに直近の 64 件まで（古い範囲は捨て、使い続けている範囲は同じ配列のまま）', () => {
    const peaks = Array.from({ length: 200 }, (_, index) => index / 200);
    const kept = slicePeaks(peaks, 200, 0, 10);
    const dropped = slicePeaks(peaks, 200, 1, 10);
    // 端を引いて、別の範囲を 100 通り切り出す。その間も、描くたびに切り出される範囲（kept）は、同じ配列のまま
    for (let from = 2; from < 102; from += 1) {
      slicePeaks(peaks, 200, from, 10);
      expect(slicePeaks(peaks, 200, 0, 10)).toBe(kept);
    }
    // 使われなくなった範囲は捨てている（もう一度頼まれたら、同じ中身を切り出し直す）
    expect(slicePeaks(peaks, 200, 1, 10)).not.toBe(dropped);
    expect(slicePeaks(peaks, 200, 1, 10)).toEqual(dropped);
    expect(slicePeaks(peaks, 200, 101, 10)).toBe(slicePeaks(peaks, 200, 101, 10));
  });

  it('U-77 波形は名前の下に敷き、名前と重ねない。下の操作を塞がず、強制カラーでも残る', () => {
    expect(css).toMatch(/\.g-media-timeline \{[^}]*--g-tl-wave: calc\(\(var\(--g-tl-track\) - 8px\) \* 0\.45\);/);
    expect(css).toContain('.g-media-timeline-clip:has(> .g-media-timeline-wave) { padding-block-end: var(--g-tl-wave); }');
    const rule = /\.g-media-timeline-wave \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(rule).toContain('position: absolute;');
    expect(rule).toContain('inset-block-end: 0;');
    // ずれと倍率は、枠を含む幅（100% + 2px）に掛ける
    expect(rule).toContain('inset-inline-start: calc((100% + 2px) * var(--g-wave-shift, 0));');
    expect(rule).toContain('inline-size: calc((100% + 2px) * var(--g-wave-scale, 1) - 2px);');
    expect(css).toMatch(/\.g-media-timeline-clip \{[^}]*border: 1px solid/);
    // 縮めている間は、幅がクリップを越える。利用側のリセット（svg { max-width: 100% }）に切り詰めさせない
    expect(rule).toContain('max-inline-size: none;');
    expect(rule).toContain('block-size: var(--g-tl-wave);');
    expect(rule).toContain('fill: var(--g-clip-color, var(--g-accent));');
    expect(rule).toContain('pointer-events: none;');
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('.g-media-timeline-wave { fill: CanvasText; }');
    expect(forced).toContain('.g-media-timeline-clip[aria-pressed="true"] > .g-media-timeline-wave { fill: HighlightText; }');
  });
});
