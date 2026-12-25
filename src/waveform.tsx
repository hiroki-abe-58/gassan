import { useId, useMemo, type CSSProperties, type ReactNode } from 'react';

import { percentOf, useControllable } from './internal/controllable';
import { clockOf, spokenTime } from './internal/media';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { RangePair } from './internal/range-pair';
import { useLabels } from './labels';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface WaveformProps extends DataAttributes {
  /** 波形の名前（読み上げ。「インタビューの音声」など）。 */
  label: string;
  /** 山の並び（0〜1。左から右）。readAudioPeaks で作るか、サーバーで作って渡す。空なら、平らな線を出す。 */
  peaks: readonly number[];
  /** 長さ（秒）。0 以下の間は、操作を出さない。 */
  duration: number;
  /** 再生位置（秒）。渡すと、位置の線を出して、そこまでを塗る。 */
  currentTime?: number;
  /** 再生位置を動かしたとき。渡すと、波形の全体が、再生位置のスライダーになる。 */
  onSeek?: (time: number) => void;
  /** 選んだ範囲（秒。[始め, 終わり]）。selection・defaultSelection・onSelectionChange のどれかを渡すと、範囲の摘みを出す。 */
  selection?: readonly [number, number];
  defaultSelection?: readonly [number, number];
  onSelectionChange?: (selection: [number, number]) => void;
  /** 再生位置と範囲の刻み（秒）。既定 0.1。 */
  step?: number;
  className?: string;
}

/** 山の高さの下限（無音でも、線が見えるように）。 */
const FLOOR = 0.02;
const fixed = (value: number): string => String(Math.round(value * 1000) / 1000);

/** 山を、上下に対称な棒の並びにする（1 本が幅 1 の升。高さは 0〜2、真ん中が 1）。 */
function barsPath(peaks: readonly number[]): string {
  return peaks
    .map((peak, index) => {
      const half = Math.min(1, Math.max(FLOOR, peak));
      return `M${fixed(index + 0.15)} ${fixed(1 - half)}h0.7v${fixed(half * 2)}h-0.7z`;
    })
    .join('');
}

/** 刻みの、小数の桁（0.1 なら 1）。時間の表記に使う。 */
const digitsOf = (step: number): number => (Number.isInteger(step) ? 0 : Math.min(3, (String(step).split('.')[1] ?? '').length));

/**
 * 波形。U-69。
 *
 * 音声の山を棒で描き、その上に、再生位置と範囲を重ねる。操作は、どれもネイティブの range（見えない。線と摘みの見た目は
 * 別に描く）なので、押す・引く・指・矢印・Home / End と、読み上げ（slider）を、ブラウザに任せられる。
 * 再生位置は波形の全体で受け、範囲の 2 つの摘みは、その上に置く（摘みだけが押せる）。
 * 時間の向きは、文の向きに従わない（右から左の言語でも、左が始め）。
 */
export function Waveform({ label, peaks, duration, currentTime, onSeek, selection, defaultSelection, onSelectionChange, step = 0.1, className, ...rest }: WaveformProps): ReactNode {
  const labels = useLabels();
  const shapeId = useId();
  const length = Math.max(0, duration);
  const selectable = selection !== undefined || defaultSelection !== undefined || onSelectionChange !== undefined;
  const [range, setRange] = useControllable<readonly [number, number]>(selection, defaultSelection ?? [0, length], (next) => onSelectionChange?.([next[0], next[1]]));
  const path = useMemo(() => barsPath(peaks), [peaks]);
  const count = Math.max(1, peaks.length);
  const digits = digitsOf(step);
  const withHours = length >= 3600;
  const clamp = (time: number): number => Math.min(length, Math.max(0, time));
  const low = clamp(range[0]);
  const high = Math.max(low, clamp(range[1]));
  const at = currentTime === undefined ? undefined : clamp(currentTime);
  const operable = length > 0;
  const seekable = operable && onSeek !== undefined;
  const ranged = operable && selectable;
  const style = {
    ...(at === undefined ? {} : { '--g-wave-at': `${String(percentOf(at, 0, length))}%` }),
    ...(ranged ? { '--g-wave-start': `${String(percentOf(low, 0, length))}%`, '--g-wave-end': `${String(percentOf(high, 0, length))}%` } : {}),
  } as CSSProperties;
  const view = { viewBox: `0 0 ${String(count)} 2`, preserveAspectRatio: 'none', 'aria-hidden': true, focusable: false } as const;

  return (
    <div {...domPassthrough(rest, 'Waveform')} className={cx('g-waveform', className)} role={seekable || ranged ? 'group' : 'img'} aria-label={label} dir="ltr" data-range={selectable ? '' : undefined}>
      <div className="g-waveform-stage" style={style} data-empty={peaks.length === 0 ? '' : undefined}>
        <svg className="g-waveform-peaks" {...view}>
          <path id={shapeId} d={path} />
        </svg>
        {at === undefined ? null : (
          <>
            {/* 再生した所までを、同じ形で塗り直す（形は 1 つだけ持つ） */}
            <svg className="g-waveform-peaks g-waveform-played" {...view}>
              <use href={`#${shapeId}`} />
            </svg>
            <span className="g-waveform-playhead" aria-hidden="true" />
          </>
        )}
        {ranged ? <span className="g-waveform-region" aria-hidden="true" /> : null}
        {seekable ? (
          <input
            type="range"
            className="g-waveform-seek"
            min={0}
            max={length}
            step={step}
            value={at ?? 0}
            aria-label={labels.mediaSeek}
            aria-valuetext={labels.mediaPosition(spokenTime(labels, at ?? 0, digits), spokenTime(labels, length, digits))}
            onChange={(event) => onSeek(event.target.valueAsNumber)}
          />
        ) : null}
        {ranged ? (
          <div className="g-waveform-selection">
            <RangePair
              min={0}
              max={length}
              step={step}
              low={low}
              high={high}
              onChange={setRange}
              names={[labels.waveformStart, labels.waveformEnd]}
              valueText={(value) => spokenTime(labels, value, digits)}
            />
          </div>
        ) : null}
      </div>
      {ranged ? (
        // 摘みが時間を読み上げるので、目に見せるだけ
        <p className="g-waveform-times" aria-hidden="true">
          {clockOf(low, withHours, digits)} – {clockOf(high, withHours, digits)}
        </p>
      ) : null}
    </div>
  );
}
