import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref, type RefObject } from 'react';

import { Button, IconButton } from './button';
import { Spinner } from './feedback';
import { mergeRefs, percentOf } from './internal/controllable';
import { Icon, PathIcon } from './internal/icons';
import { clockOf, spokenTime, useMediaState, type MediaState } from './internal/media';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';
import { Menu, type MenuItem } from './overlay';
import { ModalSlider } from './slider';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 再生する物の候補。 */
export interface PlayerSource {
  src: string;
  /** MIME の型（'video/mp4'）。渡すと、ブラウザは再生できない形式を読み込まずに飛ばせる。 */
  type?: string;
}

/** 字幕。WebVTT のファイルを渡す。 */
export interface PlayerTrack {
  src: string;
  /** 言語（'ja'）。 */
  srcLang: string;
  /** 選ぶ項目に出す名前（「日本語」）。 */
  label: string;
  /** 既定 'subtitles'（せりふの訳）。音の説明も含むなら 'captions'。 */
  kind?: 'subtitles' | 'captions';
  /** 初めから出す。 */
  default?: boolean;
}

/** 動画と音声のどちらのプレーヤーにもある props。 */
export interface PlayerBaseProps extends DataAttributes {
  /** 再生する物。形式の違う候補を並べると、ブラウザが再生できる最初の物を選ぶ。 */
  src: string | readonly PlayerSource[];
  /** プレーヤーの名前（読み上げ。「製品の紹介」など、何の動画・音声か）。 */
  label: string;
  /** 選べる再生速度。既定 0.5〜2 の 6 つ。1 つ以下なら、速度のボタンを出さない。 */
  playbackRates?: readonly number[];
  /** 再生の前に読んでおく量。既定 'metadata'（長さだけ）。 */
  preload?: 'none' | 'metadata' | 'auto';
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  /** 再生位置が進んだとき（秒）。1 秒に数回呼ばれる。 */
  onTimeUpdate?: (seconds: number) => void;
  className?: string;
}

export interface VideoPlayerProps extends PlayerBaseProps {
  /** 再生の前に出す絵。 */
  poster?: string;
  /** "16 / 9" のような比率。既定 16 / 9。読み込む前から場所を確保する。 */
  ratio?: string;
  /** 字幕。1 つなら出す・出さないのボタンに、2 つ以上なら選ぶメニューになる。 */
  tracks?: readonly PlayerTrack[];
  /** 別のオリジンから字幕を読むときの指定（動画の側にも CORS のヘッダが要る）。 */
  crossOrigin?: 'anonymous' | 'use-credentials';
  /** video 要素への ref（再生位置を保存して続きから始める、など）。 */
  mediaRef?: Ref<HTMLVideoElement>;
}

export interface AudioPlayerProps extends PlayerBaseProps {
  /** audio 要素への ref。 */
  mediaRef?: Ref<HTMLAudioElement>;
}

const RATES: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2];
const NO_TRACKS: readonly PlayerTrack[] = [];
/** ←→ で動く秒数と、↑↓ で動く音量。 */
const SKIP = 5;
const VOLUME_STEP = 0.1;

/** 印。20×20 の線画。この部品だけが使うので、共有の表（ICONS）には入れない。 */
const SPEAKER = 'M3.5 8H6l3.5-3v10L6 12H3.5V8Z';
const VOLUME_ICON = `${SPEAKER}M12.5 7.5a3.5 3.5 0 0 1 0 5M14.75 5.5a6.5 6.5 0 0 1 0 9`;
const MUTED_ICON = `${SPEAKER}M12.75 8l3.75 4M16.5 8l-3.75 4`;
const CAPTIONS_ICON =
  'M4.5 5h11A1.5 1.5 0 0 1 17 6.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 13.5v-7A1.5 1.5 0 0 1 4.5 5ZM9 8.9a1.6 1.6 0 1 0 0 2.2M14 8.9a1.6 1.6 0 1 0 0 2.2';
const EXPAND_ICON = 'M4.5 8V5.5a1 1 0 0 1 1-1H8M12 4.5h2.5a1 1 0 0 1 1 1V8M15.5 12v2.5a1 1 0 0 1-1 1H12M8 15.5H5.5a1 1 0 0 1-1-1V12';
const SHRINK_ICON = 'M8 4.5V7a1 1 0 0 1-1 1H4.5M15.5 8H13a1 1 0 0 1-1-1V4.5M12 15.5V13a1 1 0 0 1 1-1h2.5M4.5 12H7a1 1 0 0 1 1 1v2.5';

