/**
 * 予定表（U-42 表示とキー・U-43 予定を動かす）。
 *
 * 見た目と実際のドラッグ（マウスと指）はヘッドレス Chrome で確かめる。ここでは役割と名前・キー・ポインタの流れ・
 * 呼び出しと読み上げを見る。jsdom はレイアウトを持たないので、日の升は 100px 四方、時間の表の列は
 * 幅 100px・高さ 1440px（1 分が 1px）に見立てる。
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  GassanProvider,
  Scheduler,
  englishLabels,
  type SchedulerChange,
  type SchedulerEvent,
  type SchedulerProps,
  type SchedulerSlot,
} from '../src';
import { resetWarnings } from '../src/internal/dom';
import { layoutDay, layoutLanes, monthWeeks, readEvent, stampRange, toMinutes, type Booking } from '../src/internal/schedule';
import { mockDirection } from './utils';

// 「いま」の線は端末の時計で決まる。日時を決めた時刻から始め、実際の時間で進める（テストの中で本物の時計に戻さない）
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
  vi.setSystemTime(new Date(2026, 9, 20, 14, 30));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  resetWarnings();
});

/** 2026 年 10 月。20 日は火曜。12 日はスポーツの日。 */
const EVENTS: SchedulerEvent[] = [
  { id: 'standup', title: '朝会', start: '2026-10-20T09:30', end: '2026-10-20T10:00' },
  { id: 'review', title: '設計レビュー', start: '2026-10-20T10:00', end: '2026-10-20T11:30', color: '#0a7755' },
  { id: 'lunch', title: '昼食会', start: '2026-10-20T12:00' },
  { id: 'trip', title: '出張', start: '2026-10-21', end: '2026-10-23' },
  { id: 'release', title: 'リリース', start: '2026-10-23' },
  { id: 'camp', title: '合宿', start: '2026-10-24', end: '2026-10-26' },
];

const rect = (left: number, top: number, width: number, height: number): DOMRect => ({
  x: left,
  y: top,
  left,
  top,
  right: left + width,
  bottom: top + height,
  width,
  height,
  toJSON: () => ({}),
});

/** 日の升は左から 100px ごと・行は上から 100px ごと。時間の表の列は左から 100px ごとで、高さ 1440px（1 分が 1px）。 */
function mockLayout(): void {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (!(this instanceof HTMLElement)) return rect(0, 0, 0, 0);
    if (this.dataset.schedDay !== undefined) {
      const row = this.parentElement;
      const rows = [...(row?.parentElement?.querySelectorAll('.g-sched-row') ?? [])];
      const cells = [...(row?.querySelectorAll('[data-sched-day]') ?? [])];
      return rect(cells.indexOf(this) * 100, (row ? rows.indexOf(row) : 0) * 100, 100, 100);
    }
    if (this.dataset.schedColumn !== undefined) {
      return rect([...(this.parentElement?.children ?? [])].indexOf(this) * 100, 0, 100, 1440);
    }
    return rect(0, 0, 0, 0);
  });
}

type Extra = Partial<Omit<SchedulerProps, 'label' | 'events'>>;

/** events を自分で持つ予定表（動かしたら反映する）。 */
function Board({ initial = EVENTS, onEventChange, ...props }: Extra & { initial?: SchedulerEvent[] }): ReactNode {
  const [events, setEvents] = useState(initial);
  return (
    <Scheduler
      label="チームの予定"
      events={events}
      today="2026-10-20"
      onEventChange={(change) => {
        setEvents((current) => current.map((event) => (event.id === change.event.id ? { ...event, start: change.start, end: change.end } : event)));
        onEventChange?.(change);
      }}
      {...props}
    />
  );
}

const show = (props: Extra = {}, events: readonly SchedulerEvent[] = EVENTS) =>
  render(<Scheduler label="チームの予定" events={events} today="2026-10-20" {...props} />);

const cell = (name: string | RegExp): HTMLElement => screen.getByRole('gridcell', { name });
const event = (name: string | RegExp): HTMLElement => screen.getByRole('button', { name });
const title = (): string => document.querySelector('.g-sched-title')?.textContent ?? '';
const status = (): string => document.querySelector('.g-sched > [role="status"]')?.textContent ?? '';
const pressed = (): string[] =>
  within(screen.getByRole('group', { name: '表示' }))
    .getAllByRole('button', { pressed: true })
    .map((button) => button.textContent ?? '');

/** 引く。押した点から 6px 動かして引き始め、to まで動かす（離さない）。動きは window が受ける。 */
function dragTo(element: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }): void {
  fireEvent.pointerDown(element, { pointerId: 1, button: 0, clientX: from.x, clientY: from.y });
  fireEvent.pointerMove(document.body, { pointerId: 1, clientX: from.x, clientY: from.y + 6 });
  fireEvent.pointerMove(document.body, { pointerId: 1, clientX: to.x, clientY: to.y });
}
const drop = (to: { x: number; y: number }): boolean => fireEvent.pointerUp(document.body, { pointerId: 1, clientX: to.x, clientY: to.y });

/* -------------------------------------------------------------------------- */
/* U-42                                                                       */
/* -------------------------------------------------------------------------- */

