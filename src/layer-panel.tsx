import { useId, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';

import { IconButton } from './button';
import { InlineEdit } from './inline-edit';
import { useControllable } from './internal/controllable';
import { Icon, PathIcon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';
import { Tooltip } from './overlay';
import { ModalSlider } from './slider';
import { SortableList } from './sortable';

/** レイヤー。絵そのものは持たない（重ねて書き出すときは、flattenLayers に絵を添えて渡す）。 */
export interface ImageLayer {
  id: string;
  name: string;
  /** 既定 true。 */
  visible?: boolean;
  /** 既定 false。ロックしたレイヤーは、名前と不透明度を変えられない（表示と並びは変えられる）。 */
  locked?: boolean;
  /** 不透明度（0〜100）。既定 100。 */
  opacity?: number;
  /** 小さな見本の絵の URL。 */
  thumbnail?: string;
}

/** 何が変わったか。履歴に名前を付けるときなどに使う。 */
export type LayerChange = { type: 'reorder'; id: string; from: number; to: number } | { type: 'visible' | 'locked' | 'opacity' | 'name'; id: string };

export interface LayerPanelProps<T extends ImageLayer = ImageLayer> extends DataAttributes {
  /** 一覧の名前（読み上げ。「レイヤー」など）。 */
  label: string;
  /** レイヤーの並び。先頭が手前。ImageLayer に、自分の値（絵・合成の仕方など）を足した型でもよい。 */
  layers: readonly T[];
  /** 変えたとき。next は変えた後の並び。受け取って layers を更新する（部品は並びを持たない）。不透明度は、引いている間も動くたびに呼ぶ。 */
  onLayersChange: (next: T[], change: LayerChange) => void;
  /** 選んでいるレイヤーの id。渡すと制御になる。 */
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  onSelectedChange?: (id: string) => void;
  /** 全部の操作を止める。 */
  disabled?: boolean;
  className?: string;
}

/** 印。この部品だけが使うので、共有の表（ICONS）には入れない。 */
const EYE_OFF_ICON = 'M2.5 10s2.75-5 7.5-5 7.5 5 7.5 5-2.75 5-7.5 5-7.5-5-7.5-5ZM3.5 3.5l13 13';
const LOCK_BODY = 'M5.5 9h9a1 1 0 0 1 1 1v5.5a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1Z';
const LOCKED_ICON = `${LOCK_BODY}M7 9V6.5a3 3 0 0 1 6 0V9`;
const UNLOCKED_ICON = `${LOCK_BODY}M7 9V6.5a3 3 0 0 1 5.7-1.3`;

const percent = (value: number): string => `${String(value)}%`;

/** スライダーに見せる不透明度。持たない・数でないときは 100（flattenLayers が描くのと同じ扱い）、範囲の外は端に寄せる。 */
const shownOpacity = (opacity: number | undefined): number => (opacity === undefined || Number.isNaN(opacity) ? 100 : Math.min(100, Math.max(0, opacity)));

/** 行の中の、押せるもの。行の余白を押したときだけ、レイヤーを選ぶ。 */
const INTERACTIVE = 'button, input, textarea, a';

/**
 * レイヤーの一覧。U-65。
 *
 * 選ぶ・表示を切り替える・ロックする・並べ替える・名前を変える・不透明度を変える。並べ替えは SortableList
 * （掴んで引く・メニュー・Alt + 矢印）、名前は InlineEdit、不透明度は Modal.Slider。値（ImageLayer の並び）は
 * 利用側が持ち、変えるたびに、変えた後の並びを onLayersChange で受け取る。先頭が手前。
 */
export function LayerPanel<T extends ImageLayer>({ label, layers, onLayersChange, selectedId, defaultSelectedId, onSelectedChange, disabled = false, className, ...rest }: LayerPanelProps<T>): ReactNode {
  const labels = useLabels();
  const opacityId = useId();
  const [chosen, setChosen] = useControllable<string | null>(selectedId, defaultSelectedId ?? null, (next) => {
    if (next !== null) onSelectedChange?.(next);
  });
  const selected = layers.find((layer) => layer.id === chosen);
  const patch = (id: string, part: Partial<ImageLayer>, type: 'visible' | 'locked' | 'opacity' | 'name'): void =>
    onLayersChange(
      layers.map((layer) => (layer.id === id ? { ...layer, ...part } : layer)),
      { type, id },
    );

  const row = (layer: T): ReactNode => {
    const visible = layer.visible !== false;
    const locked = layer.locked === true;
    const toggle = (name: string, pressed: boolean, icon: ReactNode, onClick: () => void): ReactNode => (
      <Tooltip content={name}>
        <IconButton label={name} size="sm" aria-pressed={pressed} disabled={disabled} onClick={onClick}>
          {icon}
        </IconButton>
      </Tooltip>
    );
    return (
      <div
        className="g-layer"
        data-selected={layer.id === chosen ? '' : undefined}
        data-hidden={visible ? undefined : ''}
        // 行の余白を押しても選べる（マウスと指の近道。キーでは、見本のボタンで選ぶ）
        onClick={(event: ReactMouseEvent<HTMLDivElement>) => {
          if (!disabled && !(event.target as Element).closest(INTERACTIVE)) setChosen(layer.id);
        }}
      >
        <button type="button" className="g-layer-select" aria-label={labels.layerSelect(layer.name)} aria-pressed={layer.id === chosen} disabled={disabled} onClick={() => setChosen(layer.id)}>
          {layer.thumbnail ? <img className="g-layer-thumb" src={layer.thumbnail} alt="" draggable={false} /> : <span className="g-layer-thumb" />}
        </button>
        <InlineEdit
          className="g-layer-name"
          label={labels.layerName}
          value={layer.name}
          readOnly={locked || disabled}
          onSave={(name) => {
            const trimmed = name.trim();
            if (trimmed === '') return { error: labels.layerNameRequired };
            if (trimmed !== layer.name) patch(layer.id, { name: trimmed }, 'name');
            return undefined;
          }}
        />
        {toggle(labels.layerShow(layer.name), visible, visible ? <Icon name="eye" /> : <PathIcon d={EYE_OFF_ICON} />, () => patch(layer.id, { visible: !visible }, 'visible'))}
        {toggle(labels.layerLock(layer.name), locked, <PathIcon d={locked ? LOCKED_ICON : UNLOCKED_ICON} />, () => patch(layer.id, { locked: !locked }, 'locked'))}
      </div>
    );
  };

  return (
    <div {...domPassthrough(rest, 'LayerPanel')} className={className ? `g-layers ${className}` : 'g-layers'}>
      <div className="g-adjust-row">
        <span className="g-adjust-name" id={opacityId}>
          {labels.layerOpacity}
        </span>
        <ModalSlider
          aria-labelledby={opacityId}
          min={0}
          max={100}
          value={shownOpacity(selected?.opacity)}
          onValueChange={(next) => {
            if (selected) patch(selected.id, { opacity: next }, 'opacity');
          }}
          formatValue={percent}
          showValue
          // 選んでいない・ロックしている間は、変えられない
          disabled={disabled || !selected || selected.locked === true}
        />
      </div>
      <SortableList
        label={label}
        items={layers}
        itemKey={(layer) => layer.id}
        itemLabel={(layer) => layer.name}
        renderItem={row}
        onReorder={(next, move) => onLayersChange(next, { type: 'reorder', id: move.id, from: move.from, to: move.to })}
        disabled={disabled}
      />
    </div>
  );
}
