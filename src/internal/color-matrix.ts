/**
 * 色の調整の計算（U-61〜U-63）。DOM に触らない。
 *
 * 調整は、どれも 1 画素ごとの一次式（色の行列）で表せるものだけにしてある。画面の見え方（SVG の feColorMatrix）と
 * 書き出し（画素の計算）が同じ行列を使うので、見えているものと、書き出されるものがずれない。
 */

/** 色の調整の値。どれも 0 が「変えない」。 */
export interface ImageAdjustments {
  /** 明るさ。-100〜100。 */
  brightness: number;
  /** コントラスト。-100〜100。 */
  contrast: number;
  /** 彩度。-100〜100（-100 でモノクロ）。 */
  saturation: number;
  /** 色温度。-100〜100（正で暖かく、負で冷たく）。 */
  warmth: number;
  /** 色かぶり。-100〜100（正でマゼンタ、負で緑）。 */
  tint: number;
  /** あせた感じ（黒を持ち上げる）。0〜100。 */
  fade: number;
  /** セピア。0〜100。 */
  sepia: number;
}

export type ImageAdjustmentKey = keyof ImageAdjustments;

export const NO_ADJUSTMENTS: ImageAdjustments = { brightness: 0, contrast: 0, saturation: 0, warmth: 0, tint: 0, fade: 0, sepia: 0 };

/** 調整の値の範囲。 */
export const ADJUSTMENT_RANGE: Record<ImageAdjustmentKey, readonly [number, number]> = {
  brightness: [-100, 100],
  contrast: [-100, 100],
  saturation: [-100, 100],
  warmth: [-100, 100],
  tint: [-100, 100],
  fade: [0, 100],
  sepia: [0, 100],
};

/** フィルター（調整の組に名前を付けたもの）。label を省けるのは、組み込みの id だけ。 */
export interface ImageFilter {
  id: string;
  label?: string;
  adjustments: Partial<ImageAdjustments>;
}

export type ImageFilterId = 'none' | 'vivid' | 'warm' | 'cool' | 'fade' | 'mono' | 'sepia';

/** 組み込みのフィルター。名前は文言の表（imageFilter）が持つ。 */
export const IMAGE_FILTERS: readonly (ImageFilter & { id: ImageFilterId })[] = [
  { id: 'none', adjustments: {} },
  { id: 'vivid', adjustments: { saturation: 35, contrast: 15 } },
  { id: 'warm', adjustments: { warmth: 45, saturation: 10 } },
  { id: 'cool', adjustments: { warmth: -45 } },
  { id: 'fade', adjustments: { fade: 70, saturation: -20 } },
  { id: 'mono', adjustments: { saturation: -100, contrast: 15 } },
  { id: 'sepia', adjustments: { sepia: 100, fade: 20 } },
];

/**
 * 色の行列。3 行 × 4 列を、行ごとに並べた 12 個（r' = m[0] r + m[1] g + m[2] b + m[3]。色は 0〜1）。
 * 透けは変えない。
 */
export type ColorMatrix = readonly number[];

const IDENTITY: ColorMatrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

/** a ∘ b（先に b、次に a を掛ける）。 */
function compose(a: ColorMatrix, b: ColorMatrix): ColorMatrix {
  const out: number[] = [];
  for (let row = 0; row < 3; row += 1) {
    const [x, y, z, offset] = [a[row * 4] ?? 0, a[row * 4 + 1] ?? 0, a[row * 4 + 2] ?? 0, a[row * 4 + 3] ?? 0];
    for (let column = 0; column < 4; column += 1) {
      out.push(x * (b[column] ?? 0) + y * (b[4 + column] ?? 0) + z * (b[8 + column] ?? 0) + (column === 3 ? offset : 0));
    }
  }
  return out;
}

/** 傾きと切片（どの色にも同じ）。 */
const linear = (slope: number, offset: number): ColorMatrix => [slope, 0, 0, offset, 0, slope, 0, offset, 0, 0, slope, offset];

/** 色ごとの倍率。 */
const gains = (red: number, green: number, blue: number): ColorMatrix => [red, 0, 0, 0, 0, green, 0, 0, 0, 0, blue, 0];

/** 彩度（CSS の saturate() と同じ行列。0 でモノクロ、1 でそのまま）。 */
const saturate = (s: number): ColorMatrix => [
  0.213 + 0.787 * s,
  0.715 - 0.715 * s,
  0.072 - 0.072 * s,
  0,
  0.213 - 0.213 * s,
  0.715 + 0.285 * s,
  0.072 - 0.072 * s,
  0,
  0.213 - 0.213 * s,
  0.715 - 0.715 * s,
  0.072 + 0.928 * s,
  0,
];

/** セピア（CSS の sepia() と同じ行列。0 でそのまま、1 で全部）。 */
const sepia = (a: number): ColorMatrix => [
  1 - 0.607 * a,
  0.769 * a,
  0.189 * a,
  0,
  0.349 * a,
  1 - 0.314 * a,
  0.168 * a,
  0,
  0.272 * a,
  0.534 * a,
  1 - 0.869 * a,
  0,
];

/** 値を範囲に収めて、-1〜1（か 0〜1）に直す。 */
function unit(adjustments: Partial<ImageAdjustments>, key: ImageAdjustmentKey): number {
  const [min, max] = ADJUSTMENT_RANGE[key];
  const value = adjustments[key] ?? 0;
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0)) / 100;
}

