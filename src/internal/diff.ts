/**
 * 文字列の差分。U-79。
 *
 * 行の並びを Myers の方法（O(ND)。違いの数 D が小さいほど速い）で比べ、消した行と足した行が組になる所は、
 * 行の中も語の単位で比べる。依存なし。
 */

/** 行の中の、変わった所と変わらない所。 */
export interface DiffSpan {
  text: string;
  changed: boolean;
}

export interface DiffLine {
  /** same は変わらない行、removed は変更前にだけある行、added は変更後にだけある行。 */
  type: 'same' | 'added' | 'removed';
  text: string;
  /** 変更前の行番号（1 から）。足した行には無い。 */
  before?: number;
  /** 変更後の行番号（1 から）。消した行には無い。 */
  after?: number;
  /** 行の中の違い（消した行と足した行が組になり、十分に似ているときだけ）。つなぐと text になる。 */
  spans?: DiffSpan[];
}

type Op = 'same' | 'removed' | 'added';

/** これより違いが多いときは、細かく比べない（間を、全部消して全部足したものとして返す）。 */
const MAX_EDITS = 2000;

/** 組にした行の、同じ語の割合がこれより小さいときは、行の中を塗らない（別の文が入っただけ）。 */
const SIMILAR = 0.3;

/**
 * 行の中を比べるときの上限。行の組ごとに比べるので、全部の行が書き換わった大きな差分では、組の数だけ時間がかかる
 * （上限が無いと、1,000 字の行 300 組で 5.7 秒かかった）。1 組の違いは INLINE_EDITS 語まで、1 回の差分で行の中を比べるのは
 * 合わせて INLINE_TOKENS 語まで。超えたぶんは、行ごと変わったものとして見せる。
 */
const INLINE_EDITS = 200;
const INLINE_TOKENS = 200_000;

/** a を b に変える操作の並び（同じ・消す・足す）。変わった所は、消すものを先に、足すものを後にまとめる。 */
function operations(a: readonly string[], b: readonly string[], limit = MAX_EDITS): Op[] {
  // 共通の頭と尻を先に外す（違いは、たいてい一部だけ）
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head += 1;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail += 1;
  const n = a.length - head - tail;
  const m = b.length - head - tail;
  const same = (count: number): Op[] => Array.from({ length: count }, () => 'same');
  return [...same(head), ...grouped(middle(a, b, head, n, m, limit)), ...same(tail)];
}

/** 変わった所ごとに、消すものを先に、足すものを後に並べ直す。 */
function grouped(ops: readonly Op[]): Op[] {
  const result: Op[] = [];
  let removed = 0;
  let added = 0;
  const flush = (): void => {
    for (let i = 0; i < removed; i += 1) result.push('removed');
    for (let i = 0; i < added; i += 1) result.push('added');
    removed = 0;
    added = 0;
  };
  for (const op of ops) {
    if (op === 'removed') removed += 1;
    else if (op === 'added') added += 1;
    else {
      flush();
      result.push('same');
    }
  }
  flush();
  return result;
}

/** 頭と尻を外した残り（a の head から n 個、b の head から m 個）の操作。 */
function middle(a: readonly string[], b: readonly string[], head: number, n: number, m: number, limit: number): Op[] {
  const fallback = (): Op[] => [...Array.from({ length: n }, (): Op => 'removed'), ...Array.from({ length: m }, (): Op => 'added')];
  if (n === 0 || m === 0) return fallback();
  const max = Math.min(n + m, limit);
  const offset = max + 1;
  // v[k + offset] は、対角線 k（x - y）でいちばん遠くまで進んだ x
  const v = new Int32Array(2 * max + 3);
  const at = (list: Int32Array, index: number): number => list[index] ?? 0;
  // 歩数 d を始める前の v のうち、その歩で読む範囲（k = -d-1 〜 d+1）
  const trace: Int32Array[] = [];
  for (let d = 0; d <= max; d += 1) {
    trace.push(v.slice(offset - d - 1, offset + d + 2));
    for (let k = -d; k <= d; k += 2) {
      const down = k === -d || (k !== d && at(v, offset + k - 1) < at(v, offset + k + 1));
      let x = down ? at(v, offset + k + 1) : at(v, offset + k - 1) + 1;
      let y = x - k;
      while (x < n && y < m && a[head + x] === b[head + y]) {
        x += 1;
        y += 1;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) return backtrack(trace, n, m);
    }
  }
  return fallback();
}

