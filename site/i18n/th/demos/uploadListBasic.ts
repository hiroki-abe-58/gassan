import type ja from '../../ja/demos/uploadListBasic';

export default {
  add: 'เพิ่ม 3 ไฟล์',
  names: ['หน้าร้าน.jpg', 'วิดีโอแนะนำ.mp4', 'ใบเสนอราคา.pdf'],
  tooLarge: 'ขนาดเกิน 20 MB',
  comments: {
    progress: 'ฝั่งที่ใช้งานเป็นผู้อัปโหลด แล้วส่งความคืบหน้า (0–1) กับสถานะผ่าน items',
    cancel: '“ยกเลิกการอัปโหลด” ของไฟล์ที่รอคิวหรือกำลังอัปโหลด',
    retry: '“อัปโหลดอีกครั้ง” ของไฟล์ที่ไม่สำเร็จ',
  },
} satisfies typeof ja;
