/*
 * 押して、引いて、離す。掴んで動かす部品（予定表 U-43・タイムライン U-70）が共有する、合図の受け方。
 *
 * 動きと離す合図は window で受ける（ポインタが掴んだ要素の外へ出ても続き、引いている間に DOM が動いても外れない）。
 * 窓がフォーカスを失ったら・Esc でやめる。器の端に寄ったら送る。引いた後に届く click は飲む。
 * 指では、長く押してから引く（すぐ引くのは、画面を送る動きに譲る）。
 * 何を掴んだか（target）と、置く先の決め方は、使う側が持つ。
 */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';

import { DRAG_START, scrollNear } from './autoscroll';
import { useEvent } from './use-event';

interface Press<T> {
  pointerId: number;
  target: T;
  x: number;
  y: number;
  /** 指で押した（長く押すまで引かない）。 */
  touch: boolean;
  started: boolean;
}

/** 指で、引き始めるまで押し続ける時間（ms）。 */
const LONG_PRESS = 300;
/** 指で、長く押す間に許す揺れ（px）。これより動いたら、画面を送る動きとして手を引く。 */
const TOUCH_SLOP = 8;

export interface PressDragOptions<T> {
  rootRef: RefObject<HTMLElement | null>;
  /** 引き始めるとき（4px 動いた・指で長く押した）。false を返すと、引かない。 */
  onStart: (target: T) => boolean;
  /** 引いている間。ポインタが動いたときと、端で器を送ったとき。 */
  onMove: (target: T, x: number, y: number) => void;
  /** 引き終わり。commit は、離した（true）か、やめた（false。Esc・窓を離れた・取り消された）か。 */
  onEnd: (target: T, commit: boolean) => void;
  /** 端に寄ったら送る器。既定は root。 */
  scrollerOf?: (target: T, x: number, y: number) => HTMLElement | null;
}

/** pointerdown で呼ぶ。hold を渡すと、指では長く押してから引く。 */
export type PressDrag<T> = (event: ReactPointerEvent<HTMLElement>, target: T, hold: boolean) => void;

export function usePressDrag<T>({ rootRef, onStart, onMove, onEnd, scrollerOf }: PressDragOptions<T>): PressDrag<T> {
  const press = useRef<Press<T> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [pressed, setPressed] = useState(false);
  const [dragging, setDragging] = useState(false);

  const begin = useEvent((current: Press<T>): void => {
    if (!onStart(current.target)) return;
    current.started = true;
    setDragging(true);
  });

  /** 端に寄ったら送る器。 */
  const scrollerAt = useEvent((current: Press<T>): HTMLElement | null => scrollerOf?.(current.target, current.x, current.y) ?? rootRef.current);

  const track = useEvent((x: number, y: number): void => {
    const current = press.current;
    if (!current?.started) return;
    current.x = x;
    current.y = y;
    onMove(current.target, x, y);
  });

  const finish = useEvent((commit: boolean): void => {
    const current = press.current;
    press.current = null;
    clearTimeout(timer.current);
    setPressed(false);
    if (!current?.started) return;
    setDragging(false);
    onEnd(current.target, commit);
  });

  const onPointerMove = useEvent((event: PointerEvent): void => {
    const current = press.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (current.started) {
      track(event.clientX, event.clientY);
      return;
    }
    const moved = Math.hypot(event.clientX - current.x, event.clientY - current.y);
    if (current.touch) {
      // 長く押す前に動いたら、画面を送る動き。手を引く
      if (moved > TOUCH_SLOP) finish(false);
      return;
    }
    if (moved < DRAG_START) return;
    begin(current);
    track(event.clientX, event.clientY);
  });

  const onPointerUp = useEvent((event: PointerEvent): void => {
    const current = press.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (current.started) {
      track(event.clientX, event.clientY);
      // 引いた後に届く click で、掴んだものを押したことにしない
      const view = rootRef.current?.ownerDocument.defaultView;
      if (view) {
        const swallow = (click: MouseEvent): void => {
          click.preventDefault();
          click.stopPropagation();
        };
        view.addEventListener('click', swallow, { capture: true, once: true });
        view.setTimeout(() => view.removeEventListener('click', swallow, true), 0);
      }
    }
    finish(true);
  });

  // 押している間: 動きと離す合図を window で受ける
  useEffect(() => {
    const view = rootRef.current?.ownerDocument.defaultView;
    if (!pressed || !view) return undefined;
    const cancel = (event: PointerEvent): void => {
      if (press.current?.pointerId === event.pointerId) finish(false);
    };
    const leave = (): void => finish(false);
    // 長く押したときに出るメニューを止める（指で引くのと重なる）
    const menu = (event: Event): void => {
      if (press.current?.touch) event.preventDefault();
    };
    view.addEventListener('pointermove', onPointerMove, true);
    view.addEventListener('pointerup', onPointerUp, true);
    view.addEventListener('pointercancel', cancel, true);
    view.addEventListener('blur', leave);
    view.addEventListener('contextmenu', menu, true);
    return () => {
      view.removeEventListener('pointermove', onPointerMove, true);
      view.removeEventListener('pointerup', onPointerUp, true);
      view.removeEventListener('pointercancel', cancel, true);
      view.removeEventListener('blur', leave);
      view.removeEventListener('contextmenu', menu, true);
    };
  }, [pressed, rootRef, onPointerMove, onPointerUp, finish]);

  // 指で引いている間は、画面を送らせない。送り始める前に止めるには、押す前から付いている受け身でないリスナーが要る
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const hold = (event: TouchEvent): void => {
      if (press.current?.started && event.cancelable) event.preventDefault();
    };
    root.addEventListener('touchmove', hold, { passive: false });
    return () => root.removeEventListener('touchmove', hold);
  }, [rootRef]);

  // 引いている間: 端に寄ったら器を送り、Esc でやめる
  useEffect(() => {
    const root = rootRef.current;
    const view = root?.ownerDocument.defaultView;
    if (!dragging || !root || !view) return undefined;
    let frame = 0;
    const tick = (): void => {
      const current = press.current;
      const scroller = current?.started ? scrollerAt(current) : null;
      if (current && scroller && scrollNear(scroller, current.x, current.y)) track(current.x, current.y);
      frame = view.requestAnimationFrame(tick);
    };
    frame = view.requestAnimationFrame(tick);
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      // 外のモーダルまで閉じない
      event.preventDefault();
      event.stopPropagation();
      finish(false);
    };
    view.addEventListener('keydown', onKey, true);
    return () => {
      view.cancelAnimationFrame(frame);
      view.removeEventListener('keydown', onKey, true);
    };
  }, [dragging, rootRef, track, finish, scrollerAt]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (event, target, hold) => {
    if (event.button !== 0) return;
    const touch = hold && event.pointerType === 'touch';
    press.current = { pointerId: event.pointerId, target, x: event.clientX, y: event.clientY, touch, started: false };
    setPressed(true);
    clearTimeout(timer.current);
    if (touch) {
      timer.current = setTimeout(() => {
        const current = press.current;
        if (current && !current.started) begin(current);
      }, LONG_PRESS);
    }
  };
}
