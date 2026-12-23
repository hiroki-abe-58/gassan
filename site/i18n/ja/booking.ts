export default {
  lead: '予約の申し込みと、予約の詳細。サロン・クリニック・レストラン・面談のように、日と時刻の枠を押さえるサービスの 2 枚を、中身だけのページとして用意した。空きの枠、予約のデータ、確認のメールは利用側に残し、ページは選ばせ方と、直す所の伝え方、予約の見せ方を受け持つ。外枠（ヘッダとフッタ）は、利用側が包む。',
  booking: {
    title: '予約の申し込み',
    intro:
      'メニュー → 担当 → 日時 → お客様の情報の順に聞くページ。右（狭ければ下）に、予約の内容を出し続ける。日を選ぶと `onValuesChange` で知らせるので、その日の枠を `slots` で渡し直す。確かめている間は `slotsLoading` にする。枠の上の 1 行は、空きの数や、空きが無いことを書き、変わるたびに読み上げる。埋まっている枠は `disabled` にして残す。日を変えたら、選んでいた時刻は外れる。送るまでは欄を責めず、直す所があれば、上にまとめを出してフォーカスを移す。そろっていれば、値が `onSubmit` に届く。',
    variants: { salon: 'メニューと担当を選ぶ', table: '人数を聞く（ログイン済み）' },
    code: `import { useState } from 'react';
import { BookingPage, type BookingValues } from '@genelab/gassan';

import { book, useSlots } from './api'; // 空きの枠と、予約の頼みごと

export function Booking({ navigate }) {
  const [values, setValues] = useState<BookingValues>();
  // 選んだメニュー・担当・日の枠。変わるたびに引き直す
  const { slots, loading } = useSlots(values?.service, values?.staff, values?.date);

  return (
    <BookingPage
      services={[
        { value: 'cut', label: 'カット', description: 'シャンプー・ブロー込み', duration: 60, price: 6600 },
        { value: 'color', label: 'カラー', duration: 120, price: 9900 },
      ]}
      staff={[
        { value: 'any', label: '指名なし' },
        { value: 'sato', label: '佐藤', description: '店長' },
      ]}
      calendar={{ min: today, max: twoMonthsLater, isDateDisabled: isClosed }}
      slots={slots}
      slotsLoading={loading}
      onValuesChange={setValues}
      onSubmit={async (next) => {
        const result = await book(next);
        if (result.error) return { error: result.error }; // 「この枠は埋まりました」
        navigate('/bookings/' + result.id);
      }}
      submitNote="前日の 18 時まで、無料でキャンセルできます。"
    />
  );
}`,
  },
  availability: {
    title: '空きを渡す',
    intro:
      "日付と時刻は、店の時計での値（`'2026-12-24'` と `'14:00'`）でやり取りする。受け付ける日は `calendar` で決める（`min`・`max`・`isDateDisabled`）。メニューや担当で空きが変わるなら、`onValuesChange` の値で枠を引き直す。選んだ後に埋まった枠は、選んでいない扱いになる。人数やコースのように、空きを左右するものは `children` に置く（日時の前に出る）。料金が人数で変わるなら、計算した値を `price` で渡す。`askCustomer={false}` にすると、お名前と連絡先を聞かない（ログインしている人向け）。時間帯を越える予約（オンラインの面談）では、枠を見る人の時刻に直して渡し、`timeHelp` に時間帯を書く。",
    code: `const [values, setValues] = useState<BookingValues>();
const [guests, setGuests] = useState(2);
const { slots, loading } = useSlots(values?.date, guests);

<BookingPage
  askCustomer={false} // ログインしている人には、お名前と連絡先を聞かない
  calendar={{ min: today, isDateDisabled: isClosed }}
  // [{ time: '18:00' }, { time: '18:30', disabled: true }, { time: '19:00', note: '残り 1' }]
  slots={slots}
  slotsLoading={loading}
  timeHelp="お席のご利用は 2 時間までです。"
  price={guests * 5500}
  onValuesChange={setValues}
  onSubmit={(next) => book({ ...next, guests })}
>
  {/* 日時の前に出る。値は自分で持つ */}
  <GuestsField value={guests} onValueChange={setGuests} />
</BookingPage>`,
  },
  detail: {
    title: '予約の詳細',
    intro:
      '予約した後に見るページ。予約番号・受付日・状態と、予約の内容（メニュー・担当・日時・料金・お支払い）、場所、変更とキャンセルの決まりを並べる。日時は `SiteProvider` の `timeZone` で書き、時間帯の名前を添える。`calendarEvent` を渡すと「予定表に追加」のリンクが出て、予定 1 つの iCalendar のファイル（.ics）を受け取れる。見出しの下（`children`）に知らせを置けるので、`title` を替えれば、予約した直後の「ありがとうございます」のページにもなる。',
    variants: { confirmed: '確定した予約', thanks: '予約した直後' },
    code: `import { Banner, BookingDetailPage, Button } from '@genelab/gassan';

export function Booking({ booking, justBooked }) {
  return (
    <BookingDetailPage
      title={justBooked ? 'ご予約ありがとうございます' : undefined}
      breadcrumbs={[{ label: 'ご予約の履歴', href: '/bookings' }, { label: booking.number }]}
      bookingNumber={booking.number}
      placedAt={booking.placedAt}
      status={{ label: '確定', tone: 'success' }}
      start={booking.start} // '2026-12-24T05:00:00Z'。SiteProvider の timeZone で書く
      end={booking.end}
      service={booking.service}
      staff={booking.staff}
      price={booking.price}
      payment="当日、店頭でお支払い"
      place={{ name: booking.shop, lines: [booking.address, booking.phone], mapHref: booking.mapUrl }}
      policy="前日の 18 時まで、無料で変更・キャンセルできます。"
      calendarEvent={{ uid: booking.number + '@example.com', title: booking.shop + ' ' + booking.service }}
      actions={<Button onAction={() => cancel(booking.id)}>キャンセルする</Button>}
    >
      {justBooked ? <Banner tone="success">ご予約を受け付けました。確認のメールをお送りしました。</Banner> : null}
    </BookingDetailPage>
  );
}`,
  },
  calendar: {
    title: '予定表のファイル',
    intro:
      '`toICalendar` は、予定 1 つの iCalendar（RFC 5545）の文字列を返す。確認のメールに添えるときや、自分でリンクを作るときに使う。日時は UTC で書くので、受け取ったアプリが、見る人の時間帯に直す。`uid` は、世界で 1 つの名前にする（予約番号に自分のドメインを付ける）。同じ `uid` で取り込み直すと、同じ予定として扱われる。1 行は 75 オクテットまでに折り、`;` `,` と改行は逃がして書く。',
    code: `import { toICalendar } from '@genelab/gassan';

const file = toICalendar({
  uid: booking.number + '@example.com',
  title: 'Atlas サロン カット',
  start: booking.start,
  end: booking.end,
  updatedAt: booking.updatedAt,
  location: '東京都渋谷区神宮前 1-2-3',
  url: 'https://example.com/bookings/' + booking.id,
});

// 確認のメールに添える（text/calendar。ファイルの名前は .ics）
await sendMail({
  to: booking.email,
  attachments: [{ filename: 'booking.ics', content: file, contentType: 'text/calendar; charset=utf-8' }],
});`,
  },
  samples: {
    services: {
      cut: 'カット',
      cutText: 'シャンプー・ブロー込み',
      color: 'カラー',
      colorText: 'リタッチからフルカラーまで',
      consult: '髪のご相談',
      consultText: '初めての方へ。15 分ほどお話を伺います',
      perm: 'パーマ',
      permText: 'ただいま受け付けていません',
    },
    staff: { any: '指名なし', sato: '佐藤 あおい', satoText: '店長', mori: '森 はると', moriText: 'カラーリスト' },
    fewLeft: '残り 1',
    cancelNote: '前日の 18 時まで、無料でキャンセルできます。',
    table: {
      title: 'お席のご予約',
      description: 'おまかせコース（1 名 5,500 円・税込）のお席を予約します。',
      guests: '人数',
      guestsOf: '{0} 名',
      timeHelp: 'お席のご利用は 2 時間までです。',
    },
    detail: {
      history: 'ご予約の履歴',
      confirmed: '確定',
      payment: '当日、店頭でお支払い',
      shop: 'Atlas サロン 表参道店',
      address: '〒150-0001 東京都渋谷区神宮前 1-2-3',
      phone: '03-1234-5678',
      policy: '前日の 18 時まで、無料で変更・キャンセルできます。それより後のキャンセルは、料金の 50% を申し受けます。',
      change: '日時を変更',
      cancel: 'キャンセルする',
      actionDone: '見本なので、予約は変わりません。',
      eventTitle: 'Atlas サロン {0}',
      note: 'ご要望',
      noteText: '前髪は短めにしたいです。',
      thanksTitle: 'ご予約を承りました',
      thanksText: 'ご予約ありがとうございます。確認のメールを {0} へお送りしました。',
    },
  },
  a11yCaption: '予約のページの振る舞い',
};
