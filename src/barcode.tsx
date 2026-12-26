import { useMemo, type CSSProperties, type ReactNode } from 'react';

import { BARCODE_QUIET, barcodeData, barcodePath, type BarcodeFormat } from './internal/barcode';
import { warnOnce } from './internal/dom';
import { domPassthrough, type DataAttributes } from './internal/passthrough';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface BarcodeProps extends DataAttributes {
  /**
   * バーコードにする文字列。'ean13' は 13 桁（検査の数字を省いた 12 桁でもよい）、'ean8' は 8 桁（同じく 7 桁でもよい）の数字。
   * 'code128' は、英数字と記号（ASCII の 32〜126）。
   */
  value: string;
  /** 絵の名前（読み上げる）。何のバーコードかを書く。 */
  label: string;
  /** 種類。'ean13'（JAN の 13 桁）・'ean8'（JAN の 8 桁）・'code128'。既定 'code128'。 */
  format?: BarcodeFormat;
  /** 棒の高さ（px）。既定 64。 */
  height?: number;
  /** いちばん細い棒の幅（px）。既定 2。器が狭ければ、全体が器の幅まで縮む。 */
  barWidth?: number;
  /** 棒の下に、同じ中身を字で出す。既定 true。 */
  showText?: boolean;
  className?: string;
}

/** 字の大きさと、字を置く帯の高さ・上下の余白（いちばん細い棒の幅の何倍か）。 */
const FONT = 8;
const TEXT_BAND = 10;
const PAD = 2;
/** EAN の端と真ん中の棒が、下へ伸びる長さ。 */
const GUARD_DROP = 5;

/** EAN の、下へ伸ばす棒の位置（端の 3 本ぶんと、真ん中の 5 本ぶん）。 */
const isGuard = (start: number, length: number): boolean => start < 3 || start >= length - 3 || Math.abs(start - (length - 1) / 2) <= 2;

/** EAN の字の位置。数字ごとに、その数字の棒（7 本ぶん）の真ん中に置く。EAN-13 の先頭の数字は、左の余白に置く。 */
function eanTextPositions(count: number): number[] {
  const half = (count === 13 ? 12 : 8) / 2;
  const cell = (index: number): number => 3 + index * 7 + (index >= half ? 5 : 0) + 3.5;
  return count === 13 ? [-5, ...Array.from({ length: 12 }, (_, index) => cell(index))] : Array.from({ length: 8 }, (_, index) => cell(index));
}

/**
 * バーコード。U-81。文字列を、その場で 1 次元のバーコードの絵（SVG）にする。依存なし。
 *
 * 色は、配色（ライト・ダーク・強制カラー）に関わらず、白の地に黒（反転すると、読めない読み取り機がある）。
 * 左右に、仕様どおりの余白を持つ。値がその種類のバーコードにできないとき（桁数や検査の数字が合わない、入らない字がある）は、
 * 何も描かない（開発時に警告する）。
 */
export function Barcode({ value, label, format = 'code128', height = 64, barWidth = 2, showText = true, className, ...rest }: BarcodeProps): ReactNode {
  const data = useMemo(() => barcodeData(value, format), [value, format]);
  if (!data) {
    warnOnce(`Barcode:invalid:${format}`, `Barcode: value を ${format} のバーコードにできません（桁数・検査の数字・使える字を確かめてください）。何も描きません。`);
    return null;
  }
  const [quietLeft, quietRight] = BARCODE_QUIET[format];
  const width = quietLeft + data.bars.length + quietRight;
  const barHeight = height / barWidth;
  const total = PAD + barHeight + (showText ? TEXT_BAND : PAD);
  const ean = format !== 'code128';
  const path = barcodePath(data.bars, quietLeft, PAD, (start) => barHeight + (ean && showText && isGuard(start, data.bars.length) ? GUARD_DROP : 0));
  const baseline = PAD + barHeight + TEXT_BAND - 2;
  return (
    <svg
      {...domPassthrough(rest, 'Barcode')}
      className={cx('g-barcode', className)}
      role="img"
      aria-label={label}
      viewBox={`0 0 ${String(width)} ${String(total)}`}
      style={{ '--g-barcode-size': `${String(width * barWidth)}px` } as CSSProperties}
    >
      <path fill="#fff" d={`M0 0h${String(width)}v${String(total)}h-${String(width)}z`} />
      <path fill="#000" shapeRendering="crispEdges" d={path} />
      {showText ? (
        <text fill="#000" fontSize={FONT} textAnchor="middle" y={baseline}>
          {ean ? (
            eanTextPositions(data.text.length).map((x, index) => (
              <tspan key={index} x={quietLeft + x}>
                {data.text[index]}
              </tspan>
            ))
          ) : (
            <tspan x={width / 2}>{data.text}</tspan>
          )}
        </text>
      ) : null}
    </svg>
  );
}