describe('Scheduler / 月の表示', () => {
  it('U-42 月の表示は名前のあるまとまりで、月の名前の付いた grid に曜日の見出しと、その月に掛かる週だけを並べる', () => {
    show({ defaultDate: '2026-10-20' });
    expect(screen.getByRole('group', { name: 'チームの予定' })).toHaveAttribute('data-view', 'month');
    expect(title()).toBe('2026年10月');
    const grid = screen.getByRole('grid', { name: '2026年10月' });
    expect(within(grid).getAllByRole('columnheader').map((header) => header.getAttribute('aria-label'))).toEqual([
      '日曜日',
      '月曜日',
      '火曜日',
      '水曜日',
      '木曜日',
      '金曜日',
      '土曜日',
    ]);
    // 9/27〜10/31 の 5 週（曜日の見出しの行を足して 6 行）
    expect(within(grid).getAllByRole('row')).toHaveLength(6);
    expect(within(grid).getAllByRole('gridcell')).toHaveLength(35);
    expect(cell(/^2026年9月27日日曜日/)).toHaveAttribute('data-outside');
    expect(cell(/^2026年10月1日木曜日/)).not.toHaveAttribute('data-outside');
  });

  it('U-42 日の升の名前は日付・祝日・予定の数。今日は aria-current、選んでいる日は aria-selected で、Tab で止まるのはその升だけ', () => {
    show({ defaultDate: '2026-10-21' });
    expect(cell('2026年10月12日月曜日、スポーツの日')).toHaveAttribute('data-holiday');
    expect(cell('2026年10月20日火曜日、予定 3 件')).toHaveAttribute('aria-current', 'date');
    expect(cell('2026年10月21日水曜日、予定 1 件')).toHaveAttribute('aria-selected', 'true');
    expect(cell('2026年10月21日水曜日、予定 1 件')).toHaveAttribute('tabindex', '0');
    expect(cell('2026年10月20日火曜日、予定 3 件')).toHaveAttribute('aria-selected', 'false');
    expect(document.querySelectorAll('.g-sched-cell[tabindex="0"]')).toHaveLength(1);
  });

  it('U-42 予定は題と日時を名前に持つボタン。時刻つきは始まりの日に時刻を添え、日をまたぐ予定は升をまたぐ 1 つの帯にする', () => {
    show({ defaultDate: '2026-10-20', onEventSelect: () => undefined });
    const review = event('設計レビュー、10月20日(火) 10:00〜11:30');
    expect(review.querySelector('.g-sched-event-time')).toHaveTextContent('10:00');
    expect(review.style.getPropertyValue('--g-sched-color')).toBe('#0a7755');
    // end を省いた時刻つきの予定は 1 時間
    expect(event('昼食会、10月20日(火) 12:00〜13:00')).toBeInTheDocument();
    const trip = event('出張、10月21日(水)〜10月23日(金)');
    expect(trip).toHaveAttribute('data-banner');
    expect(trip.closest('li')?.style.getPropertyValue('--g-sched-span')).toBe('3');
    expect(trip.closest('[role="gridcell"]')).toHaveAttribute('data-sched-day', '2026-10-21');
    expect(screen.getAllByRole('button', { name: /^出張/ })).toHaveLength(1);
  });

  it('U-42 週をまたぐ帯は週ごとに分け、続きがあることを端の形で示す', () => {
    show({ defaultDate: '2026-10-20', onEventSelect: () => undefined });
    const [first, second] = screen.getAllByRole('button', { name: '合宿、10月24日(土)〜10月26日(月)' });
    expect(first).toHaveAttribute('data-continues', 'after');
    expect(first?.closest('[role="gridcell"]')).toHaveAttribute('data-sched-day', '2026-10-24');
    expect(second).toHaveAttribute('data-continues', 'before');
    expect(second?.closest('[role="gridcell"]')).toHaveAttribute('data-sched-day', '2026-10-25');
    expect(second?.closest('li')?.style.getPropertyValue('--g-sched-span')).toBe('2');
  });

  it('U-42 予定を押すと onEventSelect。受け取らず動かせもしない予定は、ボタンにしない', async () => {
    const user = userEvent.setup();
    const onEventSelect = vi.fn();
    const { unmount } = show({ defaultDate: '2026-10-20', onEventSelect });
    await user.click(event(/^朝会/));
    expect(onEventSelect).toHaveBeenCalledWith(EVENTS[0]);
    unmount();
    show({ defaultDate: '2026-10-20' });
    expect(screen.queryByRole('button', { name: /^朝会/ })).toBeNull();
    expect(screen.getByText('朝会、10月20日(火) 09:30〜10:00')).toBeInTheDocument();
  });

  it('U-42 1 日に並べる数を超えた日は「+2」のボタンから、その日の予定をすべて並べた窓を開く。窓の中の予定を押すと窓を閉じる', async () => {
    const user = userEvent.setup();
    const onEventSelect = vi.fn();
    const many: SchedulerEvent[] = [
      ...EVENTS,
      { id: 'sync', title: '進み具合の共有', start: '2026-10-20T15:00', end: '2026-10-20T15:30' },
      { id: 'leave', title: '佐藤さん休み', start: '2026-10-20' },
    ];
    show({ defaultDate: '2026-10-20', onEventSelect }, many);
    const more = event('10月20日(火)、予定 5 件');
    expect(more).toHaveAttribute('data-rest', '2');
    expect(more.querySelector('.g-sched-more-rest')).toHaveTextContent('+2');
    // 入りきる日のボタンは、狭い器で件数を出すために置いてある（広い器では CSS で消す）
    expect(event('10月23日(金)、予定 2 件')).toHaveAttribute('data-rest', '0');
    expect(screen.queryByRole('button', { name: /^進み具合の共有/ })).toBeNull();
    await user.click(more);
    const dialog = screen.getByRole('dialog', { name: '10月20日(火)' });
    // 終日の予定を先に、ほかは始まりの順
    expect(within(dialog).getAllByRole('button').map((button) => button.querySelector('.g-sched-event-title')?.textContent)).toEqual([
      '佐藤さん休み',
      '朝会',
      '設計レビュー',
      '昼食会',
      '進み具合の共有',
    ]);
    expect(within(dialog).getByRole('button', { name: /^佐藤さん休み/ }).querySelector('.g-sched-event-time')).toHaveTextContent('終日');
    await user.click(within(dialog).getByRole('button', { name: /^進み具合の共有/ }));
    expect(onEventSelect).toHaveBeenCalledWith(many[6]);
    expect(more).toHaveAttribute('aria-expanded', 'false');
  });

  it('U-42 Tab で止まる予定は、選んでいる日のものだけ（その日に掛かる帯を含む）', () => {
    show({ defaultDate: '2026-10-22', onEventSelect: () => undefined });
    expect(event(/^出張/)).not.toHaveAttribute('tabindex');
    expect(event(/^朝会/)).toHaveAttribute('tabindex', '-1');
    expect(event(/^リリース/)).toHaveAttribute('tabindex', '-1');
    expect(event('10月22日(木)、予定 1 件')).not.toHaveAttribute('tabindex');
    expect(event('10月20日(火)、予定 3 件')).toHaveAttribute('tabindex', '-1');
  });
});

describe('Scheduler / キーと升', () => {
  it('U-42 矢印キーで日を移り、Home / End は週の端、PageUp / PageDown は前と次の月（Shift で 1 年）。フォーカスは升に付いていく', async () => {
    const user = userEvent.setup();
    const onDateChange = vi.fn();
    show({ defaultDate: '2026-10-20', onDateChange });
    cell(/^2026年10月20日/).focus();
    await user.keyboard('{ArrowRight}');
    expect(onDateChange).toHaveBeenLastCalledWith('2026-10-21');
    expect(cell(/^2026年10月21日/)).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(cell(/^2026年10月28日/)).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowUp}');
    expect(cell(/^2026年10月20日/)).toHaveFocus();
    await user.keyboard('{Home}');
    expect(cell(/^2026年10月18日/)).toHaveFocus();
    await user.keyboard('{End}');
    expect(cell(/^2026年10月24日/)).toHaveFocus();
    await user.keyboard('{PageDown}');
    expect(title()).toBe('2026年11月');
    expect(cell(/^2026年11月24日/)).toHaveFocus();
    await user.keyboard('{Shift>}{PageUp}{/Shift}');
    expect(title()).toBe('2025年11月');
    // 月の端を越えると、表示が追いかける
    await user.keyboard('{PageUp}{Home}{ArrowLeft}');
    expect(title()).toBe('2025年10月');
    expect(cell(/^2025年10月18日/)).toHaveFocus();
  });

  it('U-42 右から左の言語では、←→ の向きを返す', async () => {
    const user = userEvent.setup();
    mockDirection();
    render(
      <div dir="rtl">
        <Scheduler label="チームの予定" events={EVENTS} today="2026-10-20" defaultDate="2026-10-20" />
      </div>,
    );
    cell(/^2026年10月20日/).focus();
    await user.keyboard('{ArrowLeft}');
    expect(cell(/^2026年10月21日/)).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(cell(/^2026年10月19日/)).toHaveFocus();
  });

  it('U-42 升の上の Enter・Space と、升を押す操作は、同じ onSlotSelect（その日）。升の中の予定を押しても呼ばない', async () => {
    const user = userEvent.setup();
    const onSlotSelect = vi.fn<(slot: SchedulerSlot) => void>();
    const onEventSelect = vi.fn();
    show({ defaultDate: '2026-10-20', onSlotSelect, onEventSelect });
    cell(/^2026年10月20日/).focus();
    await user.keyboard('{Enter}');
    expect(onSlotSelect).toHaveBeenLastCalledWith({ start: '2026-10-20', end: '2026-10-20', allDay: true });
    await user.keyboard('{ArrowRight} ');
    expect(onSlotSelect).toHaveBeenLastCalledWith({ start: '2026-10-21', end: '2026-10-21', allDay: true });
    await user.click(cell(/^2026年10月8日/));
    expect(onSlotSelect).toHaveBeenLastCalledWith({ start: '2026-10-08', end: '2026-10-08', allDay: true });
    expect(cell(/^2026年10月8日/)).toHaveAttribute('aria-selected', 'true');
    expect(onSlotSelect).toHaveBeenCalledTimes(3);
    await user.click(event(/^朝会/));
    expect(onEventSelect).toHaveBeenCalledTimes(1);
    expect(onSlotSelect).toHaveBeenCalledTimes(3);
    // 予定の上の矢印キーでは、日を移らない
    event(/^朝会/).focus();
    await user.keyboard('{ArrowRight}');
    expect(cell(/^2026年10月8日/)).toHaveAttribute('aria-selected', 'true');
  });
});

