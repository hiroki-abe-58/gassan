/**
 * 動画の編集のページ（P-71）と、編集の値を作り直す計算。
 *
 * jsdom は、動画を再生せず、テキストトラックも持たない。再生位置は currentTime を書いて timeupdate を送り、
 * 字幕の重ね書きは、テキストトラックを差し替えて確かめる。並び方と、本物のポインタでの操作は、ヘッドレス Chrome で確かめる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GassanProvider, SiteProvider, VideoEditorPage, englishLabels, englishTemplateLabels, type VideoEditorMedia, type VideoProject } from '../src';
import { addMarker, addMedia, bindMedia, cueClips, moveCue, placeClip, removeClip, splitClip, splitCue } from '../src/internal/video-project';

const templatesCss = readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const MEDIA: VideoEditorMedia[] = [
  { id: 'sea', title: '海', duration: 8, group: 'video', color: 'var(--g-accent)' },
  { id: 'song', title: '曲', duration: 40, group: 'audio' },
];
/** 音の山を持つ素材（8 秒に、山が 8 つ）。 */
const WAVE_MEDIA = { ...(MEDIA[0] as VideoEditorMedia), peaks: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7] };

const PROJECT: VideoProject = {
  tracks: [
    {
      id: 'video',
      title: '映像',
      group: 'video',
      clips: [
        // 8 秒の素材の、1 秒目から 4 秒ぶんを使っている（後ろに 3 秒残っている）
        { id: 'a', title: '冒頭', start: 0, duration: 4, mediaId: 'sea', offset: 1 },
        { id: 'b', title: '本編', start: 10, duration: 6 },
      ],
    },
    { id: 'music', title: '音楽', group: 'audio', clips: [{ id: 'bgm', title: 'BGM', start: 2, duration: 6 }] },
  ],
  captions: [
    { id: 'c1', start: 1, end: 3, text: 'こんにちは' },
    { id: 'c2', start: 5, end: 7, text: '' },
  ],
  markers: [{ id: 'marker-1', time: 5, title: '章 1' }],
};

type Props = Partial<Parameters<typeof VideoEditorPage>[0]>;

function mount(props: Props = {}) {
  const onSave = vi.fn();
  const onValueChange = vi.fn<(project: VideoProject) => void>();
  const view = render(<VideoEditorPage title="紹介の動画" src="/sample.mp4" duration={30} media={MEDIA} defaultValue={PROJECT} onSave={onSave} onValueChange={onValueChange} {...props} />);
  return { ...view, onSave, onValueChange };
}

const button = (name: string | RegExp): HTMLElement => screen.getByRole('button', { name });
const timeline = (): HTMLElement => screen.getByRole('group', { name: 'タイムライン' });
const clip = (name: RegExp): HTMLElement => within(timeline()).getByRole('button', { name });
const lane = (name: string): string[] =>
  within(within(timeline()).getByRole('list', { name }))
    .getAllByRole('button')
    .map((node) => node.getAttribute('aria-label') ?? '');
const inspector = (): HTMLElement => screen.getByRole('group', { name: '選んでいる物' });
const pageStatus = (): string | null | undefined => document.querySelector('.g-video-editor > [role="status"]')?.textContent;
const last = (fn: ReturnType<typeof vi.fn<(project: VideoProject) => void>>): VideoProject => fn.mock.calls.at(-1)?.[0] as VideoProject;
const video = (): HTMLVideoElement => {
  const element = document.querySelector('video');
  if (!element) throw new Error('video not found');
  return element;
};
/** 再生位置を動かす（タイムラインの目盛りの帯）。 */
const seek = (to: number): void => {
  fireEvent.change(within(timeline()).getByRole('slider', { name: '再生位置' }), { target: { value: String(to) } });
};
const nudge = (target: HTMLElement, key: string): void => {
  fireEvent.keyDown(target, { key, altKey: true });
};
const trim = (name: string, value: number): void => {
  const range = within(timeline()).getByRole('slider', { name });
  fireEvent.input(range, { target: { value: String(value) } });
  fireEvent.change(range, { target: { value: String(value) } });
};

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLMediaElement.prototype, 'addTextTrack');
});

