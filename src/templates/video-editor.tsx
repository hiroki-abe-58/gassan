import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button } from '../button';
import { CaptionEditor } from '../caption-editor';
import type { CaptionCue } from '../captions';
import { ModalField } from '../fields';
import { ModalTextarea } from '../inputs';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { cueClips, moveCue, splitCue, type VideoEditorMedia, type VideoEditorTrack } from '../internal/video-project';
import { VideoPlayer, type VideoPlayerProps } from '../media-player';
import { MediaTimeline, type MediaClip, type MediaMarker, type MediaTrack } from '../media-timeline';
import { type BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { ScrollArea } from '../scroll-area';
import { Tabs } from '../tabs';
import { FormError, runAction, type SubmitResult } from './form';
import { HistoryButtons } from './history-buttons';
import { videoEditorLabels } from './labels';
import { useTemplateLabels } from './site';
import { clipTag, MediaBin, SelectionInspector, STEP, useTimelineProject } from './timeline-project';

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

/** 字幕のトラックの id と組。字幕のクリップは、ほかのトラックへ移せない（ほかのクリップも、入って来ない）。 */
const CAPTIONS = 'gassan:captions';
/** 字幕のクリップの id に付ける頭（素材のクリップの id と分ける）。 */
const CUE = 'caption:';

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
  const [time, setTime] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cueTrack = useRef<TextTrack | null>(null);

  const seek = (to: number): void => {
    setTime(to);
    if (videoRef.current) videoRef.current.currentTime = to;
  };

  const session = useTimelineProject<VideoEditorTrack, VideoProject>({
    initial: () => ({ tracks: defaultValue?.tracks ?? [], captions: defaultValue?.captions ?? [], markers: defaultValue?.markers ?? [] }),
    onValueChange,
    media,
    duration,
    time,
    seek,
    words: l,
  });
  const { project, change, selection, setSelection, setError } = session;

  // 字幕は、タイムラインの先頭の 1 本のトラックにもなる（クリップの id に頭を付けて、素材のクリップと分ける）
  const cues: MediaClip[] = cueClips(project.captions, CUE, l.captionEmpty);
  const lanes: MediaTrack[] = [{ id: CAPTIONS, title: l.captions, group: CAPTIONS, clips: cues }, ...session.tracks];
  const cueId = (clip: Pick<MediaClip, 'id'>): string => clip.id.slice(CUE.length);
  const chosenCueClip = selection?.kind === 'clip' ? cues.find((clip) => clip.id === selection.id) : undefined;
  const chosenCue = chosenCueClip ? project.captions.find((cue) => cue.id === cueId(chosenCueClip)) : undefined;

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

  const save = async (): Promise<void> => {
    setError(null);
    setError(await runAction(() => onSave(project), l.saveFailed));
  };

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

  return (
    <div {...domPassthrough(rest, 'VideoEditorPage')} className={cx('g-video-editor', className)}>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={breadcrumbs}
        actions={
          <>
            {actions}
            <HistoryButtons history={session.history} onStep={session.step} />
            <Button variant="primary" onAction={save}>
              {l.save}
            </Button>
          </>
        }
      />
      <FormError>{session.error}</FormError>
      <p className="g-sr-only" role="status">
        {session.status}
      </p>
      <div className="g-video-editor-body">
        <VideoPlayer className="g-video-editor-preview" label={l.preview} src={src} poster={poster} crossOrigin={crossOrigin} mediaRef={videoRef} onTimeUpdate={setTime} />
        <ScrollArea className="g-video-editor-panel" viewportClassName="g-video-editor-panel-body">
          {media.length > 0 ? (
            <Tabs
              label={l.panels}
              items={[
                { value: 'media', label: l.media, content: <MediaBin media={media} words={l} onAdd={session.add} /> },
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
        selectedId={(chosenCueClip ?? session.chosenClip)?.id ?? null}
        onSelect={(id) => setSelection(id === null ? null : { kind: 'clip', id })}
        onClipChange={(moved) => {
          if (moved.trackId === CAPTIONS) change({ ...project, captions: moveCue(project.captions, cueId(moved.clip), moved.start, moved.duration) }, clipTag(moved, CAPTIONS));
          else session.changeClip(moved);
        }}
        onClipSplit={(split) => {
          if (split.trackId === CAPTIONS) change({ ...project, captions: splitCue(project.captions, cueId(split.clip), split.at) });
          else session.splitClip(split);
        }}
        onClipRemove={(remove) => {
          if (remove.trackId === CAPTIONS) change({ ...project, captions: project.captions.filter((cue) => cue.id !== cueId(remove.clip)) });
          else session.removeClip(remove);
        }}
        {...session.markerProps}
      />
      <SelectionInspector {...session.inspectorProps}>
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
        ) : undefined}
      </SelectionInspector>
    </div>
  );
}

export type { VideoEditorClip, VideoEditorMedia, VideoEditorTrack } from '../internal/video-project';