describe('Scheduler / 頭の帯', () => {
  it('U-42 頭の帯はツールバーで、今日・前へ・次への名前を表示に合わせて言い分け、期間の名前は変わるたびに読み上げる', async () => {
    const user = userEvent.setup();
    const onDateChange = vi.fn();
    show({ defaultDate: '2026-10-05', onDateChange });
    const bar = screen.getByRole('toolbar', { name: '期間と表示' });
    expect(document.querySelector('.g-sched-title')).toHaveAttribute('aria-live', 'polite');
    await user.click(within(bar).getByRole('button', { name: '次の月' }));
    expect(onDateChange).toHaveBeenLastCalledWith('2026-11-05');
    expect(title()).toBe('2026年11月');
    await user.click(within(bar).getByRole('button', { name: '前の月' }));
    await user.click(within(bar).getByRole('button', { name: '今日' }));
    expect(onDateChange).toHaveBeenLastCalledWith('2026-10-20');
    await user.click(within(bar).getByRole('button', { name: '週' }));
    expect(title()).toBe('2026/10/18～2026/10/24');
    // 週の名前が狭い器で折れる所は、終わりの側が始まる所（数字の途中や、つなぎの字の前では折らせない）
    expect(document.querySelector('.g-sched-title wbr')?.previousSibling?.textContent).toBe('2026/10/18～');
    await user.click(within(bar).getByRole('button', { name: '次の週' }));
    expect(onDateChange).toHaveBeenLastCalledWith('2026-10-27');
    await user.click(within(bar).getByRole('button', { name: '日' }));
    expect(title()).toBe('2026年10月27日(火)');
    await user.click(within(bar).getByRole('button', { name: '前の日' }));
    expect(onDateChange).toHaveBeenLastCalledWith('2026-10-26');
  });

  it('U-42 表示の切り替えは aria-pressed のボタン。views で出す表示と並びを決め、1 つだけなら切り替えを出さない。today が null なら「今日」を出さない', async () => {
    const user = userEvent.setup();
    const onViewChange = vi.fn();
    const { unmount } = show({ defaultDate: '2026-10-20', onViewChange });
    expect(within(screen.getByRole('group', { name: '表示' })).getAllByRole('button').map((button) => button.textContent)).toEqual(['月', '週', '日', '一覧']);
    expect(pressed()).toEqual(['月']);
    await user.click(screen.getByRole('button', { name: '一覧' }));
    expect(onViewChange).toHaveBeenLastCalledWith('agenda');
    expect(pressed()).toEqual(['一覧']);
    unmount();
    const second = show({ defaultDate: '2026-10-20', views: ['week', 'day'] });
    expect(pressed()).toEqual(['週']);
    second.unmount();
    render(<Scheduler label="チームの予定" events={EVENTS} today={null} defaultDate="2026-10-20" views={['month']} />);
    expect(screen.queryByRole('group', { name: '表示' })).toBeNull();
    expect(screen.queryByRole('button', { name: '今日' })).toBeNull();
    expect(document.querySelector('[aria-current="date"]')).toBeNull();
  });

  it('U-42 view と date は外から決められる（渡した値のまま描き、変えたいときは onViewChange / onDateChange で知らせる）', async () => {
    const user = userEvent.setup();
    const onViewChange = vi.fn();
    const onDateChange = vi.fn();
    show({ view: 'week', date: '2026-10-20', onViewChange, onDateChange });
    await user.click(screen.getByRole('button', { name: '月' }));
    await user.click(screen.getByRole('button', { name: '次の週' }));
    expect(onViewChange).toHaveBeenCalledWith('month');
    expect(onDateChange).toHaveBeenCalledWith('2026-10-27');
    expect(pressed()).toEqual(['週']);
    expect(title()).toBe('2026/10/18～2026/10/24');
  });
});

