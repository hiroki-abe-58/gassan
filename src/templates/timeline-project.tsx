import { useId, useRef, useState, type ReactNode, type RefObject } from 'react';

import { Button } from '../button';
import { ModalField } from '../fields';
import { ModalInput, ModalNumberField } from '../inputs';
import { useUndoHistory, type UndoHistory } from '../internal/history';
import { useLiveStatus } from '../internal/live-status';
import { clockOf, spokenTime } from '../internal/media';
import { snapTo } from '../internal/timeline';
import { addMarker, addMedia, bindMedia, placeClip, removeClip, renameClip, splitClip, type VideoEditorClip, type VideoEditorMedia, type VideoEditorTrack } from '../internal/video-project';
import { useLabels } from '../labels';
import type { MediaClipChange, MediaClipRemove, MediaClipSplit, MediaMarker, MediaTimelineProps } from '../media-timeline';
import { usePhrase } from '../phrase';
import { FormError } from './form';

/** 時間の刻み（秒）。タイムライン・字幕・マーカーで揃える。 */
export const STEP = 0.1;

export type Selection = { kind: 'clip' | 'marker'; id: string } | null;

/** キーで 1 刻み動かしただけか（続けた分を、1 回で戻す。引いて動かした分は、1 回ずつ戻す）。 */
export const nudged = (from: number, to: number): boolean => Math.abs(to - from) <= STEP + 1e-6;

/** クリップを動かした分を、履歴でまとめる印。同じトラックの中で、キーで 1 刻み動かした分だけ、まとめる。 */
export const clipTag = (moved: MediaClipChange, homeId: string | undefined): string | undefined =>
  homeId === moved.trackId && nudged(moved.clip.start, moved.start) && nudged(moved.clip.duration, moved.duration) ? `clip:${moved.clip.id}:${moved.kind}` : undefined;

/** タイムラインで編集する値の、共通の形（動画の編集・音の編集）。 */
interface TimelineProject<T extends VideoEditorTrack> {
  tracks: readonly T[];
  markers: readonly MediaMarker[];
}

/** 2 つのページで同じ意味の語。それぞれのページの文言の組から渡す。 */
export interface TimelineProjectWords {
  add: string;
  addMedia: (title: string) => string;
  added: (title: string, track: string) => string;
  noRoom: (title: string) => string;
  inspector: string;
  inspectorEmpty: string;
  clipTitle: string;
  markerTitle: string;
  markerTime: string;
  seconds: string;
  markerName: (serial: number) => string;
  removeMarker: string;
  markerRemoved: (title: string) => string;
  undone: string;
  redone: string;
}

interface TimelineProjectOptions<P> {
  /** 初めの値。 */
  initial: () => P;
  onValueChange: ((project: P) => void) | undefined;
  media: readonly VideoEditorMedia[];
  /** タイムラインの全体の長さ（秒）。 */
  duration: number;
  /** 再生位置（秒）と、その動かし方（持ち主は、ページ）。 */
  time: number;
  seek: (to: number) => void;
  words: TimelineProjectWords;
}

export interface TimelineProjectSession<T extends VideoEditorTrack, P> {
  project: P;
  history: UndoHistory<P>;
  /** 値を変える（変える前の値を、履歴に積む）。tag を渡すと、同じ tag で続けた分は、1 回で戻る。 */
  change: (next: P, tag?: string) => void;
  step: (direction: 'undo' | 'redo') => void;
  /** 読み上げの節（role="status"）と、ページの上に出す理由の知らせ（role="alert"）。どちらも、ページの中に、そのまま置く。 */
  status: ReactNode;
  error: ReactNode;
  /** 理由を出す（null で消す）。同じ文を続けて出しても、そのたびに知らせる。 */
  setError: (error: ReactNode) => void;
  selection: Selection;
  setSelection: (selection: Selection) => void;
  /** 素材から決まる物（端を伸ばせる長さ・波形）を付けたトラック。タイムラインに渡す。 */
  tracks: T[];
  chosenClip: VideoEditorClip | undefined;
  chosenMarker: MediaMarker | undefined;
  changeClip: (moved: MediaClipChange) => void;
  splitClip: (split: MediaClipSplit) => void;
  removeClip: (remove: MediaClipRemove) => void;
  /** 素材を、再生位置にいちばん近い空きへ足す。置けなければ、理由を出して、値は変えない。 */
  add: (item: VideoEditorMedia) => void;
  /** タイムラインに渡す、マーカーの値と操作。 */
  markerProps: Required<Pick<MediaTimelineProps, 'markers' | 'onMarkerSelect' | 'onMarkerChange' | 'onMarkerAdd'>>;
  /** 「選んでいる物」の枠に渡す値と操作。 */
  inspectorProps: Omit<SelectionInspectorProps, 'children'>;
}

