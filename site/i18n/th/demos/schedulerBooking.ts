import type ja from '../../ja/demos/schedulerBooking';

export default {
  label: 'ช่วงเวลาสำหรับจอง',
  taken: 'จองแล้ว',
  closed: 'วันหยุดประจำของร้าน',
  yours: 'การจองของคุณ',
  hint: 'กดช่วงเวลาที่ว่างเพื่อเลือก',
  picked: 'เลือก 1 ชั่วโมงตั้งแต่ {0} แล้ว',
  full: 'ช่วงเวลานั้นเต็มแล้ว',
  comments: {
    hours: 'แสดงเฉพาะเวลาทำการ และให้ 1 ช่องเท่ากับ 1 ชั่วโมง',
    slot: 'ช่วงเวลาที่ถูกกด (start และ end ของ 1 ช่อง) ฝั่งที่ใช้งานเป็นผู้ตัดสินว่าจะรับหรือไม่',
  },
} satisfies typeof ja;
