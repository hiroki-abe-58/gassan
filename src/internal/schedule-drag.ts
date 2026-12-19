/*
 * 予定を掴んで動かす・伸ばす。U-43。
 *
 * 引いている間、掴んだ予定は元の場所に残す（DOM を動かさない）。置く先は、利用側の部品が draft から描く
 * （日の升の印と、時間の表の仮の枠）。それでも動きと離す合図は window で受ける（ポインタが予定の外へ出ても続き、
 * 窓を離れたらやめる）。指では、長く押してから引く（すぐ引くのは、画面を送る動きに譲る）。
 */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';

import { DRAG_START, scrollNear } from './autoscroll';
import { toMinutes, type Booking } from './schedule';
import { useEvent } from './use-event';

/** 動かす（始まりと終わりを一緒に）か、伸ばす（終わりだけ）か。 */
export type DragKind = 'move' | 'resize';
/** 掴んだ場所。'days' は日の升（1 日ずつ動く）、'time' は時間の表（コマずつ動く）。 */
export type DragZone = 'days' | 'time';

/** 置こうとしている始まりと終わり（通しの分）。 */
export interface DragDraft {
  id: string;
  kind: DragKind;
  zone: DragZone;
  start: number;
  end: number;
}

interface Press {
  pointerId: number;
  id: string;
  kind: DragKind;
  zone: DragZone;
  x: number;
  y: number;
  /** 掴んだ点の、通しの分（日の升では、その日の 0 時）。 */
  grab: number;
  /** 掴んだ列の日。伸ばすときは、この列の中だけで測る。 */
  column: string | undefined;
  /** 指で押した（長く押すまで引かない）。 */
  touch: boolean;
  started: boolean;
}

/** 指で、引き始めるまで押し続ける時間（ms）。 */
const LONG_PRESS = 300;
/** 指で、長く押す間に許す揺れ（px）。これより動いたら、画面を送る動きとして手を引く。 */
const TOUCH_SLOP = 8;

export interface BookingDragOptions {
  rootRef: RefObject<HTMLElement | null>;
  /** 時間の表に出している時間（その日の 0 時からの分）。 */
  from: number;
  to: number;
  /** 1 コマの分。時間の表では、この刻みに合わせる。 */
  slot: number;
  /** 引く前の予定。 */
  bookingOf: (id: string) => Booking | undefined;
  /** 離して確定したとき（動いていなければ呼ばない）。 */
  onDrop: (booking: Booking, start: number, end: number) => void;
}

export interface BookingDrag {
  draft: DragDraft | null;
  press: (event: ReactPointerEvent<HTMLElement>, booking: Booking, kind: DragKind, zone: DragZone) => void;
}

/** 点にいちばん近い要素。across を渡すと、横の距離だけで比べる（時間の表の列）。 */
function nearest(elements: Iterable<HTMLElement>, x: number, y: number, across = false): HTMLElement | null {
  let found: HTMLElement | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (const element of elements) {
    const box = element.getBoundingClientRect();
    const dx = Math.max(box.left - x, 0, x - box.right);
    const dy = across ? 0 : Math.max(box.top - y, 0, y - box.bottom);
    const distance = Math.hypot(dx, dy);
    if (distance < least) {
      least = distance;
      found = element;
    }
  }
  return found;
}

/** 時間の表の、日ごとの列。 */
const columnsOf = (root: HTMLElement): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('[data-sched-column]')];