/**
 * タイムラインで編集する値（トラックとクリップ・マーカー）と、その履歴・選択。動画の編集（P-71）と音の編集（P-72）で共有する。
 * 値の残り（字幕・音量）は、ページが change で変える。
 */
export function useTimelineProject<T extends VideoEditorTrack, P extends TimelineProject<T>>({
  initial,
  onValueChange,
  media,
  duration,
  time,
  seek,
  words,
}: TimelineProjectOptions<P>): TimelineProjectSession<T, P> {
  const [project, setProject] = useState(initial);
  const history = useUndoHistory<P>();
  const [selection, setSelection] = useState<Selection>(null);
  // 同じ文が続いても（元に戻すを続けて押す・同じ素材を続けて足す）、読み上げの節を作り直して伝える
  const [status, setStatus] = useLiveStatus();
  // ページの上の理由も同じ（置けない素材を続けて足す）。出すたびに番号を進めて、知らせを作り直す（番号は、FormError の key）
  const [failure, setFailure] = useState<{ reason: ReactNode; turn: number }>({ reason: null, turn: 0 });
  const setError = (reason: ReactNode): void => setFailure((previous) => ({ reason, turn: previous.turn + 1 }));
  const inspectorRef = useRef<HTMLDivElement>(null);

  const adopt = (next: P): void => {
    setProject(next);
    setStatus('');
    setError(null);
    onValueChange?.(next);
  };
  const change = (next: P, tag?: string): void => {
    history.record(project, tag);
    adopt(next);
  };
  const step = (direction: 'undo' | 'redo'): void => {
    const target = history[direction](project);
    if (!target) return;
    adopt(target);
    setStatus(direction === 'undo' ? words.undone : words.redone);
  };

  const tracks = bindMedia(project.tracks, media);
  const chosenClip = selection?.kind === 'clip' ? tracks.flatMap((track) => track.clips).find((clip) => clip.id === selection.id) : undefined;
  const chosenMarker = selection?.kind === 'marker' ? project.markers.find((marker) => marker.id === selection.id) : undefined;

  const patchMarker = (marker: MediaMarker, patch: Partial<MediaMarker>, tag?: string): void => {
    // 何も変わらない入力（終わりに張り付いたまま、外の値を打つ）は、積まない（戻すものが無く、やり直す先だけが消える）
    if ((Object.keys(patch) as (keyof MediaMarker)[]).every((key) => patch[key] === marker[key])) return;
    change({ ...project, markers: project.markers.map((candidate) => (candidate.id === marker.id ? { ...candidate, ...patch } : candidate)) }, tag);
  };

  return {
    project,
    history,
    change,
    step,
    status,
    error: <FormError key={failure.turn}>{failure.reason}</FormError>,
    setError,
    selection,
    setSelection,
    tracks,
    chosenClip,
    chosenMarker,
    changeClip: (moved) =>
      change(
        { ...project, tracks: placeClip(project.tracks, moved) },
        clipTag(moved, project.tracks.find((track) => track.clips.some((clip) => clip.id === moved.clip.id))?.id),
      ),
    splitClip: (split) => change({ ...project, tracks: splitClip(project.tracks, split) }),
    removeClip: ({ clip }) => change({ ...project, tracks: removeClip(project.tracks, clip.id) }),
    add: (item) => {
      // 再生の途中の位置は、刻みに乗らない（分割・マーカーと同じく、刻みにそろえる）。数でない位置は、先頭として扱う
      const placed = addMedia(project.tracks, item, snapTo(Number.isFinite(time) ? time : 0, STEP), duration);
      if (!placed) {
        setError(words.noRoom(item.title));
        return;
      }
      change({ ...project, tracks: placed.tracks });
      setSelection({ kind: 'clip', id: placed.id });
      setStatus(words.added(item.title, placed.track.title));
    },
    markerProps: {
      markers: project.markers,
      onMarkerSelect: (marker) => {
        seek(marker.time);
        setSelection({ kind: 'marker', id: marker.id });
      },
      onMarkerChange: ({ marker, time: to }) => patchMarker(marker, { time: to }, nudged(marker.time, to) ? `marker:${marker.id}:time` : undefined),
      onMarkerAdd: (at) => {
        const added = addMarker(project.markers, at, words.markerName);
        change({ ...project, markers: added.markers });
        setSelection({ kind: 'marker', id: added.id });
      },
    },
    inspectorProps: {
      inspectorRef,
      words,
      duration,
      clip: chosenClip,
      marker: chosenMarker,
      onClipRename: (clip, title) => change({ ...project, tracks: renameClip(project.tracks, clip.id, title) }, `clip:${clip.id}:title`),
      onMarkerPatch: (marker, patch) => patchMarker(marker, patch, `marker:${marker.id}:${patch.title === undefined ? 'time' : 'title'}`),
      onMarkerRemove: (marker) => {
        change({ ...project, markers: project.markers.filter((candidate) => candidate.id !== marker.id) });
        setSelection(null);
        setStatus(words.markerRemoved(marker.title));
        // ボタンは消えるので、フォーカスを「選んでいる物」の枠へ移す（body に落とさない）
        inspectorRef.current?.focus();
      },
    },
  };
}

