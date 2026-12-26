/**
 * 予約（I-45 時刻の枠・P-52 予約の申し込み・P-53 予約の詳細と予定表のファイル）。
 *
 * jsdom はレイアウトを持たない（枠の列・右の列は測れない）。ここでは、枠の読み方と選び方・日を選んでから枠が出るまで・
 * 直す所のまとめとフォーカス・渡す値・日時の書き方・iCalendar の中身を見る。形は CSS の文字列と、
 * ヘッドレス Chrome で確かめる（VERIFICATION.md）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  Banner,
  BookingDetailPage,
  BookingPage,
  Button,
  GassanProvider,
  SiteProvider,
  TimeSlots,
  englishLabels,
  toICalendar,
  type BookingDetailPageProps,
  type BookingPageProps,
  type BookingService,
  type BookingStaff,
  type BookingValues,
  type TimeSlot,
} from '../src';

const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');
const templatesCss = strip(readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8'));
const stylesCss = strip(readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8'));

function Site({ children }: { children: ReactNode }): ReactNode {
  return (
    <SiteProvider name="Atlas" links={{ home: '/' }} timeZone="Asia/Tokyo">
      {children}
    </SiteProvider>
  );
}
const renderInSite = (node: ReactNode) => render(<Site>{node}</Site>);

const yen = (amount: number): string => new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(amount);

/** 名前と値の一覧（dl）の、項目の名前と値の表。 */
const rowsOf = (root: Element): Record<string, string> =>
  Object.fromEntries([...root.querySelectorAll('.g-dl-row')].map((row) => [row.querySelector('dt')?.textContent ?? '', row.querySelector('dd')?.textContent ?? '']));

/** 束の中のラジオの名前（label の文。空白の種類はそろえる）。 */
const radioNames = (root: HTMLElement): string[] =>
  within(root)
    .getAllByRole<HTMLInputElement>('radio')
    .map((radio) => (radio.labels?.[0]?.textContent ?? '').replace(/\s/g, ' '));

const SLOTS: TimeSlot[] = [{ time: '10:00' }, { time: '11:00', disabled: true }, { time: '14:00', note: '残り 1' }, { time: '15:30' }];

/* -------------------------------------------------------------------------- */
/* TimeSlots                                                                  */
/* -------------------------------------------------------------------------- */

describe('時刻の枠 / I-45', () => {
  it('I-45 時刻の枠は、渡した順のラジオの束で、選ぶと 24 時間の HH:mm を渡す。時刻は言語の慣習で書く（ja は 24 時間、en は 12 時間）', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { unmount } = render(<TimeSlots aria-label="時刻" slots={SLOTS} onValueChange={onValueChange} />);
    const group = screen.getByRole('radiogroup', { name: '時刻' });
    expect(group).toHaveClass('g-tiles', 'g-slots');
    expect(group).not.toHaveClass('g-slots-h12');
    expect(group).toHaveAttribute('data-variant', 'chip');
    expect(radioNames(group)).toEqual(['10:00', '11:00', '14:00', '15:30']);
    await user.click(screen.getByRole('radio', { name: '14:00' }));
    expect(onValueChange).toHaveBeenLastCalledWith('14:00');
    expect(screen.getByRole('radio', { name: '14:00' })).toBeChecked();
    // 矢印キーで隣の枠へ（ネイティブの radio。埋まっている枠は飛ばす）
    await user.keyboard('{ArrowLeft}');
    expect(onValueChange).toHaveBeenLastCalledWith('10:00');
    unmount();

    render(
      <GassanProvider labels={englishLabels}>
        <TimeSlots aria-label="Time" slots={SLOTS} defaultValue="14:00" onValueChange={onValueChange} />
      </GassanProvider>,
    );
    const english = screen.getByRole('radiogroup', { name: 'Time' });
    expect(english).toHaveClass('g-slots', 'g-slots-h12');
    expect(radioNames(english)).toEqual(['10:00 AM', '11:00 AM', '2:00 PM', '3:30 PM']);
    expect(screen.getByRole('radio', { name: /^2:00/ })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: /^3:30/ }));
    expect(onValueChange).toHaveBeenLastCalledWith('15:30');
  });

  it('I-45 hourCycle で時計の形を決められる。読めない時刻は、渡された文字のまま書く', () => {
    render(<TimeSlots aria-label="時刻" hourCycle="h12" slots={[{ time: '09:05' }, { time: '14:00' }, { time: '終日' }]} />);
    expect(screen.getByRole('radiogroup', { name: '時刻' })).toHaveClass('g-slots-h12');
    expect(radioNames(screen.getByRole('radiogroup', { name: '時刻' }))).toEqual(['午前9:05', '午後2:00', '終日']);
  });

  it('I-45 埋まっている枠は残して選べなくし、補足は説明として結ぶ。name を渡すと、フォームで送れる', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <form data-testid="form">
        <TimeSlots aria-label="時刻" name="time" required slots={SLOTS} onValueChange={onValueChange} />
      </form>,
    );
    const taken = screen.getByRole('radio', { name: '11:00' });
    expect(taken).toBeDisabled();
    expect(taken.closest('.g-tile')).toHaveAttribute('data-disabled');
    await user.click(taken);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: '14:00' })).toHaveAccessibleDescription('残り 1');
    expect(screen.getByRole('radio', { name: '10:00' })).not.toHaveAccessibleDescription();
    expect(screen.getByRole('radio', { name: '10:00' })).toBeRequired();
    await user.click(screen.getByRole('radio', { name: '15:30' }));
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).get('time')).toBe('15:30');
  });

  it('I-45 CSS: 枠は同じ幅の列に並べ（auto-fill）、12 時間制は列を広く取る。時刻は途中で折らず、選んだ枠の補足は地の反転に合わせる', () => {
    expect(stylesCss).toContain('.g-tiles.g-slots { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 5.5rem), 1fr)); }');
    expect(stylesCss).toContain('.g-tiles.g-slots-h12 { grid-template-columns: repeat(auto-fill, minmax(min(100%, 7.5rem), 1fr)); }');
    expect(stylesCss).toContain('.g-slots .g-tile-label { font-variant-numeric: tabular-nums; white-space: nowrap; }');
    expect(stylesCss).toContain('.g-slots .g-tile-label wbr { display: none; }');
    // chip の選んだ面は地が反転する。補足の薄い色のままだと、地との差が足りない
    expect(stylesCss).toContain('.g-tiles[data-variant="chip"] > .g-tile:has(> .g-tile-input:checked) .g-tile-desc { color: inherit; }');
  });
});

