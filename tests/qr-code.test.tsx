/**
 * QR コード（U-78）と、符号器（qrMatrix）。
 *
 * 「本物の読み取り機で読めるか」は、ヘッドレス Chrome の BarcodeDetector で確かめる（型番 1〜40 × 誤り訂正 4 段）。
 * ここでは、仕様から言えること（型番の選び方・決まった模様・形式と型番の情報の検査・リード・ソロモン符号の検査・
 * 読み戻した中身）を、符号器とは別の書き方の読み手で確かめる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { QrCode, qrMatrix, type QrLevel } from '../src';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

type Matrix = boolean[][];
const matrixOf = (value: string, level?: QrLevel): Matrix => {
  const matrix = qrMatrix(value, level);
  if (!matrix) throw new Error('値が入らない');
  return matrix;
};
const cellOf =
  (matrix: Matrix) =>
  (x: number, y: number): number =>
    matrix[y]?.[x] ? 1 : 0;
const text = (matrix: Matrix): string[] => matrix.map((row) => row.map((cell) => (cell ? '#' : '.')).join(''));

/** value が、生成多項式 generator（次数 degree）で割り切れるか（BCH 符号の検査）。 */
const divisible = (value: number, generator: number, bits: number, degree: number): boolean => {
  let rest = value;
  for (let i = bits - 1; i >= degree; i -= 1) if ((rest >>> i) & 1) rest ^= generator << (i - degree);
  return rest === 0;
};

/** 形式の情報（2 か所）を読む。マスクの模様（0x5412）を外した 15 ビット。 */
function formatOf(matrix: Matrix): { first: number; second: number } {
  const size = matrix.length;
  const cell = cellOf(matrix);
  const pack = (bit: (index: number) => number): number => Array.from({ length: 15 }, (_, index) => bit(index) << index).reduce((sum, bit) => sum | bit, 0) ^ 0x5412;
  return {
    first: pack((i) => (i <= 5 ? cell(8, i) : i === 6 ? cell(8, 7) : i === 7 ? cell(8, 8) : i === 8 ? cell(7, 8) : cell(14 - i, 8))),
    second: pack((i) => (i < 8 ? cell(size - 1 - i, 8) : cell(8, size - 15 + i))),
  };
}

// GF(2^8) の掛け算を、指数と対数の表で（符号器は、表を使わずに 1 ビットずつ掛けている）
const EXP: number[] = [];
const LOG: number[] = [];
for (let i = 0, value = 1; i < 255; i += 1) {
  EXP[i] = value;
  LOG[value] = i;
  value = value & 0x80 ? ((value << 1) ^ 0x11d) & 0xff : value << 1;
}
const times = (a: number, b: number): number => (a === 0 || b === 0 ? 0 : (EXP[((LOG[a] ?? 0) + (LOG[b] ?? 0)) % 255] ?? 0));

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

interface Shape {
  /** 位置を合わせる模様の中心（仕様の付属書 E）。 */
  centers: number[];
  /** 誤り訂正のブロックの数と、1 ブロックの誤り訂正の符号語の数（仕様の表 9）。 */
  blocks: number;
  ecc: number;
}

