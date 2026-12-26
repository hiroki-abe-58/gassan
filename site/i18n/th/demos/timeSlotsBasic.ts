import type ja from '../../ja/demos/timeSlotsBasic';

export default {
  label: 'เวลาเข้าร้าน',
  fewLeft: 'เหลือ 1 ที่',
  selected: 'เลือก {0} อยู่',
  empty: 'โปรดเลือกเวลา',
  comments: {
    value: "ค่าเป็น 'HH:mm' แบบ 24 ชั่วโมง การแสดงผล (24 ชั่วโมงหรือ 12 ชั่วโมง) เป็นไปตามธรรมเนียมของภาษา หรือกำหนดด้วย hourCycle",
    taken: 'ช่วงเวลาที่เต็มแล้วให้คงไว้โดยตั้งเป็น disabled จะเลือกไม่ได้ และมีเส้นขีดฆ่า',
    note: 'note แสดงใต้เวลา และถูกอ่านเป็นคำอธิบาย',
  },
} satisfies typeof ja;
