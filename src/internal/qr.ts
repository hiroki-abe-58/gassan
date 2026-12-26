/**
 * QR コード（モデル 2）を作る。依存なし。仕様は ISO/IEC 18004。
 *
 * 文字列は UTF-8 のバイト列にして、8 ビットバイトのモードで入れる（数字・英数字・漢字のモードは使わない。
 * 読み取る側が得る文字列は同じで、数字だけの長い値のときに、型番が 1〜2 段大きくなるだけ）。
 * 型番（1〜40）は、入るいちばん小さいものを選ぶ。マスクは、仕様の減点の規則で、減点のいちばん少ないものを選ぶ。
 */

import { warnOnce } from './dom';

/** 誤り訂正の強さ。直せる割合は、L が約 7%、M が約 15%、Q が約 25%、H が約 30%。 */
export type QrLevel = 'L' | 'M' | 'Q' | 'H';

const LEVELS: readonly QrLevel[] = ['L', 'M', 'Q', 'H'];
/** 形式の情報に書く、誤り訂正の段の番号（L・M・Q・H の順）。 */
const LEVEL_BITS = [1, 0, 3, 2];

/** 1 つのブロックの、誤り訂正の符号語の数（段ごと、型番 1〜40）。仕様の表 9。 */
const ECC_PER_BLOCK = [
  [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
];
/** 誤り訂正のブロックの数（段ごと、型番 1〜40）。仕様の表 9。 */
const BLOCKS = [
  [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
];

/** マスクの 8 つの式（当たったセルの明暗を反転する）。x は列、y は行。 */
const MASKS: readonly ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

const at = (list: ArrayLike<number>, index: number): number => list[index] ?? 0;

/** 型番ごとの、符号語を置けるセルの数（位置を合わせる模様・形式と型番の情報を除く）。 */
function rawModules(version: number): number {
  let count = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2;
    count -= (25 * align - 10) * align - 55;
    if (version >= 7) count -= 36;
  }
  return count;
}

const totalCodewords = (version: number): number => Math.floor(rawModules(version) / 8);
const dataCodewords = (version: number, level: number): number =>
  totalCodewords(version) - at(ECC_PER_BLOCK[level] ?? [], version - 1) * at(BLOCKS[level] ?? [], version - 1);

/** GF(2^8)（原始多項式 x^8 + x^4 + x^3 + x^2 + 1）の掛け算。 */
function multiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i -= 1) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

/** リード・ソロモン符号の生成多項式（次数 degree。最高次の係数の 1 は省く）。 */
function generator(degree: number): number[] {
  const result: number[] = Array.from({ length: degree }, (_, index) => (index === degree - 1 ? 1 : 0));
  let root = 1;
  for (let i = 0; i < degree; i += 1) {
    for (let j = 0; j < degree; j += 1) result[j] = multiply(at(result, j), root) ^ at(result, j + 1);
    root = multiply(root, 2);
  }
  return result;
}

/** data を生成多項式で割った余り（誤り訂正の符号語）。 */
function remainder(data: readonly number[], divisor: readonly number[]): number[] {
  const result = divisor.map(() => 0);
  for (const byte of data) {
    const factor = byte ^ at(result, 0);
    result.shift();
    result.push(0);
    divisor.forEach((coefficient, index) => {
      result[index] = at(result, index) ^ multiply(coefficient, factor);
    });
  }
  return result;
}

