/*
 * 予定表の計算。U-42 / U-43。
 *
 * 予定の始まりと終わりは、1970-01-01 の 0 時（UTC）からの分で持つ。日付は UTC の 0 時で扱う（internal/dates.ts）ので、
 * 端末の時差と夏時間で日がずれず、日をまたぐ予定も足し算で済む。時差は扱わない（利用側が、見せたい土地の壁時計の
 * 時刻に直して渡す）。
 */
import { addDays, formatISO, parseISO, startOfMonth, startOfWeek } from './dates';
import { DAY_MINUTES, formatTime, parseTime } from './times';

export type SchedulerView = 'month' | 'week' | 'day' | 'agenda';

export interface SchedulerEvent {
  /** 予定を見分ける値。一意にする。 */
  id: string;
  title: string;
  /** 始まり。時刻つきは 'YYYY-MM-DDTHH:mm'（input type="datetime-local" の値と同じ形）、終日は日付だけ（'YYYY-MM-DD'）。 */
  start: string;
  /**
   * 終わり。時刻つきはその時刻まで、終日はその日を含む。start と同じ形で渡す。
   * 省略すると、時刻つきは 1 時間、終日は start と同じ日。
   */
  end?: string;
  /** 帯の色（CSS の色）。省略するとアクセントの色。色は飾りで、意味は題に書く。 */
  color?: string;
  /** 動かせない予定（onEventChange があっても、引いてもキーでも動かない）。 */
  locked?: boolean;
}

/** 読み取った予定。end は含まない（終日の予定は、最後の日の次の 0 時）。 */
export interface Booking {
  event: SchedulerEvent;
  allDay: boolean;
  start: number;
  end: number;
}

/** 時刻つきの予定で end を省いたときの長さ（分）。 */
const DEFAULT_LENGTH = 60;
/** 時間の表で、短い予定にも持たせる長さ（分）。題が読め、押せる高さを残す。 */
export const MIN_BLOCK = 30;

const STAMP = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?)?$/;

/** 日付（と、その日の 0 時からの分）を、通しの分にする。 */
export function toMinutes(date: string, time = 0): number {
  return parseISO(date).getTime() / 60_000 + time;
}

/** 通しの分が入る日。 */
export function dayOf(at: number): string {
  return formatISO(new Date(Math.floor(at / DAY_MINUTES) * DAY_MINUTES * 60_000));
}

/** 通しの分の、その日の 0 時からの分。 */
export function timeOf(at: number): number {
  return ((at % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
}

/** 通しの分を、書式を当てるための Date（UTC）にする。 */
export const minutesAsDate = (at: number): Date => new Date(at * 60_000);

function readStamp(value: string | undefined): { at: number; timed: boolean } | null {
  const match = STAMP.exec(value ?? '');
  // 13 月や 41 日は、Date が次の月へ繰り上げてしまう。書き戻して同じにならなければ、読めない日付
  if (!match?.[1] || Number.isNaN(parseISO(match[1]).getTime()) || formatISO(parseISO(match[1])) !== match[1]) return null;
  if (match[2] === undefined) return { at: toMinutes(match[1]), timed: false };
  const time = parseTime(match[2]);
  return time === null ? null : { at: toMinutes(match[1], time), timed: true };
}

/** 予定を読む。start が読めなければ null。end が読めない・start より前なら、省いたものとして扱う。 */
export function readEvent(event: SchedulerEvent): Booking | null {
  const start = readStamp(event.start);
  if (!start) return null;
  const end = readStamp(event.end);
  if (!start.timed) {
    const last = end ? end.at - timeOf(end.at) : start.at;
    return { event, allDay: true, start: start.at, end: Math.max(last, start.at) + DAY_MINUTES };
  }
  const until = end?.timed ? end.at : start.at + DEFAULT_LENGTH;
  return { event, allDay: false, start: start.at, end: Math.max(until, start.at) };
}

/** 日をまたいで帯で描く予定か（終日と、24 時間以上の予定）。ほかは、始まりの日の予定として描く。 */
export const isBanner = (booking: Booking): boolean => booking.allDay || booking.end - booking.start >= DAY_MINUTES;

/** 予定が掛かる最後の日（の 0 時）。長さが無い予定は、始まりの日。 */
const lastDayOf = (booking: Booking): number => {
  const last = Math.max(booking.end - 1, booking.start);
  return last - timeOf(last);
};

/** 予定が、その日に出るか。帯は掛かる日すべて、ほかは始まりの日だけ。 */
export function isOn(booking: Booking, day: string): boolean {
  const at = toMinutes(day);
  const first = booking.start - timeOf(booking.start);
  return isBanner(booking) ? first <= at && at <= lastDayOf(booking) : first === at;
}

/** 並べる順: 始まりの早い順、同じなら長い順、それも同じなら渡された順。 */
const byStart = (a: Booking, b: Booking): number => a.start - b.start || b.end - a.end;

/** その日の予定を、終日・帯を先に、ほかは始まりの順に並べる。 */
export function bookingsOn(bookings: readonly Booking[], day: string): Booking[] {
  return bookings
    .filter((booking) => isOn(booking, day))
    .sort((a, b) => Number(isBanner(b)) - Number(isBanner(a)) || byStart(a, b));
}

/** 通しの分を、渡す形（時刻つきか、日付だけ）に戻す。 */
const stamp = (at: number, allDay: boolean): string => (allDay ? dayOf(at) : `${dayOf(at)}T${formatTime(timeOf(at))}`);

/** 始まりと終わりを、渡す形で返す。終日は両端の日を含む日付、ほかは時刻つき。 */
export function stampRange(allDay: boolean, start: number, end: number): { start: string; end: string } {
  return allDay
    ? { start: stamp(start, true), end: stamp(end - DAY_MINUTES, true) }
    : { start: stamp(start, false), end: stamp(end, false) };
}

/* -------------------------------------------------------------------------- */
/* 表示する日                                                                 */
/* -------------------------------------------------------------------------- */

/** 月の表示の週（その月に掛かる週だけ。4〜6 週）。 */
export function monthWeeks(date: string, firstDayOfWeek: number): string[][] {
  const first = startOfMonth(date);
  const month = first.slice(0, 7);
  const weeks: string[][] = [];
  for (let day = startOfWeek(first, firstDayOfWeek); weeks.length === 0 || day.slice(0, 7) === month; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, index) => addDays(day, index)));
  }
  return weeks;
}

