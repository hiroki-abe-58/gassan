/**
 * 振り分けの一覧（U-85）の計算。DOM を使わない。
 */

interface Item {
  value: string;
  disabled?: boolean;
}

/**
 * moving の項目を、選んだ側へ足す（add）か、選んだ側から外したときの、選んだ値の並び。
 * 並びは items の順（動かした順ではない）。使えない項目と、すでにその側にある項目は動かさない。
 * items に無い値は、そのまま残す（一覧の外で選ばれた値を、勝手に消さない）。
 */
export function transferMove(items: readonly Item[], value: readonly string[], moving: readonly string[], add: boolean): string[] {
  const movable = new Set(items.filter((item) => !item.disabled && moving.includes(item.value) && value.includes(item.value) !== add).map((item) => item.value));
  if (!add) return value.filter((entry) => !movable.has(entry));
  const known = new Set(items.map((item) => item.value));
  return [...items.filter((item) => value.includes(item.value) || movable.has(item.value)).map((item) => item.value), ...value.filter((entry) => !known.has(entry))];
}
