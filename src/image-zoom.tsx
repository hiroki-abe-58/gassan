import { useEffect, useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';

import { IconButton } from './button';
import { useControllable } from './internal/controllable';
import { Icon, PathIcon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useEvent } from './internal/use-event';
import { useLabels } from './labels';
import { ScrollArea } from './scroll-area';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface ImageZoomProps extends DataAttributes {
  src: string;
  /** 代替テキスト。B-08。 */
  alt: string;
  /** 絵の大きさ（px）。比率を決める。渡すと、読み込む前から場所を確保する（B-09）。省略すると、読み込んだ絵から決める。 */
  width?: number;
  height?: number;
  /** 拡大率（器に収めた大きさが 1）。渡すと、利用側が持つ。 */
  scale?: number;
  defaultScale?: number;
  onScaleChange?: (scale: number) => void;
  /** 拡大の上限。既定 4。 */
  maxScale?: number;
  className?: string;
}

/** 拡大の上限の既定。 */
const DEFAULT_MAX_SCALE = 4;
/** ボタンとキーの 1 段。 */
const STEP = 1.5;
/** 2 度押しで行き来する拡大率。 */
const DOUBLE = 2;
/** Ctrl とホイールの 1 px あたりの変化（指数）。1 度に変える量は ±50px 分まで（ホイールの 1 段で約 1.65 倍）。 */
const WHEEL_RATE = 0.01;
const WHEEL_LIMIT = 50;
/** 読み込むまで・大きさを渡されないときの比率。 */
const FALLBACK_RATIO = 4 / 3;
/** 拡大している間、窓を送るのに使うキー。外側（ビューアの「前へ・次へ」など）には渡さない。 */
const SCROLL_KEYS: ReadonlySet<string> = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', ' ']);

/** 「器に収める」印。この部品だけが使うので、共有の表（ICONS）には入れない。 */
const FIT_ICON = 'M4.5 8V5.5a1 1 0 0 1 1-1H8M12 4.5h2.5a1 1 0 0 1 1 1V8M15.5 12v2.5a1 1 0 0 1-1 1H12M8 15.5H5.5a1 1 0 0 1-1-1V12M8 8h4v4H8Z';

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

interface Point {
  x: number;
  y: number;
}

/** 拡大の前後で動かさない点。絵の中の割合と、窓の中の位置（px）で持つ。 */
interface Anchor {
  fx: number;
  fy: number;
  ax: number;
  ay: number;
}

const spanOf = (a: Touch, b: Touch): number => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

/** 読み込んだ絵の比率。まだ読めていなければ null。 */
const ratioOf = (image: HTMLImageElement | null): number | null =>
  image && image.naturalWidth > 0 && image.naturalHeight > 0 ? image.naturalWidth / image.naturalHeight : null;

/**
 * 拡大できる画像。U-48。
 *
 * 絵は、送れる窓（ScrollArea）の中に置き、拡大は絵の大きさを変えるだけにする。動かすのはブラウザのスクロールに任せる
 * （指・ホイール・トラックパッド・キー・バー・慣性が、そのまま効く。transform を自分で積むと、その全部を作り直すことになる）。
 * 拡大と縮小は、ボタン・キー（+ / - / 0）・2 度押し・Ctrl とホイール（トラックパッドのつまむ動き）・2 本指でできる。
 * つまむ・引くにはボタンとスクロールの代わりがある（WCAG 2.5.1 / 2.5.7）。
 */
export function ImageZoom({ src, alt, width, height, scale: scaleProp, defaultScale, onScaleChange, maxScale = DEFAULT_MAX_SCALE, className, ...rest }: ImageZoomProps): ReactNode {
  const labels = useLabels();
  const viewRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [value, setScale] = useControllable(scaleProp, defaultScale ?? 1, onScaleChange);
  // 上限は 1 以上（器より小さくしない）。数でない上限は既定に、数でない拡大率は 1 に戻す（表示・読み上げ・CSS の変数をそろえる）
  const top = Number.isNaN(maxScale) ? DEFAULT_MAX_SCALE : Math.max(1, maxScale);
  const scale = Number.isNaN(value) ? 1 : clamp(value, 1, top);
  const [natural, setNatural] = useState<number | null>(null);
  const ratio = width && height ? width / height : (natural ?? FALLBACK_RATIO);

  // 続けて来る合図（ホイール・2 本指）は、描き直す前に次が来る。最後に頼んだ拡大率を覚えておき、そこから重ねる。
  // 描くたびに、実際の拡大率に合わせ直す。頼んだら、利用側が値を変えなくても 1 回描き直す（受け入れられなかった拡大を、積み上げない）
  const target = useRef(scale);
  target.current = scale;
  const [, recheck] = useReducer((turn: number) => turn + 1, 0);
  const pending = useRef<Anchor | null>(null);
  /** 前に描いたときの拡大率。 */
  const shown = useRef(scale);

  // 描く前に読み込みが終わっていた絵（キャッシュ・サーバーで描いた HTML）は、load の合図が来ない
  useEffect(() => {
    const loaded = ratioOf(imageRef.current);
    if (loaded !== null) setNatural(loaded);
  }, [src]);

  /** point（画面の座標。省略すると窓の中央）の下の絵を動かさずに、拡大率を変える。 */
  const zoomTo = useEvent((next: number, point?: Point): void => {
    const view = viewRef.current;
    const image = imageRef.current;
    const wanted = clamp(next, 1, top);
    if (!view || !image || wanted === target.current) return;
    const box = view.getBoundingClientRect();
    const rect = image.getBoundingClientRect();
    const x = point?.x ?? box.left + box.width / 2;
    const y = point?.y ?? box.top + box.height / 2;
    pending.current = {
      fx: rect.width > 0 ? clamp((x - rect.left) / rect.width, 0, 1) : 0.5,
      fy: rect.height > 0 ? clamp((y - rect.top) / rect.height, 0, 1) : 0.5,
      ax: x - box.left,
      ay: y - box.top,
    };
    target.current = wanted;
    recheck();
    setScale(wanted);
  });
  const zoomBy = useEvent((factor: number, point?: Point): void => zoomTo(target.current * factor, point));

  // 絵の大きさが変わった後、覚えておいた点が同じ場所に来るように送る。
  // 拡大率が変わらなかった描き直し（利用側が受け入れなかった）では、覚えた点を捨てる（後の、関係のない変化で使わない）
  useLayoutEffect(() => {
    const anchor = pending.current;
    const view = viewRef.current;
    const image = imageRef.current;
    pending.current = null;
    if (shown.current === scale) return;
    shown.current = scale;
    if (!anchor || !view || !image) return;
    view.scrollLeft = image.offsetLeft + anchor.fx * image.offsetWidth - anchor.ax;
    view.scrollTop = image.offsetTop + anchor.fy * image.offsetHeight - anchor.ay;
  });

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return undefined;

    // ふつうのホイールは窓を送る（ブラウザのまま）。Ctrl / ⌘ と一緒のときだけ拡大する（トラックパッドのつまむ動きは、Ctrl つきで届く）
    const onWheel = (event: WheelEvent): void => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      zoomBy(Math.exp(-clamp(delta, -WHEEL_LIMIT, WHEEL_LIMIT) * WHEEL_RATE), { x: event.clientX, y: event.clientY });
    };

    // 2 本指。指の間の長さの比で拡大し、2 本の真ん中を動かさない。1 本指は窓を送る（ブラウザのまま）
    let pinch: { span: number; scale: number } | null = null;
    const onTouchStart = (event: TouchEvent): void => {
      const [a, b] = [event.touches.item(0), event.touches.item(1)];
      pinch = event.touches.length === 2 && a && b ? { span: spanOf(a, b), scale: target.current } : null;
    };
    const onTouchMove = (event: TouchEvent): void => {
      const [a, b] = [event.touches.item(0), event.touches.item(1)];
      if (!pinch || pinch.span === 0 || event.touches.length !== 2 || !a || !b) return;
      event.preventDefault();
      zoomTo(pinch.scale * (spanOf(a, b) / pinch.span), { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
    };
    const onTouchEnd = (): void => {
      pinch = null;
    };

    // マウスで掴んで動かす。動きと離す合図は window で受ける（窓の外へ出ても続き、外で離しても終わる）
    let dragMove: ((event: PointerEvent) => void) | null = null;
    const endDrag = (): void => {
      if (!dragMove) return;
      window.removeEventListener('pointermove', dragMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      dragMove = null;
    };
    const onPointerDown = (event: PointerEvent): void => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || target.current === 1) return;
      endDrag();
      const from = { x: event.clientX, y: event.clientY, left: view.scrollLeft, top: view.scrollTop };
      dragMove = (moved: PointerEvent): void => {
        view.scrollLeft = from.left - (moved.clientX - from.x);
        view.scrollTop = from.top - (moved.clientY - from.y);
      };
      window.addEventListener('pointermove', dragMove);
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
    };

    const onDoubleClick = (event: MouseEvent): void => zoomTo(target.current > 1 ? 1 : DOUBLE, { x: event.clientX, y: event.clientY });

    view.addEventListener('wheel', onWheel, { passive: false });
    view.addEventListener('touchstart', onTouchStart, { passive: true });
    view.addEventListener('touchmove', onTouchMove, { passive: false });
    view.addEventListener('touchend', onTouchEnd);
    view.addEventListener('touchcancel', onTouchEnd);
    view.addEventListener('pointerdown', onPointerDown);
    view.addEventListener('dblclick', onDoubleClick);
    return () => {
      endDrag();
      view.removeEventListener('wheel', onWheel);
      view.removeEventListener('touchstart', onTouchStart);
      view.removeEventListener('touchmove', onTouchMove);
      view.removeEventListener('touchend', onTouchEnd);
      view.removeEventListener('touchcancel', onTouchEnd);
      view.removeEventListener('pointerdown', onPointerDown);
      view.removeEventListener('dblclick', onDoubleClick);
    };
  }, [zoomTo, zoomBy]);

  // フォーカスが中にある間だけ効くキー（WCAG 2.1.4）
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '+' || event.key === '=') zoomBy(STEP);
    else if (event.key === '-') zoomBy(1 / STEP);
    else if (event.key === '0') zoomTo(1);
    else {
      if (scale > 1 && event.target === viewRef.current && SCROLL_KEYS.has(event.key)) event.stopPropagation();
      return;
    }
    event.preventDefault();
  };

  const percent = Math.round(scale * 100);
  return (
    <div
      {...domPassthrough(rest, 'ImageZoom')}
      className={cx('g-zoom', className)}
      data-zoomed={scale > 1 ? '' : undefined}
      style={{ '--g-zoom-ratio': ratio, '--g-zoom-scale': scale } as CSSProperties}
      onKeyDown={handleKeyDown}
    >
      <ScrollArea ref={viewRef} orientation="both" label={labels.zoomView} className="g-zoom-view" viewportClassName="g-zoom-canvas">
        <img ref={imageRef} className="g-zoom-image" src={src} alt={alt} width={width} height={height} draggable={false} decoding="async" onLoad={(event) => setNatural(ratioOf(event.currentTarget))} />
      </ScrollArea>
      <div className="g-zoom-tools">
        <IconButton size="sm" label={labels.zoomOut} aria-disabled={scale <= 1 ? true : undefined} onClick={() => zoomBy(1 / STEP)}>
          <Icon name="minus" />
        </IconButton>
        <span className="g-zoom-level">
          <span aria-hidden="true">{percent}%</span>
          <span className="g-sr-only" aria-live="polite">
            {labels.zoomLevel(percent)}
          </span>
        </span>
        <IconButton size="sm" label={labels.zoomIn} aria-disabled={scale >= top ? true : undefined} onClick={() => zoomBy(STEP)}>
          <Icon name="plus" />
        </IconButton>
        <IconButton size="sm" label={labels.zoomReset} aria-disabled={scale <= 1 ? true : undefined} onClick={() => zoomTo(1)}>
          <PathIcon d={FIT_ICON} />
        </IconButton>
      </div>
    </div>
  );
}