/** 素材の一覧。「足す」で、タイムラインに足す。 */
export function MediaBin({ media, words, onAdd }: { media: readonly VideoEditorMedia[]; words: Pick<TimelineProjectWords, 'add' | 'addMedia'>; onAdd: (item: VideoEditorMedia) => void }): ReactNode {
  const gassan = useLabels();
  return (
    <ul className="g-edit-media">
      {media.map((item) => (
        <li key={item.id}>
          <span className="g-edit-media-title">{item.title}</span>
          <span className="g-edit-media-time" aria-hidden="true">
            {clockOf(item.duration, item.duration >= 3600)}
          </span>
          <span className="g-sr-only">{spokenTime(gassan, item.duration)}</span>
          <Button size="sm" aria-label={words.addMedia(item.title)} onClick={() => onAdd(item)}>
            {words.add}
          </Button>
        </li>
      ))}
    </ul>
  );
}

interface SelectionInspectorProps {
  inspectorRef: RefObject<HTMLDivElement | null>;
  words: Pick<TimelineProjectWords, 'inspector' | 'inspectorEmpty' | 'clipTitle' | 'markerTitle' | 'markerTime' | 'seconds' | 'removeMarker'>;
  duration: number;
  clip: VideoEditorClip | undefined;
  marker: MediaMarker | undefined;
  onClipRename: (clip: VideoEditorClip, title: string) => void;
  onMarkerPatch: (marker: MediaMarker, patch: Partial<Pick<MediaMarker, 'title' | 'time'>>) => void;
  onMarkerRemove: (marker: MediaMarker) => void;
  /** ページだけが持つ物（字幕）を選んでいるときの欄。渡すと、クリップ・マーカーの欄の代わりに出す。 */
  children?: ReactNode;
}

/** 「選んでいる物」の枠。選んだクリップの名前、選んだマーカーの名前と時間を直す。何も選んでいなければ、案内を出す。 */
export function SelectionInspector({ inspectorRef, words, duration, clip, marker, onClipRename, onMarkerPatch, onMarkerRemove, children }: SelectionInspectorProps): ReactNode {
  const headingId = useId();
  const phrase = usePhrase();
  // マーカーの時間の欄に、打っている途中の値（空・長さの外）。欄には残して、マーカーへは中に収めた値を映す。欄を離れたら捨てる
  const [draft, setDraft] = useState<{ value: number | null } | null>(null);
  return (
    <div ref={inspectorRef} className="g-edit-inspector" role="group" aria-labelledby={headingId} tabIndex={-1} onBlur={() => setDraft(null)}>
      <h2 id={headingId} className="g-edit-heading">
        {words.inspector}
      </h2>
      {children ??
        (clip ? (
          <ModalField label={words.clipTitle}>{(control) => <ModalInput {...control} value={clip.title} onChange={(event) => onClipRename(clip, event.target.value)} />}</ModalField>
        ) : marker ? (
          <>
            <ModalField label={words.markerTitle}>{(control) => <ModalInput {...control} value={marker.title} onChange={(event) => onMarkerPatch(marker, { title: event.target.value })} />}</ModalField>
            {/* 空のままにはできない（空の間は、前の時間のまま。欄を離れると、その時間に戻る）ので、「任意」は出さない */}
            <ModalField label={words.markerTime} required requiredBadge={false}>
              {(control) => (
                <ModalNumberField
                  {...control}
                  min={0}
                  max={duration}
                  step={STEP}
                  unit={words.seconds}
                  value={draft ? draft.value : marker.time}
                  onValueChange={(value) => {
                    const time = value === null ? marker.time : Math.min(duration, Math.max(0, value));
                    // 打った値がそのまま入ったら、欄はマーカーの時間を見せる（＋ − のボタンでは、欄にフォーカスが無いこともある）
                    setDraft(time === value ? null : { value });
                    onMarkerPatch(marker, { time });
                  }}
                />
              )}
            </ModalField>
            <Button variant="danger" onClick={() => onMarkerRemove(marker)}>
              {words.removeMarker}
            </Button>
          </>
        ) : (
          <p className="g-edit-hint">{phrase(words.inspectorEmpty)}</p>
        ))}
    </div>
  );
}
