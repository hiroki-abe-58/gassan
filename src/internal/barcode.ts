/**
 * 1 次元のバーコード（U-81）の符号器。EAN-13（JAN の 13 桁）・EAN-8（JAN の 8 桁）・Code 128。
 * 棒の並び（true が棒、false がすき間。いちばん細い棒の幅を 1 とする）を返す。まわりの余白は含めない。
 */

export type BarcodeFormat = 'code128' | 'ean13' | 'ean8';

export interface BarcodeData {
  /** 棒の並び。true が棒（黒）、false がすき間。 */
  bars: boolean[];
  /** 下に出す字。EAN は、検査の数字を含む全部の桁。 */
  text: string;
}

const bits = (pattern: string): boolean[] => [...pattern].map((bit) => bit === '1');

/* ---- EAN ------------------------------------------------------------------------------------- */

/** 左側の数字の模様（L。奇数パリティ）。右側（R）は白黒を反転したもの、G は R を左右に返したもの。 */
const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
/** EAN-13 の先頭の数字が決める、左側 6 桁の模様の組（L か G）。 */
const EAN_PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const EAN_GUARD = '101';
const EAN_CENTER = '01010';

const eanR = (digit: number): string => [...(EAN_L[digit] ?? '')].map((bit) => (bit === '1' ? '0' : '1')).join('');
const eanG = (digit: number): string => [...eanR(digit)].reverse().join('');

/** 検査の数字。右端（検査の数字の左隣）から、3・1・3・1… を掛けて足し、10 の倍数にする数。 */
const eanCheck = (body: readonly number[]): number => (10 - (body.reduce((sum, digit, index) => sum + digit * ((body.length - index) % 2 === 1 ? 3 : 1), 0) % 10)) % 10;

/** 数字の並び（検査の数字つき）。検査の数字を省いた値には足し、付いている値は確かめる（違えば null）。 */
function eanDigits(value: string, length: 8 | 13): number[] | null {
  if (!/^\d+$/.test(value) || (value.length !== length && value.length !== length - 1)) return null;
  const digits = [...value].map(Number);
  const body = digits.slice(0, length - 1);
  const check = eanCheck(body);
  return digits.length === length && digits[length - 1] !== check ? null : [...body, check];
}

function ean(value: string, length: 8 | 13): BarcodeData | null {
  const digits = eanDigits(value, length);
  if (!digits) return null;
  // EAN-13 は、先頭の数字を棒にせず、左側 6 桁の模様の組で表す。EAN-8 は、左側 4 桁がすべて L
  const first = length === 13 ? (digits[0] ?? 0) : 0;
  const rest = length === 13 ? digits.slice(1) : digits;
  const half = rest.length / 2;
  const parity = EAN_PARITY[first] ?? '';
  const left = rest.slice(0, half).map((digit, index) => (length === 13 && parity[index] === 'G' ? eanG(digit) : (EAN_L[digit] ?? '')));
  const right = rest.slice(half).map(eanR);
  return { bars: bits(EAN_GUARD + left.join('') + EAN_CENTER + right.join('') + EAN_GUARD), text: digits.join('') };
}

/* ---- Code 128 -------------------------------------------------------------------------------- */

/**
 * Code 128 の模様。値 0〜105 と、終わりの模様（106）。棒・すき間・棒・すき間・棒・すき間の幅（終わりだけ、棒が 1 本多い）。
 * どの模様も幅の合計は 11（終わりは 13）。
 */
const CODE128 = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];
const CODE_C = 99;
const CODE_B = 100;
const START_B = 104;
const START_C = 105;
const STOP = 106;

const isDigit = (char: string | undefined): boolean => char !== undefined && char >= '0' && char <= '9';

/**
 * 値を、Code 128 の記号の並び（始まりの記号つき。検査と終わりは含めない）にする。
 * 字は組 B（ASCII の 32〜126）、数字の並びは組 C（2 桁で 1 つの記号）で入れて、短くする。
 * 組 C へ移るのは、先頭か末尾の 4 桁以上・途中の 6 桁以上（移るのに記号を 1 つ使うので、それより短いと得にならない）。
 * 制御文字と ASCII の外の字は入らない（null）。
 */
export function code128Values(value: string): number[] | null {
  if (!/^[\x20-\x7e]+$/.test(value)) return null;
  const values: number[] = [];
  let set: 'B' | 'C' | null = null;
  let index = 0;
  while (index < value.length) {
    let run = 0;
    while (isDigit(value[index + run])) run += 1;
    const atStart = index === 0;
    const toEnd = index + run === value.length;
    const worth = run >= (atStart || toEnd ? 4 : 6) || (atStart && toEnd && run === 2);
    if (worth && (run % 2 === 0 || atStart)) {
      // 奇数桁のときは、先頭なら最後の 1 桁を、それ以外なら最初の 1 桁（下の分岐）を、組 B で入れる
      values.push(set === null ? START_C : CODE_C);
      set = 'C';
      for (const end = index + run - (run % 2); index < end; index += 2) values.push(Number(value.slice(index, index + 2)));
    } else {
      if (set !== 'B') values.push(set === null ? START_B : CODE_B);
      set = 'B';
      values.push(value.charCodeAt(index) - 32);
      index += 1;
    }
  }
  return values;
}

function code128(value: string): BarcodeData | null {
  const values = code128Values(value);
  if (!values) return null;
  // 検査の記号: 始まりの記号の値と、各記号の値に位置（1 から）を掛けたものを足して、103 で割った余り
  const check = values.reduce((sum, each, position) => sum + each * Math.max(1, position), 0) % 103;
  const bars: boolean[] = [];
  for (const each of [...values, check, STOP]) {
    [...(CODE128[each] ?? '')].forEach((width, position) => {
      for (let count = Number(width); count > 0; count -= 1) bars.push(position % 2 === 0);
    });
  }
  return { bars, text: value };
}

/* ---- 入口 ------------------------------------------------------------------------------------ */

/** 棒の並びと、下に出す字。値がその種類のバーコードにできなければ null。 */
export function barcodeData(value: string, format: BarcodeFormat): BarcodeData | null {
  if (format === 'ean13') return ean(value, 13);
  if (format === 'ean8') return ean(value, 8);
  return code128(value);
}

/**
 * バーコードの棒の並び（true が棒、false がすき間。いちばん細い棒の幅が 1）。まわりの余白は含めない。
 * 値がその種類のバーコードにできなければ null（EAN は数字だけで、桁数と検査の数字が合うこと。Code 128 は ASCII の 32〜126）。
 */
export function barcodeBars(value: string, format: BarcodeFormat = 'code128'): boolean[] | null {
  return barcodeData(value, format)?.bars ?? null;
}

/** まわりの余白（いちばん細い棒の幅の何倍か）。[左, 右]。EAN-13 は、左に先頭の数字を置くので広い。 */
export const BARCODE_QUIET: Record<BarcodeFormat, readonly [number, number]> = { code128: [10, 10], ean13: [11, 7], ean8: [7, 7] };

/** 棒の並びを、path の d にする（棒ごとに、左上が (x + 始まり, top) で高さ height の四角）。 */
export function barcodePath(bars: readonly boolean[], x: number, top: number, height: (start: number) => number): string {
  let d = '';
  for (let start = 0; start < bars.length; start += 1) {
    if (!bars[start]) continue;
    let end = start;
    while (bars[end + 1]) end += 1;
    d += `M${String(x + start)} ${String(top)}h${String(end - start + 1)}v${String(height(start))}h-${String(end - start + 1)}z`;
    start = end;
  }
  return d;
}
