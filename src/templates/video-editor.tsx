import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import { Button } from '../button';
import { CaptionEditor } from '../caption-editor';
import type { CaptionCue } from '../captions';
import { ModalField } from '../fields';
import { ModalInput, ModalNumberField, ModalTextarea } from '../inputs';
import { useUndoHistory } from '../internal/history';
import { clockOf, spokenTime } from '../internal/media';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import {
  addMarker,
  addMedia,
  bindMedia,
  cueClips,
  moveCue,
  placeClip,
  removeClip,
  splitClip,
  splitCue,
  type VideoEditorMedia,
  type VideoEditorTrack,
} from '../internal/video-project';
import { useLabels } from '../labels';
import { VideoPlayer, type VideoPlayerProps } from '../media-player';
import { MediaTimeline, type MediaClip, type MediaClipChange, type MediaMarker, type MediaTrack } from '../media-timeline';
import { type BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { ScrollArea } from '../scroll-area';
import { Tabs } from '../tabs';
import { FormError, runAction, type SubmitResult } from './form';
import { HistoryButtons } from './history-buttons';
import { videoEditorLabels } from './labels';
import { useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 動画の編集の値。動画そのものは持たない（どの素材の、どこからどこまでを、いつ出すかの表）。 */
export interface VideoProject {
  tracks: readonly VideoEditorTrack[];
  captions: readonly CaptionCue[];
  markers: readonly MediaMarker[];
}

export interface VideoEditorPageProps extends DataAttributes {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  /**
   * 試写に流す動画（編集の元の動画か、利用側が合成した仮の動画）。このページは、動画を合成しない。
   * 字幕は、編集している文を、この動画の上に重ねて出す。
   */
  src: VideoPlayerProps['src'];
  poster?: string;
  crossOrigin?: 'anonymous' | 'use-credentials';
  /** タイムラインの全体の長さ（秒）。 */
  duration: number;
  /** 初めの値（前に保存した編集の続きから始めるとき）。省いた所は、空から始める。 */
  defaultValue?: Partial<VideoProject>;
  /** 値が変わったとき（元に戻す・やり直すも含む）。 */
  onValueChange?: (project: VideoProject) => void;
  /** タイムラインに足せる素材。渡すと、素材の一覧を出す。 */
  media?: readonly VideoEditorMedia[];
  /** 保存する。編集の値を渡す（動画に書き出すのは、利用側）。error を返すと、ページの上に出す。 */
  onSave: (project: VideoProject) => SubmitResult | Promise<SubmitResult>;
  /** 見出しの横に足す操作（やめるリンク・書き出しのボタンなど）。元に戻す・やり直す・保存の前に置く。 */
  actions?: ReactNode;
  className?: string;
}

const VIDEO_EDITOR_LABELS = { videoEditor: videoEditorLabels } as const;

/** 時間の刻み（秒）。タイムライン・字幕・マーカーで揃える。 */
const STEP = 0.1;
/** 字幕のトラックの id と組。字幕のクリップは、ほかのトラックへ移せない（ほかのクリップも、入って来ない）。 */
const CAPTIONS = 'gassan:captions';
/** 字幕のクリップの id に付ける頭（素材のクリップの id と分ける）。 */
const CUE = 'caption:';

type Selection = { kind: 'clip' | 'marker'; id: string } | null;

/** キーで 1 刻み動かしただけか（続けた分を、1 回で戻す。引いて動かした分は、1 回ずつ戻す）。 */
const nudged = (from: number, to: number): boolean => Math.abs(to - from) <= STEP + 1e-6;

/**
 * 動画の編集。P-71。AppShell の中に置く中身。
 *
 * 上に試写と、素材・字幕の面。下にタイムライン（クリップ・字幕・マーカー）と、選んだ物を直す所。
 * 編集は値（VideoProject）で持ち、動画は合成しない（書き出すのは利用側。値は、そのための切り取り表になる）。
 * 字幕は、タイムラインの 1 本のトラックにもなり、動かす・分ける・消すと、字幕の行が変わる。試写には、いまの字幕を重ねる。
 * 元に戻す・やり直すを持ち、同じ物をキーで続けて動かした分・同じ欄に続けて打った分は、1 回で戻す。
 * 保存に失敗したら、理由をページの上に出して、編集は残す。
 */
export function VideoEditorPage({
  title,
  description,
  breadcrumbs,
  src,
  poster,
  crossOrigin,
  duration,
  defaultValue,
  onValueChange,
  media = [],
  onSave,
  actions,
  className,
  ...rest
}: VideoEditorPageProps): ReactNode {
  const { videoEditor: l } = useTemplateLabels(VIDEO_EDITOR_LABELS);
  const gassan = useLabels();
  const headingId = useId();
  const [project, setProject] = useState<VideoProject>(() => ({ tracks: defaultValue?.tracks ?? [], captions: defaultValue?.captions ?? [], markers: defaultValue?.markers ?? [] }));
  const history = useUndoHistory<VideoProject>();
  const [time, setTime] = useState(0);
  const [selection, setSelection] = useState<Selection>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<ReactNode>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cueTrack = useRef<TextTrack | null>(null);
  const inspectorRef = useRef<HTMLDivElement>(null);

  const lanes: MediaTrack[] = [{ id: CAPTIONS, title: l.captions, group: CAPTIONS, clips: cueClips(project.captions, CUE, l.captionEmpty) }, ...bindMedia(project.tracks, media)];
  const homeOf = (id: string): MediaTrack | undefined => lanes.find((track) => track.clips.some((clip) => clip.id === id));
  const cueId = (clip: Pick<MediaClip, 'id'>): string => clip.id.slice(CUE.length);

  const adopt = (next: VideoProject): void => {
    setProject(next);
    setStatus('');
    setError(null);
    onValueChange?.(next);
  };
  const change = (next: VideoProject, tag?: string): void => {
    history.record(project, tag);
    adopt(next);
  };
  const step = (direction: 'undo' | 'redo'): void => {
    const target = history[direction](project);
    if (!target) return;
    adopt(target);
    setStatus(direction === 'undo' ? l.undone : l.redone);
  };

  const seek = (to: number): void => {
    setTime(to);
    if (videoRef.current) videoRef.current.currentTime = to;
  };

  // 試写に、いまの字幕を重ねる。字幕は video のテキストトラックに書く（全画面でも出て、字幕の見た目は利用者の設定に従う）。
  // jsdom は、テキストトラックを持たない
  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof video.addTextTrack !== 'function' || typeof VTTCue !== 'function') return;
    cueTrack.current ??= video.addTextTrack('captions', l.captions);
    const track = cueTrack.current;
    track.mode = 'showing';
    for (const cue of [...(track.cues ?? [])]) track.removeCue(cue);
    for (const cue of project.captions) if (cue.end > cue.start && cue.text.trim() !== '') track.addCue(new VTTCue(cue.start, cue.end, cue.text));
  }, [project.captions, l.captions]);

  const changeClip = (moved: MediaClipChange): void => {
    const { clip } = moved;
    const small = homeOf(clip.id)?.id === moved.trackId && nudged(clip.start, moved.start) && nudged(clip.duration, moved.duration);
    const tag = small ? `clip:${clip.id}:${moved.kind}` : undefined;
    if (moved.trackId === CAPTIONS) change({ ...project, captions: moveCue(project.captions, cueId(clip), moved.start, moved.duration) }, tag);
    else change({ ...project, tracks: placeClip(project.tracks, moved) }, tag);
  };

  const add = (item: VideoEditorMedia): void => {
    const placed = addMedia(project.tracks, item, time, duration);
    if (!placed) {
      setError(l.noRoom(item.title));
      return;
    }
    change({ ...project, tracks: placed.tracks });
    setSelection({ kind: 'clip', id: placed.id });
    setStatus(l.added(item.title, placed.track.title));
  };

  const patchMarker = (id: string, patch: Partial<MediaMarker>, tag?: string): void =>
    change({ ...project, markers: project.markers.map((marker) => (marker.id === id ? { ...marker, ...patch } : marker)) }, tag);
  const removeMarker = (marker: MediaMarker): void => {
    change({ ...project, markers: project.markers.filter((candidate) => candidate.id !== marker.id) });
    setSelection(null);
    setStatus(l.markerRemoved(marker.title));
    // ボタンは消えるので、フォーカスを「選んでいる物」の枠へ移す（body に落とさない）
    inspectorRef.current?.focus();
  };

  const save = async (): Promise<void> => {
    setError(null);
    setError(await runAction(() => onSave(project), l.saveFailed));
  };

  const chosenTrack = selection?.kind === 'clip' ? homeOf(selection.id) : undefined;
  const chosenClip = chosenTrack?.clips.find((clip) => clip.id === selection?.id);
  const chosenCue = chosenTrack?.id === CAPTIONS && chosenClip ? project.captions.find((cue) => cue.id === cueId(chosenClip)) : undefined;
  const chosenMarker = selection?.kind === 'marker' ? project.markers.find((marker) => marker.id === selection.id) : undefined;

  const captions = (
    <CaptionEditor
      label={l.captions}
      cues={project.captions}
      onCuesChange={(next, changed) => change({ ...project, captions: next }, changed.kind === 'add' || changed.kind === 'remove' ? undefined : `cue:${changed.id}:${changed.kind}`)}
      duration={duration}
      currentTime={time}
      onSeek={seek}
      step={STEP}
    />
  );
  const bin = (
    <ul className="g-video-editor-media">
      {media.map((item) => (
        <li key={item.id}>
          <span className="g-video-editor-media-title">{item.title}</span>
          <span className="g-video-editor-media-time" aria-hidden="true">
            {clockOf(item.duration, item.duration >= 3600)}
          </span>
          <span className="g-sr-only">{spokenTime(gassan, item.duration)}</span>
          <Button size="sm" aria-label={l.addMedia(item.title)} onClick={() => add(item)}>
            {l.add}
          </Button>
        </li>
      ))}
    </ul>
  );

  return (
    <div {...domPassthrough(rest, 'VideoEditorPage')} className={cx('g-video-editor', className)}>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={breadcrumbs}
        actions={
          <>
            {actions}
            <HistoryButtons history={history} onStep={step} />
            <Button variant="primary" onAction={save}>
              {l.save}
            </Button>
          </>
        }
      />
      <FormError>{error}</FormError>
      <p className="g-sr-only" role="status">
        {status}
      </p>
      <div className="g-video-editor-body">
        <VideoPlayer className="g-video-editor-preview" label={l.preview} src={src} poster={poster} crossOrigin={crossOrigin} mediaRef={videoRef} onTimeUpdate={setTime} />
        <ScrollArea className="g-video-editor-panel" viewportClassName="g-video-editor-panel-body">
          {media.length > 0 ? (
            <Tabs
              label={l.panels}
              items={[
                { value: 'media', label: l.media, content: bin },
                { value: 'captions', label: l.captions, content: captions },
              ]}
            />
          ) : (
            captions
          )}
        </ScrollArea>
      </div>
      <MediaTimeline
        label={l.timeline}
        tracks={lanes}
        duration={duration}
        step={STEP}
        currentTime={time}
        onSeek={seek}
        selectedId={chosenClip ? chosenClip.id : null}
        onSelect={(id) => setSelection(id === null ? null : { kind: 'clip', id })}
        onClipChange={changeClip}
        onClipSplit={({ clip, trackId, at }) =>
          change(trackId === CAPTIONS ? { ...project, captions: splitCue(project.captions, cueId(clip), at) } : { ...project, tracks: splitClip(project.tracks, { clip, trackId, at }) })
        }
        onClipRemove={({ clip, trackId }) =>
          change(trackId === CAPTIONS ? { ...project, captions: project.captions.filter((cue) => cue.id !== cueId(clip)) } : { ...project, tracks: removeClip(project.tracks, clip.id) })
        }
        markers={project.markers}
        onMarkerSelect={(marker) => {
          seek(marker.time);
          setSelection({ kind: 'marker', id: marker.id });
        }}
        onMarkerChange={({ marker, time: to }) => patchMarker(marker.id, { time: to }, nudged(marker.time, to) ? `marker:${marker.id}:time` : undefined)}
        onMarkerAdd={(at) => {
          const added = addMarker(project.markers, at, l.markerName);
          change({ ...project, markers: added.markers });
          setSelection({ kind: 'marker', id: added.id });
        }}
      />
      <div ref={inspectorRef} className="g-video-editor-inspector" role="group" aria-labelledby={headingId} tabIndex={-1}>
        <h2 id={headingId} className="g-video-editor-heading">
          {l.inspector}
        </h2>
        {chosenCue ? (
          <ModalField label={l.captionText}>
            {(control) => (
              <ModalTextarea
                {...control}
                rows={2}
                value={chosenCue.text}
                onChange={(event) =>
                  change({ ...project, captions: project.captions.map((cue) => (cue.id === chosenCue.id ? { ...cue, text: event.target.value } : cue)) }, `cue:${chosenCue.id}:text`)
                }
              />
            )}
          </ModalField>
        ) : chosenClip && chosenTrack ? (
          <ModalField label={l.clipTitle}>
            {(control) => (
              <ModalInput
                {...control}
                value={chosenClip.title}
                onChange={(event) =>
                  change(
                    {
                      ...project,
                      tracks: project.tracks.map((track) => ({ ...track, clips: track.clips.map((clip) => (clip.id === chosenClip.id ? { ...clip, title: event.target.value } : clip)) })),
                    },
                    `clip:${chosenClip.id}:title`,
                  )
                }
              />
            )}
          </ModalField>
        ) : chosenMarker ? (
          <>
            <ModalField label={l.markerTitle}>
              {(control) => <ModalInput {...control} value={chosenMarker.title} onChange={(event) => patchMarker(chosenMarker.id, { title: event.target.value }, `marker:${chosenMarker.id}:title`)} />}
            </ModalField>
            {/* 空にはできない（空の間は、前の時間のまま）ので、「任意」は出さない */}
            <ModalField label={l.markerTime} required requiredBadge={false}>
              {(control) => (
                <ModalNumberField
                  {...control}
                  min={0}
                  max={duration}
                  step={STEP}
                  unit={l.seconds}
                  value={chosenMarker.time}
                  onValueChange={(value) => {
                    if (value !== null) patchMarker(chosenMarker.id, { time: Math.min(duration, Math.max(0, value)) }, `marker:${chosenMarker.id}:time`);
                  }}
                />
              )}
            </ModalField>
            <Button variant="danger" onClick={() => removeMarker(chosenMarker)}>
              {l.removeMarker}
            </Button>
          </>
        ) : (
          <p className="g-video-editor-hint">{l.inspectorEmpty}</p>
        )}
      </div>
    </div>
  );
}

export type { VideoEditorClip, VideoEditorMedia, VideoEditorTrack } from '../internal/video-project';
