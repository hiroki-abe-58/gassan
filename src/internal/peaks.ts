/** 山の高さの下限（無音でも、線が見えるように）。 */
const FLOOR = 0.02;
const fixed = (value: number): string => String(Math.round(value * 1000) / 1000);

/** 山を、上下に対称な棒の並びにする（1 本が幅 1 の升。高さは 0〜2、真ん中が 1）。 */
export function barsPath(peaks: readonly number[]): string {
  return peaks
    .map((peak, index) => {
      // 数でない山（無音を 0 / 0 で均したものなど）は、無音と同じに描く。path に NaN が入ると、そこから先が描かれない
      const half = Number.isNaN(peak) ? FLOOR : Math.min(1, Math.max(FLOOR, peak));
      return `M${fixed(index + 0.15)} ${fixed(1 - half)}h0.7v${fixed(half * 2)}h-0.7z`;
    })
    .join('');
}

/** 切り出した山の控え（全体の山ごと、範囲ごと）。全体の山が捨てられれば、控えも消える。 */
const SLICES = /* @__PURE__ */ new WeakMap<readonly number[], Map<string, readonly number[]>>();

/**
 * 全体の山ごとに持つ控えの数。端を引くたびに別の範囲が残り、全体の山が生きている間は消えないので、直近のものだけにする。
 * 同じ素材を使うクリップがこれより多いと、描くたびに切り出し直す（同じ配列を返せなくなるだけで、中身は同じ）。
 */
const KEPT = 64;

/**
 * 全体の山（長さ total 秒）から、from 秒から length 秒ぶんを切り出す。範囲の外は切り捨てる。
 * 山の並びと範囲が同じなら、同じ配列を返す（描くたびに切り出しても、受け取る側の描き直しを増やさない）。
 * 控えは、全体の山ごとに、最後に使った順で KEPT 件まで。
 */
export function slicePeaks(peaks: readonly number[], total: number, from: number, length: number): readonly number[] {
  if (total <= 0) return [];
  const first = Math.min(peaks.length, Math.max(0, Math.round((from / total) * peaks.length)));
  const last = Math.min(peaks.length, Math.max(first, Math.round(((from + length) / total) * peaks.length)));
  const key = `${String(first)}:${String(last)}`;
  const slices = SLICES.get(peaks) ?? new Map<string, readonly number[]>();
  SLICES.set(peaks, slices);
  const slice = slices.get(key) ?? peaks.slice(first, last);
  // 使った順に並べ直して、いちばん古いものから捨てる（Map は、足した順に並ぶ）
  slices.delete(key);
  slices.set(key, slice);
  const oldest = slices.size > KEPT ? slices.keys().next().value : undefined;
  if (oldest !== undefined) slices.delete(oldest);
  return slice;
}
