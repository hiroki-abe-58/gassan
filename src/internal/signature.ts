/**
 * 署名の線（U-80）。値の形と、SVG への描き方。画面（SignaturePad）と描き出し（signatureSvg）が、同じ描き方を使う。
 */

/** 署名の 1 本の線。通った点を、枠の左上からの割合（[横, 縦]。0〜1）で持つ（画面の大きさに依らない）。 */
export type SignatureStroke = readonly (readonly [number, number])[];

/** 描く面の高さ（viewBox の単位）。幅は、これに比を掛ける。 */
export const SIGNATURE_UNIT = 100;

/** 線の太さ（viewBox の単位。枠の高さの 2.4%）。枠と一緒に伸び縮みするので、どの大きさでも同じ見た目になる。 */
export const SIGNATURE_WEIGHT = 2.4;

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/** 値を軽くするために、割合は小数 4 桁に丸める。 */
export const signaturePoint = (x: number, y: number): [number, number] => [Math.round(clamp(x) * 1e4) / 1e4, Math.round(clamp(y) * 1e4) / 1e4];

/** 描く面の幅（viewBox の単位）。 */
export const signatureWidth = (aspectRatio: number): number => Math.round(SIGNATURE_UNIT * aspectRatio * 100) / 100;

const number = (value: number): string => String(Math.round(value * 100) / 100);

/**
 * 1 本の線を、path の d にする。点の間は、中点を通る 2 次の曲線でつなぐ（指やマウスの細かい角を、丸める）。
 * 1 点だけの線は、長さ 0 の線にする（端を丸くした線では、点になる）。
 */
export function signaturePath(stroke: SignatureStroke, aspectRatio: number): string {
  const width = signatureWidth(aspectRatio);
  const points = stroke.map(([x, y]) => [x * width, y * SIGNATURE_UNIT] as const);
  const first = points[0];
  const second = points[1];
  if (!first) return '';
  const at = (point: readonly [number, number]): string => `${number(point[0])} ${number(point[1])}`;
  if (!second) return `M${at(first)}h0`;
  const middle = (a: readonly [number, number], b: readonly [number, number]): readonly [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  // 初めの中点までは直線、間は「点を制御点に、次の中点まで」の曲線、終わりの点までは直線
  let d = `M${at(first)}L${at(middle(first, second))}`;
  for (let index = 1; index < points.length - 1; index += 1) {
    const point = points[index];
    const next = points[index + 1];
    if (point && next) d += `Q${at(point)} ${at(middle(point, next))}`;
  }
  return `${d}L${at(points.at(-1) ?? second)}`;
}

export interface SignatureSvgOptions {
  /** 枠の横と縦の比（横 ÷ 縦）。SignaturePad に渡した値と同じにする。既定 3。 */
  aspectRatio?: number;
  /** 絵の幅（px）。高さは、比から決まる。既定 600。 */
  width?: number;
  /** 線の色。既定は黒（地は透明）。 */
  color?: string;
}

const attribute = (value: string): string => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * 署名を、1 枚の SVG の文字列にする（保存する・PDF に貼る・画像にする）。DOM を使わないので、サーバーでも動く。
 * 画面の配色に依らず、透明の地に黒い線（color で変えられる）。
 */
export function signatureSvg(strokes: readonly SignatureStroke[], options: SignatureSvgOptions = {}): string {
  // 比の既定は、SignaturePad の aspectRatio の既定と同じ
  const { aspectRatio = 3, width = 600, color = '#000' } = options;
  const paths = strokes
    .map((stroke) => signaturePath(stroke, aspectRatio))
    .filter((d) => d !== '')
    .map((d) => `<path d="${d}"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${number(width)}" height="${number(width / aspectRatio)}" viewBox="0 0 ${number(signatureWidth(aspectRatio))} ${String(SIGNATURE_UNIT)}" fill="none" stroke="${attribute(color)}" stroke-width="${String(SIGNATURE_WEIGHT)}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}