describe('Scheduler / 週と日の表示', () => {
  it('U-42 週の表示は、上の行（日と、終日・日をまたぐ予定）と時間の表。時刻つきの予定は日ごとの一覧に、時刻の順で置く', () => {
    show({ defaultView: 'week', defaultDate: '2026-10-20', onEventSelect: () => undefined });
    const top = screen.getByRole('grid', { name: '2026/10/18～2026/10/24' });
    expect(within(top).getByRole('rowheader')).toHaveTextContent('終日');
    expect(within(top).getAllByRole('gridcell')).toHaveLength(7);
    expect(within(top).getByRole('gridcell', { name: '2026年10月20日火曜日、終日' })).toHaveAttribute('aria-current', 'date');
    expect(within(top).getByRole('button', { name: /^出張/ }).closest('li')?.style.getPropertyValue('--g-sched-span')).toBe('3');
    // 時刻つきの予定は、上の行には出さない
    expect(within(top).queryByRole('button', { name: /^朝会/ })).toBeNull();
    const day = screen.getByRole('list', { name: '2026年10月20日火曜日' });
    expect(within(day).getAllByRole('button').map((button) => button.querySelector('.g-sched-event-title')?.textContent)).toEqual([
      '朝会',
      '設計レビュー',
      '昼食会',
    ]);
    const review = within(day).getByRole('button', { name: '設計レビュー、10月20日(火) 10:00〜11:30' });
    expect(review.querySelector('.g-sched-event-time')).toHaveTextContent('10:00〜11:30');
    // 10:00〜11:30 は、24 時間の表の 41.667% から 6.25% ぶん
    expect(review.closest('li')?.style.insetBlockStart).toBe('41.667%');
    expect(review.closest('li')?.style.blockSize).toBe('6.25%');
    expect(document.querySelector('[data-sched-column="2026-10-20"]')).toHaveAttribute('data-today');
  });

  it('U-42 時間の重なる予定は横に分け、短い予定にも 30 分ぶんの高さを持たせる', () => {
    const overlapping: SchedulerEvent[] = [
      { id: 'a', title: '面談', start: '2026-10-20T10:00', end: '2026-10-20T11:00' },
      { id: 'b', title: '来客', start: '2026-10-20T10:30', end: '2026-10-20T11:30' },
      { id: 'c', title: '電話', start: '2026-10-20T13:00', end: '2026-10-20T13:10' },
    ];
    show({ defaultView: 'day', defaultDate: '2026-10-20', onEventSelect: () => undefined }, overlapping);
    const box = (name: RegExp): CSSStyleDeclaration | undefined => event(name).closest('li')?.style;
    expect(box(/^面談/)?.inlineSize).toBe('50%');
    expect(box(/^面談/)?.insetInlineStart).toBe('0%');
    expect(box(/^来客/)?.inlineSize).toBe('50%');
    expect(box(/^来客/)?.insetInlineStart).toBe('50%');
    expect(box(/^電話/)?.inlineSize).toBe('100%');
    expect(box(/^電話/)?.blockSize).toBe('2.083%');
  });

  it('U-42 onSlotSelect があると、時間の表は「時間帯」の grid。升の名前は日付と時刻で、押すと 1 コマぶんの時間帯を渡す', async () => {
    const user = userEvent.setup();
    const onSlotSelect = vi.fn<(slot: SchedulerSlot) => void>();
    show({ defaultView: 'week', defaultDate: '2026-10-20', onSlotSelect });
    const grid = screen.getByRole('grid', { name: '時間帯' });
    expect(within(grid).getAllByRole('row')).toHaveLength(48);
    expect(within(grid).getAllByRole('rowheader')[1]).toHaveTextContent('00:30');
    await user.click(within(grid).getByRole('gridcell', { name: '2026年10月22日木曜日、10:00' }));
    expect(onSlotSelect).toHaveBeenLastCalledWith({ start: '2026-10-22T10:00', end: '2026-10-22T10:30', allDay: false });
    expect(within(grid).getByRole('gridcell', { name: '2026年10月22日木曜日、10:00' })).toHaveAttribute('aria-selected', 'true');
    // 最後のコマは、次の日の 0 時まで
    await user.click(within(grid).getByRole('gridcell', { name: '2026年10月24日土曜日、23:30' }));
    expect(onSlotSelect).toHaveBeenLastCalledWith({ start: '2026-10-24T23:30', end: '2026-10-25T00:00', allDay: false });
    await user.click(screen.getByRole('gridcell', { name: '2026年10月19日月曜日、終日' }));
    expect(onSlotSelect).toHaveBeenLastCalledWith({ start: '2026-10-19', end: '2026-10-19', allDay: true });
  });

  it('U-42 時間の表でも矢印キーで升を移る。上の行から ↓ で時間帯へ降り、いちばん上の時間帯から ↑ で上の行へ戻る。PageDown は次の週', async () => {
    const user = userEvent.setup();
    const onSlotSelect = vi.fn<(slot: SchedulerSlot) => void>();
    show({ defaultView: 'week', defaultDate: '2026-10-20', onSlotSelect, dayStart: '08:00', dayEnd: '18:00', slotMinutes: 60 });
    const top = (name: string): HTMLElement => screen.getByRole('gridcell', { name: `${name}、終日` });
    const slot = (name: string): HTMLElement => screen.getByRole('gridcell', { name });
    top('2026年10月20日火曜日').focus();
    await user.keyboard('{ArrowDown}');
    expect(slot('2026年10月20日火曜日、08:00')).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowRight}');
    expect(slot('2026年10月21日水曜日、09:00')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onSlotSelect).toHaveBeenLastCalledWith({ start: '2026-10-21T09:00', end: '2026-10-21T10:00', allDay: false });
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(top('2026年10月21日水曜日')).toHaveFocus();
    // 降りるときは、最後に指していた時間帯へ
    await user.keyboard('{ArrowDown}');
    expect(slot('2026年10月21日水曜日、08:00')).toHaveFocus();
    await user.keyboard('{End}{PageDown}');
    expect(slot('2026年10月31日土曜日、08:00')).toHaveFocus();
    expect(title()).toBe('2026/10/25～2026/10/31');
    // 表に出す時間は 8 時から 18 時まで（1 時間のコマで 10 行）
    expect(within(screen.getByRole('grid', { name: '時間帯' })).getAllByRole('row')).toHaveLength(10);
  });

  it('U-42 onSlotSelect が無ければ、時間の表の升は目盛りの線でしかない（読み上げにも Tab にも出さない）', () => {
    show({ defaultView: 'week', defaultDate: '2026-10-20' });
    expect(screen.queryByRole('grid', { name: '時間帯' })).toBeNull();
    expect(document.querySelector('.g-sched-slots')).toHaveAttribute('aria-hidden', 'true');
    expect(document.querySelector('.g-sched-slots [tabindex]')).toBeNull();
    expect(document.querySelector('.g-sched-hour')?.textContent).toBe('0時');
  });

  it('U-42 表に出す時間の外へ掛かる予定は、見える所だけを描いて、続きがあることを端の形で示す', () => {
    const late: SchedulerEvent[] = [
      { id: 'early', title: '早番', start: '2026-10-20T06:00', end: '2026-10-20T10:00' },
      { id: 'night', title: '夜勤', start: '2026-10-20T22:00', end: '2026-10-21T06:00' },
    ];
    const { unmount } = show({ defaultView: 'day', defaultDate: '2026-10-20', dayStart: '08:00', dayEnd: '18:00', onEventSelect: () => undefined }, late);
    expect(event(/^早番/)).toHaveAttribute('data-continues', 'before');
    expect(event(/^早番/).closest('li')?.style.insetBlockStart).toBe('0%');
    expect(event(/^早番/).closest('li')?.style.blockSize).toBe('20%');
    expect(screen.queryByRole('button', { name: /^夜勤/ })).toBeNull();
    unmount();
    // 日をまたぐ（24 時間に満たない）予定は、時間の表の両方の日に分けて描く
    show({ defaultView: 'week', defaultDate: '2026-10-20', onEventSelect: () => undefined }, late);
    const [first, second] = screen.getAllByRole('button', { name: '夜勤、10月20日(火) 22:00〜10月21日(水) 06:00' });
    expect(first).toHaveAttribute('data-continues', 'after');
    expect(second).toHaveAttribute('data-continues', 'before');
    expect(second?.closest('[data-sched-column]')).toHaveAttribute('data-sched-column', '2026-10-21');
  });

  it('U-42 今日の列には、端末のいまの時刻に線を引く（描いた後に入れる。today が null なら引かない）', () => {
    const { unmount } = show({ defaultView: 'week', defaultDate: '2026-10-20' });
    const line = document.querySelector<HTMLElement>('.g-sched-now');
    expect(line?.closest('[data-sched-column]')).toHaveAttribute('data-sched-column', '2026-10-20');
    // 14:30 は 24 時間の 60.417%
    expect(line?.style.insetBlockStart).toBe('60.417%');
    expect(line).toHaveAttribute('aria-hidden', 'true');
    unmount();
    render(<Scheduler label="チームの予定" events={EVENTS} today={null} defaultView="week" defaultDate="2026-10-20" />);
    expect(document.querySelector('.g-sched-now')).toBeNull();
  });

  it('U-42 日の表示は 1 日ぶんの列。題は年月日と曜日', () => {
    show({ defaultView: 'day', defaultDate: '2026-10-20', onSlotSelect: () => undefined });
    expect(title()).toBe('2026年10月20日(火)');
    expect(within(screen.getByRole('grid', { name: '2026年10月20日(火)' })).getAllByRole('gridcell')).toHaveLength(1);
    expect(document.querySelectorAll('[data-sched-column]')).toHaveLength(1);
  });
});