/** 文字列を、型番 version の符号語の並び（データと誤り訂正を、ブロックをまたいで交互に並べたもの）にする。 */
function codewordsOf(bytes: Uint8Array, version: number, level: number): number[] {
  const bits: number[] = [];
  const push = (value: number, length: number): void => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };
  // モード（8 ビットバイト）→ バイト数（型番 9 までは 8 ビット、10 からは 16 ビット）→ 中身
  push(4, 4);
  push(bytes.length, version < 10 ? 8 : 16);
  for (const byte of bytes) push(byte, 8);
  // 終端（入るぶんだけ、4 ビットまで）→ バイトの境目まで 0 → 決まった 2 つのバイトを交互に、いっぱいまで
  const capacity = dataCodewords(version, level) * 8;
  push(0, Math.min(4, capacity - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xfd) push(pad, 8);
  const data = Array.from({ length: capacity / 8 }, (_, index) => bits.slice(index * 8, index * 8 + 8).reduce((byte, bit) => (byte << 1) | bit, 0));

  // ブロックに分ける（後ろのブロックは、データが 1 つ多い）。ブロックごとに、誤り訂正の符号語を付ける
  const blocks = at(BLOCKS[level] ?? [], version - 1);
  const eccLength = at(ECC_PER_BLOCK[level] ?? [], version - 1);
  const shortLength = Math.floor(totalCodewords(version) / blocks) - eccLength;
  const shortBlocks = blocks - (totalCodewords(version) % blocks);
  const divisor = generator(eccLength);
  const parts: { data: number[]; ecc: number[] }[] = [];
  for (let block = 0, from = 0; block < blocks; block += 1) {
    const part = data.slice(from, from + shortLength + (block < shortBlocks ? 0 : 1));
    from += part.length;
    parts.push({ data: part, ecc: remainder(part, divisor) });
  }
  // 1 つ目の符号語を全部のブロックから、2 つ目を全部のブロックから…の順に並べる
  const codewords: number[] = [];
  for (let index = 0; index <= shortLength; index += 1) {
    for (const part of parts) if (index < part.data.length) codewords.push(at(part.data, index));
  }
  for (let index = 0; index < eccLength; index += 1) {
    for (const part of parts) codewords.push(at(part.ecc, index));
  }
  return codewords;
}

/** 位置を合わせる小さい模様の、中心の座標（行と列で同じ）。 */
function alignmentCenters(version: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const centers = [6];
  for (let index = count - 2; index >= 0; index -= 1) centers.push(version * 4 + 10 - index * step);
  return centers;
}

/** 減点（仕様の 4 つの規則）。少ないほど、読み取りやすい。 */
function penalty(dark: Uint8Array, size: number): number {
  const cell = (x: number, y: number): number => at(dark, y * size + x);
  let total = 0;
  // 規則 1（同じ色が 5 つ以上続く）と規則 3（切り出しの模様に似た 1:1:3:1:1 と、その片側の 4 つの明）。行と列を、同じ手順でなめる
  for (let turn = 0; turn < 2; turn += 1) {
    for (let a = 0; a < size; a += 1) {
      let run = 0;
      let last = -1;
      let window = 0;
      for (let b = 0; b < size; b += 1) {
        const color = turn === 0 ? cell(b, a) : cell(a, b);
        run = color === last ? run + 1 : 1;
        last = color;
        if (run === 5) total += 3;
        else if (run > 5) total += 1;
        window = ((window << 1) | color) & 0x7ff;
        if (b >= 10 && (window === 0x5d0 || window === 0x05d)) total += 40;
      }
    }
  }
  // 規則 2（同じ色の 2 × 2）
  let count = 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const color = cell(x, y);
      count += color;
      if (x + 1 < size && y + 1 < size && color === cell(x + 1, y) && color === cell(x, y + 1) && color === cell(x + 1, y + 1)) total += 3;
    }
  }
  // 規則 4（暗の割合が、半分から 5% 離れるごと）
  return total + Math.floor(Math.abs(count * 20 - size * size * 10) / (size * size)) * 10;
}

/**
 * 文字列を QR コードにする。暗いセルが true の、行の並びを返す（余白は含まない。一辺は 21〜177）。
 * 長すぎて入らないときは null（L で 2,953 バイト、M で 2,331、Q で 1,663、H で 1,273 バイトまで）。
 */