/* -------------------------------------------------------------------------- */
/* 操作                                                                       */
/* -------------------------------------------------------------------------- */

/** 要素への操作。結果は要素の合図で state に戻ってくる（ここでは state を書かない）。 */
interface Player {
  state: MediaState;
  toggle: () => void;
  seekTo: (seconds: number) => void;
  seekBy: (seconds: number) => void;
  setVolume: (volume: number) => void;
  nudgeVolume: (delta: number) => void;
  toggleMute: () => void;
  setRate: (rate: number) => void;
}

/** 音が出ていない（ミュートか、音量が 0）。ミュートのボタンと音量のつまみは、これを同じ 1 つの状態として見せる。 */
const isSilent = (media: { muted: boolean; volume: number }): boolean => media.muted || media.volume === 0;

/**
 * 内側の ref と利用側の ref を 1 つにまとめ、描き直しても同じ関数を渡す。
 * 再生の間は 1 秒に数回描き直すので、そのたびに作ると、利用側の ref が毎回 null と要素で呼ばれる。
 */
function useMergedRef<T>(inner: RefObject<T | null>, outer: Ref<T> | undefined): (node: T | null) => void {
  return useMemo(() => mergeRefs(inner, outer), [inner, outer]);
}

function usePlayer(ref: RefObject<HTMLMediaElement | null>): Player {
  const state = useMediaState(ref);
  const withMedia = (action: (media: HTMLMediaElement) => void): void => {
    if (ref.current) action(ref.current);
  };
  const seekTo = (seconds: number): void =>
    withMedia((media) => {
      // 長さが分からない間と、終わりの無い配信では、動かさない（つまみが使えないのと同じ条件。0 へ書くと、頭へ飛ぶ）
      if (!Number.isFinite(media.duration) || media.duration <= 0) return;
      media.currentTime = Math.min(Math.max(0, seconds), media.duration);
    });
  const setVolume = (volume: number): void =>
    withMedia((media) => {
      media.volume = Math.min(1, Math.max(0, volume));
      media.muted = false;
    });
  return {
    state,
    toggle: () =>
      withMedia((media) => {
        // 始められなかった理由（読めない・始まる前に止めた）は要素の合図（error・pause）で state に出るので、ここでは受けるだけにする
        if (media.paused) void media.play().catch(() => undefined);
        else media.pause();
      }),
    seekTo,
    seekBy: (seconds) => withMedia((media) => seekTo(media.currentTime + seconds)),
    setVolume,
    nudgeVolume: (delta) => withMedia((media) => setVolume(Math.round(((isSilent(media) ? 0 : media.volume) + delta) * 100) / 100)),
    toggleMute: () =>
      withMedia((media) => {
        if (!isSilent(media)) {
          media.muted = true;
          return;
        }
        // 音量を 0 まで下げてあったら、聞こえる大きさへ戻す（ミュートを外しても無音のまま、にしない）
        if (media.volume === 0) media.volume = 0.5;
        media.muted = false;
      }),
    setRate: (rate) =>
      withMedia((media) => {
        media.playbackRate = rate;
      }),
  };
}

/**
 * プレーヤーの中にフォーカスがある間だけ効くキー。k と Space（ボタンの上では、そのボタンを押す）で再生と一時停止、
 * ←→ で 5 秒、↑↓ で音量、m でミュート、f で全画面。再生位置のつまみの上では ↑↓ も位置を動かし、
 * 音量のつまみの上の矢印はつまみに任せる。メニューの中の字は、項目を頭文字で探すのに使うので取らない。
 */
function handleKeys(event: ReactKeyboardEvent<HTMLElement>, player: Player, toggleFullscreen?: () => void): void {
  const { target } = event;
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if (!(target instanceof Element) || target.closest('[role="menu"]')) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const forward = key === 'ArrowRight' || key === 'ArrowUp';
  // 切り替えは、押しっぱなし（repeat）では繰り返さない。既定の動き（Space でページが送られる）は止めたまま。矢印は繰り返す
  const once = (action: () => void): void => {
    if (!event.repeat) action();
  };
  if (key === 'k' || (key === ' ' && !target.closest('button'))) once(player.toggle);
  else if (key === 'm') once(player.toggleMute);
  else if (key === 'f' && toggleFullscreen) once(toggleFullscreen);
  else if (!key.startsWith('Arrow') || target.closest('.g-player-volume')) return;
  else if (key === 'ArrowLeft' || key === 'ArrowRight' || target.closest('.g-player-seek')) player.seekBy(forward ? SKIP : -SKIP);
  else player.nudgeVolume(forward ? VOLUME_STEP : -VOLUME_STEP);
  event.preventDefault();
}

