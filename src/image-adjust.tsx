import { useId, type ReactNode } from 'react';

import { Button } from './button';
import { useColorFilter } from './internal/color-filter';
import {
  ADJUSTMENT_RANGE,
  IMAGE_FILTERS,
  NO_ADJUSTMENTS,
  type ImageAdjustmentKey,
  type ImageAdjustments,
  type ImageFilter,
  type ImageFilterId,
  type ImageHistogramData,
} from './internal/color-matrix';
import { useControllable } from './internal/controllable';
import { Icon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';
import { usePhrase } from './phrase';
import { ModalSlider } from './slider';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/* -------------------------------------------------------------------------- */
/* ImageAdjustPanel                                                           */
/* -------------------------------------------------------------------------- */

const ALL_CONTROLS: readonly ImageAdjustmentKey[] = ['brightness', 'contrast', 'saturation', 'warmth', 'tint', 'fade', 'sepia'];

export interface ImageAdjustPanelProps extends DataAttributes {
  /** パネルの名前（読み上げ。「色の調整」など）。 */
  label: string;
  /** 調整の値。渡すと制御になる。省いた項目は 0。 */
  value?: Partial<ImageAdjustments>;
  defaultValue?: Partial<ImageAdjustments>;
  /** 変わるたびに、全部の項目が入った値で呼ぶ（出していない項目は、そのまま）。 */
  onValueChange?: (adjustments: ImageAdjustments) => void;
  /** 出すスライダーと、その順。既定は全部。 */
  controls?: readonly ImageAdjustmentKey[];
  disabled?: boolean;
  className?: string;
}

/** 全部の項目が入った値にする。抜けている項目と数でない値は 0、範囲の外の値は端に寄せる（絵に掛ける側と同じ扱い）。 */
function complete(value: Partial<ImageAdjustments>): ImageAdjustments {
  const result = { ...NO_ADJUSTMENTS };
  for (const key of ALL_CONTROLS) {
    const [min, max] = ADJUSTMENT_RANGE[key];
    const raw = value[key] ?? 0;
    result[key] = Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : 0;
  }
  return result;
}

/** 0 を中心にした値は、正に + を付ける（「+20」「-20」「0」）。 */
const signed = (value: number): string => (value > 0 ? `+${String(value)}` : String(value));

/**
 * 色の調整のパネル。U-61。
 *
 * 明るさ・コントラスト・彩度・色温度・色かぶり・フェード・セピアのスライダーを並べる。値（ImageAdjustments）は
 * どれも 0 が「変えない」で、ImagePreview / ImageCropper の adjustments に渡すと画面の絵に、renderImage に渡すと
 * 書き出しに、同じ式で掛かる。スライダーは Modal.Slider（ネイティブの range）なので、キーでも動く。
 */
export function ImageAdjustPanel({ label, value, defaultValue, onValueChange, controls = ALL_CONTROLS, disabled = false, className, ...rest }: ImageAdjustPanelProps): ReactNode {
  const labels = useLabels();
  const base = useId();
  const [given, setCurrent] = useControllable<Partial<ImageAdjustments>>(value, defaultValue ?? NO_ADJUSTMENTS, (next) => onValueChange?.({ ...NO_ADJUSTMENTS, ...next }));
  // スライダー・横の字・知らせる値が、同じ値を指すようにする（スライダーは、自分で範囲に収める）
  const current = complete(given);
  const change = (patch: Partial<ImageAdjustments>): void => setCurrent({ ...current, ...patch });

  return (
    <div {...domPassthrough(rest, 'ImageAdjustPanel')} className={cx('g-adjust', className)} role="group" aria-label={label}>
      {controls.map((key) => {
        const [min, max] = ADJUSTMENT_RANGE[key];
        const id = `${base}-${key}`;
        return (
          <div key={key} className="g-adjust-row">
            <span className="g-adjust-name" id={id}>
              {labels.imageAdjustment(key)}
            </span>
            <ModalSlider
              aria-labelledby={id}
              min={min}
              max={max}
              origin={0}
              value={current[key]}
              onValueChange={(next) => change({ [key]: next })}
              formatValue={min < 0 ? signed : undefined}
              showValue
              disabled={disabled}
            />
          </div>
        );
      })}
      {/* 戻すものが無いときも、押せるままにする（押した後に disabled にすると、フォーカスの行き場が無くなる） */}
      <Button size="sm" className="g-adjust-reset" disabled={disabled} onClick={() => change(Object.fromEntries(controls.map((key) => [key, 0])))}>
        {labels.reset}
      </Button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ImageFilterPicker                                                          */
/* -------------------------------------------------------------------------- */

export interface ImageFilterPickerProps extends DataAttributes {
  /** 見本にする絵（編集している絵）。小さく表示して、それぞれのフィルターを掛けて見せる。 */
  src: string;
  /** 束の名前（読み上げ。「フィルター」など）。 */
  label: string;
  /** 並べるフィルター。既定は組み込みの 7 つ（IMAGE_FILTERS）。自分のフィルターには label を付ける。 */
  filters?: readonly ImageFilter[];
  /** 選んでいるフィルターの id。渡すと制御になる。 */
  value?: string;
  /** 初めに選んでおく id。既定は、並びの 1 つ目。 */
  defaultValue?: string;
  onValueChange?: (id: string, filter: ImageFilter) => void;
  /** 見本の絵を別のオリジンから読むときに渡す。 */
  crossOrigin?: 'anonymous' | 'use-credentials';
  /** 省略すると自動で付く。フォームで送るなら渡す。 */
  name?: string;
  disabled?: boolean;
  className?: string;
}

const isBuiltIn = (id: string): id is ImageFilterId => IMAGE_FILTERS.some((filter) => filter.id === id);

interface FilterOptionProps {
  filter: ImageFilter;
  src: string;
  crossOrigin: 'anonymous' | 'use-credentials' | undefined;
  name: string;
  checked: boolean;
  disabled: boolean;
  onSelect: () => void;
}

/** 選択肢の 1 つ。フィルターごとに SVG のフィルターを置くので、部品を分けている（useColorFilter はフック）。 */
function FilterOption({ filter, src, crossOrigin, name, checked, disabled, onSelect }: FilterOptionProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const color = useColorFilter(filter.adjustments);
  return (
    <label className="g-filter" data-disabled={disabled ? '' : undefined}>
      <input type="radio" className="g-filter-input" name={name} value={filter.id} checked={checked} disabled={disabled} onChange={onSelect} />
      <span className="g-filter-thumb">
        {color.defs}
        {/* 絵は見本（飾り）。名前は、下の語が持つ */}
        <img className="g-filter-image" src={src} alt="" crossOrigin={crossOrigin} draggable={false} style={{ filter: color.filter }} />
        <Icon name="check" className="g-filter-check" />
      </span>
      <span className="g-filter-name">{phrase(filter.label ?? (isBuiltIn(filter.id) ? labels.imageFilter(filter.id) : filter.id))}</span>
    </label>
  );
}

/**
 * フィルターの選択。U-62。
 *
 * 編集している絵を小さく並べて、それぞれにフィルターを掛けて見せる。中身はネイティブの radio
 * （矢印キーでの移動と選択、Tab で束に 1 回だけ止まる）。選んでいることは、色のほかに、印と名前の太さでも示す。
 * 選んだフィルター（onValueChange の 2 つ目）は、ImagePreview / ImageCropper / renderImage の filter に渡す。
 */
export function ImageFilterPicker({ src, label, filters = IMAGE_FILTERS, value, defaultValue, onValueChange, crossOrigin, name, disabled = false, className, ...rest }: ImageFilterPickerProps): ReactNode {
  const base = useId();
  const [selected, setSelected] = useControllable<string | undefined>(value, defaultValue ?? filters[0]?.id, (next) => {
    const filter = filters.find((item) => item.id === next);
    if (next !== undefined && filter) onValueChange?.(next, filter);
  });
  return (
    <div {...domPassthrough(rest, 'ImageFilterPicker')} className={cx('g-filters', className)} role="radiogroup" aria-label={label}>
      {filters.map((filter) => (
        <FilterOption
          key={filter.id}
          filter={filter}
          src={src}
          crossOrigin={crossOrigin}
          name={name ?? base}
          checked={selected === filter.id}
          disabled={disabled}
          onSelect={() => setSelected(filter.id)}
        />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ImageHistogram                                                             */
/* -------------------------------------------------------------------------- */

export interface ImageHistogramProps extends DataAttributes {
  /** 分布（readImageHistogram の結果）。まだ無いときは null（空の箱を出す）。 */
  data: ImageHistogramData | null;
  /** 図の名前（読み上げ。「ヒストグラム」など）。 */
  label: string;
  /** 'luma'（既定）は輝度の 1 本。'rgb' は赤・緑・青を重ねる。 */
  channels?: 'luma' | 'rgb';
  className?: string;
}

/** 図の座標。横は 0〜255 の段、縦は 0〜100。 */
const LEVELS = 256;
const HEIGHT = 100;

/** 段ごとの数を、階段の形の面にする。peak が、図の上の端。 */
function areaPath(bins: readonly number[], peak: number): string {
  let path = `M0 ${String(HEIGHT)}`;
  for (let level = 0; level < LEVELS; level += 1) {
    const top = HEIGHT - Math.round(Math.min(1, (bins[level] ?? 0) / peak) * HEIGHT * 10) / 10;
    path += `V${String(top)}H${String(level + 1)}`;
  }
  return `${path}V${String(HEIGHT)}Z`;
}

/** 両端（0 と 255）を除いた中での最大。真っ黒・真っ白に潰れた画素の山で、ほかが見えなくならないようにする。 */
function peakOf(channels: readonly (readonly number[])[]): number {
  const inner = Math.max(...channels.map((bins) => Math.max(...bins.slice(1, LEVELS - 1))));
  return inner > 0 ? inner : Math.max(...channels.map((bins) => Math.max(...bins)));
}

/** 輝度で見た、暗い所・中間・明るい所の割合（百分率。足して 100）。 */
function shares(data: ImageHistogramData): { shadows: number; midtones: number; highlights: number } {
  const sum = (from: number, to: number): number => data.luma.slice(from, to).reduce((total, count) => total + count, 0);
  // 丸めた 2 つを足すと 100 を越えることがある（50.5 と 49.5）。後の割合は、残りの中に収める（負にしない）
  const shadows = Math.min(100, Math.round((sum(0, 85) / data.total) * 100));
  const midtones = Math.min(100 - shadows, Math.round((sum(85, 170) / data.total) * 100));
  return { shadows, midtones, highlights: 100 - shadows - midtones };
}

/**
 * ヒストグラム（明るさの分布）。U-64。
 *
 * 横が暗い（左）〜明るい（右）、縦がその明るさの画素の多さ。数えるのは readImageHistogram で、この部品は描くだけ
 * （サーバーで数えた分布も渡せる）。図は絵として読ませ（role="img"）、暗い所・中間・明るい所の割合を説明に添える。
 * 明るさの軸は、文書の向き（右から左）でも入れ替えない。
 */
export function ImageHistogram({ data, label, channels = 'luma', className, ...rest }: ImageHistogramProps): ReactNode {
  const labels = useLabels();
  const summaryId = useId();
  const drawn = data && data.total > 0 ? data : null;
  const lines: readonly { id: string; bins: readonly number[] }[] = !drawn
    ? []
    : channels === 'rgb'
      ? [
          { id: 'red', bins: drawn.red },
          { id: 'green', bins: drawn.green },
          { id: 'blue', bins: drawn.blue },
        ]
      : [{ id: 'luma', bins: drawn.luma }];
  const peak = peakOf(lines.map((line) => line.bins));
  // 山が無い（段がどれも 0）と、高さを決められない（0 で割る）。線は出さない
  const drawnLines = peak > 0 ? lines : [];
  return (
    <div {...domPassthrough(rest, 'ImageHistogram')} className={cx('g-histogram', className)} role="img" aria-label={label} aria-describedby={drawn ? summaryId : undefined}>
      <svg className="g-histogram-chart" viewBox={`0 0 ${String(LEVELS)} ${String(HEIGHT)}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        {drawnLines.map((line) => (
          <path key={line.id} className="g-histogram-area" data-channel={line.id} d={areaPath(line.bins, peak)} />
        ))}
      </svg>
      {drawn ? (
        <p id={summaryId} hidden>
          {labels.histogramSummary(shares(drawn))}
        </p>
      ) : null}
    </div>
  );
}
