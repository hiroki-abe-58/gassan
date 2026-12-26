/**
 * 投票（U-84）の計算。DOM を使わない。
 */

/** 票の数。負の数や、数でない値は 0 と数える。 */
export function pollCount(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** 票の合計。 */
export function pollTotal(votes: readonly number[]): number {
  return votes.reduce((sum, value) => sum + pollCount(value), 0);
}

/**
 * それぞれの選択肢の割合（0〜1）。分母は、投票した人の数（voters）。省くと、票の合計。
 * いくつでも選べる投票では、票の合計が人の数より多くなるので、人の数を渡す（割合の合計は 1 を超える）。
 */
export function pollShares(votes: readonly number[], voters?: number): number[] {
  const base = voters === undefined ? pollTotal(votes) : pollCount(voters);
  return votes.map((value) => (base > 0 ? Math.min(1, pollCount(value) / base) : 0));
}
