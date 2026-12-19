import { useId, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';

import { useControllable } from './internal/controllable';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface SplitPaneProps extends DataAttributes {
  /** 仕切りの名前（読み上げ）。大きさを変える側の面の名前にする（「サイドバー」「プロパティ」）。 */
  label: string;
  /** 始めの側（左。縦に積むなら上）の中身。 */
  start: ReactNode;
  /** 終わりの側（右。縦に積むなら下）の中身。 */
  end: ReactNode;
  /** 面を並べる向き。既定 'horizontal'（左右に並べ、仕切りは縦の線）。'vertical' は上下に積む。 */
  orientation?: 'horizontal' | 'vertical';
  /** 大きさを持つ側。既定 'start'。もう片方は残りを埋める。 */
  primary?: 'start' | 'end';
  /** 大きさを持つ側の大きさ（px）。 */
  size?: number;
  /** 既定 280。 */
  defaultSize?: number;
  onSizeChange?: (size: number) => void;
  /** 大きさの下限（px）。既定 160。 */
  min?: number;
  /** 大きさの上限（px）。既定 480。器がそれより狭ければ、器に収まる所まで。 */
  max?: number;
  /** 矢印キーで動かす幅（px）。既定 16。 */
  step?: number;
  /** たためるようにする。Enter か、下限の半分より先まで引くと畳み、もう一度で元の大きさに戻す。 */
  collapsible?: boolean;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  className?: string;
}

/**
 * 大きさを変えられる 2 つの面。U-37（WAI-ARIA APG の window splitter）。
 *
 * 仕切りはフォーカスできる `role="separator"` で、大きさを持つ面を `aria-controls` で指し、いまの大きさを値として持つ。
 * 矢印キーで `step` ずつ、Home / End で下限と上限へ動かし、`collapsible` なら Enter で畳む・戻す。
 * ポインタでは仕切りを掴んで引く（線の両側 4px、指では 12px が当たり）。大きさを持たない面は残りを埋める。
 * 3 つ以上に分けるときは、面の中に SplitPane を入れ子にする。
 */
export function SplitPane({
  label,
  start,
  end,
  orientation = 'horizontal',
  primary = 'start',
  size: sizeProp,
  defaultSize = 280,
  onSizeChange,
  min = 160,
  max = 480,
  step = 16,
  collapsible = false,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  className,
  ...rest
}: SplitPaneProps): ReactNode {
  const labels = useLabels();
  const paneId = `${useId()}-pane`;
  const rootRef = useRef<HTMLDivElement>(null);
  const [rawSize, setSize] = useControllable(sizeProp, defaultSize, onSizeChange);
  const [collapsedState, setCollapsed] = useControllable(collapsedProp, defaultCollapsed, onCollapsedChange);
  const [dragging, setDragging] = useState(false);
  /** 掴んだ位置と仕切りの位置の差。引いている間、仕切りが指の下へ飛ばないように。 */
  const grab = useRef<number | null>(null);
  /** 掴んだときの大きさ。引いて畳んだら、次に開くときはここへ戻す（畳む途中で通った下限の大きさを残さない）。 */
  const before = useRef(defaultSize);
  const horizontal = orientation === 'horizontal';
  const collapsed = collapsible && collapsedState;
  const size = Math.min(max, Math.max(min, rawSize));

  const isRtl = (): boolean => horizontal && rootRef.current !== null && getComputedStyle(rootRef.current).direction === 'rtl';

  /** 下限と上限（器に収まる所まで）の間に収めて、変わったときだけ知らせる。 */
  const commit = (next: number): void => {
    const box = rootRef.current?.getBoundingClientRect();
    const room = box ? (horizontal ? box.width : box.height) - 1 : 0;
    // 器をまだ測れないとき（描く前・jsdom）は、上限だけで収める
    const limit = room > 0 ? Math.max(min, Math.min(max, room)) : max;
    const clamped = Math.round(Math.min(limit, Math.max(min, next)));
    if (collapsed) setCollapsed(false);
    if (clamped !== rawSize) setSize(clamped);
  };

  const nudge = (delta: number): void => {
    if (collapsed) {
      if (delta > 0) commit(min);
    } else if (delta < 0 && size <= min) {
      if (collapsible) setCollapsed(true);
    } else {
      commit(size + delta);
    }
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const rtl = isRtl();
    const towardEnd = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    const towardStart = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
    // 仕切りが終わりの側へ動くと、始めの側の面は広がり、終わりの側の面は狭まる
    const grows = primary === 'start' ? 1 : -1;
    if (event.key === towardEnd) nudge(grows * step);
    else if (event.key === towardStart) nudge(-grows * step);
    else if (event.key === 'Home') commit(min);
    else if (event.key === 'End') commit(max);
    else if (event.key === 'Enter' && collapsible) setCollapsed(!collapsed);
    else return;
    event.preventDefault();
  };

  /** ポインタの位置を、大きさを持つ面の大きさに直す。 */
  const sizeAt = (event: ReactPointerEvent<HTMLElement>): number | null => {
    const box = rootRef.current?.getBoundingClientRect();
    if (!box) return null;
    const fromStart = horizontal ? (isRtl() ? box.right - event.clientX : event.clientX - box.left) : event.clientY - box.top;
    return primary === 'start' ? fromStart : (horizontal ? box.width : box.height) - fromStart;
  };

  const handle = {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>): void => {
      const at = sizeAt(event);
      if (event.button !== 0 || at === null) return;
      // 引いている間に、面の中の文字を選び始めさせない
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      grab.current = at - (collapsed ? 0 : size);
      before.current = size;
      setDragging(true);
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>): void => {
      const at = sizeAt(event);
      if (grab.current === null || at === null) return;
      const next = at - grab.current;
      if (collapsible && next < min / 2) {
        if (!collapsed) {
          setCollapsed(true);
          if (rawSize !== before.current) setSize(before.current);
        }
      } else {
        commit(next);
      }
    },
    onPointerUp: (): void => {
      grab.current = null;
      setDragging(false);
    },
    onPointerCancel: (): void => {
      grab.current = null;
      setDragging(false);
    },
  };

  const pane = (slot: 'start' | 'end', content: ReactNode): ReactNode => {
    const own = slot === primary;
    return (
      <div className={own ? 'g-splitter-pane g-splitter-primary' : 'g-splitter-pane'} id={own ? paneId : undefined} hidden={own && collapsed ? true : undefined}>
        {content}
        {/* 仕切りの終わりの側の当たり。面の中身より後に置いて、中身に隠されないようにする（z-index を使わない） */}
        {slot === 'end' ? <span className="g-splitter-grab" aria-hidden="true" {...handle} /> : null}
      </div>
    );
  };

  return (
    <div
      {...domPassthrough(rest, 'SplitPane')}
      ref={rootRef}
      className={cx('g-splitter', className)}
      data-orientation={orientation}
      data-dragging={dragging ? '' : undefined}
      style={{ '--g-splitter-size': `${String(size)}px` } as CSSProperties}
    >
      {pane('start', start)}
      <div
        role="separator"
        tabIndex={0}
        className="g-splitter-bar"
        aria-label={label}
        aria-controls={paneId}
        aria-orientation={horizontal ? 'vertical' : 'horizontal'}
        aria-valuemin={collapsible ? 0 : min}
        aria-valuemax={max}
        aria-valuenow={collapsed ? 0 : size}
        aria-valuetext={collapsed ? labels.paneCollapsed : labels.paneSize(size)}
        onKeyDown={onKeyDown}
        {...handle}
      />
      {pane('end', end)}
    </div>
  );
}
