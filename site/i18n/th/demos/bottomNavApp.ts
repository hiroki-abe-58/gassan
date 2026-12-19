import type ja from '../../ja/demos/bottomNavApp';

export default {
  label: 'เมนูหลัก',
  home: 'หน้าแรก',
  search: 'ค้นหา',
  inbox: 'แจ้งเตือน',
  account: 'บัญชี',
  unread: 'ยังไม่ได้อ่าน 3 รายการ',
  homeBody: 'ใช้แถบนำทางด้านล่างเพื่อสลับไปมาระหว่างหน้าจอหลัก',
  searchBody: 'แสดงชื่อไว้ใต้ไอคอนเสมอ',
  inboxBody: 'เมื่อเปิด แบดจ์จำนวนจะหายไป',
  accountBody: 'ให้มี 3–5 รายการ',
  comments: {
    badge: 'แบดจ์จำนวนเป็นของตกแต่ง สำหรับการอ่านออกเสียงให้ส่ง badgeLabel มาด้วย (ถ้าเป็น 0 จะไม่แสดง)',
    place: 'ถ้าจะตรึงไว้ที่ขอบล่างของหน้าจอ ให้ใส่ fixed',
  },
} satisfies typeof ja;