/** 覚えておいた v をさかのぼって、操作の並びにする。 */
function backtrack(trace: readonly Int32Array[], n: number, m: number): Op[] {
  const ops: Op[] = [];
  let x = n;
  let y = m;
  for (let d = trace.length - 1; d > 0; d -= 1) {
    const before = trace[d];
    const at = (k: number): number => before?.[k + d + 1] ?? 0;
    const k = x - y;
    const down = k === -d || (k !== d && at(k - 1) < at(k + 1));
    const previousK = down ? k + 1 : k - 1;
    const previousX = at(previousK);
    const previousY = previousX - previousK;
    while (x > previousX && y > previousY) {
      ops.push('same');
      x -= 1;
      y -= 1;
    }
    ops.push(down ? 'added' : 'removed');
    if (down) y -= 1;
    else x -= 1;
  }
  while (x > 0 && y > 0) {
    ops.push('same');
    x -= 1;
    y -= 1;
  }
  return ops.reverse();
}

/** 文字列を行に分ける。末尾の改行は、行を増やさない（空の文字列は 0 行）。 */
function linesOf(text: string): string[] {
  if (text === '') return [];
  const lines = text.split(/\r\n|\r|\n/);
  if (lines[lines.length - 1] === '') lines.pop();
  return lines;
}

/**
 * 行を語に分ける。空白で区切る文字（ラテン・キリル・ギリシャ・ハングル）と数字は続きを 1 語に（桁区切りと小数点の付いた
 * 数字「1,200」「1.5」も 1 語）、空白は続きを 1 つに、ほか（漢字・かな・タイ文字・記号など）は 1 文字ずつ
 * （結合する記号は、前の字に付ける）。つなぐと元の行になる。
 */
const WORD =
  /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Hangul}\p{N}_][\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Hangul}\p{N}_\p{M}]*(?:[.,]\p{N}+)*|\s+|\P{M}\p{M}*|\p{M}+/gu;

/** 操作の並びから、片側の行の中の違いを作る（続きは 1 つにまとめる）。 */
function spansOf(tokens: readonly string[], ops: readonly Op[], side: 'removed' | 'added'): DiffSpan[] {
  const spans: DiffSpan[] = [];
  let index = 0;
  for (const op of ops) {
    if (op !== 'same' && op !== side) continue;
    const text = tokens[index] ?? '';
    index += 1;
    const last = spans[spans.length - 1];
    if (last && last.changed === (op !== 'same')) last.text += text;
    else spans.push({ text, changed: op !== 'same' });
  }
  return spans;
}

/** 組にした 2 行の中の違い。似ていないか、比べる語の残り（budget）を使い切っていれば null（行ごと変わったものとして見せる）。 */
function inline(before: string, after: string, budget: { left: number }): { before: DiffSpan[]; after: DiffSpan[] } | null {
  const a = before.match(WORD) ?? [];
  const b = after.match(WORD) ?? [];
  if (a.length + b.length > budget.left) return null;
  budget.left -= a.length + b.length;
  const ops = operations(a, b, INLINE_EDITS);
  const visible = (token: string | undefined): boolean => token !== undefined && token.trim() !== '';
  let index = 0;
  let kept = 0;
  for (const op of ops) {
    if (op === 'added') continue;
    if (op === 'same' && visible(a[index])) kept += 1;
    index += 1;
  }
  const most = Math.max(a.filter(visible).length, b.filter(visible).length);
  if (most === 0 || kept / most < SIMILAR) return null;
  return { before: spansOf(a, ops, 'removed'), after: spansOf(b, ops, 'added') };
}

/**
 * before を after に変えたときの、行ごとの差分。変わらない行・消した行・足した行を、読む順に返す
 * （変わった所は、消した行を先に、足した行を後に）。消した行と足した行が組になる所は、行の中の違い（spans）も付ける。
 */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = linesOf(before);
  const b = linesOf(after);
  const lines: DiffLine[] = [];
  let x = 0;
  let y = 0;
  for (const op of operations(a, b)) {
    if (op === 'same') {
      lines.push({ type: 'same', text: a[x] ?? '', before: x + 1, after: y + 1 });
      x += 1;
      y += 1;
    } else if (op === 'removed') {
      lines.push({ type: 'removed', text: a[x] ?? '', before: x + 1 });
      x += 1;
    } else {
      lines.push({ type: 'added', text: b[y] ?? '', after: y + 1 });
      y += 1;
    }
  }
  // 変わった所ごとに、消した行と足した行を上から組にして、行の中を比べる
  const budget = { left: INLINE_TOKENS };
  let i = 0;
  while (i < lines.length) {
    if (lines[i]?.type !== 'removed') {
      i += 1;
      continue;
    }
    let removedEnd = i;
    while (lines[removedEnd]?.type === 'removed') removedEnd += 1;
    let addedEnd = removedEnd;
    while (lines[addedEnd]?.type === 'added') addedEnd += 1;
    for (let pair = 0; pair < Math.min(removedEnd - i, addedEnd - removedEnd); pair += 1) {
      const removed = lines[i + pair];
      const added = lines[removedEnd + pair];
      if (!removed || !added) continue;
      const spans = inline(removed.text, added.text, budget);
      if (!spans) continue;
      removed.spans = spans.before;
      added.spans = spans.after;
    }
    i = addedEnd;
  }
  return lines;
}
