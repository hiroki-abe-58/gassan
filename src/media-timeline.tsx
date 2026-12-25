import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';

import { Button, IconButton } from './button';
import { percentOf, useControllable } from './internal/controllable';
import { listSeparator } from './internal/dates';
import { warnDuplicateKeys, warnOnce } from './internal/dom';
import { Icon, PathIcon } from './internal/icons';
import { clockOf, digitsOf, spokenTime } from './internal/media';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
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

/** 掴んだクリップと、掴んだ点（クリップの始まりからの秒）。 */
interface Grab {
  id: string;
  offset: number;
}

interface Entry {
  clip: MediaClip;
  track: MediaTrack;
  index: number;
}

/** ボタン 1 回ぶんの拡大。 */
const ZOOM_STEP = 2;
const SPLIT_ICON = 'M10 3v14M6.5 7 4 10l2.5 3M13.5 7l2.5 3-2.5 3';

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
  const [status, setStatus] = useState('');
  // 離す合図は、描き直す前に届くことがある。いまの置き場所は、ここから読む
  const draftRef = useRef<Draft | null>(null);
  const refocus = useRef<string | null>(null);
  const setDraft = (next: Draft | null): void => {
    draftRef.current = next;
    setDraftState(next);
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
  const selectable = onSelect !== undefined || onClipChange !== undefined || onClipSplit !== undefined;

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

  const movable = (entry: Entry): boolean => editable && entry.clip.locked !== true && entry.track.locked !== true;
  const othersOn = (track: MediaTrack, id: string): MediaClip[] => track.clips.filter((clip) => clip.id !== id);
  const rangeText = (start: number, end: number): string => labels.schedulerRange(spokenTime(labels, start, digits), spokenTime(labels, end, digits));

  const commit = (entry: Entry, next: Omit<Draft, 'id'>): void => {
    const target = tracks.find((track) => track.id === next.trackId);
    if (!onClipChange || !target) return;
    if (next.trackId === entry.track.id && next.start === entry.clip.start && next.duration === entry.clip.duration) return;
    // 動かすと、クリップは並べ直され（トラックが変われば作り直され）、フォーカスを失う。タイムラインの中（か、どこにも無い）なら、置いた先へ戻す。
    // 端を引いたときは、フォーカスは摘みにあり、動かない
    const root = rootRef.current;
    const active = root?.ownerDocument.activeElement;
    if (next.kind === 'move' && root && (!active || active === root.ownerDocument.body || root.contains(active))) refocus.current = entry.clip.id;
    onClipChange({ clip: entry.clip, trackId: next.trackId, start: next.start, duration: next.duration, kind: next.kind });
    setStatus(labels.timelineChanged(entry.clip.title, target.title, rangeText(next.start, next.start + next.duration)));
  };

  useLayoutEffect(() => {
    const id = refocus.current;
    const root = rootRef.current;
    if (id === null || !root) return;
    refocus.current = null;
    const target = [...root.querySelectorAll<HTMLElement>('[data-clip]')].find((element) => element.dataset.clip === id);
    if (target && root.ownerDocument.activeElement !== target) target.focus();
  });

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
    onStart: ({ id }) => {
      const entry = entries.get(id);
      if (!entry) return false;
      setDraft({ id, trackId: entry.track.id, start: entry.clip.start, duration: entry.clip.duration, kind: 'move' });
      return true;
    },
    onMove: ({ id, offset }, x, y) => {
      const entry = entries.get(id);
      const previous = draftRef.current;
      if (!entry || !previous) return;
      // 鍵の掛かったトラックの上では、いまのトラックに残す
      const over = trackAt(y);
      const track = over && over.locked !== true ? over : (tracks.find((candidate) => candidate.id === previous.trackId) ?? entry.track);
      const start = placeSpan(othersOn(track, id), entry.clip.duration, snapTo(timeAt(x) - offset, step), length);
      // 置ける所が無いトラックの上では、前の置き場所のまま
      if (start === null || (start === previous.start && track.id === previous.trackId)) return;
      setDraft({ ...previous, trackId: track.id, start });
    },
    onEnd: ({ id }, done) => {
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
    const bounds = trimBounds(othersOn(track, clip.id), clip, length);
    const differs = (a: number, b: number): boolean => Math.abs(a - b) > 1e-6;
    if (differs(low, shown.start)) {
      const start = Math.min(Math.max(low, bounds.min), end - step);
      if (differs(start, shown.start)) setDraft({ id: clip.id, trackId: track.id, start, duration: snapTo(end - start, step), kind: 'start' });
    } else if (differs(high, end)) {
      const next = Math.max(Math.min(high, bounds.max), shown.start + step);
      if (differs(next, end)) setDraft({ id: clip.id, trackId: track.id, start: shown.start, duration: snapTo(next - shown.start, step), kind: 'end' });
    }
  };

  const onClipKey = (event: ReactKeyboardEvent<HTMLElement>, entry: Entry): void => {
    if (!event.altKey || event.ctrlKey || event.metaKey) return;
    const across = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    const down = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (across === 0 && down === 0) return;
    event.preventDefault();
    const { clip } = entry;
    // 横は 1 刻み（隣に当たったら、飛び越える）。縦は隣のトラックの、いちばん近い空きへ
    const track = across !== 0 ? entry.track : tracks[entry.index + down];
    if (!track || track.locked === true) return;
    const start = placeSpan(othersOn(track, clip.id), clip.duration, across !== 0 ? snapTo(clip.start + across * step, step) : clip.start, length, across);
    if (start !== null) commit(entry, { trackId: track.id, start, duration: clip.duration, kind: 'move' });
  };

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
  const place = (start: number, size: number): CSSProperties => ({ '--g-clip-start': share(start), '--g-clip-size': share(size) }) as CSSProperties;

  const clipNode = (entry: Entry): ReactNode => {
    const { clip } = entry;
    const trimmed = draft?.id === clip.id && draft.kind !== 'move' ? draft : clip;
    const canMove = movable(entry);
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
    const name = [clip.title, rangeText(trimmed.start, trimmed.start + trimmed.duration)].join(sep);
    return (
      <li key={clip.id}>
        {selectable ? (
          <button
            type="button"
            {...shared}
            aria-label={name}
            aria-pressed={pressed}
            aria-describedby={canMove ? hintId : undefined}
            onClick={() => setSelected(pressed ? null : clip.id)}
            onPointerDown={canMove ? (event) => press(event, { id: clip.id, offset: timeAt(event.clientX) - clip.start }, true) : undefined}
            onKeyDown={canMove ? (event) => onClipKey(event, entry) : undefined}
          >
            {title}
          </button>
        ) : (
          <div {...shared}>
            {title}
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

  const moving = draft?.kind === 'move' ? draft : null;

  return (
    <div {...domPassthrough(rest, 'MediaTimeline')} ref={rootRef} className={cx('g-media-timeline', className)} role="group" aria-label={label} data-dragging={moving ? '' : undefined}>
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
        {at === undefined ? null : (
          <span className="g-media-timeline-time" aria-hidden="true">
            {clockOf(at, withHours, digits)} / {clockOf(length, withHours, digits)}
          </span>
        )}
      </Toolbar>
      <div className="g-media-timeline-body">
        {/* 見出しは目に見せるだけ（トラックの名前は、右の一覧が持つ） */}
        <div className="g-media-timeline-heads" aria-hidden="true">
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
            role={seekable || selectable ? undefined : 'group'}
            aria-label={seekable || selectable ? undefined : label}
            tabIndex={seekable || selectable ? undefined : 0}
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
                {tracks.map((track, index) => (
                  <ol key={track.id} className="g-media-timeline-lane" role="list" aria-label={track.title}>
                    {[...track.clips]
                      .sort((a, b) => a.start - b.start)
                      .map((clip) => clipNode({ clip, track, index }))}
                    {moving?.trackId === track.id ? <li className="g-media-timeline-ghost" aria-hidden="true" style={place(moving.start, moving.duration)} /> : null}
                  </ol>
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
      <span className="g-sr-only" role="status">
        {status}
      </span>
    </div>
  );
}
