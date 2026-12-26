/**
 * 切り抜きの範囲の計算（U-60）。DOM に触らない。
 *
 * 範囲は、回して反転した後の絵（見えている向きの絵）の左上からの割合（0〜1）で持つ。絵の画素数や、
 * 画面に出ている大きさに依らないので、同じ値を、画面の枠にも書き出しにも使える。
 */

/** 切り抜きの値。 */
export interface ImageCrop {
  /** 範囲の左の端。回して反転した後の絵の幅に対する割合（0〜1）。 */
  x: number;
  /** 範囲の上の端。回して反転した後の絵の高さに対する割合（0〜1）。 */
  y: number;
  /** 範囲の幅（0〜1）。 */
  width: number;
  /** 範囲の高さ（0〜1）。 */
  height: number;
  /** 時計回りの回転（度）。 */
  rotate: 0 | 90 | 180 | 270;
  /** 元の絵を左右に反転するか（回す前の向きで）。 */
  flipX: boolean;
  /** 元の絵を上下に反転するか（回す前の向きで）。 */
  flipY: boolean;
}

export interface Size {
  width: number;
  height: number;
}

/** 枠の縛り。どれも割合で持つ。 */
export interface CropLimits {
  /** 幅 ÷ 高さ（割合どうしの比）。null は自由。 */
  ratio: number | null;
  minWidth: number;
  minHeight: number;
}

/** つまみが動かす辺。h は左（-1）・右（1）、v は上（-1）・下（1）。0 は動かさない。 */
export interface CropEdge {
  h: -1 | 0 | 1;
  v: -1 | 0 | 1;
}

export const FULL_CROP: ImageCrop = { x: 0, y: 0, width: 1, height: 1, rotate: 0, flipX: false, flipY: false };

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** 回した後の絵の大きさ（90 度・270 度では、幅と高さが入れ替わる）。 */
export function displayedSize(rotate: ImageCrop['rotate'], natural: Size): Size {
  return rotate % 180 === 0 ? natural : { width: natural.height, height: natural.width };
}

/** 画素で渡された比率（aspect）と最小の大きさ（minSize）を、割合の縛りに直す。 */
export function cropLimits(aspect: number | undefined, minSize: number, size: Size): CropLimits {
  const ratio = aspect && aspect > 0 ? (aspect * size.height) / size.width : null;
  let minWidth = Math.min(1, minSize / size.width);
  let minHeight = Math.min(1, minSize / size.height);
  if (ratio !== null) {
    // 比率を保ったまま、両方の下限を満たす。絵に収まる最大の枠より大きくはしない
    minWidth = Math.min(Math.max(minWidth, minHeight * ratio), Math.min(1, ratio));
    minHeight = minWidth / ratio;
  }
  return { ratio, minWidth, minHeight };
}

/** 縛りに合っているか（比率と、絵の中に収まっていること）。 */
export function fitsLimits(crop: ImageCrop, limits: CropLimits): boolean {
  const e = 1e-6;
  const inside = crop.x >= -e && crop.y >= -e && crop.x + crop.width <= 1 + e && crop.y + crop.height <= 1 + e && crop.width > 0 && crop.height > 0;
  return inside && (limits.ratio === null || Math.abs(crop.width / crop.height - limits.ratio) < 1e-3);
}

/**
 * 縛りに合う範囲に直す。合っていれば、そのまま返す。比率が合わないときは、その比率で絵に収まる最大の枠を、
 * 中央に置く（比率を替えるたびに枠が小さくなっていかないように、いまの枠の中には収めない）。
 */
export function conformCrop(crop: ImageCrop, limits: CropLimits): ImageCrop {
  if (fitsLimits(crop, limits)) return crop;
  if (limits.ratio === null) {
    // 数でない値（NaN）は、端に寄せても数にならない。絵の全体から直す
    const from = [crop.x, crop.y, crop.width, crop.height].every(Number.isFinite) ? crop : FULL_CROP;
    const width = clamp(from.width, limits.minWidth, 1);
    const height = clamp(from.height, limits.minHeight, 1);
    return { ...crop, width, height, x: clamp(from.x, 0, 1 - width), y: clamp(from.y, 0, 1 - height) };
  }
  const width = Math.min(1, limits.ratio);
  const height = width / limits.ratio;
  return { ...crop, x: (1 - width) / 2, y: (1 - height) / 2, width, height };
}

/** 枠を動かす（大きさは変えない）。絵の外へは出さない。 */
export function moveCrop(crop: ImageCrop, dx: number, dy: number): ImageCrop {
  return { ...crop, x: clamp(crop.x + dx, 0, 1 - crop.width), y: clamp(crop.y + dy, 0, 1 - crop.height) };
}