describe('動画の編集の値 / P-71', () => {
  it('P-71 placeClip は、動かしたクリップを置いた先のトラックへ移し、始めの端を引いたときは、素材の頭出しも同じだけ動かす', () => {
    const [first] = PROJECT.tracks;
    const moved = placeClip(PROJECT.tracks, { clip: { id: 'b' }, trackId: 'video', start: 20, duration: 6, kind: 'move' });
    expect(moved[0]?.clips.find((item) => item.id === 'b')).toEqual({ id: 'b', title: '本編', start: 20, duration: 6 });
    // 変わらないトラックは、同じ値のまま返す
    expect(moved[1]).toBe(PROJECT.tracks[1]);
    // 始めの端を 1.5 秒後ろへ: 頭出しは 1 → 2.5
    const trimmed = placeClip(PROJECT.tracks, { clip: { id: 'a' }, trackId: 'video', start: 1.5, duration: 2.5, kind: 'start' });
    expect(trimmed[0]?.clips.find((item) => item.id === 'a')).toEqual({ id: 'a', title: '冒頭', start: 1.5, duration: 2.5, mediaId: 'sea', offset: 2.5 });
    // 終わりの端では、頭出しは動かない
    const ended = placeClip(PROJECT.tracks, { clip: { id: 'a' }, trackId: 'video', start: 0, duration: 6, kind: 'end' });
    expect(ended[0]?.clips.find((item) => item.id === 'a')).toMatchObject({ start: 0, duration: 6, offset: 1 });
    // 別のトラックへ
    const across = placeClip([...PROJECT.tracks, { id: 'video-2', title: '映像 2', group: 'video', clips: [] }], { clip: { id: 'b' }, trackId: 'video-2', start: 10, duration: 6, kind: 'move' });
    expect(across.map((track) => track.clips.map((item) => item.id))).toEqual([['a'], ['bgm'], ['b']]);
    // 無いクリップなら、何も変えない
    expect(placeClip(PROJECT.tracks, { clip: { id: 'x' }, trackId: 'video', start: 0, duration: 1, kind: 'move' })).toEqual(PROJECT.tracks);
    expect(first?.clips).toHaveLength(2);
  });

  it('P-71 splitClip は、後ろの半分に、重ならない id と、進めた頭出しを付ける。removeClip は、その id のクリップだけを外す', () => {
    const split = splitClip(PROJECT.tracks, { clip: { id: 'a' }, trackId: 'video', at: 2.5 });
    expect(split[0]?.clips.slice(0, 2)).toEqual([
      { id: 'a', title: '冒頭', start: 0, duration: 2.5, mediaId: 'sea', offset: 1 },
      { id: 'a-1', title: '冒頭', start: 2.5, duration: 1.5, mediaId: 'sea', offset: 3.5 },
    ]);
    // もう一度分けても、id は重ならない
    const again = splitClip(split, { clip: { id: 'a' }, trackId: 'video', at: 1 });
    expect(again[0]?.clips.map((item) => item.id)).toEqual(['a', 'a-2', 'a-1', 'b']);
    expect(removeClip(again, 'a-2')[0]?.clips.map((item) => item.id)).toEqual(['a', 'a-1', 'b']);
  });

  it('P-71 addMedia は、同じ組で鍵の無いトラックの、再生位置にいちばん近い空きへ足す。置ける所が無ければ null', () => {
    const [sea, song] = MEDIA;
    if (!sea || !song) throw new Error('media not found');
    // 0 秒の近くは 4〜10 秒の空き（6 秒）しか無く、8 秒の素材は入らない。16 秒から後ろに置く
    const placed = addMedia(PROJECT.tracks, sea, 0, 30);
    expect(placed?.id).toBe('sea-1');
    expect(placed?.track.id).toBe('video');
    expect(placed?.tracks[0]?.clips.at(-1)).toEqual({ id: 'sea-1', title: '海', start: 16, duration: 8, mediaId: 'sea', offset: 0, color: 'var(--g-accent)' });
    // 同じ組のトラックが 2 本あれば、近くに置ける方へ
    const two = [...PROJECT.tracks, { id: 'video-2', title: '映像 2', group: 'video', clips: [] }];
    expect(addMedia(two, sea, 3, 30)).toMatchObject({ id: 'sea-1', track: { id: 'video-2' } });
    expect(addMedia(two, sea, 3, 30)?.tracks[2]?.clips[0]).toMatchObject({ start: 3 });
    // 鍵の掛かったトラックと、ほかの組のトラックには置かない。全体より長い素材も置けない
    expect(addMedia([{ id: 'v', title: '映像', group: 'video', locked: true, clips: [] }], sea, 0, 30)).toBeNull();
    expect(addMedia([{ id: 'v', title: '音', group: 'audio', clips: [] }], sea, 0, 30)).toBeNull();
    expect(addMedia(PROJECT.tracks, song, 0, 30)).toBeNull();
  });

  it('P-71 bindMedia は、素材の分かっているクリップにだけ、端を伸ばせる長さ（頭出しと、素材の残り）を付ける', () => {
    const bound = bindMedia(PROJECT.tracks, MEDIA);
    expect(bound[0]?.clips[0]).toEqual({ id: 'a', title: '冒頭', start: 0, duration: 4, mediaId: 'sea', offset: 1, trimLimit: { start: 1, end: 3 } });
    expect(bound[0]?.clips[1]).toEqual({ id: 'b', title: '本編', start: 10, duration: 6 });
    // 素材より長いクリップ（素材を差し替えた後など）でも、残りは負にしない
    expect(bindMedia([{ id: 'v', title: '映像', clips: [{ id: 'x', title: '長い', start: 0, duration: 12, mediaId: 'sea' }] }], MEDIA)[0]?.clips[0]).toMatchObject({ trimLimit: { start: 0, end: 0 } });
  });

  it('P-71 bindMedia は、素材に音の山があれば、クリップが使っている所だけを切り出して付ける（描くたびに呼んでも、同じ配列を返す）', () => {
    // 8 秒の素材に、山が 8 つ（1 秒に 1 つ）
    const media = [WAVE_MEDIA, MEDIA[1] as VideoEditorMedia];
    const bound = bindMedia(PROJECT.tracks, media);
    // 1 秒目から 4 秒ぶん
    expect(bound[0]?.clips[0]?.peaks).toEqual([0.1, 0.2, 0.3, 0.4]);
    expect(bound[0]?.clips[1]).not.toHaveProperty('peaks');
    expect(bindMedia(PROJECT.tracks, media)[0]?.clips[0]?.peaks).toBe(bound[0]?.clips[0]?.peaks);
  });

  it('P-71 字幕の行は、時間の正しい行だけがクリップになる。動かすと時間が変わり、分けると、同じ文の 2 行になる', () => {
    const cues = [...PROJECT.captions, { id: 'c3', start: 9, end: 9, text: '逆' }, { id: 'c4', start: 12, end: 14, text: '  二行の\n字幕  ' }];
    expect(cueClips(cues, 'caption:', '（文なし）')).toEqual([
      { id: 'caption:c1', title: 'こんにちは', start: 1, duration: 2 },
      { id: 'caption:c2', title: '（文なし）', start: 5, duration: 2 },
      { id: 'caption:c4', title: '二行の 字幕', start: 12, duration: 2 },
    ]);
    expect(moveCue(PROJECT.captions, 'c1', 1.1, 2.4)[0]).toEqual({ id: 'c1', start: 1.1, end: 3.5, text: 'こんにちは' });
    expect(splitCue(PROJECT.captions, 'c1', 2)).toEqual([
      { id: 'c1', start: 1, end: 2, text: 'こんにちは' },
      { id: 'c1-1', start: 2, end: 3, text: 'こんにちは' },
      { id: 'c2', start: 5, end: 7, text: '' },
    ]);
  });

  it('P-71 addMarker は、使われていない番号で id と名前を作る', () => {
    const added = addMarker(PROJECT.markers, 12, (serial) => `マーカー ${String(serial)}`);
    expect(added).toEqual({ id: 'marker-2', markers: [...PROJECT.markers, { id: 'marker-2', time: 12, title: 'マーカー 2' }] });
    // 消した番号は、また使う
    expect(addMarker([{ id: 'marker-2', time: 1, title: 'B' }], 3, (serial) => `M${String(serial)}`).id).toBe('marker-1');
  });
});

