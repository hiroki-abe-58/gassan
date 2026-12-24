import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';

import type { ImageCrop, Size } from './crop';

/**
 * 絵の画素数を測る。ref と onLoad を img に渡す。読めるまでは null
 * （絵を替えた直後も null に戻る。前の絵の画素数で、枠や比率を出さない）。
 */
export function useNaturalSize(src: string): { ref: RefObject<HTMLImageElement | null>; natural: Size | null; onLoad: () => void } {
  const ref = useRef<HTMLImageElement>(null);
  const [natural, setNatural] = useState<Size | null>(null);
  const measure = (): void => {
    const image = ref.current;
    setNatural(image && image.naturalWidth > 0 && image.naturalHeight > 0 ? { width: image.naturalWidth, height: image.naturalHeight } : null);
  };
  // 読み込みが hydration より先に済んでいると、onLoad は呼ばれない
  useEffect(measure, [src]);
  return { ref, natural, onLoad: measure };
}

/**
 * 回して反転した絵を、「回した後の絵の比率の箱」にぴったり重ねる style。
 * 絵は、箱の中心に置いてある（position: absolute; top: 50%; left: 50%）前提。
 */
export function rotatedImageStyle(crop: ImageCrop, natural: Size): CSSProperties {
  return {
    // 90 度・270 度では、回す前の幅が、箱の高さに当たる
    inlineSize: crop.rotate % 180 !== 0 ? `${String((natural.width / natural.height) * 100)}%` : '100%',
    transform: `translate(-50%, -50%) rotate(${String(crop.rotate)}deg) scale(${crop.flipX ? '-1' : '1'}, ${crop.flipY ? '-1' : '1'})`,
  };
}
