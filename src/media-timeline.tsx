import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';

import { Button, IconButton } from './button';
import { percentOf, useControllable } from './internal/controllable';
import { listSeparator } from './internal/dates';
import { warnDuplicateKeys, warnOnce } from './internal/dom';
import { Icon, PathIcon } from './internal/icons';
import { useLiveStatus } from './internal/live-status';
import { clockOf, digitsOf, spokenTime } from './internal/media';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { barsPath } from './internal/peaks';
import { usePressDrag } from './internal/press-drag';
import { RangePair } from './internal/range-pair';
import { useScrollbars } from './internal/scrollbars';
import { placeSpan, snapTo, tickStep, trimBounds } from './internal/timeline';
import { useEvent } from './internal/use-event';
import { useLabels } from './labels';
import { Toolbar, ToolbarGroup } from './toolbar';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** タイムラインの上の、ひと続きの素材。 */
export interface MediaClip {
  id: string;
  /** クリップの名前（見える文字と、読み上げ）。 */
  title: string;
  /** 始まり（秒）。 */
  start: number;
  /** 長さ（秒）。 */
  duration: number;
  /** 地の色（CSS の色）。省くとアクセント。 */
  color?: string;
  /** 動かせない・長さを変えられない・分割できない。選ぶことはできる。 */
  locked?: boolean;
  /**
   * 端を伸ばせる長さ（秒）。start は始めの端を前へ、end は終わりの端を後ろへ、あとどれだけ伸ばせるか。
   * 素材より長くできないクリップに使う（素材の頭を 2 秒切っていれば start: 2、後ろに 3 秒残っていれば end: 3）。
   * 省いた側は、隣のクリップかタイムラインの端まで伸ばせる。
   */
  trimLimit?: { start?: number; end?: number };
  /**
   * クリップの中に描く波形。音の山（0〜1）を、クリップのいまの長さに当てて、名前の下に描く（飾り。読み上げない）。
   * 端を引いている間は、山を時間に留める（縮めた所は隠れ、伸ばした所は空く）。引き終えたら、新しい長さの山を渡し直す。
   */
  peaks?: readonly number[];
}

/** クリップを並べる 1 本の段。 */
export interface MediaTrack {
  id: string;
  /** トラックの名前（左の見出しと、読み上げ）。 */
  title: string;
  /** 同じトラックの中では、重ねない。 */
  clips: readonly MediaClip[];
  /** このトラックのクリップは動かせず、ほかのトラックからも受け取らない。 */
  locked?: boolean;
  /**
   * トラックの組（'video'・'audio' など）。クリップは、同じ組のトラックの間でだけ移せる（省いたトラックどうしは、同じ組）。
   * 映像のクリップを音のトラックへ落とさせない、というときに使う。
   */
  group?: string;
}

/** クリップを動かした・端を引いた。部品はクリップを書き換えない（受け取った側が tracks を作り直す）。 */
export interface MediaClipChange {
  /** 動かす前のクリップ。 */
  clip: MediaClip;
  /** 置いた先のトラック（動かしていなければ、元のトラック）。 */
  trackId: string;
  start: number;
  duration: number;
  /** 'move' は全体を動かした。'start' は始めの端、'end' は終わりの端を引いた（'start' では、素材の頭出しも同じだけ動かす）。 */
  kind: 'move' | 'start' | 'end';
}

/** 再生位置でクリップを分ける、という頼み。 */
export interface MediaClipSplit {
  clip: MediaClip;
  trackId: string;
  /** 分ける位置（秒。タイムラインの上の時間）。 */
  at: number;
}

/** クリップを消す、という頼み。部品はクリップを消さない（受け取った側が tracks を作り直す）。 */
export interface MediaClipRemove {
  clip: MediaClip;
  trackId: string;
}

/** タイムラインの上の、時間の印（章の頭・直す所・拍の位置）。 */
export interface MediaMarker {
  id: string;
  /** 位置（秒）。 */
  time: number;
  /** マーカーの名前（見える文字と、読み上げ）。 */
  title: string;
  /** 色（CSS の色）。省くとアクセント。 */
  color?: string;
}

/** マーカーを動かした。部品はマーカーを書き換えない（受け取った側が markers を作り直す）。 */
export interface MediaMarkerChange {
  /** 動かす前のマーカー。 */
  marker: MediaMarker;
  /** 動かした先（秒）。 */
  time: number;
}

