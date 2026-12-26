/**
 * 音の編集のページ（P-72）。
 *
 * ページは音を鳴らさない。再生位置・再生しているか・音の大きさは、利用側が渡す。
 * 並び方と、本物のポインタでの操作は、ヘッドレス Chrome で確かめる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { AudioEditorPage, GassanProvider, SiteProvider, englishLabels, englishTemplateLabels, mixerGain, type AudioEditorMedia, type AudioProject } from '../src';

const templatesCss = readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const MEDIA: AudioEditorMedia[] = [
  // 8 秒に、山が 8 つ
  { id: 'rain', title: '雨の音', duration: 8, peaks: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7] },
  { id: 'long', title: '長い曲', duration: 40 },
];

const PROJECT: AudioProject = {
  tracks: [
    {
      id: 'voice',
      title: '語り',
      volume: 0.8,
      pan: 0,
      muted: false,
      solo: false,
      clips: [
        // 8 秒の素材の、2 秒目から 4 秒ぶんを使っている
        { id: 'a', title: '前口上', start: 0, duration: 4, mediaId: 'rain', offset: 2 },
        { id: 'b', title: '本編', start: 10, duration: 6 },
      ],
    },
    { id: 'music', title: '音楽', volume: 0.5, pan: -0.25, muted: false, solo: false, clips: [{ id: 'bgm', title: 'BGM', start: 2, duration: 6 }] },
  ],
  markers: [{ id: 'marker-1', time: 5, title: 'サビ' }],
  volume: 0.9,
};

type Props = Partial<Parameters<typeof AudioEditorPage>[0]>;

function mount(props: Props = {}) {
  const onSave = vi.fn();
  const onValueChange = vi.fn<(project: AudioProject) => void>();
  const view = render(<AudioEditorPage title="番組の音" duration={30} media={MEDIA} defaultValue={PROJECT} onSave={onSave} onValueChange={onValueChange} {...props} />);
  return { ...view, onSave, onValueChange };
}

const button = (name: string | RegExp): HTMLElement => screen.getByRole('button', { name });
const timeline = (): HTMLElement => screen.getByRole('group', { name: 'タイムライン' });
const clip = (name: RegExp): HTMLElement => within(timeline()).getByRole('button', { name });
const lane = (name: string): string[] =>
  within(within(timeline()).getByRole('list', { name }))
    .getAllByRole('button')
    .map((node) => node.getAttribute('aria-label') ?? '');
const mixer = (): HTMLElement => screen.getByRole('group', { name: 'ミキサー' });
const strip = (name: string): HTMLElement => within(mixer()).getByRole('group', { name });
const inspector = (): HTMLElement => screen.getByRole('group', { name: '選んでいる物' });
const pageStatus = (): string | null | undefined => document.querySelector('.g-audio-editor > [role="status"]')?.textContent;
const last = (fn: ReturnType<typeof vi.fn<(project: AudioProject) => void>>): AudioProject => fn.mock.calls.at(-1)?.[0] as AudioProject;
const slide = (target: HTMLElement, value: number): void => {
  fireEvent.change(target, { target: { value: String(value) } });
};
const seek = (to: number): void => slide(within(timeline()).getByRole('slider', { name: '再生位置' }), to);
const nudge = (target: HTMLElement, key: string): void => {
  fireEvent.keyDown(target, { key, altKey: true });
};

describe('音の編集 / P-72', () => {
  it('P-72 見出し・元に戻す・やり直す・保存・タイムライン・ミキサー（トラックと全体）・素材の一覧・選んだ物を直す所を出す', () => {
    mount();
    expect(screen.getByRole('heading', { level: 1, name: '番組の音' })).toBeInTheDocument();
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    expect(button('やり直す')).toHaveAttribute('aria-disabled', 'true');
    expect(button('保存')).toBeInTheDocument();
    // タイムラインは、マーカーの段と、トラックの順
    expect(within(timeline()).getAllByRole('list').map((node) => node.getAttribute('aria-label'))).toEqual(['マーカー', '語り', '音楽']);
    expect(lane('語り')).toEqual(['前口上、0 秒〜4 秒', '本編、10 秒〜16 秒']);
    // ミキサーは、トラックの順に並べ、最後に全体
    expect(within(mixer()).getAllByRole('group').map((node) => node.getAttribute('aria-labelledby') && node.querySelector('.g-mixer-title')?.textContent)).toEqual(['語り', '音楽', '全体']);
    expect(within(strip('語り')).getByRole('slider', { name: '音量' })).toHaveValue('0.8');
    expect(within(strip('音楽')).getByRole('slider', { name: 'パン' })).toHaveValue('-0.25');
    expect(within(strip('全体')).getByRole('slider', { name: '音量' })).toHaveValue('0.9');
    // 素材の一覧は、見出しのあるまとまり
    const bin = screen.getByRole('region', { name: '素材' });
    expect(within(bin).getAllByRole('listitem').map((node) => node.querySelector('.g-edit-media-title')?.textContent)).toEqual(['雨の音', '長い曲']);
    expect(within(bin).getByRole('button', { name: '「雨の音」をタイムラインに足す' })).toHaveTextContent('足す');
    expect(inspector()).toHaveTextContent('クリップかマーカーを選ぶと、ここで直せます。');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('P-72 media を渡さなければ、素材の一覧を出さない。初めの値を省くと、空（全体の音量は 1）から始める', () => {
    render(<AudioEditorPage title="番組の音" duration={30} onSave={vi.fn()} />);
    expect(screen.queryByRole('region', { name: '素材' })).not.toBeInTheDocument();
    expect(within(timeline()).getAllByRole('list').map((node) => node.getAttribute('aria-label'))).toEqual(['マーカー']);
    expect(within(mixer()).getAllByRole('slider')).toHaveLength(1);
    expect(within(strip('全体')).getByRole('slider', { name: '音量' })).toHaveValue('1');
  });

  it('P-72 ミキサーの音量とパンを変えると、値を知らせる。同じ摘みを続けて動かした分は、1 回で戻る', () => {
    const { onValueChange } = mount();
    const volume = within(strip('語り')).getByRole('slider', { name: '音量' });
    slide(volume, 0.6);
    slide(volume, 0.4);
    slide(volume, 0.3);
    expect(last(onValueChange).tracks[0]).toMatchObject({ id: 'voice', volume: 0.3, pan: 0, muted: false, solo: false });
    // ほかのトラック・クリップ・マーカーは、同じ値のまま
    expect(last(onValueChange).tracks[0]?.clips).toBe(PROJECT.tracks[0]?.clips);
    expect(last(onValueChange).tracks[1]).toBe(PROJECT.tracks[1]);
    expect(last(onValueChange).markers).toBe(PROJECT.markers);
    // 別の摘みは、別の 1 回
    slide(within(strip('語り')).getByRole('slider', { name: 'パン' }), 0.5);
    expect(last(onValueChange).tracks[0]).toMatchObject({ volume: 0.3, pan: 0.5 });
    slide(within(strip('全体')).getByRole('slider', { name: '音量' }), 0.7);
    expect(last(onValueChange).volume).toBe(0.7);
    fireEvent.click(button('元に戻す'));
    expect(pageStatus()).toBe('元に戻しました');
    expect(within(strip('全体')).getByRole('slider', { name: '音量' })).toHaveValue('0.9');
    fireEvent.click(button('元に戻す'));
    expect(within(strip('語り')).getByRole('slider', { name: 'パン' })).toHaveValue('0');
    fireEvent.click(button('元に戻す'));
    expect(within(strip('語り')).getByRole('slider', { name: '音量' })).toHaveValue('0.8');
    expect(last(onValueChange)).toEqual(PROJECT);
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(button('やり直す'));
    expect(pageStatus()).toBe('やり直しました');
    expect(within(strip('語り')).getByRole('slider', { name: '音量' })).toHaveValue('0.3');
  });

  it('P-72 ミュートとソロは、押すたびに値が変わり、1 回ずつ戻る。全体には、パン・ミュート・ソロを出さない', () => {
    const { onValueChange } = mount();
    fireEvent.click(within(strip('語り')).getByRole('button', { name: 'ミュート' }));
    expect(within(strip('語り')).getByRole('button', { name: 'ミュート' })).toHaveAttribute('aria-pressed', 'true');
    expect(last(onValueChange).tracks[0]).toMatchObject({ muted: true, solo: false });
    fireEvent.click(within(strip('語り')).getByRole('button', { name: 'ミュート' }));
    fireEvent.click(within(strip('音楽')).getByRole('button', { name: 'ソロ' }));
    expect(last(onValueChange).tracks.map((track) => [track.muted, track.solo])).toEqual([
      [false, false],
      [false, true],
    ]);
    // 値は、そのまま mixerGain に渡せる（ソロの間、ほかのトラックは鳴らない）
    const { tracks } = last(onValueChange);
    expect(tracks.map((track) => mixerGain(track, tracks))).toEqual([0, 0.5]);
    // 黙っているチャンネルに、印を付ける
    expect(strip('語り')).toHaveAttribute('data-silent');
    expect(strip('全体')).not.toHaveAttribute('data-silent');
    fireEvent.click(button('元に戻す'));
    expect(within(strip('音楽')).getByRole('button', { name: 'ソロ' })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button('元に戻す'));
    expect(within(strip('語り')).getByRole('button', { name: 'ミュート' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(button('元に戻す'));
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    expect(within(strip('全体')).queryByRole('slider', { name: 'パン' })).not.toBeInTheDocument();
    expect(within(strip('全体')).queryByRole('button')).not.toBeInTheDocument();
  });

  it('P-72 levels を渡したトラックと全体にだけ、メーターを出す（全体は、2 つ渡すと左右）', () => {
    const { rerender } = mount();
    expect(within(mixer()).queryByRole('meter')).not.toBeInTheDocument();
    rerender(<AudioEditorPage title="番組の音" duration={30} media={MEDIA} defaultValue={PROJECT} onSave={vi.fn()} levels={{ tracks: { voice: 0.5 }, master: [0.25, 0.75] }} />);
    // 山の振れ 0.5 は、約 -6 dB
    expect(within(strip('語り')).getByRole('meter', { name: 'レベル' })).toHaveAttribute('aria-valuenow', '-6');
    expect(within(strip('語り')).getByRole('meter', { name: 'レベル' }).children).toHaveLength(1);
    expect(within(strip('音楽')).queryByRole('meter')).not.toBeInTheDocument();
    expect(within(strip('全体')).getByRole('meter', { name: 'レベル' }).children).toHaveLength(2);
  });

  it('P-72 再生の操作は、onPlayingChange を渡したときだけ出す。再生している間は「一時停止」になり、「先頭へ戻る」は再生位置を 0 にする', () => {
    const { rerender } = mount();
    expect(screen.queryByRole('group', { name: '再生の操作' })).not.toBeInTheDocument();
    const onPlayingChange = vi.fn();
    const page = (playing: boolean): ReactElement =><AudioEditorPage title="番組の音" duration={30} media={MEDIA} defaultValue={PROJECT} onSave={vi.fn()} playing={playing} onPlayingChange={onPlayingChange} />;
    rerender(page(false));
    const transport = screen.getByRole('group', { name: '再生の操作' });
    expect(within(transport).getAllByRole('button').map((node) => node.textContent)).toEqual(['再生', '先頭へ戻る']);
    fireEvent.click(within(transport).getByRole('button', { name: '再生' }));
    expect(onPlayingChange).toHaveBeenLastCalledWith(true);
    // ページは、再生しているかを持たない（渡された値で描く）
    expect(within(transport).getByRole('button', { name: '再生' })).toBeInTheDocument();
    rerender(page(true));
    fireEvent.click(within(transport).getByRole('button', { name: '一時停止' }));
    expect(onPlayingChange).toHaveBeenLastCalledWith(false);
    seek(12);
    expect(within(timeline()).getByRole('slider', { name: '再生位置' })).toHaveValue('12');
    fireEvent.click(within(transport).getByRole('button', { name: '先頭へ戻る' }));
    expect(within(timeline()).getByRole('slider', { name: '再生位置' })).toHaveValue('0');
  });

  it('P-72 currentTime を渡すと、再生位置は利用側が持つ（動かすと onSeek で知らせ、渡された値で描く）。マーカーを押すと、その時間へ移る', () => {
    const onSeek = vi.fn();
    const page = (currentTime: number): ReactElement =><AudioEditorPage title="番組の音" duration={30} media={MEDIA} defaultValue={PROJECT} onSave={vi.fn()} currentTime={currentTime} onSeek={onSeek} />;
    const { rerender } = render(page(3));
    const position = (): HTMLElement => within(timeline()).getByRole('slider', { name: '再生位置' });
    expect(position()).toHaveValue('3');
    seek(12);
    expect(onSeek).toHaveBeenLastCalledWith(12);
    expect(position()).toHaveValue('3');
    rerender(page(12.5));
    expect(position()).toHaveValue('12.5');
    fireEvent.click(within(timeline()).getByRole('button', { name: /^サビ/ }));
    expect(onSeek).toHaveBeenLastCalledWith(5);
    expect(within(inspector()).getByRole('textbox', { name: /^マーカーの名前/ })).toHaveValue('サビ');
  });

  it('P-72 素材に音の山があれば、クリップに、使っている所の波形を描く。素材の外へは伸ばせない', () => {
    const { onValueChange } = mount();
    // 8 秒・山 8 つの素材の、2 秒目から 4 秒ぶん = 山の 2〜5 番目
    expect(clip(/^前口上/).querySelector('.g-media-timeline-wave')).toHaveAttribute('viewBox', '0 0 4 2');
    expect(clip(/^本編/).querySelector('.g-media-timeline-wave')).not.toBeInTheDocument();
    fireEvent.click(clip(/^前口上/));
    // 後ろに残っているのは 2 秒（8 - 2 - 4）。次のクリップ（10 秒）までは伸びない
    const end = within(timeline()).getByRole('slider', { name: '範囲の終わり' });
    fireEvent.input(end, { target: { value: '9' } });
    fireEvent.change(end, { target: { value: '9' } });
    expect(lane('語り')[0]).toBe('前口上、0 秒〜6 秒');
    // 伸ばした分の山（2〜7 番目）に替わる。値には、山も、伸ばせる長さも残さない
    expect(clip(/^前口上/).querySelector('.g-media-timeline-wave')).toHaveAttribute('viewBox', '0 0 6 2');
    const moved = last(onValueChange).tracks[0]?.clips.find((item) => item.id === 'a');
    expect(moved).toEqual({ id: 'a', title: '前口上', start: 0, duration: 6, mediaId: 'rain', offset: 2 });
  });

  it('P-72 素材の「足す」は、再生位置にいちばん近い空きへ足して、選び、読み上げる。置けなければ、理由を出して、値は変えない', () => {
    const { onValueChange } = mount();
    seek(17);
    fireEvent.click(button('「雨の音」をタイムラインに足す'));
    expect(lane('語り')).toEqual(['前口上、0 秒〜4 秒', '本編、10 秒〜16 秒', '雨の音、17 秒〜25 秒']);
    // トラックのミキサーの値は、残る
    expect(last(onValueChange).tracks[0]).toMatchObject({ volume: 0.8, pan: 0, muted: false, solo: false });
    expect(last(onValueChange).tracks[0]?.clips.at(-1)).toEqual({ id: 'rain-1', title: '雨の音', start: 17, duration: 8, mediaId: 'rain', offset: 0 });
    expect(pageStatus()).toBe('「雨の音」を 語り に足しました');
    expect(within(inspector()).getByRole('textbox', { name: /^クリップの名前/ })).toHaveValue('雨の音');
    const calls = onValueChange.mock.calls.length;
    fireEvent.click(button('「長い曲」をタイムラインに足す'));
    expect(screen.getByRole('alert')).toHaveTextContent('「長い曲」を置ける空きがありません。クリップを動かすか、短くしてください。');
    expect(onValueChange).toHaveBeenCalledTimes(calls);
  });

  it('P-72 クリップを動かす・分ける・消す・名前を直すと、値を知らせる（トラックのミキサーの値は残る）。キーで続けて動かした分は、1 回で戻る', () => {
    const { onValueChange } = mount();
    nudge(clip(/^本編/), 'ArrowRight');
    nudge(clip(/^本編/), 'ArrowRight');
    expect(last(onValueChange).tracks[0]).toMatchObject({ volume: 0.8, clips: [{ id: 'a' }, { id: 'b', start: 10.2, duration: 6 }] });
    fireEvent.click(button('元に戻す'));
    expect(lane('語り')[1]).toBe('本編、10 秒〜16 秒');
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    // 分ける: 素材のクリップの後ろの半分は、進めた頭出しを持つ
    fireEvent.click(clip(/^前口上/));
    seek(1.5);
    fireEvent.click(button('再生位置で分割'));
    expect(last(onValueChange).tracks[0]?.clips.slice(0, 2)).toEqual([
      { id: 'a', title: '前口上', start: 0, duration: 1.5, mediaId: 'rain', offset: 2 },
      { id: 'a-1', title: '前口上', start: 1.5, duration: 2.5, mediaId: 'rain', offset: 3.5 },
    ]);
    // 名前を直す
    fireEvent.change(within(inspector()).getByRole('textbox', { name: /^クリップの名前/ }), { target: { value: '挨拶' } });
    expect(lane('語り')[0]).toBe('挨拶、0 秒〜1.5 秒');
    // 消す
    act(() => {
      fireEvent.click(button('クリップを削除'));
    });
    expect(lane('語り')).toEqual(['前口上、1.5 秒〜4 秒', '本編、10 秒〜16 秒']);
    expect(last(onValueChange).tracks[0]).toMatchObject({ id: 'voice', volume: 0.8, pan: 0, muted: false, solo: false });
  });

  it('P-72 「マーカーを付ける」は、再生位置に番号の名前で付けて、選ぶ。「マーカーを削除」は、消して、読み上げ、フォーカスを「選んでいる物」の枠へ移す', () => {
    const { onValueChange } = mount();
    seek(8);
    fireEvent.click(button('マーカーを付ける'));
    expect(last(onValueChange).markers).toEqual([...PROJECT.markers, { id: 'marker-2', time: 8, title: 'マーカー 2' }]);
    const name = within(inspector()).getByRole('textbox', { name: /^マーカーの名前/ });
    fireEvent.change(name, { target: { value: '間' } });
    fireEvent.change(name, { target: { value: '間奏' } });
    expect(last(onValueChange).markers[1]).toEqual({ id: 'marker-2', time: 8, title: '間奏' });
    act(() => {
      fireEvent.click(within(inspector()).getByRole('button', { name: 'マーカーを削除' }));
    });
    expect(last(onValueChange).markers).toEqual(PROJECT.markers);
    expect(pageStatus()).toBe('「間奏」を削除しました');
    expect(inspector()).toHaveFocus();
    // 打った分は 1 回で戻る: 消す → 名前 → 付ける、の 3 回で初めに戻る
    fireEvent.click(button('元に戻す'));
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).markers[1]).toMatchObject({ title: 'マーカー 2' });
    fireEvent.click(button('元に戻す'));
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('P-72 保存は、いまの値を渡す。error を返すか、失敗すると、理由をページの上に出して、編集は残す', async () => {
    const onSave = vi.fn<(project: AudioProject) => undefined | { error: string } | Promise<never>>();
    mount({ onSave });
    slide(within(strip('音楽')).getByRole('slider', { name: '音量' }), 0.2);
    onSave.mockReturnValueOnce({ error: '容量が足りません。' });
    fireEvent.click(button('保存'));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('容量が足りません。'));
    expect(onSave.mock.calls[0]?.[0]).toEqual({ ...PROJECT, tracks: [PROJECT.tracks[0], { ...PROJECT.tracks[1], volume: 0.2 }] });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    onSave.mockReturnValueOnce(Promise.reject(new Error('offline')));
    fireEvent.click(button('保存'));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('保存できませんでした。もう一度お試しください。'));
    expect(within(strip('音楽')).getByRole('slider', { name: '音量' })).toHaveValue('0.2');
    spy.mockRestore();
    fireEvent.click(button('保存'));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('P-72 元に戻すを続けて押しても、そのたびに読み上げる（同じ文でも、読み上げの節を作り直す）', () => {
    mount();
    const status = (): Element | null => document.querySelector('.g-audio-editor > [role="status"]');
    fireEvent.click(within(strip('語り')).getByRole('button', { name: 'ミュート' }));
    fireEvent.click(within(strip('音楽')).getByRole('button', { name: 'ソロ' }));
    fireEvent.click(button('元に戻す'));
    expect(status()).toHaveTextContent('元に戻しました');
    const first = status()?.firstElementChild;
    expect(first).toBeInstanceOf(HTMLElement);
    fireEvent.click(button('元に戻す'));
    expect(status()).toHaveTextContent('元に戻しました');
    expect(status()?.firstElementChild).not.toBe(first);
  });

  it('P-72 置ける空きが無い素材を続けて足すと、そのたびに理由を知らせる（同じ文でも、知らせの節を作り直す）', () => {
    mount();
    fireEvent.click(button('「長い曲」をタイムラインに足す'));
    const first = screen.getByRole('alert');
    fireEvent.click(button('「長い曲」をタイムラインに足す'));
    expect(screen.getByRole('alert')).toHaveTextContent('「長い曲」を置ける空きがありません。');
    expect(screen.getByRole('alert')).not.toBe(first);
  });

  it('P-72 保存の成功は、待つ間に出た別の理由（置ける空きが無い）を消さない', async () => {
    let settle: (result: undefined) => void = () => undefined;
    const onSave = vi.fn(() => new Promise<undefined>((done) => (settle = done)));
    mount({ onSave });
    fireEvent.click(button('保存'));
    fireEvent.click(button('「長い曲」をタイムラインに足す'));
    expect(screen.getByRole('alert')).toHaveTextContent('「長い曲」を置ける空きがありません。');
    await act(async () => {
      settle(undefined);
      await Promise.resolve();
    });
    await waitFor(() => expect(button('保存')).not.toHaveAttribute('aria-busy'));
    expect(screen.getByRole('alert')).toHaveTextContent('「長い曲」を置ける空きがありません。');
  });

  it('P-72 再生位置が数でない（NaN）・刻みに乗らないときの「足す」は、0 秒から・刻みにそろえて、空きを探す', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const quiet = { ...PROJECT, tracks: PROJECT.tracks.map((track) => ({ ...track, clips: [] })) };
    const { onValueChange, rerender } = mount({ currentTime: Number.NaN, defaultValue: quiet });
    fireEvent.click(button('「雨の音」をタイムラインに足す'));
    expect(last(onValueChange).tracks[0]?.clips).toEqual([{ id: 'rain-1', title: '雨の音', start: 0, duration: 8, mediaId: 'rain', offset: 0 }]);
    spy.mockRestore();
    rerender(<AudioEditorPage title="番組の音" duration={30} media={MEDIA} defaultValue={quiet} currentTime={12.283412} onSave={vi.fn()} onValueChange={onValueChange} />);
    fireEvent.click(button('「雨の音」をタイムラインに足す'));
    expect(last(onValueChange).tracks[0]?.clips.at(-1)).toMatchObject({ id: 'rain-2', start: 12.3 });
  });

  it('P-72 見出しの横に操作を足せ、data-* と className を渡せる', () => {
    mount({ actions: <a href="/audio">やめる</a>, className: 'mine', ...{ 'data-testid': 'editor' } });
    const root = screen.getByTestId('editor');
    expect(root).toHaveClass('g-audio-editor', 'mine');
    const actions = [...(root.querySelector('.g-page-header-actions')?.children ?? [])].map((node) => node.textContent || node.getAttribute('aria-label'));
    expect(actions.slice(0, 1)).toEqual(['やめる']);
    expect(actions.at(-1)).toBe('保存');
  });

  it('P-72 文言は英語にできる（部品の文言は GassanProvider、ページの文言は SiteProvider）', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <SiteProvider name="Atlas" links={{ home: '/' }} labels={englishTemplateLabels}>
          <AudioEditorPage
            title="Episode audio"
            duration={30}
            media={[{ id: 'rain', title: 'Rain', duration: 8 }]}
            defaultValue={{ tracks: [{ id: 'voice', title: 'Voice', volume: 1, pan: 0, muted: false, solo: false, clips: [] }] }}
            onSave={vi.fn()}
            onPlayingChange={vi.fn()}
          />
        </SiteProvider>
      </GassanProvider>,
    );
    expect(within(screen.getByRole('group', { name: 'Transport' })).getAllByRole('button').map((node) => node.textContent)).toEqual(['Play', 'Back to start']);
    expect(within(screen.getByRole('group', { name: 'Timeline' })).getAllByRole('list').map((node) => node.getAttribute('aria-label'))).toEqual(['Markers', 'Voice']);
    expect(within(screen.getByRole('group', { name: 'Mixer' })).getByRole('group', { name: 'Master' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Media' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Selection' })).toHaveTextContent('Select a clip or a marker to edit it here.');
    fireEvent.click(screen.getByRole('button', { name: 'Add Rain to the timeline' }));
    expect(document.querySelector('.g-audio-editor > [role="status"]')).toHaveTextContent('Added Rain to Voice');
    expect(screen.getByRole('textbox', { name: /^Clip name/ })).toHaveValue('Rain');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(document.querySelector('.g-audio-editor > [role="status"]')).toHaveTextContent('Undone');
    fireEvent.click(screen.getByRole('button', { name: 'Add marker' }));
    expect(screen.getByRole('textbox', { name: /^Marker name/ })).toHaveValue('Marker 1');
    expect(screen.getByRole('spinbutton', { name: 'Time' }).closest('.g-number')).toHaveTextContent('s');
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete marker' }));
    });
    expect(document.querySelector('.g-audio-editor > [role="status"]')).toHaveTextContent('Deleted Marker 1');
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('P-72 器が広いときだけ、素材の一覧と、選んだ物を直す所を、ミキサーの横に置く。DOM の順は、どの幅でも同じ', () => {
    expect(templatesCss).toMatch(/:is\([^)]*\.g-audio-editor\b[^)]*\) \{ container-type: inline-size; display: grid; grid-template-columns: minmax\(0, 1fr\);/);
    expect(templatesCss).toMatch(/\.g-audio-editor-body \{ display: grid; grid-template-columns: minmax\(0, 1fr\); align-items: start; gap: 24px; \}/);
    expect(templatesCss).toMatch(/@container \(min-width: 52rem\) \{\s*\.g-audio-editor-body \{ grid-template-columns: minmax\(0, 1fr\) 22rem; \}\s*\}/);
    // 再生の操作は、狭い器で折り返す
    expect(templatesCss).toMatch(/\.g-audio-editor-transport \{ display: flex; flex-wrap: wrap; align-items: center; gap: 8px; \}/);
    // 並べ替えには order を使わない（DOM の順 = 読む順 = Tab の順）
    expect(templatesCss).not.toMatch(/\.g-audio-editor[^{]*\{[^}]*\border:/);
    mount({ onPlayingChange: vi.fn() });
    expect([...(document.querySelector('.g-audio-editor')?.children ?? [])].map((node) => node.className.split(' ')[0])).toEqual([
      'g-page-header',
      'g-sr-only',
      'g-audio-editor-transport',
      'g-media-timeline',
      'g-audio-editor-body',
    ]);
    expect([...(document.querySelector('.g-audio-editor-body')?.children ?? [])].map((node) => node.className.split(' ')[0])).toEqual(['g-mixer', 'g-audio-editor-side']);
    expect([...(document.querySelector('.g-audio-editor-side')?.children ?? [])].map((node) => node.className.split(' ')[0])).toEqual(['g-audio-editor-bin', 'g-edit-inspector']);
  });
});
