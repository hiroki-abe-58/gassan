import type ja from '../ja/booking';

export default {
  lead: '预约申请、预约详情。沙龙、诊所、餐厅、面谈这类需要预订日期和时段的服务所用的两个页面，做成了只有内容的页面。可预约的时段、预约的数据、确认邮件都留给应用自己处理，页面只负责如何让人选择、如何告知需要修改的地方，以及预约的呈现方式。外框（页眉和页脚）由应用自己来包裹。',
  booking: {
    title: '预约申请',
    intro:
      '按服务项目 → 服务人员 → 日期和时间 → 顾客信息的顺序询问的页面。右侧（较窄时在下方）始终显示预约内容。选择日期后会通过 `onValuesChange` 通知，这时把当天的时段通过 `slots` 重新传入。查询期间设为 `slotsLoading`。时段上方的一行文字写明可预约的数量或没有空位，每次变化时都会播报。已约满的时段设为 `disabled` 并保留。更换日期后，之前选中的时间会被取消。在提交之前不会对输入项报错；如果有需要修改的地方，会在上方显示汇总并把焦点移过去。全部填好后，值会传给 `onSubmit`。',
    variants: { salon: '选择服务项目和服务人员', table: '询问人数（已登录）' },
    code: `import { useState } from 'react';
import { BookingPage, type BookingValues } from '@genelab/gassan';

import { book, useSlots } from './api'; // 可预约的时段，以及预约的请求

export function Booking({ navigate }) {
  const [values, setValues] = useState<BookingValues>();
  // 所选服务项目、服务人员和日期的时段。每次变化时重新获取
  const { slots, loading } = useSlots(values?.service, values?.staff, values?.date);

  return (
    <BookingPage
      services={[
        { value: 'cut', label: '剪发', description: '含洗发和吹干', duration: 60, price: 6600 },
        { value: 'color', label: '染发', duration: 120, price: 9900 },
      ]}
      staff={[
        { value: 'any', label: '不指定' },
        { value: 'sato', label: '佐藤', description: '店长' },
      ]}
      calendar={{ min: today, max: twoMonthsLater, isDateDisabled: isClosed }}
      slots={slots}
      slotsLoading={loading}
      onValuesChange={setValues}
      onSubmit={async (next) => {
        const result = await book(next);
        if (result.error) return { error: result.error }; // “该时段已约满”
        navigate('/bookings/' + result.id);
      }}
      submitNote="前一天 18 点前可以免费取消。"
    />
  );
}`,
  },
  availability: {
    title: '传入可预约的时段',
    intro:
      "日期和时间以店铺当地时间的值（`'2026-12-24'` 和 `'14:00'`）来传递。可预约的日期由 `calendar` 决定（`min`、`max`、`isDateDisabled`）。如果空位随服务项目或服务人员而变，就根据 `onValuesChange` 的值重新获取时段。选中之后被约满的时段，会视为未选择。像人数或套餐这样会影响空位的项目，放在 `children` 中（显示在日期和时间之前）。如果费用随人数变化，就把算好的值通过 `price` 传入。设为 `askCustomer={false}` 后，不会询问姓名和联系方式（面向已登录的人）。跨时区的预约（在线面谈）中，要把时段换算成查看者所在地的时间再传入，并在 `timeHelp` 中写明时区。",
    code: `const [values, setValues] = useState<BookingValues>();
const [guests, setGuests] = useState(2);
const { slots, loading } = useSlots(values?.date, guests);

<BookingPage
  askCustomer={false} // 对已登录的人，不询问姓名和联系方式
  calendar={{ min: today, isDateDisabled: isClosed }}
  // [{ time: '18:00' }, { time: '18:30', disabled: true }, { time: '19:00', note: '仅剩 1 位' }]
  slots={slots}
  slotsLoading={loading}
  timeHelp="座位最多可使用 2 小时。"
  price={guests * 5500}
  onValuesChange={setValues}
  onSubmit={(next) => book({ ...next, guests })}
>
  {/* 显示在日期和时间之前。值由自己保存 */}
  <GuestsField value={guests} onValueChange={setGuests} />
</BookingPage>`,
  },
  detail: {
    title: '预约详情',
    intro:
      '预约之后查看的页面。列出预约编号、受理日期、状态，以及预约内容（服务项目、服务人员、日期和时间、费用、支付）、地点、变更与取消的规定。日期和时间按 `SiteProvider` 的 `timeZone` 书写，并附上时区名称。传入 `calendarEvent` 后，会显示“添加到日历”的链接，可以获得只含一个日程的 iCalendar 文件（.ics）。标题下方（`children`）可以放提示，所以只要更换 `title`，也可以用作刚预约后的“感谢您的预约”页面。',
    variants: { confirmed: '已确认的预约', thanks: '刚预约后' },
    code: `import { Banner, BookingDetailPage, Button } from '@genelab/gassan';

export function Booking({ booking, justBooked }) {
  return (
    <BookingDetailPage
      title={justBooked ? '感谢您的预约' : undefined}
      breadcrumbs={[{ label: '预约记录', href: '/bookings' }, { label: booking.number }]}
      bookingNumber={booking.number}
      placedAt={booking.placedAt}
      status={{ label: '已确认', tone: 'success' }}
      start={booking.start} // '2026-12-24T05:00:00Z'。按 SiteProvider 的 timeZone 书写
      end={booking.end}
      service={booking.service}
      staff={booking.staff}
      price={booking.price}
      payment="当天到店支付"
      place={{ name: booking.shop, lines: [booking.address, booking.phone], mapHref: booking.mapUrl }}
      policy="前一天 18 点前可以免费变更或取消。"
      calendarEvent={{ uid: booking.number + '@example.com', title: booking.shop + ' ' + booking.service }}
      actions={<Button onAction={() => cancel(booking.id)}>取消预约</Button>}
    >
      {justBooked ? <Banner tone="success">我们已收到您的预约，并已发送确认邮件。</Banner> : null}
    </BookingDetailPage>
  );
}`,
  },
  calendar: {
    title: '日历文件',
    intro:
      '`toICalendar` 返回只含一个日程的 iCalendar（RFC 5545）字符串。用于附在确认邮件中，或自己生成链接。日期和时间以 UTC 书写，由接收的应用换算成查看者所在的时区。`uid` 要用全世界唯一的名称（在预约编号后加上自己的域名）。用同一个 `uid` 重新导入时，会被当作同一个日程。每行折叠到 75 个八位字节以内，`;`、`,` 和换行要转义后书写。',
    code: `import { toICalendar } from '@genelab/gassan';

const file = toICalendar({
  uid: booking.number + '@example.com',
  title: 'Atlas 沙龙 剪发',
  start: booking.start,
  end: booking.end,
  updatedAt: booking.updatedAt,
  location: '东京都涩谷区神宫前 1-2-3',
  url: 'https://example.com/bookings/' + booking.id,
});

// 附在确认邮件中（text/calendar。文件名为 .ics）
await sendMail({
  to: booking.email,
  attachments: [{ filename: 'booking.ics', content: file, contentType: 'text/calendar; charset=utf-8' }],
});`,
  },
  samples: {
    services: {
      cut: '剪发',
      cutText: '含洗发和吹干',
      color: '染发',
      colorText: '从补染发根到全头染发',
      consult: '头发咨询',
      consultText: '面向首次光临的顾客。大约 15 分钟，听听您的需求',
      perm: '烫发',
      permText: '目前暂不受理',
    },
    staff: { any: '不指定', sato: '佐藤葵', satoText: '店长', mori: '森阳斗', moriText: '染发师' },
    fewLeft: '仅剩 1 位',
    cancelNote: '前一天 18 点前可以免费取消。',
    table: {
      title: '预订座位',
      description: '预订主厨推荐套餐（每位 5,500 日元，含税）的座位。',
      guests: '人数',
      guestsOf: '{0} 位',
      timeHelp: '座位最多可使用 2 小时。',
    },
    detail: {
      history: '预约记录',
      confirmed: '已确认',
      payment: '当天到店支付',
      shop: 'Atlas 沙龙 表参道店',
      address: '〒150-0001 东京都涩谷区神宫前 1-2-3',
      phone: '03-1234-5678',
      policy: '前一天 18 点前可以免费变更或取消。此后取消将收取费用的 50%。',
      change: '更改日期和时间',
      cancel: '取消预约',
      actionDone: '这是示例，预约不会改变。',
      eventTitle: 'Atlas 沙龙 {0}',
      note: '备注',
      noteText: '刘海想剪短一些。',
      thanksTitle: '已收到您的预约',
      thanksText: '感谢您的预约。确认邮件已发送至 {0}。',
    },
  },
  a11yCaption: '预约页面的行为',
} satisfies typeof ja;