describe('Scheduler / 一覧と書式', () => {
  it('U-42 一覧の表示は、その月の予定のある日を並べる。日の見出しが一覧の名前になり、終日の予定を先に、時刻つきは始まりと終わりを添える', () => {
    show({ defaultView: 'agenda', defaultDate: '2026-10-05', onEventSelect: () => undefined });
    const agenda = screen.getByRole('list', { name: '2026年10月' });
    expect([...agenda.querySelectorAll('.g-sched-agenda-date')].map((heading) => heading.textContent)).toEqual([
      '10月20日(火)',
      '10月21日(水)',
      '10月22日(木)',
      '10月23日(金)',
      '10月24日(土)',
      '10月25日(日)',
      '10月26日(月)',
    ]);
    const day = screen.getByRole('list', { name: '10月20日(火)' });
    expect(within(day).getAllByRole('button').map((button) => button.querySelector('.g-sched-event-time')?.textContent)).toEqual([
      '09:30〜10:00',
      '10:00〜11:30',
      '12:00〜13:00',
    ]);
    expect(within(screen.getByRole('list', { name: '10月23日(金)' })).getAllByRole('button').map((button) => button.textContent)).toEqual([
      '終日出張出張、10月21日(水)〜10月23日(金)',
      '終日リリースリリース、10月23日(金)',
    ]);
    expect(agenda.querySelector('[aria-current="date"]')).toHaveTextContent('10月20日(火)');
  });

  it('U-42 一覧の表示で、その月に予定が無ければ、そう書く', () => {
    show({ defaultView: 'agenda', defaultDate: '2026-12-01' });
    expect(screen.getByText('この期間に予定はありません')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: '2026年12月' })).toBeNull();
  });

  it('U-42 文言と日時の書き方は言語に合わせる（英語は 12 時間の時計。hourCycle で変えられる）。祝日は labels.holidays か holidays', () => {
    const { unmount } = render(
      <GassanProvider labels={englishLabels}>
        <Scheduler label="Team schedule" events={EVENTS} today="2026-10-20" defaultView="week" defaultDate="2026-10-20" onEventSelect={() => undefined} />
      </GassanProvider>,
    );
    expect(screen.getByRole('toolbar', { name: 'Period and view' })).toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: 'View' })).getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Month',
      'Week',
      'Day',
      'Agenda',
    ]);
    expect(screen.getByRole('button', { name: 'Previous week' })).toBeInTheDocument();
    // Intl は、数字と AM の間や、範囲の線の前後に、幅の違う空白を入れる（\s で受ける）
    expect(title()).toMatch(/^Oct 18\s–\s24, 2026$/);
    expect(screen.getByRole('button', { name: /^設計レビュー, Tue, Oct 20, 10:00\sAM – 11:30\sAM$/ })).toBeInTheDocument();
    expect(screen.getByRole('gridcell', { name: 'Tuesday, October 20, 2026, All day' })).toBeInTheDocument();
    expect(document.querySelector('.g-sched-hour')?.textContent).toMatch(/^12\sAM$/);
    unmount();
    show({ defaultDate: '2026-10-20', hourCycle: 'h12', holidays: (day) => (day === '2026-10-20' ? '創立記念日' : null), onEventSelect: () => undefined });
    expect(event('設計レビュー、10月20日(火) 午前10:00〜午前11:30')).toBeInTheDocument();
    expect(cell('2026年10月20日火曜日、創立記念日、予定 3 件')).toBeInTheDocument();
    expect(cell('2026年10月12日月曜日')).not.toHaveAttribute('data-holiday');
  });

  it('U-42 時刻の列の字は、午前・午後の語と時を別の塊にする（狭い列でも、数字と単位の間では折れない）', () => {
    const parts = (index: number): (string | null)[] =>
      [...(document.querySelectorAll('.g-sched-hour')[index]?.querySelectorAll('.g-sched-hour-part') ?? [])].map((part) => part.textContent);
    const { unmount } = show({ defaultView: 'week', defaultDate: '2026-10-20', hourCycle: 'h12' });
    expect(parts(9)).toEqual(['午前', '9時']);
    expect(parts(13)).toEqual(['午後', '1時']);
    expect(document.querySelectorAll('.g-sched-hour')[13]?.textContent).toBe('午後1時');
    unmount();
    // 語の間の空白は塊の外に残す（折れるのはそこになる）
    const english = render(
      <GassanProvider labels={englishLabels}>
        <Scheduler label="Team schedule" events={EVENTS} today="2026-10-20" defaultView="week" defaultDate="2026-10-20" />
      </GassanProvider>,
    );
    expect(parts(9)).toEqual(['9', 'AM']);
    expect(document.querySelectorAll('.g-sched-hour')[9]?.textContent).toMatch(/^9\sAM$/);
    english.unmount();
    // 午前・午後の語が無い書き方は、分けない
    show({ defaultView: 'week', defaultDate: '2026-10-20' });
    expect(parts(9)).toEqual([]);
    expect(document.querySelectorAll('.g-sched-hour')[9]?.textContent).toBe('9時');
  });

  it('U-42 狭い器で出し分けるために、曜日は短い書き方と 1 字の書き方を、時間の表の予定の時刻は始まりと終わりを、別の塊で描く', () => {
    const texts = (root: Element | null | undefined, selector: string): (string | null)[] =>
      [...(root?.querySelectorAll(selector) ?? [])].map((part) => part.textContent);
    const english = render(
      <GassanProvider labels={englishLabels}>
        <Scheduler label="Team schedule" events={EVENTS} today="2026-10-20" defaultView="week" defaultDate="2026-10-20" onEventSelect={() => undefined} />
      </GassanProvider>,
    );
    const weekday = document.querySelector('.g-sched-top .g-sched-weekday');
    expect(texts(weekday, '.g-sched-weekday-short')).toEqual(['Sun']);
    expect(texts(weekday, '.g-sched-weekday-narrow')).toEqual(['S']);
    // 始まりの塊はつなぎの線と空白まで持つ（終わりの塊ごと隠れても、続きがあると分かる）
    const [start, end] = texts(event(/^設計レビュー/), '.g-sched-time-part');
    expect(start).toMatch(/^10:00\sAM – $/);
    expect(end).toMatch(/^11:30\sAM$/);
    english.unmount();
    // 月の表示の曜日の見出しも 2 通り。読み上げ名は長い書き方のまま
    show({ defaultDate: '2026-10-20' });
    const header = screen.getAllByRole('columnheader')[2];
    expect(header).toHaveAttribute('aria-label', '火曜日');
    expect(texts(header, '.g-sched-weekday-short, .g-sched-weekday-narrow')).toEqual(['火', '火']);
  });

  it('U-42 start が読めない予定は描かず、id の重複と一緒に開発時に警告する', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    show({ defaultDate: '2026-10-20' }, [
      { id: 'bad', title: '壊れた予定', start: '10/20 10:00' },
      { id: 'dup', title: '1 つめ', start: '2026-10-20' },
      { id: 'dup', title: '2 つめ', start: '2026-10-21' },
    ]);
    expect(screen.queryByText(/壊れた予定/)).toBeNull();
    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages.some((message) => message.includes('「bad」の start が読めない'))).toBe(true);
    expect(messages.some((message) => message.includes('events の id が重複している（dup）'))).toBe(true);
  });

  it('U-42 読めない date・defaultDate・today（日付でない文字列・日時の文字列）でも落ちず、今日（読めなければ端末の今日）を選ぶ', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    for (const value of ['abc', '2026/10/20', '2026-10-20T09:00', '2026-13-45']) {
      const { unmount } = show({ date: value });
      expect(title()).toBe('2026年10月');
      expect(cell(/^2026年10月20日/)).toHaveAttribute('aria-selected', 'true');
      unmount();
    }
    for (const view of ['month', 'week', 'day', 'agenda'] as const) {
      const { unmount } = show({ defaultDate: 'abc', defaultView: view });
      expect(title()).not.toBe('');
      unmount();
    }
    // today が読めなければ、印を付けず、端末の今日（2026-10-20）を選ぶ
    show({ today: 'abc' });
    expect(cell(/^2026年10月20日/)).toHaveAttribute('aria-selected', 'true');
    expect(document.querySelector('[aria-current="date"]')).toBeNull();
  });

  it('U-42 slotMinutes が正の数でなければ（0・NaN）、30 分のコマで描く', () => {
    for (const value of [0, Number.NaN, -15]) {
      const { unmount } = show({ defaultView: 'day', defaultDate: '2026-10-20', slotMinutes: value as 30, onSlotSelect: () => undefined });
      expect(screen.getAllByRole('gridcell', { name: /^2026年10月20日火曜日、\d/ })).toHaveLength(48);
      unmount();
    }
  });

  it('U-42 「ほか」の窓の中の予定をキーで選ぶと、窓が消える前に、窓を開いたボタンへフォーカスを戻す（開いた先を閉じた後に、そこへ戻れる）', async () => {
    const user = userEvent.setup();
    const many: SchedulerEvent[] = [
      ...EVENTS,
      { id: 'sync', title: '進み具合の共有', start: '2026-10-20T15:00', end: '2026-10-20T15:30' },
      { id: 'leave', title: '佐藤さん休み', start: '2026-10-20' },
    ];
    show({ defaultDate: '2026-10-20', onEventSelect: () => undefined }, many);
    const more = event('10月20日(火)、予定 5 件');
    more.focus();
    await user.keyboard('{Enter}');
    within(screen.getByRole('dialog', { name: '10月20日(火)' })).getByRole('button', { name: /^進み具合の共有/ }).focus();
    await user.keyboard('{Enter}');
    expect(more).toHaveAttribute('aria-expanded', 'false');
    expect(more).toHaveFocus();
  });

  it('U-42 利用側が受け入れなかった日の移動（date を制御）の後、頭の帯の「次の月」を押しても、フォーカスを升へ奪わない', async () => {
    const user = userEvent.setup();
    function Guarded(): ReactNode {
      const [date, setDate] = useState('2026-10-01');
      return (
        <Scheduler
          label="チームの予定"
          events={[]}
          today="2026-10-20"
          date={date}
          onDateChange={(next) => {
            if (next >= '2026-10-01') setDate(next);
          }}
        />
      );
    }
    render(<Guarded />);
    act(() => cell(/^2026年10月1日/).focus());
    await user.keyboard('{ArrowLeft}');
    expect(title()).toBe('2026年10月');
    const next = screen.getByRole('button', { name: '次の月' });
    next.focus();
    await user.keyboard('{Enter}');
    expect(title()).toBe('2026年11月');
    expect(next).toHaveFocus();
    // 升の上のキーでは、これまでどおりフォーカスが付いていく
    act(() => cell(/^2026年11月1日/).focus());
    await user.keyboard('{ArrowRight}');
    expect(cell(/^2026年11月2日/)).toHaveFocus();
  });
});

/* -------------------------------------------------------------------------- */
/* U-43                                                                       */
/* -------------------------------------------------------------------------- */

