import { useEffect, useId, useReducer, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';

import { Button, IconButton } from './button';
import { useControllable } from './internal/controllable';
import { REDO_ICON, UNDO_ICON } from './internal/history';
import { PathIcon } from './internal/icons';
import { useNaturalSize } from './internal/image-stage';
import { maskPoint, paintMask, type MaskStroke } from './internal/mask';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useEvent } from './internal/use-event';
import { useLabels } from './labels';
import { Tooltip } from './overlay';
import { ModalSlider } from './slider';
import { Toolbar } from './toolbar';

export interface MaskPainterProps extends DataAttributes {
  src: string;
  /** 絵の代替テキスト。B-08。 */
  alt: string;
  /** 部品の名前（読み上げ。「マスク」など）。 */
  label: string;
  /** マスクの線。渡すと制御になる。 */
  value?: readonly MaskStroke[];
  defaultValue?: readonly MaskStroke[];
  /** 線を足した・戻した・消したとき。 */
  onValueChange?: (strokes: MaskStroke[]) => void;
  /** ブラシの太さの、初めの値（絵の幅に対する百分率。1〜40）。既定 8。 */
  defaultBrushSize?: number;
  /** 絵を別のオリジンから読むときに渡す。 */
  crossOrigin?: 'anonymous' | 'use-credentials';
  disabled?: boolean;
  className?: string;
}

/** 印。この部品だけが使うので、共有の表（ICONS）には入れない。 */
const BRUSH_ICON = 'M16.5 3.5 9 11M11 13l-2-2M9 11c-2.2 0-3.2 1.1-3.5 2.6-.2 1.2-.8 2-2 2.4 2.9 1 6.5-.2 6.5-3';
const ERASER_ICON = 'M8.5 16.5 3.9 11.9a1.2 1.2 0 0 1 0-1.7l6.3-6.3a1.2 1.2 0 0 1 1.7 0l4.2 4.2a1.2 1.2 0 0 1 0 1.7l-6.7 6.7H8.5ZM7 7.5l5.5 5.5M11 16.5h5.5';

const NO_STROKES: readonly MaskStroke[] = [];

/** 太さの範囲と既定（絵の幅に対する百分率）。 */
const MIN_SIZE = 1;
const MAX_SIZE = 40;
const DEFAULT_SIZE = 8;

/** 元に戻す先（past）と、やり直す先（future）。どちらも、末尾が次に使う値。 */
interface StrokeHistory {
  past: readonly (readonly MaskStroke[])[];
  future: readonly (readonly MaskStroke[])[];
}

const NO_HISTORY: StrokeHistory = { past: [], future: [] };

/** 同じ線の並びか。配列を作り直しただけの value を、変わったものと見ない。 */
const sameStrokes = (a: readonly MaskStroke[], b: readonly MaskStroke[]): boolean => a.length === b.length && a.every((stroke, index) => stroke === b[index]);

/** キーの 1 回で動く量（絵に対する割合）。Shift で大きく動かす。 */
const STEP = 0.01;
const BIG_STEP = 0.05;

/** 前の点から、これより近い点は足さない（値を軽くする）。 */
const MIN_GAP = 0.002;

type Point = readonly [number, number];

interface Draft {
  stroke: MaskStroke;
  /** 引いているポインタ。キーで塗っている間は null。 */
  pointerId: number | null;
}

const percent = (value: number): string => `${String(value)}%`;

/**
 * マスクを塗るブラシ。U-66。
 *
 * 絵の上を、ブラシでなぞって塗る（消しゴムで消す）。生成 AI の描き直し（インペイント）で、直す範囲を決めるのに使う。
 * 値（MaskStroke の並び）は、絵に対する割合で持つ線なので、絵の画素数や画面の大きさに依らない。絵にするのは renderMask。
 * 塗る面はボタンで、矢印キーで動かし、Space / Enter で塗り始める・塗り終える（引かずに塗る手段）。
 */
