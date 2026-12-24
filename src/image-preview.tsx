import type { CSSProperties, ReactNode } from 'react';

import { useColorFilter } from './internal/color-filter';
import type { ImageAdjustments, ImageFilter } from './internal/color-matrix';
import { displayedSize, FULL_CROP, type ImageCrop } from './internal/crop';
import { rotatedImageStyle, useNaturalSize } from './internal/image-stage';
import { domPassthrough, type DataAttributes } from './internal/passthrough';

export interface ImagePreviewProps extends DataAttributes {
  src: string;
  /** 絵の代替テキスト。B-08。 */
  alt: string;
  /** 切り抜き・回転・反転（ImageCropper の値）。省くと、絵の全体をそのまま。 */
  crop?: ImageCrop;
  /** 色の調整（ImageAdjustPanel の値）。 */
  adjustments?: Partial<ImageAdjustments>;
  /** フィルター（ImageFilterPicker の値）。調整より先に掛かる。 */
  filter?: ImageFilter;
  /** 絵を別のオリジンから読むときに渡す。書き出し（renderImage）に同じ絵を使うなら要る。 */
  crossOrigin?: 'anonymous' | 'use-credentials';
  className?: string;
}

const percent = (value: number): string => `${String(value * 100)}%`;

/**
 * 編集を掛けた絵の表示。U-63。
 *
 * 切り抜き・回転・反転・色の調整・フィルターを、画素を作り直さずに（CSS と SVG のフィルターで）その場で見せる。
 * スライダーを動かしている間も、絵を書き出し直さない。式は renderImage と同じなので、見えているものが書き出される。
 * 箱は、切り抜いた後の絵の比率になる。高さの上限は --g-image-preview-max-block-size（既定 26rem）。
 */
export function ImagePreview({ src, alt, crop = FULL_CROP, adjustments, filter, crossOrigin, className, ...rest }: ImagePreviewProps): ReactNode {
  const { ref, natural, onLoad } = useNaturalSize(src);
  const color = useColorFilter(adjustments, filter);
  const size = natural ? displayedSize(crop.rotate, natural) : null;
  // 箱は、切り抜く範囲（画素）の比率。中の紙（回した後の絵の全体）を、範囲が箱いっぱいになるように広げてずらす
  const boxStyle = size ? ({ '--g-preview-ratio': String((crop.width * size.width) / (crop.height * size.height)) } as CSSProperties) : undefined;
  const sheetStyle: CSSProperties | undefined = size
    ? { inlineSize: percent(1 / crop.width), blockSize: percent(1 / crop.height), left: percent(-crop.x / crop.width), top: percent(-crop.y / crop.height) }
    : undefined;
  return (
    <div {...domPassthrough(rest, 'ImagePreview')} className={className ? `g-image-preview ${className}` : 'g-image-preview'} style={boxStyle} data-loading={natural ? undefined : ''}>
      {color.defs}
      <div className="g-image-preview-sheet" style={sheetStyle}>
        <img
          ref={ref}
          className="g-image-preview-image"
          src={src}
          alt={alt}
          crossOrigin={crossOrigin}
          draggable={false}
          style={{ ...(natural ? rotatedImageStyle(crop, natural) : null), filter: color.filter }}
          onLoad={onLoad}
        />
      </div>
    </div>
  );
}