/* -------------------------------------------------------------------------- */
/* BookingPage                                                                */
/* -------------------------------------------------------------------------- */

const SERVICES: BookingService[] = [
  { value: 'cut', label: 'カット', description: 'シャンプー・ブロー込み', duration: 60, price: 6600 },
  { value: 'color', label: 'カラー', duration: 90, price: 8800 },
  { value: 'consult', label: 'カウンセリング', price: 0 },
  { value: 'perm', label: 'パーマ', duration: 120, price: 12000, disabled: true },
];
const STAFF: BookingStaff[] = [
  { value: 'any', label: '指名なし' },
  { value: 'sato', label: '佐藤', description: '店長' },
];
/** 2030 年 3 月だけを受け付ける（今日がいつでも、カレンダーはこの月を開く）。13 日は休み。 */
const CALENDAR = { min: '2030-03-01', max: '2030-03-31', isDateDisabled: (iso: string): boolean => iso === '2030-03-13' };
const SLOTS_BY_DATE: Record<string, TimeSlot[]> = {
  '2030-03-12': SLOTS,
  '2030-03-14': [{ time: '10:00' }, { time: '16:00' }],
  '2030-03-15': [{ time: '10:00', disabled: true }],
};

/** 選んだ日の枠を渡し直す利用側。 */
function Booking(props: Partial<BookingPageProps>): ReactNode {
  const [date, setDate] = useState(props.defaultValues?.date ?? '');
  return (
    <BookingPage
      services={SERVICES}
      staff={STAFF}
      calendar={CALENDAR}
      slots={SLOTS_BY_DATE[date] ?? []}
      onSubmit={() => undefined}
      {...props}
      onValuesChange={(values) => {
        setDate(values.date);
        props.onValuesChange?.(values);
      }}
    />
  );
}

const day = (date: number): HTMLElement => screen.getByRole('button', { name: new RegExp(`^2030年3月${String(date)}日`) });
const state = (): string => document.querySelector('.g-booking-state')?.textContent ?? '';
const summaryLinks = (): string[] => [...document.querySelectorAll('.g-form-summary a')].map((link) => link.textContent ?? '');
const content = (): Record<string, string> => rowsOf(screen.getByRole('region', { name: 'ご予約の内容' }));

