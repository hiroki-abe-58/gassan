import { useEffect, useState, type ReactNode } from 'react';

import {
  Banner,
  BookingDetailPage,
  BookingPage,
  Button,
  ModalField,
  ModalSelect,
  SiteLayout,
  toast,
  type BookingValues,
  type CalendarOptions,
  type TimeSlot,
} from '@genelab/gassan';

import { fmt, useT } from '../i18n';
import { USER_EMAIL, go, localDay, minutesAgo, preview, wait } from './shared';

const BOOKING_NUMBER = 'B-1224-0017';
/** おまかせコースの、1 名の料金。 */
const COURSE_PRICE = 5500;
const GUESTS = ['1', '2', '3', '4', '5', '6'] as const;

/** 始まりから終わりまで、30 分おきの時刻（'10:00'、'10:30'、…）。 */
function halfHours(from: number, to: number): string[] {
  const times: string[] = [];
  for (let hour = from; hour < to; hour += 0.5) {
    times.push(`${String(Math.floor(hour)).padStart(2, '0')}:${hour % 1 === 0 ? '00' : '30'}`);
  }
  return times;
}

const SALON_TIMES = halfHours(10, 19);
const TABLE_TIMES = halfHours(17.5, 21);

/** 今日から days 日後の日付（'YYYY-MM-DD'）。 */
const dayFromNow = (days: number): string => localDay(minutesAgo(-days * 1440));

/** 曜日（0 = 日曜）。 */
const weekday = (date: string): number => new Date(`${date}T00:00:00`).getDay();

/** 火曜は定休日。日曜は、どの枠も埋まっている（空きが無い日の見え方を確かめられる）。 */
const isClosed = (date: string): boolean => weekday(date) === 2;
const isFull = (date: string): boolean => weekday(date) === 0;

/** 受け付ける日。今日から 60 日先まで。 */
const calendarOptions = (): CalendarOptions => ({ min: dayFromNow(0), max: dayFromNow(60), isDateDisabled: isClosed });

/** 明日から数えて、最初の空きのある日。 */
function firstOpenDay(): string {
  let days = 1;
  while (isClosed(dayFromNow(days)) || isFull(dayFromNow(days))) days += 1;
  return dayFromNow(days);
}

/** 見本の空き。日と、空きを左右するもの（key）から決まるので、同じ組なら、いつ見ても同じ。 */
function slotsFor(date: string, key: string, times: readonly string[], fewLeft: string): TimeSlot[] {
  if (isFull(date)) return times.map((time) => ({ time, disabled: true }));
  let seed = 0;
  for (const char of date + key) seed = (seed * 31 + char.charCodeAt(0)) % 9973;
  return times.map((time, index) => {
    const roll = (seed * (index + 3) + index) % 5;
    if (roll === 0) return { time, disabled: true };
    return roll === 1 ? { time, note: fewLeft } : { time };
  });
}

/** サーバーの代わりに、日や条件が変わるたびに、少し待ってから枠を渡す。 */
function useSampleSlots(date: string, key: string, times: readonly string[]): { slots: TimeSlot[]; loading: boolean } {
  const { fewLeft } = useT().booking.samples;
  const wanted = `${date}|${key}`;
  const [loaded, setLoaded] = useState(wanted);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(wanted), 500);
    return () => window.clearTimeout(timer);
  }, [wanted]);
  return { slots: date ? slotsFor(date, key, times, fewLeft) : [], loading: loaded !== wanted };
}

/**
 * 予約の申し込み（P-52）。サロンの見本で、メニューと担当を選ぶ。メニュー・担当・日を変えるたびに、枠を引き直す。
 * 確定すると「予約した直後」へ進む。
 */
function SalonBookingSample(): ReactNode {
  const s = useT().booking.samples;
  const [values, setValues] = useState({ service: 'cut', staff: 'any', date: firstOpenDay() });
  const { slots, loading } = useSampleSlots(values.date, `${values.service}|${values.staff}`, SALON_TIMES);
  return (
    <SiteLayout>
      <BookingPage
        services={[
          { value: 'cut', label: s.services.cut, description: s.services.cutText, duration: 60, price: 6600 },
          { value: 'color', label: s.services.color, description: s.services.colorText, duration: 120, price: 9900 },
          { value: 'consult', label: s.services.consult, description: s.services.consultText, duration: 15, price: 0 },
          { value: 'perm', label: s.services.perm, description: s.services.permText, disabled: true },
        ]}
        staff={[
          { value: 'any', label: s.staff.any },
          { value: 'sato', label: s.staff.sato, description: s.staff.satoText },
          { value: 'mori', label: s.staff.mori, description: s.staff.moriText },
        ]}
        calendar={calendarOptions()}
        slots={slots}
        slotsLoading={loading}
        defaultValues={values}
        onValuesChange={(next: BookingValues) => setValues({ service: next.service, staff: next.staff, date: next.date })}
        onSubmit={async () => {
          await wait(700);
          go('booking-thanks');
        }}
        submitNote={s.cancelNote}
      />
    </SiteLayout>
  );
}

