/**
 * 動画と音声のプレーヤー（U-46 VideoPlayer・U-47 AudioPlayer）。
 *
 * jsdom は再生をしない（play()・pause()・load() が無く、時間も進まず、字幕の TextTrack も全画面も無い）。
 * ここでは、要素の値を書き換えてからブラウザが出す合図を出し、操作の部品がそれに付いてくること、
 * 操作が要素を正しく呼ぶことを見る。本物の再生・字幕の描画・全画面・待っている印の出方は、
 * ヘッドレス Chrome で確かめる（VERIFICATION.md）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AudioPlayer, GassanProvider, VideoPlayer, englishLabels } from '../src';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** 要素の読み取り専用の値（paused・duration など）を書き換える。 */
function define(media: HTMLMediaElement, values: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(values)) Object.defineProperty(media, key, { configurable: true, value });
}

/** 値を書き換えてから、ブラウザが出す合図を出す。 */
function emit(media: HTMLMediaElement, type: string, values: Record<string, unknown> = {}): void {
  define(media, values);
  fireEvent(media, new Event(type));
}

/** 読めている範囲（TimeRanges）。 */
const ranges = (...pairs: [number, number][]): TimeRanges => ({ length: pairs.length, start: (index) => pairs[index]?.[0] ?? 0, end: (index) => pairs[index]?.[1] ?? 0 });

/** 字幕の track 要素が持つ TextTrack の代わり（jsdom には無い）。 */
const textTracks = new WeakMap<HTMLTrackElement, { mode: string }>();

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function play(this: HTMLMediaElement) {
    define(this, { paused: false });
    this.dispatchEvent(new Event('play'));
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function pause(this: HTMLMediaElement) {
    define(this, { paused: true });
    this.dispatchEvent(new Event('pause'));
  });
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
  Object.defineProperty(HTMLTrackElement.prototype, 'track', {
    configurable: true,
    get(this: HTMLTrackElement) {
      if (!textTracks.has(this)) textTracks.set(this, { mode: 'disabled' });
      return textTracks.get(this);
    },
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLTrackElement.prototype, 'track');
  Reflect.deleteProperty(document, 'fullscreenEnabled');
  Reflect.deleteProperty(document, 'fullscreenElement');
  Reflect.deleteProperty(document, 'exitFullscreen');
  Reflect.deleteProperty(Element.prototype, 'requestFullscreen');
  Reflect.deleteProperty(HTMLVideoElement.prototype, 'webkitEnterFullscreen');
});

const TRACKS = [
  { src: '/captions.ja.vtt', srcLang: 'ja', label: '日本語', default: true },
  { src: '/captions.en.vtt', srcLang: 'en', label: 'English' },
];

/** 器の中の video・audio 要素。 */
const mediaOf = (label: string): HTMLMediaElement => {
  const media = screen.getByRole('group', { name: label }).querySelector<HTMLMediaElement>('video, audio');
  if (!media) throw new Error('video・audio が無い');
  return media;
};
/** 器の中の、フォーカスできる操作の名前（DOM の順）。 */
const controlNames = (label: string): (string | null)[] =>
  [...screen.getByRole('group', { name: label }).querySelectorAll('button, input')].map((element) => element.getAttribute('aria-label'));
const seekOf = (): HTMLInputElement => screen.getByRole('slider', { name: '再生位置' });
const volumeOf = (): HTMLInputElement => screen.getByRole('slider', { name: '音量' });
/** 置いてある字幕（言語:mode）。 */
const shownTracks = (label: string): string[] => [...mediaOf(label).querySelectorAll('track')].map((track) => `${track.srclang}:${track.track.mode}`);

/** 全画面の API を置く。requestFullscreen と exitFullscreen は、状態を変えて fullscreenchange を出す。 */
function stubFullscreen(): { request: ReturnType<typeof vi.fn>; exit: ReturnType<typeof vi.fn> } {
  const change = (element: Element | null): void => {
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: element });
    act(() => {
      document.dispatchEvent(new Event('fullscreenchange'));
    });
  };
  const request = vi.fn(function request(this: Element) {
    change(this);
    return Promise.resolve();
  });
  const exit = vi.fn(() => {
    change(null);
    return Promise.resolve();
  });
  Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null });
  Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exit });
  Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: request });
  return { request, exit };
}