describe('Scheduler / 予定をキーで動かす', () => {
  it('U-43 月の表示では、予定の上の Alt + ←→ で 1 日、Alt + ↑↓ で 1 週動かす。新しい日時を渡して読み上げ、フォーカスは予定に付いていく', async () => {
    const user = userEvent.setup();
    const onEventChange = vi.fn<(change: SchedulerChange) => void>();
    render(<Board defaultDate="2026-10-20" onEventChange={onEventChange} onEventSelect={() => undefined} />);
    event(/^朝会/).focus();
    expect(event(/^朝会/)).toHaveAccessibleDescription('Alt と矢印キーで動かせます。Shift を足すと長さが変わります');
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(onEventChange).toHaveBeenLastCalledWith({ event: EVENTS[0], start: '2026-10-21T09:30', end: '2026-10-21T10:00' });
    expect(status()).toBe('「朝会」を 10月21日(水) 09:30〜10:00 に変えました');
    expect(event('朝会、10月21日(水) 09:30〜10:00')).toHaveFocus();
    // 動かした先の日を選ぶ（Tab で止まる予定も付いていく）
    expect(cell(/^2026年10月21日/)).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(event('朝会、10月28日(水) 09:30〜10:00')).toHaveFocus();
    await user.keyboard('{Alt>}{ArrowUp}{ArrowLeft}{/Alt}');
    expect(event('朝会、10月20日(火) 09:30〜10:00')).toHaveFocus();
    // 月の端を越えると、表示が追いかける
    await user.keyboard('{Alt>}{ArrowDown}{ArrowDown}{/Alt}');
    expect(title()).toBe('2026年11月');
    expect(event('朝会、11月3日(火) 09:30〜10:00')).toHaveFocus();
  });

  it('U-43 終日の予定は、Alt + Shift + ←→ で終わりの日を動かす（1 日より短くはならない）。終わりは、その日を含む日付で渡す', async () => {
    const user = userEvent.setup();
    const onEventChange = vi.fn<(change: SchedulerChange) => void>();
    render(<Board defaultDate="2026-10-22" onEventChange={onEventChange} onEventSelect={() => undefined} />);
    event(/^出張/).focus();
    await user.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}');
    expect(onEventChange).toHaveBeenLastCalledWith({ event: EVENTS[3], start: '2026-10-21', end: '2026-10-24' });
    expect(status()).toBe('「出張」を 10月21日(水)〜10月24日(土) に変えました');
    await user.keyboard('{Alt>}{Shift>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Shift}{/Alt}');
    expect(onEventChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: '2026-10-21', end: '2026-10-21' }));
    expect(onEventChange).toHaveBeenCalledTimes(4);
    // 終日の予定をまるごと動かす
    await user.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    expect(onEventChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: '2026-10-20', end: '2026-10-20' }));
    // 月の表示では、時刻つきの予定の長さは変えない（時間が見えない）
    event(/^朝会/).focus();
    await user.keyboard('{Alt>}{Shift>}{ArrowDown}{ArrowRight}{/Shift}{/Alt}');
    expect(onEventChange).toHaveBeenCalledTimes(5);
  });

  it('U-43 時間の表では、Alt + ↑↓ で 1 コマ、Alt + ←→ で 1 日動かし、Alt + Shift + ↑↓ で終わりを 1 コマ動かす（1 コマより短くはならない）', async () => {
    const user = userEvent.setup();
    const onEventChange = vi.fn<(change: SchedulerChange) => void>();
    render(<Board defaultView="week" defaultDate="2026-10-20" slotMinutes={15} onEventChange={onEventChange} onEventSelect={() => undefined} />);
    event(/^朝会/).focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(onEventChange).toHaveBeenLastCalledWith({ event: EVENTS[0], start: '2026-10-20T09:45', end: '2026-10-20T10:15' });
    expect(event('朝会、10月20日(火) 09:45〜10:15')).toHaveFocus();
    await user.keyboard('{Alt>}{ArrowUp}{ArrowLeft}{/Alt}');
    expect(event('朝会、10月19日(月) 09:30〜10:00')).toHaveFocus();
    await user.keyboard('{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}');
    expect(status()).toBe('「朝会」を 10月19日(月) 09:30〜10:15 に変えました');
    await user.keyboard('{Alt>}{Shift>}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{/Shift}{/Alt}');
    expect(event('朝会、10月19日(月) 09:30〜09:45')).toHaveFocus();
    // 週の端を越えると、表示が追いかける
    await user.keyboard('{Alt>}{ArrowLeft}{ArrowLeft}{/Alt}');
    expect(title()).toBe('2026/10/11～2026/10/17');
    expect(event('朝会、10月17日(土) 09:30〜09:45')).toHaveFocus();
  });

  it('U-43 右から左の言語では、Alt + ←→ の向きを返す。locked の予定と、onEventChange の無い予定表では動かない', async () => {
    const user = userEvent.setup();
    mockDirection();
    const onEventChange = vi.fn<(change: SchedulerChange) => void>();
    const locked = EVENTS.map((item) => (item.id === 'lunch' ? { ...item, locked: true } : item));
    const { unmount } = render(
      <div dir="rtl">
        <Board initial={locked} defaultDate="2026-10-20" onEventChange={onEventChange} onEventSelect={() => undefined} />
      </div>,
    );
    event(/^朝会/).focus();
    await user.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    expect(onEventChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: '2026-10-21T09:30' }));
    event(/^昼食会/).focus();
    expect(event(/^昼食会/)).not.toHaveAttribute('aria-describedby');
    await user.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    expect(onEventChange).toHaveBeenCalledTimes(1);
    unmount();
    show({ defaultDate: '2026-10-20', onEventSelect: () => undefined });
    expect(event(/^朝会/)).not.toHaveAttribute('aria-describedby');
    expect(document.querySelector('.g-sched-resize')).toBeNull();
  });

  it('U-43 onEventChange だけを渡すと、引けない人の道（開いて日時を変える窓）が無いことを開発時に警告する', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    show({ defaultDate: '2026-10-20', onEventChange: () => undefined });
    expect(warn.mock.calls.some((call) => String(call[0]).includes('onEventSelect も渡し'))).toBe(true);
    // 押しても開かないが、動かせるのでボタンにする
    expect(event(/^朝会/)).toBeInTheDocument();
  });

  it('U-43 利用側が受け入れなかった変更（events を変えない）は読み上げず、選んでいる日も動かさない。受け入れられた変更は、いまの日時で読み上げる', async () => {
    const user = userEvent.setup();
    // 「朝会」は動かさせない利用側
    function Guarded(): ReactNode {
      const [events, setEvents] = useState(EVENTS);
      return (
        <Scheduler
          label="チームの予定"
          events={events}
          today="2026-10-20"
          defaultDate="2026-10-20"
          onEventSelect={() => undefined}
          onEventChange={(change) => {
            if (change.event.id !== 'standup') setEvents((current) => current.map((item) => (item.id === change.event.id ? { ...item, start: change.start, end: change.end } : item)));
          }}
        />
      );
    }
    render(<Guarded />);
    event(/^朝会/).focus();
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(event('朝会、10月20日(火) 09:30〜10:00')).toHaveFocus();
    expect(status()).toBe('');
    // 月をまたぐ移動を断られても、予定の無い月へ表示が飛ばない
    await user.keyboard('{Alt>}{ArrowDown}{ArrowDown}{/Alt}');
    expect(title()).toBe('2026年10月');
    expect(cell(/^2026年10月20日/)).toHaveAttribute('aria-selected', 'true');
    expect(status()).toBe('');
    event(/^昼食会/).focus();
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(status()).toBe('「昼食会」を 10月21日(水) 12:00〜13:00 に変えました');
    expect(cell(/^2026年10月21日/)).toHaveAttribute('aria-selected', 'true');
    expect(event('昼食会、10月21日(水) 12:00〜13:00')).toHaveFocus();
  });

  it('U-43 1 コマより短い予定の終わりは、Alt + Shift + ↑ で伸びない（縮める操作で長くしない）。↓ では 1 コマ伸びる', async () => {
    const user = userEvent.setup();
    const onEventChange = vi.fn<(change: SchedulerChange) => void>();
    const short: SchedulerEvent[] = [{ id: 'call', title: '電話', start: '2026-10-20T09:00', end: '2026-10-20T09:10' }];
    render(<Board initial={short} defaultView="day" defaultDate="2026-10-20" onEventChange={onEventChange} onEventSelect={() => undefined} />);
    event(/^電話/).focus();
    await user.keyboard('{Alt>}{Shift>}{ArrowUp}{/Shift}{/Alt}');
    expect(onEventChange).not.toHaveBeenCalled();
    await user.keyboard('{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}');
    expect(onEventChange).toHaveBeenLastCalledWith({ event: short[0], start: '2026-10-20T09:00', end: '2026-10-20T09:40' });
  });
});

