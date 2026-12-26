/**
 * 階層のセレクト（I-47）の計算。DOM を使わない。
 */
import type { CascaderOption } from '../cascader';

/** 下の階層を持たない選択肢か（選べるのは、これだけ）。 */
export function cascadeIsLeaf(option: CascaderOption): boolean {
  return !option.children || option.children.length === 0;
}

/** 根から path をたどった選択肢の並び。途中で見つからなければ、そこまで。 */
export function cascadeTrail(options: readonly CascaderOption[], path: readonly string[]): CascaderOption[] {
  const trail: CascaderOption[] = [];
  let level = options;
  for (const value of path) {
    const found = level.find((option) => option.value === value);
    if (!found) break;
    trail.push(found);
    level = found.children ?? [];
  }
  return trail;
}

/** path をたどって見せる列。初めの列は根。たどった選択肢が下の階層を持てば、その列が続く。 */
export function cascadeColumns(options: readonly CascaderOption[], path: readonly string[]): (readonly CascaderOption[])[] {
  return [options, ...cascadeTrail(options, path).flatMap((option) => (cascadeIsLeaf(option) ? [] : [option.children ?? []]))];
}

/**
 * 開いたときに指す所。選んでいる末端までたどれれば、そこ。たどれなければ（未選択・選択肢が変わった）、根の初めの使える選択肢。
 * 選択肢が無ければ、空。
 */
export function cascadeStart(options: readonly CascaderOption[], selected: readonly string[]): string[] {
  const trail = cascadeTrail(options, selected);
  const last = trail[trail.length - 1];
  if (last && trail.length === selected.length && cascadeIsLeaf(last)) return [...selected];
  const first = options.find((option) => !option.disabled);
  return first ? [first.value] : [];
}