/** 辺や角を動かして、枠の大きさを変える。反対の側は動かさない。 */
export function resizeCrop(crop: ImageCrop, edge: CropEdge, dx: number, dy: number, limits: CropLimits): ImageCrop {
  if (limits.ratio === null) {
    let left = crop.x;
    let right = crop.x + crop.width;
    let top = crop.y;
    let bottom = crop.y + crop.height;
    if (edge.h === -1) left = clamp(left + dx, 0, right - limits.minWidth);
    if (edge.h === 1) right = clamp(right + dx, left + limits.minWidth, 1);
    if (edge.v === -1) top = clamp(top + dy, 0, bottom - limits.minHeight);
    if (edge.v === 1) bottom = clamp(bottom + dy, top + limits.minHeight, 1);
    return { ...crop, x: left, y: top, width: right - left, height: bottom - top };
  }
  // 比率を保つ: 反対の角を留めて、大きく動いた方の向きに合わせる
  const ratio = limits.ratio;
  const h = edge.h === 0 ? 1 : edge.h;
  const v = edge.v === 0 ? 1 : edge.v;
  const anchorX = h === 1 ? crop.x : crop.x + crop.width;
  const anchorY = v === 1 ? crop.y : crop.y + crop.height;
  const byX = crop.width + h * dx;
  const byY = (crop.height + v * dy) * ratio;
  const wanted = Math.abs(byX - crop.width) >= Math.abs(byY - crop.width) ? byX : byY;
  const roomX = h === 1 ? 1 - anchorX : anchorX;
  const roomY = v === 1 ? 1 - anchorY : anchorY;
  const width = clamp(wanted, limits.minWidth, Math.min(roomX, roomY * ratio));
  const height = width / ratio;
  return { ...crop, x: h === 1 ? anchorX : anchorX - width, y: v === 1 ? anchorY : anchorY - height, width, height };
}

/** 90 度回す（direction 1 は時計回り）。同じ所を切り抜いたままにする。 */
export function rotateCrop(crop: ImageCrop, direction: 1 | -1): ImageCrop {
  const rotate = ((crop.rotate + direction * 90 + 360) % 360) as ImageCrop['rotate'];
  return direction === 1
    ? { ...crop, rotate, x: 1 - crop.y - crop.height, y: crop.x, width: crop.height, height: crop.width }
    : { ...crop, rotate, x: crop.y, y: 1 - crop.x - crop.width, width: crop.height, height: crop.width };
}

/** 見えている向きで、左右（horizontal）か上下（vertical）に反転する。同じ所を切り抜いたままにする。 */
export function flipCrop(crop: ImageCrop, axis: 'horizontal' | 'vertical'): ImageCrop {
  // 90 度・270 度に回っている間は、見えている左右が、元の絵の上下に当たる
  const upright = crop.rotate % 180 === 0;
  const flipsX = (axis === 'horizontal') === upright;
  const flipped = flipsX ? { flipX: !crop.flipX } : { flipY: !crop.flipY };
  return axis === 'horizontal' ? { ...crop, ...flipped, x: 1 - crop.x - crop.width } : { ...crop, ...flipped, y: 1 - crop.y - crop.height };
}

/** 画素での範囲。回して反転した後の絵の、左上から数える。 */
export interface CropPixels {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * 切り抜きの範囲を、画素に直す（回して反転した後の絵の左上から）。サーバーで切り抜くときに、値をそのまま送れる。
 * naturalWidth / naturalHeight は、元の絵（回す前）の画素数。
 */
export function cropPixels(crop: ImageCrop, naturalWidth: number, naturalHeight: number): CropPixels {
  const size = displayedSize(crop.rotate, { width: naturalWidth, height: naturalHeight });
  const width = clamp(Math.round(crop.width * size.width), 1, size.width);
  const height = clamp(Math.round(crop.height * size.height), 1, size.height);
  return { x: clamp(Math.round(crop.x * size.width), 0, size.width - width), y: clamp(Math.round(crop.y * size.height), 0, size.height - height), width, height };
}

/** 画素で打たれた値（左・上・幅・高さのどれか）を、範囲に入れる。幅と高さは、左上を留めて変える。 */
export function setCropPixels(crop: ImageCrop, field: keyof CropPixels, value: number, size: Size, limits: CropLimits): ImageCrop {
  if (field === 'x') return { ...crop, x: clamp(value / size.width, 0, 1 - crop.width) };
  if (field === 'y') return { ...crop, y: clamp(value / size.height, 0, 1 - crop.height) };
  const corner: CropEdge = { h: 1, v: 1 };
  return field === 'width' ? resizeCrop(crop, { ...corner, v: limits.ratio === null ? 0 : 1 }, value / size.width - crop.width, 0, limits) : resizeCrop(crop, { ...corner, h: limits.ratio === null ? 0 : 1 }, 0, value / size.height - crop.height, limits);
}
