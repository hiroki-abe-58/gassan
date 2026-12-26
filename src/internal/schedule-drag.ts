/*
 * 予定を掴んで動かす・伸ばす。U-43。
 *
 * 引いている間、掴んだ予定は元の場所に残す（DOM を動かさない）。置く先は、利用側の部品が draft から描く
 * （日の升の印と、時間の表の仮の枠）。合図の受け方（window で受ける・長く押す・Esc・端で送る）は、press-drag が持つ。
 */
import { useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';

import { usePressDrag } from './press-drag';
import { toMinutes, type Booking } from './schedule';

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

/** 掴んだもの。 */
interface Grab {
  id: string;
  kind: DragKind;
  zone: DragZone;
  /** 掴んだ点の、通しの分（日の升では、その日の 0 時）。 */
  point: number;
  /** 掴んだ列の日。伸ばすときは、この列の中だけで測る。 */
  column: string | undefined;
}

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

  const press = usePressDrag<Grab>({
    rootRef,
    onStart: ({ id, kind, zone }) => {
      const booking = bookingOf(id);
      if (!booking) return false;
      setDraft({ id, kind, zone, start: booking.start, end: booking.end });
      return true;
    },
    // ポインタの位置から、置く先を決める
    onMove: ({ id, kind, zone, point, column }, x, y) => {
      const booking = bookingOf(id);
      const at = booking ? pointAt(zone, x, y, kind === 'resize' ? column : undefined) : null;
      if (!booking || at === null) return;
      let { start, end } = booking;
      if (kind === 'resize') {
        end = Math.max(Math.round(at / slot) * slot, start + slot);
      } else {
        // 日の升では日ごと、時間の表では始まりをコマに合わせる
        const moved = zone === 'days' ? at - point : Math.round((start + at - point) / slot) * slot - start;
        start += moved;
        end += moved;
      }
      setDraft((previous) => (previous?.start === start && previous.end === end ? previous : { id, kind, zone, start, end }));
    },
    onEnd: (_grab, commit) => {
      if (!draft) return;
      setDraft(null);
      const booking = bookingOf(draft.id);
      if (commit && booking && (draft.start !== booking.start || draft.end !== booking.end)) onDrop(booking, draft.start, draft.end);
    },
    // 時間の表では、ポインタのある日の列を送る
    scrollerOf: ({ zone }, x, y) => {
      const root = rootRef.current;
      return zone === 'time' && root ? nearest(columnsOf(root), x, y, true) : null;
    },
  });

  return {
    draft,
    press: (event, booking, kind, zone) => {
      const root = rootRef.current;
      const point = pointAt(zone, event.clientX, event.clientY);
      if (!root || point === null) return;
      const column = zone === 'time' ? nearest(columnsOf(root), event.clientX, event.clientY, true)?.dataset.schedColumn : undefined;
      // 伸ばすつまみは小さく、押した所から画面は送らない（touch-action: none）。指でもすぐ引ける
      press(event, { id: booking.event.id, kind, zone, point, column }, kind === 'move');
    },
  };
}
