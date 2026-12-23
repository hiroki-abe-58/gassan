import type ja from '../ja/booking';

export default {
  lead: 'การจองคิวและรายละเอียดการจอง หน้า 2 หน้าสำหรับบริการที่ต้องจองวันและช่วงเวลา เช่น ร้านทำผม คลินิก ร้านอาหาร หรือการนัดพูดคุย เตรียมไว้เป็นหน้าที่มีเฉพาะเนื้อหา เวลาว่าง ข้อมูลการจอง และอีเมลยืนยัน ยังเป็นหน้าที่ของแอป ส่วนหน้าเหล่านี้รับผิดชอบวิธีให้เลือก การแจ้งจุดที่ต้องแก้ และการแสดงการจอง โครงด้านนอก (ส่วนหัวและส่วนท้าย) แอปเป็นผู้ห่อเอง',
  booking: {
    title: 'จองคิว',
    intro:
      'หน้าที่ถามตามลำดับ บริการ → ผู้ให้บริการ → วันและเวลา → ข้อมูลลูกค้า ด้านขวา (หรือด้านล่างเมื่อพื้นที่แคบ) จะแสดงรายละเอียดการจองไว้ตลอด เมื่อเลือกวันที่จะแจ้งผ่าน `onValuesChange` ให้ส่งช่วงเวลาของวันนั้นเข้ามาใหม่ทาง `slots` ระหว่างที่กำลังตรวจสอบให้ตั้ง `slotsLoading` บรรทัดเหนือช่วงเวลาจะบอกจำนวนเวลาว่างหรือบอกว่าไม่มีเวลาว่าง และอ่านออกเสียงทุกครั้งที่เปลี่ยน ช่วงเวลาที่เต็มแล้วให้คงไว้โดยตั้งเป็น `disabled` เมื่อเปลี่ยนวันที่ เวลาที่เลือกไว้จะถูกยกเลิก จะไม่ฟ้องข้อผิดพลาดที่ช่องใดจนกว่าจะกดส่ง ถ้ามีจุดที่ต้องแก้ จะแสดงสรุปไว้ด้านบนและย้ายโฟกัสไปที่สรุปนั้น เมื่อข้อมูลครบถ้วน ค่าจะส่งมาทาง `onSubmit`',
    variants: { salon: 'เลือกบริการและผู้ให้บริการ', table: 'ถามจำนวนคน (เข้าสู่ระบบแล้ว)' },
    code: `import { useState } from 'react';
import { BookingPage, type BookingValues } from '@genelab/gassan';

import { book, useSlots } from './api'; // เวลาว่าง และคำขอจอง

export function Booking({ navigate }) {
  const [values, setValues] = useState<BookingValues>();
  // ช่วงเวลาของบริการ ผู้ให้บริการ และวันที่ที่เลือก ดึงใหม่ทุกครั้งที่เปลี่ยน
  const { slots, loading } = useSlots(values?.service, values?.staff, values?.date);

  return (
    <BookingPage
      services={[
        { value: 'cut', label: 'ตัดผม', description: 'รวมสระและเป่า', duration: 60, price: 6600 },
        { value: 'color', label: 'ทำสีผม', duration: 120, price: 9900 },
      ]}
      staff={[
        { value: 'any', label: 'ไม่ระบุ' },
        { value: 'sato', label: 'ซาโต้', description: 'ผู้จัดการร้าน' },
      ]}
      calendar={{ min: today, max: twoMonthsLater, isDateDisabled: isClosed }}
      slots={slots}
      slotsLoading={loading}
      onValuesChange={setValues}
      onSubmit={async (next) => {
        const result = await book(next);
        if (result.error) return { error: result.error }; // “ช่วงเวลานี้เต็มแล้ว”
        navigate('/bookings/' + result.id);
      }}
      submitNote="ยกเลิกได้ฟรีจนถึง 18:00 น. ของวันก่อนวันนัด"
    />
  );
}`,
  },
  availability: {
    title: 'ส่งเวลาว่าง',
    intro:
      "วันที่และเวลาส่งรับกันเป็นค่าตามเวลาของร้าน (`'2026-12-24'` และ `'14:00'`) วันที่เปิดรับจองกำหนดด้วย `calendar` (`min`, `max`, `isDateDisabled`) ถ้าเวลาว่างเปลี่ยนไปตามบริการหรือผู้ให้บริการ ให้ดึงช่วงเวลาใหม่จากค่าของ `onValuesChange` ช่วงเวลาที่เต็มหลังจากเลือกไปแล้วจะถือว่ายังไม่ได้เลือก สิ่งที่มีผลต่อเวลาว่าง เช่น จำนวนคนหรือคอร์ส ให้วางไว้ใน `children` (จะแสดงก่อนวันและเวลา) ถ้าราคาเปลี่ยนตามจำนวนคน ให้ส่งค่าที่คำนวณแล้วผ่าน `price` เมื่อตั้ง `askCustomer={false}` จะไม่ถามชื่อและข้อมูลติดต่อ (สำหรับผู้ที่เข้าสู่ระบบแล้ว) สำหรับการจองข้ามเขตเวลา (การนัดพูดคุยออนไลน์) ให้แปลงช่วงเวลาเป็นเวลาของผู้ที่ดูก่อนส่ง และเขียนเขตเวลาไว้ใน `timeHelp`",
    code: `const [values, setValues] = useState<BookingValues>();
const [guests, setGuests] = useState(2);
const { slots, loading } = useSlots(values?.date, guests);

<BookingPage
  askCustomer={false} // ไม่ถามชื่อและข้อมูลติดต่อจากผู้ที่เข้าสู่ระบบแล้ว
  calendar={{ min: today, isDateDisabled: isClosed }}
  // [{ time: '18:00' }, { time: '18:30', disabled: true }, { time: '19:00', note: 'เหลือ 1 ที่' }]
  slots={slots}
  slotsLoading={loading}
  timeHelp="ใช้โต๊ะได้ไม่เกิน 2 ชั่วโมง"
  price={guests * 5500}
  onValuesChange={setValues}
  onSubmit={(next) => book({ ...next, guests })}
>
  {/* แสดงก่อนวันและเวลา ค่าเก็บไว้เอง */}
  <GuestsField value={guests} onValueChange={setGuests} />
</BookingPage>`,
  },
  detail: {
    title: 'รายละเอียดการจอง',
    intro:
      'หน้าที่ดูหลังจากจองแล้ว แสดงหมายเลขการจอง วันที่รับจอง และสถานะ ตามด้วยรายละเอียดการจอง (บริการ ผู้ให้บริการ วันและเวลา ราคา และการชำระเงิน) สถานที่ และข้อกำหนดการเปลี่ยนแปลงและการยกเลิก วันและเวลาเขียนตาม `timeZone` ของ `SiteProvider` พร้อมชื่อเขตเวลา เมื่อส่ง `calendarEvent` จะมีลิงก์ “เพิ่มลงในปฏิทิน” ซึ่งให้รับไฟล์ iCalendar (.ics) ของนัดหมาย 1 รายการได้ วางข้อความแจ้งไว้ใต้หัวเรื่อง (`children`) ได้ ดังนั้นถ้าเปลี่ยน `title` ก็ใช้เป็นหน้า “ขอบคุณ” หลังจองทันทีได้ด้วย',
    variants: { confirmed: 'การจองที่ยืนยันแล้ว', thanks: 'หลังจองทันที' },
    code: `import { Banner, BookingDetailPage, Button } from '@genelab/gassan';

export function Booking({ booking, justBooked }) {
  return (
    <BookingDetailPage
      title={justBooked ? 'ขอบคุณที่จอง' : undefined}
      breadcrumbs={[{ label: 'ประวัติการจอง', href: '/bookings' }, { label: booking.number }]}
      bookingNumber={booking.number}
      placedAt={booking.placedAt}
      status={{ label: 'ยืนยันแล้ว', tone: 'success' }}
      start={booking.start} // '2026-12-24T05:00:00Z' เขียนตาม timeZone ของ SiteProvider
      end={booking.end}
      service={booking.service}
      staff={booking.staff}
      price={booking.price}
      payment="ชำระที่ร้านในวันนัด"
      place={{ name: booking.shop, lines: [booking.address, booking.phone], mapHref: booking.mapUrl }}
      policy="เปลี่ยนแปลงหรือยกเลิกได้ฟรีจนถึง 18:00 น. ของวันก่อนวันนัด"
      calendarEvent={{ uid: booking.number + '@example.com', title: booking.shop + ' ' + booking.service }}
      actions={<Button onAction={() => cancel(booking.id)}>ยกเลิกการจอง</Button>}
    >
      {justBooked ? <Banner tone="success">เราได้รับการจองของคุณแล้ว และส่งอีเมลยืนยันให้แล้ว</Banner> : null}
    </BookingDetailPage>
  );
}`,
  },
  calendar: {
    title: 'ไฟล์ปฏิทิน',
    intro:
      '`toICalendar` คืนค่าสตริง iCalendar (RFC 5545) ของนัดหมาย 1 รายการ ใช้เมื่อแนบไปกับอีเมลยืนยัน หรือเมื่อสร้างลิงก์เอง วันและเวลาเขียนเป็น UTC แอปที่รับไฟล์จึงแปลงเป็นเขตเวลาของผู้ที่ดูให้ `uid` ต้องเป็นชื่อที่ไม่ซ้ำกับใครในโลก (นำโดเมนของตัวเองต่อท้ายหมายเลขการจอง) ถ้านำเข้าอีกครั้งด้วย `uid` เดิม จะถือเป็นนัดหมายเดิม แต่ละบรรทัดพับไม่ให้เกิน 75 ออกเตต ส่วน `;` `,` และการขึ้นบรรทัดใหม่จะเขียนแบบ escape',
    code: `import { toICalendar } from '@genelab/gassan';

const file = toICalendar({
  uid: booking.number + '@example.com',
  title: 'Atlas ซาลอน ตัดผม',
  start: booking.start,
  end: booking.end,
  updatedAt: booking.updatedAt,
  location: '1-2-3 จิงงุมาเอะ เขตชิบุยะ โตเกียว',
  url: 'https://example.com/bookings/' + booking.id,
});

// แนบไปกับอีเมลยืนยัน (text/calendar ชื่อไฟล์ลงท้ายด้วย .ics)
await sendMail({
  to: booking.email,
  attachments: [{ filename: 'booking.ics', content: file, contentType: 'text/calendar; charset=utf-8' }],
});`,
  },
  samples: {
    services: {
      cut: 'ตัดผม',
      cutText: 'รวมสระและเป่า',
      color: 'ทำสีผม',
      colorText: 'ตั้งแต่เติมโคนจนถึงทำสีทั้งศีรษะ',
      consult: 'ปรึกษาเรื่องผม',
      consultText: 'สำหรับลูกค้าใหม่ พูดคุยกันประมาณ 15 นาที',
      perm: 'ดัดผม',
      permText: 'ขณะนี้ยังไม่เปิดรับจอง',
    },
    staff: { any: 'ไม่ระบุ', sato: 'อาโออิ ซาโต้', satoText: 'ผู้จัดการร้าน', mori: 'ฮารุโตะ โมริ', moriText: 'ช่างทำสีผม' },
    fewLeft: 'เหลือ 1 ที่',
    cancelNote: 'ยกเลิกได้ฟรีจนถึง 18:00 น. ของวันก่อนวันนัด',
    table: {
      title: 'จองโต๊ะ',
      description: 'จองโต๊ะสำหรับคอร์สโอมากาเสะ (ท่านละ ¥5,500 รวมภาษี)',
      guests: 'จำนวนคน',
      guestsOf: '{0} ท่าน',
      timeHelp: 'ใช้โต๊ะได้ไม่เกิน 2 ชั่วโมง',
    },
    detail: {
      history: 'ประวัติการจอง',
      confirmed: 'ยืนยันแล้ว',
      payment: 'ชำระที่ร้านในวันนัด',
      shop: 'Atlas ซาลอน สาขาโอโมเตะซันโด',
      address: '1-2-3 จิงงุมาเอะ เขตชิบุยะ โตเกียว 150-0001',
      phone: '03-1234-5678',
      policy: 'เปลี่ยนแปลงหรือยกเลิกได้ฟรีจนถึง 18:00 น. ของวันก่อนวันนัด หากยกเลิกหลังจากนั้น จะมีค่าธรรมเนียม 50% ของราคา',
      change: 'เปลี่ยนวันและเวลา',
      cancel: 'ยกเลิกการจอง',
      actionDone: 'นี่คือตัวอย่าง การจองจึงไม่เปลี่ยนแปลง',
      eventTitle: 'Atlas ซาลอน {0}',
      note: 'คำขอเพิ่มเติม',
      noteText: 'อยากได้หน้าม้าสั้นหน่อย',
      thanksTitle: 'เราได้รับการจองของคุณแล้ว',
      thanksText: 'ขอบคุณที่จอง เราส่งอีเมลยืนยันไปที่ {0} แล้ว',
    },
  },
  a11yCaption: 'การทำงานของหน้าสำหรับการจอง',
} satisfies typeof ja;