export interface MediaTimelineProps extends DataAttributes {
  /** タイムラインの名前（読み上げ）。 */
  label: string;
  tracks: readonly MediaTrack[];
  /** 全体の長さ（秒）。クリップは、この中にしか置けない。 */
  duration: number;
  /** 再生位置（秒）。渡すと、位置の線を出す。 */
  currentTime?: number;
  /** 再生位置を動かしたとき。渡すと、目盛りの帯が再生位置のスライダーになる。 */
  onSeek?: (time: number) => void;
  /** 選んでいるクリップ。 */
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  onSelect?: (id: string | null) => void;
  /** クリップを動かした・端を引いたとき（離したときに 1 回）。渡すと、クリップを編集できる。 */
  onClipChange?: (change: MediaClipChange) => void;
  /** 「再生位置で分割」を押したとき。渡すと、ボタンを出す。 */
  onClipSplit?: (split: MediaClipSplit) => void;
  /**
   * 選んだクリップを消すとき（「クリップを削除」か、クリップの上の Delete / Backspace）。渡すと、ボタンを出す。
   * 消えたら（次の描画で tracks から無くなっていたら）、読み上げて、フォーカスを隣のクリップへ送る。元に戻す道は、利用側が持つ。
   */
  onClipRemove?: (remove: MediaClipRemove) => void;
  /** マーカー。渡すと、目盛りの下にマーカーの段を出す（空でも、段は出す）。時間の順に並べる。 */
  markers?: readonly MediaMarker[];
  /** マーカーを押したとき。渡すと、マーカーがボタンになる（その時間へ移る・名前を直す窓を開く、は利用側が決める）。 */
  onMarkerSelect?: (marker: MediaMarker) => void;
  /** マーカーを動かしたとき（離したときに 1 回）。渡すと、掴んで引く・Alt + ←→ で動かせる。 */
  onMarkerChange?: (change: MediaMarkerChange) => void;
  /** 「マーカーを付ける」を押したとき（再生位置の秒）。渡すと、ボタンを出す。 */
  onMarkerAdd?: (time: number) => void;
  /** 拡大率（1 秒あたりの px）。既定 40。 */
  zoom?: number;
  defaultZoom?: number;
  onZoomChange?: (zoom: number) => void;
  /** 拡大率の下限と上限。既定 5 と 320。 */
  minZoom?: number;
  maxZoom?: number;
  /** 位置と長さの刻み（秒）。既定 0.1。クリップは、これより短くならない。 */
  step?: number;
  className?: string;
}

/** 置こうとしている場所。 */
interface Draft {
  id: string;
  trackId: string;
  start: number;
  duration: number;
  kind: MediaClipChange['kind'];
}

/** 掴んだクリップ（かマーカー）と、掴んだ点（始まりからの秒）。 */
interface Grab {
  id: string;
  offset: number;
  marker?: true;
}

interface Entry {
  clip: MediaClip;
  track: MediaTrack;
  index: number;
}

/** ボタン 1 回ぶんの拡大。 */
const ZOOM_STEP = 2;
const SPLIT_ICON = 'M10 3v14M6.5 7 4 10l2.5 3M13.5 7l2.5 3-2.5 3';
const REMOVE_ICON = 'M4 6h12M8 6V4h4v2M5.5 6l.8 10.5h7.4L14.5 6M8.5 9v4.5M11.5 9v4.5';
const MARKER_ICON = 'M5.5 17V3.5h8.5l-2.5 3.5 2.5 3.5H5.5';
/** マーカーの札の幅の上限（px。CSS の 9rem）。終わりの際のマーカーは、これが面からはみ出さないよう、札を線の左へ出す。 */
const MARKER_SPACE = 144;

/** クリップの中の波形（U-77）。飾り。place は、端を引いている間の置き場所（山を、時間に留める）。 */
function ClipWave({ peaks, place }: { peaks: readonly number[]; place?: CSSProperties }): ReactNode {
  const path = useMemo(() => barsPath(peaks), [peaks]);
  return (
    <svg className="g-media-timeline-wave" viewBox={`0 0 ${String(peaks.length)} 2`} preserveAspectRatio="none" aria-hidden="true" focusable="false" style={place}>
      <path d={path} />
    </svg>
  );
}

/**
 * 複数トラックのタイムライン。U-70。
 *
 * トラックごとにクリップを時間の順に並べ、上に目盛りと再生位置を置く。クリップは、掴んで引く・Alt + 矢印で動かせ、
 * 選ぶと出る両端の摘み（標準の range）で長さを変えられる。同じトラックの中では重ねない（隣で止まり、動かすときは空きへ寄せる）。
 * 部品はクリップを書き換えない。動かした・端を引いた・分ける、を知らせるだけで、tracks は利用側が作り直す。
 * 時間の向きは、文の向きに従わない（右から左の言語でも、左が始め）。
 */