/**
 * 予約の申し込み（P-52）を、レストランの席で。ログインしている人なので、お名前と連絡先は聞かない。
 * 人数（足した欄）で空きと料金が変わる。日は選んでおかない（日を選ぶ前の見え方を確かめられる）。
 */
function TableBookingSample(): ReactNode {
  const s = useT().booking.samples;
  const [date, setDate] = useState('');
  const [guests, setGuests] = useState<string>('2');
  const { slots, loading } = useSampleSlots(date, guests, TABLE_TIMES);
  return (
    <SiteLayout>
      <BookingPage
        title={s.table.title}
        description={s.table.description}
        askCustomer={false}
        calendar={calendarOptions()}
        slots={slots}
        slotsLoading={loading}
        timeHelp={s.table.timeHelp}
        price={Number(guests) * COURSE_PRICE}
        onValuesChange={(next: BookingValues) => setDate(next.date)}
        onSubmit={async () => {
          await wait(700);
          toast(s.detail.actionDone);
        }}
      >
        <ModalField label={s.table.guests} required requiredBadge={false}>
          {(control) => (
            <ModalSelect {...control} value={guests} onValueChange={setGuests} options={GUESTS.map((value) => ({ value, label: fmt(s.table.guestsOf, value) }))} />
          )}
        </ModalField>
      </BookingPage>
    </SiteLayout>
  );
}

/** 5 日後の 14 時（見る人の時間帯）から 1 時間。 */
function sampleTimes(): { start: string; end: string } {
  const start = new Date();
  start.setDate(start.getDate() + 5);
  start.setHours(14, 0, 0, 0);
  return { start: start.toISOString(), end: new Date(start.getTime() + 60 * 60_000).toISOString() };
}

/**
 * 予約の詳細（P-53）。thanks なら、予約した直後のページ（題を替え、見出しの下に知らせを置く）。
 * 変更とキャンセルは、見本では何もしない。
 */
function BookingDetailSample({ thanks }: { thanks: boolean }): ReactNode {
  const s = useT().booking.samples;
  const d = s.detail;
  const { start, end } = sampleTimes();
  const done = (): void => {
    toast(d.actionDone);
  };
  return (
    <SiteLayout>
      <BookingDetailPage
        title={thanks ? d.thanksTitle : undefined}
        breadcrumbs={thanks ? undefined : [{ label: d.history, href: preview('booking-detail') }, { label: BOOKING_NUMBER }]}
        bookingNumber={BOOKING_NUMBER}
        placedAt={minutesAgo(thanks ? 1 : 3 * 1440)}
        status={{ label: d.confirmed, tone: 'success' }}
        start={start}
        end={end}
        service={s.services.cut}
        staff={s.staff.sato}
        details={[{ term: d.note, details: d.noteText }]}
        price={6600}
        payment={d.payment}
        place={{ name: d.shop, lines: [d.address, d.phone], mapHref: preview('booking-detail') }}
        policy={d.policy}
        calendarEvent={{ uid: `${BOOKING_NUMBER}@example.com`, title: fmt(d.eventTitle, s.services.cut) }}
        actions={
          thanks ? undefined : (
            <>
              <Button variant="secondary" onAction={done}>
                {d.change}
              </Button>
              <Button variant="secondary" onAction={done}>
                {d.cancel}
              </Button>
            </>
          )
        }
      >
        {thanks ? <Banner tone="success">{fmt(d.thanksText, USER_EMAIL)}</Banner> : null}
      </BookingDetailPage>
    </SiteLayout>
  );
}

/** 予約の見本（#/preview/<name>）。名前の一覧は TemplatePreview の PREVIEWS にある。 */
export function BookingPreview({ name }: { name: string }): ReactNode {
  switch (name) {
    case 'booking':
      return <SalonBookingSample />;
    case 'booking-table':
      return <TableBookingSample />;
    case 'booking-detail':
      return <BookingDetailSample thanks={false} />;
    case 'booking-thanks':
      return <BookingDetailSample thanks />;
    default:
      return null;
  }
}