/** 日付の並び（from から to まで。両端を含む）。 */
export function daysFrom(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

/* -------------------------------------------------------------------------- */
/* 日の行（月の表示の週・時間の表の上の行）                                   */
/* -------------------------------------------------------------------------- */

export interface LaneItem {
  booking: Booking;
  /** 行の中の始まりと終わりの列（0 から。両端を含む）。 */
  from: number;
  to: number;
  /** 上からの段（0 から）。 */
  lane: number;
  /** 行の前から続いている・後ろへ続く。 */
  before: boolean;
  after: boolean;
}

/**
 * 1 行（連続した日）に、予定を段に分けて置く。帯は掛かる日の幅、ほかは始まりの日に置く。
 * first に渡した予定は先に置く（引いている予定を、隠れる段へ落とさない）。
 */
export function layoutLanes(bookings: readonly Booking[], days: readonly string[], first?: string): LaneItem[] {
  const rowStart = toMinutes(days[0] ?? '');
  const last = days.length - 1;
  const columnOf = (at: number): number => Math.round((at - rowStart) / DAY_MINUTES);
  const placed: Omit<LaneItem, 'lane'>[] = [];
  for (const booking of bookings) {
    const startDay = booking.start - timeOf(booking.start);
    const from = columnOf(startDay);
    const to = isBanner(booking) ? columnOf(lastDayOf(booking)) : from;
    if (to < 0 || from > last) continue;
    placed.push({ booking, from: Math.max(from, 0), to: Math.min(to, last), before: from < 0, after: to > last });
  }
  placed.sort(
    (a, b) =>
      Number(b.booking.event.id === first) - Number(a.booking.event.id === first) ||
      a.from - b.from ||
      b.to - a.to ||
      byStart(a.booking, b.booking),
  );
  /** 段ごとの、埋まっている最後の列。 */
  const taken: number[][] = [];
  return placed.map((item) => {
    let lane = taken.findIndex((columns) => columns.every((column) => column < item.from || column > item.to));
    if (lane < 0) lane = taken.push([]) - 1;
    for (let column = item.from; column <= item.to; column += 1) taken[lane]?.push(column);
    return { ...item, lane };
  });
}

/* -------------------------------------------------------------------------- */
/* 時間の表の 1 日                                                            */
/* -------------------------------------------------------------------------- */

export interface BlockItem {
  booking: Booking;
  /** 表の上端からの位置と高さ（表の高さを 1 とした割合）。 */
  top: number;
  height: number;
  /** 重なる予定を横に分けたときの、列と列の数。 */
  column: number;
  columns: number;
  /** 表に出ている範囲の前から続いている・後ろへ続く（前の日から・次の日へ・表の時間の外）。 */
  before: boolean;
  after: boolean;
}

/**
 * 1 日ぶんの予定（帯でないもの）を、時間の表に置く。from と to は、表に出す時間（その日の 0 時からの分）。
 * 時間の重なる予定は横に分ける。短い予定は MIN_BLOCK の長さとして置く（重なりもその長さで見る）。
 */
export function layoutDay(bookings: readonly Booking[], day: string, from: number, to: number): BlockItem[] {
  const base = toMinutes(day);
  const low = base + from;
  const high = base + to;
  const span = Math.max(to - from, 1);
  const pieces = bookings
    .filter((booking) => !isBanner(booking) && booking.start < high && Math.max(booking.end, booking.start + 1) > low)
    .map((booking) => {
      const start = Math.min(Math.max(booking.start, low), Math.max(high - MIN_BLOCK, low));
      const end = Math.min(Math.max(booking.end, start + MIN_BLOCK), high);
      return { booking, start, end, before: booking.start < low, after: booking.end > high };
    })
    .sort((a, b) => a.start - b.start || b.end - a.end || byStart(a.booking, b.booking));

  const items: BlockItem[] = [];
  /** いま組んでいる、重なり合う予定のまとまり。列ごとの終わりと、置いた予定。 */
  let ends: number[] = [];
  let group: BlockItem[] = [];
  const close = (): void => {
    for (const item of group) item.columns = ends.length;
    ends = [];
    group = [];
  };
  for (const piece of pieces) {
    if (ends.length > 0 && ends.every((end) => end <= piece.start)) close();
    let column = ends.findIndex((end) => end <= piece.start);
    if (column < 0) column = ends.length;
    ends[column] = piece.end;
    const item: BlockItem = {
      booking: piece.booking,
      top: (piece.start - low) / span,
      height: (piece.end - piece.start) / span,
      column,
      columns: 1,
      before: piece.before,
      after: piece.after,
    };
    group.push(item);
    items.push(item);
  }
  close();
  return items;
}
