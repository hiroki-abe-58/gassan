import type { CSSProperties, ReactNode } from 'react';

import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';

/** メーターの下の端（dB）。これより小さい音は、空のまま。 */
const FLOOR = -60;

export interface LevelMeterProps extends DataAttributes {
  /** メーターの名前（読み上げ。「レベル」「マイクの入力」など）。 */
  label: string;
  /** いまの音の大きさ（山の振れ。0〜1。1 以上は音割れ）。2 つ渡すと、左右の 2 本を描く。 */
  level: number | readonly [number, number];
  /** 向き。既定は横（始めの側から伸びる）。'vertical' は下から伸びる。 */
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

/** 振れを dB に。音が無い（0 以下・数でない）ときは、下の端。 */
const decibels = (level: number): number => (level > 0 ? Math.max(FLOOR, 20 * Math.log10(level)) : FLOOR);

/** 棒の長さ（0〜1）。dB に対してまっすぐ。 */
const share = (level: number): number => Math.round(Math.min(1, (decibels(level) - FLOOR) / -FLOOR) * 1e4) / 1e4;

function bar(level: number): ReactNode {
  return <span className="g-level-bar" data-over={level >= 1 ? '' : undefined} style={{ '--g-level': share(level) } as CSSProperties} />;
}

/**
 * レベルメーター。U-72。
 *
 * いまの音の大きさを、棒の長さで見せる。目盛りは dB（-60〜0）で、振れ（0〜1）を渡すと部品が直す。
 * 役割は meter で、値は左右の大きいほう。1 以上（0 dB を越えた）は「音割れ」と読み、棒の色を替える（棒は端まで届いている）。
 * 部品は音を測らない。振れは利用側が渡す（Web Audio の AnalyserNode など）。動きは付けない（値が来たときに、そのまま描く）。
 */
export function LevelMeter({ label, level, orientation = 'horizontal', className, ...rest }: LevelMeterProps): ReactNode {
  const labels = useLabels();
  const [first, second] = typeof level === 'number' ? [level] : level;
  // 数でない振れは、音が無いものとして比べる（Math.max は、片方が NaN だと NaN を返し、もう片方の大きさが読まれなくなる）
  const peak = second === undefined ? first : Math.max(Number.isNaN(first) ? 0 : first, Number.isNaN(second) ? 0 : second);
  const over = peak >= 1;
  const now = Math.round(Math.min(0, decibels(peak))) + 0;
  return (
    <div
      {...domPassthrough(rest, 'LevelMeter')}
      className={className ? `g-level ${className}` : 'g-level'}
      role="meter"
      aria-label={label}
      aria-valuemin={FLOOR}
      aria-valuemax={0}
      aria-valuenow={now}
      aria-valuetext={over ? labels.levelOver : `${String(now)} dB`}
      data-orientation={orientation}
      data-over={over ? '' : undefined}
    >
      {bar(first)}
      {second === undefined ? null : bar(second)}
    </div>
  );
}