describe('予約の申し込み / P-52', () => {
  it('P-52 予約の申し込みは、メニュー・担当・日時・お客様の情報の節と、予約の内容を並べる。メニューには所要時間と料金を添える', () => {
    renderInSite(<Booking submitNote="前日の 18 時まで、無料でキャンセルできます。" />);
    expect(screen.getByRole('heading', { level: 1, name: 'ご予約' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['メニュー', '担当', '日時', 'お客様の情報', 'ご予約の内容']);

    const services = screen.getByRole('group', { name: 'メニュー' });
    expect(radioNames(services)).toEqual(['カット', 'カラー', 'カウンセリング', 'パーマ']);
    expect(within(services).getByRole('radio', { name: 'カット' })).toHaveAccessibleDescription(`シャンプー・ブロー込み 60 分 ${yen(6600)}`);
    expect(within(services).getByRole('radio', { name: 'カウンセリング' })).toHaveAccessibleDescription('無料');
    expect(within(services).getByRole('radio', { name: 'パーマ' })).toBeDisabled();
    expect(within(screen.getByRole('group', { name: '担当' })).getByRole('radio', { name: '佐藤' })).toHaveAccessibleDescription('店長');
    // 束の名前は節の見出しと同じなので、読み上げにだけ残す
    expect(services.querySelector('legend .g-sr-only')).toHaveTextContent('メニュー');
    expect(services).toHaveClass('g-checkout-choice');

    // 日時は、カレンダーの束と、枠の束。日を選ぶまで、枠は出さない
    expect(within(screen.getByRole('group', { name: '日付必須' })).getByRole('grid')).toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: '時刻必須' })).queryByRole('radio')).toBeNull();
    expect(state()).toBe('先に日付を選んでください。');
    expect(day(13)).toHaveAttribute('aria-disabled', 'true');

    expect(screen.getByRole('group', { name: 'お名前必須' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'メールアドレス必須' })).toHaveAccessibleDescription('ご予約の確認のメールを、このアドレスへお送りします。');
    expect(screen.getByRole('textbox', { name: '電話番号必須' })).toHaveAttribute('autocomplete', 'tel');
    expect(screen.getByRole('textbox', { name: 'ご要望任意' })).toHaveAccessibleDescription('事前に伝えておきたいことがあれば、お書きください。');

    expect(content()).toEqual({ メニュー: '未選択', 担当: '未選択', 日時: '未選択' });
    const submit = screen.getByRole('button', { name: '予約を確定する' });
    expect(submit).toHaveAttribute('type', 'submit');
    expect(submit.closest('.g-order-submit')).toHaveTextContent('前日の 18 時まで、無料でキャンセルできます。');
  });

  it('P-52 日を選ぶと onValuesChange で知らせ、その日の枠を出す。枠の上の 1 行（role="status"）は、空きの数・空きが無いこと・確かめている間を書き分ける', async () => {
    const user = userEvent.setup();
    const onValuesChange = vi.fn();
    const { rerender } = renderInSite(<Booking onValuesChange={onValuesChange} />);
    expect(document.querySelector('.g-booking-state')).toHaveAttribute('role', 'status');

    await user.click(day(12));
    expect(onValuesChange).toHaveBeenLastCalledWith(expect.objectContaining({ date: '2030-03-12', time: '' }));
    expect(day(12).closest('td')).toHaveAttribute('aria-selected', 'true');
    const times = screen.getByRole('group', { name: '3月12日(火)の時刻必須' });
    expect(radioNames(times)).toEqual(['10:00', '11:00', '14:00', '15:30']);
    expect(within(times).getByRole('radio', { name: '11:00' })).toBeDisabled();
    expect(state()).toBe('空きが 3 枠あります。');
    await user.click(within(times).getByRole('radio', { name: '14:00' }));
    expect(onValuesChange).toHaveBeenLastCalledWith(expect.objectContaining({ date: '2030-03-12', time: '14:00' }));

    // 埋まっている枠しか無い日は、枠を残したまま、空きが無いことを書く。枠の無い日は、文だけにする
    await user.click(day(15));
    expect(state()).toBe('この日に空きはありません。別の日を選んでください。');
    expect(screen.getByRole('radio', { name: '10:00' })).toBeDisabled();
    await user.click(day(16));
    expect(state()).toBe('この日に空きはありません。別の日を選んでください。');
    expect(screen.queryByRole('radio', { name: '10:00' })).toBeNull();
    // 受け付けていない日は選べない
    await user.click(day(13));
    expect(onValuesChange).toHaveBeenLastCalledWith(expect.objectContaining({ date: '2030-03-16' }));

    // 確かめている間は、前の枠を見せない
    await user.click(day(12));
    rerender(
      <Site>
        <Booking onValuesChange={onValuesChange} slotsLoading />
      </Site>,
    );
    expect(state()).toBe('空きを確かめています…');
    expect(screen.queryByRole('radio', { name: '10:00' })).toBeNull();
  });

  it('P-52 日を変えると、選んでいた時刻を外す。メニューを変えて枠が埋まったときも、選んでいない扱いにする', async () => {
    const user = userEvent.setup();
    const onValuesChange = vi.fn();
    const onSubmit = vi.fn();
    const page = (slots: readonly TimeSlot[]): ReactNode => (
      <Site>
        <BookingPage calendar={CALENDAR} slots={slots} askCustomer={false} onValuesChange={onValuesChange} onSubmit={onSubmit} defaultValues={{ date: '2030-03-12', time: '10:00' }} />
      </Site>
    );
    const { rerender } = render(page(SLOTS));
    expect(screen.getByRole('radio', { name: '10:00' })).toBeChecked();
    expect(content()).toEqual({ 日時: '2030年3月12日(火) 10:00' });

    // 別の日にも同じ時刻の枠があるが、選び直させる
    await user.click(day(14));
    expect(onValuesChange).toHaveBeenLastCalledWith(expect.objectContaining({ date: '2030-03-14', time: '' }));
    expect(screen.getByRole('radio', { name: '10:00' })).not.toBeChecked();
    expect(content()).toEqual({ 日時: '2030年3月14日(木)' });

    // 選んだ後に、その枠が埋まった（利用側が枠を渡し直した）
    await user.click(screen.getByRole('radio', { name: '10:00' }));
    expect(content()).toEqual({ 日時: '2030年3月14日(木) 10:00' });
    rerender(page([{ time: '10:00', disabled: true }, { time: '16:00' }]));
    expect(screen.getByRole('radio', { name: '10:00' })).not.toBeChecked();
    expect(content()).toEqual({ 日時: '2030年3月14日(木)' });
    await user.click(screen.getByRole('button', { name: '予約を確定する' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(summaryLinks()).toEqual(['時刻を選んでください']);
  });

  it('P-52 送るまでは束と欄を責めず、直す所があれば上にまとめを出してフォーカスを移す。日付の行を押すと、カレンダーの Tab で止まる日へ移る', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderInSite(<Booking onSubmit={onSubmit} />);
    expect(document.querySelector('.g-form-summary')).toBeNull();
    await user.click(screen.getByRole('button', { name: '予約を確定する' }));
    expect(onSubmit).not.toHaveBeenCalled();
    const summary = document.querySelector('.g-form-summary') as HTMLElement;
    expect(summary).toHaveFocus();
    expect(within(summary).getByRole('alert')).toHaveTextContent('入力内容を確認してください');
    expect(summaryLinks()).toEqual([
      'メニューを選んでください',
      '担当を選んでください',
      '日付を選んでください',
      'お名前を入力してください',
      'メールアドレスを入力してください',
      '電話番号を入力してください',
    ]);
    expect(screen.getByRole('group', { name: 'メニュー' })).toHaveAccessibleDescription('メニューを選んでください');
    expect(screen.getByRole('group', { name: '日付必須' })).toHaveAccessibleDescription('日付を選んでください');
    // 日を選ぶまで、時刻は責めない（選べないものを、直す所に数えない）
    expect(screen.getByRole('group', { name: '時刻必須' })).not.toHaveAccessibleDescription();

    // 欄の無い束（カレンダー）は、Tab で止まる日へ。選択肢の束は、最初の選択肢へ
    await user.click(within(summary).getByRole('link', { name: '日付を選んでください' }));
    const roving = document.querySelector('.g-booking .g-day[tabindex="0"]') as HTMLElement;
    expect(roving).toHaveFocus();
    expect(roving).toHaveAccessibleName(/^2030年3月1日/);
    await user.click(within(summary).getByRole('link', { name: 'メニューを選んでください' }));
    expect(screen.getByRole('radio', { name: 'カット' })).toHaveFocus();

    // 以後は、選ぶたび・打つたびに直す。日を選ぶと、次は時刻を求める
    await user.click(screen.getByRole('radio', { name: 'カット' }));
    await user.click(day(12));
    await user.type(screen.getByRole('textbox', { name: 'メールアドレス必須' }), 'hana');
    await user.type(screen.getByRole('textbox', { name: '電話番号必須' }), '0312');
    expect(summaryLinks()).toEqual([
      '担当を選んでください',
      '時刻を選んでください',
      'お名前を入力してください',
      'メールアドレスの形で入力してください（例: name@example.com）',
      '電話番号の桁の数を確かめてください',
    ]);
    await user.click(within(summary).getByRole('link', { name: '時刻を選んでください' }));
    expect(screen.getByRole('radio', { name: '10:00' })).toHaveFocus();
  });

  it('P-52 選んだ日に空きが無いとき（埋まった枠だけ・枠が無い）は、時刻の行を押すと、カレンダーの Tab で止まる日へ移す（選べる枠が無い束へ送って、置き去りにしない）', async () => {
    const user = userEvent.setup();
    renderInSite(<Booking services={[]} staff={[]} askCustomer={false} />);
    for (const date of [15, 16]) {
      await user.click(day(date));
      await user.click(screen.getByRole('button', { name: '予約を確定する' }));
      expect(summaryLinks()).toEqual(['時刻を選んでください']);
      await user.click(within(document.querySelector('.g-form-summary') as HTMLElement).getByRole('link', { name: '時刻を選んでください' }));
      const roving = document.querySelector('.g-booking .g-day[tabindex="0"]') as HTMLElement;
      expect(roving).toHaveFocus();
      expect(roving).toHaveAccessibleName(new RegExp(`^2030年3月${String(date)}日`));
    }
  });

  it('P-52 そろえて送ると、値（メニュー・担当・日・時刻・お客様の情報・ご要望）を渡す。失敗は role="alert" で伝え、入力は消さない', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<(values: BookingValues) => { error: string } | undefined>(() => ({ error: 'この枠は、たった今埋まりました。別の時刻を選んでください。' }));
    renderInSite(<Booking onSubmit={onSubmit} />);
    await user.click(screen.getByRole('radio', { name: 'カット' }));
    await user.click(screen.getByRole('radio', { name: '佐藤' }));
    await user.click(day(12));
    await user.click(screen.getByRole('radio', { name: '14:00' }));
    await user.type(screen.getByRole('textbox', { name: '姓' }), '山田');
    await user.type(screen.getByRole('textbox', { name: '名' }), '花');
    await user.type(screen.getByRole('textbox', { name: 'メールアドレス必須' }), 'hana@example.com');
    await user.type(screen.getByRole('textbox', { name: '電話番号必須' }), '09012345678');
    await user.type(screen.getByRole('textbox', { name: 'ご要望任意' }), '窓ぎわの席を希望');
    await user.click(screen.getByRole('button', { name: '予約を確定する' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenLastCalledWith({
      service: 'cut',
      staff: 'sato',
      date: '2030-03-12',
      time: '14:00',
      name: expect.objectContaining({ familyName: '山田', givenName: '花' }) as unknown,
      email: 'hana@example.com',
      phone: '09012345678',
      note: '窓ぎわの席を希望',
    });
    expect(document.querySelector('.g-form-summary')).toBeNull();
    expect(await screen.findByRole('alert')).toHaveTextContent('この枠は、たった今埋まりました。別の時刻を選んでください。');
    expect(screen.getByRole('textbox', { name: 'メールアドレス必須' })).toHaveValue('hana@example.com');
    expect(screen.getByRole('radio', { name: '14:00' })).toBeChecked();

    onSubmit.mockImplementation(() => undefined);
    await user.click(screen.getByRole('button', { name: '予約を確定する' }));
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('P-52 予約の内容には、選んだメニュー・担当と、日時（終わりの時刻は所要時間から）・所要時間・料金を書く。price を渡すと、その値を書く', async () => {
    const user = userEvent.setup();
    const { rerender } = renderInSite(<Booking />);
    await user.click(screen.getByRole('radio', { name: 'カット' }));
    await user.click(screen.getByRole('radio', { name: '佐藤' }));
    expect(content()).toEqual({ メニュー: 'カット', 担当: '佐藤', 日時: '未選択', 所要時間: '60 分', '料金（税込）': yen(6600) });
    await user.click(day(12));
    expect(content()['日時']).toBe('2030年3月12日(火)');
    await user.click(screen.getByRole('radio', { name: '14:00' }));
    expect(content()['日時']).toBe('2030年3月12日(火) 14:00〜15:00');
    const region = screen.getByRole('region', { name: 'ご予約の内容' });
    // 機械が読む値は、その店の時計での日時。日付と時刻の範囲は、それぞれの途中で折らない
    expect(region.querySelector('time')).toHaveAttribute('datetime', '2030-03-12T14:00');
    expect([...region.querySelectorAll('.g-booking-keep')].map((part) => part.textContent)).toEqual(['2030年3月12日(火)', '14:00〜15:00']);

    // 所要時間の無いメニューは、始まりの時刻だけ。0 円は「無料」
    await user.click(screen.getByRole('radio', { name: 'カウンセリング' }));
    expect(content()).toEqual({ メニュー: 'カウンセリング', 担当: '佐藤', 日時: '2030年3月12日(火) 14:00', '料金（税込）': '無料' });

    // 人数やオプションで変わる料金は、利用側が計算して渡す。12 時間制でも書ける
    rerender(
      <Site>
        <Booking price={9900} hourCycle="h12" />
      </Site>,
    );
    await user.click(screen.getByRole('radio', { name: 'カラー' }));
    expect(screen.getByRole('radio', { name: '午後2:00' })).toBeChecked();
    expect(content()).toEqual({ メニュー: 'カラー', 担当: '佐藤', 日時: '2030年3月12日(火) 午後2:00〜午後3:30', 所要時間: '90 分', '料金（税込）': yen(9900) });
  });

  it('P-52 askCustomer={false} ならお客様の情報を尋ねず、ご要望の欄だけを残す。メニューと担当は、渡したときだけ尋ねる。足した欄（children）は、1 つの節として日時の前に置く', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderInSite(
      <Booking services={undefined} staff={undefined} askCustomer={false} onSubmit={onSubmit} submitLabel="お支払いへ進む">
        <div data-testid="guests" />
      </Booking>,
    );
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['日時', 'ご予約の内容']);
    expect(screen.queryByRole('textbox', { name: 'メールアドレス必須' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'ご要望任意' })).toBeInTheDocument();
    const extra = screen.getByTestId('guests').closest('.g-order-section') as HTMLElement;
    expect(extra.parentElement).toHaveClass('g-order-review-main');
    expect(extra.nextElementSibling).toContainElement(screen.getByRole('grid'));
    expect(content()).toEqual({ 日時: '未選択' });

    await user.click(screen.getByRole('button', { name: 'お支払いへ進む' }));
    expect(summaryLinks()).toEqual(['日付を選んでください']);
    await user.click(day(14));
    await user.click(screen.getByRole('radio', { name: '16:00' }));
    await user.click(screen.getByRole('button', { name: 'お支払いへ進む' }));
    expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ service: '', staff: '', date: '2030-03-14', time: '16:00', email: '' }));
  });

  it('P-52 askPhone={false} なら電話番号を尋ねない。枠の下の補足（timeHelp）は、枠の束の説明になる', async () => {
    const user = userEvent.setup();
    renderInSite(<Booking askPhone={false} timeHelp="時刻は日本時間です。" defaultValues={{ date: '2030-03-12' }} />);
    expect(screen.queryByRole('textbox', { name: '電話番号必須' })).toBeNull();
    expect(screen.getByRole('group', { name: '3月12日(火)の時刻必須' })).toHaveAccessibleDescription('時刻は日本時間です。');
    await user.click(screen.getByRole('button', { name: '予約を確定する' }));
    expect(summaryLinks()).not.toContain('電話番号を入力してください');
  });
});

