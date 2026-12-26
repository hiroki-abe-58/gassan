import { type CSSProperties, type ReactNode } from 'react';

import { useControllable } from './internal/controllable';
import { PathIcon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 比べる絵の片方。 */
export interface CompareImage {
  src: string;
  /** 代替テキスト。B-08。 */
  alt: string;
  /** 絵に重ねる札。既定は「前」「後」。 */
  label?: string;
}

export interface ImageCompareProps extends DataAttributes {
  /** 比較の名前（読み上げ。「色の補正の前後」など）。 */
  label: string;
  /** 始めの側に出す絵。 */
  before: CompareImage;
  /** 終わりの側に出す絵。 */
  after: CompareImage;
  /** 仕切りの位置（0〜100。前の絵が見えている割合）。既定 50。 */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** "16 / 9" のような比率。既定 16 / 9。2 つの絵は、この形に合わせて切り抜く。 */
  ratio?: string;
  className?: string;
}

/** 仕切りの初めの位置（真ん中）。 */
const DEFAULT_AT = 50;

/** つまみの印（左右の矢印）。この部品だけが使うので、共有の表（ICONS）には入れない。 */
const GRIP_ICON = 'M7.5 6.5 4 10l3.5 3.5M12.5 6.5 16 10l-3.5 3.5';

/**
 * 前後の比較。U-50。
 *
 * 2 つの絵を重ね、仕切りの位置で見える側を分ける。仕切りは、絵の全体に重ねたネイティブの range
 * （見えない。つまみの見た目は別に描く）で動かす。押す・引く・指・矢印・Home / End と、読み上げ（slider）を、
 * ブラウザに任せられる。前の絵を DOM の先に置き、読み上げの順を「前 → 後」にする。
 */
export function ImageCompare({ label, before, after, value, defaultValue, onValueChange, ratio, className, ...rest }: ImageCompareProps): ReactNode {
  const labels = useLabels();
  const [position, setAt] = useControllable(value, defaultValue ?? DEFAULT_AT, onValueChange);
  // 切り抜き・つまみ（range は自分で 0〜100 に収める）・読み上げが、同じ位置を指すようにする
  const at = Number.isNaN(position) ? DEFAULT_AT : Math.min(100, Math.max(0, position));
  const beforeLabel = before.label ?? labels.compareBefore;
  const afterLabel = after.label ?? labels.compareAfter;
  const style = { '--g-compare-at': `${String(at)}%`, ...(ratio ? { '--g-ratio': ratio } : {}) } as CSSProperties;

  return (
    <div {...domPassthrough(rest, 'ImageCompare')} className={cx('g-image-compare', className)} role="group" aria-label={label} style={style}>
      <img className="g-image-compare-image" src={before.src} alt={before.alt} draggable={false} />
      {/* 札は絵と一緒に隠れる（前の札は、後の絵の下になる。後の札は、切り抜きの中にある） */}
      <span className="g-image-compare-tag" aria-hidden="true">
        {beforeLabel}
      </span>
      <div className="g-image-compare-after">
        <img className="g-image-compare-image" src={after.src} alt={after.alt} draggable={false} />
        <span className="g-image-compare-tag" aria-hidden="true">
          {afterLabel}
        </span>
      </div>
      <span className="g-image-compare-grip" aria-hidden="true">
        <PathIcon d={GRIP_ICON} />
      </span>
      <input
        type="range"
        className="g-image-compare-range"
        min={0}
        max={100}
        step={1}
        value={at}
        aria-label={labels.comparePosition}
        aria-valuetext={labels.compareValue(beforeLabel, afterLabel, at)}
        onChange={(event) => setAt(event.target.valueAsNumber)}
      />
    </div>
  );
}