describe('動画の編集 / P-71', () => {
  it('P-71 見出し・元に戻す・やり直す・保存・試写・素材と字幕のタブ・タイムライン・選んだ物を直す所を出す', () => {
    mount({ description: '切って、並べて、字幕を付ける。' });
    expect(screen.getByRole('heading', { level: 1, name: '紹介の動画' })).toBeInTheDocument();
    expect(screen.getByText('切って、並べて、字幕を付ける。')).toBeInTheDocument();
    // 戻すものが無い間は、押せないことを伝える（フォーカスは残す）
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    expect(button('やり直す')).toHaveAttribute('aria-disabled', 'true');
    expect(button('保存')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: '試写' })).toContainElement(video());
    expect(video()).toHaveAttribute('src', '/sample.mp4');
    const tabs = within(screen.getByRole('tablist', { name: '素材と字幕' })).getAllByRole('tab');
    expect(tabs.map((node) => node.textContent)).toEqual(['素材', '字幕']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    // 素材の一覧: 名前・長さ（読み上げは「8 秒」）・足すボタン（名前に、見える字「足す」を含む）
    const items = within(screen.getByRole('tabpanel', { name: '素材' })).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['海0:088 秒足す', '曲0:4040 秒足す']);
    expect(within(items[0] as HTMLElement).getByRole('button', { name: '「海」をタイムラインに足す' })).toHaveTextContent('足す');
    // タイムライン: 字幕のトラックが先頭。文の無い字幕にも、名前がある
    expect(within(timeline()).getAllByRole('list').map((node) => node.getAttribute('aria-label'))).toEqual(['マーカー', '字幕', '映像', '音楽']);
    expect(lane('字幕')).toEqual(['こんにちは、1 秒〜3 秒', '（文なし）、5 秒〜7 秒']);
    expect(lane('映像')).toEqual(['冒頭、0 秒〜4 秒', '本編、10 秒〜16 秒']);
    expect(lane('マーカー')).toEqual(['章 1、5 秒']);
    expect(within(timeline()).getByRole('slider', { name: '再生位置' })).toHaveAttribute('max', '30');
    // 何も選んでいない間は、案内を出す
    expect(within(inspector()).getByRole('heading', { level: 2, name: '選んでいる物' })).toBeInTheDocument();
    expect(inspector()).toHaveTextContent('クリップかマーカーを選ぶと、ここで直せます。');
    expect(inspector()).toHaveAttribute('tabindex', '-1');
  });

  it('P-71 何も選んでいない間の案内は、句で折る（狭い幅で、句の途中で折り返さない）', () => {
    mount({});
    expect(inspector().querySelector('.g-edit-hint .g-phrase')).not.toBeNull();
  });

  it('P-71 media を渡さなければ、タブを出さず、字幕の編集だけを出す。初めの値を省くと、空から始める', () => {
    mount({ media: undefined, defaultValue: undefined });
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: '字幕' })).toHaveTextContent('字幕はまだありません');
    expect(within(timeline()).getAllByRole('list').map((node) => node.getAttribute('aria-label'))).toEqual(['マーカー', '字幕']);
    expect(within(timeline()).queryAllByRole('listitem')).toHaveLength(0);
  });

  it('P-71 素材の「足す」は、再生位置にいちばん近い空きへクリップを足して、選び、読み上げる', () => {
    const { onValueChange } = mount();
    seek(17);
    fireEvent.click(button('「海」をタイムラインに足す'));
    expect(lane('映像')).toEqual(['冒頭、0 秒〜4 秒', '本編、10 秒〜16 秒', '海、17 秒〜25 秒']);
    expect(last(onValueChange).tracks[0]?.clips.at(-1)).toEqual({ id: 'sea-1', title: '海', start: 17, duration: 8, mediaId: 'sea', offset: 0, color: 'var(--g-accent)' });
    expect(pageStatus()).toBe('「海」を 映像 に足しました');
    // 足したクリップを選ぶ（名前を、すぐ直せる）
    expect(clip(/^海/)).toHaveAttribute('aria-pressed', 'true');
    expect(within(inspector()).getByRole('textbox', { name: /^クリップの名前/ })).toHaveValue('海');
    // 1 回で戻る
    fireEvent.click(button('元に戻す'));
    expect(lane('映像')).toEqual(['冒頭、0 秒〜4 秒', '本編、10 秒〜16 秒']);
    expect(inspector()).toHaveTextContent('クリップかマーカーを選ぶと、ここで直せます。');
  });

  it('P-71 置ける空きが無ければ、理由をページの上に出して、値は変えない。次に変えたときに、理由を消す', () => {
    const { onValueChange } = mount();
    fireEvent.click(button('「曲」をタイムラインに足す'));
    expect(screen.getByRole('alert')).toHaveTextContent('「曲」を置ける空きがありません。クリップを動かすか、短くしてください。');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    nudge(clip(/^本編/), 'ArrowRight');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('P-71 クリップを動かすと、値を知らせる。キーで続けて動かした分は 1 回で戻り、戻す・やり直すは結果を読み上げる', () => {
    const { onValueChange } = mount();
    nudge(clip(/^本編/), 'ArrowRight');
    nudge(clip(/^本編/), 'ArrowRight');
    nudge(clip(/^本編/), 'ArrowRight');
    expect(last(onValueChange).tracks[0]?.clips.find((item) => item.id === 'b')).toEqual({ id: 'b', title: '本編', start: 10.3, duration: 6 });
    // 字幕とマーカーは、同じ値のまま
    expect(last(onValueChange).captions).toBe(PROJECT.captions);
    expect(last(onValueChange).markers).toBe(PROJECT.markers);
    expect(pageStatus()).toBe('');
    // 別のクリップを動かすと、別の 1 回
    nudge(clip(/^BGM/), 'ArrowLeft');
    fireEvent.click(button('元に戻す'));
    expect(pageStatus()).toBe('元に戻しました');
    expect(lane('音楽')).toEqual(['BGM、2 秒〜8 秒']);
    expect(lane('映像')).toEqual(['冒頭、0 秒〜4 秒', '本編、10.3 秒〜16.3 秒']);
    fireEvent.click(button('元に戻す'));
    expect(lane('映像')).toEqual(['冒頭、0 秒〜4 秒', '本編、10 秒〜16 秒']);
    expect(last(onValueChange).tracks).toEqual(PROJECT.tracks);
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(button('やり直す'));
    expect(pageStatus()).toBe('やり直しました');
    expect(lane('映像')).toEqual(['冒頭、0 秒〜4 秒', '本編、10.3 秒〜16.3 秒']);
    // 戻してから変えると、やり直す先は消える
    fireEvent.click(button('元に戻す'));
    nudge(clip(/^本編/), 'ArrowLeft');
    expect(button('やり直す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('P-71 素材のクリップは、素材の外へは伸ばせない。始めの端を引くと、素材の頭出しも動く', () => {
    const { onValueChange } = mount();
    const first = (): unknown => last(onValueChange).tracks[0]?.clips.find((item) => item.id === 'a');
    fireEvent.click(clip(/^冒頭/));
    // 後ろに残っているのは 3 秒。次のクリップ（10 秒）までは伸びない
    trim('範囲の終わり', 9);
    expect(first()).toEqual({ id: 'a', title: '冒頭', start: 0, duration: 7, mediaId: 'sea', offset: 1 });
    expect(lane('映像')[0]).toBe('冒頭、0 秒〜7 秒');
    // 始めの端を 2 秒後ろへ: 頭出しは 1 → 3
    trim('範囲の始め', 2);
    expect(first()).toEqual({ id: 'a', title: '冒頭', start: 2, duration: 5, mediaId: 'sea', offset: 3 });
    // 値に、端を伸ばせる長さ（描くときに付ける分）は残さない
    expect(first()).not.toHaveProperty('trimLimit');
    // 素材の分からないクリップは、隣か端まで伸ばせる
    fireEvent.click(clip(/^本編/));
    trim('範囲の終わり', 30);
    expect(lane('映像')[1]).toBe('本編、10 秒〜30 秒');
    // 引いて変えた分は、1 回ずつ戻る
    fireEvent.click(button('元に戻す'));
    fireEvent.click(button('元に戻す'));
    expect(lane('映像')).toEqual(['冒頭、0 秒〜7 秒', '本編、10 秒〜16 秒']);
  });

  it('P-71 素材に音の山があれば、クリップに、使っている所の波形を描く。端を引き終えると、新しい所の波形に替わる（値には残さない）', () => {
    const { onValueChange } = mount({ media: [WAVE_MEDIA, MEDIA[1] as VideoEditorMedia] });
    const wave = (name: RegExp): string | null | undefined => clip(name).querySelector('.g-media-timeline-wave')?.getAttribute('viewBox');
    // 8 秒の素材（山が 8 つ）の、1 秒目から 4 秒ぶん
    expect(wave(/^冒頭/)).toBe('0 0 4 2');
    // 素材の分からないクリップと、山の無い素材のクリップには、描かない
    expect(wave(/^本編/)).toBeUndefined();
    fireEvent.click(clip(/^冒頭/));
    trim('範囲の終わり', 6);
    expect(wave(/^冒頭/)).toBe('0 0 6 2');
    expect(last(onValueChange).tracks[0]?.clips[0]).not.toHaveProperty('peaks');
  });

  it('P-71 「再生位置で分割」は、クリップを 2 つに分ける。「クリップを削除」と Delete は、クリップを消して、選択を外す', () => {
    const { onValueChange } = mount();
    fireEvent.click(clip(/^冒頭/));
    seek(2.5);
    fireEvent.click(button('再生位置で分割'));
    expect(lane('映像')).toEqual(['冒頭、0 秒〜2.5 秒', '冒頭、2.5 秒〜4 秒', '本編、10 秒〜16 秒']);
    expect(last(onValueChange).tracks[0]?.clips.map((item) => [item.id, item.offset])).toEqual([
      ['a', 1],
      ['a-1', 3.5],
      ['b', undefined],
    ]);
    fireEvent.click(button('クリップを削除'));
    expect(lane('映像')).toEqual(['冒頭、2.5 秒〜4 秒', '本編、10 秒〜16 秒']);
    expect(inspector()).toHaveTextContent('クリップかマーカーを選ぶと、ここで直せます。');
    fireEvent.keyDown(clip(/^本編/), { key: 'Delete' });
    expect(lane('映像')).toEqual(['冒頭、2.5 秒〜4 秒']);
    expect(last(onValueChange).tracks.map((track) => track.clips.map((item) => item.id))).toEqual([['a-1'], ['bgm']]);
    // 分ける・消すは、1 回ずつ戻る
    fireEvent.click(button('元に戻す'));
    fireEvent.click(button('元に戻す'));
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).tracks).toEqual(PROJECT.tracks);
  });

  it('P-71 字幕のクリップを動かす・分ける・消すと、字幕の行が変わる（ほかのトラックへは移せない）', () => {
    const { onValueChange } = mount();
    nudge(clip(/^こんにちは/), 'ArrowRight');
    expect(last(onValueChange).captions[0]).toEqual({ id: 'c1', start: 1.1, end: 3.1, text: 'こんにちは' });
    expect(last(onValueChange).tracks).toBe(PROJECT.tracks);
    // ↓ で、映像のトラックへは落ちない
    nudge(clip(/^こんにちは/), 'ArrowDown');
    expect(lane('字幕')).toEqual(['こんにちは、1.1 秒〜3.1 秒', '（文なし）、5 秒〜7 秒']);
    expect(lane('映像')).toHaveLength(2);
    // 終わりの端を引くと、消す時間が変わる
    fireEvent.click(clip(/^こんにちは/));
    trim('範囲の終わり', 4);
    expect(last(onValueChange).captions[0]).toEqual({ id: 'c1', start: 1.1, end: 4, text: 'こんにちは' });
    seek(2);
    fireEvent.click(button('再生位置で分割'));
    expect(last(onValueChange).captions).toEqual([
      { id: 'c1', start: 1.1, end: 2, text: 'こんにちは' },
      { id: 'c1-1', start: 2, end: 4, text: 'こんにちは' },
      { id: 'c2', start: 5, end: 7, text: '' },
    ]);
    fireEvent.keyDown(clip(/^（文なし）/), { key: 'Backspace' });
    expect(last(onValueChange).captions.map((cue) => cue.id)).toEqual(['c1', 'c1-1']);
    expect(lane('字幕')).toEqual(['こんにちは、1.1 秒〜2 秒', 'こんにちは、2 秒〜4 秒']);
  });

  it('P-71 字幕のタブで直すと、タイムラインのクリップも変わる。字幕のクリップを選ぶと、文をその場で直せる', () => {
    const { onValueChange } = mount();
    fireEvent.click(screen.getByRole('tab', { name: '字幕' }));
    const editor = screen.getByRole('group', { name: '字幕' });
    const row = within(editor).getByRole('group', { name: '字幕 2' });
    fireEvent.change(within(row).getByRole('textbox', { name: '本文' }), { target: { value: 'ようこそ' } });
    fireEvent.change(within(row).getByRole('textbox', { name: '本文' }), { target: { value: 'ようこそ。' } });
    expect(lane('字幕')).toEqual(['こんにちは、1 秒〜3 秒', 'ようこそ。、5 秒〜7 秒']);
    // 字幕の編集の「足す」は、再生位置に行を作る
    seek(12);
    fireEvent.click(within(editor).getByRole('button', { name: '字幕を足す' }));
    expect(last(onValueChange).captions).toHaveLength(3);
    expect(last(onValueChange).captions[2]).toMatchObject({ start: 12, text: '' });
    expect(lane('字幕')).toHaveLength(3);
    // 字幕のクリップを選ぶと、「字幕の文」の欄が出る（クリップの名前の欄ではない）
    fireEvent.click(clip(/^こんにちは/));
    const text = within(inspector()).getByRole('textbox', { name: /^字幕の文/ });
    expect(text).toHaveValue('こんにちは');
    expect(within(inspector()).queryByRole('textbox', { name: /^クリップの名前/ })).not.toBeInTheDocument();
    fireEvent.change(text, { target: { value: 'こんにちは、みなさん' } });
    expect(last(onValueChange).captions[0]).toEqual({ id: 'c1', start: 1, end: 3, text: 'こんにちは、みなさん' });
    expect(within(screen.getByRole('group', { name: '字幕 1' })).getByRole('textbox', { name: '本文' })).toHaveValue('こんにちは、みなさん');
    // 戻す順: 選んだ欄の文 → 足した行 → 同じ欄に続けて打った分（1 回）
    fireEvent.click(button('元に戻す'));
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).captions).toHaveLength(2);
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).captions).toEqual(PROJECT.captions);
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('P-71 試写に、いまの字幕を重ねる（文の無い行と、時間が逆の行は出さない）。字幕を変えると、書き直す', () => {
    class Cue {
      constructor(
        readonly startTime: number,
        readonly endTime: number,
        readonly text: string,
      ) {}
    }
    const cues: Cue[] = [];
    const track = {
      mode: 'disabled',
      cues,
      addCue: (cue: Cue) => void cues.push(cue),
      removeCue: (cue: Cue) => void cues.splice(cues.indexOf(cue), 1),
    };
    const addTextTrack = vi.fn(() => track);
    vi.stubGlobal('VTTCue', Cue);
    Object.defineProperty(HTMLMediaElement.prototype, 'addTextTrack', { configurable: true, value: addTextTrack });
    mount({ defaultValue: { ...PROJECT, captions: [...PROJECT.captions, { id: 'c3', start: 9, end: 8, text: '逆' }] } });
    expect(addTextTrack).toHaveBeenCalledTimes(1);
    expect(addTextTrack).toHaveBeenCalledWith('captions', '字幕');
    expect(track.mode).toBe('showing');
    expect(cues.map((cue) => [cue.startTime, cue.endTime, cue.text])).toEqual([[1, 3, 'こんにちは']]);
    nudge(clip(/^こんにちは/), 'ArrowRight');
    fireEvent.click(clip(/^（文なし）/));
    fireEvent.change(within(inspector()).getByRole('textbox', { name: /^字幕の文/ }), { target: { value: 'ようこそ' } });
    expect(cues.map((cue) => [cue.startTime, cue.endTime, cue.text])).toEqual([
      [1.1, 3.1, 'こんにちは'],
      [5, 7, 'ようこそ'],
    ]);
    // トラックは、1 本を使い回す
    expect(addTextTrack).toHaveBeenCalledTimes(1);
  });

  it('P-71 再生が進むと、タイムラインと字幕の印が付いていく。タイムライン・字幕・マーカーから、試写の位置を動かせる', () => {
    mount();
    video().currentTime = 2.4;
    fireEvent.timeUpdate(video());
    expect(within(timeline()).getByRole('slider', { name: '再生位置' })).toHaveValue('2.4');
    fireEvent.click(screen.getByRole('tab', { name: '字幕' }));
    expect(screen.getByRole('group', { name: '字幕 1' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('group', { name: '字幕 2' })).not.toHaveAttribute('aria-current');
    seek(12.5);
    expect(video().currentTime).toBe(12.5);
    fireEvent.click(within(screen.getByRole('group', { name: '字幕 2' })).getByRole('button', { name: 'ここへ移動' }));
    expect(video().currentTime).toBe(5);
    expect(screen.getByRole('group', { name: '字幕 2' })).toHaveAttribute('aria-current', 'true');
    // マーカーを押すと、そこへ動いて、マーカーを選ぶ
    seek(20);
    fireEvent.click(clip(/^章 1/));
    expect(video().currentTime).toBe(5);
    expect(within(inspector()).getByRole('textbox', { name: /^マーカーの名前/ })).toHaveValue('章 1');
  });

  it('P-71 「マーカーを付ける」は、再生位置に番号の名前で付けて、選ぶ。名前と時間を直せ、続けて打った分は 1 回で戻る', () => {
    const { onValueChange } = mount();
    seek(12);
    fireEvent.click(button('マーカーを付ける'));
    expect(last(onValueChange).markers).toEqual([...PROJECT.markers, { id: 'marker-2', time: 12, title: 'マーカー 2' }]);
    expect(lane('マーカー')).toEqual(['章 1、5 秒', 'マーカー 2、12 秒']);
    const name = within(inspector()).getByRole('textbox', { name: /^マーカーの名前/ });
    expect(name).toHaveValue('マーカー 2');
    fireEvent.change(name, { target: { value: '撮' } });
    fireEvent.change(name, { target: { value: '撮り直し' } });
    expect(lane('マーカー')).toEqual(['章 1、5 秒', '撮り直し、12 秒']);
    const at = within(inspector()).getByRole('spinbutton', { name: '時間' });
    expect(at).toHaveValue(12);
    expect(at).toHaveAttribute('max', '30');
    expect(at).toHaveAttribute('step', '0.1');
    expect(at.closest('.g-number')).toHaveTextContent('秒');
    fireEvent.change(at, { target: { value: '14.5' } });
    expect(last(onValueChange).markers[1]).toEqual({ id: 'marker-2', time: 14.5, title: '撮り直し' });
    // 長さの外の値は、中に収める。空にしても、値は変えない
    fireEvent.change(at, { target: { value: '45' } });
    expect(last(onValueChange).markers[1]?.time).toBe(30);
    const calls = onValueChange.mock.calls.length;
    fireEvent.change(at, { target: { value: '' } });
    expect(onValueChange).toHaveBeenCalledTimes(calls);
    // 戻す順: 時間（続けた分は 1 回）→ 名前（続けた分は 1 回）→ 付けたこと
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).markers[1]).toEqual({ id: 'marker-2', time: 12, title: '撮り直し' });
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).markers[1]?.title).toBe('マーカー 2');
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).markers).toEqual(PROJECT.markers);
    // 選んでいたマーカーが無くなれば、案内に戻る
    expect(inspector()).toHaveTextContent('クリップかマーカーを選ぶと、ここで直せます。');
  });

  it('P-71 マーカーを動かすと時間が変わる。「マーカーを削除」は、消して、読み上げ、フォーカスを「選んでいる物」の枠へ移す', () => {
    const { onValueChange } = mount();
    const mark = clip(/^章 1/);
    nudge(mark, 'ArrowRight');
    nudge(clip(/^章 1/), 'ArrowRight');
    expect(last(onValueChange).markers).toEqual([{ id: 'marker-1', time: 5.2, title: '章 1' }]);
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).markers).toEqual(PROJECT.markers);
    fireEvent.click(clip(/^章 1/));
    const remove = within(inspector()).getByRole('button', { name: 'マーカーを削除' });
    remove.focus();
    fireEvent.click(remove);
    expect(last(onValueChange).markers).toEqual([]);
    expect(pageStatus()).toBe('「章 1」を削除しました');
    expect(inspector()).toHaveFocus();
    expect(inspector()).toHaveTextContent('クリップかマーカーを選ぶと、ここで直せます。');
    fireEvent.click(button('元に戻す'));
    expect(lane('マーカー')).toEqual(['章 1、5 秒']);
  });

  it('P-71 クリップを選ぶと、名前を直せる。マーカーを選ぶと、クリップの選択は外れる', () => {
    const { onValueChange } = mount();
    fireEvent.click(clip(/^本編/));
    const name = within(inspector()).getByRole('textbox', { name: /^クリップの名前/ });
    fireEvent.change(name, { target: { value: '本編 A' } });
    fireEvent.change(name, { target: { value: '本編 A-1' } });
    expect(lane('映像')[1]).toBe('本編 A-1、10 秒〜16 秒');
    expect(last(onValueChange).tracks[0]?.clips[1]).toEqual({ id: 'b', title: '本編 A-1', start: 10, duration: 6 });
    expect(clip(/^本編 A-1/)).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(clip(/^章 1/));
    expect(clip(/^本編 A-1/)).toHaveAttribute('aria-pressed', 'false');
    expect(within(inspector()).queryByRole('textbox', { name: /^クリップの名前/ })).not.toBeInTheDocument();
    // もう一度クリップを選ぶと、マーカーの欄は消える
    fireEvent.click(clip(/^BGM/));
    expect(within(inspector()).queryByRole('textbox', { name: /^マーカーの名前/ })).not.toBeInTheDocument();
    expect(within(inspector()).getByRole('textbox', { name: /^クリップの名前/ })).toHaveValue('BGM');
    // 続けて打った分は、1 回で戻る
    fireEvent.click(button('元に戻す'));
    expect(lane('映像')[1]).toBe('本編、10 秒〜16 秒');
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('P-71 保存は、いまの値を渡す。error を返すか、失敗すると、理由をページの上に出して、編集は残す', async () => {
    const onSave = vi.fn<(project: VideoProject) => undefined | { error: string } | Promise<never>>();
    mount({ onSave });
    nudge(clip(/^本編/), 'ArrowRight');
    onSave.mockReturnValueOnce({ error: '容量が足りません。' });
    fireEvent.click(button('保存'));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('容量が足りません。'));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0]?.[0].tracks[0]?.clips.find((item) => item.id === 'b')).toMatchObject({ start: 10.1 });
    expect(onSave.mock.calls[0]?.[0].captions).toBe(PROJECT.captions);
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    onSave.mockReturnValueOnce(Promise.reject(new Error('offline')));
    fireEvent.click(button('保存'));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('保存できませんでした。もう一度お試しください。'));
    expect(lane('映像')[1]).toBe('本編、10.1 秒〜16.1 秒');
    spy.mockRestore();
    // うまくいけば、理由を消す
    fireEvent.click(button('保存'));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('P-71 マーカーの時間の欄は、空にして打ち直せる（空の間は前の時間のまま。欄を離れると、いまの時間を見せる）', () => {
    const { onValueChange } = mount();
    fireEvent.click(clip(/^章 1/));
    const at = within(inspector()).getByRole('spinbutton', { name: '時間' });
    at.focus();
    // 消しても、欄に前の数が戻って来ない（戻ると、最後の 1 桁を消せず、打ち直せない）
    fireEvent.change(at, { target: { value: '' } });
    expect(at).toHaveValue(null);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(lane('マーカー')).toEqual(['章 1、5 秒']);
    fireEvent.change(at, { target: { value: '12' } });
    expect(at).toHaveValue(12);
    expect(last(onValueChange).markers[0]?.time).toBe(12);
    // 長さの外の値は、欄に残して、マーカーは端に寄せる。欄を離れたら、マーカーの時間を見せる
    fireEvent.change(at, { target: { value: '45' } });
    expect(at).toHaveValue(45);
    expect(last(onValueChange).markers[0]?.time).toBe(30);
    fireEvent.blur(at);
    expect(at).toHaveValue(30);
    // 空のまま離れても、マーカーの時間に戻る
    fireEvent.change(at, { target: { value: '' } });
    fireEvent.blur(at);
    expect(at).toHaveValue(30);
    expect(last(onValueChange).markers[0]?.time).toBe(30);
  });

  it('P-71 マーカーの時間が変わらない入力（終わりに張り付いたまま、外の値を打つ）は、履歴に積まない', () => {
    const { onValueChange } = mount({ defaultValue: { ...PROJECT, markers: [{ id: 'marker-1', time: 30, title: '終わり' }] } });
    fireEvent.click(clip(/^終わり/));
    fireEvent.change(within(inspector()).getByRole('spinbutton', { name: '時間' }), { target: { value: '300' } });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('P-71 同じ素材を続けて足す・元に戻すを続けて押すと、そのたびに読み上げる（同じ文でも、読み上げの節を作り直す）', () => {
    mount({ media: [{ id: 'jingle', title: '効果音', duration: 1, group: 'audio' }] });
    const status = (): Element | null => document.querySelector('.g-video-editor > [role="status"]');
    seek(20);
    fireEvent.click(button('「効果音」をタイムラインに足す'));
    expect(status()).toHaveTextContent('「効果音」を 音楽 に足しました');
    const first = status()?.firstElementChild;
    expect(first).toBeInstanceOf(HTMLElement);
    fireEvent.click(button('「効果音」をタイムラインに足す'));
    expect(lane('音楽')).toHaveLength(3);
    expect(status()).toHaveTextContent('「効果音」を 音楽 に足しました');
    expect(status()?.firstElementChild).not.toBe(first);
    fireEvent.click(button('元に戻す'));
    expect(status()).toHaveTextContent('元に戻しました');
    const undone = status()?.firstElementChild;
    fireEvent.click(button('元に戻す'));
    expect(status()).toHaveTextContent('元に戻しました');
    expect(status()?.firstElementChild).not.toBe(undone);
  });

  it('P-71 置ける空きが無い素材を続けて足すと、そのたびに理由を知らせる（同じ文でも、知らせの節を作り直す）', () => {
    mount();
    fireEvent.click(button('「曲」をタイムラインに足す'));
    const first = screen.getByRole('alert');
    fireEvent.click(button('「曲」をタイムラインに足す'));
    expect(screen.getByRole('alert')).toHaveTextContent('「曲」を置ける空きがありません。');
    expect(screen.getByRole('alert')).not.toBe(first);
  });

  it('P-71 保存の成功は、待つ間に出た別の理由（置ける空きが無い）を消さない', async () => {
    let settle: (result: undefined) => void = () => undefined;
    const onSave = vi.fn(() => new Promise<undefined>((done) => (settle = done)));
    mount({ onSave });
    fireEvent.click(button('保存'));
    fireEvent.click(button('「曲」をタイムラインに足す'));
    expect(screen.getByRole('alert')).toHaveTextContent('「曲」を置ける空きがありません。');
    await act(async () => {
      settle(undefined);
      await Promise.resolve();
    });
    await waitFor(() => expect(button('保存')).not.toHaveAttribute('aria-busy'));
    expect(screen.getByRole('alert')).toHaveTextContent('「曲」を置ける空きがありません。');
  });

  it('P-71 素材の「足す」は、刻みに乗らない再生位置（再生の途中）を、刻みにそろえて置く', () => {
    const { onValueChange } = mount();
    video().currentTime = 17.283412;
    fireEvent.timeUpdate(video());
    fireEvent.click(button('「海」をタイムラインに足す'));
    expect(last(onValueChange).tracks[0]?.clips.at(-1)).toMatchObject({ id: 'sea-1', start: 17.3, duration: 8 });
  });

  it('P-71 長さが 0 以下か、数でない素材は、足さない（置けない理由を出して、値は変えない）', () => {
    const [sea] = MEDIA;
    if (!sea) throw new Error('media not found');
    expect(addMedia(PROJECT.tracks, { ...sea, duration: 0 }, 0, 30)).toBeNull();
    expect(addMedia(PROJECT.tracks, { ...sea, duration: -3 }, 0, 30)).toBeNull();
    expect(addMedia(PROJECT.tracks, { ...sea, duration: Number.NaN }, 0, 30)).toBeNull();
    expect(addMedia(PROJECT.tracks, { ...sea, duration: Number.POSITIVE_INFINITY }, 0, 30)).toBeNull();
    const { onValueChange } = mount({ media: [{ id: 'still', title: '静止画', duration: 0, group: 'video' }] });
    fireEvent.click(button('「静止画」をタイムラインに足す'));
    expect(screen.getByRole('alert')).toHaveTextContent('「静止画」を置ける空きがありません。');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(lane('映像')).toHaveLength(2);
  });

  it('P-71 見出しの横に操作を足せ、data-* と className を渡せる', () => {
    mount({ actions: <a href="/videos">やめる</a>, className: 'mine', ...{ 'data-testid': 'editor' } });
    const root = screen.getByTestId('editor');
    expect(root).toHaveClass('g-video-editor', 'mine');
    const actions = [...(root.querySelector('.g-page-header-actions')?.children ?? [])].map((node) => node.textContent || node.getAttribute('aria-label'));
    expect(actions.slice(0, 1)).toEqual(['やめる']);
    expect(actions.at(-1)).toBe('保存');
  });

  it('P-71 文言は英語にできる（部品の文言は GassanProvider、ページの文言は SiteProvider）', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <SiteProvider name="Atlas" links={{ home: '/' }} labels={englishTemplateLabels}>
          <VideoEditorPage title="Intro video" src="/sample.mp4" duration={30} media={[{ id: 'sea', title: 'Sea', duration: 8, group: 'video' }]} defaultValue={{ ...PROJECT, tracks: [{ id: 'video', title: 'Video', group: 'video', clips: [] }] }} onSave={() => undefined} />
        </SiteProvider>
      </GassanProvider>,
    );
    expect(screen.getByRole('group', { name: 'Preview' })).toBeInTheDocument();
    expect(within(screen.getByRole('tablist', { name: 'Media and captions' })).getAllByRole('tab').map((node) => node.textContent)).toEqual(['Media', 'Captions']);
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    const english = screen.getByRole('group', { name: 'Timeline' });
    expect(within(english).getAllByRole('list').map((node) => node.getAttribute('aria-label'))).toEqual(['Markers', 'Captions', 'Video']);
    expect(within(english).getByRole('button', { name: /^\(No text\)/ })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Selection' })).toHaveTextContent('Select a clip or a marker to edit it here.');
    fireEvent.click(screen.getByRole('button', { name: 'Add Sea to the timeline' }));
    expect(document.querySelector('.g-video-editor > [role="status"]')).toHaveTextContent('Added Sea to Video');
    expect(screen.getByRole('textbox', { name: /^Clip name/ })).toHaveValue('Sea');
    fireEvent.click(screen.getByRole('button', { name: 'Add Sea to the timeline' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Sea to the timeline' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Sea to the timeline' }));
    expect(screen.getByRole('alert')).toHaveTextContent('There is no room for Sea. Move or shorten a clip.');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(document.querySelector('.g-video-editor > [role="status"]')).toHaveTextContent('Undone');
    fireEvent.click(within(english).getByRole('button', { name: 'Add marker' }));
    expect(screen.getByRole('textbox', { name: /^Marker name/ })).toHaveValue('Marker 2');
    expect(screen.getByRole('spinbutton', { name: 'Time' }).closest('.g-number')).toHaveTextContent('s');
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete marker' }));
    });
    expect(document.querySelector('.g-video-editor > [role="status"]')).toHaveTextContent('Deleted Marker 2');
    fireEvent.click(within(english).getByRole('button', { name: /^Hello|^こんにちは/ }));
    expect(screen.getByRole('textbox', { name: /^Caption text/ })).toBeInTheDocument();
  });

  it('P-71 器が広いときだけ、面を試写の横に置いて、高さを試写に合わせる（狭いときは、高さに上限を付けて、中を送る）', () => {
    expect(templatesCss).toMatch(/:is\([^)]*\.g-video-editor\b[^)]*\) \{ container-type: inline-size; display: grid; grid-template-columns: minmax\(0, 1fr\);/);
    expect(templatesCss).toMatch(/\.g-video-editor-body \{ display: grid; grid-template-columns: minmax\(0, 1fr\); gap: 16px; \}/);
    expect(templatesCss).toMatch(/\.g-video-editor-panel \{ max-block-size: 26rem; border: 1px solid var\(--g-border\);/);
    expect(templatesCss).toMatch(
      /@container \(min-width: 52rem\) \{\s*\.g-video-editor-body \{ grid-template-columns: minmax\(0, 1fr\) 22rem; \}\s*\.g-video-editor-panel \{ block-size: 0; min-block-size: 100%; max-block-size: none; \}\s*\}/,
    );
    // フォーカスを受ける枠には、輪を出す。面は、自作のスクロールバーの窓
    expect(templatesCss).toMatch(/\.g-edit-inspector:focus-visible \{ outline: 2px solid var\(--g-focus\); outline-offset: 2px; \}/);
    mount();
    const panel = document.querySelector('.g-video-editor-panel');
    expect(panel).toHaveClass('g-scroll');
    expect(panel?.querySelector(':scope > .g-scroll-viewport')).toHaveClass('g-video-editor-panel-body');
    // 並べ替えには order を使わない（DOM の順 = 読む順 = Tab の順）
    expect(templatesCss).not.toMatch(/\.g-video-editor[^{]*\{[^}]*\border:/);
    expect([...(document.querySelector('.g-video-editor')?.children ?? [])].map((node) => node.className.split(' ')[0])).toEqual([
      'g-page-header',
      'g-sr-only',
      'g-video-editor-body',
      'g-media-timeline',
      'g-edit-inspector',
    ]);
  });
});
