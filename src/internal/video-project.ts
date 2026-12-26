import type { CaptionCue } from '../captions';
import type { MediaClip, MediaClipChange, MediaClipSplit, MediaMarker, MediaTrack } from '../media-timeline';
import { slicePeaks } from './peaks';
import { placeSpan } from './timeline';

/** タイムラインの上のクリップ。どの素材の、どこから先を使うかを持つ（書き出すときの切り取り表になる）。 */
export interface VideoEditorClip extends MediaClip {
  /** 素材の id（VideoEditorMedia の id）。 */
  mediaId?: string;
  /** 素材の頭出し（秒）。素材の、ここから先を使う。既定 0。 */
  offset?: number;
}

export interface VideoEditorTrack extends Omit<MediaTrack, 'clips'> {
  clips: readonly VideoEditorClip[];
}

/** タイムラインに足せる素材。 */
export interface VideoEditorMedia {
  id: string;
  /** 素材の名前（一覧と、足したクリップの名前）。 */
  title: string;
  /** 素材の長さ（秒）。この素材のクリップは、これより長くできない。 */
  duration: number;
  /** 置けるトラックの組（MediaTrack の group）。 */
  group?: string;
  /** 足したクリップの色（CSS の色）。 */
  color?: string;
  /** 素材の全体の音の山（0〜1。readAudioPeaks で作れる）。渡すと、この素材のクリップに、使っている所の波形を描く。 */
  peaks?: readonly number[];
}

/** 小数の誤差を落とす（0.1 を足し重ねた 12.299999 を、12.3 にする）。 */
const round = (value: number): number => Math.round(value * 1e6) / 1e6;

/** base-1、base-2… のうち、まだ使われていない最初の番号。 */
function freshSerial(base: string, used: ReadonlySet<string>): number {
  let serial = 1;
  while (used.has(`${base}-${String(serial)}`)) serial += 1;
  return serial;
}

const freshId = (base: string, used: ReadonlySet<string>): string => `${base}-${String(freshSerial(base, used))}`;

const clipIds = (tracks: readonly VideoEditorTrack[]): Set<string> => new Set(tracks.flatMap((track) => track.clips.map((clip) => clip.id)));

/*
 * ここから下の、tracks を作り直す関数は、トラックの型（T）をそのまま返す。
 * 音の編集のトラック（音量・パン・ミュート・ソロを持つ）も、同じ関数で作り直す。
 */

/**
 * 素材の分かっているクリップ（mediaId）に、素材から決まる物を付ける。
 * 端を伸ばせる長さ（MediaClip の trimLimit）: 始めは頭出しのぶんだけ前へ、終わりは素材の残りのぶんだけ後ろへ伸ばせる（素材の外へは伸ばせない）。
 * 波形（MediaClip の peaks）: 素材が山を持っていれば、クリップが使っている所だけを切り出す。
 */
export const bindMedia = <T extends VideoEditorTrack>(tracks: readonly T[], media: readonly VideoEditorMedia[]): T[] =>
  tracks.map((track) => ({
    ...track,
    clips: track.clips.map((clip) => {
      const source = media.find((item) => item.id === clip.mediaId);
      if (!source) return clip;
      const offset = clip.offset ?? 0;
      return {
        ...clip,
        trimLimit: { start: offset, end: Math.max(0, round(source.duration - offset - clip.duration)) },
        ...(source.peaks ? { peaks: slicePeaks(source.peaks, source.duration, offset, clip.duration) } : {}),
      };
    }),
  }));

/** クリップを動かした・端を引いた結果を、tracks に書く。始めの端を引くと、素材の頭出しも同じだけ動く。 */
export function placeClip<T extends VideoEditorTrack>(tracks: readonly T[], change: Pick<MediaClipChange, 'trackId' | 'start' | 'duration' | 'kind'> & { clip: Pick<MediaClip, 'id'> }): T[] {
  return tracks.map((track) => {
    const rest = track.clips.filter((clip) => clip.id !== change.clip.id);
    if (track.id !== change.trackId) return rest.length === track.clips.length ? track : { ...track, clips: rest };
    const current = tracks.flatMap((candidate) => candidate.clips).find((clip) => clip.id === change.clip.id);
    if (!current) return track;
    const offset = change.kind === 'start' ? { offset: round((current.offset ?? 0) + change.start - current.start) } : {};
    return { ...track, clips: [...rest, { ...current, ...offset, start: change.start, duration: change.duration }] };
  });
}

