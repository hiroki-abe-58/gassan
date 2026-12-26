/*
 * タイムライン（U-70）の、置き場所と目盛りの計算。DOM に触らない。
 */

/** トラックの上の、ひと続きの範囲（秒）。 */
export interface Span {
  start: number;
  duration: number;
}

/** 比べるときの遊び（0.1 を足し重ねた誤差で、隣と「重なった」ことにしない）。 */
const SLACK = 1e-6;

/** 値を刻みに合わせる（足し重ねた小数の誤差を残さない）。 */
export const snapTo = (value: number, step: number): number => Math.round(Math.round(value / step) * step * 1e6) / 1e6;

/**
 * ほかのクリップと重ならない、wanted にいちばん近い始まり。置ける所が無ければ null。
 * direction を渡すと、その向きの側（1 なら wanted より後ろ、-1 なら前）だけで探す。キーで動かして隣に当たったら、隣を飛び越える。
 */
export function placeSpan(others: readonly Span[], duration: number, wanted: number, total: number, direction: -1 | 0 | 1 = 0): number | null {
  const sorted = [...others].sort((a, b) => a.start - b.start);
  let best: number | null = null;
  let from = 0;
  // 隙間ごとに、いちばん近い置き場所を出す（最後の隙間は、終わりまで）
  for (let index = 0; index <= sorted.length; index += 1) {
    const next = sorted[index];
    const last = (next ? next.start : total) - duration;
    if (last >= from - SLACK) {
      const at = Math.min(Math.max(wanted, from), Math.max(from, last));
      const allowed = direction === 0 || (direction > 0 ? at >= wanted - SLACK : at <= wanted + SLACK);
      if (allowed && (best === null || Math.abs(at - wanted) < Math.abs(best - wanted))) best = at;
    }
    if (next) from = Math.max(from, next.start + next.duration);
  }
  return best;
}

/** 端を引ける範囲。始めは前のクリップの終わりまで、終わりは次のクリップの始めまで。 */
export function trimBounds(others: readonly Span[], span: Span, total: number): { min: number; max: number } {
  const end = span.start + span.duration;
  let min = 0;
  let max = total;
  for (const other of others) {
    const otherEnd = other.start + other.duration;
    if (otherEnd <= span.start + SLACK) min = Math.max(min, otherEnd);
    if (other.start >= end - SLACK) max = Math.min(max, other.start);
  }
  return { min, max };
}

/** 目盛りの間（秒）の候補。 */
const TICKS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];
/** 目盛りの数字の間に空ける幅（px）。 */
const TICK_GAP = 72;
/** 目盛りの数字の数の上限（長い素材を大きく拡大しても、DOM を増やしすぎない）。 */
const TICK_LIMIT = 400;

/** 数字を書く目盛りの間（秒）。数字が重ならず、数が上限を越えない、いちばん細かい間。 */
export function tickStep(zoom: number, total: number): number {
  const fits = (step: number): boolean => step * zoom >= TICK_GAP && total / step <= TICK_LIMIT;
  return TICKS.find(fits) ?? Math.max(3600, Math.ceil(total / TICK_LIMIT / 3600) * 3600);
}
