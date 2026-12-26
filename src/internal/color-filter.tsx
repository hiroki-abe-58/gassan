import { useId, type ReactNode } from 'react';

import { colorMatrixValues, imageColorMatrix, type ImageAdjustments, type ImageFilter } from './color-matrix';

/**
 * 色の調整を、画面の絵に掛ける。行列を SVG のフィルター（feColorMatrix）として置き、絵の style から名前で引く。
 *
 * CSS の filter の関数（brightness() など）を並べないのは、色温度のような「色ごとの倍率」を書けないため。
 * 行列 1 つにしておけば、書き出し（画素の計算）と同じ式になる。色は sRGB のまま計算させる
 * （SVG のフィルターの既定は linearRGB で、そのままだと書き出しと色がずれる）。
 *
 * defs は絵の近くに描き、filter は絵の style.filter に渡す。何も変えないときは、どちらも無い。
 */
export function useColorFilter(adjustments?: Partial<ImageAdjustments>, filter?: ImageFilter): { defs: ReactNode; filter: string | undefined } {
  const id = useId();
  const matrix = imageColorMatrix(adjustments, filter);
  if (!matrix) return { defs: null, filter: undefined };
  return {
    defs: (
      <svg className="g-color-filter" aria-hidden="true" focusable="false">
        <filter id={id} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          <feColorMatrix type="matrix" values={colorMatrixValues(matrix)} />
        </filter>
      </svg>
    ),
    // useId の値には、CSS の url() でそのまま書けない文字（:）が入ることがあるので、引用符で囲む
    filter: `url("#${id}")`,
  };
}