/**
 * 調整の組を、1 つの行列にする。掛ける順は、セピア → 彩度 → 色温度と色かぶり → コントラスト → 明るさ → フェード。
 * 両端（±100）でも絵が残る強さにしてある（明るさとコントラストは 0.5〜1.5 倍、色温度と色かぶりは ±25%）。
 */
export function adjustmentMatrix(adjustments: Partial<ImageAdjustments>): ColorMatrix {
  const value = (key: ImageAdjustmentKey): number => unit(adjustments, key);
  const steps: ColorMatrix[] = [];
  if (value('sepia') !== 0) steps.push(sepia(value('sepia')));
  if (value('saturation') !== 0) steps.push(saturate(1 + value('saturation')));
  if (value('warmth') !== 0 || value('tint') !== 0) steps.push(gains(1 + 0.25 * value('warmth'), 1 - 0.25 * value('tint'), 1 - 0.25 * value('warmth')));
  if (value('contrast') !== 0) {
    // 中間の灰色（0.5）を軸に、傾きを変える
    const slope = 1 + 0.5 * value('contrast');
    steps.push(linear(slope, 0.5 - 0.5 * slope));
  }
  if (value('brightness') !== 0) steps.push(linear(1 + 0.5 * value('brightness'), 0));
  // 黒を持ち上げて、白を少し下げる
  if (value('fade') !== 0) steps.push(linear(1 - 0.3 * value('fade'), 0.2 * value('fade')));
  return steps.reduce((matrix, step) => compose(step, matrix), IDENTITY);
}

/**
 * フィルターと調整を合わせた行列。フィルターを先に、調整を後に掛ける。何も変えないときは null
 * （呼ぶ側が、フィルターや画素の計算を丸ごと省ける）。
 */
export function imageColorMatrix(adjustments?: Partial<ImageAdjustments>, filter?: ImageFilter): ColorMatrix | null {
  const matrix = compose(adjustmentMatrix(adjustments ?? {}), adjustmentMatrix(filter?.adjustments ?? {}));
  return matrix.every((value, index) => Math.abs(value - (IDENTITY[index] ?? 0)) < 1e-9) ? null : matrix;
}

/** SVG の feColorMatrix の values（4 行 × 5 列。透けの行は、そのまま）。 */
export function colorMatrixValues(matrix: ColorMatrix): string {
  const cell = (index: number): string => String(Math.round((matrix[index] ?? 0) * 1e5) / 1e5);
  const row = (start: number): string => `${cell(start)} ${cell(start + 1)} ${cell(start + 2)} 0 ${cell(start + 3)}`;
  return `${row(0)} ${row(4)} ${row(8)} 0 0 0 1 0`;
}

/** 画素の並び（RGBA、0〜255）に、行列を掛ける。その場で書き替える。 */
export function applyColorMatrix(data: Uint8ClampedArray, matrix: ColorMatrix): void {
  // 切片（4 列目）は、0〜255 の段に直しておく
  const m = (index: number): number => (matrix[index] ?? 0) * (index % 4 === 3 ? 255 : 1);
  // 1 画素ごとに回る所なので、行列は先にばらしておく（大きな絵では、ここが書き出しの時間のほとんど）
  const [rr, rg, rb, ro] = [m(0), m(1), m(2), m(3)];
  const [gr, gg, gb, go] = [m(4), m(5), m(6), m(7)];
  const [br, bg, bb, bo] = [m(8), m(9), m(10), m(11)];
  for (let at = 0; at < data.length; at += 4) {
    const red = data[at] ?? 0;
    const green = data[at + 1] ?? 0;
    const blue = data[at + 2] ?? 0;
    // Uint8ClampedArray が、0〜255 に収めて丸める
    data[at] = rr * red + rg * green + rb * blue + ro;
    data[at + 1] = gr * red + gg * green + gb * blue + go;
    data[at + 2] = br * red + bg * green + bb * blue + bo;
  }
}

/** 明るさの分布（0〜255 の段ごとの画素の数）。 */
export interface ImageHistogramData {
  red: number[];
  green: number[];
  blue: number[];
  /** 輝度（Rec. 709 の重み）。 */
  luma: number[];
  /** 数えた画素の数（透けきった画素は数えない）。 */
  total: number;
}

/** 画素の並び（RGBA）から、分布を数える。 */
export function countHistogram(data: Uint8ClampedArray): ImageHistogramData {
  const bins = (): number[] => new Array<number>(256).fill(0);
  const histogram: ImageHistogramData = { red: bins(), green: bins(), blue: bins(), luma: bins(), total: 0 };
  const add = (list: number[], level: number): void => {
    list[level] = (list[level] ?? 0) + 1;
  };
  for (let at = 0; at < data.length; at += 4) {
    if ((data[at + 3] ?? 0) === 0) continue;
    const red = data[at] ?? 0;
    const green = data[at + 1] ?? 0;
    const blue = data[at + 2] ?? 0;
    add(histogram.red, red);
    add(histogram.green, green);
    add(histogram.blue, blue);
    add(histogram.luma, Math.min(255, Math.round(0.2126 * red + 0.7152 * green + 0.0722 * blue)));
    histogram.total += 1;
  }
  return histogram;
}
