import { useMemo, type CSSProperties, type ReactNode } from 'react';

import { warnOnce } from './internal/dom';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { QR_QUIET, qrMatrix, qrPath, type QrLevel } from './internal/qr';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 一辺の長さの既定（px）。 */
const DEFAULT_SIZE = 200;

export interface QrCodeProps extends DataAttributes {
  /** QR コードにする文字列（URL など）。UTF-8 のバイト列として入れる。 */
  value: string;
  /** 絵の名前（読み上げる）。何の QR コードかを書く。 */
  label: string;
  /** 誤り訂正の強さ。'L'（約 7% まで直せる）・'M'（約 15%）・'Q'（約 25%）・'H'（約 30%）。既定 'M'。強いほど、セルが細かくなる。 */
  level?: QrLevel;
  /** 一辺の長さ（px）。既定 200。まわりの余白（4 セルぶん）を含む。器が狭ければ、器の幅まで縮む。 */
  size?: number;
  className?: string;
}

/**
 * QR コード。U-78。文字列を、その場で QR コードの絵（SVG）にする。依存なし。
 *
 * 色は、配色（ライト・ダーク・強制カラー）に関わらず、白の地に黒（反転した QR コードは、読めない読み取り機がある）。
 * まわりに、仕様どおり 4 セルの余白を持つ。長すぎて入らない値のときは、何も描かない（開発時に警告する）。
 * 読み取れない人のために、同じ中身を、字でも近くに出すこと（URL ならリンク、鍵なら字とコピーのボタン）。
 */
export function QrCode({ value, label, level = 'M', size = DEFAULT_SIZE, className, ...rest }: QrCodeProps): ReactNode {
  const matrix = useMemo(() => qrMatrix(value, level), [value, level]);
  const path = useMemo(() => (matrix ? qrPath(matrix) : ''), [matrix]);
  if (!matrix) {
    warnOnce('QrCode:too-long', 'QrCode: value が長すぎて、QR コードに入りません（誤り訂正が L でも 2,953 バイトまで）。何も描きません。');
    return null;
  }
  const side = String(matrix.length + QR_QUIET * 2);
  return (
    <svg
      {...domPassthrough(rest, 'QrCode')}
      className={cx('g-qr', className)}
      role="img"
      aria-label={label}
      viewBox={`0 0 ${side} ${side}`}
      shapeRendering="crispEdges"
      // 大きさにならない値（0・負・数でない）は、既定に戻す
      style={{ '--g-qr-size': `${String(Number.isFinite(size) && size > 0 ? size : DEFAULT_SIZE)}px` } as CSSProperties}
    >
      <path fill="#fff" d={`M0 0h${side}v${side}h-${side}z`} />
      <path fill="#000" d={path} />
    </svg>
  );
}