export function MaskPainter({ src, alt, label, value, defaultValue, onValueChange, defaultBrushSize = DEFAULT_SIZE, crossOrigin, disabled = false, className, ...rest }: MaskPainterProps): ReactNode {
  const labels = useLabels();
  const hintId = useId();
  const sizeId = useId();
  const { ref: imageRef, natural, onLoad } = useNaturalSize(src);
  const [strokes, setStrokes] = useControllable<readonly MaskStroke[]>(value, defaultValue ?? NO_STROKES, (next) => onValueChange?.([...next]));
  // 履歴は、ここで持つ（受け入れられた変更だけを積み、外から値が替わったら捨てる）
  const [history, setHistory] = useState(NO_HISTORY);
  // 頼んだ変更（変える前の線と、受け入れられたら置く履歴）。頼んだら、利用側が値を変えなくても 1 回描き直して、受け入れられたかを見る
  const asked = useRef<{ from: readonly MaskStroke[]; history: StrokeHistory } | null>(null);
  const [, recheck] = useReducer((turn: number) => turn + 1, 0);
  /** 前に描いたときの線（頼んでいない変化を見分ける）。 */
  const seen = useRef(strokes);
  const shownSrc = useRef(src);
  /** 押しっぱなしの Enter の途中か。 */
  const heldEnter = useRef(false);
  const [tool, setTool] = useState<MaskStroke['tool']>('brush');
  const [size, setSize] = useState(Number.isFinite(defaultBrushSize) ? Math.min(MAX_SIZE, Math.max(MIN_SIZE, defaultBrushSize)) : DEFAULT_SIZE);
  const [pointer, setPointer] = useState<Point | null>(null);
  const [keyAt, setKeyAt] = useState<Point>([0.5, 0.5]);
  const [painting, setPainting] = useState<'pointer' | 'key' | null>(null);
  const [status, setStatus] = useState('');
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draft = useRef<Draft | null>(null);

  /** 線を、面に描き直す。引いている間は、途中の線も一緒に描く。 */
  const redraw = useEvent((): void => {
    const canvas = canvasRef.current;
    const box = stageRef.current?.getBoundingClientRect();
    if (!canvas || !box) return;
    // 画面の画素に合わせる（線の縁を、にじませない）
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(box.width * ratio));
    const height = Math.max(1, Math.round(box.height * ratio));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, width, height);
    // 色は CSS で決める（テーマのアクセント色。重ねる濃さは、キャンバスの opacity）
    paintMask(context, draft.current ? [...strokes, draft.current.stroke] : strokes, width, height, getComputedStyle(canvas).color);
  });

  useEffect(redraw, [redraw, strokes, natural]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver !== 'function') return undefined;
    const observer = new ResizeObserver(redraw);
    observer.observe(stage);
    // 拡大・縮小は、面の大きさ（CSS の px）を変えずに、画面の画素の比だけを変えることがある
    window.addEventListener('resize', redraw);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', redraw);
    };
  }, [redraw, natural]);

  // 線が変わったのを見てから、履歴を進めて、読み上げる（利用側が受け入れなかった変更では、何もしない）。
  // 頼んでいないのに変わったとき（外から value が替わった・絵を替えて空にした）は、履歴を捨てる（前の線へは戻せない）
  useEffect(() => {
    const request = asked.current;
    asked.current = null;
    const changed = !sameStrokes(strokes, request ? request.from : seen.current);
    seen.current = strokes;
    if (!changed) return;
    setHistory(request ? request.history : NO_HISTORY);
    // 外から替わったときは、読み上げの文も空に戻す（次に引いた 1 本目が、前と同じ文でも伝わる）
    setStatus(request ? labels.maskStatus(strokes.length) : '');
  });

  /** 値を変えるよう頼む。受け入れられたら、履歴を after にする。 */
  const ask = (next: readonly MaskStroke[], after: StrokeHistory): void => {
    asked.current = { from: strokes, history: after };
    recheck();
    setStrokes(next);
  };
  /** 値を変えて、戻せるように前の値を取っておく。 */
  const commit = (next: readonly MaskStroke[]): void => ask(next, { past: [...history.past, strokes], future: [] });
  const step = (direction: 'undo' | 'redo'): void => {
    const [from, to] = direction === 'undo' ? [history.past, history.future] : [history.future, history.past];
    const target = from.at(-1);
    if (target === undefined) return;
    const [rest, grown] = [from.slice(0, -1), [...to, strokes]];
    ask(target, direction === 'undo' ? { past: rest, future: grown } : { past: grown, future: rest });
  };

  const begin = (at: Point, pointerId: number | null): void => {
    draft.current = { stroke: { tool, size: size / 100, points: [at] }, pointerId };
    setPainting(pointerId === null ? 'key' : 'pointer');
    redraw();
  };
  const extend = (at: Point): void => {
    const current = draft.current;
    const last = current?.stroke.points.at(-1);
    if (!current || !last || (Math.abs(at[0] - last[0]) < MIN_GAP && Math.abs(at[1] - last[1]) < MIN_GAP)) return;
    current.stroke = { ...current.stroke, points: [...current.stroke.points, at] };
    redraw();
  };
  /** 途中の線を終える。keep が false なら、捨てる。 */
  const finish = (keep: boolean): void => {
    const current = draft.current;
    if (!current) return;
    draft.current = null;
    setPainting(null);
    if (keep) commit([...strokes, current.stroke]);
    else redraw();
  };

  // 止められたら、塗りかけの線は捨てる（確定しない）。押せなくなったボタンには blur が来ないので、ここで片づける
  useEffect(() => {
    if (disabled) finish(false);
  }, [disabled]);

  // 線を部品が持っているときは、絵を替えたら空にする（前の絵の線と履歴を、次の絵に持ち越さない）
  useEffect(() => {
    if (shownSrc.current === src) return;
    shownSrc.current = src;
    if (value !== undefined) return;
    finish(false);
    setHistory(NO_HISTORY);
    if (strokes.length > 0) setStrokes(NO_STROKES);
  }, [src]);

  const pointAt = (event: ReactPointerEvent<HTMLButtonElement>): Point | null => {
    const box = stageRef.current?.getBoundingClientRect();
    return box && box.width > 0 && box.height > 0 ? maskPoint((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height) : null;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    const at = pointAt(event);
    // disabled の属性だけでは止まらない（ブラウザは、押せないボタンにも pointerdown を届ける。止まるのは click と mouse の合図だけ）
    if (disabled || event.button !== 0 || !at || draft.current) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setPointer(at);
    begin(at, event.pointerId);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    const at = pointAt(event);
    if (!at) return;
    setPointer(at);
    if (draft.current?.pointerId === event.pointerId) extend(at);
  };
  const endPointer = (keep: boolean) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (draft.current?.pointerId === event.pointerId) finish(keep);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    heldEnter.current = event.key === 'Enter' && event.repeat;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape' && draft.current?.pointerId === null) {
      // やめるのは、塗りかけの線だけ（外のモーダルは閉じさせない）
      event.preventDefault();
      finish(false);
      return;
    }
    const distance = event.shiftKey ? BIG_STEP : STEP;
    const dx = event.key === 'ArrowLeft' ? -distance : event.key === 'ArrowRight' ? distance : 0;
    const dy = event.key === 'ArrowUp' ? -distance : event.key === 'ArrowDown' ? distance : 0;
    if (dx === 0 && dy === 0) return;
    // ページを送らせない
    event.preventDefault();
    const at = maskPoint(keyAt[0] + dx, keyAt[1] + dy);
    setKeyAt(at);
    if (draft.current?.pointerId === null) extend(at);
  };
  /** キーで押したとき（Space / Enter）だけ、塗り始める・塗り終える。ポインタの click は、引く操作の方で扱っている。 */
  const onClick = (event: ReactMouseEvent<HTMLButtonElement>): void => {
    // Enter を押し続けると、ブラウザは click を繰り返し届ける。塗り始めと塗り終わりを繰り返さない（点の線が増え続ける）
    if (event.detail !== 0 || heldEnter.current) return;
    if (draft.current?.pointerId === null) finish(true);
    else if (!draft.current) begin(keyAt, null);
  };

  const stageStyle = natural ? ({ '--g-mask-ratio': String(natural.width / natural.height) } as CSSProperties) : undefined;
  // 丸い印は、ポインタの位置に出す。ポインタが面の外にあるときは、キーで動かしている位置
  const cursor = pointer ?? keyAt;
  const tools = (name: string, icon: string, pressed: boolean | undefined, enabled: boolean, onPress: () => void): ReactNode => (
    <Tooltip content={name}>
      <IconButton label={name} aria-pressed={pressed} aria-disabled={enabled ? undefined : true} onClick={onPress}>
        <PathIcon d={icon} />
      </IconButton>
    </Tooltip>
  );

  return (
    <div {...domPassthrough(rest, 'MaskPainter')} className={className ? `g-mask ${className}` : 'g-mask'} role="group" aria-label={label}>
      <div ref={stageRef} className="g-mask-stage" style={stageStyle} data-loading={natural ? undefined : ''} data-active={pointer ? '' : undefined} data-dragging={painting ? '' : undefined}>
        <img ref={imageRef} className="g-mask-image" src={src} alt={alt} crossOrigin={crossOrigin} draggable={false} onLoad={onLoad} />
        {natural ? (
          <>
            <canvas ref={canvasRef} className="g-mask-canvas" aria-hidden="true" />
            <button
              type="button"
              className="g-mask-surface"
              aria-label={labels.maskSurface}
              aria-describedby={hintId}
              aria-pressed={painting === 'key'}
              disabled={disabled}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endPointer(true)}
              onPointerCancel={endPointer(false)}
              onPointerLeave={() => setPointer(null)}
              onKeyDown={onKeyDown}
              onKeyUp={() => {
                heldEnter.current = false;
              }}
              onClick={onClick}
              // 塗りかけの線は、黙って捨てない
              onBlur={() => finish(true)}
            />
            <span className="g-mask-cursor" style={{ left: percent(cursor[0] * 100), top: percent(cursor[1] * 100), inlineSize: percent(size) }} />
          </>
        ) : null}
      </div>
      <p id={hintId} hidden>
        {labels.maskKeys}
      </p>
      <p className="g-sr-only" role="status">
        {status}
      </p>
      <Toolbar label={labels.maskTools} className="g-mask-tools">
        {tools(labels.maskBrush, BRUSH_ICON, tool === 'brush', !disabled, () => setTool('brush'))}
        {tools(labels.maskEraser, ERASER_ICON, tool === 'eraser', !disabled, () => setTool('eraser'))}
        {tools(labels.richTextUndo, UNDO_ICON, undefined, !disabled && history.past.length > 0, () => step('undo'))}
        {tools(labels.richTextRedo, REDO_ICON, undefined, !disabled && history.future.length > 0, () => step('redo'))}
        <Button size="sm" className="g-mask-clear" aria-disabled={disabled || strokes.length === 0 ? true : undefined} onClick={() => commit([])}>
          {labels.maskClear}
        </Button>
      </Toolbar>
      <div className="g-adjust-row">
        <span className="g-adjust-name" id={sizeId}>
          {labels.maskSize}
        </span>
        <ModalSlider aria-labelledby={sizeId} min={MIN_SIZE} max={MAX_SIZE} value={size} onValueChange={setSize} formatValue={percent} showValue disabled={disabled} />
      </div>
    </div>
  );
}