/** QR コードを読み戻す。ブロックごとのシンドロームが全部 0 かと、中身の文字列・埋めたバイトを返す。 */
function read(matrix: Matrix, { centers, blocks, ecc }: Shape): { clean: boolean; value: string; padding: number[] } {
  const size = matrix.length;
  const version = (size - 17) / 4;
  const cell = cellOf(matrix);
  const last = centers.length - 1;
  const fixed = (x: number, y: number): boolean =>
    (x < 9 && y < 9) ||
    (x >= size - 8 && y < 9) ||
    (x < 9 && y >= size - 8) ||
    x === 6 ||
    y === 6 ||
    (version >= 7 && ((x < 6 && y >= size - 11) || (y < 6 && x >= size - 11))) ||
    centers.some((cy, row) =>
      centers.some((cx, column) => {
        const corner = (row === 0 && column === 0) || (row === 0 && column === last) || (row === last && column === 0);
        return !corner && Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 2;
      }),
    );
  const mask = MASKS[(formatOf(matrix).first >>> 10) & 7] ?? (() => false);

  // 右下から 2 列ずつ、上下に折り返しながら読む
  const bits: number[] = [];
  // 列の組（右から 0 番目、1 番目…）。偶数番目は下から上へ、奇数番目は上から下へ。刻みの線の列（6）は飛ばす
  for (let pair = 0, right = size - 1; right >= 1; pair += 1, right -= 2) {
    if (right === 6) right = 5;
    const upward = pair % 2 === 0;
    for (let step = 0; step < size; step += 1) {
      const y = upward ? size - 1 - step : step;
      for (const x of [right, right - 1]) if (!fixed(x, y)) bits.push(cell(x, y) ^ (mask(x, y) ? 1 : 0));
    }
  }
  const total = Math.floor(bits.length / 8);
  const codewords = Array.from({ length: total }, (_, index) => bits.slice(index * 8, index * 8 + 8).reduce((byte, bit) => (byte << 1) | bit, 0));

  // 交互に並んだ符号語を、ブロックに戻す（後ろのブロックは、データが 1 つ多い）
  const shortData = Math.floor(total / blocks) - ecc;
  const longBlocks = total % blocks;
  const parts = Array.from({ length: blocks }, () => ({ data: [] as number[], ecc: [] as number[] }));
  let at = 0;
  for (let index = 0; index <= shortData; index += 1) {
    parts.forEach((part, block) => {
      if (index < shortData || block >= blocks - longBlocks) part.data.push(codewords[at++] ?? 0);
    });
  }
  for (let index = 0; index < ecc; index += 1) parts.forEach((part) => part.ecc.push(codewords[at++] ?? 0));

  // シンドローム（符号語の多項式に α^i を入れた値）が全部 0 なら、誤りが無い
  const clean = parts.every((part) =>
    Array.from({ length: ecc }, (_, power) => [...part.data, ...part.ecc].reduce((sum, codeword) => times(sum, EXP[power] ?? 0) ^ codeword, 0)).every((syndrome) => syndrome === 0),
  );

  const stream = parts.flatMap((part) => part.data).flatMap((byte) => Array.from({ length: 8 }, (_, index) => (byte >>> (7 - index)) & 1));
  const take = (length: number): number => stream.splice(0, length).reduce((sum, bit) => (sum << 1) | bit, 0);
  if (take(4) !== 4) throw new Error('8 ビットバイトのモードではない');
  const length = take(version < 10 ? 8 : 16);
  const bytes = Uint8Array.from({ length }, () => take(8));
  // 終端（4 ビットまで）と、バイトの境目までの 0 を捨てる
  take(Math.min(4, stream.length));
  take(stream.length % 8);
  return { clean, value: new TextDecoder().decode(bytes), padding: Array.from({ length: stream.length / 8 }, () => take(8)) };
}

