import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';

import { Button, IconButton } from './button';
import type { HolidayResolver } from './holidays';
import { useControllable } from './internal/controllable';
import {
  addDays,
  addMonths,
  dateFormatter,
  splitDateRange,
  listSeparator,
  parseISO,
  startOfMonth,
  startOfWeek,
  todayISO,
  validISO,
  weekdayOf,
} from './internal/dates';
import { warnDuplicateKeys, warnOnce } from './internal/dom';
import { Icon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import {
  bookingsOn,
  dayOf,
  daysFrom,
  isBanner,
  isOn,
  layoutDay,
  layoutLanes,
  minutesAsDate,
  monthWeeks,
  readEvent,
  stampRange,
  toMinutes,
  type Booking,
  type SchedulerEvent,
  type SchedulerView,
} from './internal/schedule';
import { useBookingDrag, type DragZone } from './internal/schedule-drag';
import { DAY_MINUTES, hourCycleOf, parseTime, timeAsDate, timeFormatter, type HourCycle } from './internal/times';
import { useLabels } from './labels';
import { Popover } from './overlay';
import { ScrollArea } from './scroll-area';
import { Toolbar, ToolbarGroup } from './toolbar';

export type { SchedulerEvent, SchedulerView } from './internal/schedule';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 押して選んだ日・時間帯。 */
export interface SchedulerSlot {
  /** 時間帯は 'YYYY-MM-DDTHH:mm'、日は 'YYYY-MM-DD'（予定の start / end と同じ形）。 */
  start: string;
  end: string;
  allDay: boolean;
}

/** 動かした・長さを変えた予定と、新しい始まりと終わり（予定の start / end と同じ形）。 */
export interface SchedulerChange {
  event: SchedulerEvent;
  start: string;
  end: string;
}

export interface SchedulerProps extends DataAttributes {
  /** 予定表の名前（読み上げ）。 */
  label: string;
  events: readonly SchedulerEvent[];
  /** 表示の形。既定は views の最初。 */
  view?: SchedulerView;
  defaultView?: SchedulerView;
  onViewChange?: (view: SchedulerView) => void;
  /** 切り替えに出す表示と、その並び。既定は月・週・日・一覧。1 つだけなら切り替えを出さない。 */
  views?: readonly SchedulerView[];
  /** 選んでいる日（YYYY-MM-DD）。この日を含む月・週・日を表示する。既定は今日。 */
  date?: string;
  defaultDate?: string;
  onDateChange?: (date: string) => void;
  /** 今日（YYYY-MM-DD）。既定は端末の今日。null で印を付けない。サーバーで描くなら渡す（端末と時差がずれない）。 */
  today?: string | null;
  /** 週の始まり（0 = 日曜）。既定 0。 */
  firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** 祝日（日付 → 名前）。省略すると labels.holidays（日本語の既定は日本の祝日）、null で出さない。 */
  holidays?: HolidayResolver | null;
  /** 時間の表（週・日）に出す時間の始まりと終わり（'HH:mm'。時に丸める）。既定 '00:00' と '24:00'。 */
  dayStart?: string;
  dayEnd?: string;
  /** 時間の表の 1 コマの分。押して選ぶ時間帯と、予定を動かす刻みになる。既定 30。 */
  slotMinutes?: 5 | 10 | 15 | 20 | 30 | 60;
  /** 時間の表を開いたとき、上端に出す時刻（'HH:mm'）。既定 '08:00'。 */
  scrollTime?: string;
  /** 時刻の書き方。省略すると labels.locale の慣習（ja-JP は 24 時間、en-US は 12 時間）。 */
  hourCycle?: HourCycle;
  /** 月の表示で、1 日に並べる予定の数。入りきらないぶんは「+2」のボタンから開く。既定 3。 */
  maxEventsPerDay?: number;
  /** 予定を押したとき。詳しい中身や編集の窓を開く。 */
  onEventSelect?: (event: SchedulerEvent) => void;
  /** 空いた日・時間帯を押したとき（升の上の Enter・Space でも）。予定を足す窓を開く。 */
  onSlotSelect?: (slot: SchedulerSlot) => void;
  /**
   * 予定を動かした・長さを変えたとき。受け取って events を更新する（部品は予定を書き換えない）。
   * 渡すと、locked でない予定を引いて動かせ、予定の上の Alt + 矢印でも動く。
   */
  onEventChange?: (change: SchedulerChange) => void;
  className?: string;
}

const VIEWS: readonly SchedulerView[] = ['month', 'week', 'day', 'agenda'];

interface Formats {
  /** 升の読み上げ名（2026年10月20日火曜日）。 */
  full: Intl.DateTimeFormat;
  /** 予定の日（10月20日(火)）。 */
  day: Intl.DateTimeFormat;
  /** 予定の日時（10月20日(火) 10:00）。 */
  stamp: Intl.DateTimeFormat;
  /** 日の表示の題（2026年10月20日(火)）。 */
  date: Intl.DateTimeFormat;
  month: Intl.DateTimeFormat;
  weekday: Intl.DateTimeFormat;
  weekdayNarrow: Intl.DateTimeFormat;
  weekdayLong: Intl.DateTimeFormat;
  time: Intl.DateTimeFormat;
  /** 時間の表の目盛り（10時 / 10 AM）。 */
  hour: Intl.DateTimeFormat;
}

function makeFormats(locale: string, cycle: HourCycle): Formats {
  const clock: Intl.DateTimeFormatOptions = { hour: cycle === 'h23' ? '2-digit' : 'numeric', minute: '2-digit', hourCycle: cycle };
  return {
    full: dateFormatter(locale, { dateStyle: 'full' }),
    day: dateFormatter(locale, { month: 'short', day: 'numeric', weekday: 'short' }),
    stamp: dateFormatter(locale, { month: 'short', day: 'numeric', weekday: 'short', ...clock }),
    date: dateFormatter(locale, { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short' }),
    month: dateFormatter(locale, { year: 'numeric', month: 'long' }),
    weekday: dateFormatter(locale, { weekday: 'short' }),
    weekdayNarrow: dateFormatter(locale, { weekday: 'narrow' }),
    weekdayLong: dateFormatter(locale, { weekday: 'long' }),
    time: timeFormatter(locale, cycle),
    hour: dateFormatter(locale, { hour: 'numeric', hourCycle: cycle }),
  };
}

/**
 * 予定の日時を書く（「10月20日(火) 10:00〜11:30」「10月20日(火)〜10月22日(木)」）。
 * 範囲の書き方まで Intl に任せると、日本語は「10時00分～11時30分」と、1 つの時刻の書き方（10:00）と揃わない。
 * 両端を 1 つずつ書いて、つなぎ方は文言（schedulerRange）に持たせる。
 */
function whenOf(formats: Formats, join: (start: string, end: string) => string, allDay: boolean, start: number, end: number): string {
  if (allDay) {
    const first = formats.day.format(minutesAsDate(start));
    const last = formats.day.format(minutesAsDate(end - DAY_MINUTES));
    return first === last ? first : join(first, last);
  }
  const first = formats.stamp.format(minutesAsDate(start));
  if (end <= start) return first;
  const last = dayOf(start) === dayOf(end) ? formats.time : formats.stamp;
  return join(first, last.format(minutesAsDate(end)));
}

const percent = (ratio: number): string => `${String(Math.round(ratio * 100_000) / 1000)}%`;

/**
 * 曜日の字。短い書き方と 1 字の書き方の両方を描き、器の幅で CSS が出し分ける
 * （タイ語の「อาทิตย์」のように、短い書き方でも狭い升に収まらない言語がある）。読み上げには出さない所で使う。
 */
function weekdayText(formats: Formats, day: string): ReactNode {
  const date = parseISO(day);
  return (
    <>
      <span className="g-sched-weekday-short">{formats.weekday.format(date)}</span>
      <span className="g-sched-weekday-narrow">{formats.weekdayNarrow.format(date)}</span>
    </>
  );
}

/**
 * 時刻の列の字。午前・午後の語と時を別の塊にして、狭い列で折れる所をその境目だけにする
 * （塊にしないと「오전 8 / 시」「上午10 / 時」のように、数字と単位の間で折れる）。
 */
function hourLabel(format: Intl.DateTimeFormat, minute: number): ReactNode {
  const parts = format.formatToParts(timeAsDate(minute));
  const at = parts.findIndex((part) => part.type === 'dayPeriod');
  const period = parts[at];
  if (!period) return parts.map((part) => part.value).join('');
  const chunk = (from: number, to?: number): ReactNode => {
    const text = parts
      .slice(from, to)
      .map((part) => part.value)
      .join('');
    const word = text.trim();
    if (!word) return text;
    // 語の外の空白は塊の外に残す（折れるのはそこになる）
    const start = text.indexOf(word);
    return (
      <>
        {text.slice(0, start)}
        <span className="g-sched-hour-part">{word}</span>
        {text.slice(start + word.length)}
      </>
    );
  };
  return (
    <>
      {chunk(0, at)}
      <span className="g-sched-hour-part">{period.value}</span>
      {chunk(at + 1)}
    </>
  );
}

/**
 * 予定表。U-42 / U-43。
 *
 * 月・週・日・一覧の 4 つの表示を、頭の帯で切り替える。月の表示は日の升に予定を並べ（日をまたぐ予定は帯）、
 * 週と日の表示は時間の表に置く（重なる予定は横に分ける）。日付は 'YYYY-MM-DD'、時刻つきは 'YYYY-MM-DDTHH:mm' の
 * 文字列で、時差は扱わない（Calendar・TimePicker と同じ）。
 *
 * 升は grid で、矢印キーで日（時間の表では時間帯も）を移る。Home / End は週の端、PageUp / PageDown は前と次の期間。
 * 升の上の Enter・Space と、升を押す操作は同じ（onSlotSelect）。予定はボタンで、押すと onEventSelect。
 * 月の表示では、Tab で止まる予定を選んでいる日のものに絞る（1 か月ぶんは多すぎる）。
 *
 * onEventChange を渡すと、予定を引いて動かせる（時間の表では下の端を引いて伸ばせる）。指では長く押してから引く。
 * 引けない人のために、予定の上の Alt + 矢印でも動き（Shift を足すと長さ）、動かしたら新しい日時を読み上げる。
 * 押して開く編集の窓（onEventSelect）にも日時の欄を置くこと（1 本の指で、引かずに変えられる道。WCAG 2.5.7）。
 */
export function Scheduler({
  label,
  events,
  view,
  defaultView,
  onViewChange,
  views = VIEWS,
  date,
  defaultDate,
  onDateChange,
  today,
  firstDayOfWeek = 0,
  holidays,
  dayStart = '00:00',
  dayEnd = '24:00',
  slotMinutes: slotProp = 30,
  scrollTime = '08:00',
  hourCycle,
  maxEventsPerDay = 3,
  onEventSelect,
  onSlotSelect,
  onEventChange,
  className,
  ...rest
}: SchedulerProps): ReactNode {
  const labels = useLabels();
  const { locale } = labels;
  const cycle = hourCycle ?? hourCycleOf(locale);
  const formats = useMemo(() => makeFormats(locale, cycle), [locale, cycle]);
  const sep = listSeparator(locale);
  const holidayOf = holidays === undefined ? labels.holidays : holidays;
  const base = useId();
  const titleId = `${base}-title`;
  const hintId = `${base}-hint`;
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  /** キーで升を移ったあと、描き終えたらフォーカスを移す。頭の帯のボタンでは移さない。 */
  const moveFocus = useRef(false);
  /** 動かした予定。描き直した後に、置いた先でフォーカスを戻す。 */
  const refocus = useRef<string | null>(null);

  const offered = views.length > 0 ? views : VIEWS;
  // 読めない today は、印を出さない（日付の計算を落とさない）
  const todayDay = today === undefined ? todayISO() : validISO(today);
  // コマの分が正の数でなければ（設定から来た 0 など）、既定に戻す
  const slotMinutes = slotProp > 0 ? slotProp : 30;
  const [current, setCurrent] = useControllable<SchedulerView>(view, defaultView ?? offered[0] ?? 'month', onViewChange);
  const [picked, setSelected] = useControllable<string>(date, defaultDate ?? todayDay ?? todayISO(), onDateChange);
  // 読めない日付（アドレスから来た値など）は、今日として描く
  const selected = validISO(picked) ?? todayDay ?? todayISO();
  /** 時間の表で指している時間帯（その日の 0 時からの分）。null は上の行（その日そのもの）。 */
  const [slot, setSlot] = useState<number | null>(null);
  /** 「ほか」の窓を開いている日。 */
  const [more, setMore] = useState<string | null>(null);
  const [status, setStatus] = useState({ text: '' });
  /** 利用側に頼んだ変更（予定と、頼む前の日時）。focus は、置いた先の予定へフォーカスを戻すか。 */
  const asked = useRef<{ id: string; start: number; end: number; focus: boolean } | null>(null);
  /** 端末のいまの時刻（その日の 0 時からの分）。サーバーと端末で食い違うので、描いた後に入れる。 */
  const [clock, setClock] = useState<number | null>(null);

  // 時間の表に出す時間。時に丸め、読めない・逆さまなら 1 日ぶん
  const from = Math.floor((parseTime(dayStart) ?? 0) / 60) * 60;
  const until = dayEnd === '24:00' ? DAY_MINUTES : Math.ceil((parseTime(dayEnd) ?? DAY_MINUTES) / 60) * 60;
  const to = until > from ? until : DAY_MINUTES;
  const timed = current === 'week' || current === 'day';
  const selectable = Boolean(onSlotSelect);
  const cursor = slot !== null && slot >= from && slot < to && (slot - from) % slotMinutes === 0 ? slot : null;
  /** 上の行から時間の表へ降りるときの時間帯。最後に指していた所、無ければ開いたときに見えている所。 */
  const lastSlot = useRef<number | null>(null);

  const bookings = useMemo(
    () =>
      events.flatMap((event) => {
        const booking = readEvent(event);
        if (!booking) warnOnce(`scheduler-start:${event.id}`, `Scheduler: 予定「${event.id}」の start が読めないので、描かない（'YYYY-MM-DD' か 'YYYY-MM-DDTHH:mm' で渡すこと）。`);
        return booking ? [booking] : [];
      }),
    [events],
  );
  const byId = useMemo(() => new Map(bookings.map((booking) => [booking.event.id, booking])), [bookings]);
  warnDuplicateKeys(
    'Scheduler',
    'events の id',
    events.map((event) => event.id),
  );
  if (onEventChange && !onEventSelect) {
    warnOnce(
      'scheduler-change-without-select',
      'Scheduler: onEventChange を渡すなら onEventSelect も渡し、開いた窓で日時を変えられるようにすること（引く動きができない人の道。WCAG 2.5.7）。',
    );
  }

  const when = (allDay: boolean, start: number, end: number): string => whenOf(formats, labels.schedulerRange, allDay, start, end);

  const commit = (booking: Booking, start: number, end: number): void => {
    if (!onEventChange || (start === booking.start && end === booking.end)) return;
    // 日が変わると予定は作り直され、フォーカスを失う。予定表の中（か、どこにも無い）なら、置いた先へ戻す
    const root = rootRef.current;
    const active = root?.ownerDocument.activeElement;
    const focus = Boolean(root && (!active || active === root.ownerDocument.body || root.contains(active)));
    asked.current = { id: booking.event.id, start: booking.start, end: booking.end, focus };
    onEventChange({ event: booking.event, ...stampRange(booking.allDay, start, end) });
  };

  // 頼んだ変更は、予定が実際に変わった後に読み上げる（いまの日時を言う）。利用側が受け入れなかったら、何も言わず、日も動かさない
  useEffect(() => {
    const request = asked.current;
    if (!request) return;
    asked.current = null;
    const now = byId.get(request.id);
    if (!now || (now.start === request.start && now.end === request.end)) return;
    if (request.focus) refocus.current = request.id;
    // 同じ文でも描き直す（置いた先へフォーカスを戻すため）
    setStatus({ text: labels.schedulerChanged(now.event.title, when(now.allDay, now.start, now.end)) });
    // 動かした先の日を選ぶ（表示の外へ出たら、表示が追いかける）
    setSelected(dayOf(now.start));
  }, [bookings]);

  const drag = useBookingDrag({ rootRef, from, to, slot: slotMinutes, bookingOf: (id) => byId.get(id), onDrop: commit });
  const { draft } = drag;
  const dragged = draft ? byId.get(draft.id) : undefined;
  const preview: Booking | null = draft && dragged ? { ...dragged, start: draft.start, end: draft.end } : null;

  useLayoutEffect(() => {
    const id = refocus.current;
    const root = rootRef.current;
    if (id === null || !root) return;
    refocus.current = null;
    const target = [...root.querySelectorAll<HTMLElement>('[data-sched-event]')].find((element) => element.dataset.schedEvent === id);
    if (target && root.ownerDocument.activeElement !== target) target.focus();
  });

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    // 利用側が受け入れなかった移動の控えが残っていても、ほかの所（頭の帯のボタン）からフォーカスを奪わない
    const body = bodyRef.current;
    const active = document.activeElement;
    if (body && (!active || active === document.body || body.contains(active))) body.querySelector<HTMLElement>('[data-roving="0"]')?.focus();
  }, [selected, cursor, current]);

  useEffect(() => {
    if (!timed) return undefined;
    const read = (): void => {
      const now = new Date();
      setClock(now.getHours() * 60 + now.getMinutes());
    };
    read();
    const timer = setInterval(read, 60_000);
    return () => clearInterval(timer);
  }, [timed]);

  // 時間の表を開いたら、朝の時刻を上端に出す（0 時から描くので、そのままでは夜中が見える）
  useLayoutEffect(() => {
    const viewport = scrollRef.current;
    if (!timed || !viewport) return;
    const at = Math.min(Math.max(parseTime(scrollTime) ?? from, from), to);
    viewport.scrollTop = ((at - from) / (to - from)) * viewport.scrollHeight;
  }, [timed, from, to, scrollTime]);

  /** 前・次の期間の同じ日。 */
  const shift = (day: string, amount: number): string =>
    current === 'week' ? addDays(day, amount * 7) : current === 'day' ? addDays(day, amount) : addMonths(day, amount);

  const weekOf = (day: string): string[] => {
    const first = startOfWeek(day, firstDayOfWeek);
    return daysFrom(first, addDays(first, 6));
  };
  const days = current === 'week' ? weekOf(selected) : [selected];
  // 週の名前は、終わりの側が始まる所で分けておく（狭い器で折れる所を、そこに決める）
  const week = current === 'week' ? splitDateRange(locale, { start: days[0] ?? selected, end: days[days.length - 1] ?? selected }) : null;
  const title = week ? week.join('') : (current === 'day' ? formats.date : formats.month).format(parseISO(selected));

  const timeOf = (at: number): string => formats.time.format(minutesAsDate(at));
  const rangeOf = (start: number, end: number): string => (end <= start ? timeOf(start) : labels.schedulerRange(timeOf(start), timeOf(end)));
  /**
   * 時間の表の予定に出す時刻。始まり（とつなぎ）と終わりを別の塊にして、幅に入りきらなければ
   * 終わりの塊ごと隠せるようにする（字の途中で切らない）。文言が終わりの時刻を末尾に置かない言語では、1 つのまま。
   */
  const rangeParts = (start: number, end: number): ReactNode => {
    const text = rangeOf(start, end);
    const at = end <= start ? -1 : text.lastIndexOf(timeOf(end));
    if (at <= 0) return text;
    return (
      <>
        <span className="g-sched-time-part">{text.slice(0, at)}</span>
        <span className="g-sched-time-part">{text.slice(at)}</span>
      </>
    );
  };

  const pick = (day: string, minute: number | null): void => {
    if (!onSlotSelect) return;
    const at = toMinutes(day, minute ?? 0);
    onSlotSelect(
      minute === null ? { start: day, end: day, allDay: true } : { ...stampRange(false, at, at + slotMinutes), allDay: false },
    );
  };

  const onCellClick = (event: ReactMouseEvent<HTMLElement>, day: string, minute: number | null): void => {
    // 升の中の予定・「ほか」のボタン・開いた窓を押したときは、升を押したことにしない
    if ((event.target as HTMLElement).closest('button, [role="dialog"], [data-sched-event]')) return;
    if (minute !== null) lastSlot.current = minute;
    setSelected(day);
    setSlot(minute);
    pick(day, minute);
  };

  const onGridKey = (event: ReactKeyboardEvent<HTMLElement>): void => {
    // 升の上のキーだけを受ける（中の予定やボタンの上では、矢印を奪わない）
    if ((event.target as HTMLElement).getAttribute('role') !== 'gridcell' || event.altKey || event.ctrlKey || event.metaKey) return;
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    let day = selected;
    let minute = timed ? cursor : null;
    switch (event.key) {
      case 'ArrowLeft':
        day = addDays(day, rtl ? 1 : -1);
        break;
      case 'ArrowRight':
        day = addDays(day, rtl ? -1 : 1);
        break;
      case 'ArrowUp':
        if (!timed) day = addDays(day, -7);
        else if (minute !== null) minute = minute - slotMinutes >= from ? minute - slotMinutes : null;
        break;
      case 'ArrowDown':
        if (!timed) day = addDays(day, 7);
        else if (minute !== null) minute = Math.min(minute + slotMinutes, to - slotMinutes);
        else if (selectable) {
          const start = lastSlot.current ?? parseTime(scrollTime) ?? from;
          minute = Math.min(Math.max(from + Math.floor((start - from) / slotMinutes) * slotMinutes, from), to - slotMinutes);
        }
        break;
      case 'Home':
        if (current !== 'day') day = startOfWeek(day, firstDayOfWeek);
        break;
      case 'End':
        if (current !== 'day') day = addDays(startOfWeek(day, firstDayOfWeek), 6);
        break;
      case 'PageUp':
        day = !timed && event.shiftKey ? addMonths(day, -12) : shift(day, -1);
        break;
      case 'PageDown':
        day = !timed && event.shiftKey ? addMonths(day, 12) : shift(day, 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        pick(day, minute);
        return;
      default:
        return;
    }
    event.preventDefault();
    if (day === selected && minute === (timed ? cursor : null)) return;
    moveFocus.current = true;
    if (minute !== null) lastSlot.current = minute;
    setSelected(day);
    if (timed) setSlot(minute);
  };

  const onEventKey = (event: ReactKeyboardEvent<HTMLElement>, booking: Booking, zone: DragZone): void => {
    if (!event.altKey || event.ctrlKey || event.metaKey) return;
    const across = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    const down = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (across === 0 && down === 0) return;
    event.preventDefault();
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    // 見えている向きに動かす。横は 1 日。縦は、時間の表なら 1 コマ、月の表示なら 1 週
    const along = (rtl ? -across : across) * DAY_MINUTES;
    const delta = across !== 0 ? along : zone === 'time' ? down * slotMinutes : current === 'month' ? down * 7 * DAY_MINUTES : 0;
    if (delta === 0) return;
    if (!event.shiftKey) {
      commit(booking, booking.start + delta, booking.end + delta);
      return;
    }
    // Shift を足すと、終わりだけを動かす。終日は日ごと、時刻つきは時間の表でコマごと
    if (booking.allDay ? across === 0 : zone !== 'time' || down === 0) return;
    // 1 コマより短い予定を、縮める操作で 1 コマへ伸ばさない
    commit(booking, booking.start, Math.max(booking.end + delta, Math.min(booking.end, booking.start + (booking.allDay ? DAY_MINUTES : slotMinutes))));
  };

  interface Shape {
    /** 題の前に出す時刻。 */
    time?: ReactNode;
    before?: boolean;
    after?: boolean;
    /** Tab で止まるか（月の表示では、選んでいる日の予定だけ）。 */
    tabbable?: boolean;
  }

  const eventNode = (booking: Booking, zone: DragZone | 'list', shape: Shape): ReactNode => {
    const { event } = booking;
    const movable = zone !== 'list' && Boolean(onEventChange) && !event.locked;
    const shared = {
      className: 'g-sched-event',
      style: event.color ? ({ '--g-sched-color': event.color } as CSSProperties) : undefined,
      'data-sched-event': event.id,
      'data-banner': isBanner(booking) ? '' : undefined,
      'data-continues': shape.before ? (shape.after ? 'both' : 'before') : shape.after ? 'after' : undefined,
      'data-dragging': draft?.id === event.id ? '' : undefined,
    };
    const time = shape.time ? (
      <span className="g-sched-event-time" aria-hidden="true">
        {shape.time}
      </span>
    ) : null;
    // 見える文字は飾りにして、読み上げ名（題と日時）は 1 つにまとめる。時間の表では題を先に（縦に積むので、切れるのは時刻の側）
    const content = (
      <>
        {zone === 'time' ? null : time}
        <span className="g-sched-event-title" aria-hidden="true">
          {event.title}
        </span>
        {zone === 'time' ? time : null}
        <span className="g-sr-only">{[event.title, when(booking.allDay, booking.start, booking.end)].join(sep)}</span>
      </>
    );
    if (!onEventSelect && !movable) return <div {...shared}>{content}</div>;
    return (
      <button
        type="button"
        {...shared}
        tabIndex={shape.tabbable === false ? -1 : undefined}
        aria-describedby={movable ? hintId : undefined}
        onClick={() => {
          // 「ほか」の窓の中から選んだら、窓ごと消える前に起点へフォーカスを戻す（開いた先を閉じた後に、そこへ戻れる）
          if (zone === 'list') rootRef.current?.querySelector<HTMLElement>('.g-sched-more[aria-expanded="true"]')?.focus();
          setMore(null);
          onEventSelect?.(event);
        }}
        onPointerDown={movable ? (press) => drag.press(press, booking, 'move', zone) : undefined}
        onKeyDown={movable ? (key) => onEventKey(key, booking, zone) : undefined}
      >
        {content}
      </button>
    );
  };

  /** その日の予定の一覧（一覧の表示と、「ほか」の窓）。 */
  const eventList = (list: readonly Booking[], labelledBy?: string): ReactNode => (
    <ul className="g-sched-list" role="list" aria-labelledby={labelledBy}>
      {list.map((booking) => (
        <li key={booking.event.id}>
          {eventNode(booking, 'list', {
            time: booking.allDay
              ? labels.allDay
              : isBanner(booking)
                ? when(false, booking.start, booking.end)
                : rangeOf(booking.start, booking.end),
          })}
        </li>
      ))}
    </ul>
  );

  /**
   * 日の升の 1 行。月の表示の週（limit は 1 日に並べる数）と、時間の表の上の行（limit は null。終日と帯だけを全部並べる）。
   * 日をまたぐ帯は、始まりの升に置いて幅を伸ばす（升をまたいで 1 つのボタンにする）。
   */
  const dayRow = (rowDays: readonly string[], limit: number | null): ReactNode => {
    const month = limit !== null;
    const items = layoutLanes(month ? bookings : bookings.filter(isBanner), rowDays);
    const lanes = limit ?? Math.max(1, ...items.map((item) => item.lane + 1));
    const chosen = rowDays.indexOf(selected);
    return (
      <div key={rowDays[0]} role="row" className="g-sched-row" style={{ '--g-sched-lanes': lanes } as CSSProperties}>
        {month ? null : (
          <div role="rowheader" className="g-sched-gutter">
            {labels.allDay}
          </div>
        )}
        {rowDays.map((day, column) => {
          const covering = items.filter((item) => item.from <= column && column <= item.to);
          const count = covering.length;
          const rest = covering.filter((item) => item.lane >= lanes).length;
          const own = items.filter((item) => item.from === column && item.lane < lanes);
          const holiday = holidayOf?.(day) ?? null;
          const roving = day === selected && (month || cursor === null);
          const dayName = formats.day.format(parseISO(day));
          const name = [formats.full.format(parseISO(day)), month ? null : labels.allDay, holiday, month && count > 0 ? labels.schedulerEventCount(count) : null]
            .filter(Boolean)
            .join(sep);
          return (
            <div
              key={day}
              role="gridcell"
              className="g-sched-cell"
              aria-label={name}
              aria-selected={roving}
              aria-current={day === todayDay ? 'date' : undefined}
              tabIndex={roving ? 0 : -1}
              data-roving={roving ? '0' : undefined}
              data-sched-day={day}
              data-weekday={weekdayOf(day)}
              data-holiday={holiday ? '' : undefined}
              data-outside={month && day.slice(0, 7) !== selected.slice(0, 7) ? '' : undefined}
              data-over={preview && draft?.zone === 'days' && isOn(preview, day) ? '' : undefined}
              onClick={(event) => onCellClick(event, day, null)}
            >
              <div className="g-sched-date" aria-hidden="true">
                {month ? null : <span className="g-sched-weekday">{weekdayText(formats, day)}</span>}
                <span className="g-sched-daynum">{parseISO(day).getUTCDate()}</span>
                {holiday ? <span className="g-sched-holiday">{holiday}</span> : null}
              </div>
              {own.length > 0 ? (
                <ul className="g-sched-lanes" role="list">
                  {own.map((item) => (
                    <li
                      key={item.booking.event.id}
                      className="g-sched-lane"
                      style={{ gridRow: item.lane + 1, '--g-sched-span': item.to - item.from + 1 } as CSSProperties}
                    >
                      {eventNode(item.booking, 'days', {
                        time: month && !isBanner(item.booking) ? timeOf(item.booking.start) : undefined,
                        before: item.before,
                        after: item.after,
                        tabbable: !month || (item.from <= chosen && chosen <= item.to),
                      })}
                    </li>
                  ))}
                </ul>
              ) : null}
              {month && count > 0 ? (
                <Popover
                  open={more === day}
                  onOpenChange={(open) => setMore(open ? day : null)}
                  title={[dayName, holiday].filter(Boolean).join(sep)}
                  className="g-sched-pop"
                  trigger={
                    <button type="button" className="g-sched-more" data-rest={rest} tabIndex={day === selected ? undefined : -1}>
                      <span className="g-sched-more-rest" aria-hidden="true">
                        +{rest}
                      </span>
                      <span className="g-sched-more-all" aria-hidden="true">
                        {count}
                      </span>
                      <span className="g-sr-only">{[dayName, labels.schedulerEventCount(count)].join(sep)}</span>
                    </button>
                  }
                >
                  {eventList(bookingsOn(bookings, day))}
                </Popover>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  };

  const monthView = (): ReactNode => {
    const weeks = monthWeeks(selected, firstDayOfWeek);
    return (
      <div className="g-sched-month" role="grid" aria-labelledby={titleId} onKeyDown={onGridKey}>
        <div role="row" className="g-sched-weekdays">
          {(weeks[0] ?? []).map((day) => (
            <div key={day} role="columnheader" className="g-sched-weekday" aria-label={formats.weekdayLong.format(parseISO(day))} data-weekday={weekdayOf(day)}>
              <span aria-hidden="true">{weekdayText(formats, day)}</span>
            </div>
          ))}
        </div>
        {weeks.map((week) => dayRow(week, Math.max(1, Math.floor(maxEventsPerDay))))}
      </div>
    );
  };

  const timeView = (): ReactNode => {
    const slots = Array.from({ length: Math.ceil((to - from) / slotMinutes) }, (_, index) => from + index * slotMinutes);
    const movable = Boolean(onEventChange);
    return (
      <div className="g-sched-timeview" style={{ '--g-sched-days': days.length } as CSSProperties}>
        <div className="g-sched-top" role="grid" aria-labelledby={titleId} onKeyDown={onGridKey}>
          {dayRow(days, null)}
        </div>
        <ScrollArea ref={scrollRef} className="g-sched-scroll">
          <div className="g-sched-time" style={{ '--g-sched-slots': slots.length, '--g-sched-slot': slotMinutes } as CSSProperties}>
            {/* 押して選べないなら、升は目盛りの線でしかない（読み上げにも Tab にも出さない） */}
            <div
              className="g-sched-slots"
              role={selectable ? 'grid' : undefined}
              aria-label={selectable ? labels.schedulerSlots : undefined}
              aria-hidden={selectable ? undefined : true}
              onKeyDown={selectable ? onGridKey : undefined}
            >
              {slots.map((minute) => (
                <div key={minute} role={selectable ? 'row' : undefined} className="g-sched-slotrow" data-hour={minute % 60 === 0 ? '' : undefined}>
                  <div role={selectable ? 'rowheader' : undefined} className="g-sched-gutter">
                    {minute % 60 === 0 ? (
                      <span className="g-sched-hour" aria-hidden={selectable ? true : undefined}>
                        {hourLabel(formats.hour, minute)}
                      </span>
                    ) : null}
                    {selectable ? <span className="g-sr-only">{formats.time.format(timeAsDate(minute))}</span> : null}
                  </div>
                  {days.map((day) => {
                    const roving = day === selected && cursor === minute;
                    return selectable ? (
                      <div
                        key={day}
                        role="gridcell"
                        className="g-sched-slot"
                        aria-label={[formats.full.format(parseISO(day)), formats.time.format(timeAsDate(minute))].join(sep)}
                        aria-selected={roving}
                        tabIndex={roving ? 0 : -1}
                        data-roving={roving ? '0' : undefined}
                        onClick={(event) => onCellClick(event, day, minute)}
                      />
                    ) : (
                      <div key={day} className="g-sched-slot" />
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="g-sched-columns">
              {days.map((day) => {
                const blocks = layoutDay(bookings, day, from, to);
                const ghosts = preview && draft?.zone === 'time' ? layoutDay([preview], day, from, to) : [];
                return (
                  <div
                    key={day}
                    className="g-sched-column"
                    data-sched-column={day}
                    data-today={day === todayDay ? '' : undefined}
                    data-weekday={weekdayOf(day)}
                    data-holiday={holidayOf?.(day) ? '' : undefined}
                  >
                    {blocks.length > 0 ? (
                      <ol className="g-sched-blocks" role="list" aria-label={formats.full.format(parseISO(day))}>
                        {blocks.map((block) => (
                          <li
                            key={block.booking.event.id}
                            className="g-sched-block"
                            style={{
                              insetBlockStart: percent(block.top),
                              blockSize: percent(block.height),
                              insetInlineStart: percent(block.column / block.columns),
                              inlineSize: percent(1 / block.columns),
                            }}
                          >
                            {eventNode(block.booking, 'time', {
                              time: rangeParts(block.booking.start, block.booking.end),
                              before: block.before,
                              after: block.after,
                            })}
                            {movable && !block.booking.event.locked && !block.after ? (
                              <span
                                className="g-sched-resize"
                                aria-hidden="true"
                                onPointerDown={(press) => drag.press(press, block.booking, 'resize', 'time')}
                              />
                            ) : null}
                          </li>
                        ))}
                      </ol>
                    ) : null}
                    {ghosts.map((ghost) => (
                      <div
                        key="preview"
                        className="g-sched-preview"
                        aria-hidden="true"
                        style={{ insetBlockStart: percent(ghost.top), blockSize: percent(ghost.height) }}
                      >
                        {rangeOf(ghost.booking.start, ghost.booking.end)}
                      </div>
                    ))}
                    {day === todayDay && clock !== null && clock >= from && clock < to ? (
                      <div className="g-sched-now" aria-hidden="true" style={{ insetBlockStart: percent((clock - from) / (to - from)) }} />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </ScrollArea>
      </div>
    );
  };

  const agendaView = (): ReactNode => {
    const first = startOfMonth(selected);
    const listed = daysFrom(first, addDays(addMonths(first, 1), -1))
      .map((day) => ({ day, list: bookingsOn(bookings, day) }))
      .filter((entry) => entry.list.length > 0);
    if (listed.length === 0) return <p className="g-sched-empty">{labels.schedulerEmpty}</p>;
    return (
      <ol className="g-sched-agenda" role="list" aria-labelledby={titleId}>
        {listed.map(({ day, list }) => {
          const holiday = holidayOf?.(day) ?? null;
          const dayId = `${base}-day-${day}`;
          return (
            <li key={day} className="g-sched-agenda-day">
              <p
                id={dayId}
                className="g-sched-agenda-date"
                aria-current={day === todayDay ? 'date' : undefined}
                data-weekday={weekdayOf(day)}
                data-holiday={holiday ? '' : undefined}
              >
                {[formats.day.format(parseISO(day)), holiday].filter(Boolean).join(sep)}
              </p>
              {eventList(list, dayId)}
            </li>
          );
        })}
      </ol>
    );
  };

  return (
    <div
      {...domPassthrough(rest, 'Scheduler')}
      ref={rootRef}
      className={cx('g-sched', className)}
      role="group"
      aria-label={label}
      data-view={current}
      data-dragging={draft ? draft.kind : undefined}
    >
      <Toolbar label={labels.schedulerToolbar} className="g-sched-bar">
        {todayDay === null ? null : (
          <Button size="sm" onClick={() => setSelected(todayDay)}>
            {labels.today}
          </Button>
        )}
        <IconButton size="sm" className="g-sched-nav" label={labels.schedulerPrevious(current)} onClick={() => setSelected(shift(selected, -1))}>
          <Icon name="chevronLeft" />
        </IconButton>
        <IconButton size="sm" className="g-sched-nav" label={labels.schedulerNext(current)} onClick={() => setSelected(shift(selected, 1))}>
          <Icon name="chevronRight" />
        </IconButton>
        <p id={titleId} className="g-sched-title" aria-live="polite" aria-atomic="true">
          {week?.[1] ? (
            <>
              {week[0]}
              <wbr />
              {week[1]}
            </>
          ) : (
            title
          )}
        </p>
        {offered.length > 1 ? (
          <ToolbarGroup label={labels.schedulerView} align="end">
            {offered.map((option) => (
              <Button key={option} size="sm" variant="tertiary" aria-pressed={option === current} onClick={() => setCurrent(option)}>
                {labels.schedulerViewName(option)}
              </Button>
            ))}
          </ToolbarGroup>
        ) : null}
      </Toolbar>
      <div ref={bodyRef} className="g-sched-body">
        {current === 'month' ? monthView() : current === 'agenda' ? agendaView() : timeView()}
      </div>
      {onEventChange ? (
        <span id={hintId} hidden>
          {labels.schedulerMoveHint}
        </span>
      ) : null}
      <span className="g-sr-only" role="status">
        {status.text}
      </span>
    </div>
  );
}
