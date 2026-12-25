import { useId, type ReactNode } from 'react';

import { Button } from '../button';
import { useControllable } from '../internal/controllable';
import { Icon } from '../internal/icons';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import type { VideoEditorClip, VideoEditorMedia, VideoEditorTrack } from '../internal/video-project';
import { useLabels } from '../labels';
import { MediaTimeline, type MediaMarker } from '../media-timeline';
import { Mixer, type MixerChange, type MixerChannel } from '../mixer';
import { type BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { FormError, runAction, type SubmitResult } from './form';
import { HistoryButtons } from './history-buttons';
import { audioEditorLabels } from './labels';
import { useTemplateLabels } from './site';
import { MediaBin, SelectionInspector, STEP, useTimelineProject } from './timeline-project';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 音の編集のクリップと素材。形は、動画の編集（VideoEditorClip・VideoEditorMedia）と同じ。 */
export type AudioEditorClip = VideoEditorClip;
export type AudioEditorMedia = VideoEditorMedia;

/** 音の編集のトラック。クリップの並びと、ミキサーの値を持つ。 */
export interface AudioEditorTrack extends VideoEditorTrack {
  /** 音量。0〜1。 */
  volume: number;
  /** 左右の位置。-1（左）〜 1（右）。 */
  pan: number;
  muted: boolean;
  solo: boolean;
}

/** 音の編集の値。音そのものは持たない（どの素材の、どこからどこまでを、いつ、どの音量で鳴らすかの表）。 */
export interface AudioProject {
  tracks: readonly AudioEditorTrack[];
  markers: readonly MediaMarker[];
  /** 全体の音量。0〜1。 */
  volume: number;
}

/** いまの音の大きさ（山の振れ。0〜1）。2 つ渡すと左右。 */
type Level = NonNullable<MixerChannel['level']>;

export interface AudioEditorPageProps extends DataAttributes {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  /** タイムラインの全体の長さ（秒）。 */
  duration: number;
  /** 初めの値（前に保存した編集の続きから始めるとき）。省いた所は、空（全体の音量は 1）から始める。 */
  defaultValue?: Partial<AudioProject>;
  /** 値が変わったとき（元に戻す・やり直すも含む）。鳴らしている音に、ここで当てる（トラックの音量は mixerGain）。 */
  onValueChange?: (project: AudioProject) => void;
  /** タイムラインに足せる素材。渡すと、素材の一覧を出す。peaks を持つ素材のクリップには、波形を描く。 */
  media?: readonly AudioEditorMedia[];
  /** 再生位置（秒）。このページは、音を鳴らさない。再生している間は、利用側が進める。省くと、ページが持つ。 */
  currentTime?: number;
  /** 再生位置を動かしたとき（目盛り・マーカー・「先頭へ戻る」）。 */
  onSeek?: (time: number) => void;
  /** 再生しているか。 */
  playing?: boolean;
  /** 再生・一時停止を押したとき。渡すと、再生の操作を出す（鳴らすのは、利用側）。 */
  onPlayingChange?: (playing: boolean) => void;
  /** いまの音の大きさ。渡したトラック（id で引く）と全体にだけ、メーターを出す。 */
  levels?: { tracks?: Readonly<Record<string, Level>>; master?: Level };
  /** 保存する。編集の値を渡す（音に書き出すのは、利用側）。error を返すと、ページの上に出す。 */
  onSave: (project: AudioProject) => SubmitResult | Promise<SubmitResult>;
  /** 見出しの横に足す操作（やめるリンク・書き出しのボタンなど）。元に戻す・やり直す・保存の前に置く。 */
  actions?: ReactNode;
  className?: string;
}

const AUDIO_EDITOR_LABELS = { audioEditor: audioEditorLabels } as const;

/** 全体の音量のチャンネルの id（トラックの id と分ける）。 */
const MASTER = 'gassan:master';

/**
 * 音の編集。P-72。AppShell の中に置く中身。
 *
 * 上から、再生の操作・タイムライン（クリップ・波形・マーカー）・ミキサー（トラックごとの音量・パン・ミュート・ソロと、全体の音量）・
 * 素材の一覧・選んだ物を直す所。編集は値（AudioProject）で持ち、音は鳴らさない（鳴らす・書き出すのは利用側。値は、そのための表になる）。
 * 元に戻す・やり直すを持ち、同じ物をキーで続けて動かした分・同じ摘みを続けて動かした分・同じ欄に続けて打った分は、1 回で戻す。
 * 保存に失敗したら、理由をページの上に出して、編集は残す。
 */
export function AudioEditorPage({
  title,
  description,
  breadcrumbs,
  duration,
  defaultValue,
  onValueChange,
  media = [],
  currentTime,
  onSeek,
  playing = false,
  onPlayingChange,
  levels,
  onSave,
  actions,
  className,
  ...rest
}: AudioEditorPageProps): ReactNode {
  const { audioEditor: l } = useTemplateLabels(AUDIO_EDITOR_LABELS);
  const gassan = useLabels();
  const mediaId = useId();
  const [time, seek] = useControllable(currentTime, 0, onSeek);

  const session = useTimelineProject<AudioEditorTrack, AudioProject>({
    initial: () => ({ tracks: defaultValue?.tracks ?? [], markers: defaultValue?.markers ?? [], volume: defaultValue?.volume ?? 1 }),
    onValueChange,
    media,
    duration,
    time,
    seek,
    words: l,
  });
  const { project, change, setSelection, setError } = session;

  const channels: MixerChannel[] = [
    ...project.tracks.map(({ id, title: name, volume, pan, muted, solo }) => ({ id, title: name, volume, pan, muted, solo, level: levels?.tracks?.[id] })),
    { id: MASTER, title: l.master, volume: project.volume, level: levels?.master },
  ];
  const mix = (next: readonly MixerChannel[], { id, kind }: MixerChange): void => {
    const channel = next.find((candidate) => candidate.id === id);
    if (!channel) return;
    // 摘み（音量・パン）は、引いている間も動くたびに届く。同じ摘みの分は、1 回で戻す。ボタン（ミュート・ソロ）は、押すたびに積む
    const tag = kind === 'volume' || kind === 'pan' ? `mix:${id}:${kind}` : undefined;
    if (id === MASTER) change({ ...project, volume: channel.volume }, tag);
    else change({ ...project, tracks: project.tracks.map((track) => (track.id === id ? { ...track, [kind]: channel[kind] } : track)) }, tag);
  };

  const save = async (): Promise<void> => {
    setError(null);
    setError(await runAction(() => onSave(project), l.saveFailed));
  };

  return (
    <div {...domPassthrough(rest, 'AudioEditorPage')} className={cx('g-audio-editor', className)}>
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
      {onPlayingChange ? (
        <div className="g-audio-editor-transport" role="group" aria-label={l.transport}>
          <Button iconStart={<Icon name={playing ? 'pause' : 'play'} />} onClick={() => onPlayingChange(!playing)}>
            {playing ? gassan.mediaPause : gassan.mediaPlay}
          </Button>
          <Button variant="tertiary" onClick={() => seek(0)}>
            {l.toStart}
          </Button>
        </div>
      ) : null}
      <MediaTimeline
        label={l.timeline}
        tracks={session.tracks}
        duration={duration}
        step={STEP}
        currentTime={time}
        onSeek={seek}
        selectedId={session.chosenClip?.id ?? null}
        onSelect={(id) => setSelection(id === null ? null : { kind: 'clip', id })}
        onClipChange={session.changeClip}
        onClipSplit={session.splitClip}
        onClipRemove={session.removeClip}
        {...session.markerProps}
      />
      <div className="g-audio-editor-body">
        <Mixer label={l.mixer} channels={channels} onChannelsChange={mix} />
        <div className="g-audio-editor-side">
          {media.length > 0 ? (
            <section className="g-audio-editor-bin" aria-labelledby={mediaId}>
              <h2 id={mediaId} className="g-edit-heading">
                {l.media}
              </h2>
              <MediaBin media={media} words={l} onAdd={session.add} />
            </section>
          ) : null}
          <SelectionInspector {...session.inspectorProps} />
        </div>
      </div>
    </div>
  );
}