describe('Scheduler / 予定を引いて動かす', () => {
  it('U-43 月の表示で予定を引くと、置く先の日の升に印が付き、離すと日だけを変えて渡す。引いた後の click では予定を開かない', () => {
    mockLayout();
    const onEventChange = vi.fn<(change: SchedulerChange) => void>();
    const onEventSelect = vi.fn();
    render(<Board defaultDate="2026-10-20" onEventChange={onEventChange} onEventSelect={onEventSelect} />);
    // 10/20（火）は 4 行め・3 列め。10/15（木）は 3 行め・5 列め
    dragTo(event(/^朝会/), { x: 250, y: 350 }, { x: 450, y: 250 });
    expect(screen.getByRole('group', { name: 'チームの予定' })).toHaveAttribute('data-dragging', 'move');
    expect(event(/^朝会/)).toHaveAttribute('data-dragging');
    expect(cell(/^2026年10月15日/)).toHaveAttribute('data-over');
    expect(document.querySelectorAll('[data-over]')).toHaveLength(1);
    expect(onEventChange).not.toHaveBeenCalled();
    drop({ x: 450, y: 250 });
    expect(onEventChange).toHaveBeenCalledWith({ event: EVENTS[0], start: '2026-10-15T09:30', end: '2026-10-15T10:00' });
    expect(status()).toBe('「朝会」を 10月15日(木) 09:30〜10:00 に変えました');
    expect(document.querySelector('[data-over], [data-dragging]')).toBeNull();
    expect(event(/^朝会/).closest('[role="gridcell"]')).toHaveAttribute('data-sched-day', '2026-10-15');
    // 離した直後の click は飲む
    expect(fireEvent.click(event(/^朝会/))).toBe(false);
    expect(onEventSelect).not.toHaveBeenCalled();
  });

  it('U-43 日をまたぐ帯は、掴んだ日からの差だけ動かす（置く先の升すべてに印が付く）。元の日に戻して離す・Esc・窓を離れる、では変えない', () => {
    mockLayout();
    const onEventChange = vi.fn<(change: SchedulerChange) => void>();
    render(<Board defaultDate="2026-10-20" onEventChange={onEventChange} onEventSelect={() => undefined} />);
    // 出張（10/21〜23）を、22 日（木）の所で掴んで 1 行上（15 日）へ
    dragTo(event(/^出張/), { x: 450, y: 350 }, { x: 450, y: 250 });
    expect([...document.querySelectorAll('[data-over]')].map((element) => element.getAttribute('data-sched-day'))).toEqual([
      '2026-10-14',
      '2026-10-15',
      '2026-10-16',
    ]);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(document.querySelector('[data-over], [data-dragging]')).toBeNull();
    drop({ x: 450, y: 250 });
    expect(onEventChange).not.toHaveBeenCalled();

    dragTo(event(/^出張/), { x: 450, y: 350 }, { x: 450, y: 250 });
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: 450, clientY: 350 });
    drop({ x: 450, y: 350 });
    expect(onEventChange).not.toHaveBeenCalled();

    dragTo(event(/^出張/), { x: 450, y: 350 }, { x: 450, y: 250 });
    fireEvent.blur(window);
    expect(document.querySelector('[data-over], [data-dragging]')).toBeNull();
    expect(onEventChange).not.toHaveBeenCalled();

    dragTo(event(/^出張/), { x: 450, y: 350 }, { x: 450, y: 250 });
    // ほかのポインタの合図では離さない
    fireEvent.pointerUp(document.body, { pointerId: 2, clientX: 450, clientY: 250 });
    expect(document.querySelectorAll('[data-over]')).toHaveLength(3);
    drop({ x: 450, y: 250 });
    expect(onEventChange).toHaveBeenCalledWith({ event: EVENTS[3], start: '2026-10-14', end: '2026-10-16' });
  });

  it('U-43 押しただけ（4px より小さい動き）・主でないボタン・locked の予定では、引き始めない', () => {
    mockLayout();
    const onEventChange = vi.fn<(change: SchedulerChange) => void>();
    const locked = EVENTS.map((item) => (item.id === 'lunch' ? { ...item, locked: true } : item));
    render(<Board initial={locked} defaultDate="2026-10-20" onEventChange={onEventChange} onEventSelect={() => undefined} />);
    fireEvent.pointerDown(event(/^朝会/), { pointerId: 1, button: 0, clientX: 250, clientY: 350 });
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: 252, clientY: 351 });
    expect(document.querySelector('[data-dragging]')).toBeNull();
    drop({ x: 252, y: 351 });
    fireEvent.pointerDown(event(/^朝会/), { pointerId: 1, button: 2, clientX: 250, clientY: 350 });
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: 450, clientY: 250 });
    expect(document.querySelector('[data-dragging]')).toBeNull();
    dragTo(event(/^昼食会/), { x: 250, y: 350 }, { x: 450, y: 250 });
    expect(document.querySelector('[data-dragging]')).toBeNull();
    drop({ x: 450, y: 250 });
    expect(onEventChange).not.toHaveBeenCalled();
  });

  it('U-43 時間の表では、引いた先の日と時刻（始まりをコマに合わせる）に仮の枠を出し、離すと渡す', () => {
    mockLayout();
    const onEventChange = vi.fn<(change: SchedulerChange) => void>();
    render(<Board defaultView="week" defaultDate="2026-10-20" onEventChange={onEventChange} onEventSelect={() => undefined} />);
    // 設計レビュー（火 10:00〜11:30）を 10:20 の所で掴み、木曜の 14:27 へ。始まりは 14:07 → いちばん近いコマの 14:00
    dragTo(event(/^設計レビュー/), { x: 250, y: 620 }, { x: 450, y: 867 });
    const preview = document.querySelector<HTMLElement>('.g-sched-preview');
    expect(preview).toHaveTextContent('14:00〜15:30');
    expect(preview).toHaveAttribute('aria-hidden', 'true');
    expect(preview?.closest('[data-sched-column]')).toHaveAttribute('data-sched-column', '2026-10-22');
    expect(preview?.style.insetBlockStart).toBe('58.333%');
    // 掴んだ予定は元の場所に残す
    expect(event(/^設計レビュー/).closest('[data-sched-column]')).toHaveAttribute('data-sched-column', '2026-10-20');
    drop({ x: 450, y: 867 });
    expect(onEventChange).toHaveBeenCalledWith({ event: EVENTS[1], start: '2026-10-22T14:00', end: '2026-10-22T15:30' });
    expect(status()).toBe('「設計レビュー」を 10月22日(木) 14:00〜15:30 に変えました');
    expect(document.querySelector('.g-sched-preview')).toBeNull();
  });

  it('U-43 時間の表の予定は、下の端のつまみを引いて終わりを変える（掴んだ日の列の中で、1 コマより短くはならない）', () => {
    mockLayout();
    const onEventChange = vi.fn<(change: SchedulerChange) => void>();
    render(<Board defaultView="week" defaultDate="2026-10-20" onEventChange={onEventChange} onEventSelect={() => undefined} />);
    const grip = (name: RegExp): HTMLElement => event(name).closest('li')?.querySelector<HTMLElement>('.g-sched-resize') ?? document.body;
    expect(grip(/^設計レビュー/)).toHaveAttribute('aria-hidden', 'true');
    // 11:30 の端を、横へずれながら 13:10 まで引く → 13:00
    dragTo(grip(/^設計レビュー/), { x: 250, y: 688 }, { x: 520, y: 790 });
    expect(screen.getByRole('group', { name: 'チームの予定' })).toHaveAttribute('data-dragging', 'resize');
    expect(document.querySelector('.g-sched-preview')).toHaveTextContent('10:00〜13:00');
    expect(document.querySelector('.g-sched-preview')?.closest('[data-sched-column]')).toHaveAttribute('data-sched-column', '2026-10-20');
    drop({ x: 520, y: 790 });
    expect(onEventChange).toHaveBeenLastCalledWith({ event: EVENTS[1], start: '2026-10-20T10:00', end: '2026-10-20T13:00' });
    // 始まりより上へ引いても、1 コマは残す
    dragTo(grip(/^設計レビュー/), { x: 250, y: 778 }, { x: 250, y: 300 });
    drop({ x: 250, y: 300 });
    expect(onEventChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: '2026-10-20T10:00', end: '2026-10-20T10:30' }));
  });

  it('U-43 指では、長く押してから引く。すぐ動かしたら画面を送る動きとして手を引き、長く押した後は画面を送らせない', async () => {
    mockLayout();
    const onEventChange = vi.fn<(change: SchedulerChange) => void>();
    render(<Board defaultDate="2026-10-20" onEventChange={onEventChange} onEventSelect={() => undefined} />);
    const root = screen.getByRole('group', { name: 'チームの予定' });
    const touch = { pointerId: 1, pointerType: 'touch' };
    // すぐ動かす: 引き始めない
    fireEvent.pointerDown(event(/^朝会/), { ...touch, button: 0, clientX: 250, clientY: 350 });
    fireEvent.pointerMove(document.body, { ...touch, clientX: 250, clientY: 320 });
    fireEvent.pointerMove(document.body, { ...touch, clientX: 450, clientY: 250 });
    expect(document.querySelector('[data-dragging]')).toBeNull();
    expect(fireEvent.touchMove(event(/^朝会/))).toBe(true);
    drop({ x: 450, y: 250 });
    expect(onEventChange).not.toHaveBeenCalled();
    // 長く押す: 動かさなくても引き始め、その後の動きは画面を送らせない
    fireEvent.pointerDown(event(/^朝会/), { ...touch, button: 0, clientX: 250, clientY: 350 });
    expect(fireEvent.contextMenu(event(/^朝会/))).toBe(false);
    await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
    expect(root).toHaveAttribute('data-dragging', 'move');
    expect(fireEvent.touchMove(event(/^朝会/))).toBe(false);
    fireEvent.pointerMove(document.body, { ...touch, clientX: 450, clientY: 250 });
    expect(cell(/^2026年10月15日/)).toHaveAttribute('data-over');
    drop({ x: 450, y: 250 });
    expect(onEventChange).toHaveBeenCalledWith(expect.objectContaining({ start: '2026-10-15T09:30' }));
  });
});