export function MediaTimeline({
  label,
  tracks,
  duration,
  currentTime,
  onSeek,
  selectedId,
  defaultSelectedId = null,
  onSelect,
  onClipChange,
  onClipSplit,
  onClipRemove,
  markers,
  onMarkerSelect,
  onMarkerChange,
  onMarkerAdd,
  zoom,
  defaultZoom = 40,
  onZoomChange,
  minZoom = 5,
  maxZoom = 320,
  step = 0.1,
  className,
  ...rest
}: MediaTimelineProps): ReactNode {
  const labels = useLabels();
  const hintId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bars = useScrollbars(scrollRef, { axes: ['x'] });
  const [selected, setSelected] = useControllable<string | null>(selectedId, defaultSelectedId, onSelect);
  const [wanted, setZoom] = useControllable(zoom, defaultZoom, onZoomChange);
  const [draft, setDraftState] = useState<Draft | null>(null);
  // 同じ文が続いても（同じ名前のクリップを続けて消す）、読み上げの節を作り直して伝える
  const [status, setStatus] = useLiveStatus();
  // 離す合図は、描き直す前に届くことがある。いまの置き場所は、ここから読む
  const draftRef = useRef<Draft | null>(null);
  // 動かした後にフォーカスを戻す先（data-clip か data-marker の値）
  const refocus = useRef<{ key: 'clip' | 'marker'; id: string } | null>(null);
  const setDraft = (next: Draft | null): void => {
    draftRef.current = next;
    setDraftState(next);
  };
  // 引いている間のマーカーの位置
  const [markDraft, setMarkDraftState] = useState<{ id: string; time: number } | null>(null);
  const markDraftRef = useRef<{ id: string; time: number } | null>(null);
  const setMarkDraft = (next: { id: string; time: number } | null): void => {
    markDraftRef.current = next;
    setMarkDraftState(next);
  };

  const length = Math.max(0, duration);
  const scale = Math.min(maxZoom, Math.max(minZoom, wanted));
  const digits = digitsOf(step);
  const withHours = length >= 3600;
  const sep = listSeparator(labels.locale);
  const at = currentTime === undefined ? undefined : Math.min(length, Math.max(0, currentTime));
  const operable = length > 0;
  const seekable = operable && onSeek !== undefined;
  const editable = operable && onClipChange !== undefined;
  const selectable = onSelect !== undefined || onClipChange !== undefined || onClipSplit !== undefined || onClipRemove !== undefined;
  const marks = [...(markers ?? [])].sort((a, b) => a.time - b.time);
  const markMovable = operable && onMarkerChange !== undefined;
  const markPressable = onMarkerSelect !== undefined || markMovable;

  const entries = new Map<string, Entry>();
  tracks.forEach((track, index) => track.clips.forEach((clip) => entries.set(clip.id, { clip, track, index })));
  warnDuplicateKeys(
    'MediaTimeline',
    'clips の id',
    tracks.flatMap((track) => track.clips.map((clip) => clip.id)),
  );
  if (onClipChange && !onSelect) {
    warnOnce(
      'media-timeline-change-without-select',
      'MediaTimeline: onClipChange を渡すなら onSelect も渡し、選んだクリップの位置と長さを数値で変えられる欄を出すこと（引く動きができない人の道。WCAG 2.5.7）。',
    );
  }
  warnDuplicateKeys(
    'MediaTimeline',
    'markers の id',
    marks.map((marker) => marker.id),
  );
  if (onMarkerChange && !onMarkerSelect) {
    warnOnce(
      'media-timeline-marker-change-without-select',
      'MediaTimeline: onMarkerChange を渡すなら onMarkerSelect も渡し、押したマーカーの時間を数値で変えられる欄を出すこと（引く動きができない人の道。WCAG 2.5.7）。',
    );
  }

  const unlocked = (entry: Entry): boolean => entry.clip.locked !== true && entry.track.locked !== true;
  const movable = (entry: Entry): boolean => editable && unlocked(entry);
  const removable = (entry: Entry): boolean => onClipRemove !== undefined && unlocked(entry);
  /** クリップを受け取れるトラックか（鍵が無く、元のトラックと同じ組）。 */
  const accepts = (track: MediaTrack, from: MediaTrack): boolean => track.locked !== true && track.group === from.group;
  const othersOn = (track: MediaTrack, id: string): MediaClip[] => track.clips.filter((clip) => clip.id !== id);
  const rangeText = (start: number, end: number): string => labels.schedulerRange(spokenTime(labels, start, digits), spokenTime(labels, end, digits));

  const commit = (entry: Entry, next: Omit<Draft, 'id'>): void => {
    const target = tracks.find((track) => track.id === next.trackId);
    if (!onClipChange || !target) return;
    if (next.trackId === entry.track.id && next.start === entry.clip.start && next.duration === entry.clip.duration) return;
    // 動かすと、クリップは並べ直され（トラックが変われば作り直され）、フォーカスを失う。タイムラインの中（か、どこにも無い）なら、置いた先へ戻す。
    // 端を引いたときは、フォーカスは摘みにあり、動かない
    if (next.kind === 'move') keepFocus('clip', entry.clip.id);
    onClipChange({ clip: entry.clip, trackId: next.trackId, start: next.start, duration: next.duration, kind: next.kind });
    setStatus(labels.timelineChanged(entry.clip.title, target.title, rangeText(next.start, next.start + next.duration)));
  };

  /** 動かした物は並べ直され、フォーカスを失う。フォーカスがタイムラインの中（か、どこにも無い）なら、置いた先へ戻す。 */
  const keepFocus = (key: 'clip' | 'marker', id: string): void => {
    const root = rootRef.current;
    const active = root?.ownerDocument.activeElement;
    if (root && (!active || active === root.ownerDocument.body || root.contains(active))) refocus.current = { key, id };
  };

  useLayoutEffect(() => {
    const wanted = refocus.current;
    const root = rootRef.current;
    if (wanted === null || !root) return;
    refocus.current = null;
    const target = [...root.querySelectorAll<HTMLElement>(`[data-${wanted.key}]`)].find((element) => element.dataset[wanted.key] === wanted.id);
    if (target && root.ownerDocument.activeElement !== target) target.focus();
  });

  const moveMarker = (marker: MediaMarker, to: number): void => {
    const time = Math.min(length, Math.max(0, snapTo(to, step)));
    if (!onMarkerChange || time === marker.time) return;
    keepFocus('marker', marker.id);
    onMarkerChange({ marker, time });
    setStatus(labels.timelineMarkerMoved(marker.title, spokenTime(labels, time, digits)));
  };

  /** 画面の横の位置を、タイムラインの上の秒に直す。 */
  const timeAt = (x: number): number => {
    const box = stageRef.current?.getBoundingClientRect();
    return box ? (x - box.left) / scale : 0;
  };
  /** 画面の縦の位置に、いちばん近いトラック。 */
  const trackAt = (y: number): MediaTrack | undefined => {
    const lanes = [...(stageRef.current?.querySelectorAll<HTMLElement>('.g-media-timeline-lane') ?? [])];
    let found = 0;
    let least = Number.POSITIVE_INFINITY;
    lanes.forEach((lane, index) => {
      const box = lane.getBoundingClientRect();
      const distance = Math.max(box.top - y, 0, y - box.bottom);
      if (distance < least) {
        least = distance;
        found = index;
      }
    });
    return tracks[found];
  };

  const press = usePressDrag<Grab>({
    rootRef,
    onStart: ({ id, marker }) => {
      if (marker) {
        const mark = marks.find((candidate) => candidate.id === id);
        if (mark) setMarkDraft({ id, time: mark.time });
        return mark !== undefined;
      }
      const entry = entries.get(id);
      if (!entry) return false;
      setDraft({ id, trackId: entry.track.id, start: entry.clip.start, duration: entry.clip.duration, kind: 'move' });
      return true;
    },
    onMove: ({ id, offset, marker }, x, y) => {
      if (marker) {
        const time = Math.min(length, Math.max(0, snapTo(timeAt(x) - offset, step)));
        if (time !== markDraftRef.current?.time) setMarkDraft({ id, time });
        return;
      }
      const entry = entries.get(id);
      const previous = draftRef.current;
      if (!entry || !previous) return;
      // 鍵の掛かったトラックと、ほかの組のトラックの上では、いまのトラックに残す
      const over = trackAt(y);
      const track = over && accepts(over, entry.track) ? over : (tracks.find((candidate) => candidate.id === previous.trackId) ?? entry.track);
      const start = placeSpan(othersOn(track, id), entry.clip.duration, snapTo(timeAt(x) - offset, step), length);
      // 置ける所が無いトラックの上では、前の置き場所のまま
      if (start === null || (start === previous.start && track.id === previous.trackId)) return;
      setDraft({ ...previous, trackId: track.id, start });
    },
    onEnd: ({ id, marker }, done) => {
      if (marker) {
        const mark = marks.find((candidate) => candidate.id === id);
        const moved = markDraftRef.current;
        setMarkDraft(null);
        if (done && mark && moved) moveMarker(mark, moved.time);
        return;
      }
      const entry = entries.get(id);
      const last = draftRef.current;
      setDraft(null);
      if (done && entry && last) commit(entry, last);
    },
    scrollerOf: () => scrollRef.current,
  });

  // 端の摘みを離した（キーなら、押すたび）ときに、1 回だけ知らせる。range の change は、離したときに届く
  const commitTrim = useEvent((): void => {
    const last = draftRef.current;
    const entry = last ? entries.get(last.id) : undefined;
    if (!last || last.kind === 'move') return;
    setDraft(null);
    if (entry) commit(entry, last);
  });
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const onChange = (event: Event): void => {
      if (event.target instanceof Element && event.target.closest('.g-media-timeline-trim')) commitTrim();
    };
    root.addEventListener('change', onChange);
    return () => root.removeEventListener('change', onChange);
  }, [commitTrim]);

  /** 端の摘みを動かした。low と high のうち、いまの値と違う方が、動かした端。 */
  const trim = (entry: Entry, low: number, high: number): void => {
    const { clip, track } = entry;
    const shown = draftRef.current?.id === clip.id ? draftRef.current : clip;
    const end = shown.start + shown.duration;
    const around = trimBounds(othersOn(track, clip.id), clip, length);
    // 素材の余り（trimLimit）は、刻みの内側へ丸める（刻みに乗らない余りで、端が刻みから外れない）。いまの端より内側へは狭めない
    const limit = clip.trimLimit ?? {};
    const bounds = {
      min: limit.start === undefined ? around.min : Math.max(around.min, Math.min(clip.start, snapTo(Math.ceil((clip.start - limit.start) / step - 1e-6) * step, step))),
      max: limit.end === undefined ? around.max : Math.min(around.max, Math.max(clip.start + clip.duration, snapTo(Math.floor((clip.start + clip.duration + limit.end) / step + 1e-6) * step, step))),
    };
    const differs = (a: number, b: number): boolean => Math.abs(a - b) > 1e-6;
    // 長さは、刻みに丸めない（動かしていない端が、刻みに乗らない所にあると、その端が動いて、隣や全体の長さを越える）。
    // 引き算の誤差だけを落とす
    const span = (from: number, to: number): number => Math.round((to - from) * 1e6) / 1e6;
    if (differs(low, shown.start)) {
      const start = Math.min(Math.max(low, bounds.min), end - step);
      if (differs(start, shown.start)) setDraft({ id: clip.id, trackId: track.id, start, duration: span(start, end), kind: 'start' });
    } else if (differs(high, end)) {
      const next = Math.max(Math.min(high, bounds.max), shown.start + step);
      if (differs(next, end)) setDraft({ id: clip.id, trackId: track.id, start: shown.start, duration: span(shown.start, next), kind: 'end' });
    }
  };

  const onClipKey = (event: ReactKeyboardEvent<HTMLElement>, entry: Entry): void => {
    if (!event.altKey || event.ctrlKey || event.metaKey) return;
    const across = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    const down = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (across === 0 && down === 0) return;
    event.preventDefault();
    const { clip } = entry;
    // 横は 1 刻み（隣に当たったら、飛び越える）。縦は隣のトラック（ほかの組のトラックは飛ばす）の、いちばん近い空きへ
    const group = tracks.filter((candidate) => candidate.group === entry.track.group);
    const track = across !== 0 ? entry.track : group[group.indexOf(entry.track) + down];
    if (!track || track.locked === true) return;
    const start = placeSpan(othersOn(track, clip.id), clip.duration, across !== 0 ? snapTo(clip.start + across * step, step) : clip.start, length, across);
    if (start !== null) commit(entry, { trackId: track.id, start, duration: clip.duration, kind: 'move' });
  };

  // 「削除」を頼んだクリップ。消すのは利用側なので、次の描画で消えていたら、読み上げて、フォーカスの行き先を作る
  const removeRef = useRef<HTMLButtonElement>(null);
  const removing = useRef<{ id: string; title: string; next: string | undefined; focused: boolean } | null>(null);
  const remove = (entry: Entry): void => {
    if (!onClipRemove) return;
    const root = rootRef.current;
    const active = root?.ownerDocument.activeElement;
    // クリップの上で Delete を押したなら、消えた後のフォーカスは、同じトラックの次（無ければ前）のクリップへ送る
    const sorted = [...entry.track.clips].sort((a, b) => a.start - b.start);
    const index = sorted.findIndex((clip) => clip.id === entry.clip.id);
    removing.current = {
      id: entry.clip.id,
      title: entry.clip.title,
      next: (sorted[index + 1] ?? sorted[index - 1])?.id,
      focused: active instanceof HTMLElement && active.dataset.clip === entry.clip.id,
    };
    onClipRemove({ clip: entry.clip, trackId: entry.track.id });
  };
  useEffect(() => {
    const asked = removing.current;
    if (!asked) return;
    removing.current = null;
    if (entries.has(asked.id)) return;
    setStatus(labels.timelineRemoved(asked.title));
    if (selected === asked.id) setSelected(null);
    if (!asked.focused) return;
    // 隣のクリップが無ければ、「クリップを削除」へ（フォーカスを body に落とさない）
    const root = rootRef.current;
    const target = [...(root?.querySelectorAll<HTMLElement>('[data-clip]') ?? [])].find((element) => element.dataset.clip === asked.next) ?? removeRef.current;
    target?.focus();
  });

  // 拡大しても、見ている所（窓の真ん中の時間）を動かさない
  const drawn = useRef(scale);
  useLayoutEffect(() => {
    const view = scrollRef.current;
    if (view && drawn.current !== scale) view.scrollLeft = ((view.scrollLeft + view.clientWidth / 2) / drawn.current) * scale - view.clientWidth / 2;
    drawn.current = scale;
  }, [scale]);

  const chosen = selected === null ? undefined : entries.get(selected);
  const splittable = at !== undefined && chosen !== undefined && chosen.clip.locked !== true && chosen.track.locked !== true && at - chosen.clip.start >= step - 1e-6 && chosen.clip.start + chosen.clip.duration - at >= step - 1e-6;
  const major = tickStep(scale, length);
  const ticks = Array.from({ length: Math.floor(length / major + 1e-6) + 1 }, (_, index) => snapTo(index * major, 0.1));
  /** 全体の長さに対する割合（小数の誤差を、属性に出さない）。 */
  const share = (value: number): string => `${String(Math.round(percentOf(value, 0, length) * 1e4) / 1e4)}%`;
  /** クリップのいまの幅に対する割合（波形のずれと倍率。小数の誤差を、属性に出さない）。 */
  const ratio = (value: number): number => Math.round(value * 1e6) / 1e6;
  const place = (start: number, size: number): CSSProperties => ({ '--g-clip-start': share(start), '--g-clip-size': share(size) }) as CSSProperties;

  const clipNode = (entry: Entry): ReactNode => {
    const { clip } = entry;
    const trimmed = draft?.id === clip.id && draft.kind !== 'move' ? draft : clip;
    const canMove = movable(entry);
    const canRemove = removable(entry);
    const pressed = selected === clip.id;
    const shared = {
      className: 'g-media-timeline-clip',
      style: { ...place(trimmed.start, trimmed.duration), ...(clip.color ? { '--g-clip-color': clip.color } : {}) } as CSSProperties,
      'data-clip': clip.id,
      'data-dragging': draft?.id === clip.id && draft.kind === 'move' ? '' : undefined,
    };
    const title = (
      <span className="g-media-timeline-clip-title" aria-hidden={selectable ? true : undefined}>
        {clip.title}
      </span>
    );
    // 端を引いている間、山は元の時間に留める（引いた端のぶんだけ、ずらして、幅を変える）
    const wave =
      clip.peaks && clip.peaks.length > 0 ? (
        <ClipWave
          peaks={clip.peaks}
          place={
            trimmed.start === clip.start && trimmed.duration === clip.duration
              ? undefined
              : ({ '--g-wave-shift': ratio((clip.start - trimmed.start) / trimmed.duration), '--g-wave-scale': ratio(clip.duration / trimmed.duration) } as CSSProperties)
          }
        />
      ) : null;
    const name = [clip.title, rangeText(trimmed.start, trimmed.start + trimmed.duration)].join(sep);
    return (
      <li key={clip.id}>
        {selectable ? (
          <button
            type="button"
            {...shared}
            aria-label={name}
            aria-pressed={pressed}
            aria-describedby={[canMove ? hintId : '', canRemove ? `${hintId}-remove` : ''].filter(Boolean).join(' ') || undefined}
            data-movable={canMove ? '' : undefined}
            onClick={() => setSelected(pressed ? null : clip.id)}
            onPointerDown={canMove ? (event) => press(event, { id: clip.id, offset: timeAt(event.clientX) - clip.start }, true) : undefined}
            onKeyDown={
              canMove || canRemove
                ? (event) => {
                    if (canRemove && (event.key === 'Delete' || event.key === 'Backspace') && !event.altKey && !event.ctrlKey && !event.metaKey) {
                      event.preventDefault();
                      // 押しっぱなしの繰り返しでは消さない（消すとフォーカスが次のクリップへ移り、続けて消えてしまう）
                      if (!event.repeat) remove(entry);
                    } else if (canMove) onClipKey(event, entry);
                  }
                : undefined
            }
          >
            {title}
            {wave}
          </button>
        ) : (
          <div {...shared}>
            {title}
            {wave}
            <span className="g-sr-only">{rangeText(clip.start, clip.start + clip.duration)}</span>
          </div>
        )}
        {pressed && canMove ? (
          <div className="g-media-timeline-trim" style={{ '--g-tl-clip': `${String(Math.round(trimmed.duration * scale * 100) / 100)}px` } as CSSProperties}>
            <RangePair
              min={0}
              max={length}
              step={step}
              low={trimmed.start}
              high={snapTo(trimmed.start + trimmed.duration, step)}
              onChange={([low, high]) => trim(entry, low, high)}
              names={[labels.waveformStart, labels.waveformEnd]}
              valueText={(value) => spokenTime(labels, value, digits)}
            />
          </div>
        ) : null}
      </li>
    );
  };

  /** マーカーを描く位置（引いている間は、引いた先）。 */
  const markTime = (marker: MediaMarker): number => (markDraft?.id === marker.id ? markDraft.time : Math.min(length, Math.max(0, marker.time)));

  // 「マーカーを付ける」を押した次の描画で、増えたマーカーを読み上げる（付けるのは利用側。付かなければ、何も言わない）
  const adding = useRef<ReadonlySet<string> | null>(null);
  useEffect(() => {
    const before = adding.current;
    if (!before) return;
    adding.current = null;
    const added = marks.find((marker) => !before.has(marker.id));
    if (added) setStatus(labels.timelineMarkerAdded(added.title, spokenTime(labels, markTime(added), digits)));
  });

  const markNode = (marker: MediaMarker): ReactNode => {
    const time = markTime(marker);
    // 終わりの際では、札を線の左へ出す（右へ出すと面からはみ出して、窓が余分に送れてしまう）
    const atEnd = (length - time) * scale < MARKER_SPACE;
    // 札は、次のマーカーの手前で切る（重ねて、名前を隠さない）
    const later = marks.map(markTime).filter((other) => other > time);
    const room = atEnd || later.length === 0 ? undefined : Math.round((Math.min(...later) - time) * scale) - 2;
    const shared = {
      className: cx('g-media-timeline-mark', atEnd ? 'g-media-timeline-mark-end' : undefined),
      style: { '--g-clip-start': share(time), ...(room === undefined ? {} : { '--g-mark-room': `${String(room)}px` }), ...(marker.color ? { '--g-mark-color': marker.color } : {}) } as CSSProperties,
      'data-marker': marker.id,
    };
    return (
      <li key={marker.id}>
        {markPressable ? (
          <button
            type="button"
            {...shared}
            aria-label={[marker.title, spokenTime(labels, time, digits)].join(sep)}
            aria-describedby={markMovable ? `${hintId}-mark` : undefined}
            onClick={onMarkerSelect ? () => onMarkerSelect(marker) : undefined}
            onPointerDown={markMovable ? (event) => press(event, { id: marker.id, offset: timeAt(event.clientX) - marker.time, marker: true }, true) : undefined}
            onKeyDown={
              markMovable
                ? (event) => {
                    const across = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
                    if (!event.altKey || event.ctrlKey || event.metaKey || across === 0) return;
                    event.preventDefault();
                    moveMarker(marker, marker.time + across * step);
                  }
                : undefined
            }
          >
            {marker.title}
          </button>
        ) : (
          <div {...shared}>
            {marker.title}
            <span className="g-sr-only">{spokenTime(labels, time, digits)}</span>
          </div>
        )}
      </li>
    );
  };

  const moving = draft?.kind === 'move' ? draft : null;
  const focusable = seekable || selectable || (markPressable && marks.length > 0);

  return (
    <div {...domPassthrough(rest, 'MediaTimeline')} ref={rootRef} className={cx('g-media-timeline', className)} role="group" aria-label={label} data-dragging={moving || markDraft ? '' : undefined}>
      <Toolbar label={labels.timelineTools} className="g-media-timeline-bar">
        <ToolbarGroup label={labels.zoomLevel(Math.round((scale / defaultZoom) * 100))}>
          <IconButton size="sm" label={labels.zoomOut} aria-disabled={scale <= minZoom ? true : undefined} onClick={() => setZoom(Math.max(minZoom, scale / ZOOM_STEP))}>
            <Icon name="minus" />
          </IconButton>
          <IconButton size="sm" label={labels.zoomIn} aria-disabled={scale >= maxZoom ? true : undefined} onClick={() => setZoom(Math.min(maxZoom, scale * ZOOM_STEP))}>
            <Icon name="plus" />
          </IconButton>
        </ToolbarGroup>
        {onClipSplit ? (
          <Button
            size="sm"
            variant="tertiary"
            iconStart={<PathIcon d={SPLIT_ICON} />}
            aria-disabled={splittable ? undefined : true}
            onClick={() => {
              if (splittable) onClipSplit({ clip: chosen.clip, trackId: chosen.track.id, at: snapTo(at, step) });
            }}
          >
            {labels.timelineSplit}
          </Button>
        ) : null}
        {onClipRemove ? (
          <Button
            ref={removeRef}
            size="sm"
            variant="tertiary"
            iconStart={<PathIcon d={REMOVE_ICON} />}
            aria-disabled={chosen && removable(chosen) ? undefined : true}
            onClick={() => {
              if (chosen && removable(chosen)) remove(chosen);
            }}
          >
            {labels.timelineRemove}
          </Button>
        ) : null}
        {onMarkerAdd ? (
          <Button
            size="sm"
            variant="tertiary"
            iconStart={<PathIcon d={MARKER_ICON} />}
            aria-disabled={at === undefined ? true : undefined}
            onClick={() => {
              if (at === undefined) return;
              adding.current = new Set(marks.map((marker) => marker.id));
              onMarkerAdd(snapTo(at, step));
            }}
          >
            {labels.timelineMarkerAdd}
          </Button>
        ) : null}
        {at === undefined ? null : (
          <span className="g-media-timeline-time" aria-hidden="true">
            {clockOf(at, withHours, digits)} / {clockOf(length, withHours, digits)}
          </span>
        )}
      </Toolbar>
      <div className="g-media-timeline-body">
        {/* 見出しは目に見せるだけ（トラックの名前は、右の一覧が持つ） */}
        <div className="g-media-timeline-heads" aria-hidden="true">
          {markers ? <span className="g-media-timeline-head g-media-timeline-head-marks">{labels.timelineMarkers}</span> : null}
          {tracks.map((track) => (
            <span key={track.id} className="g-media-timeline-head">
              {track.title}
            </span>
          ))}
        </div>
        <div className="g-scroll g-media-timeline-view">
          <div
            ref={scrollRef}
            className="g-media-timeline-scroll g-scroll-viewport"
            dir="ltr"
            // 中にフォーカスできる物が無いときは、窓を Tab で止めて、キーで送れるようにする
            role={focusable ? undefined : 'group'}
            aria-label={focusable ? undefined : label}
            tabIndex={focusable ? undefined : 0}
          >
            {/* 面（stage）の左の端が 0 秒、幅が全体の長さ。外の器は、端の摘みがはみ出すぶんの余白を持つ */}
            <div className="g-media-timeline-lanes">
              <div
                ref={stageRef}
                className="g-media-timeline-stage"
                style={{ '--g-tl-width': `${String(Math.round(length * scale))}px`, '--g-tl-tick': `${String(major * scale)}px`, ...(at === undefined ? {} : { '--g-tl-at': share(at) }) } as CSSProperties}
              >
                <div className="g-media-timeline-ruler">
                  {ticks.map((tick) => (
                    // 終わりの際の数字は、線の左に置く（右に置くと、面からはみ出して、窓が余分に送れてしまう）
                    <span key={tick} className={cx('g-media-timeline-tick', length - tick < major / 2 ? 'g-media-timeline-tick-end' : undefined)} aria-hidden="true" style={{ '--g-clip-start': share(tick) } as CSSProperties}>
                      {clockOf(tick, withHours, digitsOf(major))}
                    </span>
                  ))}
                  {seekable ? (
                    <input
                      type="range"
                      className="g-media-timeline-seek"
                      min={0}
                      max={length}
                      step={step}
                      value={at ?? 0}
                      aria-label={labels.mediaSeek}
                      aria-valuetext={labels.mediaPosition(spokenTime(labels, at ?? 0, digits), spokenTime(labels, length, digits))}
                      onChange={(event) => onSeek(event.target.valueAsNumber)}
                    />
                  ) : null}
                </div>
                {markers ? (
                  <ol className="g-media-timeline-marks" role="list" aria-label={labels.timelineMarkers}>
                    {marks.map(markNode)}
                  </ol>
                ) : null}
                {tracks.map((track, index) => (
                  <ol key={track.id} className="g-media-timeline-lane" role="list" aria-label={track.title}>
                    {[...track.clips]
                      .sort((a, b) => a.start - b.start)
                      .map((clip) => clipNode({ clip, track, index }))}
                    {moving?.trackId === track.id ? <li className="g-media-timeline-ghost" aria-hidden="true" style={place(moving.start, moving.duration)} /> : null}
                  </ol>
                ))}
                {/* マーカーの線は、クリップの上に引く（札はマーカーの段、線はトラックの上） */}
                {marks.map((marker) => (
                  <span
                    key={marker.id}
                    className="g-media-timeline-mark-line"
                    aria-hidden="true"
                    style={{ '--g-clip-start': share(markTime(marker)), ...(marker.color ? { '--g-mark-color': marker.color } : {}) } as CSSProperties}
                  />
                ))}
                {at === undefined ? null : <span className="g-media-timeline-playhead" aria-hidden="true" />}
              </div>
            </div>
          </div>
          {bars}
        </div>
      </div>
      {editable ? (
        <span id={hintId} hidden>
          {labels.timelineMoveHint}
        </span>
      ) : null}
      {onClipRemove ? (
        <span id={`${hintId}-remove`} hidden>
          {labels.timelineRemoveHint}
        </span>
      ) : null}
      {markMovable ? (
        <span id={`${hintId}-mark`} hidden>
          {labels.timelineMarkerHint}
        </span>
      ) : null}
      {status}
    </div>
  );
}
