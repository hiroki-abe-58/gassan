/**
 * 候補の一覧の中を、上下のキーで動く。セレクト・コンボボックス・コマンドパレットが共有する（I-02 / I-12 / U-27）。
 * 使えない候補は飛ばし、端で止まる（折り返さない）。
 */

interface Choice {
  disabled?: boolean;
}

/** 有効な候補を from から step 方向に探す。無ければ from のまま。 */
export function nextEnabled(options: readonly Choice[], from: number, step: number): number {
  // 一覧が減って from が外へ出ていても、端から探す（消えた位置に取り残さない）。先へ進む向きでも、残った最後から
  if (step > 0 && from >= options.length) return nextEnabled(options, options.length, -1);
  for (let i = Math.min(from, options.length) + step; i >= 0 && i < options.length; i += step) {
    if (!options[i]?.disabled) return i;
  }
  return from;
}

/** 端から見た最初の有効な候補。無ければ -1。 */
export function firstEnabled(options: readonly Choice[], fromEnd = false): number {
  const found = nextEnabled(options, fromEnd ? options.length : -1, fromEnd ? -1 : 1);
  return found < options.length ? found : -1;
}

/** 10 個先（端で止まる）。そこが使えなければその先、先に無ければ手前の使える候補へ（無ければ動かない）。 */
function page(options: readonly Choice[], active: number, step: number): number {
  const target = Math.max(0, Math.min(options.length - 1, active + step * 10));
  const ahead = nextEnabled(options, target - step, step);
  if (ahead !== target - step) return ahead;
  const back = nextEnabled(options, target, -step);
  return back === target ? active : back;
}

/** 一覧を開いている間の上下キー。動いた先の位置を返す。扱わないキーなら null。 */
export function navigate(key: string, options: readonly Choice[], active: number): number | null {
  switch (key) {
    case 'ArrowDown':
      return nextEnabled(options, active, 1);
    case 'ArrowUp':
      return active < 0 ? firstEnabled(options, true) : nextEnabled(options, active, -1);
    case 'Home':
      return firstEnabled(options);
    case 'End':
      return firstEnabled(options, true);
    case 'PageDown':
      return page(options, active, 1);
    case 'PageUp':
      return page(options, active, -1);
    default:
      return null;
  }
}
