import type { ReactNode } from 'react';

export interface RangePairProps {
  min: number;
  max: number;
  step: number;
  low: number;
  high: number;
  onChange: (next: readonly [number, number]) => void;
  /** 2 つの摘みの名前（始めの側・終わりの側）。 */
  names: readonly [string, string];
  /** 値の言い表し方（aria-valuetext）。 */
  valueText?: (value: number) => string;
  disabled?: boolean;
  name?: string;
  describedBy?: string;
}

/**
 * 範囲を選ぶ 2 つの摘み（ネイティブの range を 2 本）。2 つ摘みのスライダー（I-10）と、波形の範囲（U-69）が使う。
 *
 * 摘みはそれぞれ独立した slider なので、キー操作も読み上げも 1 本のときと同じ。
 * 始めの側は、終わりの側を越えない（越えようとすると、終わりの位置で止まる）。
 * 2 つがぴったり重なったとき、上に描かれるのは後ろの摘み。範囲の後ろ半分で重なったら、
 * 後ろの摘みに押下を素通りさせ（data-pass）、下の摘みを掴ませる。終わりの端で重なると、後ろの摘みは
 * それ以上先へ動けず、離すには前の摘みを戻すしかないため。重なりを z-index で入れ替えないのは、
 * DOM の順（Tab の順）を保ったまま、描く順に頼らず済むから。
 * 置く側は、摘みだけが押せるようにする（器に .g-range-slider の規則を当てる）。
 */
export function RangePair({ min, max, step, low, high, onChange, names, valueText, disabled, name, describedBy }: RangePairProps): ReactNode {
  const thumb = (which: 0 | 1): ReactNode => {
    const own = which === 0 ? low : high;
    return (
      <input
        type="range"
        className="g-range"
        name={name}
        min={min}
        max={max}
        step={step}
        value={own}
        disabled={disabled}
        aria-label={names[which]}
        aria-describedby={describedBy}
        aria-valuetext={valueText ? valueText(own) : undefined}
        data-pass={which === 1 && low === high && low > (min + max) / 2 ? '' : undefined}
        onChange={(event) => {
          const next = event.target.valueAsNumber;
          onChange(which === 0 ? [Math.min(next, high), high] : [low, Math.max(next, low)]);
        }}
      />
    );
  };
  return (
    <>
      {thumb(0)}
      {thumb(1)}
    </>
  );
}