export function useBookingDrag({ rootRef, from, to, slot, bookingOf, onDrop }: BookingDragOptions): BookingDrag {
  const press = useRef<Press | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [pressed, setPressed] = useState(false);
  const [draft, setDraft] = useState<DragDraft | null>(null);

  /** 画面の点を、通しの分に直す。column を渡すと、その日の列の中で測る。 */
  const pointAt = (zone: DragZone, x: number, y: number, column?: string): number | null => {
    const root = rootRef.current;
    if (!root) return null;
    if (zone === 'days') {
      const day = nearest(root.querySelectorAll<HTMLElement>('[data-sched-day]'), x, y)?.dataset.schedDay;
      return day === undefined ? null : toMinutes(day);
    }
    const columns = columnsOf(root);
    const element = column === undefined ? nearest(columns, x, y, true) : columns.find((candidate) => candidate.dataset.schedColumn === column);
    const day = element?.dataset.schedColumn;
    if (!element || day === undefined) return null;
    const box = element.getBoundingClientRect();
    const ratio = box.height > 0 ? Math.min(Math.max((y - box.top) / box.height, 0), 1) : 0;
    return toMinutes(day) + from + ratio * (to - from);
  };

  const begin = (current: Press): void => {
    const booking = bookingOf(current.id);
    if (!booking) return;
    current.started = true;
    setDraft({ id: current.id, kind: current.kind, zone: current.zone, start: booking.start, end: booking.end });
  };

  /** ポインタの位置から、置く先を決める。 */
  const track = useEvent((x: number, y: number): void => {
    const current = press.current;
    const booking = current ? bookingOf(current.id) : undefined;
    if (!current?.started || !booking) return;
    current.x = x;
    current.y = y;
    const at = pointAt(current.zone, x, y, current.kind === 'resize' ? current.column : undefined);
    if (at === null) return;
    let { start, end } = booking;
    if (current.kind === 'resize') {
      end = Math.max(Math.round(at / slot) * slot, start + slot);
    } else {
      // 日の升では日ごと、時間の表では始まりをコマに合わせる
      const moved = current.zone === 'days' ? at - current.grab : Math.round((start + at - current.grab) / slot) * slot - start;
      start += moved;
      end += moved;
    }
    const { id, kind, zone } = current;
    setDraft((previous) => (previous?.start === start && previous.end === end ? previous : { id, kind, zone, start, end }));
  });

  const finish = useEvent((commit: boolean): void => {
    press.current = null;
    clearTimeout(timer.current);
    setPressed(false);
    if (!draft) return;
    setDraft(null);
    const booking = bookingOf(draft.id);
    if (commit && booking && (draft.start !== booking.start || draft.end !== booking.end)) onDrop(booking, draft.start, draft.end);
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
      // 引いた後に届く click で、予定を開かない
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

  const dragging = draft !== null;

  // 引いている間: 端に寄ったら器を送り、Esc でやめる
  useEffect(() => {
    const root = rootRef.current;
    const view = root?.ownerDocument.defaultView;
    if (!dragging || !root || !view) return undefined;
    let frame = 0;
    const tick = (): void => {
      const current = press.current;
      if (current?.started) {
        const scroller = current.zone === 'time' ? (nearest(columnsOf(root), current.x, current.y, true) ?? root) : root;
        if (scrollNear(scroller, current.x, current.y)) track(current.x, current.y);
      }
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
  }, [dragging, rootRef, track, finish]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return {
    draft,
    press: (event, booking, kind, zone) => {
      if (event.button !== 0) return;
      const x = event.clientX;
      const y = event.clientY;
      const root = rootRef.current;
      const grab = pointAt(zone, x, y);
      if (!root || grab === null) return;
      const column = zone === 'time' ? nearest(columnsOf(root), x, y, true)?.dataset.schedColumn : undefined;
      // 伸ばすつまみは小さく、押した所から画面は送らない（touch-action: none）。指でもすぐ引ける
      const touch = event.pointerType === 'touch' && kind === 'move';
      press.current = { pointerId: event.pointerId, id: booking.event.id, kind, zone, x, y, grab, column, touch, started: false };
      setPressed(true);
      clearTimeout(timer.current);
      if (touch) {
        timer.current = setTimeout(() => {
          const current = press.current;
          if (current && !current.started) begin(current);
        }, LONG_PRESS);
      }
    },
  };
}
