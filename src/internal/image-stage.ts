import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';

import type { ImageCrop, Size } from './crop';

/**
 * 絵の画素数を測る。ref と onLoad を img に渡す。読めるまでは null
 * （絵を替えた直後も、読めなかったときも null。前の絵の画素数で、枠や比率を出さない）。
 */
export function useNaturalSize(src: string): { ref: RefObject<HTMLImageElement | null>; natural: Size | null; onLoad: () => void } {
  const ref = useRef<HTMLImageElement>(null);
  // 測った値は、どの絵（src）のものかと組で持ち、違う絵の値は使わない。src を替えた直後に測り直すと、
  // ブラウザがまだ前の絵の画素数を返すことがある（押した合図の中で替えると、同じタスクの中で測ることになる）
  const [measured, setMeasured] = useState<{ src: string; size: Size | null } | null>(null);
  const measure = (): void => {
    const image = ref.current;
    setMeasured({ src, size: image && image.naturalWidth > 0 && image.naturalHeight > 0 ? { width: image.naturalWidth, height: image.naturalHeight } : null });
  };
  // 読み込みが hydration より先に済んでいると、onLoad は呼ばれない（初めの絵だけ。替えた絵には、必ず load か error が来る）
  useEffect(measure, []);
  return { ref, natural: measured?.src === src ? measured.size : null, onLoad: measure };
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
