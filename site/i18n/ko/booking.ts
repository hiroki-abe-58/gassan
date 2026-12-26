import type ja from '../ja/booking';

export default {
  lead: '예약 신청과 예약 상세. 살롱·클리닉·레스토랑·상담처럼 날짜와 시간 슬롯을 잡아 두는 서비스의 두 장을, 내용만 있는 페이지로 준비했다. 예약 가능한 시간, 예약 데이터, 확인 메일은 사용하는 쪽에 남겨 두고, 페이지는 고르게 하는 방식과 고칠 곳을 알리는 방법, 예약을 보여 주는 방식을 맡는다. 바깥 틀(헤더와 푸터)은 사용하는 쪽에서 감싼다.',
  booking: {
    title: '예약 신청',
    intro:
      '메뉴 → 담당자 → 일시 → 고객 정보 순으로 묻는 페이지. 오른쪽(좁으면 아래)에 예약 내용을 계속 보여 준다. 날짜를 고르면 `onValuesChange`로 알려 주므로, 그날의 슬롯을 `slots`로 다시 넘긴다. 확인하는 동안에는 `slotsLoading`으로 둔다. 슬롯 위의 한 줄에는 예약 가능한 시간의 수나 예약 가능한 시간이 없다는 것을 적고, 바뀔 때마다 읽어 준다. 이미 찬 슬롯은 `disabled`로 해서 남겨 둔다. 날짜를 바꾸면 고르고 있던 시간은 선택이 풀린다. 제출하기 전까지는 입력란을 오류로 다그치지 않고, 고칠 곳이 있으면 위에 요약을 보여 주고 포커스를 옮긴다. 다 갖춰졌으면 값이 `onSubmit`으로 전달된다.',
    variants: { salon: '메뉴와 담당자를 고를 때', table: '인원을 물을 때(로그인한 상태)' },
    code: `import { useState } from 'react';
import { BookingPage, type BookingValues } from '@genelab/gassan';

import { book, useSlots } from './api'; // 예약 가능한 시간과 예약 요청

export function Booking({ navigate }) {
  const [values, setValues] = useState<BookingValues>();
  // 선택한 메뉴·담당자·날짜의 슬롯. 바뀔 때마다 다시 가져온다
  const { slots, loading } = useSlots(values?.service, values?.staff, values?.date);

  return (
    <BookingPage
      services={[
        { value: 'cut', label: '커트', description: '샴푸·드라이 포함', duration: 60, price: 6600 },
        { value: 'color', label: '염색', duration: 120, price: 9900 },
      ]}
      staff={[
        { value: 'any', label: '지명 안 함' },
        { value: 'sato', label: '사토', description: '점장' },
      ]}
      calendar={{ min: today, max: twoMonthsLater, isDateDisabled: isClosed }}
      slots={slots}
      slotsLoading={loading}
      onValuesChange={setValues}
      onSubmit={async (next) => {
        const result = await book(next);
        if (result.error) return { error: result.error }; // “이 시간은 예약이 마감되었습니다”
        navigate('/bookings/' + result.id);
      }}
      submitNote="전날 18시까지 무료로 취소하실 수 있습니다."
    />
  );
}`,
  },
  availability: {
    title: '예약 가능한 시간 넘기기',
    intro:
      "날짜와 시간은 매장 시계 기준의 값(`'2026-12-24'`와 `'14:00'`)으로 주고받는다. 예약을 받는 날은 `calendar`로 정한다(`min`·`max`·`isDateDisabled`). 메뉴나 담당자에 따라 예약 가능한 시간이 달라진다면, `onValuesChange`의 값으로 슬롯을 다시 가져온다. 고른 뒤에 차 버린 슬롯은 고르지 않은 것으로 다룬다. 인원이나 코스처럼 예약 가능한 시간을 좌우하는 것은 `children`에 둔다(일시 앞에 나타난다). 요금이 인원에 따라 달라진다면, 계산한 값을 `price`로 넘긴다. `askCustomer={false}`로 하면 이름과 연락처를 묻지 않는다(로그인한 사람용). 시간대를 넘나드는 예약(온라인 상담)에서는 슬롯을 보는 사람의 시간으로 바꿔서 넘기고, `timeHelp`에 시간대를 적는다.",
    code: `const [values, setValues] = useState<BookingValues>();
const [guests, setGuests] = useState(2);
const { slots, loading } = useSlots(values?.date, guests);

<BookingPage
  askCustomer={false} // 로그인한 사람에게는 이름과 연락처를 묻지 않는다
  calendar={{ min: today, isDateDisabled: isClosed }}
  // [{ time: '18:00' }, { time: '18:30', disabled: true }, { time: '19:00', note: '1자리 남음' }]
  slots={slots}
  slotsLoading={loading}
  timeHelp="좌석 이용은 2시간까지입니다."
  price={guests * 5500}
  onValuesChange={setValues}
  onSubmit={(next) => book({ ...next, guests })}
>
  {/* 일시 앞에 나타난다. 값은 직접 갖는다 */}
  <GuestsField value={guests} onValueChange={setGuests} />
</BookingPage>`,
  },
  detail: {
    title: '예약 상세',
    intro:
      '예약한 뒤에 보는 페이지. 예약 번호·접수일·상태와, 예약 내용(메뉴·담당자·일시·요금·결제), 장소, 변경 및 취소 규정을 늘어놓는다. 일시는 `SiteProvider`의 `timeZone`으로 적고, 시간대의 이름을 덧붙인다. `calendarEvent`를 넘기면 “캘린더에 추가” 링크가 나타나고, 일정 하나가 담긴 iCalendar 파일(.ics)을 받을 수 있다. 제목 아래(`children`)에 알림을 둘 수 있으므로, `title`을 바꾸면 예약 직후의 “감사합니다” 페이지로도 쓸 수 있다.',
    variants: { confirmed: '확정된 예약', thanks: '예약 직후' },
    code: `import { Banner, BookingDetailPage, Button } from '@genelab/gassan';

export function Booking({ booking, justBooked }) {
  return (
    <BookingDetailPage
      title={justBooked ? '예약해 주셔서 감사합니다' : undefined}
      breadcrumbs={[{ label: '예약 내역', href: '/bookings' }, { label: booking.number }]}
      bookingNumber={booking.number}
      placedAt={booking.placedAt}
      status={{ label: '확정', tone: 'success' }}
      start={booking.start} // '2026-12-24T05:00:00Z'. SiteProvider의 timeZone으로 적는다
      end={booking.end}
      service={booking.service}
      staff={booking.staff}
      price={booking.price}
      payment="당일 매장에서 결제"
      place={{ name: booking.shop, lines: [booking.address, booking.phone], mapHref: booking.mapUrl }}
      policy="전날 18시까지 무료로 변경·취소하실 수 있습니다."
      calendarEvent={{ uid: booking.number + '@example.com', title: booking.shop + ' ' + booking.service }}
      actions={<Button onAction={() => cancel(booking.id)}>예약 취소</Button>}
    >
      {justBooked ? <Banner tone="success">예약이 접수되었습니다. 확인 메일을 보내 드렸습니다.</Banner> : null}
    </BookingDetailPage>
  );
}`,
  },
  calendar: {
    title: '캘린더 파일',
    intro:
      '`toICalendar`는 일정 하나가 담긴 iCalendar(RFC 5545) 문자열을 반환한다. 확인 메일에 첨부할 때나 직접 링크를 만들 때 쓴다. 일시는 UTC로 적으므로, 받은 앱이 보는 사람의 시간대로 바꿔 준다. `uid`는 세상에 하나뿐인 이름으로 한다(예약 번호에 자신의 도메인을 붙인다). 같은 `uid`로 다시 가져오면 같은 일정으로 다뤄진다. 한 줄은 75옥텟까지로 접고, `;` `,`와 줄바꿈은 이스케이프해서 적는다.',
    code: `import { toICalendar } from '@genelab/gassan';

const file = toICalendar({
  uid: booking.number + '@example.com',
  title: 'Atlas 살롱 커트',
  start: booking.start,
  end: booking.end,
  updatedAt: booking.updatedAt,
  location: '도쿄도 시부야구 진구마에 1-2-3',
  url: 'https://example.com/bookings/' + booking.id,
});

// 확인 메일에 첨부한다(text/calendar. 파일 이름은 .ics)
await sendMail({
  to: booking.email,
  attachments: [{ filename: 'booking.ics', content: file, contentType: 'text/calendar; charset=utf-8' }],
});`,
  },
  samples: {
    services: {
      cut: '커트',
      cutText: '샴푸·드라이 포함',
      color: '염색',
      colorText: '뿌리 염색부터 전체 염색까지',
      consult: '헤어 상담',
      consultText: '처음 오시는 분께. 15분 정도 상담해 드립니다',
      perm: '펌',
      permText: '지금은 예약을 받지 않습니다',
    },
    staff: { any: '지명 안 함', sato: '사토 아오이', satoText: '점장', mori: '모리 하루토', moriText: '컬러리스트' },
    fewLeft: '1자리 남음',
    cancelNote: '전날 18시까지 무료로 취소하실 수 있습니다.',
    table: {
      title: '좌석 예약',
      description: '오마카세 코스(1인 5,500엔·세금 포함) 좌석을 예약합니다.',
      guests: '인원',
      guestsOf: '{0}명',
      timeHelp: '좌석 이용은 2시간까지입니다.',
    },
    detail: {
      history: '예약 내역',
      confirmed: '확정',
      payment: '당일 매장에서 결제',
      shop: 'Atlas 살롱 오모테산도점',
      address: '〒150-0001 도쿄도 시부야구 진구마에 1-2-3',
      phone: '03-1234-5678',
      policy: '전날 18시까지 무료로 변경·취소하실 수 있습니다. 그 이후에 취소하시면 요금의 50%가 부과됩니다.',
      change: '일시 변경',
      cancel: '예약 취소',
      actionDone: '견본이므로 예약은 바뀌지 않습니다.',
      eventTitle: 'Atlas 살롱 {0}',
      note: '요청 사항',
      noteText: '앞머리는 짧게 하고 싶어요.',
      thanksTitle: '예약이 접수되었습니다',
      thanksText: '예약해 주셔서 감사합니다. 확인 메일을 {0} 주소로 보내 드렸습니다.',
    },
  },
  a11yCaption: '예약 페이지의 동작',
} satisfies typeof ja;
