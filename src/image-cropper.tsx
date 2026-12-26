import { useEffect, useId, useReducer, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';

import { Button, IconButton } from './button';
import { ModalField } from './fields';
import { ModalNumberField } from './inputs';
import { useColorFilter } from './internal/color-filter';
import type { ImageAdjustments, ImageFilter } from './internal/color-matrix';
import { useControllable } from './internal/controllable';
import {
  conformCrop,
  cropLimits,
  cropPixels,
  displayedSize,
  flipCrop,
  FULL_CROP,
  moveCrop,
  resizeCrop,
  rotateCrop,
  setCropPixels,
  type CropEdge,
  type CropPixels,
  type ImageCrop,
} from './internal/crop';
import { PathIcon } from './internal/icons';
import { rotatedImageStyle, useNaturalSize } from './internal/image-stage';
import { useLiveStatus } from './internal/live-status';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';
import { Tooltip } from './overlay';
import { Toolbar } from './toolbar';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface ImageCropperProps extends DataAttributes {
  src: string;
  /** 絵の代替テキスト。B-08。 */
  alt: string;
  /** 切り抜きの名前（読み上げ。「プロフィール画像の切り抜き」など）。 */
  label: string;
  /** 切り抜きの値。渡すと制御になる。 */
  value?: ImageCrop;
  /** 初めの値。既定は絵の全体（aspect があれば、その比率で収まる最大の枠）。 */
  defaultValue?: ImageCrop;
  /**
   * 値が変わったとき。reason は、人が動かした（'input'）か、比率と絵の中に収めるために部品が直した（'conform'）か。
   * 元に戻す履歴を持つなら、'input' だけを積む（'conform' は、比率を替えたとき・絵が読めたときに、人が触らなくても起きる）。
   */
  onValueChange?: (crop: ImageCrop, reason: 'input' | 'conform') => void;
  /** 幅 ÷ 高さ（画素での比）。渡すと、枠の比率を固定する（1 は正方形、16 / 9 など）。 */
  aspect?: number;
  /** 枠の形。'round' は丸く見せる（アバター向け。値は四角のまま）。既定 'rect'。 */
  shape?: 'rect' | 'round';
  /** 枠の最小の大きさ（元の絵の画素）。既定 16。 */
  minSize?: number;
  /** 回すボタンを出すか。既定 true。 */
  rotate?: boolean;
  /** 反転のボタンを出すか。既定 true。 */
  flip?: boolean;
  /** 位置と大きさの数値の欄を出すか。既定 true。引かずに操作する手段なので、消すなら代わりを用意する。 */
  fields?: boolean;
  /** 絵に掛けて見せる色の調整（ImageAdjustPanel の値）。切り抜きの値は変えない。 */
  adjustments?: Partial<ImageAdjustments>;
  /** 絵に掛けて見せるフィルター（ImageFilterPicker の値）。 */
  filter?: ImageFilter;
  /** 絵を別のオリジンから読むときに渡す。書き出し（renderImage）に同じ絵を使うなら要る。 */
  crossOrigin?: 'anonymous' | 'use-credentials';
  className?: string;
}

/** 回す・反転の印。この部品だけが使うので、共有の表（ICONS）には入れない。 */
const ROTATE_LEFT_ICON = 'M4.5 4.5v4h4M5 8.5A6 6 0 1 1 4.6 12.5';
const ROTATE_RIGHT_ICON = 'M15.5 4.5v4h-4M15 8.5A6 6 0 1 0 15.4 12.5';
const FLIP_HORIZONTAL_ICON = 'M10 3.5v13M7.5 6 3.5 14.5h4V6ZM12.5 6l4 8.5h-4V6Z';
const FLIP_VERTICAL_ICON = 'M3.5 10h13M6 7.5l8.5-4v4H6ZM6 12.5l8.5 4v-4H6Z';

/** つまみ。左上から時計回り（Tab の順）。 */
const HANDLES: readonly { id: string; edge: CropEdge }[] = [
  { id: 'nw', edge: { h: -1, v: -1 } },
  { id: 'n', edge: { h: 0, v: -1 } },
  { id: 'ne', edge: { h: 1, v: -1 } },
  { id: 'e', edge: { h: 1, v: 0 } },
  { id: 'se', edge: { h: 1, v: 1 } },
  { id: 's', edge: { h: 0, v: 1 } },
  { id: 'sw', edge: { h: -1, v: 1 } },
  { id: 'w', edge: { h: -1, v: 0 } },
];

const FIELDS: readonly (keyof CropPixels)[] = ['x', 'y', 'width', 'height'];

const percent = (value: number): string => `${String(value * 100)}%`;

/** キーの 1 回で動く量（絵に対する割合）。Shift で大きく動かす。 */
const STEP = 0.01;
const BIG_STEP = 0.1;

/** 枠の最小の大きさの既定（元の絵の画素）。 */
const DEFAULT_MIN_SIZE = 16;

const sameCrop = (a: ImageCrop, b: ImageCrop): boolean =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height && a.rotate === b.rotate && a.flipX === b.flipX && a.flipY === b.flipY;

interface Drag {
  pointerId: number;
  startX: number;
  startY: number;
  boxWidth: number;
  boxHeight: number;
  from: ImageCrop;
  edge: CropEdge | null;
}

/**
 * 画像の切り抜き・回転・反転。U-60。
 *
 * 絵の上の枠を、掴んで動かし、角と辺のつまみで大きさを変える。枠とつまみはボタンで、矢印キーでも動く
 * （Shift で大きく）。引かずに操作する手段として、位置と大きさの数値の欄を持つ。回転は 90 度ずつ。
 * 値（ImageCrop）は、回して反転した後の絵に対する割合なので、絵の画素数や画面の大きさに依らない。
 * 画素の範囲は cropPixels で、切り抜いた絵は renderImage で得る。
 */
export function ImageCropper({
  src,
  alt,
  label,
  value,
  defaultValue,
  onValueChange,
  aspect,
  shape = 'rect',
  minSize = DEFAULT_MIN_SIZE,
  rotate = true,
  flip = true,
  fields = true,
  adjustments,
  filter,
  crossOrigin,
  className,
  ...rest
}: ImageCropperProps): ReactNode {
  const labels = useLabels();
  const hintId = useId();
  // 縛りに合わせて直している間だけ true（知らせるときの reason を決める）
  const conforming = useRef(false);
  const [crop, setCrop] = useControllable<ImageCrop>(value, defaultValue ?? FULL_CROP, (next) => onValueChange?.(next, conforming.current ? 'conform' : 'input'));
  const { ref: imageRef, natural, onLoad } = useNaturalSize(src);
  const color = useColorFilter(adjustments, filter);
  const [dragging, setDragging] = useState(false);
  const [status, tell] = useLiveStatus();
  const [draft, setDraft] = useState<{ field: keyof CropPixels; value: number | null } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  // 読み上げを頼んだ変更（変える前の値）。頼んだら、利用側が値を変えなくても 1 回描き直して、受け入れられたかを見る
  const asked = useRef<ImageCrop | null>(null);
  const [, recheck] = useReducer((turn: number) => turn + 1, 0);
  const shownSrc = useRef(src);

  // 丸い枠は、正方形でだけ円になる
  const ratio = shape === 'round' ? 1 : aspect;
  // 下限は 1 画素（0 や負の数では、枠が潰れる・裏返る）。数でなければ、既定に戻す
  const least = Number.isNaN(minSize) ? DEFAULT_MIN_SIZE : Math.max(1, minSize);
  const size = natural ? displayedSize(crop.rotate, natural) : null;
  const limits = size ? cropLimits(ratio, least, size) : null;
  const shown = limits ? conformCrop(crop, limits) : crop;
  const pixels = natural ? cropPixels(shown, natural.width, natural.height) : null;

  // 縛り（比率・絵の中）に合わない値は、合う値に直して知らせる。比率を替えたとき・絵が読めたときに起きる
  const mismatch = shown !== crop;
  useEffect(() => {
    if (!mismatch) return;
    conforming.current = true;
    setCrop(shown);
    conforming.current = false;
    // 直すのは、値か縛りが変わったときだけ（利用側が値を受け取らなくても、描くたびには知らせない）
  }, [mismatch, crop.x, crop.y, crop.width, crop.height, limits?.ratio, limits?.minWidth, limits?.minHeight]);

  // 読み上げるのは、値が実際に変わったのを見てから（いまの枠を言う）。利用側が受け入れなかったら、何も言わない
  useEffect(() => {
    const from = asked.current;
    asked.current = null;
    if (from && pixels && !sameCrop(from, crop)) tell(labels.cropStatus(pixels));
  });

  // 値を部品が持っているときは、絵を替えたら初めの値に戻す（前の絵の枠・回転・反転を、次の絵に持ち越さない）
  useEffect(() => {
    if (shownSrc.current === src) return;
    shownSrc.current = src;
    setDraft(null);
    const initial = defaultValue ?? FULL_CROP;
    if (value !== undefined || sameCrop(crop, initial)) return;
    conforming.current = true;
    setCrop(initial);
    conforming.current = false;
  }, [src]);

  /** 変えた値を知らせる。キーとボタンでは、結果を読み上げる。 */
  const commit = (next: ImageCrop, announce: boolean): void => {
    if (announce) {
      asked.current = crop;
      recheck();
    }
    setCrop(next);
  };

  const dragHandlers = (edge: CropEdge | null): { onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void; onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => void; onPointerUp: () => void; onPointerCancel: () => void; onLostPointerCapture: () => void } => {
    const end = (): void => {
      drag.current = null;
      setDragging(false);
    };
    return {
      onPointerDown: (event) => {
        const box = stageRef.current?.getBoundingClientRect();
        if (event.button !== 0 || !box || box.width === 0 || box.height === 0) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, boxWidth: box.width, boxHeight: box.height, from: shown, edge };
        setDragging(true);
      },
      onPointerMove: (event) => {
        const state = drag.current;
        if (!state || state.pointerId !== event.pointerId || !limits) return;
        // 掴んだときの枠から計算する（動いたぶんを足していくと、端で止まった後にずれが残る）
        const dx = (event.clientX - state.startX) / state.boxWidth;
        const dy = (event.clientY - state.startY) / state.boxHeight;
        commit(state.edge ? resizeCrop(state.from, state.edge, dx, dy, limits) : moveCrop(state.from, dx, dy), false);
      },
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
    };
  };

  const onKeyDown =
    (edge: CropEdge | null) =>
    (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
      if (!limits || event.altKey || event.ctrlKey || event.metaKey) return;
      const step = event.shiftKey ? BIG_STEP : STEP;
      const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
      const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
      if (dx === 0 && dy === 0) return;
      // ページを送らせない（つまみが動かさない向きの矢印も、何もしないで飲む）
      event.preventDefault();
      if (edge === null) commit(moveCrop(shown, dx, dy), true);
      else if (limits.ratio !== null || (dx !== 0 && edge.h !== 0) || (dy !== 0 && edge.v !== 0)) commit(resizeCrop(shown, edge, dx, dy, limits), true);
    };

  /** 回した後の向きでの縛りに合わせる（比率を固定している間に回すと、枠の比率が逆になるため）。 */
  const settle = (next: ImageCrop): ImageCrop => (natural ? conformCrop(next, cropLimits(ratio, least, displayedSize(next.rotate, natural))) : next);

  const fieldLabels: Record<keyof CropPixels, string> = { x: labels.cropLeft, y: labels.cropTop, width: labels.cropWidth, height: labels.cropHeight };
  const fieldMax = (field: keyof CropPixels): number => {
    if (!size || !pixels) return 0;
    if (field === 'x') return size.width - pixels.width;
    if (field === 'y') return size.height - pixels.height;
    return field === 'width' ? size.width - pixels.x : size.height - pixels.y;
  };

  const stageStyle = size ? ({ '--g-crop-ratio': String(size.width / size.height) } as CSSProperties) : undefined;
  const imageStyle: CSSProperties = { ...(natural ? rotatedImageStyle(shown, natural) : null), filter: color.filter };
  const tool = (name: string, icon: string, next: () => ImageCrop): ReactNode => (
    <Tooltip content={name}>
      <IconButton label={name} onClick={() => commit(settle(next()), true)}>
        <PathIcon d={icon} />
      </IconButton>
    </Tooltip>
  );

  return (
    <div {...domPassthrough(rest, 'ImageCropper')} className={cx('g-cropper', className)} role="group" aria-label={label} data-shape={shape === 'round' ? 'round' : undefined}>
      <div ref={stageRef} className="g-cropper-stage" style={stageStyle} data-loading={natural ? undefined : ''} data-dragging={dragging ? '' : undefined}>
        {color.defs}
        <img ref={imageRef} className="g-cropper-image" src={src} alt={alt} crossOrigin={crossOrigin} draggable={false} style={imageStyle} onLoad={onLoad} />
        {limits ? (
          <div className="g-cropper-frame" style={{ left: percent(shown.x), top: percent(shown.y), width: percent(shown.width), height: percent(shown.height) }}>
            <button type="button" className="g-cropper-move" aria-label={labels.cropArea} aria-describedby={hintId} {...dragHandlers(null)} onKeyDown={onKeyDown(null)} />
            {HANDLES.filter(({ edge }) => limits.ratio === null || (edge.h !== 0 && edge.v !== 0)).map(({ id, edge }) => (
              <button
                key={id}
                type="button"
                {...dragHandlers(edge)}
                className="g-cropper-handle"
                data-edge={id}
                aria-label={labels.cropHandle(edge.v === -1 ? 'top' : edge.v === 1 ? 'bottom' : null, edge.h === -1 ? 'left' : edge.h === 1 ? 'right' : null)}
                aria-describedby={hintId}
                onKeyDown={onKeyDown(edge)}
              />
            ))}
          </div>
        ) : null}
      </div>
      <p id={hintId} hidden>
        {labels.cropKeys}
      </p>
      {status}
      <Toolbar label={labels.cropTools} className="g-cropper-tools">
        {rotate ? tool(labels.rotateLeft, ROTATE_LEFT_ICON, () => rotateCrop(shown, -1)) : null}
        {rotate ? tool(labels.rotateRight, ROTATE_RIGHT_ICON, () => rotateCrop(shown, 1)) : null}
        {flip ? tool(labels.flipHorizontal, FLIP_HORIZONTAL_ICON, () => flipCrop(shown, 'horizontal')) : null}
        {flip ? tool(labels.flipVertical, FLIP_VERTICAL_ICON, () => flipCrop(shown, 'vertical')) : null}
        <Button size="sm" className="g-cropper-reset" onClick={() => commit(settle(FULL_CROP), true)}>
          {labels.reset}
        </Button>
      </Toolbar>
      {fields && size && limits && pixels ? (
        // 範囲に入らない値（打っている途中の「1」など）は欄に残して、枠へは端に寄せた値を映す。欄を離れたら、枠の値に戻す
        <div className="g-cropper-fields" role="group" aria-label={labels.cropFields} onBlur={() => setDraft(null)}>
          {FIELDS.map((field) => (
            // いつも値が入っている欄なので、「任意」の印は出さない
            <ModalField key={field} label={fieldLabels[field]} required requiredBadge={false}>
              {(control) => (
                <ModalNumberField
                  {...control}
                  unit="px"
                  min={field === 'width' || field === 'height' ? 1 : 0}
                  max={fieldMax(field)}
                  value={draft?.field === field ? draft.value : pixels[field]}
                  onValueChange={(next) => {
                    const applied = next === null ? shown : setCropPixels(shown, field, next, size, limits);
                    // 打った値がそのまま入ったら、欄は枠の値を見せる（＋ − のボタンでは、欄にフォーカスが無いこともある）
                    setDraft(natural && cropPixels(applied, natural.width, natural.height)[field] === next ? null : { field, value: next });
                    if (applied !== shown) commit(applied, false);
                  }}
                />
              )}
            </ModalField>
          ))}
        </div>
      ) : null}
    </div>
  );
}
