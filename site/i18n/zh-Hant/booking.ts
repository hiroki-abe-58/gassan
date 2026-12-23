import type ja from '../ja/booking';

export default {
  lead: '預約申請，以及預約詳細資料。這是美髮沙龍、診所、餐廳、面談這類需要預訂日期與時段的服務所用的兩個頁面，做成了只有內容的頁面。可預約的時段、預約資料、確認信都留給使用端自行處理，頁面只負責選擇的方式、告知需要修正的地方，以及預約的呈現方式。外框（頁首與頁尾）由使用端包上。',
  booking: {
    title: '預約申請',
    intro:
      '依序詢問服務項目 → 服務人員 → 日期與時間 → 顧客資料的頁面。右側（容器較窄時在下方）會持續顯示預約內容。選擇日期後會以 `onValuesChange` 通知，所以要把那一天的時段以 `slots` 重新傳入。查詢期間設為 `slotsLoading`。時段上方的一行文字會寫出可預約的數量，或是沒有可預約的時間，每次變動時都會朗讀。已額滿的時段設為 `disabled` 並保留下來。更換日期後，原本選取的時間會取消。送出之前不會對欄位提示錯誤；有需要修正的地方時，會在上方顯示摘要並把焦點移過去。全部填妥後，值會傳到 `onSubmit`。',
    variants: { salon: '選擇服務項目與服務人員', table: '詢問人數（已登入）' },
    code: `import { useState } from 'react';
import { BookingPage, type BookingValues } from '@genelab/gassan';

import { book, useSlots } from './api'; // 可預約的時段，以及預約的請求

export function Booking({ navigate }) {
  const [values, setValues] = useState<BookingValues>();
  // 所選服務項目、服務人員、日期的時段。每次變動時重新查詢
  const { slots, loading } = useSlots(values?.service, values?.staff, values?.date);

  return (
    <BookingPage
      services={[
        { value: 'cut', label: '剪髮', description: '含洗髮與吹整', duration: 60, price: 6600 },
        { value: 'color', label: '染髮', duration: 120, price: 9900 },
      ]}
      staff={[
        { value: 'any', label: '不指定' },
        { value: 'sato', label: '佐藤', description: '店長' },
      ]}
      calendar={{ min: today, max: twoMonthsLater, isDateDisabled: isClosed }}
      slots={slots}
      slotsLoading={loading}
      onValuesChange={setValues}
      onSubmit={async (next) => {
        const result = await book(next);
        if (result.error) return { error: result.error }; // 「這個時段已額滿」
        navigate('/bookings/' + result.id);
      }}
      submitNote="前一天 18 時之前，可以免費取消。"
    />
  );
}`,
  },
  availability: {
    title: '傳入可預約的時段',
    intro:
      "日期與時間以店家當地時間的值（`'2026-12-24'` 與 `'14:00'`）傳遞。受理的日期以 `calendar` 決定（`min`、`max`、`isDateDisabled`）。如果可預約的時段會隨服務項目或服務人員而改變，就依 `onValuesChange` 的值重新查詢時段。選取之後才額滿的時段，會視為尚未選擇。像人數或套餐這類會影響空位的項目放在 `children`（顯示在日期與時間之前）。費用隨人數改變時，把計算好的值以 `price` 傳入。設為 `askCustomer={false}` 後，就不會詢問姓名與聯絡方式（適合已登入的使用者）。跨時區的預約（線上面談）要把時段換算成檢視者的時間再傳入，並在 `timeHelp` 寫明時區。",
    code: `const [values, setValues] = useState<BookingValues>();
const [guests, setGuests] = useState(2);
const { slots, loading } = useSlots(values?.date, guests);

<BookingPage
  askCustomer={false} // 對已登入的使用者，不詢問姓名與聯絡方式
  calendar={{ min: today, isDateDisabled: isClosed }}
  // [{ time: '18:00' }, { time: '18:30', disabled: true }, { time: '19:00', note: '剩 1 個名額' }]
  slots={slots}
  slotsLoading={loading}
  timeHelp="座位使用時間以 2 小時為限。"
  price={guests * 5500}
  onValuesChange={setValues}
  onSubmit={(next) => book({ ...next, guests })}
>
  {/* 顯示在日期與時間之前。值由自己保存 */}
  <GuestsField value={guests} onValueChange={setGuests} />
</BookingPage>`,
  },
  detail: {
    title: '預約詳細資料',
    intro:
      '預約之後檢視的頁面。列出預約編號、受理日期、狀態，以及預約內容（服務項目、服務人員、日期與時間、費用、付款）、地點、變更與取消的規定。日期與時間依 `SiteProvider` 的 `timeZone` 顯示，並附上時區名稱。傳入 `calendarEvent` 後，會顯示「加入行事曆」的連結，可以取得單一活動的 iCalendar 檔案（.ics）。標題下方（`children`）可以放置通知，所以只要換掉 `title`，也能當作剛預約後的「感謝您的預約」頁面。',
    variants: { confirmed: '已確認的預約', thanks: '剛預約之後' },
    code: `import { Banner, BookingDetailPage, Button } from '@genelab/gassan';

export function Booking({ booking, justBooked }) {
  return (
    <BookingDetailPage
      title={justBooked ? '感謝您的預約' : undefined}
      breadcrumbs={[{ label: '預約紀錄', href: '/bookings' }, { label: booking.number }]}
      bookingNumber={booking.number}
      placedAt={booking.placedAt}
      status={{ label: '已確認', tone: 'success' }}
      start={booking.start} // '2026-12-24T05:00:00Z'。依 SiteProvider 的 timeZone 顯示
      end={booking.end}
      service={booking.service}
      staff={booking.staff}
      price={booking.price}
      payment="當天於店內付款"
      place={{ name: booking.shop, lines: [booking.address, booking.phone], mapHref: booking.mapUrl }}
      policy="前一天 18 時之前，可以免費變更或取消。"
      calendarEvent={{ uid: booking.number + '@example.com', title: booking.shop + ' ' + booking.service }}
      actions={<Button onAction={() => cancel(booking.id)}>取消預約</Button>}
    >
      {justBooked ? <Banner tone="success">已收到您的預約。確認信已寄出。</Banner> : null}
    </BookingDetailPage>
  );
}`,
  },
  calendar: {
    title: '行事曆檔案',
    intro:
      '`toICalendar` 會回傳單一活動的 iCalendar（RFC 5545）字串。用於附加在確認信中，或自行建立連結時。日期與時間以 UTC 寫入，所以接收的應用程式會換算成檢視者的時區。`uid` 要用全世界唯一的名稱（在預約編號後面加上自己的網域）。以相同的 `uid` 重新匯入時，會視為同一個活動。每一行折成最多 75 個八位元組，`;`、`,` 與換行則跳脫後寫入。',
    code: `import { toICalendar } from '@genelab/gassan';

const file = toICalendar({
  uid: booking.number + '@example.com',
  title: 'Atlas 沙龍 剪髮',
  start: booking.start,
  end: booking.end,
  updatedAt: booking.updatedAt,
  location: '東京都澀谷區神宮前 1-2-3',
  url: 'https://example.com/bookings/' + booking.id,
});

// 附加在確認信中（text/calendar。檔名為 .ics）
await sendMail({
  to: booking.email,
  attachments: [{ filename: 'booking.ics', content: file, contentType: 'text/calendar; charset=utf-8' }],
});`,
  },
  samples: {
    services: {
      cut: '剪髮',
      cutText: '含洗髮與吹整',
      color: '染髮',
      colorText: '從補染到全染',
      consult: '髮型諮詢',
      consultText: '適合第一次來店的顧客。約 15 分鐘，聽聽您的需求',
      perm: '燙髮',
      permText: '目前暫停受理',
    },
    staff: { any: '不指定', sato: '佐藤葵', satoText: '店長', mori: '森陽斗', moriText: '染髮設計師' },
    fewLeft: '剩 1 個名額',
    cancelNote: '前一天 18 時之前，可以免費取消。',
    table: {
      title: '訂位',
      description: '預約主廚套餐（每位 5,500 日圓，含稅）的座位。',
      guests: '人數',
      guestsOf: '{0} 位',
      timeHelp: '座位使用時間以 2 小時為限。',
    },
    detail: {
      history: '預約紀錄',
      confirmed: '已確認',
      payment: '當天於店內付款',
      shop: 'Atlas 沙龍 表參道店',
      address: '〒150-0001 東京都澀谷區神宮前 1-2-3',
      phone: '03-1234-5678',
      policy: '前一天 18 時之前，可以免費變更或取消。之後取消將收取費用的 50%。',
      change: '變更日期與時間',
      cancel: '取消預約',
      actionDone: '這是範例，預約不會變更。',
      eventTitle: 'Atlas 沙龍 {0}',
      note: '備註',
      noteText: '瀏海想剪短一點。',
      thanksTitle: '已收到您的預約',
      thanksText: '感謝您的預約。確認信已寄到 {0}。',
    },
  },
  a11yCaption: '預約頁面的行為',
} satisfies typeof ja;