/* -------------------------------------------------------------------------- */
/* BookingDetailPage                                                          */
/* -------------------------------------------------------------------------- */

const DETAIL: BookingDetailPageProps = {
  bookingNumber: 'R-20300312-01',
  placedAt: '2030-03-01T03:00:00Z',
  status: { label: '確定', tone: 'success' },
  start: '2030-03-12T05:00:00Z',
  end: '2030-03-12T06:00:00Z',
  service: 'カット',
  staff: '佐藤',
  details: [{ term: '人数', details: '1 名' }],
  price: 6600,
  payment: '当日、店頭でお支払い',
  place: { name: '月山サロン 表参道店', lines: ['〒150-0001 東京都渋谷区神宮前 1-2-3', '03-1234-5678'], mapHref: 'https://example.com/map' },
  policy: '前日の 18 時まで、無料で変更・キャンセルできます。',
  calendarEvent: { uid: 'R-20300312-01@example.com', title: '月山サロン カット' },
};

/** 折った行をつないで、行ごとに返す。 */
const unfold = (file: string): string[] => file.replace(/\r\n /g, '').split('\r\n');
const octetsOf = (line: string): number => new TextEncoder().encode(line).length;

describe('予約の詳細 / P-53', () => {
  it('P-53 予約の詳細は、予約番号・受付日・状態と、予約の内容（メニュー・担当・日時・ほかの項目・料金・お支払い）・場所・変更とキャンセルの節を並べる', () => {
    renderInSite(<BookingDetailPage {...DETAIL} breadcrumbs={[{ label: 'ご予約の履歴', href: '/bookings' }, { label: 'R-20300312-01' }]} />);
    expect(screen.getByRole('heading', { level: 1, name: 'ご予約の詳細' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ご予約の履歴' })).toHaveAttribute('href', '/bookings');
    const [head, body] = [...document.querySelectorAll('.g-booking-detail .g-dl')];
    expect(rowsOf(head as Element)).toEqual({ 予約番号: 'R-20300312-01', 受付日: '2030年3月1日', 状態: '確定' });
    expect(head?.querySelector('.g-badge')).toHaveTextContent('確定');
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['ご予約の内容', '場所', '変更とキャンセル']);
    // 項目の名前は、申し込みと同じ
    expect(rowsOf(body as Element)).toEqual({
      メニュー: 'カット',
      担当: '佐藤',
      日時: '2030年3月12日(火) 14:00〜15:00 (JST)',
      人数: '1 名',
      '料金（税込）': yen(6600),
      お支払い: '当日、店頭でお支払い',
    });
    const place = screen.getByRole('region', { name: '場所' });
    expect([...place.querySelectorAll('.g-order-address > span')].map((line) => line.textContent)).toEqual(['月山サロン 表参道店', '〒150-0001 東京都渋谷区神宮前 1-2-3', '03-1234-5678']);
    expect(within(place).getByRole('link', { name: '地図を見る' })).toHaveAttribute('href', 'https://example.com/map');
    expect(screen.getByRole('region', { name: '変更とキャンセル' })).toHaveTextContent('前日の 18 時まで、無料で変更・キャンセルできます。');
  });

  it('P-53 日時は SiteProvider の時間帯で書き、時間帯の名前を添える。日付・時刻の範囲・時間帯は途中で折らない。日をまたぐ予約は、始まりと終わりの両方に日付を書く', () => {
    const { rerender } = renderInSite(<BookingDetailPage {...DETAIL} />);
    const when = (): HTMLElement => document.querySelector('.g-booking-detail .g-order-section time') as HTMLElement;
    expect(when()).toHaveAttribute('datetime', '2030-03-12T05:00:00.000Z');
    expect([...when().querySelectorAll('.g-booking-keep')].map((part) => part.textContent)).toEqual(['2030年3月12日(火)', '14:00〜15:00', '(JST)']);

    // 終わりを渡さなければ、始まりの時刻だけ。12 時間制でも書ける
    rerender(
      <Site>
        <BookingDetailPage {...DETAIL} end={undefined} hourCycle="h12" />
      </Site>,
    );
    expect(when()).toHaveTextContent('2030年3月12日(火) 午後2:00 (JST)');

    // 日をまたぐ範囲は 1 つの長い文なので、折らないまとまりにしない
    rerender(
      <Site>
        <BookingDetailPage {...DETAIL} start="2030-03-12T14:30:00Z" end="2030-03-12T16:00:00Z" />
      </Site>,
    );
    expect(when()).toHaveTextContent('2030年3月12日(火) 23:30〜2030年3月13日(水) 01:00 (JST)');
    expect(when().querySelector('.g-booking-keep')).toBeNull();

    // 時間帯を変えると、同じ時刻を、その時間帯の日時で書く
    rerender(
      <SiteProvider name="Atlas" links={{ home: '/' }} timeZone="America/New_York">
        <BookingDetailPage {...DETAIL} />
      </SiteProvider>,
    );
    expect(when()).toHaveTextContent(/^2030年3月12日\(火\) 01:00〜02:00 \(.+\)$/);
  });

  it('P-53 calendarEvent を渡すと、予定表のファイル（.ics）を受け取るリンクを出す。中身は予定 1 つの iCalendar で、場所と予約番号を入れる', () => {
    const { rerender } = renderInSite(<BookingDetailPage {...DETAIL} />);
    const link = (): HTMLAnchorElement => screen.getByRole('link', { name: '予定表に追加' });
    const prefix = 'data:text/calendar;charset=utf-8,';
    const file = (): string => decodeURIComponent((link().getAttribute('href') ?? '').slice(prefix.length));
    expect(link().getAttribute('href')?.startsWith(prefix)).toBe(true);
    expect(link()).toHaveAttribute('download', 'R-20300312-01.ics');
    expect(unfold(file())).toEqual([
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//gassan//toICalendar//EN',
      'BEGIN:VEVENT',
      'UID:R-20300312-01@example.com',
      'DTSTAMP:20300301T030000Z',
      'DTSTART:20300312T050000Z',
      'DTEND:20300312T060000Z',
      'SUMMARY:月山サロン カット',
      'DESCRIPTION:予約番号: R-20300312-01',
      'LOCATION:月山サロン 表参道店 〒150-0001 東京都渋谷区神宮前 1-2-3 03-1234-5678',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ]);
    // ファイルの中身は、リンクの中でも 1 行 75 オクテットまで
    for (const line of file().split('\r\n')) expect(octetsOf(line)).toBeLessThanOrEqual(75);

    // 予約を変えた日時を渡すと、それを DTSTAMP にする。場所が無ければ LOCATION を書かない
    rerender(
      <Site>
        <BookingDetailPage {...DETAIL} place={undefined} calendarEvent={{ uid: 'R-20300312-01@example.com', title: '月山サロン カット', updatedAt: new Date('2030-03-05T09:30:00Z') }} />
      </Site>,
    );
    expect(unfold(file())).toContain('DTSTAMP:20300305T093000Z');
    expect(file()).not.toContain('LOCATION');
  });

  it('P-53 渡さなかった項目（メニュー・担当・料金・お支払い・場所・決まり・予定表）は出さない。見出しの横の操作と、見出しの下の知らせを置ける', () => {
    renderInSite(
      <BookingDetailPage
        bookingNumber="R-1"
        placedAt="2030-03-01T03:00:00Z"
        status={{ label: 'キャンセル済み' }}
        start="2030-03-12T05:00:00Z"
        price={0}
        title="ご予約ありがとうございます"
        actions={<Button>日時を変更</Button>}
      >
        <Banner tone="success">ご予約を受け付けました</Banner>
      </BookingDetailPage>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'ご予約ありがとうございます' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '日時を変更' })).toBeInTheDocument();
    expect(screen.getByText('ご予約を受け付けました')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['ご予約の内容']);
    expect(rowsOf(screen.getByRole('region', { name: 'ご予約の内容' }))).toEqual({ 日時: '2030年3月12日(火) 14:00 (JST)', '料金（税込）': '無料' });
    expect(screen.queryByRole('link', { name: '予定表に追加' })).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/* toICalendar                                                                */
/* -------------------------------------------------------------------------- */

describe('予定表のファイル / P-53', () => {
  it('P-53 toICalendar は、VCALENDAR に予定を 1 つ入れ、日時を UTC の絶対時刻で書く。行の終わりは CRLF', () => {
    const file = toICalendar({
      uid: 'a-1@example.com',
      title: 'Kickoff',
      start: new Date('2030-03-12T05:00:00Z'),
      end: '2030-03-12T15:30:00+09:00',
      updatedAt: '2030-03-01T03:00:00+09:00',
    });
    expect(file).toBe(
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//gassan//toICalendar//EN',
        'BEGIN:VEVENT',
        'UID:a-1@example.com',
        'DTSTAMP:20300228T180000Z',
        'DTSTART:20300312T050000Z',
        'DTEND:20300312T063000Z',
        'SUMMARY:Kickoff',
        'END:VEVENT',
        'END:VCALENDAR',
        '',
      ].join('\r\n'),
    );
  });

  it('P-53 toICalendar は、終わりが始まりより後でなければ DTEND を書かない（終わりの時刻は含まないので、同じ時刻では長さが無い）', () => {
    const event = { uid: 'a', title: 'A', start: '2030-03-12T05:00:00Z', updatedAt: '2030-03-01T00:00:00Z' };
    expect(toICalendar(event)).not.toContain('DTEND');
    expect(toICalendar({ ...event, end: '2030-03-12T05:00:00Z' })).not.toContain('DTEND');
    expect(toICalendar({ ...event, end: '2030-03-12T04:00:00Z' })).not.toContain('DTEND');
    expect(toICalendar({ ...event, end: '2030-03-12T05:00:01Z' })).toContain('DTEND:20300312T050001Z');
  });

  it('P-53 toICalendar は、TEXT の値の \\ ; , と改行を逃がし（: は逃がさない）、ほかの制御文字を落とす。URL は逃がさない', () => {
    const bell = String.fromCharCode(7);
    const lines = unfold(
      toICalendar({
        uid: 'a;b,c',
        title: `A; B, C\\D: E${bell}`,
        start: '2030-03-12T05:00:00Z',
        updatedAt: '2030-03-01T00:00:00Z',
        description: '1 行目\n2 行目\r\n3 行目\r4 行目\tおわり',
        location: 'Room 3B, Bldg. 2',
        url: ' https://example.com/b?x=1,2;y=3\n',
      }),
    );
    expect(lines).toContain('UID:a\\;b\\,c');
    expect(lines).toContain('SUMMARY:A\\; B\\, C\\\\D: E');
    expect(lines).toContain('DESCRIPTION:1 行目\\n2 行目\\n3 行目\\n4 行目\tおわり');
    expect(lines).toContain('LOCATION:Room 3B\\, Bldg. 2');
    expect(lines).toContain('URL:https://example.com/b?x=1,2;y=3');
  });

  it('P-53 toICalendar は、75 オクテットを越える行を折り、続きの行を空白 1 つで始める。文字の途中では折らない', () => {
    const event = { uid: 'a', start: '2030-03-12T05:00:00Z', updatedAt: '2030-03-01T00:00:00Z' };
    // 「SUMMARY:」は 8 オクテット。67 文字で 75 オクテットちょうど
    expect(toICalendar({ ...event, title: 'x'.repeat(67) })).toContain(`SUMMARY:${'x'.repeat(67)}\r\nEND:VEVENT`);
    expect(toICalendar({ ...event, title: 'x'.repeat(80) })).toContain(`SUMMARY:${'x'.repeat(67)}\r\n ${'x'.repeat(13)}\r\nEND:VEVENT`);
    // 3 オクテットの文字。「DESCRIPTION:」の 12 に 21 文字（63）で 75。続きの行は、空白の 1 を入れて 24 文字（73）まで
    const kana = toICalendar({ ...event, title: 'A', description: 'あ'.repeat(50) });
    expect(kana).toContain(`DESCRIPTION:${'あ'.repeat(21)}\r\n ${'あ'.repeat(24)}\r\n ${'あ'.repeat(5)}\r\nEND:VEVENT`);
    // 4 オクテットの文字（サロゲートの組）は、組のまま次の行へ送る
    const emoji = toICalendar({ ...event, title: `${'x'.repeat(65)}😀😀` });
    expect(emoji).toContain(`SUMMARY:${'x'.repeat(65)}\r\n 😀😀\r\nEND:VEVENT`);
    for (const file of [kana, emoji]) {
      for (const line of file.split('\r\n')) expect(octetsOf(line)).toBeLessThanOrEqual(75);
    }
    // つなぎ直すと、元の値に戻る
    expect(unfold(kana)).toContain(`DESCRIPTION:${'あ'.repeat(50)}`);
  });
});

/* -------------------------------------------------------------------------- */
/* 形と data-*                                                                */
/* -------------------------------------------------------------------------- */

describe('予約のページの形と data-* / P-52 P-53 D-11', () => {
  it('P-52 CSS: 予約の申し込みと詳細は、自分を器にして列を器の幅までにする。申し込みは最終確認と同じ 2 列の形で、列の全体が 1 つのフォーム', () => {
    const roots = /:is\(([^)]*)\) \{\s*container-type: inline-size;/.exec(templatesCss)?.[1] ?? '';
    expect(roots.split(',').map((name) => name.trim())).toEqual(expect.arrayContaining(['.g-booking', '.g-booking-detail']));
    expect(templatesCss).toMatch(/:is\([^)]*\.g-booking, \.g-booking-detail\) > \.g-page-header \{ margin-block-end: 8px; \}/);
    renderInSite(
      <>
        <Booking />
        <BookingDetailPage {...DETAIL} />
      </>,
    );
    const layout = document.querySelector('.g-booking .g-order-review-layout') as HTMLElement;
    expect(layout.tagName).toBe('FORM');
    expect(layout.querySelector(':scope > .g-order-review-main')).not.toBeNull();
    expect(layout.querySelector(':scope > .g-order-summary')).toContainElement(screen.getByRole('button', { name: '予約を確定する' }));
    // 詳細は 1 列（右の列に置くものが無い）
    expect(document.querySelector('.g-booking-detail .g-order-review-layout')).toBeNull();
    expect(document.querySelector('.g-booking-detail > .g-order-review-main')).not.toBeNull();
  });

  it('P-53 CSS: 日付・時刻の範囲・時間帯の名前は、それぞれの途中で折らない。メニューの終わりの端は、所要時間の下に料金を置く', () => {
    expect(templatesCss).toContain('.g-booking-keep { white-space: nowrap; }');
    expect(templatesCss).toContain('.g-booking-keep wbr { display: none; }');
    expect(templatesCss).toContain('.g-booking-end { display: grid; justify-items: end; gap: 2px; }');
    renderInSite(<Booking />);
    const end = document.querySelector('.g-booking .g-tile-end .g-booking-end') as HTMLElement;
    expect(end.querySelector('.g-booking-duration')).toHaveTextContent('60 分');
    expect(end).toHaveTextContent(`60 分 ${yen(6600)}`);
  });

  it('時刻の枠と予約のテンプレートは data-* を外側の要素へ渡す', () => {
    renderInSite(
      <>
        <TimeSlots aria-label="時刻" slots={SLOTS} data-testid="slots" className="mine" />
        <Booking data-testid="booking" className="mine" />
        <BookingDetailPage {...DETAIL} data-testid="detail" className="mine" />
      </>,
    );
    for (const [id, name] of [
      ['slots', 'g-slots'],
      ['booking', 'g-booking'],
      ['detail', 'g-booking-detail'],
    ] as const) {
      expect(screen.getByTestId(id)).toHaveClass(name, 'mine');
    }
  });
});
