import { useState } from 'react';

/** 「元に戻す」「やり直す」の印。使う部品の束にだけ載せる（共有の表 ICONS には入れない）。 */
export const UNDO_ICON = 'M7 4.5 3.5 8 7 11.5M3.5 8h8a4.25 4.25 0 0 1 0 8.5H8';
export const REDO_ICON = 'M13 4.5 16.5 8 13 11.5M16.5 8h-8a4.25 4.25 0 0 0 0 8.5H12';

interface Stacks<T> {
  past: readonly T[];
  future: readonly T[];
  /** 直前に積んだ変更の種類。戻す・やり直すと消える。 */
  tag: string | undefined;
}

export interface UndoHistory<T> {
  canUndo: boolean;
  canRedo: boolean;
  /**
   * 変える前の値を積む（やり直す先は消える）。tag を渡すと、同じ tag で続けて積んだ分は 1 つにまとめる
   * （同じつまみを引いている間の値を、1 回で戻す）。
   */
  record: (previous: T, tag?: string) => void;
  /** 1 つ戻した先の値を返す（無ければ undefined）。current は、やり直すために取っておく。 */
  undo: (current: T) => T | undefined;
  /** 1 つやり直した先の値を返す（無ければ undefined）。 */
  redo: (current: T) => T | undefined;
}

/** 値の履歴。値そのものは持たない（持ち主が、変える前の値を record に渡す）。 */
export function useUndoHistory<T extends object>(): UndoHistory<T> {
  const [stacks, setStacks] = useState<Stacks<T>>({ past: [], future: [], tag: undefined });
  const step = (from: 'past' | 'future', current: T): T | undefined => {
    const target = stacks[from].at(-1);
    if (target === undefined) return undefined;
    const rest = stacks[from].slice(0, -1);
    setStacks(from === 'past' ? { past: rest, future: [...stacks.future, current], tag: undefined } : { past: [...stacks.past, current], future: rest, tag: undefined });
    return target;
  };
  return {
    canUndo: stacks.past.length > 0,
    canRedo: stacks.future.length > 0,
    record: (previous, tag) => setStacks((now) => (tag !== undefined && tag === now.tag ? { ...now, future: [] } : { past: [...now.past, previous], future: [], tag })),
    undo: (current) => step('past', current),
    redo: (current) => step('future', current),
  };
}
