/**
 * マスクの線（U-66）。値の形と、キャンバスへの描き方。画面（MaskPainter）と書き出し（renderMask）が、同じ描き方を使う。
 */

/** マスクの 1 本の線。位置と太さは、絵に対する割合（絵の画素数や、画面に出ている大きさに依らない）。 */
export interface MaskStroke {
  /** 'brush' は塗る。'eraser' は、それまでに塗った所を消す。 */
  tool: 'brush' | 'eraser';
  /** 太さ。絵の幅に対する割合（0〜1）。 */
  size: number;
  /** 通った点。絵の左上からの割合（[横, 縦]。0〜1）。 */
  points: readonly (readonly [number, number])[];
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/** 値を軽くするために、割合は小数 4 桁に丸める（8000 画素の絵で 1 画素より細かい）。 */
export const maskPoint = (x: number, y: number): [number, number] => [Math.round(clamp(x) * 1e4) / 1e4, Math.round(clamp(y) * 1e4) / 1e4];

/** 線を描くのに要る、キャンバスの操作。 */
type MaskContext = Pick<
  CanvasRenderingContext2D,
  'globalCompositeOperation' | 'strokeStyle' | 'fillStyle' | 'lineWidth' | 'lineCap' | 'lineJoin' | 'beginPath' | 'moveTo' | 'lineTo' | 'stroke' | 'arc' | 'fill'
>;

/**
 * 線を、幅 width・高さ height の面に描く。塗った所は color の不透明な色になり、消した所は透ける。
 * 呼ぶ側は、先に面を空にしておく。
 */
export function paintMask(context: MaskContext, strokes: readonly MaskStroke[], width: number, height: number, color = '#fff'): void {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = color;
  context.fillStyle = color;
  for (const stroke of strokes) {
    const [first, ...rest] = stroke.points;
    if (!first) continue;
    context.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
    const thickness = Math.max(1, stroke.size * width);
    context.beginPath();
    if (rest.length === 0) {
      // 1 点だけの線は、丸い点（長さ 0 の線は、端の丸みを描かないブラウザがある）
      context.arc(first[0] * width, first[1] * height, thickness / 2, 0, Math.PI * 2);
      context.fill();
      continue;
    }
    context.lineWidth = thickness;
    context.moveTo(first[0] * width, first[1] * height);
    for (const [x, y] of rest) context.lineTo(x * width, y * height);
    context.stroke();
  }
  context.globalCompositeOperation = 'source-over';
}
