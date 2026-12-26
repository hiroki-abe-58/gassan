import { Fragment, useId, useState, type FormEvent, type ReactNode } from 'react';

import { Button } from '../button';
import { ModalCalendar } from '../calendar';
import { RadioCards, type RadioCardOption } from '../choices';
import type { CalendarOptions } from '../date-picker';
import { Badge, DescriptionList, type DescriptionItem, type StatusTone } from '../display';
import { ModalEmailInput } from '../email-input';
import { ModalField, ModalFieldset } from '../fields';
import { toICalendar } from '../icalendar';
import { ModalInput, ModalTextarea } from '../inputs';
import { parseISO } from '../internal/dates';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { hourCycleOf, parseTime, type HourCycle } from '../internal/times';
import { isPhoneNumber, normalizePhone } from '../japanese';
import { NameFields, type NameFieldsProps, type PersonName } from '../name-fields';
import type { BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { usePhrase } from '../phrase';
import { TimeSlots, type TimeSlot } from '../time-slots';
import { ErrorSummary, FormError, formatDate, looksLikeEmail, partsOf, runAction, timeZoneName, useSummaryFocus, type SubmitResult } from './form';
import { bookingDetailLabels, bookingLabels, commonLabels, phoneSignInLabels } from './labels';
import { OrderAddress, OrderSection, hiddenLegend, orderMoney } from './order-parts';
import { useTemplateLabels, useTimeZone } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

const toDate = (value: Date | string): Date => (value instanceof Date ? value : new Date(value));

/**
 * 日時の文を、折ってはいけないまとまり（日付・時刻の範囲）に分ける。同じ日なら、日付は 1 度だけ書く。
 * 日をまたぐ範囲は 1 つの長い文なので、まとまりにしない（keep が false）。時刻の範囲の書き方は status と同じ理由で自前
 * （Intl の formatRange は、日本語で「14時00分」の形になる）。
 */
function whenParts(
  locale: string,
  cycle: HourCycle,
  timeZone: string | undefined,
  range: (start: string, end: string) => string,
  start: Date,
  end: Date | undefined,
): { parts: string[]; keep: boolean } {
  const day = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short', timeZone });
  const time = new Intl.DateTimeFormat(locale, { hour: cycle === 'h23' ? '2-digit' : 'numeric', minute: '2-digit', hourCycle: cycle, timeZone });
  if (end && day.format(start) !== day.format(end)) {
    return { parts: [range(`${day.format(start)} ${time.format(start)}`, `${day.format(end)} ${time.format(end)}`)], keep: false };
  }
  return { parts: [day.format(start), end ? range(time.format(start), time.format(end)) : time.format(start)], keep: true };
}

/** 日時。まとまりごとに、折らない span で包む。機械が読む値は time 要素に持たせる。 */
function When({ parts, keep, dateTime }: { parts: readonly string[]; keep: boolean; dateTime: string }): ReactNode {
  const phrase = usePhrase();
  return (
    <time dateTime={dateTime}>
      {parts.map((part, index) => (
        <Fragment key={part}>
          {index > 0 ? ' ' : null}
          {keep ? <span className="g-booking-keep">{part}</span> : phrase(part)}
        </Fragment>
      ))}
    </time>
  );
}

/* -------------------------------------------------------------------------- */
/* BookingPage                                                                */
/* -------------------------------------------------------------------------- */

export interface BookingService {
  value: string;
  label: string;
  /** 名前の下の補足（「シャンプー・ブロー込み」）。 */
  description?: ReactNode;
  /** 所要時間（分）。渡すと、予約の内容に終わりの時刻も書く。 */
  duration?: number;
  /** 料金（税込）。0 なら「無料」と書く。 */
  price?: number;
  disabled?: boolean;
}

export interface BookingStaff {
  value: string;
  label: string;
  /** 名前の下の補足（「店長」「指名料 ¥550」）。 */
  description?: ReactNode;
  disabled?: boolean;
}

export interface BookingValues {
  /** 選んだメニューの value。 */
  service: string;
  /** 選んだ担当の value。 */
  staff: string;
  /** 選んだ日（'YYYY-MM-DD'）。選んでいなければ空。 */
  date: string;
  /** 選んだ枠の時刻（'HH:mm'）。選んでいなければ空。 */
  time: string;
  name: PersonName;
  email: string;
  phone: string;
  /** ご要望。 */
  note: string;
}

export interface BookingPageProps extends DataAttributes {
  /** メニュー。渡すと、その中から 1 つ選ばせる。 */
  services?: readonly BookingService[];
  /** 担当。渡すと、その中から 1 人選ばせる（指名しない選択肢も、利用側が入れる）。 */
  staff?: readonly BookingStaff[];
  /** カレンダーの決まり（選べる範囲・選べない日・週の始まり）。予約を受ける日だけを選べるようにする。 */
  calendar?: CalendarOptions;
  /** 選んでいる日の枠（その店の時計での時刻）。メニュー・担当・日が変わったら、利用側が渡し直す。 */
  slots: readonly TimeSlot[];
  /** 枠を確かめている間。枠の代わりに、そのことを書く。 */
  slotsLoading?: boolean;
  /** 枠の下の補足（「時刻は日本時間です」）。 */
  timeHelp?: ReactNode;
  /** 12 時間制か 24 時間制か。省略すると文言の言語の慣習。 */
  hourCycle?: 'h12' | 'h23';
  /** 料金（税込）。省略すると、選んだメニューの price。人数やオプションで変わるなら、計算した値を渡す。 */
  price?: number;
  /** 通貨（ISO 4217）。既定 'JPY'。 */
  currency?: string;
  /** 初めの値。 */
  defaultValues?: Partial<BookingValues>;
  /** 値が変わったとき（選んだメニュー・担当・日に合わせて、枠を渡し直す）。 */
  onValuesChange?: (values: BookingValues) => void;
  /** お名前・メールアドレス・電話番号を尋ねる。既定 true。ログインしている人には false にする。 */
  askCustomer?: boolean;
  /** 電話番号を尋ねる。既定 true。 */
  askPhone?: boolean;
  /** お名前のフリガナの欄。既定 false（出さない）。 */
  kana?: NameFieldsProps['kana'];
  /** 担当の後ろ、日時の前に足す欄（人数・コース・オプション。空きを左右するものは、日時より前に尋ねる）。1 つの節として区切る。値は利用側が持つ。 */
  children?: ReactNode;
  /** 予約する。失敗は { error } で返す（投げても同じ文を出す）。 */
  onSubmit: (values: BookingValues) => SubmitResult | Promise<SubmitResult>;
  /** 送るボタンの文。既定は「予約を確定する」。支払いへ進むなら、そう書く。 */
  submitLabel?: ReactNode;
  /** 送るボタンの下の注記（キャンセルの期限など）。 */
  submitNote?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const BOOKING_LABELS = { common: commonLabels, phoneSignIn: phoneSignInLabels, booking: bookingLabels } as const;

type Errors = Record<string, string>;

/**
 * 予約の申し込み。P-52。中身だけを描く（外枠は利用側が包む）。
 *
 * 並びは、メニュー → 担当 → 利用側の欄 → 日時（カレンダーと枠）→ お客様の情報 → 予約の内容 → 送るボタン。
 * 器が広ければ、予約の内容から後ろを右の列に置く（順は変えない）。メニューと担当は、渡したときだけ尋ねる。
 * 日を選ぶと、利用側がその日の枠を渡す（onValuesChange）。日を変えたら、選んでいた時刻は外す（別の日の同じ時刻を、
 * 気づかないまま予約させない）。メニューや担当を変えて枠が埋まったときも、選んでいない扱いにする。
 * 枠の上には、今の様子（日を選ぶ前・確かめている間・空きの数・空きが無い）を 1 行で書き、変わるたびに読み上げる。
 * 日付と時刻は、その店の時計での値で持つ（時間帯を越える予約は、利用側が枠を見る人の時刻に直して渡す）。
 * 送るまでは欄を責めず、直す所があれば上にまとめを出してフォーカスを移す（P-03）。
 */
export function BookingPage({
  services = [],
  staff = [],
  calendar,
  slots,
  slotsLoading = false,
  timeHelp,
  hourCycle,
  price,
  currency = 'JPY',
  defaultValues,
  onValuesChange,
  askCustomer = true,
  askPhone = true,
  kana = false,
  children,
  onSubmit,
  submitLabel,
  submitNote,
  title,
  description,
  className,
  ...rest
}: BookingPageProps): ReactNode {
  const labels = useTemplateLabels(BOOKING_LABELS);
  const { common, booking: b } = labels;
  const phrase = usePhrase();
  const base = useId();
  const cycle = hourCycle ?? hourCycleOf(labels.locale);
  const money = orderMoney(labels.locale, currency);
  const { summaryRef, focusSummary } = useSummaryFocus();

  const [values, setValues] = useState<BookingValues>(() => ({
    service: '',
    staff: '',
    date: '',
    time: '',
    name: { familyName: '', givenName: '', familyNameKana: '', givenNameKana: '' },
    email: '',
    phone: '',
    note: '',
    ...defaultValues,
  }));
  const update = (patch: Partial<BookingValues>): void => {
    const next = { ...values, ...patch };
    setValues(next);
    onValuesChange?.(next);
  };

  // 選んだ後に選べなくなったもの（埋まった枠・受け付けなくなった日）は、選んでいない扱いにする
  const service = services.find((option) => option.value === values.service && !option.disabled);
  const member = staff.find((option) => option.value === values.staff && !option.disabled);
  const closed = (iso: string): boolean => Boolean((calendar?.min && iso < calendar.min) || (calendar?.max && iso > calendar.max) || calendar?.isDateDisabled?.(iso));
  const date = values.date && !closed(values.date) ? values.date : '';
  const shown = date && !slotsLoading ? slots : [];
  const slot = shown.find((option) => option.time === values.time && !option.disabled);
  const open = shown.filter((option) => !option.disabled).length;
  const state = !date ? b.pickDateFirst : slotsLoading ? b.loadingSlots : open === 0 ? b.noSlots : b.slotsFound(open);

  const check = (): Errors => {
    const e: Errors = {};
    if (services.length > 0 && !service) e.service = b.chooseRequired(b.service);
    if (staff.length > 0 && !member) e.staff = b.chooseRequired(b.staff);
    if (!date) e.date = b.chooseRequired(b.date);
    else if (!slot) e.time = b.chooseRequired(b.time);
    if (askCustomer) {
      if (!values.name.familyName.trim()) e['name.familyName'] = common.requiredField(common.name);
      if (!values.name.givenName.trim()) e['name.givenName'] = common.requiredField(common.name);
      if (!values.email.trim()) e.email = common.requiredField(common.email);
      else if (!looksLikeEmail(values.email)) e.email = common.invalidEmail;
      if (askPhone) {
        if (!values.phone) e.phone = common.requiredField(b.phone);
        else if (!isPhoneNumber(values.phone)) e.phone = labels.phoneSignIn.invalidPhone;
      }
    }
    return e;
  };
  // 送ろうとするまでは、直す所を出さない。その後は、選ぶたび・打つたびに直す
  const [attempted, setAttempted] = useState(false);
  const e = attempted ? check() : {};
  const idOf = (key: string): string => `${base}-${key}`;
  const summary = ['service', 'staff', 'date', 'time', 'name', 'email', 'phone'].flatMap((key) => {
    const message = Object.entries(e).find(([name]) => name === key || name.startsWith(`${key}.`))?.[1];
    // 選んだ日に空きが無ければ、時刻の束には移れる所が無い。直せるのは日なので、カレンダーへ送る
    const target = key === 'time' && open === 0 ? 'date' : key;
    return message ? [[idOf(target), message] as const] : [];
  });

  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<ReactNode>(null);
  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pending) return;
    setAttempted(true);
    if (Object.keys(check()).length > 0) {
      focusSummary();
      return;
    }
    setPending(true);
    const failure = await runAction(() => onSubmit(values), common.submitFailed);
    setPending(false);
    setFormError(failure);
  };

  /** メニューの終わりの端。所要時間の下に料金を書く。 */
  const serviceEnd = (option: BookingService): ReactNode => {
    const amount = option.price === undefined ? null : option.price === 0 ? b.free : money.format(option.price);
    if (!option.duration) return amount;
    return (
      <span className="g-booking-end">
        {/* 間の空白は、説明として読むときの区切り（「60 分 ¥6,600」）。見た目は、積むので出ない */}
        <span className="g-booking-duration">{b.minutes(option.duration)}</span> {amount}
      </span>
    );
  };
  const choice = (key: 'service' | 'staff', heading: string, options: readonly RadioCardOption[], current: string | undefined): ReactNode => (
    <OrderSection id={idOf(`${key}-title`)} heading={heading}>
      <ModalFieldset id={idOf(key)} className="g-checkout-choice" label={hiddenLegend(heading)} required requiredBadge={false} error={e[key]}>
        <RadioCards name={key} options={options} value={current ?? null} onValueChange={(value) => update(key === 'service' ? { service: value } : { staff: value })} />
      </ModalFieldset>
    </OrderSection>
  );

  const total = parseTime(slot?.time);
  const starts = date && total !== null ? new Date(parseISO(date).getTime() + total * 60_000) : null;
  // その店の時計での日付と時刻を、UTC に載せて書く（見る人の時間帯で、日や時刻がずれない）
  const when = starts ? whenParts(labels.locale, cycle, 'UTC', b.range, starts, service?.duration ? new Date(starts.getTime() + service.duration * 60_000) : undefined) : null;
  const dayOf = (iso: string, year: boolean): string =>
    new Intl.DateTimeFormat(labels.locale, { year: year ? 'numeric' : undefined, month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(parseISO(iso));
  const amount = price ?? service?.price;
  const content: DescriptionItem[] = [
    ...(services.length > 0 ? [{ term: b.service, details: service?.label ?? b.notChosen }] : []),
    ...(staff.length > 0 ? [{ term: b.staff, details: member?.label ?? b.notChosen }] : []),
    { term: b.when, details: when && slot ? <When parts={when.parts} keep={when.keep} dateTime={`${date}T${slot.time}`} /> : date ? <span className="g-booking-keep">{dayOf(date, true)}</span> : b.notChosen },
    ...(service?.duration ? [{ term: b.duration, details: b.minutes(service.duration) }] : []),
    ...(amount === undefined ? [] : [{ term: b.price, details: amount === 0 ? b.free : money.format(amount) }]),
  ];

  const note = (
    <ModalField id={idOf('note')} label={b.note} help={b.noteHelp}>
      {(control) => <ModalTextarea {...control} name="note" rows={3} value={values.note} onChange={(event) => update({ note: event.target.value })} />}
    </ModalField>
  );

  return (
    <div {...domPassthrough(rest, 'BookingPage')} className={cx('g-booking', className)}>
      <PageHeader title={title ?? b.title} description={description} />
      <form className="g-order-review-layout" noValidate onSubmit={(event) => void submit(event)}>
        <div className="g-order-review-main">
          <ErrorSummary title={common.errorSummary} items={summary} summaryRef={summaryRef} />
          {services.length > 0
            ? choice(
                'service',
                b.service,
                services.map((option) => ({ value: option.value, label: option.label, description: option.description, end: serviceEnd(option), disabled: option.disabled })),
                service?.value,
              )
            : null}
          {staff.length > 0 ? choice('staff', b.staff, staff, member?.value) : null}
          {children ? (
            <div className="g-order-section">
              <div className="g-checkout-fields">{children}</div>
            </div>
          ) : null}
          <OrderSection id={idOf('when-title')} heading={b.when}>
            <div className="g-checkout-fields">
              <ModalFieldset id={idOf('date')} label={b.date} required error={e.date}>
                <ModalCalendar {...calendar} value={date || null} onValueChange={(next) => update({ date: next, time: '' })} />
              </ModalFieldset>
              <ModalFieldset id={idOf('time')} label={date ? b.timeOn(dayOf(date, false)) : b.time} required help={timeHelp} error={e.time}>
                <p className="g-booking-state" role="status">
                  {phrase(state)}
                </p>
                {shown.length > 0 ? <TimeSlots name="time" slots={shown} value={slot?.time ?? null} onValueChange={(time) => update({ time })} hourCycle={cycle} /> : null}
              </ModalFieldset>
            </div>
          </OrderSection>
          {askCustomer ? (
            <OrderSection id={idOf('customer-title')} heading={b.customer}>
              <div className="g-checkout-fields">
                <div id={idOf('name')}>
                  <NameFields label={common.name} required kana={kana} value={values.name} onValueChange={(name) => update({ name })} errors={partsOf(e, 'name')} />
                </div>
                <ModalField id={idOf('email')} label={common.email} required help={b.emailHelp} error={e.email}>
                  {(control) => <ModalEmailInput {...control} name="email" value={values.email} onChange={(event) => update({ email: event.target.value })} />}
                </ModalField>
                {askPhone ? (
                  <ModalField id={idOf('phone')} label={b.phone} required help={b.phoneHelp} error={e.phone}>
                    {(control) => (
                      <ModalInput {...control} type="tel" name="phone" autoComplete="tel" normalize={normalizePhone} value={values.phone} onChange={(event) => update({ phone: event.target.value })} />
                    )}
                  </ModalField>
                ) : null}
                {note}
              </div>
            </OrderSection>
          ) : (
            <div className="g-order-section">{note}</div>
          )}
        </div>
        <section className="g-order-summary" aria-labelledby={idOf('summary-title')}>
          <h2 id={idOf('summary-title')} className="g-app-subtitle">
            {phrase(b.summary)}
          </h2>
          <DescriptionList items={content} />
          <div className="g-order-submit">
            <FormError>{formError}</FormError>
            <Button type="submit" variant="primary" block loading={pending}>
              {submitLabel ?? b.submit}
            </Button>
            {submitNote ? <p className="g-order-submit-note">{phrase(submitNote)}</p> : null}
          </div>
        </section>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* BookingDetailPage                                                          */
/* -------------------------------------------------------------------------- */

export interface BookingPlace {
  /** 場所の名前（「月山サロン 表参道店」）。 */
  name: string;
  /** 住所・電話番号（行ごと）。 */
  lines?: readonly string[];
  /** 地図のページ。 */
  mapHref?: string;
}

export interface BookingCalendarEvent {
  /** 予定を見分ける、世界で 1 つの名前（「予約番号@自分のドメイン」）。 */
  uid: string;
  /** 予定表に入る予定の名前（「月山サロン カット」）。 */
  title: string;
  /** 予約の内容を最後に変えた日時。省略すると placedAt。 */
  updatedAt?: Date | string;
}

export interface BookingDetailPageProps extends DataAttributes {
  /** 予約番号。 */
  bookingNumber: string;
  /** 予約を受け付けた日時。 */
  placedAt: Date | string;
  /** 予約の状態（「確定」「キャンセル済み」）。色だけに頼らないよう、言葉で渡す。 */
  status: { label: string; tone?: StatusTone };
  /** 始まりの日時。時間帯は useTimeZone() で決める（店の予約なら、店の時間帯にしておく）。 */
  start: Date | string;
  /** 終わりの日時。 */
  end?: Date | string;
  /** メニュー。 */
  service?: ReactNode;
  /** 担当。 */
  staff?: ReactNode;
  /** ほかの項目（人数・コース・ご要望）。日時の後ろに並べる。 */
  details?: readonly DescriptionItem[];
  /** 料金（税込）。0 なら「無料」と書く。 */
  price?: number;
  /** お支払い（「当日、店頭でお支払い」「クレジットカード（お支払い済み）」）。 */
  payment?: ReactNode;
  /** 通貨（ISO 4217）。既定 'JPY'。 */
  currency?: string;
  place?: BookingPlace;
  /** 変更とキャンセルの決まり。 */
  policy?: ReactNode;
  /** 渡すと、予定表のファイル（.ics）を受け取る「予定表に追加」のリンクを出す。 */
  calendarEvent?: BookingCalendarEvent;
  /** 12 時間制か 24 時間制か。省略すると文言の言語の慣習。 */
  hourCycle?: 'h12' | 'h23';
  /** 見出しの横の操作（Button。「日時を変更」「キャンセルする」）。 */
  actions?: ReactNode;
  /** 見出しの下に置く知らせ（予約した直後の「ご予約ありがとうございます」など）。 */
  children?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  title?: ReactNode;
  className?: string;
}

const BOOKING_DETAIL_LABELS = { booking: bookingLabels, bookingDetail: bookingDetailLabels } as const;

/**
 * 予約の詳細。P-53。中身だけを描く（外枠は利用側が包む）。予約の履歴から開くページと、予約した直後のページを兼ねる。
 *
 * 並びは、見出しと操作 → 知らせ → 予約番号・受付日・状態 → 予約の内容（メニュー・担当・日時・ほかの項目・料金・
 * お支払い）→ 場所 → 変更とキャンセル。項目の名前は申し込み（P-52）と同じにする（予約の前と後で、同じ事柄の名前を変えない）。
 * 日時には時間帯の名前を添える（オンラインの予約では、見る人の時計と店の時計が違う）。「予定表に追加」は、予定 1 つの
 * iCalendar のファイル（toICalendar）へのリンクで、スクリプトが無くても受け取れる。
 */
export function BookingDetailPage({
  bookingNumber,
  placedAt,
  status,
  start,
  end,
  service,
  staff,
  details = [],
  price,
  payment,
  currency = 'JPY',
  place,
  policy,
  calendarEvent,
  hourCycle,
  actions,
  children,
  breadcrumbs,
  title,
  className,
  ...rest
}: BookingDetailPageProps): ReactNode {
  const labels = useTemplateLabels(BOOKING_DETAIL_LABELS);
  const { booking: b, bookingDetail: d } = labels;
  const phrase = usePhrase();
  const timeZone = useTimeZone();
  const base = useId();
  const placed = formatDate(placedAt, labels.locale, timeZone);
  const from = toDate(start);
  const when = whenParts(labels.locale, hourCycle ?? hourCycleOf(labels.locale), timeZone, b.range, from, end === undefined ? undefined : toDate(end));
  const zone = timeZoneName(labels.locale, timeZone, from);
  const where = place ? [place.name, ...(place.lines ?? [])] : [];
  const file = calendarEvent
    ? toICalendar({
        uid: calendarEvent.uid,
        title: calendarEvent.title,
        start,
        end,
        updatedAt: calendarEvent.updatedAt ?? placedAt,
        description: `${d.number}: ${bookingNumber}`,
        location: where.join(' '),
      })
    : null;

  return (
    <div {...domPassthrough(rest, 'BookingDetailPage')} className={cx('g-booking-detail', className)}>
      <PageHeader title={title ?? d.title} breadcrumbs={breadcrumbs} actions={actions} />
      {children}
      <DescriptionList
        items={[
          { term: d.number, details: bookingNumber },
          { term: d.placedAt, details: <time dateTime={placed.iso}>{placed.text}</time> },
          { term: d.status, details: <Badge tone={status.tone}>{status.label}</Badge> },
        ]}
      />
      <div className="g-order-review-main">
        <OrderSection id={`${base}-summary`} heading={b.summary}>
          <DescriptionList
            items={[
              ...(service ? [{ term: b.service, details: service }] : []),
              ...(staff ? [{ term: b.staff, details: staff }] : []),
              { term: b.when, details: <When parts={zone ? [...when.parts, `(${zone})`] : when.parts} keep={when.keep} dateTime={from.toISOString()} /> },
              ...details,
              ...(price === undefined ? [] : [{ term: b.price, details: price === 0 ? b.free : orderMoney(labels.locale, currency).format(price) }]),
              ...(payment ? [{ term: d.payment, details: payment }] : []),
            ]}
          />
          {file ? (
            <p className="g-booking-link">
              <a href={`data:text/calendar;charset=utf-8,${encodeURIComponent(file)}`} download={`${bookingNumber}.ics`}>
                {d.addToCalendar}
              </a>
            </p>
          ) : null}
        </OrderSection>
        {place ? (
          <OrderSection id={`${base}-place`} heading={d.place}>
            <OrderAddress lines={where} />
            {place.mapHref ? (
              <p className="g-booking-link">
                <a href={place.mapHref}>{d.map}</a>
              </p>
            ) : null}
          </OrderSection>
        ) : null}
        {policy ? (
          <OrderSection id={`${base}-policy`} heading={d.policy}>
            <div className="g-booking-policy">{phrase(policy)}</div>
          </OrderSection>
        ) : null}
      </div>
    </div>
  );
}
