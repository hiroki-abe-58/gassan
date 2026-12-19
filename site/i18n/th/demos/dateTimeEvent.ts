import type ja from '../../ja/demos/dateTimeEvent';

export default {
  start: 'เริ่มต้น',
  end: 'สิ้นสุด',
  endHelp: 'เลือกก่อนเวลาเริ่มต้นไม่ได้ เมื่อเลือกวันที่ จะใส่เวลาเดียวกับเวลาเริ่มต้นให้',
  comments: {
    value: "ค่าเป็น 'YYYY-MM-DDTHH:mm' (ไม่มีเขตเวลา) จะส่งให้เมื่อมีครบทั้งวันที่และเวลา",
    min: 'min / max ส่งเป็นวันที่และเวลา จะจำกัดเวลาด้วยเฉพาะตอนที่เลือกวันที่ตรงกับปลายช่วงอยู่',
  },
} satisfies typeof ja;
