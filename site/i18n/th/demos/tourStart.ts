import type ja from '../../ja/demos/tourStart';

export default {
  start: 'ดูวิธีใช้',
  create: 'สร้างใหม่',
  search: 'ค้นหา',
  searchPlaceholder: 'ค้นหาโปรเจกต์',
  settings: 'การตั้งค่า',
  welcomeTitle: 'ยินดีต้อนรับ',
  welcome: 'จะแนะนำวิธีใช้หน้าจอนี้ใน 3 ขั้นตอน กด Esc เพื่อปิดได้ทุกเมื่อ',
  createTitle: 'สร้างโปรเจกต์',
  createBody: 'สร้างโปรเจกต์ใหม่ได้จากตรงนี้',
  searchTitle: 'ค้นหาโปรเจกต์',
  searchBody: 'พิมพ์บางส่วนของชื่อเพื่อกรองรายการ',
  settingsTitle: 'เปลี่ยนการตั้งค่า',
  settingsBody: 'เปลี่ยนการแจ้งเตือนและสมาชิกได้จากตรงนี้',
  finished: 'ดูจนจบแล้ว',
  closed: 'ปิดกลางคัน',
  comments: {
    targets: 'องค์ประกอบที่จะชี้ ให้ส่งเป็น ref หรือ selector ของ CSS',
    close: 'เหตุผลการปิดจะถูกส่งมา “เสร็จสิ้น” ของขั้นตอนสุดท้ายคือ submit, Esc คือ esc, ปุ่มปิดคือ close-button',
    centre: 'ขั้นตอนที่ไม่ใส่ target จะแสดงตรงกลางหน้าจอ',
  },
} satisfies typeof ja;