/** クリップを at で 2 つに分ける。後ろの半分は、新しい id と、進めた頭出しを持つ。 */
export function splitClip<T extends VideoEditorTrack>(tracks: readonly T[], split: Pick<MediaClipSplit, 'trackId' | 'at'> & { clip: Pick<MediaClip, 'id'> }): T[] {
  const id = freshId(split.clip.id, clipIds(tracks));
  return tracks.map((track) =>
    track.id === split.trackId
      ? {
          ...track,
          clips: track.clips.flatMap((clip) => {
            if (clip.id !== split.clip.id) return [clip];
            const head = round(split.at - clip.start);
            return [
              { ...clip, duration: head },
              { ...clip, id, start: split.at, duration: round(clip.duration - head), offset: round((clip.offset ?? 0) + head) },
            ];
          }),
        }
      : track,
  );
}

export const removeClip = <T extends VideoEditorTrack>(tracks: readonly T[], id: string): T[] => tracks.map((track) => ({ ...track, clips: track.clips.filter((clip) => clip.id !== id) }));

export const renameClip = <T extends VideoEditorTrack>(tracks: readonly T[], id: string, title: string): T[] =>
  tracks.map((track) => ({ ...track, clips: track.clips.map((clip) => (clip.id === id ? { ...clip, title } : clip)) }));

/**
 * 素材を、at（再生位置）にいちばん近い空きへ足す。置けるトラック（同じ組で、鍵が無い）のうち、いちばん近くに置ける所を選ぶ。
 * 置ける所が無ければ null。長さが 0 以下か、数でない素材（長さがまだ分からない、など）も、足さない（見えず、掴めないクリップになる）。
 */
export function addMedia<T extends VideoEditorTrack>(tracks: readonly T[], item: VideoEditorMedia, at: number, total: number): { tracks: T[]; track: T; id: string } | null {
  if (!Number.isFinite(item.duration) || item.duration <= 0) return null;
  let best: { track: T; start: number } | null = null;
  for (const track of tracks) {
    if (track.locked === true || track.group !== item.group) continue;
    const start = placeSpan(track.clips, item.duration, at, total);
    if (start !== null && (best === null || Math.abs(start - at) < Math.abs(best.start - at))) best = { track, start };
  }
  if (best === null) return null;
  const { track, start } = best;
  const clip: VideoEditorClip = { id: freshId(item.id, clipIds(tracks)), title: item.title, start, duration: item.duration, mediaId: item.id, offset: 0, ...(item.color ? { color: item.color } : {}) };
  return { tracks: tracks.map((candidate) => (candidate.id === track.id ? { ...candidate, clips: [...candidate.clips, clip] } : candidate)), track, id: clip.id };
}

/** マーカーを time に足す。名前は、番号から作る（「マーカー 3」）。 */
export function addMarker(markers: readonly MediaMarker[], time: number, name: (serial: number) => string): { markers: MediaMarker[]; id: string } {
  const serial = freshSerial('marker', new Set(markers.map((marker) => marker.id)));
  const id = `marker-${String(serial)}`;
  return { markers: [...markers, { id, time, title: name(serial) }], id };
}

/** 字幕の行を、タイムラインのクリップにする（id に prefix を付けて、素材のクリップと分ける）。時間が逆の行は、出さない。 */
export const cueClips = (cues: readonly CaptionCue[], prefix: string, emptyTitle: string): MediaClip[] =>
  cues
    .filter((cue) => cue.end > cue.start)
    .map((cue) => ({ id: `${prefix}${cue.id}`, title: cue.text.replace(/\s+/g, ' ').trim() || emptyTitle, start: cue.start, duration: round(cue.end - cue.start) }));

export const moveCue = (cues: readonly CaptionCue[], id: string, start: number, duration: number): CaptionCue[] => cues.map((cue) => (cue.id === id ? { ...cue, start, end: round(start + duration) } : cue));

/** 字幕の行を at で 2 つに分ける（文は、両方に残す。分けた後で、それぞれを直す）。 */
export function splitCue(cues: readonly CaptionCue[], id: string, at: number): CaptionCue[] {
  const fresh = freshId(id, new Set(cues.map((cue) => cue.id)));
  return cues.flatMap((cue) => (cue.id === id ? [{ ...cue, end: at }, { ...cue, id: fresh, start: at }] : [cue]));
}