describe('動画のプレーヤー / U-46', () => {
  it('器は名前のある group。ブラウザの controls は出さず、操作は「再生位置 → 再生 → ミュート → 音量 → 速度」の順に並ぶ', () => {
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" poster="/intro.jpg" ratio="4 / 3" data-testid="player" />);
    const group = screen.getByRole('group', { name: '製品の紹介' });
    const video = mediaOf('製品の紹介');
    expect(group).toHaveAttribute('data-testid', 'player');
    expect(group).toHaveAttribute('data-kind', 'video');
    expect(video).not.toHaveAttribute('controls');
    expect(video).not.toHaveAttribute('autoplay');
    expect(video).not.toHaveAttribute('loop');
    expect(video).toHaveAttribute('src', '/intro.mp4');
    expect(video).toHaveAttribute('poster', '/intro.jpg');
    expect(video).toHaveAttribute('preload', 'metadata');
    expect(video).toHaveAttribute('playsinline');
    expect(video.parentElement?.style.getPropertyValue('--g-ratio')).toBe('4 / 3');
    // 字幕を渡さず、全画面の無い環境（jsdom）では、その 2 つのボタンは無い
    expect(controlNames('製品の紹介')).toEqual(['再生位置', '再生', 'ミュート', '音量', '再生速度（1×）']);
  });

  it('帯は dir="ltr"（右から左の言語でも、再生の操作と時間の向きを変えない）。エラーの文は文の向きのまま', () => {
    render(
      <div dir="rtl">
        <VideoPlayer label="製品の紹介" src="/intro.mp4" />
      </div>,
    );
    expect(seekOf().closest('.g-player-bar')).toHaveAttribute('dir', 'ltr');
    emit(mediaOf('製品の紹介'), 'error', { error: { code: 4 } });
    expect(screen.getByRole('alert').closest('[dir]')).toHaveAttribute('dir', 'rtl');
  });

  it('再生のボタンは play() を呼び、要素が再生を始めると名前が「一時停止」に変わる。もう一度押すと止まる。絵を押しても切り替わる', async () => {
    const user = userEvent.setup();
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    await user.click(screen.getByRole('button', { name: '再生' }));
    expect(video.play).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: '再生' })).toBeNull();
    await user.click(screen.getByRole('button', { name: '一時停止' }));
    expect(video.pause).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: '再生' })).toBeInTheDocument();
    await user.click(video);
    expect(screen.getByRole('button', { name: '一時停止' })).toBeInTheDocument();
    await user.click(video);
    expect(screen.getByRole('button', { name: '再生' })).toBeInTheDocument();
  });

  it('要素の側で再生が始まっても（mediaRef から play() を呼ぶなど）、ボタンが付いてくる', () => {
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    emit(mediaOf('製品の紹介'), 'play', { paused: false });
    expect(screen.getByRole('button', { name: '一時停止' })).toBeInTheDocument();
    emit(mediaOf('製品の紹介'), 'pause', { paused: true });
    expect(screen.getByRole('button', { name: '再生' })).toBeInTheDocument();
  });

  it('play() が断られても、ボタンは「再生」のままで、断りを外へ漏らさない（理由は要素の error の合図で出す）', async () => {
    const user = userEvent.setup();
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    vi.mocked(HTMLMediaElement.prototype.play).mockImplementation(() => Promise.reject(new DOMException('no supported source', 'NotSupportedError')));
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    await user.click(screen.getByRole('button', { name: '再生' }));
    await new Promise((done) => setTimeout(done, 0));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '再生' })).toBeInTheDocument();
  });

  it('時間は「分:秒」で出し、1 時間を超える長さでは「時:分:秒」にする。長さが分かるまでは「–:––」で、つまみは使えない', () => {
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    const times = (): string[] => [...document.querySelectorAll('.g-player-time')].map((element) => element.textContent ?? '');
    expect(times()).toEqual(['0:00', '–:––']);
    expect(seekOf()).toBeDisabled();
    emit(video, 'durationchange', { duration: 296.4 });
    expect(times()).toEqual(['0:00', '4:56']);
    expect(seekOf()).toBeEnabled();
    video.currentTime = 83.9;
    emit(video, 'timeupdate');
    expect(times()).toEqual(['1:23', '4:56']);
    emit(video, 'durationchange', { duration: 3723 });
    expect(times()).toEqual(['0:01:23', '1:02:03']);
    // 終わりの無い配信は、長さが無いものとして扱う
    emit(video, 'durationchange', { duration: Infinity });
    expect(times()).toEqual(['1:23', '–:––']);
    expect(seekOf()).toBeDisabled();
  });

  it('再生位置のつまみは、位置と長さを言葉で読み上げる（aria-valuetext）。見える時間は読み上げから隠す', () => {
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    // 長さが分かるまでは、経った時間だけ（「0 秒のうち 0 秒」とは言わない）
    expect(seekOf()).toHaveAttribute('aria-valuetext', '0 秒');
    emit(video, 'durationchange', { duration: 296 });
    video.currentTime = 83;
    emit(video, 'timeupdate');
    expect(seekOf()).toHaveAttribute('aria-valuetext', '4 分 56 秒のうち 1 分 23 秒');
    expect(seekOf()).toHaveAttribute('max', '296');
    for (const time of document.querySelectorAll('.g-player-time')) expect(time).toHaveAttribute('aria-hidden', 'true');
    video.currentTime = 5;
    emit(video, 'timeupdate');
    expect(seekOf()).toHaveAttribute('aria-valuetext', '4 分 56 秒のうち 5 秒');
    video.currentTime = 3700;
    emit(video, 'durationchange', { duration: 7200 });
    expect(seekOf()).toHaveAttribute('aria-valuetext', '2 時間 0 分 0 秒のうち 1 時間 1 分 40 秒');
    // 終わりの無い配信も、経った時間だけ
    emit(video, 'durationchange', { duration: Infinity });
    expect(seekOf()).toHaveAttribute('aria-valuetext', '1 時間 1 分 40 秒');
  });

  it('つまみを動かすと currentTime を書く。長さを超える位置や、頭より前へは行かない', () => {
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    emit(video, 'durationchange', { duration: 60 });
    fireEvent.change(seekOf(), { target: { value: '42.5' } });
    expect(video.currentTime).toBe(42.5);
    emit(video, 'seeking');
    expect(seekOf()).toHaveValue('42.5');
    video.currentTime = 58;
    fireEvent.keyDown(seekOf(), { key: 'ArrowRight' });
    expect(video.currentTime).toBe(60);
    video.currentTime = 3;
    fireEvent.keyDown(seekOf(), { key: 'ArrowLeft' });
    expect(video.currentTime).toBe(0);
  });

  it('読めている所までを --g-player-buffered に出す（いまの位置を含む範囲の終わり）', () => {
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    const buffered = (): string => seekOf().closest<HTMLElement>('.g-player-seek')?.style.getPropertyValue('--g-player-buffered') ?? '';
    expect(buffered()).toBe('0%');
    emit(video, 'durationchange', { duration: 200 });
    video.currentTime = 50;
    emit(video, 'progress', { buffered: ranges([0, 20], [40, 120], [150, 200]) });
    expect(buffered()).toBe('60%');
    // いまの位置がどの範囲にも入っていなければ、読めている所は無い
    video.currentTime = 30;
    emit(video, 'seeking');
    expect(buffered()).toBe('0%');
  });

  it('キー: k で再生と一時停止、←→ で 5 秒、↑↓ で音量、m でミュート。効くのは中にフォーカスがある間だけで、修飾キーつきは取らない', async () => {
    const user = userEvent.setup();
    render(
      <>
        <VideoPlayer label="製品の紹介" src="/intro.mp4" />
        <button type="button">外のボタン</button>
      </>,
    );
    const video = mediaOf('製品の紹介');
    emit(video, 'durationchange', { duration: 60 });
    screen.getByRole('button', { name: 'ミュート' }).focus();
    await user.keyboard('k');
    expect(video.paused).toBe(false);
    await user.keyboard('K');
    expect(video.paused).toBe(true);
    video.currentTime = 10;
    await user.keyboard('{ArrowRight}');
    expect(video.currentTime).toBe(15);
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(video.currentTime).toBe(5);
    await user.keyboard('{ArrowDown}');
    expect(video.volume).toBe(0.9);
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(video.volume).toBe(1);
    await user.keyboard('m');
    expect(video.muted).toBe(true);
    await user.keyboard('m');
    expect(video.muted).toBe(false);
    await user.keyboard('{Control>}k{/Control}{Meta>}m{/Meta}{Alt>}{ArrowRight}{/Alt}');
    expect(video.paused).toBe(true);
    expect(video.muted).toBe(false);
    expect(video.currentTime).toBe(5);
    screen.getByRole('button', { name: '外のボタン' }).focus();
    await user.keyboard('km{ArrowRight}');
    expect(video.paused).toBe(true);
    expect(video.muted).toBe(false);
    expect(video.currentTime).toBe(5);
  });

  it('再生位置のつまみの上では ↑↓ も位置を動かし、Space は再生する。音量のつまみの上の矢印は取らず、ボタンの上の Space は再生を切り替えない', async () => {
    const user = userEvent.setup();
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    emit(video, 'durationchange', { duration: 60 });
    video.currentTime = 10;
    seekOf().focus();
    await user.keyboard('{ArrowUp}');
    expect(video.currentTime).toBe(15);
    await user.keyboard('{ArrowDown}');
    expect(video.currentTime).toBe(10);
    expect(video.volume).toBe(1);
    await user.keyboard(' ');
    expect(video.paused).toBe(false);
    await user.keyboard(' ');
    expect(video.paused).toBe(true);
    // 音量のつまみの上の矢印は、つまみ（ブラウザ）に任せる。keydown を止めない
    expect(fireEvent.keyDown(volumeOf(), { key: 'ArrowLeft' })).toBe(true);
    expect(fireEvent.keyDown(volumeOf(), { key: 'ArrowUp' })).toBe(true);
    expect(video.currentTime).toBe(10);
    // 再生位置のつまみの上の矢印は、5 秒に読み替えるので止める
    expect(fireEvent.keyDown(seekOf(), { key: 'ArrowRight' })).toBe(false);
    screen.getByRole('button', { name: 'ミュート' }).focus();
    await user.keyboard(' ');
    expect(video.muted).toBe(true);
    expect(video.paused).toBe(true);
  });

  it('音量のつまみは、ミュートの間は 0 を指す。動かすと音量を書いてミュートを外す。0 まで下げると、ミュートのボタンが押された状態になる', () => {
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    const mute = screen.getByRole('button', { name: 'ミュート' });
    expect(volumeOf()).toHaveValue('1');
    expect(volumeOf()).toHaveAttribute('aria-valuetext', '100%');
    expect(mute).toHaveAttribute('aria-pressed', 'false');
    act(() => {
      video.muted = true;
    });
    expect(volumeOf()).toHaveValue('0');
    expect(mute).toHaveAttribute('aria-pressed', 'true');
    fireEvent.change(volumeOf(), { target: { value: '0.35' } });
    expect(video.volume).toBe(0.35);
    expect(video.muted).toBe(false);
    expect(volumeOf()).toHaveAttribute('aria-valuetext', '35%');
    expect(mute).toHaveAttribute('aria-pressed', 'false');
    fireEvent.change(volumeOf(), { target: { value: '0' } });
    expect(video.volume).toBe(0);
    expect(video.muted).toBe(false);
    expect(mute).toHaveAttribute('aria-pressed', 'true');
  });

  it('ミュートのボタン: 押すとミュートし、もう一度で元の音量に戻る。音量が 0 のときに外すと、聞こえる大きさ（0.5）へ戻す', async () => {
    const user = userEvent.setup();
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    const mute = screen.getByRole('button', { name: 'ミュート' });
    act(() => {
      video.volume = 0.8;
    });
    await user.click(mute);
    expect(video.muted).toBe(true);
    expect(video.volume).toBe(0.8);
    await user.click(mute);
    expect(video.muted).toBe(false);
    expect(volumeOf()).toHaveValue('0.8');
    act(() => {
      video.volume = 0;
    });
    expect(mute).toHaveAttribute('aria-pressed', 'true');
    await user.click(mute);
    expect(video.volume).toBe(0.5);
    expect(video.muted).toBe(false);
    expect(mute).toHaveAttribute('aria-pressed', 'false');
    // ↓ で 0 まで下げても、同じ「音が出ていない」状態になる
    mute.focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(video.volume).toBe(0);
    expect(mute).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{ArrowUp}');
    expect(video.volume).toBe(0.1);
  });

  it('再生速度はひとつを選ぶメニュー。いまの速度に印が付き、選ぶと playbackRate を書いて、ボタンの字と名前に出る。メニューの中の k は再生しない', async () => {
    const user = userEvent.setup();
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    const trigger = screen.getByRole('button', { name: '再生速度（1×）' });
    expect(trigger).toHaveTextContent('1×');
    trigger.focus();
    await user.keyboard('{Enter}');
    const menu = screen.getByRole('menu', { name: '再生速度（1×）' });
    const items = within(menu).getAllByRole('menuitemradio');
    expect(items.map((item) => `${item.textContent ?? ''}=${item.getAttribute('aria-checked') ?? ''}`)).toEqual(['0.5×=false', '0.75×=false', '1×=true', '1.25×=false', '1.5×=false', '2×=false']);
    await user.keyboard('k');
    expect(video.play).not.toHaveBeenCalled();
    await user.click(within(menu).getByRole('menuitemradio', { name: '1.5×' }));
    expect(video.playbackRate).toBe(1.5);
    emit(video, 'ratechange');
    expect(screen.getByRole('button', { name: '再生速度（1.5×）' })).toHaveTextContent('1.5×');
    // 要素の側で、一覧に無い速度に変えられても、ボタンはその速度を出す（印はどの項目にも付かない）
    video.playbackRate = 3;
    emit(video, 'ratechange');
    await user.click(screen.getByRole('button', { name: '再生速度（3×）' }));
    expect(screen.getAllByRole('menuitemradio').every((item) => item.getAttribute('aria-checked') === 'false')).toBe(true);
  });

  it('選べる速度は playbackRates で決める。1 つ以下なら、速度のボタンを出さない', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<VideoPlayer label="製品の紹介" src="/intro.mp4" playbackRates={[1, 1.2, 1.4]} />);
    await user.click(screen.getByRole('button', { name: '再生速度（1×）' }));
    expect(screen.getAllByRole('menuitemradio').map((item) => item.textContent)).toEqual(['1×', '1.2×', '1.4×']);
    rerender(<VideoPlayer label="製品の紹介" src="/intro.mp4" playbackRates={[1]} />);
    expect(controlNames('製品の紹介')).toEqual(['再生位置', '再生', 'ミュート', '音量']);
  });

  it('字幕が 1 つなら、出す・出さないのボタン。出す間だけ track 要素を置いて showing にする', async () => {
    const user = userEvent.setup();
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" tracks={[{ src: '/captions.en.vtt', srcLang: 'en', label: 'English', kind: 'captions' }]} />);
    const captions = screen.getByRole('button', { name: '字幕' });
    expect(captions).toHaveAttribute('aria-pressed', 'false');
    expect(captions).not.toHaveAttribute('aria-haspopup');
    expect(shownTracks('製品の紹介')).toEqual([]);
    await user.click(captions);
    expect(captions).toHaveAttribute('aria-pressed', 'true');
    expect(shownTracks('製品の紹介')).toEqual(['en:showing']);
    const track = mediaOf('製品の紹介').querySelector('track');
    expect(track).toHaveAttribute('src', '/captions.en.vtt');
    expect(track).toHaveAttribute('kind', 'captions');
    expect(track).toHaveAttribute('label', 'English');
    await user.click(captions);
    expect(shownTracks('製品の紹介')).toEqual([]);
  });

  it('字幕が 2 つ以上なら、選ぶメニュー（オフと各言語）。default の字幕だけを初めから置き、選び直すと track 要素ごと替わる', async () => {
    const user = userEvent.setup();
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" tracks={TRACKS} />);
    // 出さない字幕の track は置かない（Chrome が、まだ触られていない track を自分で showing にする。default 属性にも任せない）
    expect(shownTracks('製品の紹介')).toEqual(['ja:showing']);
    expect(mediaOf('製品の紹介').querySelector('track')).not.toHaveAttribute('default');
    expect(mediaOf('製品の紹介').querySelector('track')).toHaveAttribute('kind', 'subtitles');
    const captions = screen.getByRole('button', { name: '字幕' });
    expect(captions).toHaveAttribute('aria-haspopup', 'menu');
    expect(captions).not.toHaveAttribute('aria-pressed');
    await user.click(captions);
    const state = (): string[] => screen.getAllByRole('menuitemradio').map((item) => `${item.textContent ?? ''}=${item.getAttribute('aria-checked') ?? ''}`);
    expect(state()).toEqual(['オフ=false', '日本語=true', 'English=false']);
    await user.click(screen.getByRole('menuitemradio', { name: 'English' }));
    expect(shownTracks('製品の紹介')).toEqual(['en:showing']);
    await user.click(captions);
    expect(state()).toEqual(['オフ=false', '日本語=false', 'English=true']);
    await user.click(screen.getByRole('menuitemradio', { name: 'オフ' }));
    expect(shownTracks('製品の紹介')).toEqual([]);
    await user.click(captions);
    expect(state()).toEqual(['オフ=true', '日本語=false', 'English=false']);
  });

  it('default の字幕が無ければ、初めは出さない。別のオリジンの字幕のために crossOrigin を video へ渡せる', () => {
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" crossOrigin="anonymous" tracks={TRACKS.map(({ default: _first, ...track }) => track)} />);
    expect(shownTracks('製品の紹介')).toEqual([]);
    expect(mediaOf('製品の紹介')).toHaveAttribute('crossorigin', 'anonymous');
  });

  it('全画面にできる環境でだけボタンを出す。押すとプレーヤーの全体を全画面にし、もう一度押すか f でやめる。外からやめても状態が付いてくる', async () => {
    const user = userEvent.setup();
    const { request, exit } = stubFullscreen();
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const group = screen.getByRole('group', { name: '製品の紹介' });
    const button = screen.getByRole('button', { name: '全画面' });
    expect(controlNames('製品の紹介').at(-1)).toBe('全画面');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await user.click(button);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.contexts[0]).toBe(group);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    await user.click(button);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await user.keyboard('f');
    expect(request).toHaveBeenCalledTimes(2);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('F');
    expect(exit).toHaveBeenCalledTimes(2);
    // 別の要素が全画面になっても、このプレーヤーのボタンは押された状態にならない
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: document.body });
    act(() => {
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('全画面を断られても（埋め込んだ枠が許していない、など）、断りを外へ漏らさず、そのまま再生を続けられる', async () => {
    const user = userEvent.setup();
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    stubFullscreen();
    Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: () => Promise.reject(new TypeError('Permissions check failed')) });
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    await user.click(screen.getByRole('button', { name: '全画面' }));
    await new Promise((done) => setTimeout(done, 0));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '全画面' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('要素の全画面が無い環境（iPhone）では、video の webkitEnterFullscreen を呼ぶ。全画面が何も無ければ、ボタンも f も無い', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    expect(screen.queryByRole('button', { name: '全画面' })).toBeNull();
    screen.getByRole('button', { name: 'ミュート' }).focus();
    await user.keyboard('f');
    unmount();
    const enter = vi.fn();
    Object.defineProperty(HTMLVideoElement.prototype, 'webkitEnterFullscreen', { configurable: true, value: enter });
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    await user.click(screen.getByRole('button', { name: '全画面' }));
    expect(enter).toHaveBeenCalledTimes(1);
    expect(enter.mock.contexts[0]).toBe(mediaOf('製品の紹介'));
  });

  it('続きを待つ間は絵の上に「処理中」の印を出し、再生が進むか、止めるか、読み直すと消す。時間が進む合図だけでは消さない', () => {
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    const waiting = (): HTMLElement | null => screen.queryByRole('status');
    expect(waiting()).toBeNull();
    emit(video, 'waiting', { paused: false });
    expect(waiting()).toHaveTextContent('処理中');
    expect(waiting()?.closest('.g-player-frame')).not.toBeNull();
    emit(video, 'timeupdate');
    emit(video, 'progress');
    expect(waiting()).not.toBeNull();
    emit(video, 'playing');
    expect(waiting()).toBeNull();
    for (const end of ['canplay', 'pause', 'ended', 'emptied']) {
      emit(video, 'waiting');
      expect(waiting(), end).not.toBeNull();
      emit(video, end);
      expect(waiting(), end).toBeNull();
    }
  });

  it('読めなかったら、絵の所に alert で文を出し、待っている印は消す。読み直すと文も消える', () => {
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    expect(screen.queryByRole('alert')).toBeNull();
    emit(video, 'waiting');
    emit(video, 'error', { error: { code: 4 } });
    expect(screen.getByRole('alert')).toHaveTextContent('再生できませんでした');
    expect(screen.getByRole('alert').closest('.g-player-frame')).not.toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    emit(video, 'emptied', { error: null });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('候補（source）を並べたときは、どれも読めなかったときに文を出す。途中の 1 つが読めないだけでは出さない', () => {
    render(
      <VideoPlayer
        label="製品の紹介"
        src={[
          { src: '/intro.webm', type: 'video/webm' },
          { src: '/intro.mp4', type: 'video/mp4' },
        ]}
      />,
    );
    const video = mediaOf('製品の紹介');
    const sources = [...video.querySelectorAll('source')];
    expect(video).not.toHaveAttribute('src');
    expect(sources.map((source) => `${source.getAttribute('src') ?? ''} ${source.getAttribute('type') ?? ''}`)).toEqual(['/intro.webm video/webm', '/intro.mp4 video/mp4']);
    // source の error は親へ上がらない（bubbles: false）。それでも受けられること
    fireEvent(sources[0] as HTMLSourceElement, new Event('error'));
    expect(screen.queryByRole('alert')).toBeNull();
    define(video, { networkState: 3 });
    fireEvent(sources[1] as HTMLSourceElement, new Event('error'));
    expect(screen.getByRole('alert')).toHaveTextContent('再生できませんでした');
  });

  it('候補（source）を差し替えると load() を呼んで読み直させる。同じ並びなら呼ばない。文字列の src は属性の差し替えに任せる', () => {
    const first = [{ src: '/a.webm' }, { src: '/a.mp4' }];
    const { rerender } = render(<VideoPlayer label="製品の紹介" src={first} />);
    const video = mediaOf('製品の紹介');
    expect(video.load).not.toHaveBeenCalled();
    rerender(<VideoPlayer label="製品の紹介" src={[{ src: '/a.webm' }, { src: '/a.mp4' }]} />);
    expect(video.load).not.toHaveBeenCalled();
    rerender(<VideoPlayer label="製品の紹介" src={[{ src: '/b.webm' }, { src: '/b.mp4' }]} />);
    expect(video.load).toHaveBeenCalledTimes(1);
    expect(mediaOf('製品の紹介')).toBe(video);
    rerender(<VideoPlayer label="製品の紹介" src="/c.mp4" />);
    expect(video).toHaveAttribute('src', '/c.mp4');
    expect(video.querySelector('source')).toBeNull();
    rerender(<VideoPlayer label="製品の紹介" src="/d.mp4" />);
    expect(video).toHaveAttribute('src', '/d.mp4');
    expect(video.load).toHaveBeenCalledTimes(2);
  });

  it('U-46 置いた直後の networkState が 3 でも（資源を選んでいる途中）、失敗と決めない。1 タスク後も 3 のままなら、文を出す', async () => {
    // Chrome は、src を書いた直後から次のタスクまで、networkState を 3（NO_SOURCE）にする。押した中で置くと、effect がその間に走る
    let networkState = 3;
    vi.spyOn(HTMLMediaElement.prototype, 'networkState', 'get').mockImplementation(() => networkState);
    const task = (): Promise<void> => act(() => new Promise<void>((done) => setTimeout(done, 0)));
    const { unmount } = render(<VideoPlayer label="製品の紹介" src="/intro.mp4" preload="none" />);
    expect(screen.queryByRole('alert')).toBeNull();
    networkState = 1;
    await task();
    expect(screen.queryByRole('alert')).toBeNull();
    unmount();
    // 置く前に読めなくなっていた（サーバーで描いた要素が、hydration の前に失敗した）ときは、3 のまま
    networkState = 3;
    render(<VideoPlayer label="製品の紹介" src="/missing.mp4" preload="none" />);
    expect(screen.queryByRole('alert')).toBeNull();
    await task();
    expect(screen.getByRole('alert')).toHaveTextContent('再生できませんでした');
  });

  it('U-46 再生した後で src を差し替えても、文を出したままにしない（読み始めの loadstart で読み直す）', () => {
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" preload="none" />);
    const video = mediaOf('製品の紹介');
    // Chrome の順（実測）: emptied → timeupdate（どちらも networkState は 3）→ loadstart（読み始めて 2）→ suspend（1）
    emit(video, 'emptied', { networkState: 3 });
    emit(video, 'timeupdate');
    emit(video, 'loadstart', { networkState: 2 });
    emit(video, 'suspend', { networkState: 1 });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('U-46 長さが分からない間と、終わりの無い配信では、← → で再生位置を動かさない', async () => {
    const user = userEvent.setup();
    render(<VideoPlayer label="製品の紹介" src="/live.m3u8" />);
    const video = mediaOf('製品の紹介');
    video.currentTime = 100;
    screen.getByRole('button', { name: '再生' }).focus();
    await user.keyboard('{ArrowRight}{ArrowLeft}');
    expect(video.currentTime).toBe(100);
    emit(video, 'durationchange', { duration: Infinity });
    expect(seekOf()).toBeDisabled();
    await user.keyboard('{ArrowRight}{ArrowLeft}');
    expect(video.currentTime).toBe(100);
    emit(video, 'durationchange', { duration: 300 });
    await user.keyboard('{ArrowRight}');
    expect(video.currentTime).toBe(105);
  });

  it('U-46 選んだ字幕は src で持つ。tracks が差し替わったら、同じ src、無ければ同じ言語、それも無ければ default、default も無ければオフ', async () => {
    const user = userEvent.setup();
    const fr = { src: '/b.fr.vtt', srcLang: 'fr', label: 'Français' };
    const de = { src: '/b.de.vtt', srcLang: 'de', label: 'Deutsch' };
    const { rerender } = render(<VideoPlayer label="製品の紹介" src="/a.mp4" tracks={TRACKS} />);
    const state = (): string[] => screen.getAllByRole('menuitemradio').map((item) => `${item.textContent ?? ''}=${item.getAttribute('aria-checked') ?? ''}`);
    // まだ選んでいない間は、差し替わった tracks の default に従う（位置では選ばない）
    rerender(<VideoPlayer label="製品の紹介" src="/b.mp4" tracks={[fr, de, { src: '/b.en.vtt', srcLang: 'en', label: 'English', default: true }]} />);
    expect(shownTracks('製品の紹介')).toEqual(['en:showing']);
    await user.click(screen.getByRole('button', { name: '字幕' }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Deutsch' }));
    expect(shownTracks('製品の紹介')).toEqual(['de:showing']);
    // 並びが変わっても、同じ src
    rerender(<VideoPlayer label="製品の紹介" src="/b.mp4" tracks={[de, fr]} />);
    expect(shownTracks('製品の紹介')).toEqual(['de:showing']);
    // 同じ src が無ければ、同じ言語
    rerender(<VideoPlayer label="製品の紹介" src="/c.mp4" tracks={[fr, { src: '/c.de.vtt', srcLang: 'de', label: 'Deutsch' }]} />);
    expect(mediaOf('製品の紹介').querySelector('track')).toHaveAttribute('src', '/c.de.vtt');
    // 言語も無ければ、default
    rerender(<VideoPlayer label="製品の紹介" src="/a.mp4" tracks={TRACKS} />);
    expect(shownTracks('製品の紹介')).toEqual(['ja:showing']);
    await user.click(screen.getByRole('button', { name: '字幕' }));
    expect(state()).toEqual(['オフ=false', '日本語=true', 'English=false']);
    await user.keyboard('{Escape}');
    // default も無ければ、オフ（メニューの印も「オフ」に付く）
    rerender(<VideoPlayer label="製品の紹介" src="/d.mp4" tracks={[fr, { src: '/d.en.vtt', srcLang: 'en', label: 'English' }]} />);
    expect(shownTracks('製品の紹介')).toEqual([]);
    await user.click(screen.getByRole('button', { name: '字幕' }));
    expect(state()).toEqual(['オフ=true', 'Français=false', 'English=false']);
  });

  it('U-46 tracks が後から届いても、default の字幕を出す。オフを選んだ後は、差し替わってもオフのまま', async () => {
    const user = userEvent.setup();
    const ja = { src: '/captions.ja.vtt', srcLang: 'ja', label: '日本語', default: true };
    const { rerender } = render(<VideoPlayer label="製品の紹介" src="/intro.mp4" tracks={[]} />);
    rerender(<VideoPlayer label="製品の紹介" src="/intro.mp4" tracks={[ja]} />);
    expect(shownTracks('製品の紹介')).toEqual(['ja:showing']);
    expect(screen.getByRole('button', { name: '字幕' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: '字幕' }));
    expect(shownTracks('製品の紹介')).toEqual([]);
    rerender(<VideoPlayer label="製品の紹介" src="/next.mp4" tracks={[{ ...ja, src: '/next.ja.vtt' }]} />);
    expect(shownTracks('製品の紹介')).toEqual([]);
    expect(screen.getByRole('button', { name: '字幕' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('U-46 k・m・f・Space の押しっぱなし（repeat）では、切り替えを繰り返さない。矢印は繰り返す', () => {
    const { request } = stubFullscreen();
    render(<VideoPlayer label="製品の紹介" src="/intro.mp4" />);
    const video = mediaOf('製品の紹介');
    emit(video, 'durationchange', { duration: 60 });
    const seek = seekOf();
    seek.focus();
    fireEvent.keyDown(seek, { key: 'k' });
    expect(video.paused).toBe(false);
    // 既定の動き（Space でページが送られる）は、押しっぱなしの間も止める
    expect(fireEvent.keyDown(seek, { key: 'k', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(seek, { key: ' ', repeat: true })).toBe(false);
    expect(video.paused).toBe(false);
    fireEvent.keyDown(seek, { key: 'm' });
    fireEvent.keyDown(seek, { key: 'm', repeat: true });
    expect(video.muted).toBe(true);
    fireEvent.keyDown(seek, { key: 'f' });
    fireEvent.keyDown(seek, { key: 'f', repeat: true });
    expect(request).toHaveBeenCalledTimes(1);
    video.currentTime = 10;
    fireEvent.keyDown(seek, { key: 'ArrowRight' });
    fireEvent.keyDown(seek, { key: 'ArrowRight', repeat: true });
    expect(video.currentTime).toBe(20);
  });

  it('onPlay・onPause・onEnded と、onTimeUpdate（秒）を呼ぶ。mediaRef は video 要素に届き、再生の間の描き直しでは呼び直さない', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    const mediaRef = vi.fn();
    render(
      <VideoPlayer
        label="製品の紹介"
        src="/intro.mp4"
        mediaRef={mediaRef}
        onPlay={() => calls.push('play')}
        onPause={() => calls.push('pause')}
        onEnded={() => calls.push('ended')}
        onTimeUpdate={(seconds) => calls.push(`time ${String(seconds)}`)}
      />,
    );
    const video = mediaOf('製品の紹介');
    expect(mediaRef).toHaveBeenCalledTimes(1);
    expect(mediaRef).toHaveBeenCalledWith(video);
    await user.click(screen.getByRole('button', { name: '再生' }));
    video.currentTime = 1.25;
    emit(video, 'timeupdate');
    video.currentTime = 2.5;
    emit(video, 'timeupdate');
    await user.click(screen.getByRole('button', { name: '一時停止' }));
    emit(video, 'ended');
    expect(calls).toEqual(['play', 'time 1.25', 'time 2.5', 'pause', 'ended']);
    expect(mediaRef).toHaveBeenCalledTimes(1);
  });

  it('文言は GassanProvider の labels に従う（英語）。時間の読み上げは、単数と複数を分ける', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <VideoPlayer label="Product tour" src="/intro.mp4" tracks={TRACKS} />
      </GassanProvider>,
    );
    const video = mediaOf('Product tour');
    expect(controlNames('Product tour')).toEqual(['Seek', 'Play', 'Mute', 'Volume', 'Playback speed (1×)', 'Captions']);
    emit(video, 'durationchange', { duration: 3661 });
    video.currentTime = 62;
    emit(video, 'timeupdate');
    expect(screen.getByRole('slider', { name: 'Seek' })).toHaveAttribute('aria-valuetext', '1 minute 2 seconds of 1 hour 1 minute 1 second');
    emit(video, 'error', { error: { code: 2 } });
    expect(screen.getByRole('alert')).toHaveTextContent('This media could not be played');
  });

  it('CSS: 帯は絵の下に置き（重ねない）、狭い器と指で触る端末では音量のつまみを出さない。全画面では絵が残りの高さを取る', () => {
    const rule = (selector: string): string => {
      const at = css.indexOf(`${selector} {`);
      if (at < 0) throw new Error(`styles.css に ${selector} が無い`);
      return css.slice(at, css.indexOf('}', at));
    };
    expect(rule('.g-player')).toContain('container-type: inline-size');
    expect(rule('.g-player-bar')).not.toMatch(/position:\s*(absolute|fixed|sticky)/);
    expect(rule('.g-player-frame')).toContain('aspect-ratio: var(--g-ratio, 16 / 9)');
    expect(css).toMatch(/@container \(max-width: 26rem\) \{\s*\.g-player-volume \{ display: none; \}/);
    expect(css).toMatch(/@media \(pointer: coarse\) \{\s*\.g-player-volume \{ display: none; \}/);
    expect(rule('.g-player:fullscreen')).toContain('grid-template-rows: minmax(0, 1fr) auto');
    expect(rule('.g-player:fullscreen > .g-player-frame')).toContain('aspect-ratio: auto');
  });
});

describe('音声のプレーヤー / U-47', () => {
  it('音声は 1 行で、「再生 → 再生位置 → ミュート → 音量 → 速度」の順。字幕と全画面のボタンは無い', () => {
    stubFullscreen();
    render(
      <AudioPlayer
        label="今週の放送"
        data-testid="radio"
        src={[
          { src: '/show.ogg', type: 'audio/ogg' },
          { src: '/show.mp3', type: 'audio/mpeg' },
        ]}
      />,
    );
    const group = screen.getByRole('group', { name: '今週の放送' });
    const audio = mediaOf('今週の放送');
    expect(group).toHaveAttribute('data-testid', 'radio');
    expect(group).toHaveAttribute('data-kind', 'audio');
    expect(audio.tagName).toBe('AUDIO');
    expect(audio).not.toHaveAttribute('controls');
    expect(audio).toHaveAttribute('preload', 'metadata');
    expect([...audio.querySelectorAll('source')].map((source) => source.getAttribute('src'))).toEqual(['/show.ogg', '/show.mp3']);
    expect(controlNames('今週の放送')).toEqual(['再生', '再生位置', 'ミュート', '音量', '再生速度（1×）']);
    expect(group.querySelector('.g-player-frame')).toBeNull();
  });

  it('音声も同じ操作とキーで動く（再生・k・←→・m・速度）。f は何もしない', async () => {
    const user = userEvent.setup();
    const { request } = stubFullscreen();
    const mediaRef = vi.fn();
    render(<AudioPlayer label="今週の放送" src="/show.mp3" preload="none" mediaRef={mediaRef} />);
    const audio = mediaOf('今週の放送');
    expect(audio).toHaveAttribute('preload', 'none');
    expect(mediaRef).toHaveBeenCalledWith(audio);
    emit(audio, 'durationchange', { duration: 1800 });
    await user.click(screen.getByRole('button', { name: '再生' }));
    expect(audio.paused).toBe(false);
    await user.keyboard('k');
    expect(audio.paused).toBe(true);
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(audio.currentTime).toBe(10);
    await user.keyboard('m');
    expect(audio.muted).toBe(true);
    await user.keyboard('f');
    expect(request).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: '再生速度（1×）' }));
    await user.click(screen.getByRole('menuitemradio', { name: '2×' }));
    expect(audio.playbackRate).toBe(2);
    expect(screen.getByRole('slider', { name: '再生位置' })).toHaveAttribute('aria-valuetext', '30 分 0 秒のうち 10 秒');
  });

  it('音声は、続きを待つ間、再生のボタンに「処理中」の印を重ねる（ボタンの名前は変えず、押せるまま）', async () => {
    const user = userEvent.setup();
    render(<AudioPlayer label="今週の放送" src="/show.mp3" />);
    const audio = mediaOf('今週の放送');
    await user.click(screen.getByRole('button', { name: '再生' }));
    emit(audio, 'waiting');
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('処理中');
    expect(status.parentElement).toBe(screen.getByRole('button', { name: '一時停止' }).parentElement);
    expect(css).toContain('.g-player-play > .g-player-wait { place-self: center; pointer-events: none; }');
    await user.click(screen.getByRole('button', { name: '一時停止' }));
    expect(audio.paused).toBe(true);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('音声が読めなかったら、帯の下に alert で文を出す', () => {
    render(<AudioPlayer label="今週の放送" src="/show.mp3" />);
    emit(mediaOf('今週の放送'), 'error', { error: { code: 4 } });
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('再生できませんでした');
    expect(alert.previousElementSibling).toHaveClass('g-player-bar');
  });

  it('CSS: 狭い器では、音声の合計の時間を出さずに 1 行に収め、もっと狭い器では 2 行に分ける', () => {
    expect(css).toMatch(/@container \(max-width: 26rem\) \{[^}]*\}\s*\.g-player\[data-kind="audio"\] \.g-player-seek \{ flex-basis: 5rem; \}\s*\.g-player\[data-kind="audio"\] \.g-player-time:last-child \{ display: none; \}/);
    // 2 行目へ送るのは、再生位置の後ろ（ミュートと速度）。再生位置は、再生のボタンの残りを全部取る
    expect(css).toMatch(/@container \(max-width: 20rem\) \{\s*\.g-player\[data-kind="audio"\] \.g-player-seek \{ flex-basis: calc\(100% - var\(--g-tap\) - 4px\); \}\s*\}/);
    expect(css).toContain('.g-player-bar { display: flex; flex-wrap: wrap; align-items: center; column-gap: 4px;');
  });
});