/* -------------------------------------------------------------------------- */
/* 配置の計算                                                                 */
/* -------------------------------------------------------------------------- */

describe('Scheduler / 配置の計算', () => {
  const read = (events: readonly SchedulerEvent[]): Booking[] =>
    events.flatMap((item) => {
      const booking = readEvent(item);
      return booking ? [booking] : [];
    });

  it('U-42 予定の読み方: 終日は最後の日の次の 0 時まで。end が読めない・start より前なら、省いたものとして扱う', () => {
    const at = (date: string, time = 0): number => toMinutes(date, time);
    expect(readEvent({ id: 'a', title: '', start: '2026-10-21', end: '2026-10-23' })).toMatchObject({ allDay: true, start: at('2026-10-21'), end: at('2026-10-24') });
    expect(readEvent({ id: 'b', title: '', start: '2026-10-21', end: '2026-10-19' })).toMatchObject({ start: at('2026-10-21'), end: at('2026-10-22') });
    expect(readEvent({ id: 'c', title: '', start: '2026-10-21T09:00:30', end: '2026-10-21T08:00' })).toMatchObject({
      allDay: false,
      start: at('2026-10-21', 540),
      end: at('2026-10-21', 540),
    });
    expect(readEvent({ id: 'd', title: '', start: '2026-10-21T09:00', end: '2026-10-22' })).toMatchObject({ end: at('2026-10-21', 600) });
    expect(readEvent({ id: 'e', title: '', start: '2026-13-41' })).toBeNull();
    expect(readEvent({ id: 'f', title: '', start: '2026-10-21T25:00' })).toBeNull();
    expect(readEvent({ id: 'g', title: '', start: '2026-10-21T09:00Z' })).toBeNull();
    expect(stampRange(true, at('2026-10-21'), at('2026-10-24'))).toEqual({ start: '2026-10-21', end: '2026-10-23' });
    expect(stampRange(false, at('2026-10-21', 1410), at('2026-10-22'))).toEqual({ start: '2026-10-21T23:30', end: '2026-10-22T00:00' });
  });

  it('U-42 月の表示の週は、その月に掛かる週だけ（4〜6 週）。週の始まりを変えられる', () => {
    expect(monthWeeks('2026-10-20', 0).map((week) => week[0])).toEqual(['2026-09-27', '2026-10-04', '2026-10-11', '2026-10-18', '2026-10-25']);
    expect(monthWeeks('2026-10-20', 1).map((week) => week[0])).toEqual(['2026-09-28', '2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26']);
    // 2026 年 2 月は日曜に始まる 28 日（4 週）。2026 年 8 月は土曜に始まる 31 日（6 週）
    expect(monthWeeks('2026-02-10', 0)).toHaveLength(4);
    expect(monthWeeks('2026-08-10', 0)).toHaveLength(6);
  });

  it('U-42 日の行では、早く始まる予定・長い予定から上の段に置き、空いた段を詰める。先に置く予定を指定できる', () => {
    const week = monthWeeks('2026-10-20', 0)[3] ?? [];
    const bookings = read([
      { id: 'short', title: '', start: '2026-10-21' },
      { id: 'long', title: '', start: '2026-10-19', end: '2026-10-22' },
      { id: 'timed', title: '', start: '2026-10-21T09:00', end: '2026-10-22T08:00' },
      { id: 'later', title: '', start: '2026-10-23', end: '2026-10-30' },
      { id: 'days', title: '', start: '2026-10-22T09:00', end: '2026-10-24T09:00' },
    ]);
    const lanes = (first?: string): Record<string, string> =>
      Object.fromEntries(layoutLanes(bookings, week, first).map((item) => [item.booking.event.id, `${String(item.lane)}:${String(item.from)}-${String(item.to)}`]));
    // 24 時間に満たない予定は始まりの日だけ。24 時間以上は帯
    expect(lanes()).toEqual({ long: '0:1-4', short: '1:3-3', timed: '2:3-3', days: '1:4-6', later: '0:5-6' });
    expect(layoutLanes(bookings, week).find((item) => item.booking.event.id === 'later')).toMatchObject({ before: false, after: true });
    expect(lanes('timed')).toMatchObject({ timed: '0:3-3', long: '1:1-4' });
  });

  it('U-42 時間の表では、重なり合う予定のまとまりごとに列を分け、表の外へ掛かる分は切る', () => {
    const bookings = read([
      { id: 'a', title: '', start: '2026-10-20T09:00', end: '2026-10-20T11:00' },
      { id: 'b', title: '', start: '2026-10-20T09:30', end: '2026-10-20T10:00' },
      { id: 'c', title: '', start: '2026-10-20T10:00', end: '2026-10-20T12:00' },
      { id: 'd', title: '', start: '2026-10-20T14:00', end: '2026-10-20T15:00' },
      { id: 'all', title: '', start: '2026-10-20' },
      { id: 'next', title: '', start: '2026-10-21T09:00' },
    ]);
    const blocks = Object.fromEntries(layoutDay(bookings, '2026-10-20', 0, 1440).map((item) => [item.booking.event.id, `${String(item.column)}/${String(item.columns)}`]));
    // b が終わった列に c が入る。d は別のまとまり。終日とほかの日の予定は置かない
    expect(blocks).toEqual({ a: '0/2', b: '1/2', c: '1/2', d: '0/1' });
    // 10 時から 14 時までの表: 10 時ちょうどに終わる b と、14 時ちょうどに始まる d は出ない
    const clipped = Object.fromEntries(
      layoutDay(bookings, '2026-10-20', 600, 840).map((item) => [item.booking.event.id, [item.top, item.height, item.before, item.after]]),
    );
    expect(clipped).toEqual({ a: [0, 0.25, true, false], c: [0, 0.5, false, false] });
  });
});