const FINDER = ['#######', '#.....#', '#.###.#', '#.###.#', '#.###.#', '#.....#', '#######'];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('qrMatrix（U-78）', () => {
  it('U-78 qrMatrix は、入るいちばん小さい型番を選ぶ（文字数の欄は、型番 10 から 16 ビット）', () => {
    // 型番 1 の M は 14 バイトまで。型番 9 は 180、型番 10 は 213 バイトまで
    expect(matrixOf('', 'M')).toHaveLength(21);
    expect(matrixOf('a'.repeat(14), 'M')).toHaveLength(21);
    expect(matrixOf('a'.repeat(15), 'M')).toHaveLength(25);
    expect(matrixOf('a'.repeat(180), 'M')).toHaveLength(17 + 4 * 9);
    expect(matrixOf('a'.repeat(181), 'M')).toHaveLength(17 + 4 * 10);
    expect(matrixOf('a'.repeat(213), 'M')).toHaveLength(17 + 4 * 10);
    expect(matrixOf('a'.repeat(214), 'M')).toHaveLength(17 + 4 * 11);
    // 段を省くと M。強い段ほど、同じ値でも大きくなる。どの行も、一辺と同じ長さ
    expect(text(matrixOf('a'.repeat(15)))).toEqual(text(matrixOf('a'.repeat(15), 'M')));
    expect((['L', 'M', 'Q', 'H'] as const).map((level) => matrixOf('a'.repeat(30), level).length)).toEqual([25, 29, 29, 33]);
    expect(matrixOf('a'.repeat(30), 'H').every((row) => row.length === 33)).toBe(true);
    // バイト数は、UTF-8 で数える（「あ」は 3 バイト。5 文字で 15 バイト）
    expect(matrixOf('あ'.repeat(4), 'M')).toHaveLength(21);
    expect(matrixOf('あ'.repeat(5), 'M')).toHaveLength(25);
  });

  it('U-78 qrMatrix は、長すぎて入らなければ null を返す（L で 2,953、M で 2,331、Q で 1,663、H で 1,273 バイトまで）', () => {
    for (const [level, most] of [
      ['L', 2953],
      ['M', 2331],
      ['Q', 1663],
      ['H', 1273],
    ] as const) {
      expect(matrixOf('a'.repeat(most), level)).toHaveLength(177);
      expect(qrMatrix('a'.repeat(most + 1), level)).toBeNull();
    }
  });

  it('U-78 切り出しの模様・刻みの線・いつも暗いセル・位置を合わせる模様を、決まった所に描く', () => {
    for (const matrix of [matrixOf('gassan'), matrixOf('a'.repeat(60), 'H')]) {
      const size = matrix.length;
      const rows = text(matrix);
      const cut = (x: number, y: number, side: number): string[] => rows.slice(y, y + side).map((row) => row.slice(x, x + side));
      // 3 つの角の切り出しの模様と、その外の 1 周の余白
      expect(cut(0, 0, 7)).toEqual(FINDER);
      expect(cut(size - 7, 0, 7)).toEqual(FINDER);
      expect(cut(0, size - 7, 7)).toEqual(FINDER);
      expect(rows[7]?.slice(0, 8)).toBe('........');
      expect(rows[7]?.slice(size - 8)).toBe('........');
      expect(rows[size - 8]?.slice(0, 8)).toBe('........');
      expect(rows.slice(0, 8).map((row) => row[7])).toEqual(Array.from({ length: 8 }, () => '.'));
      // 刻みの線（切り出しの模様の間。1 つおきに暗）
      for (let index = 8; index < size - 8; index += 1) {
        expect(rows[6]?.[index]).toBe(index % 2 === 0 ? '#' : '.');
        expect(rows[index]?.[6]).toBe(index % 2 === 0 ? '#' : '.');
      }
      // いつも暗いセル
      expect(rows[size - 8]?.[8]).toBe('#');
    }
    // 型番 1 には、位置を合わせる模様が無い。型番 7（45 セル）は、中心が 6・22・38 の組み合わせで、3 つの角を除く 6 つ
    const seven = text(matrixOf('a'.repeat(60), 'H'));
    expect(seven).toHaveLength(45);
    const ALIGN = ['#####', '#...#', '#.#.#', '#...#', '#####'];
    for (const [x, y] of [
      [22, 6],
      [6, 22],
      [22, 22],
      [38, 22],
      [22, 38],
      [38, 38],
    ] as const) {
      expect(seven.slice(y - 2, y + 3).map((row) => row.slice(x - 2, x + 3))).toEqual(ALIGN);
    }
  });

  it('U-78 形式の情報は、2 か所に同じ 15 ビットを書き、誤りの検査に通り、誤り訂正の段が渡した値になる', () => {
    // 段の番号は、L が 1、M が 0、Q が 3、H が 2
    for (const [level, bits] of [
      ['L', 1],
      ['M', 0],
      ['Q', 3],
      ['H', 2],
    ] as const) {
      for (const value of ['gassan', 'https://example.com/tickets/42', 'あ'.repeat(120)]) {
        const { first, second } = formatOf(matrixOf(value, level));
        expect(first).toBe(second);
        expect(divisible(first, 0x537, 15, 10)).toBe(true);
        expect(first >>> 13).toBe(bits);
      }
    }
  });

  it('U-78 型番 7 からは、型番の情報を 2 か所に書く（誤りの検査に通る）', () => {
    for (const [length, version] of [
      [60, 7],
      [200, 15],
      [1273, 40],
    ] as const) {
      const matrix = matrixOf('a'.repeat(length), 'H');
      const size = matrix.length;
      expect(size).toBe(17 + 4 * version);
      const cell = cellOf(matrix);
      const pack = (bit: (index: number) => number): number => Array.from({ length: 18 }, (_, index) => bit(index) * 2 ** index).reduce((sum, part) => sum + part, 0);
      const topRight = pack((i) => cell(size - 11 + (i % 3), Math.floor(i / 3)));
      const bottomLeft = pack((i) => cell(Math.floor(i / 3), size - 11 + (i % 3)));
      expect(topRight).toBe(bottomLeft);
      expect(topRight >>> 12).toBe(version);
      expect(divisible(topRight, 0x1f25, 18, 12)).toBe(true);
    }
  });

  it('U-78 符号語は、ブロックごとにリード・ソロモン符号として正しく、読み戻すと元の文字列になる', () => {
    // 型番 1 の M（1 ブロック）。6 バイトなので、残りは、決まった 2 つのバイトを交互に埋める
    const small = read(matrixOf('gassan', 'M'), { centers: [], blocks: 1, ecc: 10 });
    expect(small).toEqual({ clean: true, value: 'gassan', padding: [0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11] });
    // いっぱいまで詰めると、終端も、埋めるバイトも無い
    expect(read(matrixOf('a'.repeat(14), 'M'), { centers: [], blocks: 1, ecc: 10 })).toEqual({ clean: true, value: 'a'.repeat(14), padding: [] });
    // 型番 5 の Q（15 + 15 + 16 + 16 のデータの 4 ブロック）
    const totp = 'otpauth://totp/Atlas:aoi?secret=JBSWY3DPEHPK3PXP&issuer=A';
    expect(matrixOf(totp, 'Q')).toHaveLength(37);
    expect(read(matrixOf(totp, 'Q'), { centers: [6, 30], blocks: 4, ecc: 18 })).toMatchObject({ clean: true, value: totp });
    // 型番 7 の H（13 × 4 + 14 の 5 ブロック。型番の情報がある）
    const japanese = '月山は、依存の無い UI ライブラリです。QR も。';
    expect(matrixOf(japanese, 'H')).toHaveLength(45);
    expect(read(matrixOf(japanese, 'H'), { centers: [6, 22, 38], blocks: 5, ecc: 26 })).toMatchObject({ clean: true, value: japanese });
    // 型番 10 の L（68 + 68 + 69 + 69 の 4 ブロック。文字数の欄が 16 ビット）
    const long = Array.from({ length: 260 }, (_, index) => String.fromCharCode(33 + ((index * 37) % 94))).join('');
    expect(matrixOf(long, 'L')).toHaveLength(57);
    expect(read(matrixOf(long, 'L'), { centers: [6, 28, 50], blocks: 4, ecc: 18 })).toMatchObject({ clean: true, value: long });
  });

  it('U-78 マスクを選ぶので、偏った中身でも、暗いセルと明るいセルが半々に近くなる', () => {
    for (const value of ['a'.repeat(100), '\u0000'.repeat(100), '\u00ff'.repeat(50), '0'.repeat(300)]) {
      const matrix = matrixOf(value, 'M');
      const dark = matrix.flat().filter(Boolean).length / matrix.length ** 2;
      expect(dark).toBeGreaterThan(0.4);
      expect(dark).toBeLessThan(0.6);
    }
  });

  it('U-78 同じ値からは、いつも同じ絵になる（基準の 1 枚。実機の読み取り機で読めたもの）', () => {
    expect(text(matrixOf('gassan', 'M'))).toEqual([
      '#######..###..#######',
      '#.....#..###..#.....#',
      '#.###.#.#####.#.###.#',
      '#.###.#.#.....#.###.#',
      '#.###.#.#..##.#.###.#',
      '#.....#.#.#.#.#.....#',
      '#######.#.#.#.#######',
      '........#..##........',
      '#.#####..##.#.#####..',
      '..##.#.##...#..#..#.#',
      '#..##.###.##.#..####.',
      '####...#.#.....######',
      '##..####...#.#..##.#.',
      '........########..#.#',
      '#######..##.#.##.#.#.',
      '#.....#.###########.#',
      '#.###.#.###.#...##.#.',
      '#.###.#.##..#..##.#..',
      '#.###.#.#.##.#...#...',
      '#.....#...#......##..',
      '#######.##.#.#.#...#.',
    ]);
  });
});