/**
 * 候補を並べたとき（source 要素）は、差し替えても要素が自分では読み直さないので、読み直させる。
 * 文字列 1 つなら src 属性に渡し、ブラウザが差し替えを見て読み直す。
 */
function useSources(ref: RefObject<HTMLMediaElement | null>, src: string | readonly PlayerSource[]): { src?: string; children: ReactNode } {
  const list = typeof src === 'string' ? [] : src;
  const key = list.map((source) => source.src).join(' ');
  const loaded = useRef(key);
  useEffect(() => {
    if (loaded.current === key) return;
    loaded.current = key;
    ref.current?.load();
  }, [ref, key]);
  return {
    src: typeof src === 'string' ? src : undefined,
    children: list.map((source) => <source key={source.src} src={source.src} type={source.type} />),
  };
}

/* -------------------------------------------------------------------------- */
/* 操作の帯                                                                   */
/* -------------------------------------------------------------------------- */

interface PlayerBarProps {
  kind: 'video' | 'audio';
  player: Player;
  rates: readonly number[];
  /** 速度の後ろに置くボタン（字幕・全画面）。 */
  children?: ReactNode;
}

/**
 * 操作の帯。並びは、動画なら「再生位置 → 再生 → 音 → 速度 → …」（位置が上の行）、音声なら「再生 → 再生位置 → 音 → 速度」の 1 行
 * （20rem 以下の器では、音から後ろを 2 行目へ送る。CSS）。Tab の順は、どちらも見た目の順と同じ。
 */
