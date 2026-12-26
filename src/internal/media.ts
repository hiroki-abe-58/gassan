import { useEffect, useState, type RefObject } from 'react';

import type { GassanLabels } from '../labels';

/** 動画・音声の要素から読んだ状態。プレーヤー（U-46 / U-47）の操作の部品が、これだけを見て描く。 */
export interface MediaState {
  paused: boolean;
  /** 続きのデータを待って止まっている。 */
  waiting: boolean;
  /** 読めなかった（壊れている・形式を再生できない・届かない）。 */
  failed: boolean;
  /** いまの位置（秒）。 */
  time: number;
  /** 長さ（秒）。分かるまでと、終わりの無い配信は 0。 */
  duration: number;
  /** いまの位置から続けて読めている所の終わり（秒）。 */
  buffered: number;
  /** 0〜1。 */
  volume: number;
  muted: boolean;
  rate: number;
}

const INITIAL: MediaState = { paused: true, waiting: false, failed: false, time: 0, duration: 0, buffered: 0, volume: 1, muted: false, rate: 1 };

/** 要素が状態を変えたことを知らせる合図。どれが来ても、要素から全部を読み直す。 */
const EVENTS = ['play', 'playing', 'pause', 'waiting', 'canplay', 'ended', 'timeupdate', 'durationchange', 'loadedmetadata', 'progress', 'seeking', 'seeked', 'volumechange', 'ratechange', 'emptied', 'loadstart'];

/** 置いた直後の読み（合図ではないので、名前を自分で付ける）。 */
const MOUNT = 'mount';

/** 「待っている」を終わらせる合図（続きが届いた・止めた・終わった・読み直した・読めなかった）。 */
const ENDS_WAITING = ['playing', 'canplay', 'pause', 'ended', 'emptied', 'error'];

/** いまの位置を含む、読めている範囲の終わり。 */
function bufferedEnd(media: HTMLMediaElement): number {
  const { buffered, currentTime } = media;
  for (let index = 0; index < buffered.length; index += 1) {
    if (buffered.start(index) <= currentTime && currentTime <= buffered.end(index)) return buffered.end(index);
  }
  return 0;
}

function read(media: HTMLMediaElement, previous: MediaState, type: string): MediaState {
  // source を並べたときの失敗は、要素の error ではなく networkState（3 は、使える source が無い）に出る。
  // 置いた直後の 3 は、失敗と決めない（Chrome は、src を書いてから次のタスクまで、資源を選んでいる途中も 3 にする）
  const failed = type !== 'emptied' && (media.error != null || (media.networkState === 3 && type !== MOUNT));
  const waiting = type === 'waiting' || (previous.waiting && !ENDS_WAITING.includes(type));
  return {
    paused: media.paused,
    waiting: waiting && !failed,
    failed,
    time: media.currentTime,
    duration: Number.isFinite(media.duration) ? media.duration : 0,
    buffered: bufferedEnd(media),
    volume: media.volume,
    muted: media.muted,
    rate: media.playbackRate,
  };
}

const same = (a: MediaState, b: MediaState): boolean => (Object.keys(a) as (keyof MediaState)[]).every((key) => a[key] === b[key]);

/**
 * 動画・音声の要素の状態を、合図のたびに要素から読み直して持つ。
 * 正は要素の側にある（状態を二重に持って、再生の位置や音量がずれることを避ける）。
 * 操作は要素を直に呼び（play()・currentTime）、その結果は要素の合図で戻ってくる。
 */
export function useMediaState(ref: RefObject<HTMLMediaElement | null>): MediaState {
  const [state, setState] = useState(INITIAL);
  useEffect(() => {
    const media = ref.current;
    if (!media) return undefined;
    const update = (type: string): void => {
      setState((previous) => {
        const next = read(media, previous, type);
        return same(previous, next) ? previous : next;
      });
    };
    const sync = (event: Event): void => update(event.type);
    update(MOUNT);
    // 置いた直後の 3 が、資源を選んでいる途中なのか、置く前に失敗していた（サーバーで描いた要素）のかは、1 タスク後に読めば分かる
    const settle = media.networkState === 3 ? setTimeout(() => update(''), 0) : undefined;
    for (const type of EVENTS) media.addEventListener(type, sync);
    // source の読み込みの失敗は親へ上がってこないので、下りの段で受ける
    media.addEventListener('error', sync, true);
    return () => {
      clearTimeout(settle);
      for (const type of EVENTS) media.removeEventListener(type, sync);
      media.removeEventListener('error', sync, true);
    };
  }, [ref]);
  return state;
}

/** 刻みの、小数の桁（0.1 なら 1。3 桁まで）。時間の表記に使う。 */
export const digitsOf = (step: number): number => (Number.isInteger(step) ? 0 : Math.min(3, (String(step).split('.')[1] ?? '').length));

/** 秒を、小数 digits 桁の刻みの数に直す（0.1 を足し重ねた 12.299999 を、123 にする）。 */
const unitsOf = (seconds: number, digits: number): number => Math.max(0, Math.floor(seconds * 10 ** digits + 1e-6));

/** 秒を「分:秒」（withHours なら「時:分:秒」）にする。目に見える時間の表記。digits を渡すと、秒に小数を付ける（「1:23.4」）。 */
export function clockOf(seconds: number, withHours: boolean, digits = 0): string {
  const scale = 10 ** digits;
  const units = unitsOf(seconds, digits);
  const whole = Math.floor(units / scale);
  const tail = `:${String(whole % 60).padStart(2, '0')}${digits > 0 ? `.${String(units % scale).padStart(digits, '0')}` : ''}`;
  if (!withHours) return `${String(Math.floor(whole / 60))}${tail}`;
  return `${String(Math.floor(whole / 3600))}:${String(Math.floor(whole / 60) % 60).padStart(2, '0')}${tail}`;
}

/**
 * 時間の表記を秒に直す。「83.4」「1:23.4」「0:01:23.4」と、小数点がコンマの形（SRT の「00:01:23,400」）を受ける。
 * 分と秒は 60 未満。読めなければ null。
 */
export function parseClock(text: string): number | null {
  const match = /^(?:(?:(\d+):)?(\d+):)?(\d+(?:[.,]\d+)?)$/.exec(text.trim());
  if (!match) return null;
  const [, hours, minutes, seconds = ''] = match;
  const tail = Number(seconds.replace(',', '.'));
  if (minutes !== undefined && (tail >= 60 || (hours !== undefined && Number(minutes) >= 60))) return null;
  return Number(hours ?? 0) * 3600 + Number(minutes ?? 0) * 60 + tail;
}

/** 読み上げる時間（「1 分 23 秒」）。digits を渡すと、秒に小数を付ける（「1 分 23.4 秒」）。 */
export function spokenTime(labels: Pick<GassanLabels, 'mediaTime'>, seconds: number, digits = 0): string {
  const scale = 10 ** digits;
  const units = unitsOf(seconds, digits);
  const whole = Math.floor(units / scale);
  return labels.mediaTime(Math.floor(whole / 3600), Math.floor(whole / 60) % 60, (units % (60 * scale)) / scale);
}