describe('QrCode（U-78）', () => {
  it('U-78 QrCode は、名前のある 1 枚の絵で、4 セルの余白を含む viewBox と、白の地・黒のセルを持つ', () => {
    render(<QrCode value="gassan" label="月山のサイトの QR コード" />);
    const svg = screen.getByRole('img', { name: '月山のサイトの QR コード' });
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(svg).toHaveClass('g-qr');
    // 21 セル + 両側の余白 4 セルずつ
    expect(svg).toHaveAttribute('viewBox', '0 0 29 29');
    expect(svg).toHaveAttribute('shape-rendering', 'crispEdges');
    const [plate, cells] = [...svg.querySelectorAll('path')];
    expect(svg.querySelectorAll('path')).toHaveLength(2);
    expect(plate).toHaveAttribute('fill', '#fff');
    expect(plate).toHaveAttribute('d', 'M0 0h29v29h-29z');
    expect(cells).toHaveAttribute('fill', '#000');
    // 1 行目は、切り出しの模様の 7 セル・3 セル・7 セル（余白のぶん、4 ずらす）
    expect(cells?.getAttribute('d')).toMatch(/^M4 4h7v1h-7zM13 4h3v1h-3zM18 4h7v1h-7zM4 5h1v1h-1z/);
    // 横に続く暗いセルを 1 つの四角にまとめるので、四角の面積の合計が、暗いセルの数になる
    const area = [...(cells?.getAttribute('d') ?? '').matchAll(/h(\d+)v1/g)].reduce((sum, match) => sum + Number(match[1]), 0);
    expect(area).toBe(matrixOf('gassan').flat().filter(Boolean).length);
    expect(svg.querySelector('title')).not.toBeInTheDocument();
  });

  it('U-78 大きさは size で決め（既定 200px）、器が狭ければ縮む。配色がダークでも、強制カラーでも、塗り替えない', () => {
    const { rerender } = render(<QrCode value="gassan" label="QR コード" />);
    expect(screen.getByRole('img').style.getPropertyValue('--g-qr-size')).toBe('200px');
    rerender(<QrCode value="gassan" label="QR コード" size={120} />);
    expect(screen.getByRole('img').style.getPropertyValue('--g-qr-size')).toBe('120px');
    const rule = /\.g-qr \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(rule).toMatch(/inline-size: var\(--g-qr-size, 200px\);/);
    expect(rule).toMatch(/max-inline-size: 100%;/);
    expect(rule).toMatch(/aspect-ratio: 1;/);
    expect(rule).toMatch(/forced-color-adjust: none;/);
    // 色は絵が持つ（CSS の変数で塗らない）
    expect(css.match(/\.g-qr\b[^{]*\{[^}]*\}/g)).toHaveLength(1);
    expect(rule).not.toMatch(/var\(--g-(fg|surface|bg|accent)/);
  });

  it('U-78 size が正の数でなければ（0・負・数でない）、既定の 200px にする', () => {
    const { rerender } = render(<QrCode value="gassan" label="QR コード" size={Number.NaN} />);
    const shown = (): string => screen.getByRole('img').style.getPropertyValue('--g-qr-size');
    expect(shown()).toBe('200px');
    rerender(<QrCode value="gassan" label="QR コード" size={-10} />);
    expect(shown()).toBe('200px');
    rerender(<QrCode value="gassan" label="QR コード" size={0} />);
    expect(shown()).toBe('200px');
    rerender(<QrCode value="gassan" label="QR コード" size={Number.POSITIVE_INFINITY} />);
    expect(shown()).toBe('200px');
  });

  it('U-78 値や誤り訂正の段が変わると、絵が変わる。段を強くすると、同じ値でもセルが増える', () => {
    const { rerender } = render(<QrCode value="https://example.com/a" label="QR コード" />);
    const d = (): string => screen.getByRole('img').querySelectorAll('path')[1]?.getAttribute('d') ?? '';
    const before = d();
    expect(screen.getByRole('img')).toHaveAttribute('viewBox', '0 0 33 33');
    rerender(<QrCode value="https://example.com/b" label="QR コード" />);
    expect(d()).not.toBe(before);
    expect(screen.getByRole('img')).toHaveAttribute('viewBox', '0 0 33 33');
    rerender(<QrCode value="https://example.com/b" label="QR コード" level="H" />);
    expect(screen.getByRole('img')).toHaveAttribute('viewBox', '0 0 37 37');
    rerender(<QrCode value="https://example.com/b" label="乗車券" level="H" />);
    expect(screen.getByRole('img', { name: '乗車券' })).toBeInTheDocument();
  });

  it('U-78 長すぎる値では、何も描かず、開発時に 1 回だけ警告する', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container, rerender } = render(<QrCode value={'a'.repeat(2954)} level="L" label="QR コード" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<QrCode value={'a'.repeat(3000)} level="L" label="QR コード" />);
    expect(container).toBeEmptyDOMElement();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('QrCode');
    // 入る値に戻せば、描く
    rerender(<QrCode value={'a'.repeat(2953)} level="L" label="QR コード" />);
    expect(screen.getByRole('img')).toHaveAttribute('viewBox', '0 0 185 185');
  });

  it('U-78 誤り訂正の段が L・M・Q・H のどれでもなければ、M として描く（固まらない）。開発時に 1 回だけ警告する', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    // 型の外の値（設定や JSON から来た小文字・null）。符号器を直に呼んでも、同じ
    const expected = text(matrixOf('gassan', 'M'));
    expect(text(qrMatrix('gassan', 'm' as QrLevel) ?? [])).toEqual(expected);
    expect(text(qrMatrix('gassan', null as unknown as QrLevel) ?? [])).toEqual(expected);
    const { rerender } = render(<QrCode value="https://example.com/b" label="QR コード" level={'x' as QrLevel} />);
    expect(screen.getByRole('img')).toHaveAttribute('viewBox', '0 0 33 33');
    const d = screen.getByRole('img').querySelectorAll('path')[1]?.getAttribute('d');
    rerender(<QrCode value="https://example.com/b" label="QR コード" level="M" />);
    expect(screen.getByRole('img').querySelectorAll('path')[1]?.getAttribute('d')).toBe(d);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('level');
  });

  it('U-78 data-* と className を渡せる', () => {
    render(<QrCode value="gassan" label="QR コード" className="ticket" data-testid="qr" />);
    const svg = screen.getByTestId('qr');
    expect(svg).toHaveClass('g-qr', 'ticket');
    expect(svg).toHaveAttribute('role', 'img');
  });
});