export function qrMatrix(value: string, level: QrLevel = 'M'): boolean[][] | null {
  const bytes = new TextEncoder().encode(value);
  // 型の外の段（小文字・null）は、表に無い。そのまま進むとブロックの数が 0 になって、終わらなくなる
  const known = LEVELS.indexOf(level);
  if (known === -1) warnOnce('QrCode:level', `QrCode: level は 'L'・'M'・'Q'・'H' のどれかです（受け取った値: ${String(level)}）。'M' として描きます。`);
  const levelIndex = known === -1 ? LEVELS.indexOf('M') : known;
  let version = 1;
  while (version <= 40 && 4 + (version < 10 ? 8 : 16) + bytes.length * 8 > dataCodewords(version, levelIndex) * 8) version += 1;
  if (version > 40) return null;

  const size = version * 4 + 17;
  const dark = new Uint8Array(size * size);
  /** 決まった模様のセル（データを置かない。マスクも掛けない）。 */
  const fixed = new Uint8Array(size * size);
  const put = (x: number, y: number, on: boolean | number): void => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    dark[y * size + x] = on ? 1 : 0;
    fixed[y * size + x] = 1;
  };
  const square = (centerX: number, centerY: number, reach: number, on: (ring: number) => boolean): void => {
    for (let dy = -reach; dy <= reach; dy += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) put(centerX + dx, centerY + dy, on(Math.max(Math.abs(dx), Math.abs(dy))));
    }
  };

  // 刻みの線（6 行目と 6 列目。1 つおきに暗）
  for (let index = 0; index < size; index += 1) {
    put(6, index, index % 2 === 0);
    put(index, 6, index % 2 === 0);
  }
  // 切り出しの模様（3 つの角。外の 1 周は、分ける余白）
  for (const [x, y] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ] as const) {
    square(x, y, 4, (ring) => ring !== 2 && ring !== 4);
  }
  // 位置を合わせる模様（切り出しの模様と重なる 3 つの角には置かない）
  const centers = alignmentCenters(version);
  centers.forEach((y, row) => {
    centers.forEach((x, column) => {
      const last = centers.length - 1;
      if ((row === 0 && column === 0) || (row === 0 && column === last) || (row === last && column === 0)) return;
      square(x, y, 2, (ring) => ring !== 1);
    });
  });
  // 形式の情報（誤り訂正の段とマスクの番号。15 ビットを 2 か所に書く）
  const format = (mask: number): void => {
    const data = (at(LEVEL_BITS, levelIndex) << 3) | mask;
    let rest = data;
    for (let i = 0; i < 10; i += 1) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
    const bits = ((data << 10) | rest) ^ 0x5412;
    const bit = (index: number): number => (bits >>> index) & 1;
    for (let i = 0; i <= 5; i += 1) put(8, i, bit(i));
    put(8, 7, bit(6));
    put(8, 8, bit(7));
    put(7, 8, bit(8));
    for (let i = 9; i < 15; i += 1) put(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i += 1) put(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i += 1) put(8, size - 15 + i, bit(i));
    // いつも暗いセル
    put(8, size - 8, 1);
  };
  format(0);
  // 型番の情報（型番 7 から。18 ビットを 2 か所に書く）
  if (version >= 7) {
    let rest = version;
    for (let i = 0; i < 12; i += 1) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const bits = (version << 12) | rest;
    for (let i = 0; i < 18; i += 1) {
      const far = size - 11 + (i % 3);
      const near = Math.floor(i / 3);
      put(far, near, (bits >>> i) & 1);
      put(near, far, (bits >>> i) & 1);
    }
  }

  // 符号語を、右下から 2 列ずつ、上下に折り返しながら置く（刻みの線の列は飛ばす）
  const codewords = codewordsOf(bytes, version, levelIndex);
  let placed = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vertical = 0; vertical < size; vertical += 1) {
      for (let side = 0; side < 2; side += 1) {
        const x = right - side;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vertical : vertical;
        if (at(fixed, y * size + x) === 1 || placed >= codewords.length * 8) continue;
        dark[y * size + x] = (at(codewords, placed >>> 3) >>> (7 - (placed & 7))) & 1;
        placed += 1;
      }
    }
  }

  // マスクを 8 つとも試して、減点のいちばん少ないものにする（マスクは、もう 1 回掛けると外れる）
  const flip = (mask: number): void => {
    const hit = MASKS[mask];
    if (!hit) return;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (at(fixed, y * size + x) === 0 && hit(x, y)) dark[y * size + x] = at(dark, y * size + x) ^ 1;
      }
    }
  };
  let best = 0;
  let least = Infinity;
  for (let mask = 0; mask < 8; mask += 1) {
    flip(mask);
    format(mask);
    const score = penalty(dark, size);
    if (score < least) {
      least = score;
      best = mask;
    }
    flip(mask);
  }
  flip(best);
  format(best);

  return Array.from({ length: size }, (_, y) => Array.from({ length: size }, (__, x) => at(dark, y * size + x) === 1));
}

/** 余白（静かな領域）の幅。仕様で、4 セル。 */
export const QR_QUIET = 4;

/** 暗いセルを、横に続くぶんをまとめた四角の道のりにする（余白のぶん、ずらす）。 */
export function qrPath(matrix: readonly (readonly boolean[])[]): string {
  let path = '';
  matrix.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (!row[x]) continue;
      let end = x;
      while (row[end + 1]) end += 1;
      const width = String(end - x + 1);
      path += `M${String(x + QR_QUIET)} ${String(y + QR_QUIET)}h${width}v1h-${width}z`;
      x = end;
    }
  });
  return path;
}