function PlayerBar({ kind, player, rates, children }: PlayerBarProps): ReactNode {
  const labels = useLabels();
  const { state } = player;
  const withHours = state.duration >= 3600;
  const silent = isSilent(state);
  const rateText = labels.mediaRate(state.rate);
  const rateItems: MenuItem[] = rates.map((rate) => ({
    value: String(rate),
    label: labels.mediaRate(rate),
    checked: rate === state.rate,
    onSelect: () => player.setRate(rate),
  }));

  // 見える時間は飾りで、位置はつまみが読み上げる
  const seek = (
    <div className="g-player-seek" style={{ '--g-player-buffered': `${String(percentOf(state.buffered, 0, state.duration))}%` } as CSSProperties}>
      <span className="g-player-time" aria-hidden="true">
        {clockOf(state.time, withHours)}
      </span>
      <ModalSlider
        aria-label={labels.mediaSeek}
        min={0}
        max={state.duration}
        step={0.1}
        value={Math.min(state.time, state.duration)}
        onValueChange={player.seekTo}
        // 長さが分からない間（と、終わりの無い配信）は、経った時間だけを読み上げる
        formatValue={(value) => (state.duration > 0 ? labels.mediaPosition(spokenTime(labels, value), spokenTime(labels, state.duration)) : spokenTime(labels, state.time))}
        disabled={state.duration === 0}
      />
      <span className="g-player-time" aria-hidden="true">
        {state.duration > 0 ? clockOf(state.duration, withHours) : '–:––'}
      </span>
    </div>
  );

  // 帯は、右から左の言語でも左から右に並べる（再生の操作と再生位置は、文の向きではなく時間の向きに従う。「1×」も裏返らない）。
  // CSS の direction ではなく dir 属性で決める（スライダーの塗りの向きは :dir() で決まり、:dir() は属性を見る）
  return (
    <div className="g-player-bar" dir="ltr">
      {kind === 'video' ? seek : null}
      <span className="g-player-play">
        <IconButton label={state.paused ? labels.mediaPlay : labels.mediaPause} onClick={player.toggle}>
          <Icon name={state.paused ? 'play' : 'pause'} />
        </IconButton>
        {/* 音声は絵が無いので、待っている印を再生のボタンに重ねる（動画は絵の上に出す） */}
        {kind === 'audio' && state.waiting ? <Spinner size="sm" className="g-player-wait" /> : null}
      </span>
      {kind === 'audio' ? seek : null}
      <IconButton label={labels.mediaMute} aria-pressed={silent} onClick={player.toggleMute}>
        <PathIcon d={silent ? MUTED_ICON : VOLUME_ICON} />
      </IconButton>
      <ModalSlider
        className="g-player-volume"
        aria-label={labels.mediaVolume}
        min={0}
        max={1}
        step={0.05}
        value={silent ? 0 : state.volume}
        onValueChange={player.setVolume}
        formatValue={(value) => `${String(Math.round(value * 100))}%`}
      />
      {rates.length > 1 ? (
        <Menu
          side="above"
          align="end"
          items={rateItems}
          trigger={
            <Button variant="tertiary" size="sm" className="g-player-rate" aria-label={labels.mediaSpeed(rateText)}>
              {rateText}
            </Button>
          }
        />
      ) : null}
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* VideoPlayer                                                                */
/* -------------------------------------------------------------------------- */

/**
 * 字幕は、出す 1 本の track 要素だけを置いて showing にする（選び直すと要素ごと替わり、出さないなら置かない）。
 * 全部を置いて mode で切り替えないのは、Chrome が、ほかの字幕が showing のとき、スクリプトがまだ mode を書き換えていない
 * track を自分で showing にするため（実測。disabled のままの track に disabled と書いても、書き換えたことにならない）。
 * hidden を経て disabled にすれば止まるが、その 1 度の hidden で、出さない字幕のファイルまで全部読みに行く。
 * track の default 属性にも任せない（ブラウザの選び方と、この部品の選び方を二重にしない）。
 */
const showTrack = (element: HTMLTrackElement | null): void => {
  if (element) element.track.mode = 'showing';
};

/** 選んだ字幕。undefined は、まだ選んでいない。null は「オフ」を選んだ。 */
type CaptionChoice = Pick<PlayerTrack, 'src' | 'srcLang'> | null | undefined;

/**
 * 出す字幕の位置（出さないなら -1）。選んだ字幕は位置ではなく src で持ち、描くたびに tracks から引く
 * （次の動画へ差し替わったとき、同じ位置の別の言語を出さない）。同じ src が無ければ同じ言語、それも無ければ default。
 */
function captionIndex(tracks: readonly PlayerTrack[], choice: CaptionChoice): number {
  if (choice === null) return -1;
  if (choice) {
    const same = tracks.findIndex((track) => track.src === choice.src);
    if (same >= 0) return same;
    const language = tracks.findIndex((track) => track.srcLang === choice.srcLang);
    if (language >= 0) return language;
  }
  return tracks.findIndex((track) => track.default);
}

/** iPhone の Safari は要素の全画面を持たず、video 要素だけを OS のプレーヤーで全画面にできる。 */
const hasNativeFullscreen = (video: HTMLVideoElement): video is HTMLVideoElement & { webkitEnterFullscreen: () => void } =>
  'webkitEnterFullscreen' in video;

interface Fullscreen {
  /** 全画面にできる環境か。描画の後でしか分からない。 */
  supported: boolean;
  active: boolean;
  toggle: () => void;
}

/** プレーヤーの全体（操作の帯ごと）を全画面にする。 */
function useFullscreen(root: RefObject<HTMLElement | null>, video: RefObject<HTMLVideoElement | null>): Fullscreen {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);
  useEffect(() => {
    setSupported(document.fullscreenEnabled || (video.current !== null && hasNativeFullscreen(video.current)));
    const sync = (): void => setActive(root.current !== null && document.fullscreenElement === root.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, [root, video]);
  const toggle = (): void => {
    const element = root.current;
    if (!element) return;
    if (document.fullscreenElement === element) void document.exitFullscreen();
    // 全画面を断られたら（埋め込んだ枠が許していない、など）、そのままの大きさで再生を続ける
    else if (document.fullscreenEnabled) void element.requestFullscreen().catch(() => undefined);
    else if (video.current && hasNativeFullscreen(video.current)) video.current.webkitEnterFullscreen();
  };
  return { supported, active, toggle };
}

/**
 * 動画のプレーヤー。U-46。
 *
 * ブラウザの controls を使わず、操作を gassan のボタンとつまみで描く（見た目と名前を、ブラウザと言語に依らずそろえる）。
 * 操作の帯は絵の下にいつも出す（絵に重ねて隠すと、ポインタを乗せないと見つからず、字幕にも被る）。
 * 自動再生とループは持たない（B-11）。
 */
export function VideoPlayer({
  src,
  label,
  poster,
  ratio,
  tracks = NO_TRACKS,
  crossOrigin,
  playbackRates = RATES,
  preload = 'metadata',
  mediaRef,
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  className,
  ...rest
}: VideoPlayerProps): ReactNode {
  const labels = useLabels();
  const root = useRef<HTMLDivElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const videoRef = useMergedRef(video, mediaRef);
  const player = usePlayer(video);
  const sources = useSources(video, src);
  const fullscreen = useFullscreen(root, video);
  const [choice, setChoice] = useState<CaptionChoice>(undefined);
  const { state } = player;

  const caption = captionIndex(tracks, choice);
  const shownTrack = caption >= 0 ? tracks[caption] : undefined;
  const setCaption = (index: number): void => setChoice(tracks[index] ?? null);

  const captionItems: MenuItem[] = [
    { value: '-1', label: labels.mediaCaptionsOff, checked: caption < 0 },
    ...tracks.map((track, index) => ({ value: String(index), label: track.label, checked: caption === index })),
  ];
  const captionButton = (
    <IconButton label={labels.mediaCaptions} aria-pressed={tracks.length === 1 ? caption === 0 : undefined} onClick={tracks.length === 1 ? () => setCaption(caption === 0 ? -1 : 0) : undefined}>
      <PathIcon d={CAPTIONS_ICON} />
    </IconButton>
  );

  return (
    <div
      {...domPassthrough(rest, 'VideoPlayer')}
      ref={root}
      className={cx('g-player', className)}
      data-kind="video"
      role="group"
      aria-label={label}
      onKeyDown={(event) => handleKeys(event, player, fullscreen.supported ? fullscreen.toggle : undefined)}
    >
      <div className="g-player-frame" style={ratio ? ({ '--g-ratio': ratio } as CSSProperties) : undefined}>
        {/* 絵を押しても再生と一時停止を切り替えられる（ポインタの近道。キーと読み上げには、帯のボタンがある） */}
        <video
          ref={videoRef}
          className="g-player-video"
          src={sources.src}
          poster={poster}
          preload={preload}
          crossOrigin={crossOrigin}
          playsInline
          onClick={player.toggle}
          onPlay={onPlay}
          onPause={onPause}
          onEnded={onEnded}
          onTimeUpdate={onTimeUpdate ? (event) => onTimeUpdate(event.currentTarget.currentTime) : undefined}
        >
          {sources.children}
          {shownTrack ? (
            <track key={shownTrack.src} ref={showTrack} kind={shownTrack.kind ?? 'subtitles'} src={shownTrack.src} srcLang={shownTrack.srcLang} label={shownTrack.label} />
          ) : null}
        </video>
        {state.failed ? (
          <p className="g-player-message" role="alert">
            {labels.mediaError}
          </p>
        ) : state.waiting ? (
          <Spinner size="lg" className="g-player-wait" />
        ) : null}
      </div>
      <PlayerBar kind="video" player={player} rates={playbackRates}>
        {tracks.length > 1 ? <Menu side="above" align="end" items={captionItems} onSelect={(value) => setCaption(Number(value))} trigger={captionButton} /> : tracks.length === 1 ? captionButton : null}
        {fullscreen.supported ? (
          <IconButton label={labels.mediaFullscreen} aria-pressed={fullscreen.active} onClick={fullscreen.toggle}>
            <PathIcon d={fullscreen.active ? SHRINK_ICON : EXPAND_ICON} />
          </IconButton>
        ) : null}
      </PlayerBar>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* AudioPlayer                                                                */
/* -------------------------------------------------------------------------- */

/**
 * 音声のプレーヤー。U-47。
 *
 * 操作は動画（U-46）と同じ部品・同じキーで、1 行に並べる。自動再生とループは持たない（B-11）。
 */
export function AudioPlayer({
  src,
  label,
  playbackRates = RATES,
  preload = 'metadata',
  mediaRef,
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  className,
  ...rest
}: AudioPlayerProps): ReactNode {
  const labels = useLabels();
  const audio = useRef<HTMLAudioElement | null>(null);
  const audioRef = useMergedRef(audio, mediaRef);
  const player = usePlayer(audio);
  const sources = useSources(audio, src);

  return (
    <div
      {...domPassthrough(rest, 'AudioPlayer')}
      className={cx('g-player', className)}
      data-kind="audio"
      role="group"
      aria-label={label}
      onKeyDown={(event) => handleKeys(event, player)}
    >
      <audio
        ref={audioRef}
        src={sources.src}
        preload={preload}
        onPlay={onPlay}
        onPause={onPause}
        onEnded={onEnded}
        onTimeUpdate={onTimeUpdate ? (event) => onTimeUpdate(event.currentTarget.currentTime) : undefined}
      >
        {sources.children}
      </audio>
      <PlayerBar kind="audio" player={player} rates={playbackRates} />
      {player.state.failed ? (
        <p className="g-player-message" role="alert">
          {labels.mediaError}
        </p>
      ) : null}
    </div>
  );
}
