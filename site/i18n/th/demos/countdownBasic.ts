import type ja from '../../ja/demos/countdownBasic';

export default {
  sale: 'การลดราคาจะสิ้นสุดใน',
  hold: 'เวลาที่เหลือในการกันช่วงเวลานี้ไว้',
  holdDone: 'หมดเวลา',
  confirm: 'ยืนยันการจอง',
  shorten: 'ตั้งเวลาที่เหลือเป็น 10 วินาที',
  again: 'กันไว้อีกครั้ง',
  comments: {
    to: 'ส่งเวลาสิ้นสุด (ไม่ใช่ความยาวของเวลาที่เหลือ) แม้จะวาดใหม่ก็ไม่นับใหม่',
    complete: 'เมื่อถึง 0 จะเรียก onComplete 1 ครั้ง',
    clock: 'ในประโยคใช้รูปแบบนาฬิกา ใช้ largest กำหนดหน่วยที่ใหญ่ที่สุด',
  },
} satisfies typeof ja;
